import { describe, expect, it } from 'vitest';

import { isRelayableActorUpdate } from '../src/combat/gm-relay.js';

describe('isRelayableActorUpdate', () => {
  it('allows health, stress, specials, phases, and mastery flags', () => {
    expect(isRelayableActorUpdate({ 'system.health.bars': [], 'system.statusEffects': [] })).toBe(true);
    expect(isRelayableActorUpdate({ 'system.stress.bars': [], 'system.stress.currentBar': 0 })).toBe(true);
    expect(isRelayableActorUpdate({ 'system.npcActivePhaseIndex': 1, 'system.phases': [] })).toBe(true);
    expect(isRelayableActorUpdate({ 'flags.mastery-system.specialRoundApps': {} })).toBe(true);
    expect(isRelayableActorUpdate({ 'system.combat.armor': 9 })).toBe(false);
    expect(isRelayableActorUpdate({})).toBe(false);
  });
});
