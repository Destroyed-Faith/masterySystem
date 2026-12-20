import { describe, it, expect } from 'vitest';
import {
  mergeReactionWindowState,
  type ReactionWindowState,
} from '../src/combat/reaction-window-chat';
import { isRelayableMessageUpdate } from '../src/combat/gm-relay';

function card(over: Partial<ReactionWindowState> = {}): ReactionWindowState {
  return {
    eventId: 'ev1',
    phase: 'allies',
    attackerId: 'atk',
    defenderId: 'def',
    attackTotal: 20,
    evadeTn: 14,
    rawDamage: 0,
    hit: true,
    spentActorIds: ['def'],
    used: [],
    mitigation: { reactionArmorFlat: 0, reactionDrPct: 0 },
    resolved: false,
    ...over,
  };
}

describe('several nearby allies react on one card', () => {
  it('keeps the first ally when the second writes from an older read', () => {
    const base = card();
    const afterA = card({
      spentActorIds: ['def', 'allyA'],
      used: [{ actorId: 'allyA', actorName: 'A', powerId: 'p1', powerName: 'Guard' }],
      mitigation: { reactionArmorFlat: 3, reactionDrPct: 0, powerName: 'Guard' },
    });
    const bFromBase = card({
      spentActorIds: ['def', 'allyB'],
      used: [{ actorId: 'allyB', actorName: 'B', powerId: 'p2', powerName: 'Shield' }],
      mitigation: { reactionArmorFlat: 2, reactionDrPct: 0, reactionTempHP: 5, powerName: 'Shield' },
    });

    const merged = mergeReactionWindowState(afterA, base, bFromBase);
    expect(merged.spentActorIds).toEqual(['def', 'allyA', 'allyB']);
    expect(merged.used.map((u) => u.actorId)).toEqual(['allyA', 'allyB']);
    expect(merged.mitigation.reactionArmorFlat).toBe(5);
    expect(merged.mitigation.reactionTempHP).toBe(5);
  });

  it('takes the new state as is when nobody wrote in between', () => {
    const base = card();
    const next = card({
      spentActorIds: ['def', 'allyA'],
      mitigation: { reactionArmorFlat: 3, reactionDrPct: 10 },
    });
    expect(mergeReactionWindowState(base, base, next)).toMatchObject(next);
  });

  it('never reopens a card that was closed meanwhile', () => {
    const merged = mergeReactionWindowState(card({ resolved: true }), card(), card());
    expect(merged.resolved).toBe(true);
  });

  it('lets a player write the reaction card through the GM', () => {
    const msg = { flags: { 'mastery-system': { reactionWindow: card() } } };
    expect(isRelayableMessageUpdate(msg, { content: 'x', flags: {} })).toBe(true);
    expect(isRelayableMessageUpdate({ flags: {} }, { content: 'x' })).toBe(false);
  });
});
