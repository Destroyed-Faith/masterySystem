/**
 * Power Weaving eligibility (Stone Ability tiers).
 * Same Delivery / Range / Area; one damage part; each Special/effect once.
 * Max parts come from the paid Power Weaving tier (not Mastery Rank).
 */
import type { WeavePartDescriptor, WeaveValidationResult } from './weave-types.js';
import { STANDARD_ATTACK_PART_ID } from './weave-types.js';
export { STANDARD_ATTACK_PART_ID };
/** @deprecated Use maxWeavePartsForTier — kept for older call sites. */
export declare function maxWeavePartsForMasteryRank(_masteryRank: number): number;
export declare function weaveStoneCostForPartCount(_partCount: number): number;
/**
 * Synthetic Standard Attack part for the current actor loadout.
 * Martial if an equipped weapon; Spell if only Spell Focus / no weapon.
 * Always Single Target; is the Damage part of the weave.
 */
export declare function describeStandardAttackPart(actor?: any): WeavePartDescriptor;
/** Explicit Martial Standard Attack (weapon or Unarmed), ignoring Spell Focus alone. */
export declare function describeMartialStandardAttackPart(actor?: any): WeavePartDescriptor;
/** Standard Spell Attack (Base TN 4, Spell Focus Damage) when a focus is usable. */
export declare function describeSpellStandardAttackPart(): WeavePartDescriptor;
/** True when the actor has an equipped Spell Focus (or equivalent). */
export declare function actorHasEquippedSpellFocus(actor?: any): boolean;
/**
 * Build a weave descriptor from an actor-owned power item (sync).
 */
export declare function describeWeavePartFromPowerItem(item: any): WeavePartDescriptor | null;
export declare function validateWeaveParts(parts: WeavePartDescriptor[], maxParts: number): WeaveValidationResult;
export declare function validateWeavePowerItems(items: any[], maxParts: number): WeaveValidationResult;
/**
 * Resolve preset part ids (power item ids + optional Standard Attack) against an actor.
 * Standard Attack delivery follows peer Power parts (Spell weave → Spell Standard Attack).
 */
export declare function resolveWeavePartsFromIds(actor: any, partIds: string[]): {
    parts: WeavePartDescriptor[];
    error?: string;
};
export declare function validateWeavePartIds(actor: any, partIds: string[], maxParts: number): WeaveValidationResult;
/** Prefer the damage part (incl. Standard Attack) as primary; else first part. */
export declare function pickPrimaryWeavePart(parts: WeavePartDescriptor[]): WeavePartDescriptor | null;
/** True when every part is Support-style and none needs an Attack/Casting Roll. */
export declare function weaveNeedsAttackRoll(parts: WeavePartDescriptor[]): boolean;
export declare function collectWeaveSpecials(parts: WeavePartDescriptor[]): {
    statusSpecials: string[];
    instantSpecials: string[];
    allSpecials: string[];
};
//# sourceMappingURL=weave-eligibility.d.ts.map