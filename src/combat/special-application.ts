/**
 * Diminishing Special application helpers and Natural Special Recovery.
 *
 * The former global Round cap (4 × target Mastery Rank of newly applied
 * Diminishing Special points) is retired. Legitimate applications are no longer
 * clamped by that limit. Zone/Aura once-per-source / target / Round tracking
 * lives elsewhere (`spell-zones`, aura pulse) and is unchanged.
 *
 * Natural Recovery: after Ticks at the start of the creature's Turn, the
 * creature distributes Mastery Rank reduction across negative Diminishing
 * Specials (Stone Powers dialog: draft with +/−, then Apply, or Skip).
 * Unused reduction is lost. A confirmed Stone Powers plan applies at turn
 * start; otherwise the HUD can apply a single-Special choice. A Special that
 * reaches 0 ends.
 */

import { getEffect, getEffectBaseName, getEffectById } from '../utils/special-effects.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { readActiveSpecials, statusEntryId } from '../system/active-specials.js';
import { heavyPointsToClear, heavySpecialPointsUsed, heavyStoredDelta, naturalRecoveryPoints } from './heavy-specials.js';

/** @deprecated Legacy actor flag; no longer written by application. Kept for read/sync compatibility. */
export const SPECIAL_ROUND_APPS_FLAG = 'specialRoundApps';
export const NATURAL_RECOVERY_FLAG = 'naturalSpecialRecovery';
/** @deprecated Global 4×MR Round application cap removed (C06 / rules 2026-11-04). */
export const SPECIAL_APPLICATION_LIMIT_PER_MR = 0;

export interface SpecialRoundApps {
  combatId: string;
  round: number;
  counts: Record<string, number>;
}

export interface ApplicationClamp {
  applied: number;
  ignored: number;
  limit: number;
  usedThisRound: number;
}

function loc(key: string, fallback: string): string {
  const raw = (globalThis as any).game?.i18n?.localize?.(`MASTERY.specials.${key}`);
  return raw && raw !== `MASTERY.specials.${key}` ? raw : fallback;
}

function locFormat(key: string, data: Record<string, unknown>, fallback: string): string {
  const formatted = (globalThis as any).game?.i18n?.format?.(`MASTERY.specials.${key}`, data);
  if (formatted && formatted !== `MASTERY.specials.${key}`) return formatted;
  return fallback;
}

export function actorMasteryRank(actor: any): number {
  return getRulesMasteryRank(actor);
}

/**
 * @deprecated Global per-Round Diminishing Special application cap removed.
 * Always returns 0 (no limit). Callers must not clamp applications by this value.
 */
export function specialApplicationLimit(_masteryRank: number): number {
  return 0;
}

export function isDiminishingSpecialId(id: string | undefined | null): boolean {
  if (!id) return false;
  return getEffectById(id)?.category === 'diminishing';
}

/** Regeneration is diminishing but beneficial — Natural Recovery never targets it. */
export function isNegativeDiminishingSpecialId(id: string | undefined | null): boolean {
  if (!id) return false;
  const effect = getEffectById(id);
  if (!effect || effect.category !== 'diminishing') return false;
  return effect.polarity !== 'positive';
}

/**
 * HUD tokens: catalog negative diminishing, plus unknown valued stacks
 * that are not a known timed / until-used / positive effect.
 */
export function isHudTokenSpecialId(id: string | undefined | null, name?: string | null): boolean {
  if (isNegativeDiminishingSpecialId(id)) return true;
  const effect = (id && getEffectById(id)) || (name ? getEffect(name) : undefined);
  if (effect) return effect.category === 'diminishing' && effect.polarity !== 'positive';
  return !!(id || name);
}

export interface HudDiminishingSpecial {
  id: string;
  value: number;
  label: string;
}

