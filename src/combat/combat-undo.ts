/**
 * Combat undo — every turn step (End Turn / Next Turn, Defer, Delay, tracker
 * arrows) can be taken back without consequence.
 *
 * A snapshot holds turn, round, defer bookkeeping, initiative scores and the
 * round state (Actions / Reactions) of every combatant. The GM that writes the
 * Combat keeps the stack in memory: players ask the responsible GM to undo
 * their own last step, the GM may undo any step.
 */

import { getActionEconomyActor, setRoundState } from './action-economy.js';
import {
  MASTERY_COMBAT_UNDO,
  MASTERY_SKIP_TURN_BONUS_CLEAR,
  isCombatUndoUpdate,
} from './combat-update-options.js';
import { resolveLiveCombat } from './combat-permissions.js';
import {
  equippedLoadWeapons,
  isWeaponUnloaded,
  markWeaponLoaded,
  markWeaponUnloaded,
} from '../utils/weapon-properties.js';
import {
  COMPLETED_IDS_FLAG,
  DEFERRED_IDS_FLAG,
  DEFER_ORDER_FLAG,
  TURN_STARTED_IDS_FLAG,
} from './turn-defer.js';

const DEFER_FLAG_KEYS = [DEFERRED_IDS_FLAG, TURN_STARTED_IDS_FLAG, COMPLETED_IDS_FLAG, DEFER_ORDER_FLAG];
const MAX_STACK = 30;

export type CombatUndoSnapshot = {
  id: string;
  label: string;
  userId: string;
  at: number;
  round: number;
  turn: number;
  currentCombatantId: string;
  flags: Record<string, string[]>;
  initiatives: Record<string, number | null>;
  actors: Array<{ uuid: string; roundState: unknown | null; loadWeapons?: Record<string, boolean> }>;
};

function loadWeaponStates(actor: any): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const it of equippedLoadWeapons(actor)) {
    const id = String(it?.id ?? '');
    if (id) out[id] = isWeaponUnloaded(it);
  }
  return out;
}

const stacks = new Map<string, CombatUndoSnapshot[]>();
let autoCaptureSuppressed = 0;

function combatantList(combat: any): any[] {
  const bag = combat?.combatants;
  if (!bag) return [];
  if (Array.isArray(bag.contents)) return bag.contents;
  if (typeof bag.values === 'function') return Array.from(bag.values());
  return Array.from(bag);
}

function readIds(combat: any, key: string): string[] {
  const raw =
    typeof combat?.getFlag === 'function'
      ? combat.getFlag('mastery-system', key)
      : combat?.flags?.['mastery-system']?.[key];
  return Array.isArray(raw) ? raw.map((x: unknown) => String(x || '')).filter(Boolean) : [];
}

function clone<T>(value: T): T {
  if (value == null) return value;
  const fu = (globalThis as any).foundry?.utils;
  if (typeof fu?.deepClone === 'function') return fu.deepClone(value);
  return JSON.parse(JSON.stringify(value));
}

function currentCombatantIdOf(combat: any): string {
  const turns: any[] = Array.isArray(combat?.turns) ? combat.turns : [];
  const idx = Math.floor(Number(combat?.turn));
  if (Number.isFinite(idx) && idx >= 0 && idx < turns.length) return String(turns[idx]?.id ?? '');
  return String(combat?.combatant?.id ?? '');
}

