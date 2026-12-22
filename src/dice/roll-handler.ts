/**
 * Dice rolling handler for Mastery System
 * Implements Roll & Keep with exploding 8s
 */

import { MasteryRollResult } from '../types';
import { EXPLODE_VALUE, RAISE_INCREMENT } from '../utils/constants';
import {
  applyGuaranteedEightExchange,
  maxGuaranteedEights,
  rollGuaranteedEightChain,
} from '../progression/v099-rules.js';
import { resolveRaiseOutcome, type RaiseOutcome } from '../combat/raise-resolution.js';
import { type CheckContext } from '../system/auto-fail.js';
import { finalizeRolledPool } from './pool-finalize.js';
import { buildOpposedSkillTn } from './roll-context-build.js';
import {
  manualKindFromRollKind,
  manualRollBonusForKind,
  readManualAdjustments,
} from '../utils/manual-adjustments.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';

/** Crit explode faces (must match CRITICAL_ATTACK_EXPLODE_FACES in critical-resolution). */
const CRIT_EXPLODE_FACES = new Set([4, 8]);
function isCriticalExplodeFace(face: number): boolean {
  return CRIT_EXPLODE_FACES.has(Math.floor(Number(face) || 0));
}
/** Roll-kind hint used by the Power Mechanics Engine to look up dice-pool deltas. */
export type MasteryRollKind =
  | 'attack'
  | 'skill'
  | 'damage'
  /** Opposed Attribute Contest side (sheet Check / Contest, combat Grapple). No attack / skill dice deltas. */
  | 'contest'
  | 'generic';

export interface RollOptions {
  numDice: number;          // Number of dice to roll (Attribute value)
  keepDice: number;         // Number of dice to keep (Mastery Rank)
  skill: number;            // Skill bonus (flat addition) - DEPRECATED: now handled via skill spending
  tn?: number;              // Target Number (optional)
  label?: string;           // Label for the roll
  flavor?: string;          // Flavor text
  actorId?: string;         // Actor making the roll
  skillKey?: string;        // Legacy catalog skill key (Stealth setup, etc.)
  isSkillRoll?: boolean;    // Flag indicating this is a skill roll
  baseModifier?: number;    // Base modifier (situational, not skill-based)
  /**
   * Attribute key the dice pool is built from (`might`, `agility`, …).
   * Drives the Weaken / Soulburn flat pool reductions: Weaken hits
   * Might / Agility / Intellect pools, Soulburn hits Wits / Influence /
   * Resolve pools. Omit for pools not built from an attribute (e.g. NPC
   * flat pools, initiative).
   */
  poolAttribute?: string;
  /**
   * Actor / token references of every target the attack includes (primary +
   * AoE targets). Used by Challenge(X): the Attack Pool is only reduced when
   * the challenger is NOT among these refs.
   */
  targetRefs?: string[];
  /**
   * When true, `masteryRoll` applies the percentage-based Health /
   * Encumbrance penalty after flat reductions. The Mastery Rank pool floor
   * (min(max(MR, 2), unmodified Attribute)) then applies to every non-damage
   * roll. Keep cannot exceed the dice that remain.
   */
  applyPoolPenalties?: boolean;
  /** Override Fear pool reduction in `finalizeRolledPool` (default: inferred). */
  applyFear?: boolean;
  /** Dice removed by Parry: the Mastery Rank pool floor does not give them back. */
  floorExemptDice?: number;
  /** Fear Checks and Disadvantage control rolls stay Resolve k1. Dice floor still applies. */
  specialKeepOne?: boolean;
  /** Disable the Mastery floor (default on for every non-damage roll). */
  applyPoolFloor?: boolean;
  /**
   * Resolved actor instance for the pool-finalize stage. Needed for
   * unlinked-token (synthetic) actors whose id is not in `game.actors`.
   * Falls back to `game.actors.get(actorId)`.
   */
  actorRef?: any;
  /**
   * Roll kind used by the Power Mechanics Engine to consult the actor's
   * aggregated dice-pool deltas (attack / skill / damage / saveBody / ...).
   * When omitted no engine-driven adjustment is applied.
   */
  rollKind?: MasteryRollKind;
  /**
   * Optional target actor id. When supplied together with `rollKind`, the
   * Power Mechanics Engine also evaluates passives / buffs whose `condition`
   * gate is target-facing (e.g. "+1 attack die vs Hexed").
   */
  targetActorId?: string;
  /**
   * Semantic check tags used by the Auto-Fail engine. When the rolling
   * actor is Disoriented(X), attacks and `'sight'`-tagged perception checks
   * are penalised −X dice (to a minimum of Mastery Rank).
   */
  checkContext?: CheckContext;
  /**
   * Intent classifier for the auto-fail engine. Defaults to `'skill'`.
   * Attacks use `'attack'` so Disoriented always subtracts Attack Dice.
   */
  autoFailIntent?: 'skill' | 'attack';
  /** @deprecated Auto-Raises removed — ignored if passed. */
  autoRaises?: number;
  /** Hard cap on the final attack dice pool after mechanics / manual / auto-fail
   * adjustments. Used for Split-Attack strikes so bonus dice from passives
   * cannot balloon the pool back above the halved strike pool.
   */
  attackDiceCap?: number;
  /**
   * Crit / similar: pool d8s explode on natural **4 and 8** (each exploding face
   * adds another d8) instead of the default face-equals-8 chain.
   * Flag name kept for recipe/API compat.
   */
  attackExplodeDiceOn78?: boolean;
  /** See `MasteryRollRecipe.attackCardMessageId` — links attack rolls to their attack card. */
  attackCardMessageId?: string;
  /**
   * Combat Advantage (Players Guide ~6457–6467): once, after the initial pool
   * is rolled, every die showing **1** is rerolled (replacement value is kept).
   * Only applies to the initial pool, never to explosion dice.
   * Equivalent to `skillAdvantageRerollMax: 1` when that field is omitted.
   */
  rollAdvantage?: boolean;
  /**
   * Profession Advantage: each initial face ≤ this value is rerolled once (keep new
   * face), then explosions resolve. 0 / omitted with rollAdvantage false = none.
   * When set > 0, overrides the combat `rollAdvantage` face-1 shortcut.
   */
  skillAdvantageRerollMax?: number;
  /**
   * Combat Disadvantage (Players Guide ~6471–6477): of all initial-pool dice
   * that show **8**, only **one** chosen die explodes; the others stay flat 8.
   * Pool size and Keep are unchanged.
   */
  rollDisadvantage?: boolean;
  /** Normal TN — roll succeeds when total meets this (Raise rules). Defaults to `tn`. */
  normalTn?: number;
  /** Raise TN — declared raise effects only when total meets this. */
  raiseTn?: number;
  /** Number of declared raise slots (each +4 to Raise TN). */
  declaredRaiseSlots?: number;
  /** Stone-granted bonus raises applied on full raise success. */
  stoneBonusRaises?: number;
  /**
   * Raise resolution model:
   * - `power`: dual-TN for declared raises (combat powers)
   * - `skill`: margin raises after roll + optional dual-TN pre-declare (no cost)
   * - `margin`: margin raises only (rituals)
   */
  raiseModel?: 'power' | 'skill' | 'margin';
  /** Blood Raises: each adds +4 to the roll total (HP cost handled by caller). */
  bloodRaises?: number;
  /** Bonus added only when checking Raise TN (Intellect Raise Focus). */
  raiseTnRollBonus?: number;
  /**
   * Pool & Keep Guaranteed Eights already chosen by the caller.
   * Omit to prompt when at least one conversion is legal.
   * Ignored on rolls that are not Pool & Keep (`rollKind: 'damage'` or `poolAndKeep: false`).
   */
  guaranteedEights?: number;
  /** Set false for rolls that are not Pool & Keep. Damage rolls are never Pool & Keep. */
  poolAndKeep?: boolean;
  /** When true, evaluate the roll but do not post a chat message. */
  skipChat?: boolean;
  /**
   * This roll IS the result of a Faith Fracture reroll. Any roll may be
   * rerolled at most once, so the resulting chat message is created with
   * `canReroll: false` (no reroll button, executor rejects it).
   */
  isRerollResult?: boolean;
  /**
   * Ordinary Skill Check: Free Raises available after success (Rank allowance).
   * Not chosen pre-roll; not added as stone bonuses.
   */
  freeRaisesAvailableAtSuccess?: number;
  /**
   * Ordinary Skill Check metadata persisted on the result chat card for
   * post-success Raise effect allocation (DF 2026-10-24).
   */
  skillCheckMeta?: {
    source: any;
    skillRankAtRoll: number;
    paidRaisesDeclared: number;
    freeRaisesAvailableAtSuccess: number;
    skillName: string;
    attributeKey: string;
    taskDescription?: string;
    gmVerified?: boolean;
    comparative?: boolean;
    /** Trained Profession Check — Free Raises chosen after success. */
    trained?: boolean;
    /** Standard Profession Check contributing to the active Challenge. */
    challengeContribution?: boolean;
    /** Base Task TN before Paid Raises (for Challenge progress resolve). */
    baseTn?: number;
    challengeFreeRaisesTowardProgress?: number;
    challengeFreeRaiseSource?: string;
  };
}

