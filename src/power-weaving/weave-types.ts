/**
 * Power Weaving — types (General Stone Ability).
 * Homebrewery § Power Weaving (p. 210) / General Stone Abilities (p. 176).
 */

export type WeaveDelivery = 'spell' | 'martial';

export interface WeavePreset {
  id: string;
  name: string;
  /** Actor-owned power item ids, in weave order. */
  powerItemIds: string[];
}

export interface WeavePartDescriptor {
  itemId: string;
  name: string;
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
}