/** Negative diminishing Specials with a live stack — the HUD token source. */
export function listHudDiminishingSpecials(actor: any): HudDiminishingSpecial[] {
  const rows = new Map<string, { value: number; label: string }>();
  for (const s of readActiveSpecials(actor)) {
    if (s.value <= 0 || !isHudTokenSpecialId(s.id)) continue;
    const prev = rows.get(s.id);
    rows.set(s.id, {
      value: (prev?.value ?? 0) + s.value,
      label: prev?.label || specialDisplayName(s.id),
    });
  }
  return [...rows.entries()]
    .map(([id, row]) => ({ id, value: row.value, label: row.label }))
    .sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
}

export function specialDisplayName(id: string): string {
  const effect = getEffectById(id);
  if (effect) return getEffectBaseName(effect.name);
  return String(id || '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') || id;
}

export function emptySpecialRoundApps(combat?: { id?: string; round?: number } | null): SpecialRoundApps {
  return {
    combatId: String(combat?.id ?? ''),
    round: Math.max(0, Math.floor(Number(combat?.round) || 0)),
    counts: {},
  };
}

export function readSpecialRoundApps(actor: any): SpecialRoundApps | null {
  const raw =
    typeof actor?.getFlag === 'function'
      ? actor.getFlag('mastery-system', SPECIAL_ROUND_APPS_FLAG)
      : actor?.flags?.['mastery-system']?.[SPECIAL_ROUND_APPS_FLAG];
  if (!raw || typeof raw !== 'object') return null;
  const counts: Record<string, number> = {};
  const src = (raw as SpecialRoundApps).counts;
  if (src && typeof src === 'object') {
    for (const [k, v] of Object.entries(src)) {
      const n = Math.max(0, Math.floor(Number(v) || 0));
      if (k && n > 0) counts[k] = n;
    }
  }
  return {
    combatId: String((raw as SpecialRoundApps).combatId ?? ''),
    round: Math.max(0, Math.floor(Number((raw as SpecialRoundApps).round) || 0)),
    counts,
  };
}

/** Reset counts when the combat or Round changes. */
export function syncSpecialRoundApps(
  stored: SpecialRoundApps | null,
  combat: { id?: string; round?: number } | null | undefined,
): SpecialRoundApps {
  const next = emptySpecialRoundApps(combat);
  if (!stored) return next;
  if (stored.combatId !== next.combatId || stored.round !== next.round) return next;
  return { ...stored, counts: { ...stored.counts } };
}

export function remainingSpecialApplication(apps: SpecialRoundApps, specialId: string, limit: number): number {
  const used = Math.max(0, Math.floor(Number(apps.counts[specialId]) || 0));
  return Math.max(0, limit - used);
}

export function addSpecialApplication(apps: SpecialRoundApps, specialId: string, amount: number): SpecialRoundApps {
  const add = Math.max(0, Math.floor(Number(amount) || 0));
  if (!specialId || add <= 0) return apps;
  const counts = { ...apps.counts };
  counts[specialId] = Math.max(0, Math.floor(Number(counts[specialId]) || 0)) + add;
  return { ...apps, counts };
}

/**
 * Passthrough for requested Special points. The retired global 4×MR Round cap
 * no longer ignores excess. `priorApps` / round bookkeeping are unused.
 */
export function clampSpecialApplication(
  _actor: any,
  specialId: string | undefined,
  requested: number,
  _combat?: { id?: string; round?: number } | null,
  priorApps?: SpecialRoundApps | null,
): ApplicationClamp & { nextApps: SpecialRoundApps | null } {
  const want = Math.max(0, Math.floor(Number(requested) || 0));
  if (!specialId || want <= 0) {
    return { applied: 0, ignored: 0, limit: 0, usedThisRound: 0, nextApps: priorApps ?? null };
  }
  return { applied: want, ignored: 0, limit: 0, usedThisRound: 0, nextApps: priorApps ?? null };
}

