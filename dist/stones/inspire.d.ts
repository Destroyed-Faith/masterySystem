/**
 * Influence Stone Ability: Inspire.
 *
 * Share Ready Inspired Colorless Stones with allies in Preparation, after
 * Absorption Stones arrive and before Confirm. Once per Round. Inspired Stones
 * cannot Round-End recover and expire at combat end. Donor activation Stones
 * become Exhausted through the normal spend path.
 */
export declare const INSPIRE_STONE_AMOUNTS: readonly [1, 2, 4, 8];
export declare const INSPIRE_RANGES_M: readonly [8, 16, 24, 32];
export declare const INSPIRE_DRAFT_FLAG = "inspireDraft";
export declare const INSPIRE_GRANTED_FLAG = "inspireGrantedThisRound";
export declare function inspireSpec(tier: number): {
    amount: number;
    rangeM: number;
} | null;
export declare function inspirePreparationOpen(actor: any, combat: {
    id?: string;
    round?: number;
    started?: boolean;
} | null): boolean;
/** Allies (other player characters) within range of the caster. */
export declare function listInspireAlliesInRange(caster: any, rangeM: number): Array<{
    id: string;
    name: string;
}>;
export interface InspireGrant {
    actorId: string;
    amount: number;
}
/**
 * Apply Inspire for the chosen Tier. Grants only the difference above stones
 * already given this Round when the player raises the Tier mid-Preparation.
 */
export declare function applyInspire(args: {
    actor: any;
    tier: number;
    combat?: {
        id?: string;
        round?: number;
        started?: boolean;
    } | null;
}): Promise<{
    ok: boolean;
    granted: number;
    reason?: string;
}>;
export declare function clearInspireRoundState(actor: any): Promise<void>;
//# sourceMappingURL=inspire.d.ts.map