/** Stored on chat messages so a Faith Fracture reroll can repeat the same roll setup. */
export interface MasteryRollRecipe {
  numDice: number;
  keepDice: number;
  skill: number;
  tn: number;
  label: string;
  flavor: string;
  actorId: string | null;
  skillKey: string | null;
  isSkillRoll: boolean;
  baseModifier: number;
  /** Mirrors `RollOptions.poolAttribute` for Faith Fracture rerolls. */
  poolAttribute?: string;
  /** Mirrors `RollOptions.targetRefs` for Faith Fracture rerolls. */
  targetRefs?: string[];
  /** Mirrors `RollOptions.applyPoolPenalties` for Faith Fracture rerolls. */
  applyPoolPenalties?: boolean;
  normalTn?: number;
  raiseTn?: number;
  declaredRaiseSlots?: number;
  stoneBonusRaises?: number;
  raiseModel?: 'power' | 'skill' | 'margin';
  bloodRaises?: number;
  raiseTnRollBonus?: number;
  /** @deprecated */
  autoRaises?: number;
  /** Optional Split-Attack strike pool cap (mirrors `RollOptions.attackDiceCap`). */
  attackDiceCap?: number;
  /** Mirrors `RollOptions.attackExplodeDiceOn78` for Faith Fracture rerolls. */
  attackExplodeDiceOn78?: boolean;
  /** Mirrors `RollOptions.rollAdvantage` for Faith Fracture rerolls. */
  rollAdvantage?: boolean;
  /** Mirrors `RollOptions.skillAdvantageRerollMax` for Faith Fracture / Profession Crit rerolls. */
  skillAdvantageRerollMax?: number;
  /** Mirrors `RollOptions.rollDisadvantage` for Faith Fracture rerolls. */
  rollDisadvantage?: boolean;
  /**
   * For attack rolls: id of the attack card chat message this roll belongs to.
   * A Faith Fracture reroll then re-runs the full attack pipeline from that
   * card (fresh roll → damage dialog on success) instead of posting a bare,
   * disconnected roll message.
   */
  attackCardMessageId?: string;
  guaranteedEights?: number;
}

/**
 * Roll one pool die: each face of **8** explodes (Players Guide ~5850–5854 —
 * "On an 8, reroll that die and add the new result"). Returns the per-face
 * trail, total, and an `exploded` flag for Foundry display.
 */
function rollExplodingDieChain(): { faces: number[]; total: number; exploded: boolean } {
  const faces: number[] = [];
  let exploded = false;
  while (true) {
    const face = Math.floor(Math.random() * 8) + 1;
    faces.push(face);
    if (face !== EXPLODE_VALUE) break;
    exploded = true;
  }
  const total = faces.reduce((a, b) => a + b, 0);
  return { faces, total, exploded };
}

/** Crit: each natural 4 or 8 triggers another d8 in the same pool die chain. */
function rollExplodingDieChainCritFaces(): { faces: number[]; total: number; exploded: boolean } {
  const faces: number[] = [];
  let exploded = false;
  while (true) {
    const face = Math.floor(Math.random() * 8) + 1;
    faces.push(face);
    if (!isCriticalExplodeFace(face)) break;
    exploded = true;
  }
  const total = faces.reduce((a, b) => a + b, 0);
  return { faces, total, exploded };
}

/** @deprecated Alias — Crit faces are now 4 and 8. */
const rollExplodingDieChain78 = rollExplodingDieChainCritFaces;

/** Single non-exploding d8 face. */
function rollFlatD8(): number {
  return Math.floor(Math.random() * 8) + 1;
}

type PoolRollOpts = {
  explodeOn78?: boolean;
  rollAdvantage?: boolean;
  /** Reroll each initial face ≤ max once. Overrides rollAdvantage when > 0. */
  skillAdvantageRerollMax?: number;
  rollDisadvantage?: boolean;
};

function resolveAdvantageRerollMax(options?: PoolRollOpts): number {
  const explicit = Math.max(0, Math.floor(Number(options?.skillAdvantageRerollMax) || 0));
  // Profession Advantage Rank 6–8 rerolls initial faces 1–6.
  if (explicit > 0) return Math.min(6, explicit);
  return options?.rollAdvantage ? 1 : 0;
}

function applyAdvantageReroll(face: number, rerollMax: number): number {
  if (rerollMax > 0 && face <= rerollMax) return rollFlatD8();
  return face;
}

