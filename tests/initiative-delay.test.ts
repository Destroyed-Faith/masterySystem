import { describe, expect, it, vi } from 'vitest';
import {
  canPlayerLowerOwnInitiative,
  clampPlayerInitiativeLower,
  collectFinishedCombatantIds,
  firstUnfinishedTurnIndex,
  hasSpentAttackOrMovementThisRound,
  previewInitiativeLanding,
  previewInitiativeOrder,
} from '../src/combat/initiative-delay.js';

vi.mock('../src/combat/action-economy.js', () => ({
  getActionEconomyActor: (a: any) => a,
  getRoundState: (actor: any) =>
    actor.__roundState || { attackActions: { used: 0 }, movementActions: { used: 0 } },
}));

vi.mock('../src/combat/stone-round-gate.js', () => ({
  arePlayerStonesReadyForRound: () => true,
  isEncounterPreparing: () => false,
}));

function makeCombat(opts: {
  turn: number;
  combatants: Array<{
    id: string;
    type?: string;
    defeated?: boolean;
    attackUsed?: number;
    movementUsed?: number;
  }>;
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

describe('canPlayerLowerOwnInitiative', () => {
  it('allows when upcoming and no A/M spent', () => {
    const combat = makeCombat({
      turn: 0,
      combatants: [{ id: 'npc', type: 'npc' }, { id: 'hero' }],
    });
    combat.turns = [
      {
        id: 'other',
        defeated: false,
        actor: {
          type: 'character',
          testUserPermission: () => false,
          __roundState: { attackActions: { used: 0 }, movementActions: { used: 0 } },
        },
      },
      combat.combatants.get('hero'),
    ] as any;
    expect(canPlayerLowerOwnInitiative(combat, combat.combatants.get('hero'), player)).toBe(true);
  });

  it('allows when current as long as no A/M spent', () => {
    const combat = makeCombat({
      turn: 1,
      combatants: [{ id: 'a' }, { id: 'hero' }],
    });
    combat.turns = [
      {
        id: 'a',
        defeated: false,
        actor: {
          type: 'character',
          testUserPermission: () => true,
          __roundState: { attackActions: { used: 0 }, movementActions: { used: 0 } },
        },
      },
      combat.combatants.get('hero'),
    ] as any;
    expect(canPlayerLowerOwnInitiative(combat, combat.combatants.get('hero'), player)).toBe(true);
  });

  it('blocks after Attack or Movement spent', () => {
    const combat = makeCombat({
      turn: 0,
      combatants: [{ id: 'hero', attackUsed: 1 }],
    });
    combat.turns = [
      {
        id: 'other',
        defeated: false,
        actor: {
          type: 'npc',
          testUserPermission: () => true,
          __roundState: { attackActions: { used: 0 }, movementActions: { used: 0 } },
        },
      },
      combat.combatants.get('hero'),
    ] as any;
    expect(canPlayerLowerOwnInitiative(combat, combat.combatants.get('hero'), player)).toBe(false);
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

describe('mid-round order helpers', () => {
  it('clampPlayerInitiativeLower never raises', () => {
    expect(clampPlayerInitiativeLower(12, 5)).toBe(5);
    expect(clampPlayerInitiativeLower(12, 20)).toBe(12);
    expect(clampPlayerInitiativeLower(12, -3)).toBe(0);
  });

  it('finished ids are strictly before current turn', () => {
    const finished = collectFinishedCombatantIds(
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      1,
    );
    expect([...finished]).toEqual(['a']);
  });

  it('firstUnfinishedTurnIndex skips finished combatants after re-sort', () => {
    const finished = new Set(['a']);
    expect(
      firstUnfinishedTurnIndex([{ id: 'a' }, { id: 'c' }, { id: 'b' }], finished),
    ).toBe(1);
  });

  it('previewInitiativeOrder includes every combatant and moves the actor', () => {
    const ordered = previewInitiativeOrder({
      combatants: [
        { id: 'a', name: 'Alaris', initiative: 20 },
        { id: 'npc', name: 'Jailer', initiative: 14 },
        { id: 'b', name: 'Brannoc', initiative: 12 },
        { id: 'c', name: 'Isel', initiative: 10 },
      ],
      moverId: 'b',
      proposedIni: 9,
    });
    expect(ordered.map((r) => r.id)).toEqual(['a', 'npc', 'c', 'b']);
    expect(ordered.find((r) => r.id === 'b')?.initiative).toBe(9);
  });

  it('previewInitiativeLanding reports slot after reorder', () => {
    const landing = previewInitiativeLanding({
      combatants: [
        { id: 'a', name: 'Alaris', initiative: 20 },
        { id: 'b', name: 'Brannoc', initiative: 12 },
        { id: 'c', name: 'Isel', initiative: 10 },
      ],
      moverId: 'b',
      proposedIni: 9,
    });
    expect(landing.position).toBe(3);
    expect(landing.beforeName).toBe('Isel');
    expect(landing.ordered.map((r) => r.id)).toEqual(['a', 'c', 'b']);
  });
});
