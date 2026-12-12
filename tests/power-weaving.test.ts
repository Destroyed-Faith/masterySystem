import { describe, expect, it } from 'vitest';
import {
  actorHasEquippedSpellFocus,
  collectWeaveSpecials,
  describeMartialStandardAttackPart,
  describeStandardAttackPart,
  describeWeavePartFromPowerItem,
  pickPrimaryWeavePart,
  STANDARD_ATTACK_PART_ID,
  validateWeavePartIds,
  validateWeaveParts,
  validateWeavePowerItems,
  weaveNeedsAttackRoll,
} from '../src/power-weaving/weave-eligibility.js';
import {
  buildStandardAttackRadialOptions,
  isStandaloneStandardAttackOption,
  weaveMetaFromOption,
} from '../src/power-weaving/weave-radial-option.js';
import {
  normalizeWeavePreset,
  readWeavePresets,
} from '../src/power-weaving/weave-preset-storage.js';
import {
  applyPowerWeavingTier,
  consumePowerWeavingCharge,
  maxWeavePartsForTier,
  migrateLegacyPowerWeavingBonuses,
  powerWeavingOptionsForTier,
  readPowerWeavingRound,
  resolvePowerWeavingOption,
} from '../src/power-weaving/weave-round-state.js';
import {
  cumulativeStoneCostForRank,
  isPremiumStonePower,
  resolveStonePowerId,
  STONE_POWERS,
} from '../src/stones/stone-powers.js';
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
  splitAttack?: boolean;
  autofire?: boolean;
  templateId?: string;
  tags?: string[];
}): any {
  const level = partial.level ?? 2;
  const mechanics: Record<string, unknown> = {};
  if (partial.specialOnly) mechanics.specialOnly = true;
  if (partial.splitAttack) mechanics.splitAttack = true;
  if (partial.autofire) mechanics.autofire = true;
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
      templateId: partial.templateId,
      tags: partial.tags ?? [],
      levels: {
        [String(level)]: {
          effect: { dice: partial.damage ?? '0' },
          specials: (partial.specials ?? []).map((s) => {
            const m = s.match(/^([^(]+)(?:\((\d+)\))?$/);
            return { key: (m?.[1] || s).trim().toLowerCase(), rank: m?.[2] ? Number(m[2]) : 1 };
          }),
          range: { kind: 'distance', m: Number(String(partial.range || '8').replace(/\D/g, '')) || 8 },
          aoe: { shape: 'none' },
          mechanics: Object.keys(mechanics).length ? mechanics : undefined,
        },
      },
    },
  };
}

function part(
  overrides: Partial<WeavePartDescriptor> & Pick<WeavePartDescriptor, 'itemId' | 'name'>,
): WeavePartDescriptor {
  return {
    kind: 'power',
    delivery: 'spell',
    rangeKey: '8',
    areaKey: 'single',
    effectKeys: overrides.hasDamage ? ['damage'] : ['hex'],
    hasDamage: false,
    specialOnly: true,
    specials: ['Hex(1)'],
    damageDice: 0,
    needsAttackRoll: true,
    ...overrides,
  };
}

