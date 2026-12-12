import { describe, expect, it } from 'vitest';
import {
  computeSummonBond,
  emptyBondSpend,
  maxMovementPurchases,
} from '../src/stones/summon-bond-rules';
import {
  applyBondFieldDelta,
  applyBodyFieldDelta,
  inspectBondSpend,
  isAbsurdPurchaseRaw,
  resetIllegalPurchases,
  safePurchaseInt,
  type SpendClampContext,
} from '../src/stones/summon-bond-spend';
import { createEmptyBond, validateBondRitual } from '../src/stones/summon-bond-bind';

const ctx = (over: Partial<SpendClampContext> = {}): SpendClampContext => ({
  boundStoneCount: 1,
  movementMode: 'walking',
  selectedSkills: [],
  ...over,
});

describe('safePurchaseInt', () => {
  it('rejects NaN, negatives, Infinity, and huge values', () => {
    expect(safePurchaseInt(Number.NaN)).toBe(0);
    expect(safePurchaseInt(-3)).toBe(0);
    expect(safePurchaseInt(Number.POSITIVE_INFINITY)).toBe(0);
    expect(safePurchaseInt(534345)).toBe(99);
    expect(safePurchaseInt('999999')).toBe(99);
    expect(safePurchaseInt('nope')).toBe(0);
    expect(safePurchaseInt(null)).toBe(0);
  });

  it('keeps finite non-negative integers', () => {
    expect(safePurchaseInt(3)).toBe(3);
    expect(safePurchaseInt('4')).toBe(4);
    expect(safePurchaseInt(2.9)).toBe(2);
  });
});

