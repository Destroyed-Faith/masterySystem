import { describe, expect, it } from 'vitest';
import { evaluateSparkFaces, isSparkSuccessFace } from '../src/dice/spark-roll.js';
import {
  holdIncapacitatedUntilDeathMove,
  isBrokenNewlyScarred,
  listLastFlarePowers,
  restoreScarredBarsFromBroken,
} from '../src/combat/death-moves.js';
import {
  countMissingMemories,
  flashbackBudget,
  getUnusedMemories,
  readMemories,
} from '../src/rules/memories.js';
import {
  doubleNumericSpecialsInLabel,
  applySpecialDeliveryBonuses,
} from '../src/combat/special-boost.js';
import { shouldSpendMaximizationAfterNegation } from '../src/combat/maximization-order.js';

describe('Spark Roll', () => {
  it('treats 4 and 8 as successes', () => {
    expect(isSparkSuccessFace(4)).toBe(true);
    expect(isSparkSuccessFace(8)).toBe(true);
    expect(isSparkSuccessFace(1)).toBe(false);
    const r = evaluateSparkFaces([4, 2, 8, 1]);
    expect(r.successes).toBe(2);
    expect(r.fails).toBe(2);
  });
});

describe('Death Moves helpers', () => {
  it('detects Broken newly scarred', () => {
    const before = [
      { name: 'Healthy', current: 0, max: 10 },
      { name: 'Broken', current: 8, max: 10 },
      { name: 'Incapacitated', current: 1, max: 1 },
    ];
    const after = [
      { name: 'Healthy', current: 0, max: 10 },
      { name: 'Broken', current: 0, max: 10 },
      { name: 'Incapacitated', current: 0, max: 1 },
    ];
    expect(isBrokenNewlyScarred(before, after)).toBe(true);
    holdIncapacitatedUntilDeathMove(after);
    // Five-bar track: legacy Incapacitated bar is stripped; Broken stays scarred.
    expect(after.some((b) => String(b.name) === 'Incapacitated')).toBe(false);
    expect(after.find((b) => b.name === 'Broken')!.current).toBe(0);
  });

  it('All In restores from Broken upward', () => {
    const bars = [
      { name: 'Healthy', current: 0, max: 10 },
      { name: 'Wounded', current: 0, max: 10 },
      { name: 'Broken', current: 0, max: 10 },
    ];
    const n = restoreScarredBarsFromBroken(bars, 2);
    expect(n).toBe(2);
    expect(bars[2]!.current).toBe(10); // Broken
    expect(bars[1]!.current).toBe(10); // Wounded
    expect(bars[0]!.current).toBe(0);
  });

  it('Last Flare lists combat Powers separately from support Powers', () => {
    const actor = {
      items: [
        {
          id: 'a1',
          type: 'power',
          name: 'Strike',
          system: { damageDice: 3, specials: ['Slow(2)'] },
        },
        {
          id: 'a2',
          type: 'power',
          name: 'Ward',
          system: { damageDice: 0, specials: [] },
        },
        { id: 'gear', type: 'equipment', name: 'Sword', system: {} },
      ],
    };
    const combat = listLastFlarePowers(actor, { combatCapableOnly: true });
    const all = listLastFlarePowers(actor);
    expect(combat).toHaveLength(1);
    expect(combat[0]!.name).toBe('Strike');
    expect(combat[0]!.combatCapable).toBe(true);
    expect(all).toHaveLength(2);
    expect(all.map((p) => p.name).sort()).toEqual(['Strike', 'Ward']);
  });
});

describe('Memory state + Fractured Self budget', () => {
  it('unused Free Raise memories require active state', () => {
    const memories = readMemories({
      memories: [
        { id: '1', kind: 'background', title: 'Background Story', text: '', used: false, state: 'active' },
        { id: '2', kind: 'adventure', title: 'A', text: '', used: false, state: 'faded' },
        { id: '3', kind: 'adventure', title: 'B', text: '', used: true, state: 'active' },
      ],
    });
    expect(getUnusedMemories(memories)).toHaveLength(1);
    expect(countMissingMemories(memories)).toBe(1);
  });

  it('flashback budget is min(missing, MR)', () => {
    expect(flashbackBudget(5, 3)).toBe(3);
    expect(flashbackBudget(2, 5)).toBe(2);
  });
});

describe('Maximization doubles Specials', () => {
  it('doubles numeric specials in labels', () => {
    expect(doubleNumericSpecialsInLabel('Slow(4)')).toBe('Slow(8)');
    expect(doubleNumericSpecialsInLabel('Slow(3)')).toBe('Slow(6)');
  });

  it('delivery bonuses then maximize: Slow(3)+boost2 → Slow(10) when maximized', () => {
    const actor = {
      getFlag: () => ({ stoneBonuses: { specialBoost: 2 } }),
      system: { derived: { mechanicsBreakdown: { totals: { specialAmplification: 0 } } } },
    };
    // printed Slow(3) + Raise already in label; +2 boost → Slow(5); ×2 → Slow(10)
    // Wait: Slow(3) + MR2 raise = Slow(5) in printed; +boost 0 → max → Slow(10) for Slow(5)*2
    // Prompt: Slow(3) with Special Raise (+MR 2) → Slow(10) before Vulnerability
    // So label arrives as Slow(5) after raise, then max → Slow(10). Here we simulate boost+2 on Slow(3):
    expect(applySpecialDeliveryBonuses('Slow(3)', actor, { maximize: true })).toBe('Slow(10)');
  });

  it('allows special-only Maximization spend with 0 remaining dice', () => {
    expect(
      shouldSpendMaximizationAfterNegation({
        wantMaximization: true,
        remainingDice: 0,
        allowSpecialOnlySpend: true,
      }),
    ).toBe(true);
    expect(
      shouldSpendMaximizationAfterNegation({
        wantMaximization: true,
        remainingDice: 0,
        allowSpecialOnlySpend: false,
      }),
    ).toBe(false);
  });
});
