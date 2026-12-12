import { describe, expect, it } from 'vitest';
import {
  halfWeaponDamageDiceRoundedUp,
  isOneHandedMeleeWeaponItem,
  twoWeaponFightingBonusDice,
  weaponDamageDiceCount,
} from '../src/utils/two-weapon-fighting.js';

function weapon(id: string, opts: {
  damage?: string;
  hands?: number;
  innates?: string[];
  type?: string;
  twoHanded?: boolean;
} = {}) {
  return {
    id,
    name: id,
    type: opts.type ?? 'weapon',
    system: {
      damage: opts.damage ?? '2d8',
      hands: opts.hands ?? 1,
      innateAbilities: opts.innates ?? [],
      equipped: true,
    },
    flags: {
      'mastery-system': {
        equipment: {
          slot: id.endsWith('-off') ? 'offhand' : 'mainhand',
          twoHanded: opts.twoHanded === true,
        },
      },
    },
  };
}

function actorWithSet(main: any, off: any) {
  const items = new Map([[main.id, main], [off.id, off]]);
  return {
    id: 'Actor.1',
    items: {
      get: (id: string) => items.get(id),
      values: () => items.values(),
      size: items.size,
    },
    flags: {
      'mastery-system': {
        weaponSets: {
          schemaVersion: 1,
          active: 1,
          stowed: false,
          sets: {
            1: { mainhand: main.id, offhand: off.id },
            2: { mainhand: null, offhand: null },
            3: { mainhand: null, offhand: null },
          },
        },
      },
    },
    getFlag(scope: string, key: string) {
      return this.flags?.[scope]?.[key];
    },
  };
}

describe('Fighting with Two Weapons (Homebrewery)', () => {
  it('rounds half dice up (Longsword 2d8 → +1d8; two 6d8 → +3d8)', () => {
    expect(halfWeaponDamageDiceRoundedUp(1)).toBe(1);
    expect(halfWeaponDamageDiceRoundedUp(2)).toBe(1);
    expect(halfWeaponDamageDiceRoundedUp(6)).toBe(3);
  });

  it('adds half the other one-handed weapon on a melee Martial attack', () => {
    const main = weapon('ls-main', { damage: '2d8' });
    const off = weapon('ls-off', { damage: '2d8' });
    const actor = actorWithSet(main, off);
    expect(twoWeaponFightingBonusDice(actor, main, { attackType: 'melee' })).toBe(1);
    expect(twoWeaponFightingBonusDice(actor, off, { attackType: 'melee' })).toBe(1);
  });

  it('Dagger + Short Sword: attacking dagger gains +1d8 from short sword', () => {
    const dagger = weapon('dag-main', { damage: '1d8', innates: ['Finesse', 'Light'] });
    const short = weapon('ss-off', { damage: '1d8', innates: ['Finesse', 'Light'] });
    const actor = actorWithSet(dagger, short);
    expect(twoWeaponFightingBonusDice(actor, dagger, { attackType: 'melee' })).toBe(1);
  });

  it('does not apply with a shield, two-hand grip, ranged, or spell', () => {
    const main = weapon('ls-main', { damage: '2d8' });
    const shield = {
      id: 'sh-off',
      type: 'shield',
      system: { equipped: true },
      flags: { 'mastery-system': { equipment: { slot: 'offhand' } } },
    };
    expect(
      twoWeaponFightingBonusDice(actorWithSet(main, shield), main, { attackType: 'melee' }),
    ).toBe(0);

    const twoHand = weapon('gs', { damage: '4d8', hands: 2 });
    const actor2h = actorWithSet(twoHand, { ...twoHand, id: 'gs' });
    // Same id both hands → no partner.
    expect(twoWeaponFightingBonusDice(actor2h, twoHand, { attackType: 'melee' })).toBe(0);

    const off = weapon('ls-off', { damage: '2d8' });
    const dual = actorWithSet(main, off);
    expect(twoWeaponFightingBonusDice(dual, main, { attackType: 'ranged' })).toBe(0);
    expect(twoWeaponFightingBonusDice(dual, main, { attackType: 'melee', isSpell: true })).toBe(0);
    expect(
      twoWeaponFightingBonusDice(dual, main, { attackType: 'melee', ignoreWeaponDamage: true }),
    ).toBe(0);
  });

  it('rejects ranged-only partners and counts artifact weapon dice', () => {
    const bow = weapon('bow', {
      damage: '2d8',
      hands: 2,
      innates: ['Ranged (32 m)'],
    });
    expect(isOneHandedMeleeWeaponItem(bow)).toBe(false);

    const art = {
      id: 'art-a',
      type: 'artifact',
      system: {
        damage: '6d8',
        hands: 1,
        currentLevel: 3,
        baseProfile: null,
        equipped: true,
      },
      flags: { 'mastery-system': { equipment: { slot: 'mainhand' } } },
    };
    expect(weaponDamageDiceCount(art)).toBe(6);
  });
});