export function buildCombatUndoSnapshot(combat: any, label: string, userId: string): CombatUndoSnapshot {
  const flags: Record<string, string[]> = {};
  for (const key of DEFER_FLAG_KEYS) flags[key] = readIds(combat, key);
  const initiatives: Record<string, number | null> = {};
  const actors: CombatUndoSnapshot['actors'] = [];
  const seen = new Set<string>();
  for (const c of combatantList(combat)) {
    const id = String(c?.id ?? '');
    if (!id) continue;
    const ini = Number(c.initiative);
    initiatives[id] = c.initiative == null || !Number.isFinite(ini) ? null : ini;
    const actor = c.actor;
    if (!actor) continue;
    const owner = (getActionEconomyActor(actor) ?? actor) as any;
    const uuid = String(owner?.uuid ?? '');
    if (!uuid || seen.has(uuid)) continue;
    seen.add(uuid);
    const rs = owner.getFlag?.('mastery-system', 'roundState') ?? null;
    actors.push({ uuid, roundState: rs ? clone(rs) : null, loadWeapons: loadWeaponStates(owner) });
  }
  return {
    id: `undo-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    label,
    userId: String(userId || ''),
    at: Date.now(),
    round: Math.floor(Number(combat?.round) || 0),
    turn: Math.floor(Number(combat?.turn) || 0),
    currentCombatantId: currentCombatantIdOf(combat),
    flags,
    initiatives,
    actors,
  };
}

function stackFor(combatId: string): CombatUndoSnapshot[] {
  let stack = stacks.get(combatId);
  if (!stack) {
    stack = [];
    stacks.set(combatId, stack);
  }
  return stack;
}

function pushSnapshot(combat: any, snap: CombatUndoSnapshot): void {
  const id = String(combat?.id ?? '');
  if (!id) return;
  const stack = stackFor(id);
  stack.push(snap);
  if (stack.length > MAX_STACK) stack.splice(0, stack.length - MAX_STACK);
}

function dropSnapshot(combat: any, snap: CombatUndoSnapshot): void {
  const stack = stacks.get(String(combat?.id ?? ''));
  if (!stack) return;
  const idx = stack.indexOf(snap);
  if (idx >= 0) stack.splice(idx, 1);
}

function sameState(combat: any, snap: CombatUndoSnapshot): boolean {
  if (Math.floor(Number(combat?.round) || 0) !== snap.round) return false;
  if (currentCombatantIdOf(combat) !== snap.currentCombatantId) return false;
  for (const key of DEFER_FLAG_KEYS) {
    if (readIds(combat, key).join('|') !== (snap.flags[key] ?? []).join('|')) return false;
  }
  for (const c of combatantList(combat)) {
    const id = String(c?.id ?? '');
    if (!(id in snap.initiatives)) continue;
    const ini = c.initiative == null ? null : Number(c.initiative);
    if (ini !== snap.initiatives[id]) return false;
  }
  return true;
}

/**
 * Record a snapshot, run the step, and keep the snapshot only when the step
 * actually changed the encounter (a gate may refuse the turn change).
 */
export async function withCombatUndo<T>(
  combat: any,
  label: string,
  userId: string,
  fn: () => Promise<T>,
): Promise<T> {
  if (!(globalThis as any).game?.user?.isGM || !combat?.started) return fn();
  const snap = buildCombatUndoSnapshot(combat, label, userId);
  pushSnapshot(combat, snap);
  autoCaptureSuppressed += 1;
  try {
    const result = await fn();
    if (sameState(combat, snap)) dropSnapshot(combat, snap);
    return result;
  } catch (err) {
    dropSnapshot(combat, snap);
    throw err;
  } finally {
    autoCaptureSuppressed -= 1;
  }
}

/** Topmost snapshot this user may undo, or null. */
export function peekCombatUndo(combatId: string, user: any): CombatUndoSnapshot | null {
  const stack = stacks.get(String(combatId || '')) ?? [];
  const top = stack[stack.length - 1];
  if (!top) return null;
  if (user?.isGM) return top;
  return top.userId === String(user?.id ?? '') ? top : null;
}

function userName(userId: string): string {
  const u = (globalThis as any).game?.users?.get?.(userId);
  return String(u?.name || 'GM');
}

/** GM side: restore the newest snapshot (players: only their own, and only when it is the newest). */
export async function applyCombatUndo(
  combatOrId: any,
  requesterId: string,
): Promise<{ ok: boolean; message: string }> {
  const g = globalThis as any;
  if (!g.game?.user?.isGM) return { ok: false, message: 'GM only' };
  const combat = resolveLiveCombat(combatOrId) as any;
  if (!combat) return { ok: false, message: 'No combat.' };
  const stack = stacks.get(String(combat.id)) ?? [];
  const top = stack[stack.length - 1];
  if (!top) return { ok: false, message: 'Nothing to undo.' };
  const requester = g.game?.users?.get?.(requesterId) ?? null;
  if (!requester?.isGM && top.userId !== String(requesterId)) {
    return {
      ok: false,
      message: 'Only your own last step can be undone — someone acted after you. Ask the GM.',
    };
  }
  stack.pop();

  for (const entry of top.actors) {
    try {
      const doc = await g.fromUuid?.(entry.uuid);
      if (!doc) continue;
      if (entry.roundState) await setRoundState(doc, clone(entry.roundState) as any);
      else await doc.unsetFlag?.('mastery-system', 'roundState');
      for (const [itemId, unloaded] of Object.entries(entry.loadWeapons ?? {})) {
        const item = (doc as any).items?.get?.(itemId);
        if (!item || isWeaponUnloaded(item) === unloaded) continue;
        if (unloaded) await markWeaponUnloaded(item);
        else await markWeaponLoaded(item);
      }
    } catch (err) {
      console.warn('Mastery System | Undo: round state restore failed', entry.uuid, err);
    }
  }

  const iniUpdates = combatantList(combat)
    .filter((c) => {
      const id = String(c?.id ?? '');
      if (!(id in top.initiatives)) return false;
      const ini = c.initiative == null ? null : Number(c.initiative);
      return ini !== top.initiatives[id];
    })
    .map((c) => ({ _id: c.id, initiative: top.initiatives[String(c.id)] }));
  if (iniUpdates.length) {
    await combat.updateEmbeddedDocuments('Combatant', iniUpdates, { [MASTERY_COMBAT_UNDO]: true });
  }

  const sameRound = Math.floor(Number(combat.round) || 0) === top.round;
  const flagUpdate: Record<string, unknown> = {};
  for (const key of DEFER_FLAG_KEYS) {
    let ids = top.flags[key] ?? [];
    // Turn-start effects (status ticks, recovery) already ran — never replay them.
    if (key === TURN_STARTED_IDS_FLAG && sameRound) {
      ids = [...new Set([...ids, ...readIds(combat, key)])];
    }
    flagUpdate[`flags.mastery-system.${key}`] = ids;
  }
  await combat.update(flagUpdate, { [MASTERY_COMBAT_UNDO]: true });
  if (typeof combat.setupTurns === 'function') await combat.setupTurns();

  const turns: any[] = Array.isArray(combat.turns) ? combat.turns : [];
  let turn = turns.findIndex((c) => String(c?.id ?? '') === top.currentCombatantId);
  if (turn < 0) turn = top.turn;
  await combat.update({ round: top.round, turn }, { [MASTERY_COMBAT_UNDO]: true });

  try {
    await g.ChatMessage?.create?.({
      content: `<p><strong>Undo</strong>: ${top.label} taken back (${userName(String(requesterId))}).</p>`,
      style: g.CONST?.CHAT_MESSAGE_STYLES?.OTHER,
    });
  } catch {
    /* chat is cosmetic */
  }
  try {
    const { CombatCarouselApp } = await import('../ui/combat-carousel.js');
    CombatCarouselApp.refresh();
  } catch {
    /* carousel may not be open */
  }
  return { ok: true, message: `${top.label} undone.` };
}

/**
 * Tracker arrows / direct GM writes: capture inside the same update. Register
 * after the stone round gate so refused turn changes leave no snapshot.
 */
export function registerCombatUndoHooks(): void {
  Hooks.on('preUpdateCombat', (combat: any, changes: any, options: any, userId: string) => {
    const g = globalThis as any;
    if (!g.game?.user?.isGM || userId !== g.game.user.id) return;
    if (autoCaptureSuppressed > 0 || isCombatUndoUpdate(options)) return;
    // Initiative re-sort after Stone Powers is bookkeeping, not a player step.
    if (options?.[MASTERY_SKIP_TURN_BONUS_CLEAR] === true) return;
    if (changes?.turn === undefined && changes?.round === undefined) return;
    if (!combat?.started) return;
    const label = changes.round !== undefined && changes.round !== combat.round ? 'Round change' : 'Turn change';
    pushSnapshot(combat, buildCombatUndoSnapshot(combat, label, String(userId)));
  });
  Hooks.on('deleteCombat', (combat: any) => {
    stacks.delete(String(combat?.id ?? ''));
  });
}

/** Test hook. */
export function _resetCombatUndoForTests(): void {
  stacks.clear();
  autoCaptureSuppressed = 0;
}
