import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  decodeSocketOperators,
  encodeSocketOperators,
  SOCKET_FORCED_DELETION_MARKER,
} from '../src/utils/socket-operators';

class ForcedDeletion {}

describe('socket operators (player → GM relay)', () => {
  beforeEach(() => {
    (globalThis as any).foundry = { data: { operators: { ForcedDeletion } } };
  });
  afterEach(() => {
    delete (globalThis as any).foundry;
  });

  it('a raw ForcedDeletion does not survive JSON (the original bug)', () => {
    const sent = JSON.parse(JSON.stringify({ update: { 'flags.mastery-system.x': new ForcedDeletion() } }));
    expect(sent.update['flags.mastery-system.x']).toEqual({});
  });

  it('round-trips ForcedDeletion through JSON as a real operator', () => {
    const payload = {
      type: 'gmActorUpdate',
      update: {
        'system.health.tempHP': 0,
        'flags.mastery-system.tempHPSources.stone:vitality-tempHp': new ForcedDeletion(),
        nested: { a: new ForcedDeletion(), b: 1 },
      },
    };
    const wire = JSON.parse(JSON.stringify(encodeSocketOperators(payload)));
    expect(wire.update['flags.mastery-system.tempHPSources.stone:vitality-tempHp']).toEqual({
      [SOCKET_FORCED_DELETION_MARKER]: true,
    });
    const back = decodeSocketOperators(wire);
    expect(back.update['flags.mastery-system.tempHPSources.stone:vitality-tempHp']).toBeInstanceOf(ForcedDeletion);
    expect(back.update.nested.a).toBeInstanceOf(ForcedDeletion);
    expect(back.update.nested.b).toBe(1);
    expect(back.update['system.health.tempHP']).toBe(0);
  });

  it('falls back to the legacy -= key when no operator class exists', () => {
    delete (globalThis as any).foundry;
    const back = decodeSocketOperators({ 'flags.mastery-system.a.b': { [SOCKET_FORCED_DELETION_MARKER]: true } });
    expect(back).toEqual({ 'flags.mastery-system.a.-=b': null });
  });

  it('leaves ordinary payloads untouched', () => {
    const p = { type: 'gmNextTurn', combatId: 'c1', list: [1, { a: 'x' }] };
    expect(decodeSocketOperators(JSON.parse(JSON.stringify(encodeSocketOperators(p))))).toEqual(p);
  });
});
