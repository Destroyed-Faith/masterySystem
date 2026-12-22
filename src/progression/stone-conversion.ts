/**
 * Converting Stones (Regelwerk 2026-12-22).
 *
 * Every permanent Stone belongs to an Attribute. From MR 3, at each Safe Haven
 * Rest, a character may convert Attribute Stones until the next rest:
 *   2 Attribute Stones → 1 Colorless Stone (no cap)
 *   2 Attribute Stones → 1 Recovery Stone (+1 Recovery point / Round; max 1 per MR)
 *   2 Attribute Stones → 1 Mending Stone (+2 daily Restoration Limit; no cap)
 *
 * Conversion is stored separately from permanent assignments so the next rest
 * can return every converted Stone to its Attribute. Never during combat.
 */

export const STONE_CONVERSION_MIN_MR = 3;
export const STONES_PER_CONVERSION = 2;
export const MENDING_STONE_LIMIT_BONUS = 2;

export const STONE_ATTRIBUTE_KEYS = [
  'might',
  'agility',
  'vitality',
  'intellect',
  'resolve',
  'influence',
  'wits',
] as const;

export type StoneAttributeKey = (typeof STONE_ATTRIBUTE_KEYS)[number];
export type StoneConversionKind = 'colorless' | 'recovery' | 'mending';

export interface StoneConversionTaken {
  might: number;
  agility: number;
  vitality: number;
  intellect: number;
  resolve: number;
  influence: number;
  wits: number;
}

export interface StoneConversionState {
  colorless: number;
  recovery: number;
  mending: number;
  takenFrom: StoneConversionTaken;
}

export function emptyTakenFrom(): StoneConversionTaken {
  return {
    might: 0,
    agility: 0,
    vitality: 0,
    intellect: 0,
    resolve: 0,
    influence: 0,
    wits: 0,
  };
}

export function emptyStoneConversion(): StoneConversionState {
  return { colorless: 0, recovery: 0, mending: 0, takenFrom: emptyTakenFrom() };
}

function clampCount(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}

export function readStoneConversion(system: any): StoneConversionState {
  const raw = system?.progression?.stoneConversion ?? system?.stoneConversion ?? {};
  const taken = emptyTakenFrom();
  const src = raw?.takenFrom ?? {};
  for (const key of STONE_ATTRIBUTE_KEYS) {
    taken[key] = clampCount(src[key]);
  }
  return {
    colorless: clampCount(raw?.colorless),
    recovery: clampCount(raw?.recovery),
    mending: clampCount(raw?.mending),
    takenFrom: taken,
  };
}

export function conversionStoneCount(state: StoneConversionState): number {
  return state.colorless + state.recovery + state.mending;
}

export function conversionSourceCost(state: StoneConversionState): number {
  return conversionStoneCount(state) * STONES_PER_CONVERSION;
}

export function takenFromTotal(taken: StoneConversionTaken): number {
  return STONE_ATTRIBUTE_KEYS.reduce((sum, key) => sum + taken[key], 0);
}

/** Attribute pool size after the current conversion. Colorless uses the converted count. */
export function convertedStonePoolMax(
  system: any,
  attr: string,
  assignedOrLegacyMax: number,
): number {
  const conversion = readStoneConversion(system);
  if (attr === 'colorless') return conversion.colorless;
  const taken = conversion.takenFrom[attr as StoneAttributeKey] ?? 0;
  return Math.max(0, Math.floor(Number(assignedOrLegacyMax) || 0) - taken);
}

export function remainingAssignedStones(
  assignments: Record<string, number>,
  conversion: StoneConversionState,
): Record<StoneAttributeKey, number> {
  const out = emptyTakenFrom();
  for (const key of STONE_ATTRIBUTE_KEYS) {
    const assigned = clampCount(assignments?.[key]);
    out[key] = Math.max(0, assigned - conversion.takenFrom[key]);
  }
  return out;
}

export function remainingAssignedTotal(
  assignments: Record<string, number>,
  conversion: StoneConversionState,
): number {
  return STONE_ATTRIBUTE_KEYS.reduce(
    (sum, key) => sum + remainingAssignedStones(assignments, conversion)[key],
    0,
  );
}

export function recoveryPointsPerRound(masteryRank: number, conversion: StoneConversionState): number {
  const mr = Math.max(0, Math.floor(Number(masteryRank) || 0));
  return mr + conversion.recovery;
}

