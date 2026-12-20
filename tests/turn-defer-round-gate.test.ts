import { describe, expect, it } from 'vitest';
import {
  buildDeferredRoundOrder,
  changesTouchDeferOrder,
  pendingDeferredBlocksRoundAdvance,
  pickDeferTarget,
} from '../src/combat/turn-defer.js';
import { radialMenuWorldScale } from '../src/radial-menu/types.js';

function fakeCombat(opts: {
  turn: number;
  turns: Array<{ id: string; defeated?: boolean }>;
  flags: Record<string, string[]>;
}) {
  return {
    turn: opts.turn,
    turns: opts.turns,
    combatants: { contents: opts.turns },
    getFlag: (_ns: string, key: string) => opts.flags[key] ?? [],
  };
}

describe('Defer target', () => {
  it('hands the spotlight to the next open, non-deferred combatant', () => {
    const order = buildDeferredRoundOrder(['a', 'b', 'c', 'd'], ['b'], ['a']);
    expect(order).toEqual(['a', 'c', 'd', 'b']);
    expect(pickDeferTarget(order, 'b', ['a'])).toBe('c');
  });

  it('falls back to an earlier deferred combatant when nobody else is open', () => {
    const order = buildDeferredRoundOrder(['a', 'b', 'c'], ['b', 'c'], ['a']);
    expect(pickDeferTarget(order, 'c', ['a'])).toBe('b');
  });

  it('refuses when the deferring combatant is the last one open', () => {
    const order = buildDeferredRoundOrder(['a', 'b'], ['b'], ['a']);
    expect(pickDeferTarget(order, 'b', ['a'])).toBeNull();
  });

  it('skips defeated combatants', () => {
    const order = buildDeferredRoundOrder(['a', 'b', 'c'], ['a'], []);
    expect(pickDeferTarget(order, 'a', [], ['b'])).toBe('c');
  });
});

describe('Round gate with deferred Turns', () => {
  it('lets the last deferred combatant end the Round with its own End Turn', () => {
    const combat = fakeCombat({
      turn: 2,
      turns: [{ id: 'a' }, { id: 'c' }, { id: 'b' }],
      flags: { deferredCombatantIds: ['b'], completedCombatantIds: ['a', 'c'] },
    });
    expect(pendingDeferredBlocksRoundAdvance(combat)).toBe(false);
  });

  it('blocks while another deferred combatant still owes its Turn', () => {
    const combat = fakeCombat({
      turn: 1,
      turns: [{ id: 'a' }, { id: 'c' }, { id: 'b' }],
      flags: { deferredCombatantIds: ['b'], completedCombatantIds: ['a'] },
    });
    expect(pendingDeferredBlocksRoundAdvance(combat)).toBe(true);
  });

  it('ignores defeated deferred combatants', () => {
    const combat = fakeCombat({
      turn: 1,
      turns: [{ id: 'a' }, { id: 'c' }, { id: 'b', defeated: true }],
      flags: { deferredCombatantIds: ['b'], completedCombatantIds: ['a'] },
    });
    expect(pendingDeferredBlocksRoundAdvance(combat)).toBe(false);
  });
});

describe('Defer order re-sort trigger', () => {
  it('detects defer order writes and unsets', () => {
    expect(changesTouchDeferOrder({ flags: { 'mastery-system': { deferOrderIds: [] } } })).toBe(true);
    expect(changesTouchDeferOrder({ flags: { 'mastery-system': { '-=deferOrderIds': null } } })).toBe(true);
    expect(changesTouchDeferOrder({ flags: { 'mastery-system': { roundState: {} } } })).toBe(false);
    expect(changesTouchDeferOrder({ turn: 2 })).toBe(false);
  });
});

describe('Radial menu world scale', () => {
  it('is 1 for a standard 100 px token and grows with the token', () => {
    expect(radialMenuWorldScale({ w: 100, h: 100 })).toBeCloseTo(1);
    expect(radialMenuWorldScale({ w: 200, h: 200 })).toBeCloseTo(110 / 60);
    expect(radialMenuWorldScale(null)).toBe(1);
  });
});
