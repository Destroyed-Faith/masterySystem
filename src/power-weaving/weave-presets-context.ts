/**
 * Character sheet panel context for weave presets.
 */

import {
  describeWeavePartFromPowerItem,
  validateWeavePowerItems,
} from './weave-eligibility.js';
import { readWeavePresets } from './weave-preset-storage.js';
import { isPowerWeavingEnabled } from './weave-settings.js';
import { readPowerWeavingRound } from './weave-round-state.js';

export type WeavePresetRow = {
  id: string;
  name: string;
  powerNames: string;
  powerItemIds: string[];
  partCount: number;
  valid: boolean;
  reason: string;
};

export type WeavePresetsPanelContext = {
  enabled: boolean;
  /** Structural max for saved presets (Tier 4). */
  maxParts: number;
  /** Live combat allowance when Power Weaving is paid. */
  activeMaxParts: number;
  activeTierLabel: string;
  rows: WeavePresetRow[];
  eligibleActives: Array<{ id: string; name: string; summary: string }>;
};

export function buildWeavePresetsPanel(actor: any): WeavePresetsPanelContext {
  const enabled = isPowerWeavingEnabled();
  const maxParts = 4;
  const live = readPowerWeavingRound(actor);
  const activeMaxParts = live.available ? live.maxParts : 0;
  const activeTierLabel = live.available
    ? live.allAttacks
      ? `Active Tier ${live.tier}: every attack · up to ${live.maxParts} Powers`
      : `Active Tier ${live.tier}: 1 attack · up to ${live.maxParts} Powers (${live.charges} left)`
    : 'Pay Power Weaving in Preparation to weave this Round';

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
    // Presets may be saved up to Tier-4 size; combat checks the paid tier.
    const validation = validateWeavePowerItems(items, maxParts);
    const names = items.map((i: any) => String(i?.name || '?')).join(' + ');
    rows.push({
      id: preset.id,
      name: preset.name,
      powerNames: names || preset.powerItemIds.join(', '),
      powerItemIds: [...preset.powerItemIds],
      partCount: preset.powerItemIds.length,
      valid: validation.ok,
      reason: validation.ok ? '' : validation.reason,
    });
  }

  return {
    enabled,
    maxParts,
    activeMaxParts,
    activeTierLabel,
    rows,
    eligibleActives,
  };
}
