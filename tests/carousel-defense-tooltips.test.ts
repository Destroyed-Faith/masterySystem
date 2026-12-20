import { describe, expect, it } from 'vitest';
import {
  buildCarouselDefenseStatTooltips,
  formatCombatStripStatTooltip,
} from '../src/ui/combat-carousel-helpers.js';

describe('formatCombatStripStatTooltip', () => {
  it('renders heading, sources and a sum line', () => {
    const tip = formatCombatStripStatTooltip({
      heading: 'Armor',
      total: 6,
      rows: [
        { label: 'Mastery Rank', value: 3, display: '3' },
        { label: 'Armor', detail: 'Mail', value: 2, display: '2' },
        { label: 'Shield', detail: 'Buckler', value: 1, display: '1' },
      ],
    });
    expect(tip).toContain('Armor 6');
    expect(tip).toContain('• Mastery Rank: 3');
    expect(tip).toContain('• Armor (Mail): 2');
    expect(tip).toContain('= 3 +2 +1');
  });
});

describe('buildCarouselDefenseStatTooltips', () => {
  it('replaces stale passive rows with live totals and adds buffs', () => {
    const tips = buildCarouselDefenseStatTooltips({
      armorTotal: 8,
      evadeTotal: 14,
      drPct: 10,
      armorRows: [
        { label: 'Mastery Rank', value: 3, display: '3' },
        { label: 'Old Passive', detail: 'Passive', value: 1, display: '+1' },
      ],
      evadeRows: [
        { label: 'MR×4 base', value: 12, display: '12' },
        { label: 'Old Passive', detail: 'Passive', value: 2, display: '+2' },
      ],
      drRows: [
        { label: 'Ward', detail: 'Passive DR', value: 10, display: '+10%' },
        { label: 'Parry', detail: 'DR Reaction (per-hit)', value: 5, display: '+5%' },
      ],
      armorPassiveLive: 2,
      evadePassiveLive: 0,
      armorBuff: 3,
      evadeBuff: -1,
    });
    expect(tips.armorTooltip).toContain('Armor 8');
    expect(tips.armorTooltip).toContain('Passives (live): +2');
    expect(tips.armorTooltip).toContain('Active Buff (incl. auras): +3');
    expect(tips.armorTooltip).not.toContain('Old Passive');
    expect(tips.evadeTooltip).toContain('Active Buff (incl. auras): -1');
    expect(tips.drTooltip).toContain('DR 10%');
    expect(tips.drTooltip).toContain('Ward');
    expect(tips.drTooltip).not.toContain('Parry');
    expect(tips.drTooltip).toContain('damage dialog');
  });
});