/** @deprecated Global application-limit notes are no longer produced. */
export function formatApplicationLimitNote(
  specialId: string,
  ignored: number,
  limit: number,
  masteryRank: number,
): string {
  const name = specialDisplayName(specialId);
  return locFormat(
    'applicationLimit',
    { name, ignored, limit, rank: masteryRank },
    `${name}: ${ignored} new point(s) ignored — Round limit ${limit} (retired; 4 × MR cap removed).`,
  );
}

export function formatNaturalRecoveryNote(
  specialId: string,
  before: number,
  after: number,
  reducedBy: number,
): string {
  const name = specialDisplayName(specialId);
  if (after <= 0) {
    return locFormat(
      'naturalRecoveryEnded',
      { name, reduced: reducedBy },
      `Natural Recovery −${reducedBy} MR → ${name} ended`,
    );
  }
  return locFormat(
    'naturalRecovery',
    { name, before, after, reduced: reducedBy },
    `Natural Recovery −${reducedBy} MR → ${name}(${before}) → ${name}(${after})`,
  );
}

export function pickNaturalRecoveryTarget(
  entries: Array<{ id: string; value: number }>,
): { id: string; value: number } | null {
  const eligible = entries.filter((e) => isNegativeDiminishingSpecialId(e.id) && e.value > 0);
  if (!eligible.length) return null;
  eligible.sort((a, b) => b.value - a.value || a.id.localeCompare(b.id));
  return eligible[0]!;
}

export function applyNaturalRecoveryToValue(value: number, amount: number): { after: number; reduced: number } {
  const before = Math.max(0, Math.floor(Number(value) || 0));
  const reduce = Math.max(0, Math.floor(Number(amount) || 0));
  const after = Math.max(0, before - reduce);
  return { after, reduced: before - after };
}

export interface NaturalRecoveryStep {
  id: string;
  before: number;
  after: number;
  reduced: number;
}

function eligibleRecoveryValues(entries: Array<{ id: string; value: number }>): Map<string, number> {
  const rows = new Map<string, number>();
  for (const e of entries) {
    if (!isNegativeDiminishingSpecialId(e.id) || e.value <= 0) continue;
    rows.set(e.id, (rows.get(e.id) ?? 0) + Math.max(0, Math.floor(Number(e.value) || 0)));
  }
  return rows;
}

/** Spend the full 2 × MR recovery points on one Special (highest stack). Leftover is lost. */
export function greedyNaturalRecoveryPlan(
  entries: Array<{ id: string; value: number }>,
  masteryRank: number,
): NaturalRecoveryStep[] {
  const budget = naturalRecoveryPoints(masteryRank);
  if (budget <= 0) return [];
  const pick = pickNaturalRecoveryTarget(
    [...eligibleRecoveryValues(entries).entries()].map(([id, value]) => ({ id, value })),
  );
  if (!pick) return [];
  const { after, reduced } = applyNaturalRecoveryToValue(pick.value, heavyStoredDelta(pick.id, budget));
  if (reduced <= 0) return [];
  return [{ id: pick.id, before: pick.value, after, reduced }];
}

export function clampNaturalRecoveryAllocations(
  entries: Array<{ id: string; value: number }>,
  allocations: Record<string, number> | null | undefined,
  masteryRank: number,
): Record<string, number> {
  const values = eligibleRecoveryValues(entries);
  let budget = naturalRecoveryPoints(masteryRank);
  const out: Record<string, number> = {};
  for (const id of Object.keys(allocations ?? {}).sort()) {
    if (!values.has(id)) continue;
    const want = Math.max(0, Math.floor(Number(allocations?.[id]) || 0));
    const spend = Math.min(want, heavyPointsToClear(id, values.get(id) ?? 0), budget);
    if (spend > 0) {
      out[id] = spend;
      budget -= spend;
    }
  }
  return out;
}