describe('Bond upgrade steppers', () => {
  it('cannot enter arbitrary Attack or Damage purchases', () => {
    const spend = emptyBondSpend(1);
    expect(applyBondFieldDelta(spend, 'attackPurchases', 2, ctx())).toBeNull();
    const one = applyBondFieldDelta(spend, 'attackPurchases', 1, ctx());
    expect(one?.attackPurchases).toBe(1);
    const two = applyBondFieldDelta(one!, 'attackPurchases', 1, ctx());
    expect(two?.attackPurchases).toBe(2);
    // 3rd Attack purchase costs 2 more tokens; 1 stone = 8 tokens, 4 already spent
    const three = applyBondFieldDelta(two!, 'attackPurchases', 1, ctx());
    expect(three?.attackPurchases).toBe(3);
    const four = applyBondFieldDelta(three!, 'attackPurchases', 1, ctx());
    expect(four?.attackPurchases).toBe(4);
    expect(applyBondFieldDelta(four!, 'attackPurchases', 1, ctx())).toBeNull();
  });

  it('locks Attack / Damage / HP [+] at the MR-band cap even with spare Tokens', () => {
    const rich = ctx({ boundStoneCount: 20, ownerMasteryRank: 2 });
    const attackMax = emptyBondSpend(1);
    attackMax.attackPurchases = 4; // 10d8 MR2 cap
    expect(applyBondFieldDelta(attackMax, 'attackPurchases', 1, rich)).toBeNull();

    const damageMax = emptyBondSpend(1);
    damageMax.damagePurchases = 9; // 10d8 MR2 cap
    expect(applyBondFieldDelta(damageMax, 'damagePurchases', 1, rich)).toBeNull();

    const hpMax = emptyBondSpend(1);
    hpMax.bodies[0].hpPurchases = 4; // 90 HP MR2 cap
    expect(applyBodyFieldDelta(hpMax, 0, 'hpPurchases', 1, rich)).toBeNull();
  });

  it('locks Armor / Evade [+] when Shared Defense would exceed the MR-band cap', () => {
    const rich = ctx({ boundStoneCount: 20, ownerMasteryRank: 2 });
    const spend = emptyBondSpend(1);
    spend.bodies[0].armorPurchases = 2; // Armor 8 → SD 8 at Evade 4
    expect(applyBodyFieldDelta(spend, 0, 'armorPurchases', 1, rich)).toBeNull();
    expect(applyBodyFieldDelta(spend, 0, 'evadePurchases', 1, rich)).toBeNull();

    const mr4 = ctx({ boundStoneCount: 20, ownerMasteryRank: 4 });
    expect(applyBodyFieldDelta(spend, 0, 'armorPurchases', 1, mr4)?.bodies[0].armorPurchases).toBe(3);
  });

  it('inspectBondSpend flags Shared Defense over the MR-band cap', () => {
    const spend = emptyBondSpend(1);
    spend.bodies[0].armorPurchases = 1; // Armor 4
    spend.bodies[0].evadePurchases = 2; // Evade 12 → SD 12 > 8 at MR2
    const report = inspectBondSpend(spend, ctx({ boundStoneCount: 10, ownerMasteryRank: 2 }));
    expect(report.illegal).toBe(true);
    expect(report.reasons.some((r) => /Shared Defense/.test(r))).toBe(true);
  });

  it('disables plus when remaining tokens are insufficient', () => {
    const spend = emptyBondSpend(1);
    spend.attackPurchases = 4; // 8 tokens
    expect(applyBondFieldDelta(spend, 'damagePurchases', 1, ctx())).toBeNull();
    expect(applyBodyFieldDelta(spend, 0, 'hpPurchases', 1, ctx())).toBeNull();
    expect(applyBodyFieldDelta(spend, 0, 'armorPurchases', 1, ctx())).toBeNull();
    expect(applyBodyFieldDelta(spend, 0, 'evadePurchases', 1, ctx())).toBeNull();
  });

  it('caps every Movement Mode at 4 purchases (base 8 m → 16 m)', () => {
    expect(maxMovementPurchases('walking')).toBe(4);
    expect(maxMovementPurchases('flying')).toBe(4);
    // Legacy modes normalize to walking and still use the same purchase cap.
    expect(maxMovementPurchases('swimming')).toBe(4);
    expect(maxMovementPurchases('climbing')).toBe(4);

    const walk = emptyBondSpend(1);
    walk.movementPurchases = 4;
    expect(applyBondFieldDelta(walk, 'movementPurchases', 1, ctx({ boundStoneCount: 4 }))).toBeNull();

    const fly = emptyBondSpend(1);
    fly.movementPurchases = 4;
    expect(applyBondFieldDelta(fly, 'movementPurchases', 1, ctx({ boundStoneCount: 4, movementMode: 'flying' }))).toBeNull();
    const fly3 = emptyBondSpend(1);
    fly3.movementPurchases = 3;
    expect(applyBondFieldDelta(fly3, 'movementPurchases', 1, ctx({ boundStoneCount: 4, movementMode: 'flying' }))?.movementPurchases).toBe(4);
  });

  it('caps Extra Attack at 2 purchases (3 total Bond Attacks)', () => {
    const spend = emptyBondSpend(1);
    const one = applyBondFieldDelta(spend, 'extraAttackPurchases', 1, ctx({ boundStoneCount: 3 }));
    expect(one?.extraAttackPurchases).toBe(1);
    const two = applyBondFieldDelta(one!, 'extraAttackPurchases', 1, ctx({ boundStoneCount: 3 }));
    expect(two?.extraAttackPurchases).toBe(2);
    expect(applyBondFieldDelta(two!, 'extraAttackPurchases', 1, ctx({ boundStoneCount: 3 }))).toBeNull();
  });

  it('never lets remaining tokens go negative through a legal step', () => {
    let spend = emptyBondSpend(1);
    const fields = ['attackPurchases', 'damagePurchases', 'movementPurchases', 'skillDicePurchases', 'additionalBodies'] as const;
    for (const field of fields) {
      for (let i = 0; i < 20; i++) {
        const next = applyBondFieldDelta(spend, field, 1, ctx({ boundStoneCount: 1 }));
        if (!next) break;
        spend = next;
        const rem = computeSummonBond({
          boundStoneCount: 1,
          movementMode: 'walking',
          spend,
        }).tokensRemaining;
        expect(rem).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('refuses new Skill Dice purchases (retired)', () => {
    const spend = emptyBondSpend(1);
    const limited = ctx({
      boundStoneCount: 2,
      selectedSkills: ['perception'],
    });
    expect(applyBondFieldDelta(spend, 'skillDicePurchases', 1, limited)).toBeNull();
  });

  it('shrinks additional bodies without inventing spend rows', () => {
    const spend = emptyBondSpend(3);
    spend.bodies[2].hpPurchases = 2;
    const down = applyBondFieldDelta(spend, 'additionalBodies', -1, ctx({ boundStoneCount: 4 }));
    expect(down?.additionalBodies).toBe(1);
    expect(down?.bodies).toHaveLength(2);
    expect(down?.bodies[0]).toEqual(spend.bodies[0]);
  });
});

describe('legacy illegal purchases', () => {
  it('detects absurd values and does not preview million-dice attacks', () => {
    const spend = emptyBondSpend(1);
    spend.attackPurchases = 534345;
    spend.damagePurchases = 345345345;
    const report = inspectBondSpend(spend, ctx());
    expect(report.illegal).toBe(true);
    expect(report.absurd).toBe(true);
    expect(isAbsurdPurchaseRaw(534345)).toBe(true);

    const preview = computeSummonBond({
      boundStoneCount: 1,
      movementMode: 'walking',
      spend,
    });
    expect(preview.attackDice).toBeLessThan(30);
    expect(preview.damageDice).toBeLessThan(20);
    expect(preview.errors.length).toBeGreaterThan(0);
  });

  it('reset illegal purchases zeros purchase counts', () => {
    const spend = emptyBondSpend(2);
    spend.attackPurchases = 534345;
    spend.bodies[0].hpPurchases = 999;
    const reset = resetIllegalPurchases(spend);
    expect(reset.attackPurchases).toBe(0);
    expect(reset.additionalBodies).toBe(0);
    expect(reset.bodies).toHaveLength(1);
    expect(reset.bodies[0].hpPurchases).toBe(0);
  });

  it('keeps Apply disabled for over-budget imported data', () => {
    const bond = createEmptyBond({
      name: 'Legacy',
      ownerActorId: 'Actor.1',
      movementMode: 'walking',
      stoneAttributes: ['might'],
    });
    bond.spend.attackPurchases = 40;
    const v = validateBondRitual(bond);
    expect(v.ok).toBe(false);
    expect(v.overBudget || v.errors.length > 0).toBe(true);
  });

  it('clears legacy Artifact bonus Tokens with a warning instead of failing ritual', () => {
    const bond = createEmptyBond({
      name: 'Owl',
      ownerActorId: 'Actor.1',
      movementMode: 'walking',
      stoneAttributes: ['wits'],
    });
    bond.bonusTokens = 7;
    const v = validateBondRitual(bond, 2);
    expect(v.ok).toBe(true);
    expect(bond.bonusTokens).toBe(0);
    expect(v.warnings.some((w) => /Legacy Artifact bonus/i.test(w))).toBe(true);
  });
});

describe('Summon Skills are retired (PH: no selectable Summon Skills)', () => {
  it('cannot buy Skill Dice even with an eligible selected skill (retired)', () => {
    const spend = emptyBondSpend(1);
    expect(applyBondFieldDelta(spend, 'skillDicePurchases', 1, ctx({ boundStoneCount: 2 }))).toBeNull();
    expect(
      applyBondFieldDelta(
        spend,
        'skillDicePurchases',
        1,
        ctx({
          boundStoneCount: 2,
          selectedSkills: ['perception'],
          ownerMasteryRank: 2,
        }),
      ),
    ).toBeNull();
  });

  it('blocks Apply while a Bond still carries retired selected Skills', () => {
    const bond = createEmptyBond({
      name: 'Owl',
      ownerActorId: 'A',
      movementMode: 'flying',
      stoneAttributes: ['wits'],
    });
    bond.selectedSkills = ['perception'];
    const v = validateBondRitual(bond, 3);
    expect(v.ok).toBe(false);
    expect(v.errors.some((e) => /Summon Skills and Skill Dice are retired/.test(e))).toBe(true);
    bond.selectedSkills = [];
    expect(validateBondRitual(bond, 3).ok).toBe(true);
  });
});

describe('computeSummonBond preview clamp', () => {
  it('never renders absurd Attack/Damage dice from huge purchases', () => {
    const spend = emptyBondSpend(1);
    spend.attackPurchases = 1068692;
    spend.damagePurchases = 345345346;
    // Plenty of Tokens; default MR band (≤3) still soft-clamps preview to 10d8.
    const c = computeSummonBond({ boundStoneCount: 20, movementMode: 'walking', spend });
    expect(c.attackDice).toBe(10);
    expect(c.damageDice).toBe(10);
  });
});
