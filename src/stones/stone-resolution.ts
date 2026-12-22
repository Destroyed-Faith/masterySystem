/**
 * Stone assignment commit → resolution queue.
 *
 * Placing Stones only plans. Confirm pays once, applies powers whose effect
 * is already determined, and queues powers that still need a target.
 * Tickets are idempotent: the same id is never inserted twice, and a
 * resolved ticket is never rolled again.
 */

import { STONE_POWERS, resolveStonePowerId, scaleStoneTier } from './stone-powers.js';
import { healStressFromBars } from '../utils/calculations.js';

export interface StoneBar {
  current: number;
  max: number;
  name?: string;
  penalty?: number;
}

function finiteBarNumber(value: unknown): number {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Foundry 14 stores bar fields as DataModel getters. Object spread drops them,
 * so a wounded bar looks like 0/0 and healing reports "0 short of maximum".
 */
export function readStoneBar(bar: any): StoneBar {
  const name = bar?.name != null ? String(bar.name) : undefined;
  return {
    ...(name !== undefined ? { name } : {}),
    current: finiteBarNumber(bar?.current),
    max: finiteBarNumber(bar?.max),
    penalty: finiteBarNumber(bar?.penalty),
  };
}

export function readBarList(bars: unknown): any[] {
  if (Array.isArray(bars)) return bars;
  if (!bars || typeof bars !== 'object') return [];
  const record = bars as Record<string, unknown> & { values?: () => Iterable<unknown>; size?: number };
  if (typeof record.values === 'function' && typeof record.size === 'number') {
    return [...record.values()];
  }
  const keys = Object.keys(record).filter((key) => /^\d+$/.test(key));
  if (!keys.length) return [];
  return keys.sort((a, b) => Number(a) - Number(b)).map((key) => record[key]);
}

export function readHealthSnapshot(track: any): HealthSnapshot | null {
  const bars = readBarList(track?.bars);
  if (!bars.length) return null;
  return {
    bars: bars.map((bar) => readStoneBar(bar)),
    currentBar: finiteBarNumber(track?.currentBar),
  };
}

/**
 * Unlinked tokens share the world actor id, but combat HP lives on the token
 * actor. `game.actors.get(id)` and the action-economy owner are the prototype,
 * whose bars are still full.
 */
export function resolveHealthActor(
  id: string,
  source: { id?: string; isToken?: boolean } | null | undefined,
  combatants: readonly { actorId?: string; actor?: any }[] | null | undefined,
  worldActor: any,
  preferred?: { actorId?: string; actor?: any } | null,
): any | null {
  const wanted = String(id || '');
  if (!wanted) return null;
  const preferredId = String(preferred?.actorId || preferred?.actor?.id || '');
  if (preferred?.actor && preferredId === wanted) return preferred.actor;
  for (const combatant of combatants || []) {
    const actorId = String(combatant?.actorId || combatant?.actor?.id || '');
    if (actorId === wanted && combatant?.actor) return combatant.actor;
  }
  if (source?.isToken && String(source.id || '') === wanted) return source;
  if (worldActor && String(worldActor.id || '') === wanted) return worldActor;
  if (String(source?.id || '') === wanted) return source;
  return null;
}

export const STONE_RESOLUTION_QUEUE_FLAG = 'stoneResolutionQueue';

export type StoneResolutionKind = 'passive' | 'automatic' | 'interactive';

/**
 * Powers whose committed rank still needs a target or another player choice.
 * Healing and Stress Healing roll in the queue. The others keep their existing
 * apply (prompt or pending flag) and run only after confirm.
 */
const INTERACTIVE_STONE_POWER_IDS = new Set<string>([
  'resolve.healing',
  'agility.safeMovement',
  'influence.cleanse',
  'influence.inspire',
  'influence.notATarget',
  'wits.reactionDenial',
  'wits.movementReduction',
]);

export type StoneResolutionStatus = 'pending' | 'resolved';

export interface StoneResolutionTicket {
  id: string;
  powerId: string;
  tier: number;
  status: StoneResolutionStatus;
}

export interface StoneResolutionQueue {
  combatId: string;
  round: number;
  tickets: StoneResolutionTicket[];
}

export interface PlannedStonePower {
  powerId: string;
  tier: number;
}

export interface AssignmentSimulation {
  locked: boolean;
  /** Automatic and passive powers already applied, `${powerId}:${tier}`. */
  fired: string[];
  queue: StoneResolutionQueue | null;
}

export interface StoneTargetCandidate {
  id: string;
  name: string;
  self: boolean;
  /** Null when the token distance cannot be measured. */
  distanceM: number | null;
}

export interface HealthSnapshot {
  bars: StoneBar[];
  currentBar: number;
}

export function stoneResolutionKind(powerId: string): StoneResolutionKind {
  const id = resolveStonePowerId(powerId);
  if (INTERACTIVE_STONE_POWER_IDS.has(id)) return 'interactive';
  const power = STONE_POWERS[id];
  if (power?.category === 'passive') return 'passive';
  return 'automatic';
}

/** Allocation never executes a power. Confirm is the only commit point. */
export function effectsFromAllocation(): readonly string[] {
  return [];
}

export function stoneResolutionTicketId(
  combatId: string,
  round: number,
  powerId: string,
  tier: number,
): string {
  return `${combatId}:${round}:${resolveStonePowerId(powerId)}:${Math.floor(Number(tier) || 0)}`;
}

export function readStoneResolutionQueue(raw: unknown): StoneResolutionQueue | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Partial<StoneResolutionQueue>;
  if (typeof row.combatId !== 'string' || !Array.isArray(row.tickets)) return null;
  const tickets: StoneResolutionTicket[] = [];
  for (const ticket of row.tickets) {
    if (!ticket || typeof ticket !== 'object') continue;
    const id = String((ticket as StoneResolutionTicket).id || '');
    const powerId = resolveStonePowerId(String((ticket as StoneResolutionTicket).powerId || ''));
    const tier = Math.floor(Number((ticket as StoneResolutionTicket).tier) || 0);
    const status = (ticket as StoneResolutionTicket).status === 'resolved' ? 'resolved' : 'pending';
    if (!id || !powerId || tier < 1) continue;
    tickets.push({ id, powerId, tier, status });
  }
  return {
    combatId: row.combatId,
    round: Math.floor(Number(row.round) || 0),
    tickets,
  };
}

