import { describe, expect, it } from 'vitest';
import { finalizeRolledPool, rollPoolFloor } from '../src/dice/pool-finalize';

/**
 * Rule 2026-12-21: no Attack / Skill / Attribute roll goes below
 * min(max(Mastery Rank, 2), unmodified Attribute) dice. Damage has no floor;
 * dice removed by Parry stay removed.
 */
function pc(mr: number, attrs: Record<string, number>, extra: Record<string, any> = {}) {
  const attributes: Record<string, any> = {};
  for (const [k, v] of Object.entries(attrs)) attributes[k] = { value: v };
  return {
    type: 'character',
    system: { mastery: { rank: mr }, attributes, health: { bars: [] }, ...extra },
    flags: {},
    getFlag: () => undefined,
    effects: [],
    items: [],
  };
}

describe('Mastery Rank pool floor', () => {
  it('Might 8, MR 3, reduced to 1 die still rolls 3 dice', () => {
    const actor = pc(3, { might: 8 });
    const out = finalizeRolledPool(actor, 1, 3, { rollKind: 'attack', poolAttribute: 'might' });
    expect(out.numDice).toBe(3);
    expect(out.notes.join(' ')).toMatch(/Pool floor: 3d8/);
  });

  it('an unraised Attribute 2 at MR 3 stays at 2 dice (2k2 minimum)', () => {
    const actor = pc(3, { agility: 2 });
    expect(rollPoolFloor(actor, 2, { rollKind: 'skill', poolAttribute: 'agility' })).toBe(2);
    expect(finalizeRolledPool(actor, 0, 3, { rollKind: 'skill', poolAttribute: 'agility' }).numDice).toBe(2);
  });

  it('MR 2 floor is 2k2; MR 1 NPCs still get the 2-die minimum', () => {
    expect(rollPoolFloor(pc(2, { wits: 6 }), 6, { rollKind: 'skill', poolAttribute: 'wits' })).toBe(2);
    const npc = { ...pc(1, { might: 5 }), type: 'npc' };
    expect(rollPoolFloor(npc, 5, { rollKind: 'attack', poolAttribute: 'might' })).toBe(2);
  });

  it('pools above the floor are untouched', () => {
    const actor = pc(3, { might: 8 });
    expect(finalizeRolledPool(actor, 6, 3, { rollKind: 'attack', poolAttribute: 'might' }).numDice).toBe(6);
  });

  it('damage pools have no floor', () => {
    expect(rollPoolFloor(pc(4, { might: 8 }), 1, { rollKind: 'damage', poolAttribute: 'might' })).toBe(0);
  });

  it('dice stripped by Parry are not refunded', () => {
    const actor = pc(3, { might: 8 });
    // Parry stripped 7 of 8 dice: floor cap = 8 − 7 = 1.
    const out = finalizeRolledPool(actor, 1, 3, { rollKind: 'attack', poolAttribute: 'might', floorExemptDice: 7 });
    expect(out.numDice).toBe(1);
    // Parry stripped 3, other penalties took the rest: floor still 3.
    const out2 = finalizeRolledPool(actor, 1, 3, { rollKind: 'attack', poolAttribute: 'might', floorExemptDice: 3 });
    expect(out2.numDice).toBe(3);
  });

  it('without a pool Attribute the constructed pool is the cap', () => {
    const actor = pc(4, {});
    expect(rollPoolFloor(actor, 3, { rollKind: 'generic' })).toBe(3);
  });
});

describe('Skill roll preview shows what is actually rolled', () => {
  it('Might 8, MR 3, −7 armor penalty previews 3k3 with the reason', async () => {
    const { attributePoolPreview } = await import('../src/epic-roll/rolls-skill-panel');
    const actor = pc(3, { might: 8 });
    const pv = attributePoolPreview(actor, 'might', { physicalPenaltyDice: 7 });
    expect(pv.poolLabel).toBe('3k3');
    expect(pv.poolDetail).toMatch(/Armor\/shield −7/);
    expect(pv.poolDetail).toMatch(/Pool floor: 3d8/);
  });

  it('an unreduced pool previews the Attribute k MR with no detail line', async () => {
    const { attributePoolPreview } = await import('../src/epic-roll/rolls-skill-panel');
    const pv = attributePoolPreview(pc(3, { wits: 6 }), 'wits');
    expect(pv.poolLabel).toBe('6k3');
    expect(pv.poolDetail).toBe('');
  });
});
