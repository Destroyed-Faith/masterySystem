/**
 * Power Weaving — types (General Stone Ability).
 * Homebrewery § Power Weaving (p. 211) / General Stone Abilities (p. 177).
 */
export type WeaveDelivery = 'spell' | 'martial';
/** Sentinel id for a synthetic Standard Attack weave part (no power item). */
export declare const STANDARD_ATTACK_PART_ID = "__standardAttack__";
export interface WeavePreset {
    id: string;
    name: string;
    /**
     * Weave parts in order: actor-owned power item ids and/or
     * {@link STANDARD_ATTACK_PART_ID}.
     */
    powerItemIds: string[];
}
export interface WeavePartDescriptor {
    itemId: string;
    name: string;
    kind: 'power' | 'standardAttack';
    delivery: WeaveDelivery;
    /** Normalized range fingerprint (melee|touch|self|meters). */
    rangeKey: string;
    /** Normalized area fingerprint (single|shape:radius). */
    areaKey: string;
    /** Unique effect keys (special ids + optional "damage"). */
    effectKeys: string[];
    hasDamage: boolean;
    specialOnly: boolean;
    specials: string[];
    damageDice: number;
    /** False for willing-ally Support-only parts (no Attack/Casting Roll). */
    needsAttackRoll: boolean;
    /** Split/Autofire and similar multi-roll templates are illegal in a weave. */
    multiRollBlocked?: boolean;
}
export interface WeaveValidationOk {
    ok: true;
    parts: WeavePartDescriptor[];
    stoneCost: number;
    maxParts: number;
}
export interface WeaveValidationFail {
    ok: false;
    reason: string;
    parts?: WeavePartDescriptor[];
    stoneCost?: number;
    maxParts?: number;
}
export type WeaveValidationResult = WeaveValidationOk | WeaveValidationFail;
/** Attack-card / message flags for a woven attack. */
export interface WeaveAttackFlags {
    weave: true;
    weavePresetId: string | null;
    weavePresetName: string;
    weavePowerItemIds: string[];
    weaveStoneCost: number;
    /** Status specials from all parts; applied before damage. */
    weaveStatusSpecials: string[];
    /** Instant specials (Precision etc.) still folded into damage path. */
    weaveInstantSpecials: string[];
    /** Damage comes from Standard Attack (weapon / Spell Focus), not Power Dice. */
    weaveUsesStandardAttackDamage?: boolean;
    /** Delivery of the weave (shared by all parts). */
    weaveDelivery?: WeaveDelivery;
}
//# sourceMappingURL=weave-types.d.ts.map