export function planFromAllocations(
  entries: Array<{ id: string; value: number }>,
  allocations: Record<string, number>,
  masteryRank: number,
): NaturalRecoveryStep[] {
  const values = eligibleRecoveryValues(entries);
  const clamped = clampNaturalRecoveryAllocations(entries, allocations, masteryRank);
  const steps: NaturalRecoveryStep[] = [];
  for (const id of Object.keys(clamped).sort()) {
    const before = values.get(id) ?? 0;
    const points = clamped[id] ?? 0;
    const reduced = Math.min(before, heavyStoredDelta(id, points));
    if (reduced <= 0 || before <= 0) continue;
    steps.push({ id, before, after: before - reduced, reduced });
  }
  return steps;
}

export function specialRoundAppsUpdate(state: SpecialRoundApps | null): Record<string, unknown> {
  if (!state) return {};
  return { [`flags.mastery-system.${SPECIAL_ROUND_APPS_FLAG}`]: state };
}

export interface NaturalRecoveryChoice {
  combatId: string;
  round: number;
  /** True once the player assigned a split or explicitly skipped. */
  chosen: boolean;
  allocations: Record<string, number>;
  /**
   * Player character with exactly one eligible Special: plan was filled
   * automatically (no click). Kept visible in UI / chat.
   */
  autoSingle?: boolean;
}

export interface AutoNaturalRecoveryResult {
  applied: boolean;
  autoSingle: boolean;
  specialId?: string;
  label?: string;
  reduced?: number;
  valueBefore?: number;
  actorName?: string;
}

export interface NaturalRecoveryOption {
  id: string;
  value: number;
  label: string;
  allocated: number;
  canAdd: boolean;
  canRemove: boolean;
}

function sanitizeAllocations(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Math.max(0, Math.floor(Number(v) || 0));
    if (k && n > 0) out[k] = n;
  }
  return out;
}

export function emptyNaturalRecoveryChoice(
  combat?: { id?: string; round?: number } | null,
): NaturalRecoveryChoice {
  return {
    combatId: String(combat?.id ?? ''),
    round: Math.max(0, Math.floor(Number(combat?.round) || 0)),
    chosen: false,
    allocations: {},
    autoSingle: false,
  };
}

export function readNaturalRecoveryChoice(actor: any): NaturalRecoveryChoice | null {
  const raw =
    typeof actor?.getFlag === 'function'
      ? actor.getFlag('mastery-system', NATURAL_RECOVERY_FLAG)
      : actor?.flags?.['mastery-system']?.[NATURAL_RECOVERY_FLAG];
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Partial<NaturalRecoveryChoice> & { specialId?: string | null };
  const allocations = sanitizeAllocations(src.allocations);
  // Legacy single-target flag: dump the whole remaining MR onto that Special.
  if (!Object.keys(allocations).length && src.specialId) {
    allocations[String(src.specialId)] = Number.MAX_SAFE_INTEGER;
  }
  return {
    combatId: String(src.combatId ?? ''),
    round: Math.max(0, Math.floor(Number(src.round) || 0)),
    chosen: src.chosen === true,
    allocations,
    autoSingle: src.autoSingle === true,
  };
}

export function matchingNaturalRecoveryChoice(
  actor: any,
  combat?: { id?: string; round?: number } | null,
): NaturalRecoveryChoice | null {
  const stored = readNaturalRecoveryChoice(actor);
  if (!stored || !combat?.id) return null;
  const combatId = String(combat.id);
  const round = Math.max(0, Math.floor(Number(combat.round) || 0));
  if (stored.combatId !== combatId || stored.round !== round) return null;
  return stored;
}

export function naturalRecoveryAllocatedTotal(allocations: Record<string, number> | null | undefined): number {
  let sum = 0;
  for (const n of Object.values(allocations ?? {})) sum += Math.max(0, Math.floor(Number(n) || 0));
  return sum;
}

