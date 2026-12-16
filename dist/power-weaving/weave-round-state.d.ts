/**
 * Round-state helpers for the General Stone Ability Power Weaving (Premium).
 *
 * Tier options: attacks × powers-per-attack where attacks + powers = tier + 2,
 * and powers ≤ 4. There is no “every attack this Round” mode.
 */
export type PowerWeavingOption = {
    /** How many attacks this Round may be woven. */
    attacks: number;
    /** Max Powers per woven attack. */
    powers: number;
    /** Display label e.g. "2 × 2". */
    label: string;
};
export type PowerWeavingRoundInfo = {
    tier: number;
    /** Max Powers per woven attack (chosen option). */
    maxParts: number;
    /** Remaining woven attacks this Round. */
    charges: number;
    /** Total woven attacks granted this Round (chosen option). */
    wovenAttacks: number;
    /** @deprecated Legacy; always false after Premium rewrite. */
    allAttacks: boolean;
    /** True when at least one weave attack is still available. */
    available: boolean;
    optionLabel: string;
};
/** Options for each Tier (Homebrewery p. 177 / 211). */
export declare const POWER_WEAVING_OPTIONS_BY_TIER: Record<number, readonly PowerWeavingOption[]>;
export declare function powerWeavingOptionsForTier(tier: number): readonly PowerWeavingOption[];
/**
 * Highest Powers-per-attack among options for this Tier (legacy helper /
 * preset structural cap). Prefer the chosen option's `powers` at runtime.
 */
export declare function maxWeavePartsForTier(tier: number): number;
/** Validate / normalize a chosen option for a Tier. Falls back to first option. */
export declare function resolvePowerWeavingOption(tier: number, choice?: Partial<PowerWeavingOption> | null): PowerWeavingOption | null;
/**
 * Migrate legacy round state: Tier 4 + allAttacks → treat as first Tier-4 option
 * (2 × 4) without throwing. Old single-charge tiers keep their maxParts.
 */
export declare function migrateLegacyPowerWeavingBonuses(sb: Record<string, unknown>): void;
export declare function readPowerWeavingRound(actor: any, combat?: any): PowerWeavingRoundInfo;
/**
 * Apply (or raise) Power Weaving for the Round. Highest Tier wins; when the
 * Tier rises, the chosen option replaces the previous allotment.
 */
export declare function applyPowerWeavingTier(actor: any, tier: number, choice?: Partial<PowerWeavingOption> | null, combat?: any): Promise<PowerWeavingOption | null>;
/** Consume one woven-attack charge after a woven attack is rolled. */
export declare function consumePowerWeavingCharge(actor: any, combat?: any): Promise<boolean>;
//# sourceMappingURL=weave-round-state.d.ts.map