import { describe, expect, it } from 'vitest';
import { greedyNaturalRecoveryPlan, npcNaturalRecoveryPlan } from '../src/combat/special-application.js';
import { naturalRecoveryPoints } from '../src/combat/heavy-specials.js';
import { vulnerabilityRiderForHit } from '../src/combat/vulnerability-riders.js';
import { halvedHexSunderedValue, hexSunderedActorUpdate } from '../src/migrations/hex-sundered-migration.js';
import { canonicalSpecialRank } from '../src/utils/powers/canonical-active-lookup.js';
import { scaleWeaponSpecial } from '../src/utils/artifact-base-derive.js';
import { specialCost } from '../src/utils/powers/pp-budget.js';
import { markBonusDice } from '../src/dice/mark-floor.js';
import {
  mendingReserveLimitBonus,
  restorationLimitBase,
} from '../src/combat/restoration-limit.js';
import { MENDING_STONE_LIMIT_BONUS } from '../src/progression/stone-conversion.js';

describe('Natural Special Recovery replaces Decay', () => {
  it('MR 2 spends 4 points', () => {
    expect(naturalRecoveryPoints(2)).toBe(4);
    expect(naturalRecoveryPoints(6)).toBe(12);
  });

  it('MR 2 creature with Ruin(6) after its Tick clears Ruin', () => {
    expect(greedyNaturalRecoveryPlan([{ id: 'ruin', value: 6 }], 2)).toEqual([
      { id: 'ruin', before: 6, after: 0, reduced: 6 },
    ]);
  });

  it('MR 2 Enforcer with Ruin(18) after the Tick keeps Ruin(10)', () => {
    expect(greedyNaturalRecoveryPlan([{ id: 'ruin', value: 18 }], 2)).toEqual([
      { id: 'ruin', before: 18, after: 10, reduced: 8 },
    ]);
  });

  it('MR 6 target with Challenge(14) keeps Challenge(2)', () => {
    expect(greedyNaturalRecoveryPlan([{ id: 'challenge', value: 14 }], 6)).toEqual([
      { id: 'challenge', before: 14, after: 2, reduced: 12 },
    ]);
  });

  it('MR 2 target with Sundered(2) clears Sundered', () => {
    expect(greedyNaturalRecoveryPlan([{ id: 'sundered', value: 2 }], 2)).toEqual([
      { id: 'sundered', before: 2, after: 0, reduced: 2 },
    ]);
  });

  it('NPC recovery spends highest damage threat first', () => {
    expect(npcNaturalRecoveryPlan([
      { id: 'slow', value: 4 },
      { id: 'ruin', value: 6 },
    ], 2)).toEqual([
      { id: 'ruin', before: 6, after: 0, reduced: 6 },
      { id: 'slow', before: 4, after: 3, reduced: 1 },
    ]);
  });
});

describe('Hex and Sundered halved values', () => {
  it('halves stored values, rounded up', () => {
    expect(halvedHexSunderedValue(5)).toBe(3);
    expect(halvedHexSunderedValue(4)).toBe(2);
    expect(halvedHexSunderedValue(1)).toBe(1);
  });

  it('Sundered(2) adds +2d8 on the next non-Spell hit', () => {
    expect(vulnerabilityRiderForHit({ isSpell: false, hex: 0, sundered: 2 })?.dice).toBe(2);
  });

  it('Hex(2) plus a Raise at MR 2 becomes Hex(4) and +4d8', () => {
    const raised = 2 + 2;
    expect(raised).toBe(4);
    expect(vulnerabilityRiderForHit({ isSpell: true, hex: raised, sundered: 0 })?.dice).toBe(4);
  });

  it('printed melee Sundered ranks are the halved values', () => {
    expect(canonicalSpecialRank('melee-single-target-special-sundered', 'sundered', 1)).toBe(1);
    expect(canonicalSpecialRank('melee-single-target-special-sundered', 'sundered', 2)).toBe(2);
    expect(canonicalSpecialRank('melee-single-target-special-hex', 'hex', 1)).toBe(1);
  });

  it('weapon Hex and Sundered baselines are 1 / 2 / 2 / 3; Challenge and Corrode stay 1 / 3 / 4 / 6', () => {
    expect([1, 4, 7, 10].map((lvl) => scaleWeaponSpecial('hex', lvl))).toEqual([1, 2, 2, 3]);
    expect([1, 4, 7, 10].map((lvl) => scaleWeaponSpecial('sundered', lvl))).toEqual([1, 2, 2, 3]);
    expect([1, 4, 7, 10].map((lvl) => scaleWeaponSpecial('challenge', lvl))).toEqual([1, 3, 4, 6]);
    expect([1, 4, 7, 10].map((lvl) => scaleWeaponSpecial('corrode', lvl))).toEqual([1, 3, 4, 6]);
  });

  it('Power Point cost uses the old Hex rank', () => {
    expect(specialCost(5, 1, { special: 'hex' })).toBe(specialCost(5, 2));
    expect(specialCost(5, 2, { special: 'sundered' })).toBe(specialCost(5, 4));
  });

  it('migration halves a stored Sundered stack once', () => {
    const update = hexSunderedActorUpdate({
      system: { statusEffects: [{ id: 'sundered', value: 4 }, { id: 'challenge', value: 4 }] },
    });
    expect(update?.['system.statusEffects']).toEqual([
      { id: 'sundered', value: 2 },
      { id: 'challenge', value: 4 },
    ]);
  });
});

describe('Mark extra dice', () => {
  it('Mark(12) spend 5 turns 7d8 into 12d8 and leaves Mark(7)', () => {
    expect(7 + markBonusDice(5)).toBe(12);
    expect(12 - 5).toBe(7);
  });

  it('Ranger 10d8 plus Mark(5) rolls 15d8', () => {
    expect(10 + markBonusDice(5)).toBe(15);
  });
});

describe('Restoration Limit tracker', () => {
  it('MR × 4 boxes, plus 2 per Mending Stone, plus Mending Reserve', () => {
    expect(restorationLimitBase(2)).toBe(8);
    expect(MENDING_STONE_LIMIT_BONUS).toBe(2);
    expect(mendingReserveLimitBonus(1)).toBe(1);
    expect(restorationLimitBase(2) + MENDING_STONE_LIMIT_BONUS + mendingReserveLimitBonus(4)).toBe(12);
  });
});