function actorRecoveryEntries(actor: any): Array<{ id: string; value: number }> {
  const rows = new Map<string, number>();
  for (const s of readActiveSpecials(actor)) {
    if (!isNegativeDiminishingSpecialId(s.id) || s.value <= 0) continue;
    rows.set(s.id, (rows.get(s.id) ?? 0) + s.value);
  }
  return [...rows.entries()].map(([id, value]) => ({ id, value }));
}

export function listNaturalRecoveryOptions(
  actor: any,
  combat?: { id?: string; round?: number } | null,
): NaturalRecoveryOption[] {
  const choice = matchingNaturalRecoveryChoice(actor, combat);
  const entries = actorRecoveryEntries(actor);
  const rank = naturalRecoveryPoints(actorMasteryRank(actor));
  const skipped = choice?.chosen === true && naturalRecoveryAllocatedTotal(choice.allocations) <= 0;
  const allocated = skipped ? {} : clampNaturalRecoveryAllocations(entries, choice?.allocations, actorMasteryRank(actor));
  const spent = naturalRecoveryAllocatedTotal(allocated);
  return entries
    .map((row) => {
      const n = allocated[row.id] ?? 0;
      return {
        id: row.id,
        value: row.value,
        label: `${specialDisplayName(row.id)}(${row.value})`,
        allocated: n,
        canAdd: n < heavyPointsToClear(row.id, row.value) && spent < rank,
        canRemove: n > 0,
      };
    })
    .sort((a, b) => b.value - a.value || a.id.localeCompare(b.id));
}

async function writeNaturalRecoveryChoice(actor: any, next: NaturalRecoveryChoice): Promise<void> {
  if (typeof actor.setFlag === 'function') {
    await actor.setFlag('mastery-system', NATURAL_RECOVERY_FLAG, next);
    return;
  }
  if (typeof actor.update === 'function') {
    await actor.update({ [`flags.mastery-system.${NATURAL_RECOVERY_FLAG}`]: next });
    return;
  }
  actor.flags = actor.flags || {};
  actor.flags['mastery-system'] = { ...(actor.flags['mastery-system'] || {}), [NATURAL_RECOVERY_FLAG]: next };
}

export async function setNaturalRecoveryAllocations(
  actor: any,
  combat: { id?: string; round?: number } | null | undefined,
  allocations: Record<string, number>,
  chosen = true,
): Promise<void> {
  if (!actor || !combat?.id) return;
  const next: NaturalRecoveryChoice = {
    ...emptyNaturalRecoveryChoice(combat),
    chosen,
    autoSingle: false,
    allocations: clampNaturalRecoveryAllocations(actorRecoveryEntries(actor), allocations, actorMasteryRank(actor)),
  };
  await writeNaturalRecoveryChoice(actor, next);
}

/**
 * Player characters only: if exactly one negative Diminishing Special is up,
 * auto-spend the full Mastery Rank on it (no click). Does not override an
 * explicit skip or a player-made multi-split. NPCs are ignored.
 */
export async function ensureAutoNaturalRecoveryForSingleEffect(
  actor: any,
  combat: { id?: string; round?: number } | null | undefined,
): Promise<AutoNaturalRecoveryResult> {
  const empty: AutoNaturalRecoveryResult = { applied: false, autoSingle: false };
  if (!actor || String(actor.type || '') !== 'character' || !combat?.id) return empty;
  const entries = actorRecoveryEntries(actor);
  if (entries.length !== 1) return empty;
  const only = entries[0]!;
  const existing = matchingNaturalRecoveryChoice(actor, combat);
  if (existing?.chosen) {
    if (
      existing.autoSingle === true &&
      naturalRecoveryAllocatedTotal(existing.allocations) > 0
    ) {
      const reduced = Math.max(0, Math.floor(Number(existing.allocations[only.id]) || 0));
      return {
        applied: true,
        autoSingle: true,
        specialId: only.id,
        label: specialDisplayName(only.id),
        reduced,
        valueBefore: only.value,
        actorName: String(actor.name || ''),
      };
    }
    return empty;
  }
  const rank = naturalRecoveryPoints(actorMasteryRank(actor));
  const amount = Math.min(rank, heavyPointsToClear(only.id, only.value));
  if (amount <= 0) return empty;
  const next: NaturalRecoveryChoice = {
    ...emptyNaturalRecoveryChoice(combat),
    chosen: true,
    autoSingle: true,
    allocations: { [only.id]: amount },
  };
  await writeNaturalRecoveryChoice(actor, next);
  return {
    applied: true,
    autoSingle: true,
    specialId: only.id,
    label: specialDisplayName(only.id),
    reduced: amount,
    valueBefore: only.value,
    actorName: String(actor.name || ''),
  };
}

