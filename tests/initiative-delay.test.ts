import { describe, expect, it, vi } from 'vitest';
import {
  canPlayerDelayOwnInitiative,
  hasSpentAttackOrMovementThisRound,
} from '../src/combat/initiative-delay.js';

vi.mock('../src/combat/action-economy.js', () => ({
  getActionEconomyActor: (a: any) => a,
  getRoundState: (actor: any) => actor.__roundState || { attackActions: { used: 0 }, movementActions: { used: 0 } },
}));

vi.mock('../src/combat/stone-round-gate.js', () => ({
  arePlayerStonesReadyForRound: () => true,
  isEncounterPreparing: () => false,
}));

function makeCombat(opts: {
  turn: number;
  combatants: Array<{ id: string; type?: string; defeated?: boolean; attackUsed?: number; movementUsed?: number }>;
}) {
  const turns = opts.combatants.map((c) => ({
    id: c.id,
    defeated: !!c.defeated,
    actor: {
      type: c.type || 'character',
      testUserPermission: () => true,
      __roundState: {
        attackActions: { used: c.attackUsed || 0 },
        movementActions: { used: c.movementUsed || 0 },
        baseAttackLocked: false,
      },
    },
  }));
  return {
    started: true,
    turn: opts.turn,
    turns,
    combatants: { get: (id: string) => turns.find((t) => t.id === id) },
  };
}

const player = { isGM: false, id: 'u1' };

describe('canPlayerDelayOwnInitiative', () => {
  it('allows delay when still upcoming and no A/M spent', () => {
    const combat = makeCombat({
      turn: 0,
      combatants: [
        { id: 'npc', type: 'npc' },
        { id: 'hero' },
      ],
    });
    // Force turn list: index 0 current, hero at 1
    combat.turns = [
      { id: 'other', defeated: false, actor: { type: 'character', testUserPermission: () => false, __roundState: { attackActions: { used: 0 }, movementActions: { used: 0 } } } },
      combat.combatants.get('hero'),
    ] as any;
    expect(canPlayerDelayOwnInitiative(combat, combat.combatants.get('hero'), player)).toBe(true);
  });

  it('blocks once the combatant is current or past', () => {
    const combat = makeCombat({
      turn: 1,
      combatants: [{ id: 'a' }, { id: 'hero' }],
    });
    combat.turns = [
      { id: 'a', defeated: false, actor: { type: 'character', testUserPermission: () => true, __roundState: { attackActions: { used: 0 }, movementActions: { used: 0 } } } },
      combat.combatants.get('hero'),
    ] as any;
    expect(canPlayerDelayOwnInitiative(combat, combat.combatants.get('hero'), player)).toBe(false);
  });

  it('blocks after Attack or Movement spent', () => {
    const combat = makeCombat({
      turn: 0,
      combatants: [{ id: 'hero', attackUsed: 1 }],
    });
    combat.turns = [
      { id: 'other', defeated: false, actor: { type: 'npc', testUserPermission: () => true, __roundState: { attackActions: { used: 0 }, movementActions: { used: 0 } } } },
      combat.combatants.get('hero'),
    ] as any;
    expect(canPlayerDelayOwnInitiative(combat, combat.combatants.get('hero'), player)).toBe(false);
  });
});

describe('hasSpentAttackOrMovementThisRound', () => {
  it('ignores reactions and detects attack/movement', () => {
    expect(
      hasSpentAttackOrMovementThisRound(
        { __roundState: { attackActions: { used: 0 }, movementActions: { used: 0 } } },
        {},
      ),
    ).toBe(false);
    expect(
      hasSpentAttackOrMovementThisRound(
        { __roundState: { attackActions: { used: 1 }, movementActions: { used: 0 } } },
        {},
      ),
    ).toBe(true);
    expect(
      hasSpentAttackOrMovementThisRound(
        { __roundState: { attackActions: { used: 0 }, movementActions: { used: 1 } } },
        {},
      ),
    ).toBe(true);
  });
});
