/**
 * Build RadialCombatOption entries from saved weave presets when Power Weaving is active.
 */

import type { RadialCombatOption } from '../radial-menu/types.js';
import {
  collectWeaveSpecials,
  describeStandardAttackPart,
  pickPrimaryWeavePart,
  STANDARD_ATTACK_PART_ID,
  validateWeavePartIds,
  weaveNeedsAttackRoll,
} from './weave-eligibility.js';
import { readWeavePresets } from './weave-preset-storage.js';
import { isPowerWeavingEnabled } from './weave-settings.js';
import { readPowerWeavingRound } from './weave-round-state.js';
import type { WeaveAttackFlags, WeaveDelivery, WeavePartDescriptor } from './weave-types.js';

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
  weaveUsesStandardAttackDamage: boolean;
  weaveDelivery: WeaveDelivery;
  /** False when every part is Support-style (no Attack/Casting Roll). */
  weaveNeedsAttackRoll: boolean;
};

function rangeMetersFromPart(part: WeavePartDescriptor): number {
  if (part.rangeKey === 'melee' || part.rangeKey === 'touch') return 2;
  if (part.rangeKey === 'self') return 0;
  const n = Number(part.rangeKey);
  return Number.isFinite(n) && n > 0 ? n : 8;
}

function buildSyntheticStandardAttackOption(
  actor: any,
  std: WeavePartDescriptor,
): RadialCombatOption {
  const range = rangeMetersFromPart(std);
  const isMelee = std.rangeKey === 'melee' || std.rangeKey === 'touch';
  return {
    id: `standard-attack:${actor?.id || 'actor'}`,
    name: 'Standard Attack',
    description:
      std.delivery === 'spell'
        ? 'Standard Spell Attack (Base TN 4, Spell Focus Damage).'
        : 'Standard Attack (Weapon / Unarmed Damage).',
    slot: 'attack',
    source: 'power',
    range,
    rangeMeters: range,
    meleeReachMeters: isMelee ? range : undefined,
    costsAction: true,
    specialOnly: false,
    ignoreWeaponDamage: false,
    tags: ['standard-attack', 'weave-carrier'],
  };
}

/**
 * For each valid preset that fits the paid tier, clone the primary power's radial option
 * (or a synthetic Standard Attack option when that is the Damage part).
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
    const validation = validateWeavePartIds(actor, preset.powerItemIds, live.maxParts);
    if (!validation.ok) continue;
    const primary = pickPrimaryWeavePart(validation.parts);
    if (!primary) continue;

    const usesStd = primary.kind === 'standardAttack';
    let base: RadialCombatOption | null = null;
    if (!usesStd) {
      base = byId.get(primary.itemId) ?? null;
    }
    if (!base) {
      for (const p of validation.parts) {
        if (p.kind !== 'power') continue;
        const cand = byId.get(p.itemId);
        if (cand) {
          base = cand;
          break;
        }
      }
    }
    if (!base && usesStd) {
      base = buildSyntheticStandardAttackOption(
        actor,
        validation.parts.find((p) => p.kind === 'standardAttack') ??
          describeStandardAttackPart(actor),
      );
    }
    if (!base) continue;

    const { statusSpecials, instantSpecials } = collectWeaveSpecials(validation.parts);
    const delivery = validation.parts[0]!.delivery;
    const needsRoll = weaveNeedsAttackRoll(validation.parts);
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
      weaveUsesStandardAttackDamage: usesStd,
      weaveDelivery: delivery,
      weaveNeedsAttackRoll: needsRoll,
    };

    const option: RadialCombatOption = {
      ...base,
      id: `weave:${preset.id}`,
      name: preset.name,
      description: `Weave (T${live.tier}): ${validation.parts.map((p) => p.name).join(' + ')}`,
      source: 'power',
      costsAction: true,
      specialOnly: validation.parts.every((p) => !p.hasDamage) || (!usesStd && base.specialOnly),
      tags: [...(base.tags || []), 'weave', ...(needsRoll ? [] : ['weave-support'])],
    };
    (option as any).weave = meta;
    if (!needsRoll) {
      option.defaultTargetGroup = 'ally';
      option.allowManualTargetSelection = true;
      // Prefer heal profile when any heal part exists; else cleanse; else heal (ally UX).
      const partItems = validation.parts
        .filter((p) => p.kind === 'power')
        .map(
          (p) =>
            actor.items?.get?.(p.itemId) ??
            Array.from(actor.items || []).find((i: any) => String(i.id) === p.itemId),
        )
        .filter(Boolean);
      const anyHeal = partItems.some((it: any) => {
        const tid = String(it?.system?.templateId || '');
        const sub = String(it?.system?.subfamily || '');
        return /heal|restor/i.test(tid) || /support-heal/i.test(sub);
      });
      const anyCleanse = partItems.some((it: any) => {
        const tid = String(it?.system?.templateId || '');
        const sub = String(it?.system?.subfamily || '');
        return /cleanse/i.test(tid) || /support-cleanse/i.test(sub);
      });
      option.aoePlacementProfile = anyHeal ? 'heal' : anyCleanse ? 'cleanse' : 'heal';
    }
    if (validation.parts.some((p) => p.hasDamage)) {
      option.specialOnly = false;
      option.ignoreWeaponDamage = usesStd
        ? false
        : delivery === 'spell'
          ? true
          : base.ignoreWeaponDamage;
    }
    if (usesStd) {
      const std =
        validation.parts.find((p) => p.kind === 'standardAttack') ??
        describeStandardAttackPart(actor);
      option.range = rangeMetersFromPart(std);
      option.rangeMeters = option.range;
      if (std.rangeKey === 'melee' || std.rangeKey === 'touch') {
        option.meleeReachMeters = option.range;
      }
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
    weaveUsesStandardAttackDamage: meta.weaveUsesStandardAttackDamage === true,
    weaveDelivery: meta.weaveDelivery,
  };
}

/** True when this radial option is a Support-only weave (no Attack/Casting Roll). */
export function isWeaveSupportOption(option: RadialCombatOption | null | undefined): boolean {
  const meta = weaveMetaFromOption(option);
  if (!meta) return false;
  return meta.weaveNeedsAttackRoll === false;
}

export { STANDARD_ATTACK_PART_ID };
