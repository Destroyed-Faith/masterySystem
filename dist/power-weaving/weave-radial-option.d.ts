/**
 * Build RadialCombatOption entries from saved weave presets when Power Weaving is active.
 */
import type { RadialCombatOption } from '../radial-menu/types.js';
import { STANDARD_ATTACK_PART_ID } from './weave-eligibility.js';
import type { WeaveAttackFlags, WeaveDelivery, WeavePartDescriptor } from './weave-types.js';
export type WeaveRadialMeta = {
    weavePresetId: string;
    weavePresetName: string;
    weaveParts: WeavePartDescriptor[];
    weaveStoneCost: number;
    weaveStatusSpecials: string[];
    weaveInstantSpecials: string[];
    weavePowerItemIds: string[];
    weaveMaxParts: number;
    weaveTier: number;
    weaveUsesStandardAttackDamage: boolean;
    weaveDelivery: WeaveDelivery;
    /** False when every part is Support-style (no Attack/Casting Roll). */
    weaveNeedsAttackRoll: boolean;
};
/**
 * Free universal Standard Attack options (SoT p. 186) — no learned Power required.
 * Always Martial (weapon / Unarmed). Standard Spell Attack when a Spell Focus is equipped.
 * Same damage / Raise path as {@link STANDARD_ATTACK_PART_ID} in Power Weaving.
 */
export declare function buildStandardAttackRadialOptions(actor: any): RadialCombatOption[];
/**
 * For each valid preset that fits the paid tier, clone the primary power's radial option
 * (or a synthetic Standard Attack option when that is the Damage part).
 */
export declare function buildWeaveRadialOptions(actor: any, powerOptions: RadialCombatOption[]): RadialCombatOption[];
export declare function weaveMetaFromOption(option: RadialCombatOption | null | undefined): WeaveRadialMeta | null;
/** Equipment-damage Standard Attack (martial or spell) — no Power Dice, no Weave required. */
export declare function isStandaloneStandardAttackOption(option: RadialCombatOption | null | undefined): boolean;
export declare function weaveFlagsFromMeta(meta: WeaveRadialMeta): WeaveAttackFlags;
/** True when this radial option is a Support-only weave (no Attack/Casting Roll). */
export declare function isWeaveSupportOption(option: RadialCombatOption | null | undefined): boolean;
export { STANDARD_ATTACK_PART_ID };
//# sourceMappingURL=weave-radial-option.d.ts.map