import { describe, expect, it, afterEach } from 'vitest';
import {
  formatMemoriesChatLine,
  isMemoriesDeathMovesModuleEnabled,
  memoriesEligibleForCheck,
  memoriesEligibleForCombatRoll,
  MEMORIES_DEATH_MOVES_MODULE_SETTING,
} from '../src/rules/memories.js';

describe('optional Memories / Death Moves module', () => {
  const g = globalThis as any;
  const prevGame = g.game;

  afterEach(() => {
    g.game = prevGame;
  });

  it('defaults to enabled when settings are unavailable', () => {
    g.game = undefined;
    expect(isMemoriesDeathMovesModuleEnabled()).toBe(true);
  });

  it('reads world setting false as disabled', () => {
    g.game = {
      settings: {
        get: (_scope: string, key: string) =>
          key === MEMORIES_DEATH_MOVES_MODULE_SETTING ? false : true,
      },
    };
    expect(isMemoriesDeathMovesModuleEnabled()).toBe(false);
    expect(
      memoriesEligibleForCheck({
        actor: { type: 'character', id: 'a1' },
        trained: true,
      }),
    ).toBe(false);
    expect(memoriesEligibleForCombatRoll({ actor: { type: 'character', id: 'a1' } })).toBe(false);
  });

  it('allows trained Profession Checks even while in active combat', () => {
    g.game = {
      settings: {
        get: () => true,
      },
      combat: {
        active: true,
        combatants: [{ actor: { id: 'a1' } }],
      },
    };
    expect(
      memoriesEligibleForCheck({
        actor: { type: 'character', id: 'a1' },
        trained: true,
      }),
    ).toBe(true);
    expect(
      memoriesEligibleForCheck({
        actor: { type: 'character', id: 'a1' },
        trained: false,
      }),
    ).toBe(false);
  });

  it('allows Memory Free Raises on combat Attack/Casting Rolls for characters', () => {
    g.game = {
      settings: { get: () => true },
      combat: { active: true, combatants: [{ actor: { id: 'a1' } }] },
    };
    expect(memoriesEligibleForCombatRoll({ actor: { type: 'character', id: 'a1' } })).toBe(true);
    expect(memoriesEligibleForCombatRoll({ actor: { type: 'npc', id: 'n1' } })).toBe(false);
  });

  it('formats Memory chat lines with titles and optional flavour', () => {
    expect(formatMemoriesChatLine([{ title: 'Background Story' }])).toBe(
      'Memories: Background Story (1 Free Raise)',
    );
    expect(
      formatMemoriesChatLine(
        [{ title: 'Background Story' }, { title: 'The Burning House' }],
        'I think of the burning house.',
      ),
    ).toBe(
      'Memories: Background Story, The Burning House (2 Free Raises) — I think of the burning house.',
    );
  });
});
