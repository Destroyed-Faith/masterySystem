import { describe, expect, it, afterEach } from 'vitest';
import {
  isMemoriesDeathMovesModuleEnabled,
  memoriesEligibleForCheck,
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
  });

  it('allows eligibility when module on and trained out of combat', () => {
    g.game = {
      settings: {
        get: () => true,
      },
      combat: { active: false },
    };
    expect(
      memoriesEligibleForCheck({
        actor: { type: 'character', id: 'a1' },
        trained: true,
      }),
    ).toBe(true);
  });
});