/** Auto-fill single-effect Natural Recovery for every PC in the combat. */
export async function ensureAutoNaturalRecoveryForAllPlayerCharacters(
  combat: { id?: string; round?: number; combatants?: any } | null | undefined,
): Promise<AutoNaturalRecoveryResult[]> {
  if (!combat?.id) return [];
  const combatants = (combat as any).combatants?.contents ?? (combat as any).combatants ?? [];
  const list = Array.isArray(combatants)
    ? combatants
    : typeof combatants[Symbol.iterator] === 'function'
      ? Array.from(combatants)
      : [];
  const out: AutoNaturalRecoveryResult[] = [];
  for (const c of list) {
    const actor = c?.actor;
    if (!actor || String(actor.type || '') !== 'character') continue;
    const result = await ensureAutoNaturalRecoveryForSingleEffect(actor, combat);
    if (result.applied) out.push(result);
  }
  return out;
}

/** Chat lines for the stored Natural Recovery plan this Round. */
export function formatNaturalRecoveryReceiptLines(
  actor: any,
  combat?: { id?: string; round?: number } | null,
): string[] {
  const choice = matchingNaturalRecoveryChoice(actor, combat);
  if (!choice?.chosen) return [];
  if (naturalRecoveryAllocatedTotal(choice.allocations) <= 0) {
    return ['Natural Recovery: skipped'];
  }
  return Object.entries(choice.allocations)
    .filter(([, n]) => Math.max(0, Math.floor(Number(n) || 0)) > 0)
    .sort(([a], [b]) => specialDisplayName(a).localeCompare(specialDisplayName(b)))
    .map(([id, n]) => {
      const amt = Math.max(0, Math.floor(Number(n) || 0));
      const auto = choice.autoSingle ? ' — auto (only one Special)' : '';
      return `Natural Recovery −${amt}: ${specialDisplayName(id)}${auto}`;
    });
}

export async function setNaturalRecoverySkipped(
  actor: any,
  combat: { id?: string; round?: number } | null | undefined,
): Promise<void> {
  if (!actor || !combat?.id) return;
  await writeNaturalRecoveryChoice(actor, { ...emptyNaturalRecoveryChoice(combat), chosen: true, allocations: {} });
}

export async function changeNaturalRecoveryAllocation(
  actor: any,
  combat: { id?: string; round?: number } | null | undefined,
  specialId: string,
  delta: number,
): Promise<void> {
  if (!actor || !combat?.id || !specialId) return;
  const choice = matchingNaturalRecoveryChoice(actor, combat);
  const skipped = choice?.chosen === true && naturalRecoveryAllocatedTotal(choice.allocations) <= 0;
  const current = skipped ? {} : { ...(choice?.allocations ?? {}) };
  current[specialId] = Math.max(0, Math.floor(Number(current[specialId]) || 0) + Math.trunc(Number(delta) || 0));
  // Draft only — Apply / Skip locks the plan for turn start (`chosen: true`).
  await setNaturalRecoveryAllocations(actor, combat, current, false);
}

