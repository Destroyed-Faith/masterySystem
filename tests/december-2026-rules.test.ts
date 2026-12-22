import { describe, expect, it } from 'vitest';
import { finalizeRolledPool, rollPoolFloor } from '../src/dice/pool-finalize';
import {
  healingRankProfile,
  cleanseRankProfile,
  cleanseValueForTargetCount,
} from '../src/stones/stone-resolution';
import {
  applyStoneConversion,
  canConvertStones,
  emptyStoneConversion,
  migratePermanentColorless,
  recoveryPointsPerRound,
  recoveryStoneCap,
  convertedStonePoolMax,
} from '../src/progression/stone-conversion';
import {
  mendingReserveCleanseBonus,
  mendingReserveLimitBonus,
  mendingSurgeBarBonus,
  mendingSurgeCleanseBonus,
  restorationLimitBase,
  restorationUseCap,
  specialAmplificationBuffBonus,
} from '../src/combat/restoration-limit';
import {
  applyBossNegationToValue,
  bossDefaultNegation,
  bossNegationPoolMax,
  readBossNegationMode,
} from '../src/combat/boss-special-negation';
import { WEAPONS } from '../src/utils/weapons';
import { crossbowItemUpdate, isLegacyCrossbowName } from '../src/migrations/december-2026-rules-migration';
import { getTemplate } from '../src/utils/powers/templates/index';
import { HL_HEAL_MELEE_POOL, HL_HEAL_RANGED_POOL } from '../src/utils/powers/templates/actives';
import { controlledInitiativeAvailable } from '../src/combat/initiative-roll';
import { penetrationArmorIgnored } from '../src/utils/weapon-specials';

function pc(mr: number, attrs: Record<string, number>) {
  const attributes: Record<string, { value: number }> = {};
  for (const [k, v] of Object.entries(attrs)) attributes[k] = { value: v };
  return {
    type: 'character',
    system: { mastery: { rank: mr }, attributes, health: { bars: [] } },
    flags: {},
    getFlag: () => undefined,
    effects: [],
    items: [],
  };
}

describe('December 2026 — Mastery floor', () => {
  it('raises both dice and keep: MR 3, Agility 8 reduced to 1 die stays 3k3', () => {
    const out = finalizeRolledPool(pc(3, { agility: 8 }), 1, 3, {
      rollKind: 'skill',
      poolAttribute: 'agility',
    });
    expect(out.numDice).toBe(3);
    expect(out.keepDice).toBe(3);
  });

  it('MR 3 with Resolve 2 floors at 2k2', () => {
    expect(rollPoolFloor(pc(3, { resolve: 2 }), 2, { rollKind: 'attack', poolAttribute: 'resolve' })).toBe(2);
    const out = finalizeRolledPool(pc(3, { resolve: 2 }), 1, 3, {
      rollKind: 'attack',
      poolAttribute: 'resolve',
    });
    expect(out.numDice).toBe(2);
    expect(out.keepDice).toBe(2);
  });

  it('permanent Might 2 at MR 8 floors at 2k2', () => {
    const out = finalizeRolledPool(pc(8, { might: 2 }), 1, 8, {
      rollKind: 'attack',
      poolAttribute: 'might',
    });
    expect(out.numDice).toBe(2);
    expect(out.keepDice).toBe(2);
  });

  it('Fear Checks keep Resolve k1 and still receive the dice floor', () => {
    const out = finalizeRolledPool(pc(3, { resolve: 8 }), 1, 1, {
      rollKind: 'generic',
      poolAttribute: 'resolve',
      specialKeepOne: true,
    });
    expect(out.numDice).toBe(3);
    expect(out.keepDice).toBe(1);
    expect(rollPoolFloor(pc(3, { resolve: 2 }), 2, { specialKeepOne: true, poolAttribute: 'resolve' })).toBe(2);
  });
});