describe('Power Weaving Stone Ability', () => {
  it('replaces Movement Enhancement in the catalog', () => {
    expect(resolveStonePowerId('generic.movementEnhancement')).toBe('generic.powerWeaving');
    expect(STONE_POWERS['generic.powerWeaving']?.name).toBe('Power Weaving');
    expect(STONE_POWERS['generic.movementEnhancement']).toBeUndefined();
  });

  it('is Premium: Tier totals cost 2 / 6 / 12 / 20', () => {
    expect(isPremiumStonePower('generic.powerWeaving')).toBe(true);
    expect(STONE_POWERS['generic.powerWeaving']?.premium).toBe(true);
    expect([1, 2, 3, 4].map((r) => cumulativeStoneCostForRank('generic.powerWeaving', r))).toEqual([
      2, 6, 12, 20,
    ]);
  });

  it('maps tiers to option catalogues (attacks + powers = tier + 2, powers ≤ 4)', () => {
    expect(powerWeavingOptionsForTier(1)).toEqual([{ attacks: 1, powers: 2, label: '1 × 2' }]);
    expect(powerWeavingOptionsForTier(2).map((o) => o.label)).toEqual(['1 × 3', '2 × 2']);
    expect(powerWeavingOptionsForTier(3).map((o) => o.label)).toEqual(['1 × 4', '2 × 3', '3 × 2']);
    expect(powerWeavingOptionsForTier(4).map((o) => o.label)).toEqual(['2 × 4', '3 × 3', '4 × 2']);
    for (let t = 1; t <= 4; t++) {
      for (const o of powerWeavingOptionsForTier(t)) {
        expect(o.attacks + o.powers).toBe(t + 2);
        expect(o.powers).toBeLessThanOrEqual(4);
      }
    }
  });

  it('maps tiers to max parts (highest option powers)', () => {
    expect(maxWeavePartsForTier(0)).toBe(0);
    expect(maxWeavePartsForTier(1)).toBe(2);
    expect(maxWeavePartsForTier(2)).toBe(3);
    expect(maxWeavePartsForTier(3)).toBe(4);
    expect(maxWeavePartsForTier(4)).toBe(4);
  });

  it('resolves Tier 2 “2 × 2” and rejects unknown pairs by falling back', () => {
    expect(resolvePowerWeavingOption(2, { attacks: 2, powers: 2 })).toMatchObject({
      attacks: 2,
      powers: 2,
    });
    expect(resolvePowerWeavingOption(2, { attacks: 9, powers: 9 })?.label).toBe('1 × 3');
  });

  it('migrates legacy Tier 4 allAttacks without throwing', () => {
    const sb: Record<string, unknown> = {
      powerWeavingTier: 4,
      powerWeavingAllAttacks: true,
      powerWeavingMaxParts: 4,
      powerWeavingCharges: 0,
    };
    expect(() => migrateLegacyPowerWeavingBonuses(sb)).not.toThrow();
    expect(sb.powerWeavingAllAttacks).toBe(false);
    expect(sb.powerWeavingWovenAttacks).toBe(2);
    expect(sb.powerWeavingMaxParts).toBe(4);
    expect(sb.powerWeavingCharges).toBe(2);
  });
});

function weavingActor() {
  (globalThis as any).Hooks = { callAll: () => undefined };
  const combat = { id: 'c-weave', round: 1, turn: 0 };
  const actor: any = {
    id: 'a-weave',
    type: 'character',
    token: { document: { actorLink: true } },
    _roundState: {
      combatId: 'c-weave',
      round: 1,
      turn: 0,
      isPC: true,
      movementActions: { total: 1, used: 0 },
      attackActions: { total: 1, used: 0 },
      reactionActions: { total: 1, used: 0 },
      moveBonusMeters: 0,
      stoneBonuses: { extraAttacks: 0, extraReactions: 0, extraMoveMeters: 0 },
    },
    getFlag(_ns: string, k: string) {
      return k === 'roundState' ? this._roundState : undefined;
    },
    async setFlag(_ns: string, k: string, v: unknown) {
      if (k === 'roundState') this._roundState = v;
    },
    async update(data: Record<string, unknown>) {
      const rs = data['flags.mastery-system.-=roundState'];
      void rs;
      const next = data['flags.mastery-system.roundState'];
      if (next && typeof next === 'object') this._roundState = next;
    },
  };
  return { actor, combat };
}