export function pendingStoneResolutions(queue: StoneResolutionQueue | null | undefined): StoneResolutionTicket[] {
  if (!queue) return [];
  return queue.tickets.filter((ticket) => ticket.status === 'pending');
}

/**
 * Add interactive powers for this combat round. Resolved ids stay resolved.
 * A second confirm with the same power does not create another ticket.
 */
export function enqueueStoneResolutions(
  existing: StoneResolutionQueue | null | undefined,
  combatId: string,
  round: number,
  incoming: readonly PlannedStonePower[],
): StoneResolutionQueue {
  const same =
    !!existing && existing.combatId === combatId && Number(existing.round) === Number(round);
  const tickets = same ? existing.tickets.map((ticket) => ({ ...ticket })) : [];
  for (const row of incoming) {
    if (stoneResolutionKind(row.powerId) !== 'interactive') continue;
    const tier = Math.floor(Number(row.tier) || 0);
    if (tier < 1) continue;
    const id = stoneResolutionTicketId(combatId, round, row.powerId, tier);
    if (tickets.some((ticket) => ticket.id === id)) continue;
    tickets.push({
      id,
      powerId: resolveStonePowerId(row.powerId),
      tier,
      status: 'pending',
    });
  }
  return { combatId, round, tickets };
}

export function markStoneResolutionResolved(
  queue: StoneResolutionQueue,
  ticketId: string,
): StoneResolutionQueue {
  return {
    ...queue,
    tickets: queue.tickets.map((ticket) =>
      ticket.id === ticketId ? { ...ticket, status: 'resolved' } : { ...ticket },
    ),
  };
}

export function splitCommitEffects(powers: readonly PlannedStonePower[]): {
  onCommit: PlannedStonePower[];
  interactive: PlannedStonePower[];
} {
  const onCommit: PlannedStonePower[] = [];
  const interactive: PlannedStonePower[] = [];
  for (const power of powers) {
    if (stoneResolutionKind(power.powerId) === 'interactive') interactive.push(power);
    else onCommit.push(power);
  }
  return { onCommit, interactive };
}

