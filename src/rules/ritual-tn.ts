/**
 * Core Ritual TN / Stone costs — DF Players Guide 2026-10-23.
 */

import { skillAdvantageRerollMax } from './skill-advantage.js';

/** Base Ritual TN = 4 × max(3, taskLevel). Minimum 12. */
export function ritualBaseTn(taskLevel: number): number {
  const level = Math.max(3, Math.floor(Number(taskLevel) || 3));
  return level * 4;
}

export function finalRitualTn(baseTn: number, paidRaises: number): number {
  return Math.max(0, Math.floor(Number(baseTn) || 0))
    + Math.max(0, Math.floor(Number(paidRaises) || 0)) * 4;
}

/** Sealed Stones from total declared Raises (Paid + Free). Cap 3. */
export function ritualSealedStoneCost(totalRaises: number): number {
  const total = Math.max(0, Math.min(8, Math.floor(Number(totalRaises) || 0)));
  if (total <= 1) return 1;
  if (total <= 3) return 2;
  return 3;
}

export const RITUAL_MAX_TOTAL_RAISES = 8;
export const RITUAL_MAX_NAMED_TIER = 4;

/**
 * Free Raises a relevant Specialization contributes to a Ritual.
 * Skill Free Raise progression is retired — always 0 from Spec Rank.
 */
export function ritualFreeRaisesFromSpecialization(_rank: number): number {
  return 0;
}

/** A fitting Profession supplies Profession Advantage. No Profession does not impose untrained Disadvantage. */
export function ritualTrainingModifiers(rank: number): {
  rollDisadvantage: false;
  skillAdvantageRerollMax: number;
} {
  const trained = Math.max(0, Math.floor(Number(rank) || 0));
  return {
    rollDisadvantage: false,
    skillAdvantageRerollMax: trained > 0 ? skillAdvantageRerollMax(trained) : 0,
  };
}

/** Speed is the one Raise effect chosen before the Ritual: 1 Raise halves the time to 4 Fists (half a Forearm). */
export const RITUAL_SPEED_RAISES = 1;

export interface RitualRaisePlan {
  /** Raises declared before rolling (count only; spent after success). */
  declaredRaises: number;
  /** Raises reserved for Speed before the Ritual starts (0 or 1). */
  speedRaises: number;
  freeRaises: number;
  paidRaises: number;
  totalRaises: number;
  baseTn: number;
  finalTn: number;
  sealedStones: number;
  /** Highest Raise-table step reached on success (0–4). */
  tableStep: number;
  /** Raises left over for normal Raise effects on success. */
  genericRaises: number;
  /** @deprecated Same as `tableStep`; kept for older call sites. */
  namedTier: number;
  ok: boolean;
  error?: string;
}

/**
 * Spend successful Ritual Raises: Speed first (declared before the Ritual), then one
 * table step per Raise up to the Ritual's highest step, the rest on normal Raise effects.
 * An explicit alternative mode (Seal Passage opening) needs the full Raise 4.
 */
export function allocateRitualRaises(opts: {
  raises: number;
  speedRaises?: number;
  /** Highest table step for this Ritual / mode (Seal Passage sealing: 3). */
  tableMax?: number;
  /** Seal Passage opening: uses exactly Raise 4 of the table. */
  openMode?: boolean;
}): { tableStep: number; genericRaises: number; speedRaises: number } {
  const raises = Math.max(0, Math.min(RITUAL_MAX_TOTAL_RAISES, Math.floor(Number(opts.raises) || 0)));
  const speed = Math.max(0, Math.min(raises, Math.floor(Number(opts.speedRaises) || 0)));
  const left = raises - speed;
  if (opts.openMode) {
    const tableStep = left >= RITUAL_MAX_NAMED_TIER ? RITUAL_MAX_NAMED_TIER : 0;
    return { tableStep, genericRaises: left - tableStep, speedRaises: speed };
  }
  const tableMax = Math.max(0, Math.min(RITUAL_MAX_NAMED_TIER, Math.floor(Number(opts.tableMax ?? RITUAL_MAX_NAMED_TIER))));
  const tableStep = Math.min(tableMax, left);
  return { tableStep, genericRaises: left - tableStep, speedRaises: speed };
}

export function planRitualRaises(opts: {
  taskLevel: number;
  /** Number of Raises declared before rolling (0–8). */
  declaredRaises?: number;
  /** Reserve one declared Raise for Speed (4 Fists instead of 1 Tyhran Hour). */
  speed?: boolean;
  /** Seal Passage: declare opening (Raise 4 mode) before rolling. */
  openMode?: boolean;
  /** Highest table step for this Ritual / mode. */
  tableMax?: number;
  /** Memory Free Raises committed before rolling (+0 TN; spent on success like the rest). */
  memoryFreeRaises?: number;
  /** @deprecated Legacy input: named tier + generic Raises are summed into `declaredRaises`. */
  namedTier?: number;
  /** @deprecated See `namedTier`. */
  genericRaises?: number;
  specializationRank?: number;
}): RitualRaisePlan {
  const declared =
    opts.declaredRaises !== undefined
      ? Math.max(0, Math.floor(Number(opts.declaredRaises) || 0))
      : Math.max(0, Math.min(RITUAL_MAX_NAMED_TIER, Math.floor(Number(opts.namedTier) || 0))) +
        Math.max(0, Math.floor(Number(opts.genericRaises) || 0));
  const memory = Math.max(0, Math.floor(Number(opts.memoryFreeRaises) || 0));
  const speed = opts.speed ? RITUAL_SPEED_RAISES : 0;
  const freeCap = ritualFreeRaisesFromSpecialization(opts.specializationRank ?? 0);
  const free = Math.min(freeCap, declared);
  const paid = declared - free;
  const baseTn = ritualBaseTn(opts.taskLevel);
  const spendable = Math.min(RITUAL_MAX_TOTAL_RAISES, declared + memory);
  const alloc = allocateRitualRaises({
    raises: spendable,
    speedRaises: speed,
    tableMax: opts.tableMax,
    openMode: opts.openMode,
  });
  const base = {
    declaredRaises: declared,
    speedRaises: speed,
    freeRaises: free,
    paidRaises: paid,
    totalRaises: declared,
    baseTn,
    finalTn: finalRitualTn(baseTn, paid),
    sealedStones: ritualSealedStoneCost(declared),
    tableStep: alloc.tableStep,
    genericRaises: alloc.genericRaises,
    namedTier: alloc.tableStep,
  };
  if (declared > RITUAL_MAX_TOTAL_RAISES) {
    return { ...base, ok: false, error: `Ritual Raises cannot exceed ${RITUAL_MAX_TOTAL_RAISES}.` };
  }
  if (speed && declared < speed) {
    return { ...base, ok: false, error: 'Speed needs one declared Raise.' };
  }
  if (opts.openMode && spendable - speed < RITUAL_MAX_NAMED_TIER) {
    return {
      ...base,
      ok: false,
      error: `Opening a sealed passage needs ${RITUAL_MAX_NAMED_TIER} Raises on the table${speed ? ' (plus 1 for Speed)' : ''}.`,
    };
  }
  return { ...base, ok: true };
}
