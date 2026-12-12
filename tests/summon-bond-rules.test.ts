import { describe, expect, it } from 'vitest';
import {
  BASE_SUMMON,
  computeSummonBond,
  emptyBondSpend,
  maxAttackPurchasesForMr,
  maxDamagePurchasesForMr,
  maxHpPurchasesForMr,
  maxSummonAttackDice,
  maxSummonDamageDice,
  maxSummonHp,
  maxSummonPowerLevel,
  maxSummonSharedDefense,
  powerTokenCostFromPp,
  sharedDefenseOf,
  standardPowerTokenCost,
  summonMrBand,
  summonTokensFromStones,
  SUMMON_BAND_CAPS,
  SUMMON_CAPS,
} from '../src/stones/summon-bond-rules';
import { migrateFamiliarToBond } from '../src/stones/summon-bond-bind';

describe('Summons V2 token formula', () => {
  it('grants 8 tokens per Bound Stone including the first', () => {
    expect(summonTokensFromStones(1)).toBe(8);
    expect(summonTokensFromStones(4)).toBe(32);
    expect(summonTokensFromStones(10)).toBe(80);
  });

});

describe('Summons V2 legacy power cost helpers (catalogue Powers retired)', () => {
  it('still documents ceil(PP/10) for migration tools', () => {
    expect(powerTokenCostFromPp(1)).toBe(1);
    expect(powerTokenCostFromPp(10)).toBe(1);
    expect(powerTokenCostFromPp(11)).toBe(2);
  });

  it('ignores legacy powerTokenCosts in bond token spend', () => {
    const spend = emptyBondSpend(1);
    spend.bodies[0].powerTokenCosts = [12, 8];
    const c = computeSummonBond({
      boundStoneCount: 2,
      movementMode: 'walking',
      spend,
      ownerMasteryRank: 2,
    });
    expect(c.tokensSpent).toBe(0);
    expect(c.bodies[0].powerTokensSpent).toBe(0);
    expect(c.warnings.some((w) => /catalogue Power/.test(w))).toBe(true);
  });
});

describe('Summon MR-band caps (Homebrewery Maximum columns)', () => {
  it('maps owner MR to MR 2 / MR 4 / MR 6 columns', () => {
    expect(summonMrBand(1)).toBe(0);
    expect(summonMrBand(2)).toBe(0);
    expect(summonMrBand(3)).toBe(0);
    expect(summonMrBand(4)).toBe(1);
    expect(summonMrBand(5)).toBe(1);
    expect(summonMrBand(6)).toBe(2);
    expect(summonMrBand(8)).toBe(2);
  });

  it('exposes absolute HP / Attack / Damage / Shared Defense / Movement caps', () => {
    expect(maxSummonHp(2)).toBe(90);
    expect(maxSummonHp(4)).toBe(170);
    expect(maxSummonHp(6)).toBe(330);
    expect(maxSummonSharedDefense(2)).toBe(8);
    expect(maxSummonSharedDefense(4)).toBe(16);
    expect(maxSummonSharedDefense(6)).toBe(32);
    expect(maxSummonAttackDice(2)).toBe(10);
    expect(maxSummonAttackDice(4)).toBe(20);
    expect(maxSummonAttackDice(6)).toBe(40);
    expect(maxSummonDamageDice(2)).toBe(10);
    expect(maxSummonDamageDice(4)).toBe(16);
    expect(maxSummonDamageDice(6)).toBe(40);
    expect(SUMMON_BAND_CAPS.movementM).toEqual([16, 16, 16]);
  });

  it('derives purchase maxima from band caps', () => {
    expect(maxHpPurchasesForMr(2)).toBe(4); // 10 + 4×20 = 90
    expect(maxHpPurchasesForMr(4)).toBe(8); // 10 + 8×20 = 170
    expect(maxHpPurchasesForMr(6)).toBe(16); // 10 + 16×20 = 330
    expect(maxAttackPurchasesForMr(2)).toBe(4); // 2 + 4×2 = 10
    expect(maxAttackPurchasesForMr(4)).toBe(9); // 2 + 9×2 = 20
    expect(maxAttackPurchasesForMr(6)).toBe(19); // 2 + 19×2 = 40
    expect(maxDamagePurchasesForMr(2)).toBe(9); // 1 + 9 = 10
    expect(maxDamagePurchasesForMr(4)).toBe(15); // 1 + 15 = 16
    expect(maxDamagePurchasesForMr(6)).toBe(39); // 1 + 39 = 40
  });

  it('Shared Defense = Armor + (Evade − 4)', () => {
    expect(sharedDefenseOf(0, 4)).toBe(0);
    expect(sharedDefenseOf(8, 4)).toBe(8);
    expect(sharedDefenseOf(0, 12)).toBe(8);
    expect(sharedDefenseOf(16, 4)).toBe(16);
    expect(sharedDefenseOf(0, 20)).toBe(16);
    expect(sharedDefenseOf(8, 12)).toBe(16);
  });

  it('errors when Attack / Damage / HP exceed the MR-band cap', () => {
    const spend = emptyBondSpend(1);
    spend.attackPurchases = 5; // 12d8 > MR2 cap 10d8
    spend.damagePurchases = 10; // 11d8 > MR2 cap 10d8
    spend.bodies[0].hpPurchases = 5; // 110 > 90
    const c = computeSummonBond({
      boundStoneCount: 20,
      movementMode: 'walking',
      spend,
      ownerMasteryRank: 2,
    });
    expect(c.errors.some((e) => /Attack .* exceeds MR-band cap 10d8/.test(e))).toBe(true);
    expect(c.errors.some((e) => /Damage .* exceeds MR-band cap 10d8/.test(e))).toBe(true);
    expect(c.errors.some((e) => /HP .* exceeds MR-band cap 90/.test(e))).toBe(true);
    expect(c.attackDice).toBe(10);
    expect(c.damageDice).toBe(10);
    expect(c.bodies[0].hp).toBe(90);
  });

  it('errors when Shared Defense exceeds the MR-band cap', () => {
    const spend = emptyBondSpend(1);
    spend.bodies[0].armorPurchases = 2; // Armor 8
    spend.bodies[0].evadePurchases = 1; // Evade 8 → Shared Defense 12 > 8 at MR2
    const c = computeSummonBond({
      boundStoneCount: 10,
      movementMode: 'walking',
      spend,
      ownerMasteryRank: 2,
    });
    expect(c.errors.some((e) => /Shared Defense .* exceeds MR-band cap 8/.test(e))).toBe(true);
  });

  it('allows MR4 Shared Defense extremes from the rulebook', () => {
    const armorHeavy = emptyBondSpend(1);
    armorHeavy.bodies[0].armorPurchases = 4; // Armor 16, Evade 4 → SD 16
    const a = computeSummonBond({
      boundStoneCount: 10,
      movementMode: 'walking',
      spend: armorHeavy,
      ownerMasteryRank: 4,
    });
    expect(a.errors.filter((e) => /Shared Defense/.test(e))).toEqual([]);
    expect(sharedDefenseOf(a.bodies[0].armor, a.bodies[0].evade)).toBe(16);

    const evadeHeavy = emptyBondSpend(1);
    evadeHeavy.bodies[0].evadePurchases = 4; // Armor 0, Evade 20 → SD 16
    const e = computeSummonBond({
      boundStoneCount: 10,
      movementMode: 'walking',
      spend: evadeHeavy,
      ownerMasteryRank: 4,
    });
    expect(e.errors.filter((e2) => /Shared Defense/.test(e2))).toEqual([]);
    expect(sharedDefenseOf(e.bodies[0].armor, e.bodies[0].evade)).toBe(16);
  });
});