/**
 * Confirm applies each automatic/passive power once and locks the assignment.
 * A later call (view-only reopen, refresh) does not fire them again.
 */
export function simulateConfirmAssignment(
  state: AssignmentSimulation,
  args: {
    combatId: string;
    round: number;
    powers: readonly PlannedStonePower[];
    onAutomatic: (power: PlannedStonePower) => void;
  },
): AssignmentSimulation {
  if (state.locked) {
    return {
      locked: true,
      fired: [...state.fired],
      queue: state.queue
        ? { ...state.queue, tickets: state.queue.tickets.map((ticket) => ({ ...ticket })) }
        : null,
    };
  }
  const { onCommit, interactive } = splitCommitEffects(args.powers);
  const fired = [...state.fired];
  for (const power of onCommit) {
    const key = `${resolveStonePowerId(power.powerId)}:${power.tier}`;
    if (fired.includes(key)) continue;
    args.onAutomatic(power);
    fired.push(key);
  }
  return {
    locked: true,
    fired,
    queue: enqueueStoneResolutions(state.queue, args.combatId, args.round, interactive),
  };
}

export function healingRankProfile(
  tier: number,
  masteryRank = 2,
): { dice: number; rangeM: number; maxTargets: number } {
  const mr = Math.max(1, Math.floor(Number(masteryRank) || 2));
  return {
    dice: 2 * mr,
    rangeM: scaleStoneTier([2, 4, 8, 16], tier),
    maxTargets: scaleStoneTier([1, 2, 4, 8], tier),
  };
}

export function cleanseRankProfile(
  tier: number,
  masteryRank = 2,
): { value: number; rangeM: number; maxTargets: number } {
  const mr = Math.max(1, Math.floor(Number(masteryRank) || 2));
  return {
    value: 2 * mr,
    rangeM: 20,
    maxTargets: scaleStoneTier([1, 2, 4, 8], tier),
  };
}

/** Single focus: one chosen creature receives double Cleanse. */
export function cleanseValueForTargetCount(base: number, targetCount: number): number {
  const n = Math.max(0, Math.floor(Number(base) || 0));
  return targetCount === 1 ? n * 2 : n;
}

export function stressHealingRankProfile(tier: number): { dice: number; rangeM: number } {
  return {
    dice: scaleStoneTier([1, 2, 3, 4], tier),
    rangeM: scaleStoneTier([2, 4, 8, 16], tier),
  };
}

/** Self is always legal. An ally counts only when the measured distance is inside range. */
export function isLegalStoneTarget(candidate: StoneTargetCandidate, rangeM: number): boolean {
  if (candidate.self) return true;
  if (candidate.distanceM == null || !Number.isFinite(candidate.distanceM)) return false;
  return candidate.distanceM <= rangeM;
}

export function legalStoneTargets(
  candidates: readonly StoneTargetCandidate[],
  rangeM: number,
): StoneTargetCandidate[] {
  return candidates.filter((candidate) => isLegalStoneTarget(candidate, rangeM));
}

export function hpRestoredFromRoll(current: number, max: number, rolled: number): number {
  const cur = Math.max(0, Math.floor(Number(current) || 0));
  const cap = Math.max(cur, Math.floor(Number(max) || 0));
  const roll = Math.max(0, Math.floor(Number(rolled) || 0));
  return Math.max(0, Math.min(roll, cap - cur));
}

function barStillHasHp(bar: StoneBar | undefined): boolean {
  const max = Math.max(0, Math.floor(Number(bar?.max) || 0));
  const current = Math.max(0, Math.floor(Number(bar?.current) || 0));
  return max > 0 && current > 0;
}

/**
 * Bar Resolve Healing may fill. A stored index that still has HP is that bar.
 * An index at 0 is Scarred — skip it and use the first bar that still has HP.
 * Returns -1 when every bar is empty (nothing for Healing to restore).
 */
