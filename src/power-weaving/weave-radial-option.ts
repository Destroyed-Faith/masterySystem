/**
 * Build RadialCombatOption entries from saved weave presets.
 */

import type { RadialCombatOption } from '../radial-menu/types.js';
import {
  collectWeaveSpecials,
  pickPrimaryWeavePart,
  validateWeavePowerItems,
} from './weave-eligibility.js';
import { readWeavePresets } from './weave-preset-storage.js';
import { isPowerWeavingEnabled } from './weave-settings.js';
import type { WeaveAttackFlags, WeavePartDescriptor } from './weave-types.js';

export type WeaveRadialMeta = {
  weavePresetId: string;
  weavePresetName: string;
  weaveParts: WeavePartDescriptor[];
  weaveStoneCost: number;
  weaveStatusSpecials: string[];
  weaveInstantSpecials: string[];
  weavePowerItemIds: string[];
};

/**
 * For each valid preset, clone the primary power's radial option and tag weave metadata.
 * Caller supplies already-built power options so range/AoE/specialOnly stay consistent.
 */
export function buildWeaveRadialOptions(
  actor: any,
  powerOptions: RadialCombatOption[],
): RadialCombatOption[] {
  if (!isPowerWeavingEnabled()) return [];
  const mr = Math.max(0, Math.floor(Number(actor?.system?.mastery?.rank ?? 0) || 0));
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
    const validation = validateWeavePowerItems(items, mr);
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
      weaveStoneCost: validation.stoneCost,
      weaveStatusSpecials: statusSpecials,
      weaveInstantSpecials: instantSpecials,
      weavePowerItemIds: validation.parts.map((p) => p.itemId),
    };

    const option: RadialCombatOption = {
      ...base,
      id: `weave:${preset.id}`,
      name: preset.name,
      description: `Weave: ${validation.parts.map((p) => p.name).join(' + ')} (${validation.stoneCost} Stones)`,
      source: 'power',
      costsAction: true,
      specialOnly: validation.parts.every((p) => !p.hasDamage) || base.specialOnly,
      tags: [...(base.tags || []), 'weave'],
    };
    (option as any).weave = meta;
    // Prefer non-special-only when a damage part exists.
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
    weaveStoneCost: meta.weaveStoneCost,
    weaveStatusSpecials: [...meta.weaveStatusSpecials],
    weaveInstantSpecials: [...meta.weaveInstantSpecials],
  };
}
