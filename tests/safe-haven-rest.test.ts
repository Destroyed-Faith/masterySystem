import { describe, expect, it } from 'vitest';

import {
  buildSafeHavenRestUpdates,
  buildRestHealthBarUpdates,
  safeHavenPoolMax,
} from '../src/utils/safe-haven-rest.js';

describe('buildSafeHavenRestUpdates', () => {
  it('clears Memory USED flags', () => {
    const updates = buildSafeHavenRestUpdates({
      mastery: { rank: 2 },
      memories: [
        { id: 'bg', kind: 'background', title: 'Background Story', text: 'x', used: true },
        { id: 'a1', kind: 'adventure', title: 'Raid', text: 'y', used: true },
      ],
    });
    const memories = updates['system.memories'] as Array<{ used: boolean }>;
    expect(Array.isArray(memories)).toBe(true);
    expect(memories.every((m) => m.used === false)).toBe(true);
  });

  it('restores active bar + 1 scarred bar, refreshes daily resources, leaves stress and bound stones alone', () => {
    const updates = buildSafeHavenRestUpdates({
      skills: { athletics: 3 },
      skillsSpent: { athletics: 2 },
      faithFractures: { current: 0, maximum: 3 },
      mastery: { rank: 4, charges: 0 },
      health: {
        bars: [
          { name: 'Healthy', max: 20, current: 0 },
          { name: 'Wounded', max: 20, current: 0 },
          { name: 'Critical', max: 20, current: 5 },
        ],
        currentBar: 2,
        tempHP: 6,
        scarred: 2,
      },
      stress: {
        bars: [{ name: 'Calm', max: 10, current: 2 }],
        currentBar: 0,
        scarred: 2,
      },
      stones: { sealed: 2, lost: 1, bound: 1, bondedFormActive: true },
      statusEffects: [{ id: 'bleed' }],
    });

    expect(updates['system.fear']).toBe(0);
    expect(Object.keys(updates).some((k) => k.startsWith('system.skills'))).toBe(false);
    expect(updates['system.faithFractures.current']).toBe(3);
    expect(updates['system.faithFractures.maximum']).toBe(3);
    expect(updates['system.mastery.charges']).toBe(4);
    expect(updates['system.health.tempHP']).toBe(0);
    // Active bar (Critical) refilled + the most recent Scarred bar (Wounded)
    // reopened; the older scar (Healthy) stays.
    expect(updates['system.health.bars']).toEqual([
      { name: 'Healthy', max: 20, current: 0 },
      { name: 'Wounded', max: 20, current: 20 },
      { name: 'Critical', max: 20, current: 20 },
    ]);
    expect(updates['system.health.currentBar']).toBe(1);
    expect(updates['system.health.scarred']).toBe(1);
    // Stress is not part of the documented Safe Haven refresh list.
    expect(updates['system.stress.bars']).toBeUndefined();
    expect(updates['system.stress.scarred']).toBeUndefined();
    expect(updates['system.stones.sealed']).toBe(0);
    expect(updates['system.stones.lost']).toBe(0);
    // Bound Stones (Artifacts / Familiars) do NOT return on rest.
    expect(updates['system.stones.bound']).toBeUndefined();
    expect(updates['system.stones.bondedFormActive']).toBe(false);
    expect(updates['system.statusEffects']).toEqual([]);
  });

  it('does not invent HP bars when the actor has none', () => {
    const updates = buildSafeHavenRestUpdates({ mastery: { rank: 2 } });
    expect(updates['system.health.bars']).toBeUndefined();
    expect(updates['system.mastery.charges']).toBeUndefined();
  });

  it('releases Remove Scar Sealed Vitality stones and refills the Ready pool', () => {
    const updates = buildSafeHavenRestUpdates({
      attributes: { vitality: { value: 16 } },
      stonePools: {
        vitality: { current: 1, max: 2, sustained: 0, sealed: 1, burned: 0 },
      },
    });
    expect(updates['system.stonePools.vitality.sealed']).toBe(0);
    expect(updates['system.stonePools.vitality.burned']).toBe(0);
    expect(updates['system.stonePools.vitality.sustained']).toBe(0);
    expect(updates['system.stonePools.vitality.max']).toBe(2);
    expect(updates['system.stonePools.vitality.current']).toBe(2);
  });

  it('still releases Sealed stones when stonePools keys are non-enumerable (Foundry DataModel)', () => {
    const stonePools: Record<string, unknown> = {};
    Object.defineProperty(stonePools, 'vitality', {
      value: { current: 0, max: 2, sustained: 1, sealed: 2, burned: 0 },
      enumerable: false,
      configurable: true,
    });
    expect(Object.keys(stonePools)).toEqual([]);
    const updates = buildSafeHavenRestUpdates({
      attributes: { vitality: { value: 16 } },
      stonePools,
    });
    expect(updates['system.stonePools.vitality.sealed']).toBe(0);
    expect(updates['system.stonePools.vitality.sustained']).toBe(0);
    expect(updates['system.stonePools.vitality.current']).toBe(2);
  });

  it('uses v0.9.9 stone assignments for Safe Haven refill (not floor(attr/8))', () => {
    expect(
      safeHavenPoolMax(
        {
          attributes: { vitality: { value: 10 } },
          progression: { v099Stones: true, stoneAssignments: { vitality: 2 } },
        },
        'vitality',
        { max: 2 },
      ),
    ).toBe(2);
    const updates = buildSafeHavenRestUpdates({
      attributes: { vitality: { value: 10 } },
      progression: { v099Stones: true, stoneAssignments: { vitality: 2 } },
      stonePools: {
        vitality: { current: 0, max: 2, sustained: 0, sealed: 1, burned: 0 },
      },
    });
    expect(updates['system.stonePools.vitality.sealed']).toBe(0);
    expect(updates['system.stonePools.vitality.current']).toBe(2);
  });

  it('keeps Word of Recall Sealed stones held across Safe Haven Rest', () => {
    const updates = buildSafeHavenRestUpdates(
      {
        attributes: { vitality: { value: 16 }, intellect: { value: 16 } },
        stonePools: {
          vitality: { current: 0, max: 2, sustained: 0, sealed: 2, burned: 0 },
          intellect: { current: 1, max: 2, sustained: 0, sealed: 1, burned: 0 },
        },
      },
      { sealHold: { attrCounts: { vitality: 2 }, generic: 0 } },
    );
    expect(updates['system.stonePools.vitality.sealed']).toBe(2);
    expect(updates['system.stonePools.vitality.current']).toBe(0);
    expect(updates['system.stonePools.intellect.sealed']).toBe(0);
    expect(updates['system.stonePools.intellect.current']).toBe(2);
  });

  it('restores Reroll Points from Disadvantages when faithFractures.maximum is 0/stale', () => {
    const updates = buildSafeHavenRestUpdates({
      faithFractures: { current: 0, maximum: 0 },
      disadvantages: [
        { id: 'hunted', points: 2, details: { rank: '2' } },
        { id: 'unluck', points: 1, details: { rank: '1' } },
      ],
    });
    expect(updates['system.faithFractures.current']).toBe(3);
    expect(updates['system.faithFractures.maximum']).toBe(3);
  });

  it('syncs faithFractures.maximum down to Disadvantage total on rest', () => {
    const updates = buildSafeHavenRestUpdates({
      faithFractures: { current: 0, maximum: 8 },
      disadvantages: [{ id: 'hunted', points: 2, details: { rank: '2' } }],
    });
    expect(updates['system.faithFractures.current']).toBe(2);
    expect(updates['system.faithFractures.maximum']).toBe(2);
  });
});

describe('buildRestHealthBarUpdates', () => {
  it('Night Rest refills only the active bar', () => {
    const updates = buildRestHealthBarUpdates(
      {
        health: {
          bars: [
            { max: 20, current: 0 },
            { max: 20, current: 7 },
          ],
          scarred: 1,
        },
      },
      { restoreOneScarredBar: false },
    );
    expect(updates['system.health.bars']).toEqual([
      { max: 20, current: 0 },
      { max: 20, current: 20 },
    ]);
    expect(updates['system.health.currentBar']).toBe(1);
    expect(updates['system.health.scarred']).toBe(1);
  });

  it('reopens the last bar when everything is depleted', () => {
    const updates = buildRestHealthBarUpdates(
      {
        health: {
          bars: [
            { max: 20, current: 0 },
            { max: 20, current: 0 },
          ],
        },
      },
      { restoreOneScarredBar: true },
    );
    expect(updates['system.health.bars']).toEqual([
      { max: 20, current: 20 },
      { max: 20, current: 20 },
    ]);
    expect(updates['system.health.currentBar']).toBe(0);
  });
});
