/**
 * NPC-only traits against named Specials (Core v0.9.9.8 §18.4):
 * Resistance: Special(X), Immunity: Special, Recovery: Special(X).
 */
export type NpcSpecialTraitType = 'resistance' | 'immunity' | 'recovery';
export interface NpcSpecialTrait {
    type: NpcSpecialTraitType;
    /** Display / match name of the Special (e.g. Slow, Blight). */
    special: string;
    /** X for Resistance / Recovery; omitted for Immunity. */
    value?: number;
}
export declare function normalizeSpecialName(name: string): string;
export declare function readNpcSpecialTraits(system: any): NpcSpecialTrait[];
export declare function formatNpcSpecialTraitsLine(traits: NpcSpecialTrait[]): string;
/** Parse sheet textarea lines into trait records. */
export declare function parseNpcSpecialTraitsText(text: string): NpcSpecialTrait[];
export declare function findNpcTraitForSpecial(traits: NpcSpecialTrait[], specialName: string, type: NpcSpecialTraitType): NpcSpecialTrait | null;
/** Actor is an NPC (traits never apply to PCs). */
export declare function actorMayHaveNpcSpecialTraits(actor: any): boolean;
/**
 * Apply Resistance / Immunity to an incoming numeric Special value.
 * Returns null value when blocked or reduced to ≤ 0.
 */
export declare function applyNpcTraitToIncomingSpecial(opts: {
    actor: any;
    specialName: string;
    value: number | null;
}): {
    value: number | null;
    blockedByImmunity: boolean;
    resistanceApplied: number;
    traitNote: string | null;
};
/** Recovery: Special(X) reduction amounts keyed by normalized special name. */
export declare function npcRecoveryReductions(actor: any): Map<string, {
    name: string;
    amount: number;
}>;
/** Announce a trait the first time it bites in this combat. */
export declare function announceNpcSpecialTraitOnce(opts: {
    actor: any;
    specialName: string;
    message: string;
}): Promise<void>;
//# sourceMappingURL=npc-special-traits.d.ts.map