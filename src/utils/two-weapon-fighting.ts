/**
 * Fighting with Two Weapons (Homebrewery):
 * One-handed weapon in each hand. A legal damaging Martial melee attack
 * (including Standard Attack) adds half the other weapon's Weapon Damage dice,
 * rounded up, to the Damage Roll. No extra Action/Reaction.
 */

import { resolveMartialArtifactWeaponFormula } from '../combat/artifact-delivery-damage.js';
import { deriveArtifactWeaponDamage } from './artifact-base-derive.js';
import { parseD8Count } from './dice-formula.js';
import {
  getItemEquipmentFlags,
  isNaturallyTwoHandedItem,
  peekWeaponSets,
} from './weapon-sets.js';
import { hasWeaponProperty, isWieldedTwoHanded } from './weapon-properties.js';

export type TwoWeaponFightingOpts = {
  /** Attack delivery type: only melee qualifies. */
  attackType?: string | null;
  ignoreWeaponDamage?: boolean;
  /** Spell delivery never combines with two-weapon fighting. */
  isSpell?: boolean;
};

function findActorItem(actor: any, id: string | null | undefined): any | null {
  if (!actor || !id) return null;
  const key = String(id);
  if (typeof actor.items?.get === 'function') {
    const hit = actor.items.get(key);
    if (hit) return hit;
  }
  const list = Array.isArray(actor.items)
    ? actor.items
    : actor.items instanceof Map
      ? Array.from(actor.items.values())
      : [];
  return list.find((it: any) => String(it?.id) === key) ?? null;
}

/** True when the item can contribute Weapon Damage as a one-handed melee weapon. */
export function isOneHandedMeleeWeaponItem(item: any): boolean {
  if (!item) return false;
  if (item.type === 'shield') return false;
  if (item.type !== 'weapon' && item.type !== 'artifact') return false;
  if (isNaturallyTwoHandedItem(item)) return false;
  if (getItemEquipmentFlags(item).twoHanded === true) return false;
  // Ranged-only / Load weapons are not melee two-weapon partners.
  if (hasWeaponProperty(item, 'ranged') && !hasWeaponProperty(item, 'thrown')) return false;
  const dice = weaponDamageDiceCount(item);
  return dice > 0;
}

/**
 * Weapon Damage dice for TWF math (attacking weapon full; other weapon half, ceil).
 * Prefers Martial Artifact unification, then baked / derived formulas.
 */
export function weaponDamageDiceCount(weapon: any | null | undefined): number {
  if (!weapon?.system) return 0;
  const sys = weapon.system as any;
  if (weapon.type === 'artifact' || sys.fromArtifact) {
    const unified = resolveMartialArtifactWeaponFormula(weapon);
    if (unified) return parseD8Count(unified);
  }
  const artifactLevel = Math.max(
    1,
    Math.min(10, Number(sys.currentLevel) || Number(sys.level) || 1),
  );
  const derived =
    weapon.type === 'artifact' ? deriveArtifactWeaponDamage(sys.baseProfile, artifactLevel) : null;
  const artifactWeaponDamage =
    derived ??
    (typeof sys.artifactWeapon?.damage === 'string' ? sys.artifactWeapon.damage.trim() : '');
  const raw =
    (artifactWeaponDamage.length > 0 ? artifactWeaponDamage : undefined) ??
    sys.damage ??
    sys.weaponDamage ??
    sys.roll?.damage ??
    null;
  return parseD8Count(raw);
}

/** Half the other weapon's Weapon Damage dice, rounded up. */
export function halfWeaponDamageDiceRoundedUp(dice: number): number {
  const n = Math.max(0, Math.floor(Number(dice) || 0));
  if (n <= 0) return 0;
  return Math.ceil(n / 2);
}

/**
 * Bonus d8 from the non-attacking one-handed weapon, or 0 when ineligible.
 */
export function twoWeaponFightingBonusDice(
  actor: any,
  attackWeapon: any | null | undefined,
  opts: TwoWeaponFightingOpts = {},
): number {
  if (!actor || !attackWeapon) return 0;
  if (opts.ignoreWeaponDamage) return 0;
  if (opts.isSpell) return 0;
  const attackType = String(opts.attackType || 'melee').toLowerCase();
  if (attackType !== 'melee') return 0;
  if (isWieldedTwoHanded(attackWeapon)) return 0;
  if (!isOneHandedMeleeWeaponItem(attackWeapon)) return 0;

  const sets = peekWeaponSets(actor);
  const hands = sets.sets[sets.active];
  if (!hands?.mainhand || !hands?.offhand) return 0;
  const mainId = String(hands.mainhand);
  const offId = String(hands.offhand);
  if (mainId === offId) return 0; // two-hand grip or empty partner

  const main = findActorItem(actor, mainId);
  const off = findActorItem(actor, offId);
  if (!main || !off) return 0;
  if (!isOneHandedMeleeWeaponItem(main) || !isOneHandedMeleeWeaponItem(off)) return 0;

  const attackId = String(attackWeapon.id || '');
  // Virtual unarmed / artifact mirrors may lack a matching set id — match by identity.
  let other: any | null = null;
  if (attackId && attackId === mainId) other = off;
  else if (attackId && attackId === offId) other = main;
  else if (attackWeapon === main) other = off;
  else if (attackWeapon === off) other = main;
  else {
    // Forced / virtual weapon: if it isn't one of the two hands, no TWF.
    return 0;
  }

  return halfWeaponDamageDiceRoundedUp(weaponDamageDiceCount(other));
}