export function mendingStoneLimitBonus(conversion: StoneConversionState): number {
  return conversion.mending * MENDING_STONE_LIMIT_BONUS;
}

export function recoveryStoneCap(masteryRank: number): number {
  return Math.max(0, Math.floor(Number(masteryRank) || 0));
}

export interface StoneConversionRequest {
  kind: StoneConversionKind;
  count: number;
  /** Attribute Stones taken, two per converted Stone. */
  from: Partial<Record<StoneAttributeKey, number>>;
}

export interface StoneConversionCheck {
  ok: boolean;
  reason?: string;
  /** Attributes that would drop to 0 remaining Stones. */
  emptiedAttributes: StoneAttributeKey[];
}

export function attributesEmptiedByConversion(
  assignments: Record<string, number>,
  conversion: StoneConversionState,
  extraFrom: Partial<Record<StoneAttributeKey, number>> = {},
): StoneAttributeKey[] {
  const remaining = remainingAssignedStones(assignments, conversion);
  const emptied: StoneAttributeKey[] = [];
  for (const key of STONE_ATTRIBUTE_KEYS) {
    const before = remaining[key];
    const after = Math.max(0, before - clampCount(extraFrom[key]));
    if (before > 0 && after === 0) emptied.push(key);
  }
  return emptied;
}

export function canConvertStones(args: {
  masteryRank: number;
  assignments: Record<string, number>;
  conversion: StoneConversionState;
  request: StoneConversionRequest;
  inCombat?: boolean;
}): StoneConversionCheck {
  const mr = Math.max(0, Math.floor(Number(args.masteryRank) || 0));
  if (args.inCombat) {
    return { ok: false, reason: 'Stones cannot be converted during combat.', emptiedAttributes: [] };
  }
  if (mr < STONE_CONVERSION_MIN_MR) {
    return {
      ok: false,
      reason: `Converting Stones is available from Mastery Rank ${STONE_CONVERSION_MIN_MR}.`,
      emptiedAttributes: [],
    };
  }
  const count = clampCount(args.request.count);
  if (count <= 0) {
    return { ok: false, reason: 'Choose at least one conversion.', emptiedAttributes: [] };
  }
  const from: StoneConversionTaken = emptyTakenFrom();
  for (const key of STONE_ATTRIBUTE_KEYS) from[key] = clampCount(args.request.from?.[key]);
  const taken = takenFromTotal(from);
  if (taken !== count * STONES_PER_CONVERSION) {
    return {
      ok: false,
      reason: `Each converted Stone costs ${STONES_PER_CONVERSION} Attribute Stones.`,
      emptiedAttributes: [],
    };
  }
  const remaining = remainingAssignedStones(args.assignments, args.conversion);
  for (const key of STONE_ATTRIBUTE_KEYS) {
    if (from[key] > remaining[key]) {
      return {
        ok: false,
        reason: `Not enough ${key} Stones to convert.`,
        emptiedAttributes: [],
      };
    }
  }
  if (args.request.kind === 'recovery') {
    const next = args.conversion.recovery + count;
    const cap = recoveryStoneCap(mr);
    if (next > cap) {
      return {
        ok: false,
        reason: `At most one Recovery Stone per Mastery Rank (${cap}).`,
        emptiedAttributes: [],
      };
    }
  }
  return {
    ok: true,
    emptiedAttributes: attributesEmptiedByConversion(args.assignments, args.conversion, from),
  };
}

export function applyStoneConversion(
  conversion: StoneConversionState,
  request: StoneConversionRequest,
): StoneConversionState {
  const next: StoneConversionState = {
    colorless: conversion.colorless,
    recovery: conversion.recovery,
    mending: conversion.mending,
    takenFrom: { ...conversion.takenFrom },
  };
  const count = clampCount(request.count);
  next[request.kind] += count;
  for (const key of STONE_ATTRIBUTE_KEYS) {
    next.takenFrom[key] += clampCount(request.from?.[key]);
  }
  return next;
}

/**
 * Permanent Colorless Stones are gone. Each old Permanent Colorless Stone
 * refunds as 2 unassigned Stones (they were never assigned to an Attribute).
 */
export function migratePermanentColorless(system: any): {
  changed: boolean;
  refundedStones: number;
} {
  const old = clampCount(system?.progression?.permanentColorless);
  if (old <= 0) return { changed: false, refundedStones: 0 };
  return { changed: true, refundedStones: old * STONES_PER_CONVERSION };
}
