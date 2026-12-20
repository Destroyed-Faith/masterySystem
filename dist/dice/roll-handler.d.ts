/**
 * Dice rolling handler for Mastery System
 * Implements Roll & Keep with exploding 8s
 */
import { MasteryRollResult } from '../types';
import { type CheckContext } from '../system/auto-fail.js';
/** Roll-kind hint used by the Power Mechanics Engine to look up dice-pool deltas. */
export type MasteryRollKind = 'attack' | 'skill' | 'damage'
/** Opposed Attribute Contest side (sheet Check / Contest, combat Grapple). No attack / skill dice deltas. */
 | 'contest' | 'generic';
export interface RollOptions {
    numDice: number;
    keepDice: number;
    skill: number;
    tn?: number;
    label?: string;
    flavor?: string;
    actorId?: string;
    skillKey?: string;
    isSkillRoll?: boolean;
    baseModifier?: number;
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
     * Encumbrance penalty after flat reductions. A pool may stay below
     * Mastery Rank. Zero dice fails. Keep cannot exceed the dice that remain.
     */
    applyPoolPenalties?: boolean;
    /** Override Fear pool reduction in `finalizeRolledPool` (default: inferred). */
    applyFear?: boolean;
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
type PoolRollOpts = {
    explodeOn78?: boolean;
    rollAdvantage?: boolean;
    /** Reroll each initial face ≤ max once. Overrides rollAdvantage when > 0. */
    skillAdvantageRerollMax?: number;
    rollDisadvantage?: boolean;
};
/**
 * Roll the initial pool. Standard rule: every face of 8 explodes. With
 * Disadvantage, only one chosen 8 explodes; with Advantage, each initial
 * face ≤ N is rerolled exactly once before resolving explosions.
 */
/** @internal Exported for Crit / Disadvantage pool unit tests. */
export declare function rollMasteryPoolDice(numDice: number, options?: PoolRollOpts): {
    dice: number[];
    exploded: number[];
    dieChains: number[][];
};
/** Margin raises: each full +4 over TN = 1 Raise (echo, ritual, skill checks). */
export declare function countMarginRaises(total: number, tn: number): number;
/**
 * Perform a Mastery System roll
 * Roll N d8, keep K highest, add skill bonus
 * Dice explode on 8
 */
export declare function masteryRoll(options: RollOptions): Promise<MasteryRollResult>;
/**
 * Build a Foundry Roll matching the already-evaluated mastery result (no second RNG).
 * One `1d8`-equivalent Die per pool die so explosion faces appear as separate results (core + Dice So Nice).
 */
export declare function buildMasteryDisplayRoll(result: MasteryRollResult & {
    keptIndices?: number[];
}, skillBonus: number): Roll;
/** Optional Dice So Nice animation for an already-resolved mastery roll. */
export declare function showMasteryRollDice3d(result: MasteryRollResult & {
    keptIndices?: number[];
}, skillBonus?: number): Promise<void>;
/**
 * Quick roll from actor
 * Helper function to make rolling easier
 */
export declare function quickRoll(actor: Actor, attributeName: string, tn?: number, label?: string, modifier?: number, flavor?: string): Promise<MasteryRollResult>;
declare const _default: {
    masteryRoll: typeof masteryRoll;
    quickRoll: typeof quickRoll;
};
export default _default;
//# sourceMappingURL=roll-handler.d.ts.map