/**
 * Passive Combat-Trigger Framework
 *
 * Generic runtime for time-based passive effects: combat-start one-shots,
 * turn-start refresh pools, and (future) end-of-turn / round-start / once-
 * per-round riders. First production consumer is Temp HP from passives:
 * - Lean Ward: `triggers.combatStart.tempHP = '1d8'` (one-shot, rolled once
 *   per combat, survives until combatEnd).
 * - Dragon Scales: `triggers.turnStartSelf.tempHP = '2'` (refresh pool, set
 *   to at least N at the owner's own turn-start, can drop to 0 mid-turn).
 *
 * ### Source Book-keeping
 *
 * Each granted pool is tracked by a **stable source key** so that re-
 * applying the same passive never double-stacks:
 *
 *     sourceKey = `${powerId}:${triggerKind}`
 *
 * Sources live under `actor.flags['mastery-system'].tempHPSources` and each
 * entry carries `{ value, declared, kind, origin, combatId, createdAt }`.
 * The scalar mirror `actor.system.health.tempHP` continues to drive all
 * existing display/damage code unchanged — but its mutations are now routed
 * through this module so that the pool breakdown stays consistent with the
 * mirror.
 *
 * ### Stacking rules (confirmed with design)
 *
 * - Same source: idempotent; re-apply overrides to the newly declared value,
 *   never additive.
 * - Different sources: separate pools; mirror = sum of all.
 * - Damage consumption order: **one-shot pools first**, refresh pools last;
 *   inside each group, oldest first (stable createdAt sort).
 * - The mirror is always the sum of the pools. Direct writes of the total
 *   (sheet input, GM edit, rest) are rewritten into the `manual` pool or a
 *   drain by `MasteryActor._preUpdate`; derived data re-sums the pools so a
 *   stale scalar write cannot add or erase Temp HP.
 * - Stone Temp HP is its own `stone` pool (once per combat).
 */

import type { PowerMechanics, PowerMechanicsTriggers } from '../types/item';
import { getPassiveSlots } from '../powers/passives.js';
import { resolvePowerMechanics, isSanctionedPhasingName } from '../utils/power-mechanics.js';
import {
  grantPhasingCharges,
  augmentPhasingCharges,
  removeAugmentCharges,
} from './phasing.js';
import { patchForcedDelete } from '../utils/foundry-v14.js';

export type TriggerKind = keyof PowerMechanicsTriggers; // 'combatStart' | 'turnStartSelf'

/** One granted pool tied to a specific passive or active buff. */
export interface TempHPSource {
  /** Current pool value (can be reduced by damage, capped at 0). */
  value: number;
  /** "At-least" target for refresh kinds; rolled amount for one-shot kinds. */
  declared: number;
  /**
   * - `one-shot` survives the combat
   * - `refresh` is raised on each turn-start
   * - `reaction-instance` protects only the triggering damage instance; unused
   *   remainder is stripped immediately after that instance resolves
   */
  kind: 'one-shot' | 'refresh' | 'reaction-instance';
  origin: {
    /**
     * What granted this pool:
     * - `passive` → a slot-activated passive item (ownerId = item id)
     * - `buff` → a live ActiveEffect flagged activeBuff (ownerId = effect id)
     * - `reaction` → Reaction Temporary HP / Ally Temporary HP (one instance)
     *
     * Legacy sources written by 0.4.272 may omit this field; code that reads
     * existing sources treats absent `ownerKind` as `'passive'` for
     * backward compatibility.
     */
    ownerKind?: 'passive' | 'buff' | 'reaction' | 'stone' | 'manual';
    /**
     * Alias for ownerId. Kept under the historical `powerId` name so the
     * persisted flag shape stays stable across the 0.4.272 → 0.4.273
     * transition.
     */
    powerId: string;
    name: string;
    triggerKind: TriggerKind | 'reactionInstance' | 'stone' | 'manual';
  };
  /** Combat this source belongs to; cleared on matching `combatEnd`. */
  combatId: string;
  /** Monotonic timestamp for stable damage-consumption ordering. */
  createdAt: number;
  /** Preparation refresh already applied (`prepTempHP:<combatId>:<round>`). */
  refreshKey?: string;
}

export type TempHPSourcesFlag = Record<string, TempHPSource>;

export interface TempHPConsumptionResult {
  /** How much of the incoming damage was absorbed by tempHP (mirror reduction). */
  reducedBy: number;
  /** Leftover damage that still needs to hit the health bars. */
  remainingDamage: number;
  /** Per-source absorption, in consumption order. */
  breakdown?: TempHPAbsorbed[];
}

export interface TempHPAbsorbed {
  key: string;
  name: string;
  ownerKind: NonNullable<TempHPSource['origin']['ownerKind']>;
  taken: number;
  left: number;
}

/** Unsourced Temp HP (GM edits, sheet input, legacy residue) lives under this key. */
export const MANUAL_TEMP_HP_KEY = 'manual:tempHP';
/** Vitality Stone "Temporary HP" — once per combat, lasts until depleted or combat end. */
export const STONE_TEMP_HP_KEY = 'stone:vitality-tempHp';

// ---------------------------------------------------------------------------
// Injectable roller (tests only)
// ---------------------------------------------------------------------------

