/**
 * Stone Power Activation System
 *
 * Implements:
 * - Power registry with attribute associations
 * - Universal four-Rank costs (Normal 1/2/4/8, Premium 2/4/6/8)
 * - Pool deduction and round state updates
 */
import { type AttributeKey } from '../combat/action-economy.js';
import { STONE_POWERS, type StonePower } from './stone-powers.js';
/**
 * Each activation this Round raises the Ability one Rank. The Rank's
 * additional cost follows the Ability's Normal or Premium curve. A Stone
 * Power Support prefill makes exactly its named Rank free; every lower Rank
 * is activated and paid normally. `legal` is false past Rank 4.
 */
export declare function resolveStonePowerActivation(abilityId: string, rawUsesBefore: number, prefillTier: number): {
    tier: number;
    cost: number;
    supportApplies: boolean;
    legal: boolean;
};
export { STONE_POWERS, type StonePower };
/**
 * Activate a stone power
 *
 * @param actor The actor using the power
 * @param combatant The combatant in combat
 * @param abilityId The stone power ID
 * @param attributeKey For generic powers, which attribute pool to use
 * @returns true if successful, false if failed (insufficient stones, etc.)
 */
export declare function activateStonePower(options: {
    actor: Actor;
    combatant: Combatant;
    abilityId: string;
    attributeKey?: AttributeKey;
    colorlessSpent?: number;
    /** Stones sitting on the card — once-per-combat powers apply the highest complete tier. */
    placedCount?: number;
    /**
     * Several complete Ranks on one card. Apply `tier` once (the Rank's listed
     * value, not the sum of every lower Rank) and record `ranksGained` usage
     * steps. Omit both to buy only the next Rank.
     */
    tier?: number;
    cost?: number;
    ranksGained?: number;
    /**
     * Spend and record the rank, but do not run `apply`. Interactive powers
     * resolve from the post-commit queue.
     */
    deferApply?: boolean;
    /** Power Weaving Tier option (attacks × powers). */
    weavingOption?: {
        attacks: number;
        powers: number;
    };
}): Promise<boolean>;
/**
 * General-Macht aktivieren, wenn die Zahlung über mehrere Stein-Pools verteilt ist (Dialog-Lanes).
 */
export declare function activateGenericStonePowerMixed(options: {
    actor: Actor;
    combatant: Combatant;
    abilityId: string;
    perAttributeStones: Partial<Record<AttributeKey | 'colorless', number>>;
    /** Several complete Ranks on one card — see `activateStonePower`. */
    tier?: number;
    cost?: number;
    ranksGained?: number;
    /** See `activateStonePower`. Generic powers are not interactive today. */
    deferApply?: boolean;
    /** Power Weaving Tier option (attacks × powers). */
    weavingOption?: {
        attacks: number;
        powers: number;
    };
}): Promise<boolean>;
/**
 * Get available stone powers for an actor
 * (could filter based on mastery rank, unlocked powers, etc.)
 */
export declare function getAvailableStonePowers(_actor: Actor): StonePower[];
//# sourceMappingURL=stone-activation.d.ts.map