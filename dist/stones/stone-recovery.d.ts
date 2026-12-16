/**
 * Stone Recovery maths — round 2+, the player decides which spent stones come
 * back. Recovery points equal Mastery Rank. Kept free of Foundry globals so it
 * can be tested; the Stone Powers dialog renders these rows above its matrix.
 *
 * Costs (Homebrewery):
 * - Attribute Stone → Ready: **1** Recovery point
 * - Colorless Stone → Ready: **2** Recovery points (any source except Inspired)
 *
 * Bound and Sealed Stones never return through Recovery. Unused points expire.
 * Inspired Stones (when present) cannot be recovered.
 */
/** Recovery points to return one Exhausted Attribute Stone. */
export declare const STONE_RECOVERY_COST_ATTRIBUTE = 1;
/** Recovery points to return one Exhausted Colorless Stone. */
export declare const STONE_RECOVERY_COST_COLORLESS = 2;
export interface StoneRecoveryPoolInput {
    key: string;
    /** Pool capacity from the attribute. */
    max: number;
    /** Stones currently sitting in the pool. */
    current: number;
    /** Capacity tied up by Sustain / Bound / Sealed / Burned — never refills. */
    sustained: number;
}
export interface StoneRecoveryRow {
    key: string;
    /** Free space the recovery could fill. */
    space: number;
    /** Stones currently in the pool. */
    current: number;
    /** Stones recovered into the pool (never negative). */
    allocated: number;
    canAdd: boolean;
    canRemove: boolean;
}
export interface StoneRecoveryPlan {
    points: number;
    allocated: number;
    remaining: number;
    rows: StoneRecoveryRow[];
    /** No pool can take another stone — the rest of the points is simply lost. */
    saturated: boolean;
    /**
     * Always true: Confirm must never block. Unused Mastery Rank points are
     * simply skipped (player may recover fewer stones than the budget).
     */
    canFinish: boolean;
}
/** Space a pool offers: capacity minus Sustain, minus what is already in it. */
export declare function stoneRecoverySpace(pool: StoneRecoveryPoolInput): number;
/** Points spent by a colorless recovery selection (2 per stone). */
export declare function colorlessRecoveryPointsSpent(stoneCount: number): number;
/**
 * Rows a player can act on, plus the running totals. Every pool with capacity
 * gets a row: "+" takes a spent Attribute stone back (1 Recovery point), "−"
 * undoes one of your own "+" clicks. Allocation never goes below zero. Confirm
 * never blocks.
 *
 * @param points Recovery points still available for Attribute stones after any
 *   Colorless picks (each Colorless costs {@link STONE_RECOVERY_COST_COLORLESS}).
 */
export declare function planStoneRecovery(pools: readonly StoneRecoveryPoolInput[], allocation: Readonly<Record<string, number>>, points: number): StoneRecoveryPlan;
/** Allocation trimmed to what the pools can actually take, for the actor update. */
export declare function clampStoneRecoveryAllocation(pools: readonly StoneRecoveryPoolInput[], allocation: Readonly<Record<string, number>>, points: number): Record<string, number>;
//# sourceMappingURL=stone-recovery.d.ts.map