/**
 * Roll the initial pool. Standard rule: every face of 8 explodes. With
 * Disadvantage, only one chosen 8 explodes; with Advantage, each initial
 * face ≤ N is rerolled exactly once before resolving explosions.
 */
/** @internal Exported for Crit / Disadvantage pool unit tests. */
export function rollMasteryPoolDice(
  numDice: number,
  options?: PoolRollOpts,
): { dice: number[]; exploded: number[]; dieChains: number[][] } {
  return rollDice(numDice, options);
}

function rollDice(
  numDice: number,
  options?: PoolRollOpts,
): { dice: number[]; exploded: number[]; dieChains: number[][] } {
  const explodeOn78 = !!options?.explodeOn78;
  const rerollMax = resolveAdvantageRerollMax(options);
  const rollDisadvantage = !!options?.rollDisadvantage;
  const dice: number[] = [];
  const exploded: number[] = [];
  const dieChains: number[][] = [];

  if (rollDisadvantage) {
    // Phase 1: roll every die flat (no explosions yet). Phase 2: explode
    // exactly one eligible die (8 normally; 4 or 8 with Crit). Any choice among
    // eligible faces is equivalent for the explosion expectation.
    const initial: number[] = [];
    for (let i = 0; i < numDice; i++) {
      let face = rollFlatD8();
      face = applyAdvantageReroll(face, rerollMax);
      initial.push(face);
    }
    const explodeIndex = initial.findIndex((f) =>
      explodeOn78 ? isCriticalExplodeFace(f) : f === EXPLODE_VALUE,
    );
    for (let i = 0; i < numDice; i++) {
      const face = initial[i]!;
      if (i === explodeIndex) {
        const tail = explodeOn78 ? rollExplodingDieChainCritFaces() : rollExplodingDieChain();
        const faces = [face, ...tail.faces];
        const total = faces.reduce((a, b) => a + b, 0);
        dieChains.push(faces);
        dice.push(total);
        if (faces.length > 1) exploded.push(i);
      } else {
        dieChains.push([face]);
        dice.push(face);
      }
    }
    return { dice, exploded, dieChains };
  }

  for (let i = 0; i < numDice; i++) {
    if (rerollMax > 0) {
      // Initial face — Skill/Combat Advantage reroll, then explosion chain.
      let initialFace = rollFlatD8();
      initialFace = applyAdvantageReroll(initialFace, rerollMax);
      const explodes = explodeOn78 ? isCriticalExplodeFace(initialFace) : initialFace === EXPLODE_VALUE;
      if (!explodes) {
        dieChains.push([initialFace]);
        dice.push(initialFace);
        continue;
      }
      const tail = explodeOn78 ? rollExplodingDieChainCritFaces() : rollExplodingDieChain();
      const faces = [initialFace, ...tail.faces];
      const total = faces.reduce((a, b) => a + b, 0);
      dieChains.push(faces);
      dice.push(total);
      exploded.push(i);
      continue;
    }

    const chain = explodeOn78 ? rollExplodingDieChainCritFaces() : rollExplodingDieChain();
    dieChains.push(chain.faces);
    dice.push(chain.total);
    if (chain.exploded) exploded.push(i);
  }

  return { dice, exploded, dieChains };
}

/**
 * Select the highest K dice from an array
 * Returns indices of kept dice
 */
function selectHighestDice(dice: number[], keepDice: number): number[] {
  // Create array of [value, originalIndex] pairs
  const indexed = dice.map((value, index) => ({ value, index }));
  
  // Sort by value descending
  indexed.sort((a, b) => b.value - a.value);
  
  // Take the top K dice
  const kept = indexed.slice(0, keepDice);
  
  // Return the original indices, sorted
  return kept.map(d => d.index).sort((a, b) => a - b);
}

/**
 * Calculate total from kept dice
 */
function calculateTotal(dice: number[], keptIndices: number[]): number {
  return keptIndices.reduce((sum, index) => sum + dice[index], 0);
}

/** Prompt only when Dialog exists and at least one Guaranteed Eight is legal. */
async function promptGuaranteedEights(max: number, pool: number, masteryRank: number): Promise<number> {
  const DialogCtor = (globalThis as any).Dialog;
  if (!DialogCtor || max <= 0) return 0;
  const options = Array.from({ length: max + 1 }, (_, n) => {
    const rolled = pool - n * 8;
    const label =
      n === 0
        ? `0 — roll ${pool} dice`
        : `${n} — ${rolled} dice + ${n} Guaranteed Eight${n === 1 ? '' : 's'}`;
    return `<option value="${n}">${label}</option>`;
  }).join('');
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (n: number) => {
      if (settled) return;
      settled = true;
      resolve(Math.max(0, Math.min(max, Math.floor(n) || 0)));
    };
    try {
      const dialog = new DialogCtor({
        title: 'Guaranteed Eight',
        content: `<form class="mastery-guaranteed-eight">
          <p>Exchange 8 dice from the final pool for 1 Guaranteed Eight. At least ${masteryRank} dice must still be rolled. A Guaranteed Eight does not count toward that minimum.</p>
          <div class="form-group"><label>Guaranteed Eights</label>
            <select name="guaranteedEights">${options}</select>
          </div>
        </form>`,
        buttons: {
          roll: {
            icon: '<i class="fas fa-dice-d8"></i>',
            label: 'Roll',
            callback: (html: any) => {
              const jq = html?.find?.('[name="guaranteedEights"]');
              const raw = jq?.val?.() ?? html?.querySelector?.('[name="guaranteedEights"]')?.value;
              finish(Number(raw) || 0);
            },
          },
        },
        default: 'roll',
        close: () => finish(0),
      });
      dialog.render(true);
    } catch {
      finish(0);
    }
  });
}

/** Margin raises: each full +4 over TN = 1 Raise (echo, ritual, skill checks). */
export function countMarginRaises(total: number, tn: number): number {
  if (total < tn) return 0;
  return Math.floor((total - tn) / RAISE_INCREMENT);
}

/**
 * Perform a Mastery System roll
 * Roll N d8, keep K highest, add skill bonus
 * Dice explode on 8
 */
