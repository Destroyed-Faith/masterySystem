import { describe, expect, it, vi } from 'vitest';

/**
 * Unsetting a flag that is not set must not send an update: encounter preparation
 * used to wait on ~70 such no-op server round trips before the carousel appeared.
 */
describe('MasteryActor.unsetFlag skips absent flags', () => {
  it('only calls the base unsetFlag when the flag exists', async () => {
    const baseUnset = vi.fn(async () => 'updated');
    class FakeActor {
      flags: any = { 'mastery-system': { present: 1, nested: { inner: 2 } } };
      getFlag(scope: string, key: string) {
        if (scope !== 'mastery-system') throw new Error(`bad scope ${scope}`);
        return key.split('.').reduce((o: any, k) => (o == null ? undefined : o[k]), this.flags[scope]);
      }
    }
    (FakeActor.prototype as any).unsetFlag = baseUnset;
    (globalThis as any).Actor = FakeActor;
    const { MasteryActor } = await import('../src/documents/actor');
    const actor: any = Object.create(MasteryActor.prototype);
    actor.flags = { 'mastery-system': { present: 1, nested: { inner: 2 } } };

    await actor.unsetFlag('mastery-system', 'absent');
    await actor.unsetFlag('mastery-system', 'nested.missing');
    expect(baseUnset).not.toHaveBeenCalled();

    await expect(actor.unsetFlag('mastery-system', 'present')).resolves.toBe('updated');
    await actor.unsetFlag('mastery-system', 'nested.inner');
    expect(baseUnset).toHaveBeenCalledTimes(2);

    // Unknown scope: defer to Foundry so it can report the error.
    await actor.unsetFlag('other-scope', 'x');
    expect(baseUnset).toHaveBeenCalledTimes(3);
  });
});
