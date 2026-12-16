/**
 * Death Moves (Core v0.9.9.8) — PC only, when Broken becomes Scarred.
 * Last Flare / Hold Fast / All In. NPCs stay on normal Incapacitation.
 */
export type DeathMoveChoice = 'last-flare' | 'hold-fast' | 'all-in';
export declare function isPlayerCharacterActor(actor: any): boolean;
export declare function isBrokenNewlyScarred(barsBefore: Array<{
    name?: string;
    current?: number;
}>, barsAfter: Array<{
    name?: string;
    current?: number;
}>): boolean;
/**
 * Legacy no-op for the five-bar track: Incapacitated is a state, not a bar.
 * Pending Death Move is gated via `pendingDeathMove` so `isIncapacitated` stays false
 * until the player chooses Last Flare / Hold Fast / All In.
 */
export declare function holdIncapacitatedUntilDeathMove(bars: Array<{
    name?: string;
    current?: number;
    max?: number;
}>): void;
export declare function hasPendingDeathMove(actor: any): boolean;
export declare function setPendingDeathMove(actor: any, pending: boolean): Promise<void>;
/** Restore scarred bars starting at Broken, then Wounded, … (toward Healthy). */
export declare function restoreScarredBarsFromBroken(bars: Array<{
    name?: string;
    current?: number;
    max?: number;
}>, count: number): number;
/** Empty all bars (Incapacitated). */
export declare function markBarsIncapacitated(bars: Array<{
    name?: string;
    current?: number;
    max?: number;
}>): void;
export type LastFlarePowerInfo = {
    id: string;
    name: string;
    damageDice: number;
    specials: string[];
    /** True when the Power has damage dice and/or numeric Specials (Attack/Special path). */
    combatCapable: boolean;
};
export type LastFlareActionKind = 'attack-special' | 'other-power' | 'heroic-deed';
export declare function listLastFlarePowers(actor: any, opts?: {
    combatCapableOnly?: boolean;
}): LastFlarePowerInfo[];
export declare function markCharacterDeadAndDeathSpark(actor: any): Promise<void>;
/**
 * Offer Death Moves when Broken newly scars. Mutates `bars` (holds Incapacitated).
 * Returns true if Death Moves handled the outcome (caller should still persist bars).
 */
export declare function maybeOfferDeathMoves(actor: any, barsBefore: Array<{
    name?: string;
    current?: number;
    max?: number;
}>, barsAfter: Array<{
    name?: string;
    current?: number;
    max?: number;
}>): Promise<boolean>;
export declare function offerDeathMovesForBrokenScar(actor: any): Promise<void>;
//# sourceMappingURL=death-moves.d.ts.map