export async function masteryRoll(options: RollOptions): Promise<MasteryRollResult> {
  let keepDice = Math.max(1, Math.floor(Number(options.keepDice) || 1));
  const { skill = 0, tn = 0, label = 'Roll' } = options;
  let { numDice, flavor = '' } = options;

  // Stress Breakdown Virtue: next action gains +1 Keep (Players Guide ~9223).
  if (options.actorId || options.actorRef) {
    try {
      const virtueActor: any =
        options.actorRef ?? (game as any)?.actors?.get?.(options.actorId);
      if (virtueActor) {
        const { consumeStressBreakdownVirtueKeep } = await import(
          '../combat/stress-breakdown.js'
        );
        const bonus = await consumeStressBreakdownVirtueKeep(virtueActor);
        if (bonus > 0) {
          keepDice += bonus;
          const note = 'Stress Breakdown Virtue: +1 Keep';
          flavor = flavor ? `${flavor} | ${note}` : note;
        }
      }
    } catch (err) {
      console.warn('Mastery System | stress virtue keep failed', err);
    }
  }
  // Pre-Auto-Raise pool size, preserved so the reroll recipe can re-apply the
  // same Auto-Raise deduction on reroll without double-counting the cost.
  const originalNumDice = numDice;

  // Auto-Raises removed under new Raise rules.
  void originalNumDice;

  const normalTnVal = Math.max(0, Math.floor(options.normalTn ?? tn ?? 0));
  const declaredRaiseSlots = Math.max(0, Math.floor(options.declaredRaiseSlots ?? 0));
  const raiseTnVal =
    options.raiseTn != null
      ? Math.max(0, Math.floor(options.raiseTn))
      : declaredRaiseSlots > 0
        ? normalTnVal + declaredRaiseSlots * RAISE_INCREMENT
        : normalTnVal;
  let stoneBonusRaises = Math.max(0, Math.floor(options.stoneBonusRaises ?? 0));
  if (stoneBonusRaises > 0 && options.actorId && !options.isRerollResult) {
    try {
      const actor = (globalThis as any).game?.actors?.get?.(options.actorId);
      if (actor) {
        const { consumeFreeRaises } = await import('../combat/action-economy.js');
        stoneBonusRaises = await consumeFreeRaises(actor, stoneBonusRaises);
      }
    } catch (err) {
      console.warn('Mastery System | Free Raise spend failed', err);
    }
  }
  const raiseModel = options.raiseModel ?? 'power';
  const bloodRaises = Math.max(0, Math.floor(options.bloodRaises ?? 0));
  const raiseTnRollBonus = Math.max(0, Math.floor(options.raiseTnRollBonus ?? 0));

  // Power Mechanics Engine — consult the actor's aggregated dice-pool deltas
  // for this roll kind and adjust the pool before rolling. The delta is
  // additive on top of any caller-supplied numDice (which typically already
  // reflects attribute + health penalty).
  const kind: MasteryRollKind | undefined = options.rollKind;
  // Manual roll bonus (flat, applied after dice resolution). Captured here
  // so it is in scope when we post-process `total` further down.
  let manualFlatBonus = 0;
  if (options.actorId) {
    try {
      const actor: any = (game as any)?.actors?.get?.(options.actorId);
      if (actor) {
        // Mechanics-engine dice delta — only for the kinds the engine tracks
        // (attack / skill / damage). Generic and contest pools get none.
        if (kind === 'attack' || kind === 'skill' || kind === 'damage') {
          const { getRollDiceDelta } = await import('../utils/power-mechanics.js');
          const targetActor: any = options.targetActorId
            ? ((game as any)?.actors?.get?.(options.targetActorId) ?? null)
            : null;
          const delta = getRollDiceDelta(actor, kind, targetActor);
          if (delta !== 0) {
            const adjusted = Math.max(1, numDice + delta);
            const sign = delta > 0 ? '+' : '';
            const ctx = targetActor ? ' vs target' : '';
            const note = `Power Mechanics: ${sign}${delta} dice (${kind}${ctx})`;
            flavor = flavor ? `${flavor} | ${note}` : note;
            numDice = adjusted;
          }
        }

        // Manual Adjustments — character-sheet-authored flat + bonus d8
        // layered on top of the mechanics delta. Applies to every roll with
        // an actor context. `manualKindFromRollKind` returns `null` for
        // generic rolls, which still surfaces `rolls.any` (global bonus).
        const adj = readManualAdjustments(actor);
        const manualKind = manualKindFromRollKind(kind);
        const manualBonus = manualRollBonusForKind(adj, manualKind);
        if (manualBonus.dice !== 0) {
          const sign = manualBonus.dice > 0 ? '+' : '';
          const kindLabel = manualKind ?? 'any';
          const note = `Manual Bonus: ${sign}${manualBonus.dice}d8 (${kindLabel})`;
          flavor = flavor ? `${flavor} | ${note}` : note;
          numDice = Math.max(1, numDice + manualBonus.dice);
        }
        if (manualBonus.flat !== 0) {
          manualFlatBonus = manualBonus.flat;
          const sign = manualBonus.flat > 0 ? '+' : '';
          const kindLabel = manualKind ?? 'any';
          const note = `Manual Bonus: ${sign}${manualBonus.flat} flat (${kindLabel})`;
          flavor = flavor ? `${flavor} | ${note}` : note;
        }
      }
    } catch (err) {
      // Best-effort only — never fail a roll because of aggregator issues.
      console.warn('Mastery System | power-mechanics delta lookup failed', err);
    }
  }

  // ── Canonical Order of Pool Reduction ─────────────────────────────────
  // At this point `numDice` = base pool (+ skill rule + situational caller
  // modifiers) + mechanics/manual flat modifiers. `finalizeRolledPool` then
  // applies, in canonical order: flat Special reductions (Disoriented /
  // Weaken / Soulburn / Challenge) → percentage Health & Encumbrance penalty
  // (only when `applyPoolPenalties` is set) → Mastery Rank pool floor.
  let autoFailReason: string | undefined;
  if (options.actorId || options.actorRef) {
    try {
      const actor: any = options.actorRef ?? (game as any)?.actors?.get?.(options.actorId);
      if (actor) {
        const finalized = finalizeRolledPool(actor, numDice, keepDice, {
          rollKind: kind,
          poolAttribute: options.poolAttribute,
          targetRefs: [
            ...(options.targetRefs ?? []),
            ...(options.targetActorId ? [options.targetActorId] : []),
          ],
          checkContext: options.checkContext,
          autoFailIntent: options.autoFailIntent,
          applyPoolPenalties: !!options.applyPoolPenalties,
          ...(options.applyFear !== undefined ? { applyFear: options.applyFear } : {}),
          ...(options.floorExemptDice ? { floorExemptDice: options.floorExemptDice } : {}),
          ...(options.specialKeepOne ? { specialKeepOne: true } : {}),
          ...(options.applyPoolFloor === false ? { applyPoolFloor: false } : {}),
        });
        numDice = finalized.numDice;
        if (numDice <= 0) {
          keepDice = 0;
          autoFailReason = finalized.autoFailReason || 'Pool of 0 dice';
        } else {
          keepDice = Math.max(1, Math.min(numDice, finalized.keepDice || keepDice));
        }
        autoFailReason = autoFailReason || finalized.autoFailReason;
        for (const note of finalized.notes) {
          flavor = flavor ? `${flavor} | ${note}` : note;
        }
      }
    } catch (err) {
      console.warn('Mastery System | pool reduction stage failed', err);
    }
  }

  // Split-Attack (and similar): enforce a hard ceiling on the pool *after* all
  // additive adjustments so `rollDice.attack` bonuses cannot undo the executor's
  // halved `flags.attributeValue`.
  const attackCap =
    typeof options.attackDiceCap === 'number' &&
    Number.isFinite(options.attackDiceCap) &&
    options.attackDiceCap > 0
      ? Math.floor(options.attackDiceCap)
      : 0;
  if (attackCap > 0 && numDice > attackCap) {
    const before = numDice;
    numDice = attackCap;
    const note = `Pool cap: ${before} → ${numDice}d8 (Split-Attack / strike limit)`;
    flavor = flavor ? `${flavor} | ${note}` : note;
  }

  const poolBeforeGuaranteed = numDice;
  let guaranteedEights = 0;
  const poolAndKeep = options.poolAndKeep !== false && kind !== 'damage';
  if (poolAndKeep && !autoFailReason) {
    let masteryRank = Math.max(1, keepDice);
    try {
      const geActor: any =
        options.actorRef ??
        (options.actorId ? (globalThis as any).game?.actors?.get?.(options.actorId) : null);
      if (geActor) masteryRank = getRulesMasteryRank(geActor);
    } catch {
      /* keep the Keep count as the floor */
    }
    const maxGe = maxGuaranteedEights(numDice, masteryRank);
    let requested = 0;
    if (maxGe > 0 && typeof options.guaranteedEights === 'number') {
      requested = Math.floor(options.guaranteedEights);
    } else if (maxGe > 0 && typeof options.guaranteedEights !== 'number') {
      requested = await promptGuaranteedEights(maxGe, numDice, masteryRank);
    }
    if (requested > 0) {
      const exchanged = applyGuaranteedEightExchange(numDice, masteryRank, requested);
      if (exchanged.ok && exchanged.guaranteedEights > 0) {
        guaranteedEights = exchanged.guaranteedEights;
        numDice = exchanged.rolledDice;
        const label =
          guaranteedEights === 1 ? '1 Guaranteed Eight' : `${guaranteedEights} Guaranteed Eights`;
        const note = `Pool: ${poolBeforeGuaranteed} → ${numDice} dice + ${label}`;
        flavor = flavor ? `${flavor} | ${note}` : note;
      }
    }
  }

  const explodeAttack78 = !!options.attackExplodeDiceOn78;
  if (explodeAttack78) {
    flavor = flavor
      ? `${flavor} | Crit: d8 pool explodes on 4 and 8`
      : 'Crit: d8 pool explodes on 4 and 8';
  }

  const rollAdvantage = !!options.rollAdvantage;
  const rollDisadvantage = !!options.rollDisadvantage;
  const skillAdvMax = Math.max(
    0,
    Math.min(6, Math.floor(Number(options.skillAdvantageRerollMax) || 0)),
  );
  const effectiveAdvMax = skillAdvMax > 0 ? skillAdvMax : rollAdvantage ? 1 : 0;
  if (effectiveAdvMax > 0) {
    const note =
      effectiveAdvMax === 1
        ? 'Profession Advantage: reroll any face of 1 once'
        : `Profession Advantage: reroll initial faces 1–${effectiveAdvMax} once`;
    flavor = flavor ? `${flavor} | ${note}` : note;
  }
  if (rollDisadvantage) {
    const note = explodeAttack78
      ? 'Disadvantage: only one 4 or 8 may explode'
      : 'Disadvantage: only one 8 may explode';
    flavor = flavor ? `${flavor} | ${note}` : note;
  }
  // Both may apply at once — the book does not cancel them into a normal roll.
  const useDis = rollDisadvantage;
  const rolled = rollDice(numDice, {
    explodeOn78: explodeAttack78,
    rollAdvantage: effectiveAdvMax === 1 && skillAdvMax <= 0,
    skillAdvantageRerollMax: effectiveAdvMax,
    rollDisadvantage: useDis,
  });
  const geChains: number[][] = [];
  const geDice: number[] = [];
  const geExploded: number[] = [];
  for (let g = 0; g < guaranteedEights; g += 1) {
    const chain = rollGuaranteedEightChain(() => Math.floor(Math.random() * 8) + 1);
    geChains.push(chain.faces);
    geDice.push(chain.total);
    if (chain.faces.length > 1) geExploded.push(g);
  }
  const dice = [...geDice, ...rolled.dice];
  const dieChains = [...geChains, ...rolled.dieChains];
  const exploded = [...geExploded, ...rolled.exploded.map((index) => index + guaranteedEights)];
  // Select highest dice to keep
  const keptIndices = selectHighestDice(dice, keepDice);
  const keptValues = keptIndices.map(i => dice[i]);
  // Calculate total from kept dice
  const diceTotal = calculateTotal(dice, keptIndices);
  // Add skill bonus (deprecated: now handled via skill spending, but kept for compatibility)
  // `manualFlatBonus` is layered on top — it was already announced in `flavor`.
  const totalBeforeBlood = diceTotal + skill + manualFlatBonus;
  const total = totalBeforeBlood + bloodRaises * RAISE_INCREMENT;

  let raiseOutcome: RaiseOutcome;
  let success: boolean;
  let raises: number;

  if (autoFailReason) {
    raiseOutcome = 'fail';
    success = false;
    raises = 0;
  } else if (raiseModel === 'margin') {
    success = total >= normalTnVal;
    raises = success ? countMarginRaises(total, normalTnVal) : 0;
    raiseOutcome = success ? 'full' : 'fail';
  } else if (raiseModel === 'skill') {
    // Ordinary Skill Checks: must meet Final TN (Base + Paid×4). No margin-minted Raises.
    // Free Raises are awarded on success via freeRaisesAvailableAtSuccess (not stone bonuses).
    const freeOnSuccess = Math.max(
      0,
      Math.floor(Number(options.freeRaisesAvailableAtSuccess ?? 0) || 0),
    );
    if (declaredRaiseSlots > 0 || raiseTnVal > normalTnVal) {
      raiseOutcome = resolveRaiseOutcome(total, normalTnVal, declaredRaiseSlots, raiseTnRollBonus);
      success = raiseOutcome === 'full';
      raises = success ? declaredRaiseSlots + freeOnSuccess + stoneBonusRaises : 0;
    } else {
      success = total >= normalTnVal;
      raiseOutcome = success ? 'full' : 'fail';
      raises = success ? freeOnSuccess + stoneBonusRaises : 0;
    }
  } else {
    raiseOutcome = resolveRaiseOutcome(
      total,
      normalTnVal,
      declaredRaiseSlots,
      raiseTnRollBonus,
    );
    success = raiseOutcome === 'full';
    raises =
      raiseOutcome === 'full' ? declaredRaiseSlots + stoneBonusRaises : 0;
  }
  // Power combat: the decisive TN is Final TN (Base + Paid Raises × 4).
  const reportedTn = raiseModel === 'power' ? raiseTnVal : normalTnVal;
  // Create result object
  const result: MasteryRollResult & {
    keptIndices?: number[];
    label?: string;
    flavor?: string;
    raiseOutcome?: RaiseOutcome;
    normalTn?: number;
    raiseTn?: number;
  } = {
    total,
    dice,
    kept: keptValues,
    keptIndices: keptIndices,
    skill,
    tn: reportedTn,
    raises,
    success,
    exploded,
    dieChains,
    label,
    flavor,
    raiseOutcome,
    normalTn: normalTnVal,
    raiseTn: raiseTnVal,
    stoneBonusRaises,
    ...(autoFailReason ? { autoFailReason } : {}),
    ...(guaranteedEights > 0
      ? {
          guaranteedEights,
          poolBeforeGuaranteed,
          rolledDice: numDice,
        }
      : {}),
  };
  const rollRecipe: MasteryRollRecipe = {
    numDice: options.numDice,
    keepDice,
    skill,
    tn: normalTnVal,
    label,
    flavor,
    actorId: options.actorId ?? null,
    skillKey: options.skillKey ?? null,
    isSkillRoll: !!options.isSkillRoll,
    baseModifier: options.baseModifier ?? 0,
    ...(options.poolAttribute ? { poolAttribute: options.poolAttribute } : {}),
    ...(options.targetRefs?.length ? { targetRefs: options.targetRefs } : {}),
    ...(options.applyPoolPenalties ? { applyPoolPenalties: true } : {}),
    normalTn: normalTnVal,
    raiseTn: raiseTnVal,
    declaredRaiseSlots,
    stoneBonusRaises,
    raiseModel,
    ...(bloodRaises > 0 ? { bloodRaises } : {}),
    ...(raiseTnRollBonus > 0 ? { raiseTnRollBonus } : {}),
    ...(typeof options.attackDiceCap === 'number' &&
    Number.isFinite(options.attackDiceCap) &&
    options.attackDiceCap > 0
      ? { attackDiceCap: Math.floor(options.attackDiceCap) }
      : {}),
    ...(options.attackExplodeDiceOn78 ? { attackExplodeDiceOn78: true } : {}),
    ...(rollAdvantage ? { rollAdvantage: true } : {}),
    ...(effectiveAdvMax > 0 ? { skillAdvantageRerollMax: effectiveAdvMax } : {}),
    ...(rollDisadvantage ? { rollDisadvantage: true } : {}),
    ...(guaranteedEights > 0 ? { guaranteedEights } : {}),
    ...(options.attackCardMessageId ? { attackCardMessageId: options.attackCardMessageId } : {}),
  };

  if (!options.skipChat) {
    await sendRollToChat(
      result,
      label,
      flavor,
      options.actorId,
      options.skillKey,
      options.isSkillRoll,
      options.baseModifier,
      rollRecipe,
      !!options.isRerollResult,
      options.skillCheckMeta,
      options.freeRaisesAvailableAtSuccess,
    );
  }

  if (options.skillKey === 'stealth' && options.actorId && result.success !== undefined) {
    try {
      const actor = (globalThis as any).game?.actors?.get?.(options.actorId);
      if (actor) {
        const { applyStealthRollResult } = await import('../combat/perception-combat-hooks.js');
        await applyStealthRollResult(actor, {
          success: !!result.success,
          raises: result.raises ?? 0,
          finalResult: result.total,
        });
      }
    } catch (stealthErr) {
      console.warn('Mastery System | stealth perception state update failed', stealthErr);
    }
  }
  return result;
}