describe('December 2026 — Initiative, Stones, Restoration, Powers', () => {
  it('Controlled Initiative starts at MR 3', () => {
    expect(controlledInitiativeAvailable(2)).toBe(false);
    expect(controlledInitiativeAvailable(3)).toBe(true);
  });

  it('Penetration ignores 3 Armor per point', () => {
    expect(penetrationArmorIgnored(4)).toBe(12);
    expect(penetrationArmorIgnored(6)).toBe(18);
  });

  it('Healing is 2 × MR d8 and Cleanse doubles on one creature', () => {
    expect(healingRankProfile(2, 2)).toEqual({ dice: 4, rangeM: 4, maxTargets: 2 });
    expect(healingRankProfile(4, 3)).toEqual({ dice: 6, rangeM: 16, maxTargets: 8 });
    expect(cleanseRankProfile(1, 2)).toEqual({ value: 4, rangeM: 20, maxTargets: 1 });
    expect(cleanseValueForTargetCount(4, 1)).toBe(8);
    expect(cleanseValueForTargetCount(4, 2)).toBe(4);
  });

  it('converts Attribute Stones from MR 3 and caps Recovery Stones at MR', () => {
    const assignments = { might: 4, agility: 0, vitality: 0, intellect: 0, resolve: 0, influence: 0, wits: 0 };
    expect(
      canConvertStones({
        masteryRank: 2,
        assignments,
        conversion: emptyStoneConversion(),
        request: { kind: 'colorless', count: 1, from: { might: 2 } },
      }).ok,
    ).toBe(false);
    expect(
      canConvertStones({
        masteryRank: 3,
        assignments,
        conversion: emptyStoneConversion(),
        request: { kind: 'colorless', count: 1, from: { might: 2 } },
        inCombat: true,
      }).ok,
    ).toBe(false);
    const emptied = canConvertStones({
      masteryRank: 3,
      assignments: { ...assignments, might: 2 },
      conversion: emptyStoneConversion(),
      request: { kind: 'mending', count: 1, from: { might: 2 } },
    });
    expect(emptied.ok).toBe(true);
    expect(emptied.emptiedAttributes).toEqual(['might']);
    expect(recoveryStoneCap(3)).toBe(3);
    expect(
      canConvertStones({
        masteryRank: 3,
        assignments,
        conversion: { ...emptyStoneConversion(), recovery: 3 },
        request: { kind: 'recovery', count: 1, from: { might: 2 } },
      }).ok,
    ).toBe(false);
    const next = applyStoneConversion(emptyStoneConversion(), {
      kind: 'recovery',
      count: 1,
      from: { might: 2 },
    });
    expect(recoveryPointsPerRound(3, next)).toBe(4);
    expect(migratePermanentColorless({ progression: { permanentColorless: 2 } })).toEqual({
      changed: true,
      refundedStones: 4,
    });
    const converted = {
      progression: {
        stoneConversion: {
          colorless: 1,
          recovery: 0,
          mending: 0,
          takenFrom: { might: 2, agility: 0, vitality: 0, intellect: 0, resolve: 0, influence: 0, wits: 0 },
        },
      },
    };
    expect(convertedStonePoolMax(converted, 'might', 4)).toBe(2);
    expect(convertedStonePoolMax(converted, 'colorless', 0)).toBe(1);
  });

  it('Restoration Limit is MR × 4 and per-use bars match the Ranged table', () => {
    expect(restorationLimitBase(2)).toBe(8);
    expect(HL_HEAL_RANGED_POOL[1]).toBe(1);
    expect(HL_HEAL_RANGED_POOL[3]).toBe(2);
    expect(HL_HEAL_RANGED_POOL[9]).toBe(6);
    expect(HL_HEAL_RANGED_POOL[15]).toBe(10);
    expect(HL_HEAL_MELEE_POOL[9]).toBe(7);
    expect(restorationUseCap({ barsPerUse: 2, surgeLevel: 4, limitRemaining: 8 })).toBe(3);
    expect(restorationUseCap({ barsPerUse: 6, limitRemaining: 2 })).toBe(2);
  });

  it('Mending powers and Special Amplification follow the printed steps', () => {
    expect(mendingReserveLimitBonus(1)).toBe(1);
    expect(mendingReserveLimitBonus(16)).toBe(8);
    expect(mendingReserveCleanseBonus(4)).toBe(1);
    expect(mendingReserveCleanseBonus(16)).toBe(4);
    expect(mendingSurgeBarBonus(4)).toBe(1);
    expect(mendingSurgeBarBonus(16)).toBe(4);
    expect(mendingSurgeCleanseBonus(1)).toBe(1);
    expect(mendingSurgeCleanseBonus(16)).toBe(8);
    expect(specialAmplificationBuffBonus(1)).toBe(1);
    expect(specialAmplificationBuffBonus(16)).toBe(8);
    expect(getTemplate('ab-special-amplification')?.levels?.['16']?.mechanics?.specialAmplificationBuff).toBe(8);
    expect(getTemplate('ab-mending-surge')?.levels?.['13']?.mechanics?.mendingSurgeBars).toBe(4);
    expect(getTemplate('passive-mending-reserve')?.levels?.['15']?.mechanics?.mendingReserveLimit).toBe(8);
  });

  it('merges Light and Heavy Crossbow into one Crossbow profile', () => {
    expect(WEAPONS.some((w) => w.name === 'Light Crossbow' || w.name === 'Heavy Crossbow')).toBe(false);
    const bow = WEAPONS.find((w) => w.name === 'Crossbow');
    expect(bow?.weaponDamage).toBe('4d8');
    expect(bow?.hands).toBe(2);
    expect(bow?.innateAbilities).toEqual(['Ranged (32 m)', 'Load']);
    expect(bow?.special).toBe('Penetration(4), Precision(4)');
    expect(isLegacyCrossbowName('Heavy Crossbow')).toBe(true);
    expect(crossbowItemUpdate({ type: 'weapon', name: 'Light Crossbow' })?.name).toBe('Crossbow');
  });

  it('Boss negation is 2 × MR, or an 8 × MR pool the GM spends', () => {
    expect(bossDefaultNegation(2)).toBe(4);
    expect(bossNegationPoolMax(2)).toBe(16);
    const boss = {
      type: 'npc',
      system: { isBoss: true, bossNegationMode: 'off', mastery: { rank: 2 } },
      getFlag: () => 0,
    };
    expect(readBossNegationMode(boss)).toBe('default');
    expect(applyBossNegationToValue(boss, 13)).toEqual({
      value: 9,
      negated: 4,
      fullyNegated: false,
      mode: 'default',
    });
    const poolBoss = { ...boss, system: { ...boss.system, bossNegationMode: 'pool' } };
    expect(applyBossNegationToValue(poolBoss, 13, 0).value).toBe(13);
    expect(applyBossNegationToValue(poolBoss, 5, 5)).toEqual({
      value: null,
      negated: 5,
      fullyNegated: true,
      mode: 'pool',
    });
  });
});
