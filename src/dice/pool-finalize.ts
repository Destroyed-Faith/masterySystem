/**
 * Canonical dice-pool finalization — single source of truth for the
 * Player's Guide "Order of Pool Reduction". Used by `masteryRoll` for the
 * actual roll AND by UI previews so both always agree.
 *
 * Input pool = base attribute pool + skill full-/half-pool rule + situational
 * caller modifiers (range band, split attack) + mechanics/manual flat dice.
 *
 * This stage then applies, in this exact order:
 *   (a) flat Special reductions — Disoriented (Auto-Fail engine),
 *       Weaken / Soulburn (by pool attribute), Challenge (attack targeting),
 *       Fear (1 die per accumulated Fear)
 *   (b) percentage-based Health / Encumbrance penalty (dice loss floored)
 *   (c) Pool floor (rule 2026-12-21): no Attack, Skill, Attribute or Contest
 *       roll goes below min(max(Mastery Rank, 2), unmodified Attribute) dice —
 *       e.g. Might 8 at MR 3 reduced to 1 die still rolls 3k3. Dice removed by
 *       Parry (`floorExemptDice`) or a voluntary split stay removed; Damage
 *       pools have no floor. Keep cannot exceed the dice that remain.
 */

import { evaluateAutoFail, type CheckContext } from '../system/auto-fail.js';
import {
  attributePoolReduction,
  challengePoolReduction,
  normalizeTargetRefs,
} from '../system/pool-reduction.js';
import { getFear } from '../combat/fear.js';
import { diceAfterFear } from '../rules/fear-health.js';
import { applyHealthAndEncumbrancePenalties } from '../utils/encumbrance.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';

export interface FinalizePoolOptions {
  /** 'attack' enables the Challenge reduction and attack-intent auto-fail. */
  rollKind?: 'attack' | 'skill' | 'damage' | 'contest' | 'generic';
  /** Attribute the pool is built from — drives Weaken / Soulburn. */
  poolAttribute?: string;
  /** Target refs of the attack (actor ids / uuids / token ids). */
  targetRefs?: string[];
  /** Auto-Fail engine context (Disoriented etc.). */
  checkContext?: CheckContext;
  autoFailIntent?: 'skill' | 'attack';
  /** Apply the percentage Health / Encumbrance penalty (default true). */
  applyPoolPenalties?: boolean;
  /** When omitted, Fear applies to attribute / attack / skill pools (see `shouldApplyFearToPool`). */
  applyFear?: boolean;
  /**
   * Dice the floor must not give back (Parry strip). The floor is capped at the
   * unmodified Attribute minus these dice.
   */
  floorExemptDice?: number;
  /** Disable the Mastery Rank pool floor (default: on for every non-damage roll). */
  applyPoolFloor?: boolean;
}

/**
 * Lowest Pool a non-damage roll may be reduced to:
 * min(max(Mastery Rank, 2), unmodified Attribute − exempt dice).
 * Without a pool Attribute the constructed `basePool` is the cap.
 */
export function rollPoolFloor(
  actor: any,
  basePool: number,
  options: FinalizePoolOptions = {},
): number {
  if (!actor || options.rollKind === 'damage' || options.applyPoolFloor === false) return 0;
  const attrKey = String(options.poolAttribute ?? '').trim();
  const attrValue = attrKey
    ? Math.floor(Number(actor?.system?.attributes?.[attrKey]?.value))
    : NaN;
  const exempt = Math.max(0, Math.floor(Number(options.floorExemptDice) || 0));
  const capSource = Number.isFinite(attrValue) && attrValue > 0 ? attrValue : Math.floor(basePool);
  const cap = Math.max(0, capSource - exempt);
  let mr = 2;
  try {
    mr = getRulesMasteryRank(actor);
  } catch {
    /* fall back to the 2k2 minimum */
  }
  return Math.min(Math.max(mr, 2), cap);
}