/**
 * Build a Foundry Roll matching the already-evaluated mastery result (no second RNG).
 * One `1d8`-equivalent Die per pool die so explosion faces appear as separate results (core + Dice So Nice).
 */
export function buildMasteryDisplayRoll(
  result: MasteryRollResult & { keptIndices?: number[] },
  skillBonus: number
): Roll {
  const Die = foundry.dice.terms.Die;
  const OperatorTerm = foundry.dice.terms.OperatorTerm;
  const NumericTerm = foundry.dice.terms.NumericTerm;
  const keptIdx = new Set(result.keptIndices ?? []);
  const chains = result.dieChains;
  const n = result.dice.length;
  const terms: InstanceType<typeof foundry.dice.terms.RollTerm>[] = [];

  for (let i = 0; i < n; i++) {
    if (i > 0) terms.push(new OperatorTerm({ operator: '+' }));
    const faces = chains?.[i]?.length ? chains[i]! : [result.dice[i]!];
    const dieResults = faces.map((face, j) => {
      const isLast = j === faces.length - 1;
      const r: Record<string, unknown> = {
        result: face,
        active: true,
        discarded: false,
        exploded: !isLast,
        rerolled: false
      };
      if (keptIdx.has(i)) (r as { kept?: boolean }).kept = true;
      return r;
    });
    const die = new Die({ faces: 8, number: 1, results: dieResults as any });
    (die as unknown as { _evaluated: boolean })._evaluated = true;
    terms.push(die);
  }

  if (skillBonus !== 0) {
    terms.push(new OperatorTerm({ operator: '+' }));
    const num = new NumericTerm({ number: skillBonus });
    (num as unknown as { _evaluated: boolean })._evaluated = true;
    terms.push(num);
  }

  const RollCls = (globalThis as unknown as { Roll: typeof Roll }).Roll;
  const roll = RollCls.fromTerms(terms);
  (roll as unknown as { _evaluated: boolean; _total: number })._evaluated = true;
  (roll as unknown as { _total: number })._total = result.total;
  return roll;
}