/** Lock the current Natural Recovery draft so it applies after Ticks. */
export async function confirmNaturalRecoveryAllocations(
  actor: any,
  combat: { id?: string; round?: number } | null | undefined,
): Promise<boolean> {
  if (!actor || !combat?.id) return false;
  const choice = matchingNaturalRecoveryChoice(actor, combat);
  const allocations = choice?.allocations ?? {};
  if (naturalRecoveryAllocatedTotal(allocations) <= 0) return false;
  await setNaturalRecoveryAllocations(actor, combat, allocations, true);
  return true;
}

/**
 * A stored Stone Powers plan (or skip) wins for this Round. With no plan the
 * HUD applies one Special after Ticks — the tick engine does not auto-spend.
 */
export function resolveNaturalRecoveryPlan(
  actor: any,
  entries: Array<{ id: string; value: number }>,
  combat: { id?: string; round?: number } | null | undefined,
  masteryRank: number,
): NaturalRecoveryStep[] {
  const rank = Math.max(0, Math.floor(Number(masteryRank) || 0));
  const choice = matchingNaturalRecoveryChoice(actor, combat);
  if (choice?.chosen) {
    if (naturalRecoveryAllocatedTotal(choice.allocations) <= 0) return [];
    return planFromAllocations(entries, choice.allocations, rank);
  }
  if (String(actor?.type || '') === 'npc') {
    return npcNaturalRecoveryPlan(entries, rank);
  }
  return [];
}

const NPC_RECOVERY_THREAT = [
  'ruin',
  'lacerate',
  'hex',
  'sundered',
  'mark',
  'slow',
  'challenge',
  'corrode',
  'expose',
  'disoriented',
  'weaken',
  'soulburn',
  'blight',
];

/** NPC auto-distribution: highest damage threat first. The GM can edit the plan before it applies. */
export function npcNaturalRecoveryPlan(
  entries: Array<{ id: string; value: number }>,
  masteryRank: number,
): NaturalRecoveryStep[] {
  const values = eligibleRecoveryValues(entries);
  let budget = naturalRecoveryPoints(masteryRank);
  const allocations: Record<string, number> = {};
  const ids = [...values.keys()].sort((a, b) => {
    const ta = NPC_RECOVERY_THREAT.indexOf(a);
    const tb = NPC_RECOVERY_THREAT.indexOf(b);
    const ra = ta < 0 ? 99 : ta;
    const rb = tb < 0 ? 99 : tb;
    if (ra !== rb) return ra - rb;
    return (values.get(b) ?? 0) - (values.get(a) ?? 0) || a.localeCompare(b);
  });
  for (const id of ids) {
    if (budget <= 0) break;
    const spend = Math.min(budget, heavyPointsToClear(id, values.get(id) ?? 0));
    if (spend > 0) {
      allocations[id] = spend;
      budget -= spend;
    }
  }
  return planFromAllocations(entries, allocations, masteryRank);
}

function isSameActor(actor: any, other: any): boolean {
  if (!actor || !other) return false;
  if (actor === other) return true;
  const aId = String(actor.id ?? actor._id ?? '');
  const bId = String(other.id ?? other._id ?? '');
  if (aId && bId && aId === bId) return true;
  const aUuid = String(actor.uuid ?? '');
  const bUuid = String(other.uuid ?? '');
  return !!aUuid && !!bUuid && aUuid === bUuid;
}

export function isCurrentCombatantActor(
  actor: any,
  combat?: { combatant?: { actor?: unknown } | null } | null,
): boolean {
  return isSameActor(actor, combat?.combatant?.actor);
}

export function isNaturalRecoveryUsed(
  actor: any,
  combat?: { id?: string; round?: number } | null,
): boolean {
  return matchingNaturalRecoveryChoice(actor, combat)?.chosen === true;
}

export function isNaturalRecoveryAvailable(
  actor: any,
  combat?: { id?: string; round?: number; combatant?: { actor?: unknown } | null; started?: boolean } | null,
): boolean {
  if (!actor || !combat?.id || combat.started === false) return false;
  if (!isCurrentCombatantActor(actor, combat)) return false;
  if (isNaturalRecoveryUsed(actor, combat)) return false;
  if (actorMasteryRank(actor) <= 0) return false;
  return listHudDiminishingSpecials(actor).length > 0;
}

