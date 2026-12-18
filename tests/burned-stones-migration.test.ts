import { describe, expect, it } from 'vitest';
import { burnedToSealedUpdates } from '../src/migrations/burned-stones-migration';

describe('Burned → Sealed migration', () => {
  it('folds Burned into Sealed and removes the field', () => {
    const updates = burnedToSealedUpdates({
      stonePools: {
        vitality: { current: 1, max: 4, sustained: 0, sealed: 1, burned: 2 },
        might: { current: 2, max: 2, sustained: 0, sealed: 0, burned: 0 },
        colorless: { current: 1, max: 1, sustained: 0, sealed: 0 },
      },
    });
    expect(updates).toEqual({
      'system.stonePools.vitality.sealed': 3,
      'system.stonePools.vitality.-=burned': null,
      'system.stonePools.might.-=burned': null,
    });
  });

  it('is a no-op once no pool stores Burned', () => {
    expect(burnedToSealedUpdates({ stonePools: { might: { current: 2, max: 2, sealed: 0 } } })).toEqual({});
    expect(burnedToSealedUpdates({})).toEqual({});
  });
});