/** Optional Dice So Nice animation for an already-resolved mastery roll. */
export async function showMasteryRollDice3d(
  result: MasteryRollResult & { keptIndices?: number[] },
  skillBonus = 0,
): Promise<void> {
  try {
    const dice3d = (game as any)?.dice3d;
    if (!dice3d?.showForRoll) return;
    const roll = buildMasteryDisplayRoll(result, skillBonus);
    await dice3d.showForRoll(roll, game.user, true);
  } catch {
    /* optional module */
  }
}

/**
 * Send roll result to chat
 */
async function sendRollToChat(
  result: MasteryRollResult,
  label: string,
  flavor: string,
  actorId?: string,
  skillKey?: string,
  isSkillRoll?: boolean,
  baseModifier?: number,
  rollRecipe?: MasteryRollRecipe,
  isRerollResult?: boolean,
  skillCheckMeta?: RollOptions['skillCheckMeta'],
  freeRaisesAvailableAtSuccess?: number,
): Promise<void> {
  try {
    // Get actor if available
    let actor = null;
    if (actorId && (game as any).actors) {
      actor = (game as any).actors.get(actorId);
    }

    // DF 2026: post-roll Skill Point spend is retired. Skill rolls use Specialization Raises before the roll.

    const diceSum = result.total - result.skill;
    const keptIndices = (result as MasteryRollResult & { keptIndices?: number[] }).keptIndices || [];

    const roll = buildMasteryDisplayRoll(
      result as MasteryRollResult & { keptIndices?: number[] },
      result.skill
    );
    // Build result display HTML
    const successClass = result.success ? 'success' : 'failure';
    
    let content = `
      <div class="mastery-roll">
        <div class="roll-header">
          <h3>${label}</h3>
          ${flavor ? `<div class="flavor">${flavor}</div>` : ''}
        </div>
        
        <div class="roll-details">
          <div class="roll-breakdown">
            <div class="breakdown-line">
              <span>${
                (result as any).guaranteedEights > 0
                  ? `Pool: ${(result as any).poolBeforeGuaranteed} → ${(result as any).rolledDice} dice + ${(result as any).guaranteedEights} Guaranteed Eight${(result as any).guaranteedEights === 1 ? '' : 's'}`
                  : `Rolled ${result.dice.length}d8, kept ${result.kept.length}`
              }</span>
            </div>
            <div class="breakdown-line">
              <span>Dice Rolled:</span>
              <span class="value">${result.dice.map((d, i) => {
                const isKept = keptIndices.includes(i);
                const ch = result.dieChains?.[i];
                const ge = i < ((result as any).guaranteedEights || 0);
                let label =
                  ch && ch.length > 1 ? `${ch.join(' + ')} = ${d}` : String(d);
                if (ge) label = `GE ${label}`;
                return isKept ? `<strong>${label}</strong>` : label;
              }).join(', ')}</span>
            </div>
            <div class="breakdown-line">
              <span>Dice Total (kept):</span>
              <span class="value">${diceSum}</span>
            </div>
            ${result.skill > 0 ? `
              <div class="breakdown-line">
                <span>Skill Points Spent:</span>
                <span class="value">+${result.skill}</span>
              </div>
            ` : ''}
            ${baseModifier && baseModifier !== 0 ? `
              <div class="breakdown-line">
                <span>Modifier:</span>
                <span class="value">${baseModifier >= 0 ? '+' : ''}${baseModifier}</span>
              </div>
            ` : ''}
            <div class="breakdown-line total">
              <span><strong>Final Total:</strong></span>
              <span class="value"><strong>${result.total}</strong></span>
            </div>
          </div>
          
          ${result.tn > 0 || (result as any).raiseTn > 0 ? `
            <div class="roll-result ${successClass}">
              <div class="result-line">
                <span>Final TN:</span>
                <span class="value">${(result as any).raiseTn || result.tn}</span>
              </div>
              ${(result as any).normalTn != null && (result as any).raiseTn > (result as any).normalTn ? `
              <div class="result-line md-sublabel">
                <span>Base TN:</span>
                <span class="value">${(result as any).normalTn} (+${Math.round((((result as any).raiseTn - (result as any).normalTn) / 4))} Paid Raise)</span>
              </div>` : ''}
              <div class="result-line">
                <span><strong>Result:</strong></span>
                <span class="value"><strong>${
                  result.success
                    ? isSkillRoll
                      ? 'SUCCESS'
                      : 'HIT'
                    : isSkillRoll
                      ? 'FAILURE'
                      : 'MISS'
                }</strong></span>
              </div>
              ${
                !skillCheckMeta && Number(result.raises) > 0
                  ? `
                <div class="result-line">
                  <span><strong>Raises available:</strong></span>
                  <span class="value"><strong>${result.raises}</strong></span>
                </div>`
                  : ''
              }
              ${
                skillCheckMeta && result.success
                  ? `
              <div class="result-line md-sublabel">
                <span>Raise budget:</span>
                <span class="value">${Math.max(
                  0,
                  Math.floor(Number(skillCheckMeta.paidRaisesDeclared) || 0),
                )} Paid${
                      skillCheckMeta.trained === false
                        ? ' · Untrained (no Raises)'
                        : ''
                    }</span>
              </div>`
                  : ''
              }
              __CHALLENGE_LINE__
              ${isSkillRoll && result.success && actor ? `
                <div class="result-line" title="Opposed Skill Rolls: if this was a Setup Roll, the Final Result is the TN the opposing creature must meet.">
                  <span>Opposing TN (Setup Roll):</span>
                  <span class="value">${buildOpposedSkillTn(result.total)}</span>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <div class="ms-skill-raise-alloc-host" data-ms-skill-raise-host="1"></div>
        
        ${isRerollResult ? '' : `
        <div class="mastery-faith-reroll-bar">
          <button type="button" class="faith-fracture-reroll-btn" title="Spend 1 Reroll Point. Once per roll.">
            <i class="fas fa-sync-alt"></i> Reroll (${Math.max(0, Math.floor(Number((actor as any)?.system?.faithFractures?.current) || 0))} left)
          </button>
          <span class="faith-fracture-reroll-hint">One reroll per roll, shared by the whole table. Single-die abilities may still reroll individual dice afterwards (each die once).</span>
        </div>`}
      </div>
    `;
    
    // Flags: omit dieChains — they duplicate explosion data already in rolls[] and can bloat
    // message flags (Forge / large pools), which may break chat create or sync after a few rolls.
    const { dieChains: _omitDieChainsFromFlags, ...rollResultForFlags } = result as MasteryRollResult & {
      dieChains?: number[][];
    };

    const freeAvail = Math.max(
      0,
      Math.floor(
        Number(
          skillCheckMeta?.freeRaisesAvailableAtSuccess ?? freeRaisesAvailableAtSuccess ?? 0,
        ) || 0,
      ),
    );
    const paidDeclared = Math.max(
      0,
      Math.floor(Number(skillCheckMeta?.paidRaisesDeclared ?? rollRecipe?.declaredRaiseSlots ?? 0) || 0),
    );

    let challengeMeta:
      | {
          successes: number;
          progress: number;
          target: number;
          complete: boolean;
          blockedReason?: string;
        }
      | null = null;
    let challengeLineHtml = '';
    if (
      skillCheckMeta?.challengeContribution &&
      !skillCheckMeta.comparative &&
      isSkillRoll &&
      actorId &&
      !isRerollResult
    ) {
      try {
        const {
          actorAlreadyContributed,
          isChallengeComplete,
          readActiveChallenge,
          recordChallengeContribution,
        } = await import('../rules/active-challenge.js');
        const { resolveChallengeContribution } = await import('../rules/challenge-rolls.js');
        const active = readActiveChallenge();
        const already = !!active && actorAlreadyContributed(active, actorId);
        const baseTn = Math.max(
          0,
          Math.floor(
            Number(skillCheckMeta.baseTn ?? (result as any).normalTn ?? result.tn) || 0,
          ),
        );
        const freeToward = Math.max(
          0,
          Math.floor(Number((skillCheckMeta as any)?.challengeFreeRaisesTowardProgress) || 0),
        );
        const freeSource = String((skillCheckMeta as any)?.challengeFreeRaiseSource || '');
        const resolved = resolveChallengeContribution({
          rollTotal: result.total,
          baseTn,
          paidRaises: paidDeclared,
          freeRaisesTowardProgress: freeToward,
          freeRaiseSource:
            freeSource === 'memory' || freeSource === 'explicit-challenge-roll'
              ? (freeSource as 'memory' | 'explicit-challenge-roll')
              : 'other',
          alreadyContributed: already,
        });
        if (!resolved.ok) {
          challengeMeta = {
            successes: 0,
            progress: active?.accumulated ?? 0,
            target: active?.target ?? 0,
            complete: active ? isChallengeComplete(active) : false,
            blockedReason: resolved.error,
          };
          challengeLineHtml = `<div class="result-line md-sublabel"><span>Challenge:</span><span class="value">${
            resolved.error || 'Blocked'
          }</span></div>`;
        } else if (active) {
          const recorded = await recordChallengeContribution(actorId, resolved.successes);
          const progressState = recorded.state ?? active;
          challengeMeta = {
            successes: recorded.ok ? recorded.successesApplied : resolved.successes,
            progress: progressState.accumulated,
            target: progressState.target,
            complete: recorded.complete || isChallengeComplete(progressState),
            ...(recorded.ok ? {} : { blockedReason: recorded.error }),
          };
          if (recorded.ok) {
            const doneBit = challengeMeta.complete ? ' · complete' : '';
            challengeLineHtml = `<div class="result-line"><span><strong>Challenge:</strong></span><span class="value"><strong>+${challengeMeta.successes}</strong> Success (${challengeMeta.progress} / ${challengeMeta.target})${doneBit}</span></div>`;
          } else {
            challengeLineHtml = `<div class="result-line md-sublabel"><span>Challenge:</span><span class="value">${
              recorded.error || 'Could not record'
            } (would be +${resolved.successes})</span></div>`;
          }
        } else {
          challengeMeta = {
            successes: resolved.successes,
            progress: resolved.successes,
            target: 0,
            complete: false,
            blockedReason: 'No active Challenge.',
          };
          challengeLineHtml = `<div class="result-line md-sublabel"><span>Challenge:</span><span class="value">+${resolved.successes} Success (no active Challenge to record)</span></div>`;
        }
      } catch (challengeErr) {
        console.warn('Mastery System | Challenge contribution resolve failed', challengeErr);
      }
    }

    const contentWithChallenge = content.replace('__CHALLENGE_LINE__', challengeLineHtml);

    const trainedCheck = skillCheckMeta?.trained !== false;
    const skillCheckSnapshot = skillCheckMeta
      ? {
          actorId: actorId || null,
          requestId:
            skillCheckMeta.source?.kind === 'gm-request'
              ? skillCheckMeta.source.requestId
              : undefined,
          taskDescription: skillCheckMeta.taskDescription || '',
          skillName: skillCheckMeta.skillName,
          skillRankAtRoll: skillCheckMeta.skillRankAtRoll,
          attributeKey: skillCheckMeta.attributeKey,
          baseTn: (result as any).normalTn ?? result.tn,
          paidRaisesDeclared: paidDeclared,
          freeRaisesAvailableAtSuccess: freeAvail,
          trained: trainedCheck,
          finalTn: (result as any).raiseTn ?? result.tn,
          rollTotal: result.total,
          success: !!result.success,
          // Trained successes stay pending so Free Raises can be chosen after the roll.
          allocationStatus: !result.success
            ? 'not-applicable'
            : trainedCheck
              ? 'pending'
              : 'finalized',
          effectAllocation: {
            scope: 0,
            speed: 0,
            quality: 0,
            efficiency: 0,
            insight: 0,
            safety: 0,
          },
          proposedBenefit: '',
          sourceKind: skillCheckMeta.source?.kind || 'sheet-verbal',
          gmVerified: !!skillCheckMeta.gmVerified,
          schema: 'df-skill-check-2026-10-24',
          ...(challengeMeta ? { challenge: challengeMeta } : {}),
        }
      : null;

    // Create chat message with serialized Roll object (Foundry v13 expects serialized rolls)
    // Use roll.toJSON() to serialize the roll properly
    const chatData: any = {
      user: (game as any).user?.id,
      speaker: actor ? ChatMessage.getSpeaker({ actor }) : ChatMessage.getSpeaker(),
      content: contentWithChallenge,
      // Do not force style to OTHER - let Foundry infer roll display from presence of rolls
      rolls: [roll.toJSON()],
      sound: CONFIG.sounds.dice,
      flags: {
        'mastery-system': {
          rollResult: rollResultForFlags,
          // Any roll may be rerolled at most once — a message that already IS
          // a reroll result can never be rerolled again (no chaining).
          canReroll: !isRerollResult,
          isRerollResult: !!isRerollResult,
          rollRecipe: rollRecipe || null,
          isSkillRoll: isSkillRoll || false,
          skillKey: skillKey || null,
          actorId: actorId || null,
          baseModifier: baseModifier || 0,
          skillSpentApplied: false,
          faithRerollConsumed: false,
          ...(skillCheckSnapshot ? { skillCheckSnapshot } : {}),
        }
      }
    };
    
    await ChatMessage.create(chatData);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Mastery System | Error sending roll to chat:', error);
    ui.notifications.error(`Failed to send mastery roll to chat: ${errorMessage}`);
    throw error;
  }
}

/**
 * Quick roll from actor
 * Helper function to make rolling easier
 */
export async function quickRoll(
  actor: Actor,
  attributeName: string,
  tn?: number,
  label?: string,
  modifier?: number,
  flavor?: string
): Promise<MasteryRollResult> {
  const actorData = actor.system as any;

  // Base pool = attribute value. Specials, Health/Encumbrance penalties and
  // A pool below Mastery Rank is legal. Zero dice fails inside
  // `masteryRoll` in canonical order (`applyPoolPenalties: true`).
  const numDice = actorData.attributes?.[attributeName]?.value || 0;

  // Get mastery rank (number to keep)
  const keepDice = getRulesMasteryRank(actor);

  const skillBonus = modifier !== undefined ? modifier : 0;

  // Build label
  const rollLabel = label || `${attributeName.charAt(0).toUpperCase() + attributeName.slice(1)} Roll`;
  let flavorText = flavor || '';

  // If no flavor provided, build default
  if (!flavorText) {
    if (modifier !== undefined) {
      flavorText = `modifier: ${modifier >= 0 ? '+' : ''}${modifier}`;
    }
  }

  return await masteryRoll({
    numDice,
    keepDice,
    skill: skillBonus,
    tn,
    label: rollLabel,
    flavor: flavorText,
    actorId: (actor as any).id,
    isSkillRoll: false,
    baseModifier: modifier,
    rollKind: 'generic',
    poolAttribute: attributeName,
    applyPoolPenalties: true
  });
}

// Export functions
export default {
  masteryRoll,
  quickRoll
};