/** Whether Fear dice come off this pool (after flat specials, before Health %). */
export function shouldApplyFearToPool(options: FinalizePoolOptions = {}): boolean {
  if (options.applyFear === false) return false;
  if (options.applyFear === true) return true;
  if (options.rollKind === 'damage') return false;
  if (options.applyPoolPenalties === false) return false;
  if (options.poolAttribute) return true;
  if (options.rollKind === 'attack' || options.rollKind === 'skill') return true;
  return false;
}

export interface FinalizePoolResult {
  numDice: number;
  /** Notes describing each applied stage (for flavor / preview tooltips). */
  notes: string[];
  /** Forced-failure reason from the Auto-Fail engine, if any. */
  autoFailReason?: string;
}

/**
 * Apply canonical stages (a)–(c) to `basePool`. Pure & synchronous so UI
 * previews can call it directly.
 */
export function finalizeRolledPool(
  actor: any,
  basePool: number,
  keepDice: number,
  options: FinalizePoolOptions = {},
): FinalizePoolResult {
  const notes: string[] = [];
  let numDice = Math.max(0, Math.floor(basePool));
  let autoFailReason: string | undefined;
  if (!actor) return { numDice, notes };

  const kind = options.rollKind;
  let flatReduction = 0;

  // (a1) Auto-Fail engine — Disoriented pool penalty + forced failures.
  if (options.checkContext) {
    const intent: 'skill' | 'attack' =
      options.autoFailIntent ?? (kind === 'attack' ? 'attack' : 'skill');
    const decision = evaluateAutoFail(actor, options.checkContext, intent);
    if (decision.dicePenalty && decision.dicePenalty > 0) {
      flatReduction += decision.dicePenalty;
      notes.push(decision.note ?? `−${decision.dicePenalty} dice`);
    }
    if (decision.failed) {
      autoFailReason = decision.reason ?? 'auto-fail';
      notes.push(decision.note ?? `Auto-Fail (${autoFailReason})`);
    }
  }

  // (a2) Weaken / Soulburn by pool attribute.
  const attrReduction = attributePoolReduction(actor, options.poolAttribute);
  if (attrReduction.reduction > 0) {
    flatReduction += attrReduction.reduction;
    notes.push(...attrReduction.notes);
  }

  // (a3) Challenge — Attack Pools only.
  if (kind === 'attack') {
    const refs = normalizeTargetRefs(options.targetRefs ?? []);
    const challenge = challengePoolReduction(actor, refs);
    flatReduction += challenge.reduction;
    notes.push(...challenge.notes);
  }

  if (flatReduction > 0) {
    numDice = Math.max(0, numDice - flatReduction);
  }

  // DF 2026: Fear removes dice but protects a floor of two rolled dice when
  // the pool (before Fear) had at least two.
  if (shouldApplyFearToPool(options)) {
    const fear = getFear(actor);
    if (fear > 0) {
      const afterFear = diceAfterFear(numDice, fear);
      const applied = numDice - afterFear;
      if (applied > 0) notes.push(`Fear: −${applied} dice`);
      else if (numDice >= 2) notes.push('Fear: floor of 2 dice');
      numDice = afterFear;
    }
  }

  // (b) Percentage Health penalty (encumbrance affects Movement only).
  if (options.applyPoolPenalties !== false) {
    const penalties = applyHealthAndEncumbrancePenalties(numDice, actor);
    if (penalties.healthPenaltyDice > 0) {
      notes.push(`Health penalty: −${penalties.healthPenaltyDice} dice`);
    }
    numDice = penalties.numDice;
  }

  // (c) Pool floor: reductions never take a roll below the Mastery Rank floor.
  const floor = rollPoolFloor(actor, basePool, options);
  if (floor > 0 && numDice < floor) {
    notes.push(`Pool floor: ${floor}d8 (Mastery Rank minimum)`);
    numDice = floor;
  }

  if (numDice <= 0) {
    notes.push('Pool of 0 dice — the roll fails');
    return { numDice: 0, notes, autoFailReason: autoFailReason ?? 'Pool of 0 dice' };
  }

  return { numDice, notes, ...(autoFailReason ? { autoFailReason } : {}) };
}