export function healingTargetBarIndex(bars: readonly StoneBar[], storedIndex: number): number {
  const stored = Math.max(0, Math.min(Math.max(0, bars.length - 1), Math.floor(Number(storedIndex) || 0)));
  if (barStillHasHp(bars[stored])) return stored;
  return bars.findIndex((bar) => barStillHasHp(bar));
}

export function applyHealingToCurrentBar(
  health: HealthSnapshot,
  rolled: number,
): { bars: StoneBar[]; currentBar: number; restored: number; rolled: number } {
  const bars = (health.bars || []).map((bar) => readStoneBar(bar));
  const stored = Math.max(0, Math.min(Math.max(0, bars.length - 1), Math.floor(Number(health.currentBar) || 0)));
  const roll = Math.max(0, Math.floor(Number(rolled) || 0));
  const active = healingTargetBarIndex(bars, stored);
  if (active < 0 || !bars[active]) {
    return { bars, currentBar: stored, restored: 0, rolled: roll };
  }
  const before = Math.floor(Number(bars[active].current) || 0);
  const max = Math.max(0, Math.floor(Number(bars[active].max) || 0));
  const add = Math.min(Math.max(0, max - before), roll);
  bars[active].current = before + add;
  return { bars, currentBar: active, restored: add, rolled: roll };
}

export function stressRestoredFromBars(before: readonly StoneBar[], after: readonly StoneBar[]): number {
  const sum = (bars: readonly StoneBar[]) =>
    bars.reduce((total, bar) => total + Math.max(0, Math.floor(Number(bar?.current) || 0)), 0);
  return Math.max(0, sum(after) - sum(before));
}

export function applyStressHealingToBars(
  bars: readonly StoneBar[],
  currentBar: number,
  rolled: number,
): { bars: StoneBar[]; currentBar: number; restored: number; rolled: number } {
  const before = bars.map((bar) => readStoneBar(bar));
  const roll = Math.max(0, Math.floor(Number(rolled) || 0));
  const healed = healStressFromBars(before as any, currentBar, roll);
  return {
    bars: healed.bars,
    currentBar: healed.currentBar,
    restored: stressRestoredFromBars(before, healed.bars),
    rolled: roll,
  };
}

