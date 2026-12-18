/**
 * Core Ritual TN / Stone costs — DF Players Guide 2026-10-23.
 */
/** Base Ritual TN = 4 × max(3, taskLevel). Minimum 12. */
export declare function ritualBaseTn(taskLevel: number): number;
export declare function finalRitualTn(baseTn: number, paidRaises: number): number;
/** Sealed Stones from total declared Raises (Paid + Free). Cap 3. */
export declare function ritualSealedStoneCost(totalRaises: number): number;
export declare const RITUAL_MAX_TOTAL_RAISES = 8;
export declare const RITUAL_MAX_NAMED_TIER = 4;
/**
 * Free Raises a relevant Specialization contributes to a Ritual.
 * Skill Free Raise progression is retired — always 0 from Spec Rank.
 */
export declare function ritualFreeRaisesFromSpecialization(_rank: number): number;
/** A fitting Profession supplies Profession Advantage. No Profession does not impose untrained Disadvantage. */
export declare function ritualTrainingModifiers(rank: number): {
    rollDisadvantage: false;
    skillAdvantageRerollMax: number;
};
/** Speed is the one Raise effect chosen before the Ritual: 1 Raise halves the time to 1 Forearm. */
export declare const RITUAL_SPEED_RAISES = 1;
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
export declare function allocateRitualRaises(opts: {
    raises: number;
    speedRaises?: number;
    /** Highest table step for this Ritual / mode (Seal Passage sealing: 3). */
    tableMax?: number;
    /** Seal Passage opening: uses exactly Raise 4 of the table. */
    openMode?: boolean;
}): {
    tableStep: number;
    genericRaises: number;
    speedRaises: number;
};
export declare function planRitualRaises(opts: {
    taskLevel: number;
    /** Number of Raises declared before rolling (0–8). */
    declaredRaises?: number;
    /** Reserve one declared Raise for Speed (1 Forearm instead of 1 Tyhran Hour). */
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
}): RitualRaisePlan;
//# sourceMappingURL=ritual-tn.d.ts.map