import { describe, expect, it } from 'vitest';
import {
  collectWeaveSpecials,
  describeWeavePartFromPowerItem,
  pickPrimaryWeavePart,
  validateWeaveParts,
  validateWeavePowerItems,
} from '../src/power-weaving/weave-eligibility.js';
import {
  normalizeWeavePreset,
  readWeavePresets,
} from '../src/power-weaving/weave-preset-storage.js';
import { maxWeavePartsForTier } from '../src/power-weaving/weave-round-state.js';
import { resolveStonePowerId, STONE_POWERS } from '../src/stones/stone-powers.js';
import type { WeavePartDescriptor } from '../src/power-weaving/weave-types.js';

function fakePower(partial: {
  id: string;
  name: string;
  isSpell?: boolean;
  range?: string;
  aoe?: string;
  damage?: string;
  specials?: string[];
  specialOnly?: boolean;
  level?: number;
}): any {
  const level = partial.level ?? 2;
  return {
    id: partial.id,
    type: 'power',
    name: partial.name,
    system: {
      powerType: 'active',
      category: 'active',
      isSpell: partial.isSpell === true,
      range: partial.range ?? '8 m',
      aoe: partial.aoe ?? 'none',
      level,
      specials: partial.specials ?? [],
      roll: { damage: partial.damage ?? '0' },
      levels: {
        [String(level)]: {
          effect: { dice: partial.damage ?? '0' },
          specials: (partial.specials ?? []).map((s) => {
            const m = s.match(/^([^(]+)(?:\((\d+)\))?$/);
            return { key: (m?.[1] || s).trim().toLowerCase(), rank: m?.[2] ? Number(m[2]) : 1 };
          }),
          range: { kind: 'distance', m: Number(String(partial.range || '8').replace(/\D/g, '')) || 8 },
          aoe: { shape: 'none' },
          mechanics: partial.specialOnly ? { specialOnly: true } : undefined,
        },
      },
    },
  };
}

function part(overrides: Partial<WeavePartDescriptor> & Pick<WeavePartDescriptor, 'itemId' | 'name'>): WeavePartDescriptor {
  return {
    delivery: 'spell',
    rangeKey: '8',
    areaKey: 'single',
    effectKeys: overrides.hasDamage ? ['damage'] : ['hex'],
    hasDamage: false,
    specialOnly: true,
    specials: ['Hex(1)'],
    damageDice: 0,
    ...overrides,
  };
}

describe('Power Weaving Stone Ability', () => {
  it('replaces Movement Enhancement in the catalog', () => {
    expect(resolveStonePowerId('generic.movementEnhancement')).toBe('generic.powerWeaving');
    expect(STONE_POWERS['generic.powerWeaving']?.name).toBe('Power Weaving');
    expect(STONE_POWERS['generic.movementEnhancement']).toBeUndefined();
  });

  it('maps tiers to max parts', () => {
    expect(maxWeavePartsForTier(0)).toBe(0);
    expect(maxWeavePartsForTier(1)).toBe(2);
    expect(maxWeavePartsForTier(2)).toBe(3);
    expect(maxWeavePartsForTier(3)).toBe(4);
    expect(maxWeavePartsForTier(4)).toBe(4);
  });
});

describe('Power Weaving eligibility', () => {
  it('accepts Hex + damage Attack with matching Delivery/Range/Area (Soulfire example)', () => {
    const hex = fakePower({
      id: 'p1',
      name: 'Hex',
      isSpell: true,
      range: '8 m',
      specials: ['Hex(2)'],
      specialOnly: true,
      damage: '0',
    });
    const atk = fakePower({
      id: 'p2',
      name: 'Ranged Attack',
      isSpell: true,
      range: '8 m',
      damage: '3d8',
      specials: [],
    });
    const result = validateWeavePowerItems([hex, atk], 2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.parts).toHaveLength(2);
    expect(pickPrimaryWeavePart(result.parts)?.itemId).toBe('p2');
    const { statusSpecials } = collectWeaveSpecials(result.parts);
    expect(statusSpecials.some((s) => /hex/i.test(s))).toBe(true);
  });

  it('rejects mismatched Delivery', () => {
    const a = part({ itemId: 'a', name: 'A', delivery: 'spell', effectKeys: ['hex'], hasDamage: false });
    const b = part({
      itemId: 'b',
      name: 'B',
      delivery: 'martial',
      effectKeys: ['damage'],
      hasDamage: true,
      specialOnly: false,
      specials: [],
      damageDice: 2,
    });
    const result = validateWeaveParts([a, b], 4);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toMatch(/Delivery/i);
  });

  it('rejects duplicate effects and a second damage part', () => {
    const a = part({ itemId: 'a', name: 'A', effectKeys: ['hex'], hasDamage: false });
    const b = part({ itemId: 'b', name: 'B', effectKeys: ['hex'], hasDamage: false });
    expect(validateWeaveParts([a, b], 4).ok).toBe(false);

    const d1 = part({
      itemId: 'd1',
      name: 'D1',
      effectKeys: ['damage'],
      hasDamage: true,
      specialOnly: false,
      specials: [],
      damageDice: 2,
    });
    const d2 = part({
      itemId: 'd2',
      name: 'D2',
      effectKeys: ['damage'],
      hasDamage: true,
      specialOnly: false,
      specials: [],
      damageDice: 1,
    });
    expect(validateWeaveParts([d1, d2], 4).ok).toBe(false);
  });

  it('rejects weaves above the paid tier cap', () => {
    const parts = [1, 2, 3].map((i) =>
      part({
        itemId: `p${i}`,
        name: `P${i}`,
        effectKeys: i === 1 ? ['hex'] : i === 2 ? ['mark'] : ['damage'],
        hasDamage: i === 3,
        specialOnly: i !== 3,
        specials: i === 3 ? [] : [`Special${i}(1)`],
        damageDice: i === 3 ? 2 : 0,
      }),
    );
    expect(validateWeaveParts(parts, 2).ok).toBe(false);
    expect(validateWeaveParts(parts, 3).ok).toBe(true);
  });

  it('describes power items with range/area fingerprints', () => {
    const item = fakePower({
      id: 'x',
      name: 'Bolt',
      isSpell: true,
      range: '16 m',
      damage: '2d8',
    });
    const d = describeWeavePartFromPowerItem(item);
    expect(d).not.toBeNull();
    expect(d!.delivery).toBe('spell');
    expect(d!.rangeKey).toBe('16');
    expect(d!.areaKey).toBe('single');
    expect(d!.hasDamage).toBe(true);
  });
});

describe('Weave preset storage', () => {
  it('normalizes presets and reads from actor.system', () => {
    expect(normalizeWeavePreset({ name: 'Soulfire', powerItemIds: ['a'] })).toBeNull();
    const ok = normalizeWeavePreset({
      id: 'w1',
      name: 'Soulfire',
      powerItemIds: ['a', 'b'],
    });
    expect(ok).toEqual({ id: 'w1', name: 'Soulfire', powerItemIds: ['a', 'b'] });

    const actor = {
      system: {
        weavePresets: [
          { id: 'w1', name: 'Soulfire', powerItemIds: ['a', 'b'] },
          { name: 'bad', powerItemIds: ['only-one'] },
        ],
      },
    };
    expect(readWeavePresets(actor)).toEqual([
      { id: 'w1', name: 'Soulfire', powerItemIds: ['a', 'b'] },
    ]);
  });
});
