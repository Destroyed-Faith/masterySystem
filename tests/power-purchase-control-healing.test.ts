import { describe, expect, it } from 'vitest';
import { filterCatalog, getVisibleSpecialOptions } from '../src/utils/power-catalog';
import { ACTIVE_UI_EFFECT_LABELS, activeMatchesUiEffect } from '../src/utils/power-purchase-ui-filters';

describe('Add Power: Control and Healing & Cleanse', () => {
  it('Control lists Push / Pull, Mental Control and every Root Active', () => {
    const control = filterCatalog({ category: 'active', uiEffect: 'control' });
    const ids = new Set(control.map((e) => e.templateId));
    expect(ids.has('active-melee-control-push-pull')).toBe(true);
    expect(ids.has('active-ranged-control-push-pull')).toBe(true);
    expect(ids.has('active-mental-control')).toBe(true);
    const roots = control.filter((e) => e.chosenSpecial?.key === 'root');
    expect(roots.length).toBeGreaterThanOrEqual(4); // melee/ranged single target + AoE
    // No other Special sneaks into Control.
    expect(control.filter((e) => e.chosenSpecial && e.chosenSpecial.key !== 'root')).toEqual([]);
    const specials = getVisibleSpecialOptions({ category: 'active', uiEffect: 'control' }).map((o) => o.key);
    expect(specials).toEqual(expect.arrayContaining(['push', 'pull', 'root']));
  });

  it('Root stays under Special too', () => {
    const special = filterCatalog({ category: 'active', uiEffect: 'special' });
    expect(special.some((e) => e.chosenSpecial?.key === 'root')).toBe(true);
  });

  it('Cleanse is listed under Healing & Cleanse (old "cleanse" key still works)', () => {
    expect(ACTIVE_UI_EFFECT_LABELS.healing).toBe('Healing & Cleanse');
    const heal = new Set(filterCatalog({ category: 'active', uiEffect: 'healing' }).map((e) => e.templateId));
    for (const id of [
      'active-melee-single-cleanse',
      'active-ranged-single-cleanse',
      'active-melee-aoe-cleanse',
      'active-ranged-aoe-cleanse',
      'active-melee-health-level-heal',
      'active-ranged-aoe-restoration',
    ]) {
      expect(heal.has(id)).toBe(true);
    }
    expect(activeMatchesUiEffect('active-melee-single-cleanse', 'cleanse')).toBe(true);
  });
});
