import { describe, expect, it } from 'vitest';
import { shouldRunTurnStartEffects } from '../src/combat/turn-defer.js';

describe('Turn start effects gate', () => {
  it('skips SoT when already started', () => {
    const combat = {
      getFlag: (_ns: string, key: string) =>
        key === 'turnStartedCombatantIds' ? ['hero'] : [],
    };
    expect(shouldRunTurnStartEffects(combat, 'hero')).toBe(false);
    expect(shouldRunTurnStartEffects(combat, 'other')).toBe(true);
  });
});
