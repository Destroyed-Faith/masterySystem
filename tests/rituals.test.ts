import { describe, expect, it } from 'vitest';
import {
  calculateRitualRaiseTN,
  calculateRitualTN,
  resolveRitualDeclaredOutcome,
  listUniversalCoreRituals,
} from '../src/utils/rituals';
import { getCoreRitualById, ritualTableMax } from '../src/rules/core-rituals';
import { planRitualRaises } from '../src/rules/ritual-tn';
import { STONE_RITUALS_CATALOG } from '../src/stones/rituals-catalog';

describe('Ritual TN', () => {
  it('Base Ritual TN = 4 × max(3, Task Level)', () => {
    expect(calculateRitualTN(1)).toBe(12);
    expect(calculateRitualTN(2)).toBe(12);
    expect(calculateRitualTN(3)).toBe(12);
    expect(calculateRitualTN(4)).toBe(16);
    expect(calculateRitualTN(6)).toBe(24);
  });

  it('situational modifier shifts Base TN', () => {
    expect(calculateRitualTN(3, 4)).toBe(16);
    expect(calculateRitualTN(3, -4)).toBe(8);
  });

  it('Raise TN = Base + declared Raises × 4', () => {
    expect(calculateRitualRaiseTN(16, 0)).toBe(16);
    expect(calculateRitualRaiseTN(16, 2)).toBe(24);
    expect(calculateRitualRaiseTN(16, 4)).toBe(32);
  });
});

describe('resolveRitualDeclaredOutcome', () => {
  it('fails the entire attempt below Final Ritual TN', () => {
    expect(resolveRitualDeclaredOutcome({ rollTotal: 15, baseTn: 16, declaredRaises: 2 })).toEqual({
      success: false,
      appliedRaise: 0,
      kind: 'fail',
    });
    // Meeting Base but missing Final TN also fails (no partial Raise 0).
    expect(resolveRitualDeclaredOutcome({ rollTotal: 20, baseTn: 16, declaredRaises: 2 })).toEqual({
      success: false,
      appliedRaise: 0,
      kind: 'fail',
    });
  });

  it('applies the declared level when Final TN is met', () => {
    expect(resolveRitualDeclaredOutcome({ rollTotal: 24, baseTn: 16, declaredRaises: 2 })).toEqual({
      success: true,
      appliedRaise: 2,
      kind: 'full',
    });
  });

  it('does not unlock undeclared higher Raises', () => {
    expect(resolveRitualDeclaredOutcome({ rollTotal: 40, baseTn: 16, declaredRaises: 1 })).toEqual({
      success: true,
      appliedRaise: 1,
      kind: 'full',
    });
  });

});

describe('Ritual catalog', () => {
  it('Stone Powers catalog mirrors the 16 Core Rituals with Raise 0-4 tables', () => {
    expect(STONE_RITUALS_CATALOG.map((r) => r.id)).toEqual(listUniversalCoreRituals().map((r) => r.id));
    expect(STONE_RITUALS_CATALOG).toHaveLength(16);
    for (const entry of STONE_RITUALS_CATALOG) {
      expect(entry.raises.map((r) => r.label)).toEqual(['Raise 0', 'Raise 1', 'Raise 2', 'Raise 3', 'Raise 4']);
      expect(entry.raises.every((r) => r.text.length > 0)).toBe(true);
      expect(entry.raises.some((r) => r.text.includes('**'))).toBe(false);
    }
  });

  it('Seal Passage Raise 4 is the alternate opening mode', () => {
    const entry = STONE_RITUALS_CATALOG.find((r) => r.id === 'seal-passage')!;
    expect(entry.raises[4].text).toMatch(/open an existing/i);
  });

  it('resolves legacy ritual-* ids to Core Rituals', () => {
    expect(getCoreRitualById('ritual-seal-passage')?.id).toBe('seal-passage');
    expect(getCoreRitualById('ritual-detect-magic')?.id).toBe('read-resonance');
  });
});

describe('Ritual Raises (declare a count, spend on success)', () => {
  it('spends one table step per Raise, the rest on normal Raise effects', () => {
    const plan = planRitualRaises({ taskLevel: 3, declaredRaises: 6 });
    expect(plan.ok).toBe(true);
    expect(plan.finalTn).toBe(12 + 6 * 4);
    expect(plan.sealedStones).toBe(3);
    expect(plan.tableStep).toBe(4);
    expect(plan.genericRaises).toBe(2);
  });

  it('Speed is reserved from the declared Raises before the table', () => {
    const plan = planRitualRaises({ taskLevel: 3, declaredRaises: 2, speed: true });
    expect(plan.ok).toBe(true);
    expect(plan.speedRaises).toBe(1);
    expect(plan.tableStep).toBe(1);
    expect(plan.finalTn).toBe(20);
    expect(planRitualRaises({ taskLevel: 3, declaredRaises: 0, speed: true }).ok).toBe(false);
  });

  it('rejects more than 8 declared Raises', () => {
    expect(planRitualRaises({ taskLevel: 3, declaredRaises: 9 }).ok).toBe(false);
  });

  it('Memory Free Raises add table steps without raising the TN', () => {
    const plan = planRitualRaises({ taskLevel: 3, declaredRaises: 1, memoryFreeRaises: 1 });
    expect(plan.finalTn).toBe(16);
    expect(plan.sealedStones).toBe(1);
    expect(plan.tableStep).toBe(2);
  });

  it('Seal Passage: sealing stops at Raise 3, opening needs the full Raise 4', () => {
    const seal = getCoreRitualById('seal-passage')!;
    const sealing = planRitualRaises({ taskLevel: 3, declaredRaises: 5, tableMax: ritualTableMax(seal, false) });
    expect(sealing.tableStep).toBe(3);
    expect(sealing.genericRaises).toBe(2);
    const opening = planRitualRaises({ taskLevel: 3, declaredRaises: 4, openMode: true, tableMax: ritualTableMax(seal, true) });
    expect(opening.ok).toBe(true);
    expect(opening.tableStep).toBe(4);
    expect(planRitualRaises({ taskLevel: 3, declaredRaises: 3, openMode: true }).ok).toBe(false);
  });
});