type Roller = (formula: string) => Promise<number> | number;
let _testRoller: Roller | null = null;

/**
 * Replace the dice-roller for tests. Pass `null` to restore Foundry's
 * default Roll pipeline.
 */
export function setTempHPRollerForTests(roller: Roller | null): void {
  _testRoller = roller;
}

async function rollTempHPFormula(formula: string): Promise<number> {
  const trimmed = String(formula ?? '').trim();
  if (!trimmed) return 0;

  // Pure numeric literal (e.g. "3")
  if (/^\d+$/.test(trimmed)) {
    return Math.max(0, parseInt(trimmed, 10));
  }

  // Test injection takes precedence over Foundry for deterministic unit tests.
  if (_testRoller) {
    try {
      const v = await _testRoller(trimmed);
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    } catch {
      return 0;
    }
  }

  // Foundry runtime path
  try {
    const R: any = (globalThis as any).Roll;
    if (R) {
      const roll = new R(trimmed);
      const result =
        typeof roll.evaluate === 'function'
          ? await roll.evaluate({ async: true })
          : roll;
      const total = Number(result?.total ?? roll.total ?? 0);
      return Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
    }
  } catch (err) {
    console.warn('Mastery System | [passive-triggers] dice roll failed', formula, err);
  }

  // Defensive fallback for environments without Foundry's Roll (e.g. boot
  // path before Foundry is ready). Uses a simple average-based estimate so
  // callers still get a non-zero pool.
  const m = trimmed.match(/^(\d*)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  if (m) {
    const n = parseInt(m[1] || '1', 10);
    const s = parseInt(m[2], 10);
    const sign = m[3] === '-' ? -1 : 1;
    const k = m[4] ? parseInt(m[4], 10) : 0;
    const avg = Math.floor((n * (s + 1)) / 2);
    return Math.max(0, avg + sign * k);
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Actor-state helpers
// ---------------------------------------------------------------------------

const FLAG_BASE = 'flags.mastery-system.tempHPSources';

function getActorFlags(actor: any): Record<string, any> {
  return (actor?.flags?.['mastery-system'] as Record<string, any> | undefined) ?? {};
}

/** Return a *copy* of the current sources map so callers may mutate freely. */
export function getTempHPSources(actor: any): TempHPSourcesFlag {
  const raw = getActorFlags(actor).tempHPSources;
  if (!raw || typeof raw !== 'object') return {};
  const out: TempHPSourcesFlag = {};
  for (const [k, v] of Object.entries(raw as Record<string, TempHPSource>)) {
    // Spent pools are stored as value 0 (see buildSourcesPatch) and count as gone.
    if (v && typeof v === 'object' && Math.floor(Number(v.value) || 0) > 0) {
      out[k] = { ...v, origin: { ...v.origin } };
    }
  }
  return out;
}

/** Every stored pool, spent (value 0) ones included — for the final cleanup only. */
function getStoredTempHPSourceEntries(actor: any): Record<string, TempHPSource> {
  const raw = getActorFlags(actor).tempHPSources;
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, TempHPSource> = {};
  for (const [k, v] of Object.entries(raw as Record<string, TempHPSource>)) {
    if (v && typeof v === 'object') out[k] = v;
  }
  return out;
}

export function sumTempHPSources(src: TempHPSourcesFlag): number {
  let sum = 0;
  for (const s of Object.values(src)) sum += Math.max(0, Math.floor(Number(s?.value) || 0));
  return sum;
}

/** Persisted scalar (before derived data replaces it with the source sum). */
function storedTempHP(actor: any): number {
  const raw = actor?._source?.system?.health?.tempHP ?? actor?.system?.health?.tempHP;
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function liveEffectIds(actor: any): Set<string> | null {
  const effects = actor?.effects;
  if (!effects) return null;
  const list: any[] = Array.isArray(effects)
    ? effects
    : Array.isArray(effects.contents)
      ? effects.contents
      : typeof effects[Symbol.iterator] === 'function'
        ? Array.from(effects)
        : [];
  const ids = new Set<string>();
  for (const e of list) {
    const id = String(e?.id ?? e?._id ?? '').trim();
    if (id) ids.add(id);
  }
  return ids;
}

function manualSource(value: number, previous?: TempHPSource): TempHPSource {
  return {
    value,
    declared: value,
    kind: 'one-shot',
    origin: { ownerKind: 'manual', powerId: 'manual', name: 'Temp HP', triggerKind: 'manual' },
    combatId: previous?.combatId ?? String((globalThis as any).game?.combat?.id ?? ''),
    createdAt: previous?.createdAt ?? Date.now(),
  };
}

/**
 * Sources map that every write starts from:
 * - buff pools whose ActiveEffect no longer exists are dropped (they would
 *   otherwise keep stacking onto the total round after round);
 * - an unsourced scalar residue (pre-source data) becomes the manual source.
 */
export function reconcileTempHPSources(actor: any): TempHPSourcesFlag {
  const sources = getTempHPSources(actor);
  const effectIds = liveEffectIds(actor);
  if (effectIds) {
    for (const [k, s] of Object.entries(sources)) {
      if (s.origin?.ownerKind === 'buff' && s.origin.powerId && !effectIds.has(String(s.origin.powerId))) {
        delete sources[k];
      }
    }
  }
  for (const [k, s] of Object.entries(sources)) {
    if (Math.max(0, Math.floor(Number(s?.value) || 0)) <= 0) delete sources[k];
  }
  const residue = storedTempHP(actor) - sumTempHPSources(getTempHPSources(actor));
  if (residue > 0) {
    const prev = sources[MANUAL_TEMP_HP_KEY];
    sources[MANUAL_TEMP_HP_KEY] = manualSource(Math.max(0, prev?.value ?? 0) + residue, prev);
  }
  return sources;
}

function sortedConsumptionKeys(sources: TempHPSourcesFlag): string[] {
  return Object.keys(sources).sort((a, b) => {
    const sa = sources[a];
    const sb = sources[b];
    const ka = tempHPKindPriority(sa.kind);
    const kb = tempHPKindPriority(sb.kind);
    if (ka !== kb) return ka - kb;
    return (Number(sa.createdAt) || 0) - (Number(sb.createdAt) || 0);
  });
}

/** Take `amount` from the pools in consumption order (mutates `sources`). */
function drainSources(sources: TempHPSourcesFlag, amount: number): TempHPAbsorbed[] {
  const out: TempHPAbsorbed[] = [];
  let toReduce = Math.max(0, Math.floor(amount));
  for (const k of sortedConsumptionKeys(sources)) {
    if (toReduce <= 0) break;
    const s = sources[k];
    const before = Math.max(0, Math.floor(Number(s.value) || 0));
    const take = Math.min(before, toReduce);
    if (take <= 0) continue;
    s.value = before - take;
    toReduce -= take;
    out.push({
      key: k,
      name: String(s.origin?.name || 'Temp HP'),
      ownerKind: s.origin?.ownerKind ?? 'passive',
      taken: take,
      left: s.value,
    });
    if (s.value <= 0) delete sources[k];
  }
  return out;
}

async function safeActorUpdate(actor: any, patch: Record<string, unknown>): Promise<void> {
  if (!actor || !patch || !Object.keys(patch).length) return;
  try {
    // P0: player-initiated writes against unowned NPCs must use the GM relay
    // (same path as HP apply). Direct actor.update fails silently for those.
    const { updateActorViaGm } = await import('./gm-relay.js');
    await updateActorViaGm(actor, patch);
  } catch (err) {
    console.warn('Mastery System | [passive-triggers] actor.update failed', err);
  }
}

/**
 * Build a Foundry-compatible update patch that replaces the `tempHPSources`
 * record with the given `nextSources`: every key present in `previousKeys`
 * but missing from `nextSources` is explicitly deleted via `-=key`.
 */
function buildSourcesPatch(
  nextSources: TempHPSourcesFlag,
  previousKeys: string[],
  opts: { hardDelete?: boolean } = {},
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    'system.health.tempHP': sumTempHPSources(nextSources),
  };
  const nextKeySet = new Set(Object.keys(nextSources));
  for (const k of previousKeys) {
    if (!nextKeySet.has(k)) {
      if (opts.hardDelete) {
        patchForcedDelete(patch, `${FLAG_BASE}.${k}`);
      } else {
        // A spent pool is zeroed, not deleted: a ForcedDeletion does not survive
        // the player → GM relay (sockets send it as `{}`, which merges as a no-op),
        // so a depleted Stone pool stayed at 40. Every reader ignores value 0;
        // combat end removes the keys for good.
        patch[`${FLAG_BASE}.${k}.value`] = 0;
      }
    }
  }
  for (const [k, v] of Object.entries(nextSources)) {
    patch[`${FLAG_BASE}.${k}`] = v;
  }
  return patch;
}

/**
 * Build the stable key that identifies one trigger-pool source. The optional
 * `ownerKind` prefix (`'passive'` / `'buff'`) is prepended to avoid collisions
 * between a passive item's id and an ActiveEffect's id. When omitted, the
 * legacy 2-arg form `<ownerId>:<triggerKind>` is produced for backward
 * compatibility with sources written by 0.4.272.
 */
export function makeSourceKey(ownerId: string, triggerKind: TriggerKind): string;
export function makeSourceKey(
  ownerKind: 'passive' | 'buff',
  ownerId: string,
  triggerKind: TriggerKind,
): string;
export function makeSourceKey(...args: string[]): string {
  if (args.length === 3) {
    const [ownerKind, ownerId, triggerKind] = args;
    return `${ownerKind}:${ownerId}:${triggerKind}`;
  }
  const [ownerId, triggerKind] = args;
  return `${ownerId}:${triggerKind}`;
}

/** Descriptor for one trigger source (passive slot or active buff effect). */
interface TriggerOwner {
  ownerKind: 'passive' | 'buff';
  ownerId: string;
  name: string;
  mechanics: PowerMechanics;
  /** Structured catalog id when known (K8.b / R2 — Phasing sanction). */
  templateId?: string | null;
}

/**
 * Collect every trigger-eligible owner currently attached to the actor: slot-
 * activated passives and live ActiveEffects flagged `activeBuff`. The returned
 * list is deterministic: passives in slot order first, then buffs in effect-
 * collection order.
 */
function collectTriggerOwners(actor: any): TriggerOwner[] {
  const owners: TriggerOwner[] = [];

  // 1) Passive slots
  const slots = getPassiveSlots(actor);
  const items = (actor as any).items;
  for (const slot of slots) {
    if (!slot.active || !slot.passive) continue;
    const pid = String(slot.passive.id ?? '').trim();
    if (!pid) continue;
    let powerItem: any = null;
    try {
      powerItem = items?.get?.(pid) ?? null;
      if (!powerItem && Array.isArray(items)) {
        powerItem = items.find(
          (it: any) => it?.id === pid || it?._id === pid || it?.name === slot.passive?.name,
        );
      }
      if (!powerItem && items && typeof items[Symbol.iterator] === 'function') {
        for (const it of Array.from(items) as any[]) {
          if (it?.id === pid || it?._id === pid || it?.name === slot.passive?.name) {
            powerItem = it;
            break;
          }
        }
      }
    } catch {
      powerItem = null;
    }
    if (!powerItem) continue;
    const mech = resolvePowerMechanics(powerItem);
    if (!mech || mech.applyWhen !== 'passive-slotted-active') continue;
    owners.push({
      ownerKind: 'passive',
      ownerId: pid,
      name: slot.passive.name ?? powerItem.name ?? 'Passive',
      mechanics: mech,
      templateId: powerItem?.system?.templateId
        ? String(powerItem.system.templateId)
        : null,
    });
  }

  // 2) ActiveEffect buffs (created by activateActiveBuff in src/utils/active-buffs.ts)
  const effects = (actor as any)?.effects;
  if (effects) {
    const iter: any[] =
      typeof effects[Symbol.iterator] === 'function'
        ? Array.from(effects)
        : Array.isArray(effects)
          ? effects
          : [];
    for (const effect of iter) {
      const owner = buildBuffOwner(actor, effect);
      if (owner) owners.push(owner);
    }
  }

  return owners;
}

/**
 * Resolve the PowerMechanics snapshot stored on an ActiveEffect flagged as an
 * active buff. Prefers the inline snapshot written by activateActiveBuff
 * (robust against later item deletion); falls back to the live catalog via
 * `resolvePowerMechanics` when the flag is missing mechanics but still
 * references a `powerId`.
 */
function buildBuffOwner(actor: any, effect: any): TriggerOwner | null {
  const flags = effect?.flags?.['mastery-system'];
  if (!flags || flags.activeBuff !== true) return null;

  let mech: PowerMechanics | null = null;
  if (flags.mechanics && typeof flags.mechanics === 'object') {
    mech = flags.mechanics as PowerMechanics;
  } else if (flags.powerId) {
    const items = (actor as any).items;
    let powerItem: any = null;
    try {
      powerItem = items?.get?.(flags.powerId) ?? null;
      if (!powerItem && Array.isArray(items)) {
        powerItem = items.find(
          (it: any) => it?.id === flags.powerId || it?._id === flags.powerId,
        );
      }
    } catch {
      powerItem = null;
    }
    mech = resolvePowerMechanics(powerItem);
  }
  if (!mech || mech.applyWhen !== 'activeBuff-active') return null;

  const effectId = String(effect?.id ?? effect?._id ?? '').trim();
  if (!effectId) return null;

  return {
    ownerKind: 'buff',
    ownerId: effectId,
    name: flags.powerName ?? effect?.name ?? 'Active Buff',
    mechanics: mech,
    templateId: flags.powerTemplateId
      ? String(flags.powerTemplateId)
      : flags.buffTemplateId
        ? String(flags.buffTemplateId)
        : null,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Upsert a single Temp HP source. The actor mirror `system.health.tempHP`
 * is adjusted by the delta so manual residuals stay intact.
 *
 * Exposed primarily for tests and future callers (e.g. activeBuff-applied
 * Temp HP). The main dispatcher `applyPassiveTrigger` uses an inlined
 * batched version so it only writes once per trigger.
 */
export async function upsertTempHPSource(
  actor: any,
  key: string,
  source: TempHPSource,
): Promise<void> {
  if (!actor || !key) return;
  const prevKeys = Object.keys(getTempHPSources(actor));
  const next = reconcileTempHPSources(actor);
  if (Math.max(0, Math.floor(Number(source.value) || 0)) > 0) next[key] = source;
  else delete next[key];
  await safeActorUpdate(actor, buildSourcesPatch(next, prevKeys));
}

/** Remove one source by key; the total drops by exactly that pool. */
export async function removeTempHPSource(actor: any, key: string): Promise<number> {
  if (!actor || !key) return 0;
  const prevKeys = Object.keys(getTempHPSources(actor));
  const next = reconcileTempHPSources(actor);
  const removed = Math.max(0, Math.floor(Number(next[key]?.value) || 0));
  if (!prevKeys.includes(key) && removed <= 0) return 0;
  delete next[key];
  await safeActorUpdate(actor, buildSourcesPatch(next, prevKeys));
  return removed;
}

/** Vitality Stone Temporary HP as its own pool (until depleted or combat end). */
export async function grantStoneTempHP(actor: any, amount: number, combat?: any): Promise<number> {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!actor || n <= 0) return 0;
  const existing = getTempHPSources(actor)[STONE_TEMP_HP_KEY];
  await upsertTempHPSource(actor, STONE_TEMP_HP_KEY, {
    value: n,
    declared: n,
    kind: 'one-shot',
    origin: { ownerKind: 'stone', powerId: 'vitality.tempHp', name: 'Stone: Temporary HP', triggerKind: 'stone' },
    combatId: String(combat?.id ?? (globalThis as any).game?.combat?.id ?? ''),
    createdAt: existing?.createdAt ?? Date.now(),
  });
  return n;
}

/**
 * Flat patch that turns a direct write of the Temp HP total (sheet input,
 * GM edit, rest/reset) into source changes: a raise goes to the manual pool,
 * a reduction drains pools in damage order.
 */
export function buildTempHPTotalPatch(actor: any, total: number): Record<string, unknown> {
  const target = Math.max(0, Math.floor(Number(total) || 0));
  const prevKeys = Object.keys(getTempHPSources(actor));
  const next = reconcileTempHPSources(actor);
  const current = sumTempHPSources(next);
  if (target > current) {
    const prev = next[MANUAL_TEMP_HP_KEY];
    next[MANUAL_TEMP_HP_KEY] = manualSource(Math.max(0, prev?.value ?? 0) + (target - current), prev);
  } else if (target < current) {
    drainSources(next, current - target);
  }
  return buildSourcesPatch(next, prevKeys);
}

function setNestedPath(target: Record<string, any>, path: string, value: unknown): void {
  const parts = path.split('.');
  let node = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!node[p] || typeof node[p] !== 'object') node[p] = {};
    node = node[p];
  }
  node[parts[parts.length - 1]] = value;
}

function touchesTempHPSources(changed: Record<string, any>): boolean {
  if (Object.keys(changed).some((k) => k.startsWith('flags.mastery-system.') && k.includes('tempHPSources'))) {
    return true;
  }
  const ms = changed.flags?.['mastery-system'];
  if (!ms || typeof ms !== 'object') return false;
  return Object.keys(ms).some((k) => k.includes('tempHPSources'));
}

/**
 * `_preUpdate` guard: a write of `system.health.tempHP` that does not come
 * with a sources patch is re-expressed through the pools. Returns true when
 * `changed` was rewritten.
 */
export function rewriteDirectTempHPWrite(actor: any, changed: Record<string, any>): boolean {
  if (!actor || !changed || typeof changed !== 'object') return false;
  const flat = Object.prototype.hasOwnProperty.call(changed, 'system.health.tempHP');
  const health = changed.system?.health;
  const nested = !!health && typeof health === 'object' && Object.prototype.hasOwnProperty.call(health, 'tempHP');
  if (!flat && !nested) return false;
  if (touchesTempHPSources(changed)) return false;
  const total = flat ? changed['system.health.tempHP'] : health.tempHP;
  const patch = buildTempHPTotalPatch(actor, Number(total));
  for (const [path, value] of Object.entries(patch)) {
    if (flat) changed[path] = value;
    else setNestedPath(changed, path, value);
  }
  return true;
}

export interface TempHPSourceSummary {
  key: string;
  name: string;
  ownerKind: NonNullable<TempHPSource['origin']['ownerKind']>;
  value: number;
}

/** Live pools in consumption order (for tooltips / sheet breakdown). */
export function describeTempHPSources(actor: any): TempHPSourceSummary[] {
  const sources = getTempHPSources(actor);
  return sortedConsumptionKeys(sources)
    .map((k) => ({
      key: k,
      name: String(sources[k].origin?.name || 'Temp HP'),
      ownerKind: sources[k].origin?.ownerKind ?? 'passive',
      value: Math.max(0, Math.floor(Number(sources[k].value) || 0)),
    }))
    .filter((s) => s.value > 0);
}

const TEMP_HP_KIND_LABEL: Record<string, string> = {
  passive: 'Passive',
  buff: 'Active Buff',
  stone: 'Stone',
  reaction: 'Reaction',
  manual: 'Manual',
};

export function tempHPKindLabel(kind: string | undefined): string {
  return TEMP_HP_KIND_LABEL[String(kind ?? 'passive')] ?? 'Temp HP';
}

/** "Stone: Temporary HP 20 · Aegis 12" style one-liner. */
export function formatTempHPSources(actor: any): string {
  return describeTempHPSources(actor)
    .map((s) => (s.ownerKind === 'manual' ? `${tempHPKindLabel(s.ownerKind)} ${s.value}` : `${s.name} ${s.value}`))
    .join(' · ');
}

/**
 * Apply a trigger to every slot-activated passive on the actor whose
 * mechanics block declares `triggers[triggerKind]`. Rolls dice-strings as
 * needed, merges the resulting pools into the actor's `tempHPSources` map,
 * and synchronises the scalar mirror in a single `actor.update`.
 *
 * Idempotence:
 * - `combatStart` skips sources that already exist for the given combatId
 *   (so re-firing the hook does not reroll pools).
 * - `turnStartSelf` always re-evaluates and raises the pool to at least the
 *   declared value; never lowers it.
 */
export async function applyPassiveTrigger(
  actor: any,
  triggerKind: TriggerKind,
  combat: any,
): Promise<void> {
  if (!actor) return;
  const owners = collectTriggerOwners(actor);
  if (owners.length === 0) return;
  await applyTriggerToOwners(actor, owners, [triggerKind], combat);
}

/**
 * Fire every trigger kind declared on a freshly-activated ActiveEffect buff.
 * Called from the `createActiveEffect` hook so that a buff activated mid-combat
 * immediately materialises its one-shot Temp HP (combatStart) and its refresh
 * pool floor (turnStartSelf) without waiting for the next turn or the next
 * combat.
 *
 * Semantics when activated outside combat (`combat == null`): we still roll
 * the one-shot pool and record a `combatId: ''` source so the consume/cleanup
 * pipeline behaves consistently; `combatEnd` / `deleteCombat` won't touch it
 * (no combat id to match), but `deleteActiveEffect` will via the buff-specific
 * cleanup path.
 */
export async function applyBuffTriggersOnActivate(
  actor: any,
  effect: any,
  combat: any,
): Promise<void> {
  if (!actor || !effect) return;
  const owner = buildBuffOwner(actor, effect);
  if (!owner) return;
  await applyTriggerToOwners(actor, [owner], ['combatStart', 'turnStartSelf'], combat);
}

/**
 * Shared implementation for both the scheduled dispatcher
 * (`applyPassiveTrigger`) and the buff-activation fast-path
 * (`applyBuffTriggersOnActivate`). Processes a fixed list of trigger owners
 * and kinds and writes the resulting Temp-HP mutations in a single actor
 * update so the mirror never drifts from the sources map.
 */
async function applyTriggerToOwners(
  actor: any,
  owners: TriggerOwner[],
  triggerKinds: TriggerKind[],
  combat: any,
): Promise<void> {
  const combatId = String(combat?.id ?? '');
  const prevKeys = Object.keys(getTempHPSources(actor));
  const sources = reconcileTempHPSources(actor);
  let anyChange = false;

  for (const owner of owners) {
    // Phasing: combatStart passive grants base charges; buff augment layers.
    if (triggerKinds.includes('combatStart')) {
      const phasing = owner.mechanics.phasing;
      // R2: pass structured templateId so identity-primary sanction can decide.
      if (phasing && isSanctionedPhasingName(owner.name, owner.ownerKind, owner.templateId)) {
        if (owner.ownerKind === 'passive' && phasing.combatStart?.charges && phasing.combatStart.charges > 0) {
          await grantPhasingCharges(actor, combat, phasing.combatStart.charges, {
            ownerKind: 'passive',
            ownerId: owner.ownerId,
            name: owner.name,
          });
        } else if (owner.ownerKind === 'buff' && phasing.augment?.addCharges && phasing.augment.addCharges > 0) {
          await augmentPhasingCharges(actor, combat, phasing.augment.addCharges, {
            ownerKind: 'buff',
            ownerId: owner.ownerId,
            name: owner.name,
          });
        }
      } else if (phasing) {
        console.warn(
          `Mastery System | [phasing] rule violation: "${owner.name}" (${owner.ownerKind}) declared phasing but is not sanctioned. Ignored.`,
        );
      }
    }

    for (const triggerKind of triggerKinds) {
      // Active Buff: Temporary HP refreshes at Preparation, not at Turn Start.
      if (
        owner.ownerKind === 'buff' &&
        triggerKind === 'turnStartSelf' &&
        (owner.mechanics as any)?.preparationTempHP === true
      ) {
        continue;
      }
      const triggerBlock = owner.mechanics.triggers?.[triggerKind];
      if (!triggerBlock) continue;
      const formula = triggerBlock.tempHP;
      if (!formula) continue;

      const key = makeSourceKey(owner.ownerKind, owner.ownerId, triggerKind);
      // Tolerate legacy 0.4.272 keys (no ownerKind prefix) for passive owners
      // so in-flight combats don't double-roll after upgrade.
      const legacyKey =
        owner.ownerKind === 'passive' ? makeSourceKey(owner.ownerId, triggerKind) : null;
      const existing = sources[key] ?? (legacyKey ? sources[legacyKey] : undefined);

      if (triggerKind === 'combatStart') {
        if (existing && existing.combatId === combatId && existing.kind === 'one-shot') {
          continue;
        }
        const rolled = await rollTempHPFormula(formula);
        if (rolled <= 0) continue;
        sources[key] = {
          value: rolled,
          declared: rolled,
          kind: 'one-shot',
          origin: {
            ownerKind: owner.ownerKind,
            powerId: owner.ownerId,
            name: owner.name,
            triggerKind,
          },
          combatId,
          createdAt: Date.now(),
        };
        if (legacyKey && legacyKey !== key && sources[legacyKey]) {
          delete sources[legacyKey];
        }
        anyChange = true;
      } else if (triggerKind === 'turnStartSelf') {
        const target = await rollTempHPFormula(formula);
        if (target <= 0) continue;
        const currentValue = existing?.value ?? 0;
        const newValue = Math.max(currentValue, target);
        sources[key] = {
          value: newValue,
          declared: target,
          kind: 'refresh',
          origin: {
            ownerKind: owner.ownerKind,
            powerId: owner.ownerId,
            name: owner.name,
            triggerKind,
          },
          combatId,
          createdAt: existing?.createdAt ?? Date.now(),
        };
        if (legacyKey && legacyKey !== key && sources[legacyKey]) {
          delete sources[legacyKey];
        }
        if (newValue !== currentValue || !existing || existing.combatId !== combatId) {
          anyChange = true;
        }
      }
    }
  }

  if (!anyChange) return;
  await safeActorUpdate(actor, buildSourcesPatch(sources, prevKeys));
}

/**
 * Remove every Temp HP source granted by a specific ActiveEffect buff. Called
 * from `deleteActiveEffect` so that when the buff expires or is manually
 * removed mid-combat, its pools disappear from the mirror without touching
 * sources owned by other passives or manual Temp HP residuals.
 */
export async function clearTempHPSourcesForBuffEffect(
  actor: any,
  effectId: string,
): Promise<void> {
  if (!actor || !effectId) return;
  const raw = getTempHPSources(actor);
  const prevKeys = Object.keys(raw);
  if (prevKeys.length === 0) return;
  const hadThisBuff = Object.values(raw).some(
    (src) => src.origin?.ownerKind === 'buff' && src.origin.powerId === effectId,
  );
  if (!hadThisBuff) return;

  const next: TempHPSourcesFlag = {};
  for (const [k, src] of Object.entries(reconcileTempHPSources(actor))) {
    if (src.origin?.ownerKind === 'buff' && src.origin.powerId === effectId) continue;
    next[k] = src;
  }
  await safeActorUpdate(actor, buildSourcesPatch(next, prevKeys));
}

export interface TempHPConsumptionPreview extends TempHPConsumptionResult {
  /**
   * Partial actor.update patch that applies the consumption. Callers that
   * also need to update other actor fields (e.g. health bars) should merge
   * this into their own update call to keep the write atomic.
   */
  patch: Record<string, unknown>;
}

function tempHPKindPriority(kind: TempHPSource['kind'] | undefined): number {
  if (kind === 'reaction-instance') return 0;
  if (kind === 'one-shot') return 1;
  return 2; // refresh + unknown
}

/**
 * Compute the result of consuming incoming damage from the actor's tempHP
 * pools **without** writing to the actor. Returns both the numeric result
 * and the update patch to apply. Useful for the damage pipeline, which
 * merges tempHP + bar updates into a single atomic `actor.update`.
 *
 * Consumption order:
 *   1. reaction-instance sources, oldest first;
 *   2. one-shot sources, oldest first;
 *   3. refresh sources, oldest first;
 *   4. any unsourced manual tempHP residual (mirror minus sources).
 */
export function previewTempHPConsumption(
  actor: any,
  incoming: number,
): TempHPConsumptionPreview {
  const damage = Math.max(0, Math.floor(Number(incoming) || 0));
  const emptyPatch: Record<string, unknown> = {};
  if (damage <= 0 || !actor) {
    return { reducedBy: 0, remainingDamage: Math.max(0, damage), patch: emptyPatch };
  }

  const prevKeys = Object.keys(getTempHPSources(actor));
  const sources = reconcileTempHPSources(actor);
  const total = sumTempHPSources(sources);
  if (total <= 0) {
    return { reducedBy: 0, remainingDamage: damage, patch: emptyPatch, breakdown: [] };
  }

  const absorbed = Math.min(total, damage);
  const breakdown = drainSources(sources, absorbed);

  return {
    reducedBy: absorbed,
    remainingDamage: damage - absorbed,
    patch: buildSourcesPatch(sources, prevKeys),
    breakdown,
  };
}

/**
 * Subtract incoming damage from the actor's tempHP pools in priority order.
 * Writes the resulting patch to the actor and returns the numeric result.
 * Use `previewTempHPConsumption` instead when you need to merge the patch
 * with other updates (e.g. health-bar changes) into a single write.
 */
export async function consumeTempHPFromSources(
  actor: any,
  incoming: number,
): Promise<TempHPConsumptionResult> {
  const preview = previewTempHPConsumption(actor, incoming);
  if (Object.keys(preview.patch).length > 0) {
    await safeActorUpdate(actor, preview.patch);
  }
  return { reducedBy: preview.reducedBy, remainingDamage: preview.remainingDamage };
}

const REACTION_INSTANCE_KEY_PREFIX = 'reaction:instance:';

/**
 * Grant Temporary HP that protects only the next (triggering) damage instance.
 * Unused remainder must be cleared via {@link clearReactionInstanceTempHP}.
 */
export async function grantReactionInstanceTempHP(
  actor: any,
  amount: number,
  opts?: { combat?: any; powerName?: string },
): Promise<number> {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!actor || n <= 0) return 0;
  const combatId = String(opts?.combat?.id ?? (globalThis as any).game?.combat?.id ?? '');
  const key = `${REACTION_INSTANCE_KEY_PREFIX}${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
  const source: TempHPSource = {
    value: n,
    declared: n,
    kind: 'reaction-instance',
    origin: {
      ownerKind: 'reaction',
      powerId: key,
      name: opts?.powerName || 'Reaction Temporary HP',
      triggerKind: 'reactionInstance',
    },
    combatId,
    createdAt: Date.now(),
  };
  await upsertTempHPSource(actor, key, source);
  return n;
}

/**
 * Strip any unused Reaction-instance Temporary HP after the triggering damage
 * instance has resolved. Does not touch Passive / Buff / Stone Temp HP.
 */
export async function clearReactionInstanceTempHP(actor: any): Promise<number> {
  if (!actor) return 0;
  const prevKeys = Object.keys(getTempHPSources(actor));
  if (prevKeys.length === 0) return 0;

  let removed = 0;
  const next: TempHPSourcesFlag = {};
  for (const [k, src] of Object.entries(reconcileTempHPSources(actor))) {
    if (src.kind === 'reaction-instance' || src.origin?.ownerKind === 'reaction') {
      removed += Math.max(0, Number(src.value) || 0);
      continue;
    }
    next[k] = src;
  }
  if (removed <= 0) return 0;
  await safeActorUpdate(actor, buildSourcesPatch(next, prevKeys));
  return removed;
}

/**
 * Remove every sourced temp-HP pool for the given combat (or all of them, if
 * no combat is passed — use the no-arg form defensively on `deleteCombat`).
 *
 * The mirror `system.health.tempHP` is decremented by the removed portion
 * only; any unsourced residual (GM-set, ritual-derived, …) stays on the
 * actor.
 */
export async function clearTempHPSourcesOnCombatEnd(
  actor: any,
  combat?: any,
): Promise<void> {
  if (!actor) return;
  // Spent (value 0) pools are removed here too, so they do not pile up across fights.
  const sources: TempHPSourcesFlag = {};
  for (const [k, v] of Object.entries(getStoredTempHPSourceEntries(actor))) {
    sources[k] = { ...v, origin: { ...v.origin } };
  }
  const prevKeys = Object.keys(sources);
  if (prevKeys.length === 0) return;

  const combatId = combat?.id ? String(combat.id) : null;
  // Match this combat, plus stale/empty combatIds left from a prior fight or
  // buffs activated with no combat — those must not linger and stack later.
  const toRemove = combatId
    ? prevKeys.filter((k) => {
        const sid = String(sources[k].combatId ?? '');
        return !sid || sid === combatId;
      })
    : prevKeys.slice();
  if (toRemove.length === 0) return;

  let residue = Math.max(0, storedTempHP(actor) - sumTempHPSources(sources));
  for (const k of toRemove) {
    if (sources[k].origin?.ownerKind === 'manual') residue += Math.max(0, Math.floor(Number(sources[k].value) || 0));
    delete sources[k];
  }

  const patch = buildSourcesPatch(sources, prevKeys, { hardDelete: true });
  patch['system.health.tempHP'] = sumTempHPSources(sources) + residue;
  await safeActorUpdate(actor, patch);
}

/**
 * Iterate every actor attached to the combat's combatants. Handles both
 * Collection-backed (Foundry) and plain-array (tests) combatant stores.
 */
export function getCombatActors(combat: any): any[] {
  if (!combat) return [];
  const combatants = combat.combatants;
  if (!combatants) return [];
  const iter: any[] =
    typeof combatants[Symbol.iterator] === 'function'
      ? Array.from(combatants)
      : Array.isArray(combatants)
        ? combatants
        : [];
  const out: any[] = [];
  const seen = new Set<string>();
  for (const c of iter) {
    const actor = c?.actor;
    if (!actor) continue;
    const id = String(actor.id ?? actor._id ?? out.length);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(actor);
  }
  return out;
}

/**
 * Convenience: apply a trigger to every combatant in the combat, one at a
 * time (sequentially — avoids racing `actor.update` calls).
 */
export async function applyPassiveTriggerToCombat(
  triggerKind: TriggerKind,
  combat: any,
): Promise<void> {
  const actors = getCombatActors(combat);
  for (const actor of actors) {
    await applyPassiveTrigger(actor, triggerKind, combat);
    if (triggerKind === 'combatStart') {
      try {
        const { grantPassiveCombatCharges } = await import('./passive-combat-charges.js');
        await grantPassiveCombatCharges(actor, combat);
      } catch (err) {
        console.warn('Mastery System | Passive Critical/Maximization grant failed', err);
      }
    }
  }
}

/** Convenience: clear sources on every combatant in the combat. */
export async function clearTempHPSourcesForCombat(combat: any): Promise<void> {
  const actors = getCombatActors(combat);
  const seen = new Set(actors.map((a) => String(a?.id ?? a?._id ?? '')));
  // deleteCombat often clears combatant.actor before hooks run — still wipe
  // leftover Temp HP on world actors so the next fight cannot stack on residue.
  const col = (globalThis as any).game?.actors;
  const world: any[] = col
    ? Array.isArray(col)
      ? col
      : Array.isArray(col.contents)
        ? col.contents
        : typeof col[Symbol.iterator] === 'function'
          ? Array.from(col)
          : []
    : [];
  for (const actor of world) {
    const id = String(actor?.id ?? actor?._id ?? '');
    if (!id || seen.has(id)) continue;
    const temp = Math.max(0, Math.floor(Number(actor?.system?.health?.tempHP ?? 0) || 0));
    const sources = getStoredTempHPSourceEntries(actor);
    if (temp <= 0 && Object.keys(sources).length === 0) continue;
    seen.add(id);
    actors.push(actor);
  }
  for (const actor of actors) {
    await clearTempHPSourcesOnCombatEnd(actor, combat);
  }
}
