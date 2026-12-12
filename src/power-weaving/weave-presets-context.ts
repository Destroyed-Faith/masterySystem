/**
 * Character sheet panel context for weave presets.
 */

import {
  describeWeavePartFromPowerItem,
  maxWeavePartsForMasteryRank,
  validateWeavePowerItems,
} from './weave-eligibility.js';
import { readWeavePresets } from './weave-preset-storage.js';
import { isPowerWeavingEnabled } from './weave-settings.js';

export type WeavePresetRow = {
  id: string;
  name: string;
  powerNames: string;
  powerItemIds: string[];
  stoneCost: number;
  valid: boolean;
  reason: string;
};

export type WeavePresetsPanelContext = {
  enabled: boolean;
  maxParts: number;
  rows: WeavePresetRow[];
  eligibleActives: Array<{ id: string; name: string; summary: string }>;
};

export function buildWeavePresetsPanel(actor: any): WeavePresetsPanelContext {
  const enabled = isPowerWeavingEnabled();
  const mr = Math.max(
    0,
    Math.floor(Number(actor?.system?.mastery?.rank ?? actor?.system?.details?.masteryRank ?? 0) || 0),
  );
  const maxParts = maxWeavePartsForMasteryRank(mr);

  const powerItems = (Array.from(actor?.items ?? []) as any[]).filter((i: any) => i?.type === 'power');
  const eligibleActives: WeavePresetsPanelContext['eligibleActives'] = [];
  for (const item of powerItems as any[]) {
    const d = describeWeavePartFromPowerItem(item);
    if (!d) continue;
    eligibleActives.push({
      id: String(item.id),
      name: String(item.name || 'Power'),
      summary: `${d.delivery} · ${d.rangeKey} · ${d.areaKey}${d.hasDamage ? ' · dmg' : ''}`,
    });
  }
  eligibleActives.sort((a, b) => a.name.localeCompare(b.name));

  const rows: WeavePresetRow[] = [];
  for (const preset of readWeavePresets(actor)) {
    const items = preset.powerItemIds
      .map((id) => powerItems.find((i: any) => String(i.id) === id))
      .filter(Boolean);
    const validation = validateWeavePowerItems(items, mr);
    const names = items.map((i: any) => String(i?.name || '?')).join(' + ');
    rows.push({
      id: preset.id,
      name: preset.name,
      powerNames: names || preset.powerItemIds.join(', '),
      powerItemIds: [...preset.powerItemIds],
      stoneCost: validation.ok
        ? validation.stoneCost
        : Math.max(0, 2 * (preset.powerItemIds.length - 1)),
      valid: validation.ok,
      reason: validation.ok ? '' : validation.reason,
    });
  }

  return { enabled, maxParts, rows, eligibleActives };
}
