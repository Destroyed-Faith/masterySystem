import { describe, it, expect } from 'vitest';
import {
  buildAvailableRaiseOptions,
  declaredRaiseFromOptionId,
  resolvePowerSnapshot,
  snapshotToSpecialStrings,
  type PowerSnapshot,
} from '../src/combat/raise-resolution';
import {
  mergeWeaponSpecialsIntoSnapshot,
  parkWeaponSpecialsForRaises,
  splitWeaponSpecialList,
  weaponSpecialEntries,
} from '../src/utils/weapon-specials';

function plainAttack(): PowerSnapshot {
  return {
    damageDice: 0,
    specials: [],
    range: 0,
    areaRadius: 0,
    duration: 0,
    hasAoe: false,
  } as unknown as PowerSnapshot;
}

describe('weapon Precision in the damage Raise menu', () => {
  const crossbow = { system: { specials: ['Penetration(4), Precision(2)'] } };

  it('splits a combined catalog string into separate Specials', () => {
    expect(splitWeaponSpecialList(['Penetration(4), Precision(2)', '—'])).toEqual([
      'Penetration(4)',
      'Precision(2)',
    ]);
    expect(weaponSpecialEntries(crossbow).map((e) => `${e.key}:${e.rank}`)).toEqual([
      'penetration:4',
      'precision:2',
    ]);
  });

  it('offers Precision as a Raise and puts printed + MR on the hit', () => {
    const merged = mergeWeaponSpecialsIntoSnapshot(plainAttack(), weaponSpecialEntries(crossbow));
    const { onHit, raiseSource } = parkWeaponSpecialsForRaises(merged, []);
    const options = buildAvailableRaiseOptions(raiseSource, false);
    expect(options.map((o) => o.id)).toEqual(
      expect.arrayContaining(['special:penetration', 'special:precision']),
    );

    const raise = declaredRaiseFromOptionId('special:precision', options);
    expect(raise).toBeTruthy();
    const resolved = resolvePowerSnapshot({
      base: onHit,
      declaredRaises: [raise!],
      outcome: 'full',
      masteryRank: 2,
      isSpell: false,
    });
    expect(resolved.specials).toEqual([{ key: 'precision', rank: 4 }]);
    expect(snapshotToSpecialStrings(resolved).join(' ')).toMatch(/precision\s*\(\s*4\s*\)/i);
  });
});
