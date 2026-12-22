/**
 * Rule change 2026-12-21: Passive: Maximization and Active Buff: Maximization are
 * removed. Maximization is only the Vitality Stone Ability, Premium (2 / 6 / 12 / 20),
 * once per combat. Owned items of the removed templates stay untouched and inert.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  isPremiumStonePower,
  stonePowerRankCost,
  STONE_POWERS,
} from '../src/stones/stone-powers.js';
import {
  listAvailableMaximizationSources,
  maximizationSourcePickerMode,
  remainingMaximizations,
  spendMaximization,
} from '../src/stones/stone-combat-effects.js';
import {
  isRetiredMaximizationPower,
  listRetiredMaximizationPowers,
  retiredMaximizationNoticeHtml,
} from '../src/utils/retired-maximization-powers.js';
import { FINAL_ACTIVE_BUFF_TEMPLATE_IDS, findTemplateById } from '../src/utils/power-catalog.js';
import { PASSIVE_SELECTION_GROUPS } from '../src/utils/passive-selection-groups.js';

const ROOT = join(__dirname, '..');

function flagActor(flags: Record<string, unknown>) {
  const store: Record<string, unknown> = { ...flags };
  return {
    id: 'A1',
    uuid: 'Actor.A1',
    isToken: false,
    flags: { 'mastery-system': store },
    getFlag: (_scope: string, key: string) => store[key],
    setFlag: async (_scope: string, key: string, value: unknown) => {
      store[key] = value;
    },
    store,
  };
}

describe('Vitality Maximization is a Premium Stone Ability', () => {
  it('costs 2 / 4 / 6 / 8 per Tier (2 / 6 / 12 / 20 total)', () => {
    expect(isPremiumStonePower('vitality.damageMaximization')).toBe(true);
    expect(STONE_POWERS['vitality.damageMaximization'].premium).toBe(true);
    const costs = [1, 2, 3, 4].map((r) => stonePowerRankCost('vitality.damageMaximization', r));
    expect(costs).toEqual([2, 4, 6, 8]);
    expect(costs.reduce((a, b) => a + b, 0)).toBe(20);
  });

  it('stays once per combat', () => {
    expect(STONE_POWERS['vitality.damageMaximization'].oncePerCombat).toBe(true);
  });
});

describe('only the Vitality Stone pool can be spent', () => {
  const g = globalThis as any;
  let prevGame: unknown;
  beforeEach(() => {
    prevGame = g.game;
    g.game = { combat: { id: 'C1', round: 2 } };
  });
  afterEach(() => {
    g.game = prevGame;
  });

  it('ignores a leftover Passive Maximization flag', () => {
    const actor = flagActor({
      passiveMaximizationCharges: { combatId: 'C1', granted: 2, remaining: 2 },
    });
    expect(remainingMaximizations(actor)).toBe(0);
    expect(listAvailableMaximizationSources(actor)).toEqual([]);
  });

  it('lists and spends the stone pool, also when a card names an old source', async () => {
    const actor = flagActor({
      damageMaximization: { combatId: 'C1', uses: 2, remaining: 2, used: true },
      passiveMaximizationCharges: { combatId: 'C1', granted: 3, remaining: 3 },
    });
    const sources = listAvailableMaximizationSources(actor);
    expect(sources.map((s) => s.source)).toEqual(['stone']);
    expect(maximizationSourcePickerMode(sources.length)).toBe('hint');
    expect(await spendMaximization(actor, 'passive')).toBe(true);
    expect(remainingMaximizations(actor)).toBe(1);
    expect(await spendMaximization(actor)).toBe(true);
    expect(await spendMaximization(actor)).toBe(false);
    expect((actor.store.passiveMaximizationCharges as any).remaining).toBe(3);
  });
});

describe('removed templates', () => {
  it('are gone from the catalogue and the Passive groups', () => {
    expect(findTemplateById('passive-maximization')).toBeFalsy();
    expect(findTemplateById('ab-maximization')).toBeFalsy();
    expect(FINAL_ACTIVE_BUFF_TEMPLATE_IDS).not.toContain('ab-maximization');
    expect(Object.values(PASSIVE_SELECTION_GROUPS).flat()).not.toContain('passive-maximization');
  });

  it('owned items are recognised and listed for the GM, nothing else', () => {
    const passive = { type: 'power', name: 'Passive: Maximization', system: { templateId: 'passive-maximization' } };
    const buff = { type: 'power', name: 'Active Buff: Maximization', system: { templateId: 'ab-maximization' } };
    const other = { type: 'power', name: 'Passive: Critical', system: { templateId: 'passive-critical' } };
    expect(isRetiredMaximizationPower(passive)).toBe(true);
    expect(isRetiredMaximizationPower(buff)).toBe(true);
    expect(isRetiredMaximizationPower(other)).toBe(false);
    expect(isRetiredMaximizationPower({ type: 'weapon', system: { templateId: 'ab-maximization' } })).toBe(false);

    const actors = [
      { name: 'Lyra <Hunter>', items: { contents: [passive, other] } },
      { name: 'Borin', items: [buff] },
      { name: 'Empty', items: [] },
    ];
    const list = listRetiredMaximizationPowers(actors);
    expect(list).toEqual([
      { actorName: 'Lyra <Hunter>', itemName: 'Passive: Maximization', templateId: 'passive-maximization' },
      { actorName: 'Borin', itemName: 'Active Buff: Maximization', templateId: 'ab-maximization' },
    ]);
    const html = retiredMaximizationNoticeHtml(list);
    expect(html).toContain('Lyra &lt;Hunter&gt;');
    expect(html).toContain('2 / 6 / 12 / 20');
  });
});

describe('rulebook and Compendium', () => {
  const rules = readFileSync(join(ROOT, 'Destroyed_Faith_Regelwerk_Homebrewery.txt'), 'utf8');
  const compendium = readFileSync(join(ROOT, 'Destroyed_Faith_Power_Compendium_Homebrewery.txt'), 'utf8');

  it('lists Maximization as Premium with 2 / 6 / 12 / 20 Stones', () => {
    expect(rules).toMatch(/Premium Stone Abilities\*\*: \*\*[^*]*Maximization/);
    expect(rules).toMatch(/\*\*Maximization:\*\* A \*\*Premium Stone Ability\*\*[^\n]*Pay \*\*2 \/ 6 \/ 12 \/ 20 Stones\*\*/);
    expect(rules).not.toMatch(/Passive:\s*Maximization/);
    expect(rules).toMatch(/28-Passive catalogue/);
  });

  it('has no Passive or Active Buff Maximization entry', () => {
    expect(compendium).not.toMatch(/passive-maximization|active-buff-maximization/);
    expect(compendium).not.toMatch(/Passive: Maximization|Active Buff: Maximization/);
  });
});