describe('computeSummonBond', () => {
  it('starts every Movement Mode at 8 m (PG: chosen mode begins at 8 m)', () => {
    const flying = computeSummonBond({
      boundStoneCount: 1,
      movementMode: 'flying',
      spend: emptyBondSpend(1),
    });
    expect(flying.errors).toEqual([]);
    expect(flying.movementM).toBe(8);
    expect(flying.attackDice).toBe(BASE_SUMMON.attackDice);
    expect(flying.tokensAvailable).toBe(8);
    expect(flying.bodies[0].hp).toBe(10);

    // Legacy swim/climb collapse to Walking at base 8 m.
    const swim = computeSummonBond({
      boundStoneCount: 1,
      movementMode: 'swimming' as any,
      spend: emptyBondSpend(1),
    });
    expect(swim.movementM).toBe(8);
  });

  it('collapses legacy Climbing to Walking at base 8 m', () => {
    const c = computeSummonBond({
      boundStoneCount: 1,
      movementMode: 'climbing' as any,
      spend: emptyBondSpend(1),
    });
    expect(c.errors).toEqual([]);
    expect(c.movementM).toBe(8);
  });

  it('caps movement at 16 m', () => {
    const spend = emptyBondSpend(1);
    spend.movementPurchases = 10; // would be 28 m
    const c = computeSummonBond({
      boundStoneCount: 10,
      movementMode: 'walking',
      spend,
    });
    expect(c.errors.some((e) => e.includes('exceeds cap'))).toBe(true);
    expect(c.movementM).toBe(SUMMON_CAPS.maxMovementM);
  });

  it('does not grant extra attacks from additional bodies', () => {
    const spend = emptyBondSpend(3); // 1 + 2 additional
    const c = computeSummonBond({
      boundStoneCount: 4,
      movementMode: 'walking',
      spend,
    });
    expect(c.bodyCount).toBe(3);
    expect(c.summonAttacks).toBe(1);
    expect(c.tokensSpent).toBe(2 * SUMMON_CAPS.extraBodyTokenCost);
  });

  it('charges Extra Attack separately (8 tokens)', () => {
    const spend = emptyBondSpend(1);
    spend.extraAttackPurchases = 1;
    const c = computeSummonBond({
      boundStoneCount: 2,
      movementMode: 'walking',
      spend,
    });
    expect(c.summonAttacks).toBe(2);
    expect(c.tokensSpent).toBe(8);
  });
});

describe('migrateFamiliarToBond', () => {
  it('preserves stones and marks redistribution', () => {
    const bond = migrateFamiliarToBond(
      {
        id: 'fam-1',
        name: 'Owl',
        img: '',
        movementType: 'flying',
        ownerActorId: 'actor-1',
        baseStone: { attribute: 'wits' },
        upgradeStones: [{ id: 'u1', attribute: 'agility', picks: ['hp', 'evade'] }],
        sharedSenses: [],
        boundStoneCount: 2,
        stats: { hp: 22, armor: 0, evade: 8, attack: '2d8', damage: '1d8', movementM: 12 },
        size: 'Tiny',
        locked: false,
      } as any,
      'actor-1',
    );
    expect(bond.boundStoneCount).toBe(2);
    expect(bond.movementMode).toBe('flying');
    expect(bond.needsRedistribution).toBe(true);
    expect(summonTokensFromStones(bond.boundStoneCount)).toBe(16);
  });
});