describe('Power Weaving round options', () => {
  it('Tier 1 costs option 1×2: one woven attack with 2 Powers', async () => {
    const { actor, combat } = weavingActor();
    (globalThis as any).game = { combat };
    const opt = await applyPowerWeavingTier(actor, 1, { attacks: 1, powers: 2 }, combat);
    expect(opt).toMatchObject({ attacks: 1, powers: 2 });
    const live = readPowerWeavingRound(actor, combat);
    expect(live).toMatchObject({
      tier: 1,
      wovenAttacks: 1,
      maxParts: 2,
      charges: 1,
      available: true,
      optionLabel: '1 × 2',
    });
    expect(await consumePowerWeavingCharge(actor, combat)).toBe(true);
    expect(readPowerWeavingRound(actor, combat).charges).toBe(0);
    expect(readPowerWeavingRound(actor, combat).available).toBe(false);
  });

  it('Tier 2 “2 × 2” allows two 2-Power weaves; third and 3-Power are blocked', async () => {
    const { actor, combat } = weavingActor();
    (globalThis as any).game = { combat };
    await applyPowerWeavingTier(actor, 2, { attacks: 2, powers: 2 }, combat);
    const live = readPowerWeavingRound(actor, combat);
    expect(live.wovenAttacks).toBe(2);
    expect(live.maxParts).toBe(2);
    expect(live.charges).toBe(2);

    const twoOk = validateWeavePartIds(
      {
        items: [
          fakePower({ id: 'a', name: 'A', isSpell: true, specials: ['Hex(1)'], specialOnly: true }),
          fakePower({ id: 'b', name: 'B', isSpell: true, damage: '2d8' }),
        ],
      },
      ['a', 'b'],
      live.maxParts,
    );
    expect(twoOk.ok).toBe(true);

    const threeBlocked = validateWeavePartIds(
      {
        items: [
          fakePower({ id: 'a', name: 'A', isSpell: true, specials: ['Hex(1)'], specialOnly: true }),
          fakePower({ id: 'b', name: 'B', isSpell: true, specials: ['Slow(1)'], specialOnly: true, damage: '0' }),
          fakePower({ id: 'c', name: 'C', isSpell: true, damage: '2d8' }),
        ],
      },
      ['a', 'b', 'c'],
      live.maxParts,
    );
    expect(threeBlocked.ok).toBe(false);

    expect(await consumePowerWeavingCharge(actor, combat)).toBe(true);
    expect(await consumePowerWeavingCharge(actor, combat)).toBe(true);
    expect(await consumePowerWeavingCharge(actor, combat)).toBe(false);
    expect(readPowerWeavingRound(actor, combat).available).toBe(false);
  });

  it('Tier 4 “4 × 2” grants four woven attacks with 2 Powers each', async () => {
    const { actor, combat } = weavingActor();
    (globalThis as any).game = { combat };
    await applyPowerWeavingTier(actor, 4, { attacks: 4, powers: 2 }, combat);
    const live = readPowerWeavingRound(actor, combat);
    expect(live).toMatchObject({
      tier: 4,
      wovenAttacks: 4,
      maxParts: 2,
      charges: 4,
      allAttacks: false,
      optionLabel: '4 × 2',
    });
    for (let i = 0; i < 4; i++) {
      expect(await consumePowerWeavingCharge(actor, combat)).toBe(true);
    }
    expect(await consumePowerWeavingCharge(actor, combat)).toBe(false);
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

  it('accepts Hex + Standard Attack as the Damage part', () => {
    const hex = fakePower({
      id: 'p1',
      name: 'Hex',
      isSpell: true,
      range: '8 m',
      specials: ['Hex(2)'],
      specialOnly: true,
      damage: '0',
    });
    const actor = {
      items: {
        get: (id: string) => (id === 'p1' ? hex : null),
        [Symbol.iterator]: function* () {
          yield hex;
        },
      },
    };
    // No weapon → Standard Spell Attack (range 8, spell delivery) matches Hex.
    const result = validateWeavePartIds(actor, ['p1', STANDARD_ATTACK_PART_ID], 2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.parts.some((p) => p.kind === 'standardAttack')).toBe(true);
    expect(pickPrimaryWeavePart(result.parts)?.kind).toBe('standardAttack');
    expect(pickPrimaryWeavePart(result.parts)?.itemId).toBe(STANDARD_ATTACK_PART_ID);
  });

  it('describes Standard Attack from equipped martial weapon', () => {
    const actor = {
      items: [
        {
          type: 'weapon',
          name: 'Sword',
          system: { equipped: true, weaponType: 'melee', damage: '3d8' },
        },
      ],
    };
    const d = describeStandardAttackPart(actor);
    expect(d.kind).toBe('standardAttack');
    expect(d.itemId).toBe(STANDARD_ATTACK_PART_ID);
    expect(d.delivery).toBe('martial');
    expect(d.rangeKey).toBe('melee');
    expect(d.areaKey).toBe('single');
    expect(d.hasDamage).toBe(true);
  });

  it('treats no weapon / no focus as Unarmed Martial Standard Attack', () => {
    const d = describeStandardAttackPart({ items: [] });
    expect(d.delivery).toBe('martial');
    expect(d.rangeKey).toBe('melee');
    expect(describeMartialStandardAttackPart({ items: [] }).delivery).toBe('martial');
  });

  it('builds free Standard Attack radial options without a learned Power', () => {
    const actor = {
      type: 'character',
      id: 'c1',
      items: [
        {
          type: 'weapon',
          name: 'Wand',
          system: { equipped: true, weaponType: 'spellFocus', isSpellFocus: true },
        },
      ],
    };
    expect(actorHasEquippedSpellFocus(actor)).toBe(true);
    const opts = buildStandardAttackRadialOptions(actor);
    expect(opts.length).toBe(2);
    expect(opts[0]!.name).toBe('Standard Attack');
    expect(opts[1]!.name).toBe('Standard Spell Attack');
    expect(opts.every((o) => o.costsAction === true)).toBe(true);
    expect(opts.every((o) => isStandaloneStandardAttackOption(o))).toBe(true);
    // Standalone must not be treated as a Power Weave (no Stone Ability required).
    expect(opts.every((o) => weaveMetaFromOption(o) === null)).toBe(true);
    expect(opts.every((o) => (o as any).weave?.weaveUsesStandardAttackDamage === true)).toBe(
      true,
    );
  });

  it('does not offer Standard Attack on NPC radial build helper', () => {
    expect(buildStandardAttackRadialOptions({ type: 'npc', id: 'n1', items: [] })).toEqual([]);
  });

  it('rejects Split Attack and Autofire parts', () => {
    const hex = fakePower({
      id: 'p1',
      name: 'Hex',
      isSpell: false,
      range: 'melee',
      specials: ['Hex(1)'],
      specialOnly: true,
      damage: '0',
    });
    // Override range to melee for matching.
    hex.system.levels['2'].range = { kind: 'melee' };
    hex.system.range = 'melee';
    const split = fakePower({
      id: 'p2',
      name: 'Melee Split',
      isSpell: false,
      range: 'melee',
      damage: '2d8',
      splitAttack: true,
      templateId: 'melee-split-weapon-attack',
    });
    split.system.levels['2'].range = { kind: 'melee' };
    split.system.range = 'melee';
    const result = validateWeavePowerItems([hex, split], 2);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toMatch(/Split Attack|Autofire/i);

    const auto = fakePower({
      id: 'p3',
      name: 'Autofire',
      isSpell: false,
      range: '16 m',
      damage: '2d8',
      autofire: true,
      templateId: 'ranged-autofire-weapon-attack',
    });
    const hexR = fakePower({
      id: 'p4',
      name: 'Mark',
      isSpell: false,
      range: '16 m',
      specials: ['Mark(1)'],
      specialOnly: true,
      damage: '0',
    });
    expect(validateWeavePowerItems([hexR, auto], 2).ok).toBe(false);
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
    expect(d!.kind).toBe('power');
    expect(d!.needsAttackRoll).toBe(true);
  });

  it('marks support-only parts as not needing an Attack Roll', () => {
    const heal = fakePower({
      id: 'h1',
      name: 'Restore',
      isSpell: true,
      range: '8 m',
      specialOnly: true,
      damage: '0',
      templateId: 'support-heal',
      tags: ['support'],
    });
    const d = describeWeavePartFromPowerItem(heal);
    expect(d).not.toBeNull();
    expect(d!.needsAttackRoll).toBe(false);
    expect(weaveNeedsAttackRoll([d!])).toBe(false);
  });

  it('Support-only weave of Heal + Cleanse needs no Attack Roll', () => {
    const heal = fakePower({
      id: 'h1',
      name: 'Restore',
      isSpell: true,
      range: '8 m',
      specialOnly: true,
      damage: '0',
      templateId: 'active-ranged-single-restoration',
      tags: ['support'],
    });
    const cleanse = fakePower({
      id: 'c1',
      name: 'Cleanse',
      isSpell: true,
      range: '8 m',
      specialOnly: true,
      damage: '0',
      specials: ['Cleanse(2)'],
      templateId: 'active-ranged-single-cleanse',
      tags: ['support'],
    });
    const result = validateWeavePowerItems([heal, cleanse], 2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(weaveNeedsAttackRoll(result.parts)).toBe(false);

    // Mixing in a hostile Special-only Attack requires a roll.
    const hex = fakePower({
      id: 'x1',
      name: 'Hex',
      isSpell: true,
      range: '8 m',
      specialOnly: true,
      damage: '0',
      specials: ['Hex(2)'],
    });
    const mixed = validateWeavePowerItems([heal, hex], 2);
    expect(mixed.ok).toBe(true);
    if (!mixed.ok) return;
    expect(weaveNeedsAttackRoll(mixed.parts)).toBe(true);
  });

  it('allows matching AoE fingerprints (same area / targets)', () => {
    const a = part({
      itemId: 'a',
      name: 'A',
      areaKey: 'radius:4',
      effectKeys: ['hex'],
      hasDamage: false,
    });
    const b = part({
      itemId: 'b',
      name: 'B',
      areaKey: 'radius:4',
      effectKeys: ['damage'],
      hasDamage: true,
      specialOnly: false,
      specials: [],
      damageDice: 2,
    });
    expect(validateWeaveParts([a, b], 2).ok).toBe(true);

    const c = part({
      itemId: 'c',
      name: 'C',
      areaKey: 'radius:8',
      effectKeys: ['mark'],
      hasDamage: false,
    });
    const mismatch = validateWeaveParts([a, c], 2);
    expect(mismatch.ok).toBe(false);
    if (mismatch.ok) return;
    expect(mismatch.reason).toMatch(/Area|targets/i);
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

    const withStd = normalizeWeavePreset({
      id: 'w2',
      name: 'Blade Hex',
      powerItemIds: ['p1', STANDARD_ATTACK_PART_ID],
    });
    expect(withStd?.powerItemIds).toContain(STANDARD_ATTACK_PART_ID);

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
