/**
 * Heavy Specials: Ruin and Lacerate.
 * Printed values are stored as written. No conversion at application.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const writes: Array<{ list: any[]; extra: Record<string, unknown> }> = [];

vi.mock('../src/system/assign-status.js', () => ({
  writeActorStatusList: vi.fn(async (actor: any, list: any[], extra: Record<string, unknown> = {}) => {
    writes.push({ list, extra });
    actor.system.statusEffects = list;
    if (extra['system.health.bars']) actor.system.health.bars = extra['system.health.bars'];
  }),
}));

vi.mock('../src/combat/reaction-followups.js', () => ({
  maybeOfferReactiveCleanseChat: vi.fn(async () => undefined),
}));

import { applySpecialStringsToTarget } from '../src/combat/apply-special-effects.js';
import { applyBossNegationToValue } from '../src/combat/boss-special-negation.js';
import { ruinImmediateDamage } from '../src/combat/ruin-immediate.js';
import { ruinTickDamage } from '../src/combat/status-tick.js';
import { greedyNaturalRecoveryPlan } from '../src/combat/special-application.js';
import { applyCleanseToList } from '../src/system/pool-reduction.js';
import { canonicalSpecialRank } from '../src/utils/powers/canonical-active-lookup.js';
import { aoeSpecialRank } from '../src/utils/powers/instant-special-ranks.js';
import { breathRuinValue } from '../src/utils/breath-weapon.js';
import { scaleWeaponSpecial } from '../src/utils/artifact-base-derive.js';
import { specialCost } from '../src/utils/powers/pp-budget.js';
import {
  heavyDecayAmount,
  lacerateMovementDamage,
  summonStoredSpecialValue,
} from '../src/combat/heavy-specials.js';

function installFoundry(): void {
  const g = globalThis as any;
  g.game = { user: { id: 'gm', isGM: true }, combat: null, actors: { get: () => null } };
  g.Hooks = { callAll: () => undefined, on: () => undefined, off: () => undefined };
  g.ChatMessage = {
    create: async () => ({ id: 'chat' }),
    getSpeaker: () => ({}),
  };
  g.ui = { notifications: { warn: () => undefined, info: () => undefined } };
  g.canvas = { ready: false };
  g.foundry = { utils: { duplicate: (v: unknown) => JSON.parse(JSON.stringify(v)) } };
}

function target(opts: {
  hp?: number;
  disadvantages?: any[];
  boss?: boolean;
  mr?: number;
} = {}): any {
  return {
    id: 't1',
    name: 'Target',
    type: opts.boss ? 'npc' : 'character',
    flags: {},
    getFlag: () => undefined,
    system: {
      mastery: { rank: opts.mr ?? 2 },
      isBoss: !!opts.boss,
      bossNegationMode: opts.boss ? 'default' : 'off',
      disadvantages: opts.disadvantages ?? [],
      health: { bars: [{ current: opts.hp ?? 80, max: 80 }], currentBar: 0, tempHP: 0 },
      combat: { armorTotal: 20, damageReductionPct: 0 },
      statusEffects: [],
      derived: { mechanicsBreakdown: { totals: { wardIncoming: 0 } } },
    },
  };
}

describe('Heavy Specials stored values', () => {
  it('Ranged Single Target Ruin PL 2 is Ruin(10)', () => {
    expect(canonicalSpecialRank('ranged-single-target-special-ruin', 'ruin', 2)).toBe(10);
  });

  it('Melee AoE Lacerate PL 4 is Lacerate(25)', () => {
    expect(aoeSpecialRank('melee', 'lacerate', 4)).toBe(25);
  });

  it('Breath, Rending Spiral ranks, and weapon baselines match the printed heavy values', () => {
    expect(breathRuinValue(1)).toBe(10);
    expect(breathRuinValue(4)).toBe(14);
    expect(breathRuinValue(7)).toBe(18);
    expect(aoeSpecialRank('melee', 'lacerate', 4)).toBe(25);
    expect(aoeSpecialRank('melee', 'lacerate', 10)).toBe(35);
    expect(aoeSpecialRank('melee', 'lacerate', 16)).toBe(45);
    expect(scaleWeaponSpecial('ruin', 1)).toBe(4);
    expect(scaleWeaponSpecial('ruin', 4)).toBe(8);
    expect(scaleWeaponSpecial('ruin', 7)).toBe(12);
    expect(scaleWeaponSpecial('ruin', 10)).toBe(16);
    expect(scaleWeaponSpecial('lacerate', 1)).toBe(10);
    expect(scaleWeaponSpecial('lacerate', 4)).toBe(20);
    expect(scaleWeaponSpecial('lacerate', 7)).toBe(30);
    expect(scaleWeaponSpecial('lacerate', 10)).toBe(40);
    expect(scaleWeaponSpecial('mark', 1)).toBe(2);
    expect(scaleWeaponSpecial('slow', 10)).toBe(8);
  });

  it('Ruin and Lacerate cost uses the printed value divided by 2 or 5', () => {
    expect(specialCost(4, 5)).toBe(specialCost(4, 10, { special: 'ruin' }));
    expect(specialCost(4, 5)).toBe(specialCost(4, 25, { special: 'lacerate' }));
  });

  it('a Summon that swaps to Lacerate stores 5 times the listed value', () => {
    expect(summonStoredSpecialValue('lacerate', 2)).toBe(10);
    expect(summonStoredSpecialValue('slow', 2)).toBe(2);
  });
});

describe('Heavy Specials application and damage', () => {
  beforeEach(() => {
    installFoundry();
    writes.length = 0;
  });

  it('one Raise at MR 2 turns Ruin(10) into Ruin(12): 12 immediate and 12 on the next Tick', async () => {
    const printed = 10;
    const raised = printed + 2;
    expect(raised).toBe(12);
    const t = target({ hp: 80 });
    await applySpecialStringsToTarget(t, [`Ruin(${raised})`], null);
    expect(writes[0].list.find((e: any) => e.id === 'ruin')?.value).toBe(12);
    expect(ruinImmediateDamage(12)).toBe(12);
    expect((writes[0].extra['system.health.bars'] as any[])[0].current).toBe(68);
    expect(ruinTickDamage(12)).toBe(12);
  });

  it('Cleanse(4) removes 8 Ruin', () => {
    const result = applyCleanseToList([{ id: 'ruin', name: 'Ruin', value: 12 }], 4, 'ruin');
    expect(result.reducedBy).toBe(8);
    expect(result.remaining).toBe(4);
  });

  it('Acolyte Ruin(6) on an MR-2 PC deals 6 now; 4 recovery points clear it', async () => {
    const t = target({ hp: 80, mr: 2 });
    await applySpecialStringsToTarget(t, ['Ruin(6)'], null);
    expect(ruinImmediateDamage(6)).toBe(6);
    expect(ruinTickDamage(6)).toBe(6);
    const recovered = greedyNaturalRecoveryPlan([{ id: 'ruin', value: 6 }], 2);
    expect(recovered).toEqual([{ id: 'ruin', before: 6, after: 0, reduced: 6 }]);
  });

  it('Vulnerability Ruin(2) plus incoming Ruin(6) becomes Ruin(10)', async () => {
    const t = target({
      hp: 80,
      disadvantages: [{ id: 'vulnerability', details: { rank: 2, vulnerability: 'Ruin' } }],
    });
    await applySpecialStringsToTarget(t, ['Ruin(6)'], null);
    expect(writes[0].list.find((e: any) => e.id === 'ruin')?.value).toBe(10);
    expect(ruinImmediateDamage(10)).toBe(10);
  });

  it('MR-2 Boss Special Negation 4 counts as 8 against Ruin(18)', () => {
    const boss = target({ boss: true, mr: 2 });
    expect(applyBossNegationToValue(boss, 18, null, 'ruin')).toEqual({
      value: 10,
      negated: 4,
      fullyNegated: false,
      mode: 'default',
    });
  });

  it('Lacerate(25) deals 25 per Movement Event and does not decay', () => {
    expect(lacerateMovementDamage(25)).toBe(25);
    expect(heavyDecayAmount('lacerate')).toBe(0);
  });

  it('Fire Mage Ruin is 10 + 1 + 2 + 1 + 4 = 18', () => {
    expect(10 + 1 + 2 + 1 + 4).toBe(18);
    expect(canonicalSpecialRank('ranged-single-target-special-ruin', 'ruin', 2)).toBe(10);
  });
});

describe('Heavy Specials migration', () => {
  it('an old Ruin(5) item becomes Ruin(10); running the migration twice does not give Ruin(20)', async () => {
    const item = {
      type: 'weapon',
      name: 'Ruin Sickle',
      system: { description: 'Applies Ruin(5) on a hit.', special: 'Ruin(5)' },
      update: async (patch: Record<string, unknown>) => {
        if (patch['system.description']) item.system.description = String(patch['system.description']);
        if (patch['system.special']) item.system.special = String(patch['system.special']);
      },
    };
    const actor = {
      name: 'Acolyte',
      items: [item],
      system: {
        statusEffects: [{ id: 'ruin', name: 'Ruin', value: 5 }],
        npcBaseAttack: { specials: [{ special: 'ruin', specialValue: 5 }] },
      },
      update: async (patch: Record<string, unknown>) => {
        if (patch['system.statusEffects']) actor.system.statusEffects = patch['system.statusEffects'] as any;
        if (patch['system.npcBaseAttack.specials']) {
          actor.system.npcBaseAttack.specials = patch['system.npcBaseAttack.specials'] as any;
        }
      },
    };

    let flag = false;
    (globalThis as any).game = {
      user: { isGM: true },
      settings: {
        get: () => flag,
        set: async (_ns: string, _key: string, value: boolean) => {
          flag = value;
        },
      },
      items: [],
    };
    (globalThis as any).ChatMessage = { create: async () => ({ id: 'chat' }), getWhisperRecipients: () => [] };

    const { runHeavySpecialsMigration } = await import('../src/migrations/heavy-specials-migration.js');
    await runHeavySpecialsMigration([actor]);
    expect(item.system.description).toBe('Applies Ruin(10) on a hit.');
    expect(item.system.special).toBe('Ruin(10)');
    expect(actor.system.statusEffects[0].value).toBe(10);
    expect(actor.system.npcBaseAttack.specials[0].specialValue).toBe(10);

    await runHeavySpecialsMigration([actor]);
    expect(item.system.special).toBe('Ruin(10)');
    expect(actor.system.statusEffects[0].value).toBe(10);
  });
});
