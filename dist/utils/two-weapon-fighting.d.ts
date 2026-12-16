/**
 * Fighting with Two Weapons (Homebrewery):
 * One-handed weapon in each hand. A legal damaging Martial melee attack
 * (including Standard Attack) adds half the other weapon's Weapon Damage dice,
 * rounded up, to the Damage Roll. No extra Action/Reaction.
 */
export type TwoWeaponFightingOpts = {
    /** Attack delivery type: only melee qualifies. */
    attackType?: string | null;
    ignoreWeaponDamage?: boolean;
    /** Spell delivery never combines with two-weapon fighting. */
    isSpell?: boolean;
};
/** True when the item can contribute Weapon Damage as a one-handed melee weapon. */
export declare function isOneHandedMeleeWeaponItem(item: any): boolean;
/**
 * Weapon Damage dice for TWF math (attacking weapon full; other weapon half, ceil).
 * Prefers Martial Artifact unification, then baked / derived formulas.
 */
export declare function weaponDamageDiceCount(weapon: any | null | undefined): number;
/** Half the other weapon's Weapon Damage dice, rounded up. */
export declare function halfWeaponDamageDiceRoundedUp(dice: number): number;
/**
 * Bonus d8 from the non-attacking one-handed weapon, or 0 when ineligible.
 */
export declare function twoWeaponFightingBonusDice(actor: any, attackWeapon: any | null | undefined, opts?: TwoWeaponFightingOpts): number;
//# sourceMappingURL=two-weapon-fighting.d.ts.map