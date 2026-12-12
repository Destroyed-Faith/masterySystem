/**
 * Build RadialCombatOption entries from saved weave presets when Power Weaving is active.
 */

import type { RadialCombatOption } from '../radial-menu/types.js';
import {
  collectWeaveSpecials,
  pickPrimaryWeavePart,
  validateWeavePowerItems,
} from './weave-eligibility.js';
import { readWeavePresets } from './weave-preset-storage.js';
import { isPowerWeavingEnabled } from './weave-settings.js';
import { readPowerWeavingRound } from './weave-round-state.js';
import type { WeaveAttackFlags, WeavePartDescriptor } from './weave-types.js';

export type WeaveRadialMeta = {
  weavePresetId: string;
  weavePresetName: string;
  weaveParts: WeavePartDescriptor[];
  weaveStoneCost: number;
  weaveStatusSpecials: string[];
  weaveInstantSpecials: string[];
  weavePowerItemIds: string[];
  weaveMaxParts: number;
  weaveTier: number;
};

/**
 * For each valid preset that fits the paid tier, clone the primary power's radial option.
 */
export function buildWeaveRadialOptions(
  actor: any,
  powerOptions: RadialCombatOption[],
): RadialCombatOption[] {
  if (!isPowerWeavingEnabled()) return [];
  const live = readPowerWeavingRound(actor);
  if (!live.available) return [];

  const byId = new Map<string, RadialCombatOption>();
  for (const opt of powerOptions) {
    const id = String(opt.item?.id || '');
    if (id) byId.set(id, opt);
  }

  const out: RadialCombatOption[] = [];
  for (const preset of readWeavePresets(actor)) {
    const items = preset.powerItemIds
      .map((id) => actor.items?.get?.(id) ?? Array.from(actor.items || []).find((i: any) => String(i.id) === id))
      .filter(Boolean);
    const validation = validateWeavePowerItems(items, live.maxParts);
    if (!validation.ok) continue;
    const primary = pickPrimaryWeavePart(validation.parts);
    if (!primary) continue;
    const base = byId.get(primary.itemId);
    if (!base) continue;

    const { statusSpecials, instantSpecials } = collectWeaveSpecials(validation.parts);
    const meta: WeaveRadialMeta = {
      weavePresetId: preset.id,
      weavePresetName: preset.name,
      weaveParts: validation.parts,
      weaveStoneCost: 0,
      weaveStatusSpecials: statusSpecials,
      weaveInstantSpecials: instantSpecials,
      weavePowerItemIds: validation.parts.map((p) => p.itemId),
      weaveMaxParts: live.maxParts,
      weaveTier: live.tier,
    };

    const option: RadialCombatOption = {
      ...base,
      id: `weave:${preset.id}`,
      name: preset.name,
      description: `Weave (T${live.tier}): ${validation.parts.map((p) => p.name).join(' + ')}`,
      source: 'power',
      costsAction: true,
      specialOnly: validation.parts.every((p) => !p.hasDamage) || base.specialOnly,
      tags: [...(base.tags || []), 'weave'],
    };
    (option as any).weave = meta;
    if (validation.parts.some((p) => p.hasDamage)) {
      option.specialOnly = false;
      option.ignoreWeaponDamage = base.ignoreWeaponDamage;
    }
    out.push(option);
  }
  return out;
}

export function weaveMetaFromOption(option: RadialCombatOption | null | undefined): WeaveRadialMeta | null {
  const w = (option as any)?.weave;
  if (!w || !Array.isArray(w.weavePowerItemIds)) return null;
  return w as WeaveRadialMeta;
}

export function weaveFlagsFromMeta(meta: WeaveRadialMeta): WeaveAttackFlags {
  return {
    weave: true,
    weavePresetId: meta.weavePresetId,
    weavePresetName: meta.weavePresetName,
    weavePowerItemIds: [...meta.weavePowerItemIds],
    weaveStoneCost: 0,
    weaveStatusSpecials: [...meta.weaveStatusSpecials],
    weaveInstantSpecials: [...meta.weaveInstantSpecials],
  };
}