export interface NaturalRecoveryApplyResult {
  ok: boolean;
  reason?: string;
  id?: string;
  name?: string;
  before?: number;
  after?: number;
  reduced?: number;
}

function reduceSpecialEntries(
  list: Array<{ id?: string; name?: string; value?: number | null; source?: string; timestamp?: number }>,
  specialId: string,
  amount: number,
): { next: typeof list; before: number; after: number; reduced: number } {
  const reduce = Math.max(0, Math.floor(Number(amount) || 0));
  let before = 0;
  let left = reduce;
  const next: typeof list = [];
  for (const entry of list) {
    const id = statusEntryId(entry);
    const match = !!id && id === specialId && isNegativeDiminishingSpecialId(id);
    const value = Math.max(0, Math.floor(Number(entry.value ?? 0)));
    if (!match) {
      next.push(entry);
      continue;
    }
    before += value;
    if (left <= 0) {
      if (value > 0) next.push({ ...entry, id: specialId, value });
      continue;
    }
    const { after, reduced } = applyNaturalRecoveryToValue(value, left);
    left -= reduced;
    if (after > 0) next.push({ ...entry, id: specialId, value: after });
  }
  const after = Math.max(0, before - (reduce - left));
  return { next, before, after, reduced: before - after };
}

/**
 * Apply Natural Special Recovery to exactly one Special (full Mastery Rank).
 * Writes `system.statusEffects` and marks the turn as used.
 */
export async function applyNaturalSpecialRecovery(
  actor: any,
  specialId: string,
  combat?: { id?: string; round?: number; combatant?: { actor?: unknown } | null; started?: boolean } | null,
): Promise<NaturalRecoveryApplyResult> {
  if (!actor || !specialId) return { ok: false, reason: 'missing' };
  if (!combat?.id) return { ok: false, reason: 'no-combat' };
  if (!isNaturalRecoveryAvailable(actor, combat)) return { ok: false, reason: 'unavailable' };
  if (!isNegativeDiminishingSpecialId(specialId)) return { ok: false, reason: 'not-eligible' };

  const points = naturalRecoveryPoints(actorMasteryRank(actor));
  const stored = heavyStoredDelta(specialId, points);
  const { readActorStatusEffects } = await import('../system/active-specials.js');
  const { writeActorStatusList } = await import('../system/assign-status.js');
  const list = readActorStatusEffects(actor);
  const { next, before, after, reduced } = reduceSpecialEntries(list, specialId, stored);
  if (reduced <= 0) return { ok: false, reason: 'empty' };

  const choice: NaturalRecoveryChoice = {
    ...emptyNaturalRecoveryChoice(combat),
    chosen: true,
    allocations: { [specialId]: heavySpecialPointsUsed(specialId, reduced) },
  };
  if (typeof actor.update === 'function') {
    await writeActorStatusList(actor, next, {
      [`flags.mastery-system.${NATURAL_RECOVERY_FLAG}`]: choice,
    });
  } else {
    actor.system = actor.system || {};
    actor.system.statusEffects = next;
    actor.flags = actor.flags || {};
    actor.flags['mastery-system'] = {
      ...(actor.flags['mastery-system'] || {}),
      statusEffects: next,
      [NATURAL_RECOVERY_FLAG]: choice,
    };
  }

  const name = specialDisplayName(specialId);
  return { ok: true, id: specialId, name, before, after, reduced };
}

export function formatNaturalRecoveryChat(result: NaturalRecoveryApplyResult): string {
  if (!result.ok || !result.name) return '';
  return locFormat(
    'naturalRecoveryChat',
    { name: result.name, reduced: result.reduced },
    `Natural Special Recovery: ${result.name} reduced by ${result.reduced}.`,
  );
}