export function escapeStoneChat(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function healingChatContent(args: {
  sourceName: string;
  targetName: string;
  dice: number;
  rolled: number;
  restored: number;
}): string {
  const source = escapeStoneChat(args.sourceName);
  const target = escapeStoneChat(args.targetName);
  const cap =
    args.restored < args.rolled
      ? `<p>Rolled <strong>${args.rolled}</strong> (${args.dice}d8). <strong>${args.restored} HP restored</strong> — the current Health Bar was only ${args.restored} HP short of maximum.</p>`
      : `<p>Rolled <strong>${args.rolled}</strong> (${args.dice}d8). <strong>${args.restored} HP restored</strong>.</p>`;
  return `<div class="mastery-stone-resolution"><p><strong>${source}</strong> — Healing</p><p>Target: <strong>${target}</strong></p>${cap}</div>`;
}

export function stressHealingChatContent(args: {
  sourceName: string;
  targetName: string;
  dice: number;
  rolled: number;
  restored: number;
  rangeM: number;
}): string {
  const source = escapeStoneChat(args.sourceName);
  const target = escapeStoneChat(args.targetName);
  const cap =
    args.restored < args.rolled
      ? `<p>Rolled <strong>${args.rolled}</strong> (${args.dice}d8, ${args.rangeM} m). <strong>${args.restored} Stress removed</strong> — only ${args.restored} fit in the Stress bars.</p>`
      : `<p>Rolled <strong>${args.rolled}</strong> (${args.dice}d8, ${args.rangeM} m). <strong>${args.restored} Stress removed</strong>.</p>`;
  return `<div class="mastery-stone-resolution"><p><strong>${source}</strong> — Stress Healing</p><p>Target: <strong>${target}</strong></p>${cap}</div>`;
}

export async function resolveHealingSelection(args: {
  sourceName: string;
  tier: number;
  masteryRank?: number;
  candidates: readonly StoneTargetCandidate[];
  choose: (legal: readonly StoneTargetCandidate[]) => Promise<string | null>;
  chooseMany?: (legal: readonly StoneTargetCandidate[], maxTargets: number) => Promise<string[]>;
  roll: (formula: string) => Promise<number>;
  healthOf: (targetId: string) => HealthSnapshot | null;
  writeHealth: (targetId: string, health: HealthSnapshot) => Promise<void> | void;
  chat: (content: string) => Promise<void> | void;
}): Promise<{ ok: boolean; restored: number; targetId: string | null }> {
  const profile = healingRankProfile(args.tier, args.masteryRank ?? 2);
  if (profile.dice <= 0) return { ok: false, restored: 0, targetId: null };
  const legal = legalStoneTargets(args.candidates, profile.rangeM);
  let pickedIds: string[] = [];
  if (profile.maxTargets > 1 && args.chooseMany) {
    pickedIds = (await args.chooseMany(legal, profile.maxTargets))
      .map((id) => String(id || '').trim())
      .filter((id) => legal.some((candidate) => candidate.id === id));
    pickedIds = [...new Set(pickedIds)].slice(0, profile.maxTargets);
  } else {
    const picked = String((await args.choose(legal)) || '').trim();
    if (picked && legal.some((candidate) => candidate.id === picked)) pickedIds = [picked];
  }
  if (!pickedIds.length) {
    return { ok: false, restored: 0, targetId: null };
  }
  const rolled = Math.max(0, Math.floor(Number(await args.roll(`${profile.dice}d8`)) || 0));
  let restoredTotal = 0;
  const names: string[] = [];
  for (const picked of pickedIds) {
    const health = args.healthOf(picked);
    const applied = health
      ? applyHealingToCurrentBar(health, rolled)
      : { bars: [], currentBar: 0, restored: 0, rolled };
    if (health) {
      await args.writeHealth(picked, { bars: applied.bars, currentBar: applied.currentBar });
    }
    restoredTotal += applied.restored;
    names.push(legal.find((candidate) => candidate.id === picked)?.name || picked);
  }
  try {
    await args.chat(
      healingChatContent({
        sourceName: args.sourceName,
        targetName: names.join(', '),
        dice: profile.dice,
        rolled,
        restored: restoredTotal,
      }),
    );
  } catch {
    /* the HP write already happened; chat must not cause a second heal */
  }
  return { ok: true, restored: restoredTotal, targetId: pickedIds[0] ?? null };
}

export async function resolveStressHealingSelection(args: {
  sourceName: string;
  tier: number;
  candidates: readonly StoneTargetCandidate[];
  choose: (legal: readonly StoneTargetCandidate[]) => Promise<string | null>;
  roll: (formula: string) => Promise<number>;
  stressOf: (targetId: string) => HealthSnapshot | null;
  writeStress: (targetId: string, stress: HealthSnapshot) => Promise<void> | void;
  chat: (content: string) => Promise<void> | void;
}): Promise<{ ok: boolean; restored: number; targetId: string | null }> {
  const profile = stressHealingRankProfile(args.tier);
  if (profile.dice <= 0) return { ok: false, restored: 0, targetId: null };
  const legal = legalStoneTargets(args.candidates, profile.rangeM);
  const picked = String((await args.choose(legal)) || '').trim();
  if (!picked || !legal.some((candidate) => candidate.id === picked)) {
    return { ok: false, restored: 0, targetId: null };
  }
  const rolled = Math.max(0, Math.floor(Number(await args.roll(`${profile.dice}d8`)) || 0));
  const stress = args.stressOf(picked);
  const applied = stress
    ? applyStressHealingToBars(stress.bars, stress.currentBar, rolled)
    : { bars: [], currentBar: 0, restored: 0, rolled };
  if (stress) {
    await args.writeStress(picked, { bars: applied.bars, currentBar: applied.currentBar });
  }
  const targetName = legal.find((candidate) => candidate.id === picked)?.name || picked;
  try {
    await args.chat(
      stressHealingChatContent({
        sourceName: args.sourceName,
        targetName,
        dice: profile.dice,
        rolled: applied.rolled,
        restored: applied.restored,
        rangeM: profile.rangeM,
      }),
    );
  } catch {
    /* Stress is already written */
  }
  return { ok: true, restored: applied.restored, targetId: picked };
}
