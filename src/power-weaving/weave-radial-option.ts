/**
 * Build RadialCombatOption entries from saved weave presets when Power Weaving is active.
 */

import type { RadialCombatOption } from '../radial-menu/types.js';
import { getStoneAreaBonusMeters } from '../combat/action-economy.js';
import {
  actorHasEquippedSpellFocus,
  collectWeaveSpecials,
  describeMartialStandardAttackPart,
  describeSpellStandardAttackPart,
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
  opts?: { idSuffix?: string; tags?: string[] },
): RadialCombatOption {
  const range = rangeMetersFromPart(std);
  const isMelee = std.rangeKey === 'melee' || std.rangeKey === 'touch';
  const isSpell = std.delivery === 'spell';
  const suffix = opts?.idSuffix || (isSpell ? 'spell' : 'martial');
  const option: RadialCombatOption = {
    id: `standard-attack:${suffix}:${actor?.id || 'actor'}`,
    name: isSpell ? 'Standard Spell Attack' : 'Standard Attack',
    description: isSpell
      ? 'Standard Spell Attack — Base TN 4, Spell Focus Damage, no Power Damage Dice. Costs 1 Attack Action.'
      : 'Standard Attack — equipped weapon, Artifact weapon, or Unarmed. No Power Damage Dice. Costs 1 Attack Action.',
    slot: 'attack',
    source: 'power',
    range,
    rangeMeters: range,
    meleeReachMeters: isMelee ? range : undefined,
    costsAction: true,
    specialOnly: false,
    ignoreWeaponDamage: false,
    tags: ['standard-attack', ...(opts?.tags || [])],
  };
  // Same damage path as the Weave Standard Attack part (no Power Dice).
  const meta: WeaveRadialMeta = {
    weavePresetId: '',
    weavePresetName: option.name,
    weaveParts: [std],
    weaveStoneCost: 0,
    weaveStatusSpecials: [],
    weaveInstantSpecials: [],
    weavePowerItemIds: [STANDARD_ATTACK_PART_ID],
    weaveMaxParts: 1,
    weaveTier: 0,
    weaveUsesStandardAttackDamage: true,
    weaveDelivery: std.delivery,
    weaveNeedsAttackRoll: true,
  };
  (option as any).weave = meta;
  return option;
}

/**
 * Free universal Standard Attack options (SoT p. 186) — no learned Power required.
 * Always Martial (weapon / Unarmed). Standard Spell Attack when a Spell Focus is equipped.
 * Same damage / Raise path as {@link STANDARD_ATTACK_PART_ID} in Power Weaving.
 */
export function buildStandardAttackRadialOptions(actor: any): RadialCombatOption[] {
  if (!actor || String(actor.type || '') === 'npc') return [];
  const martial = buildSyntheticStandardAttackOption(
    actor,
    describeMartialStandardAttackPart(actor),
    { idSuffix: 'martial' },
  );
  // Apply Reach / stone reach so melee Standard Attack matches Power attacks.
  if (martial.meleeReachMeters != null) {
    const stoneReach = getStoneAreaBonusMeters(actor, 'reach');
    const innate = readWeaponReachBonusMeters(actor);
    martial.meleeReachMeters = Math.max(2, 2 + innate + stoneReach);
    martial.range = martial.meleeReachMeters;
    martial.rangeMeters = martial.meleeReachMeters;
  }
  const out: RadialCombatOption[] = [martial];
  if (actorHasEquippedSpellFocus(actor)) {
    out.push(
      buildSyntheticStandardAttackOption(actor, describeSpellStandardAttackPart(), {
        idSuffix: 'spell',
      }),
    );
  }
  return out;
}

/** Reach(+X m) on the equipped martial weapon, if any. */
function readWeaponReachBonusMeters(actor: any): number {
  const items: any[] = actor?.items ? Array.from(actor.items) : [];
  const weapon =
    items.find(
      (it) =>
        it?.type === 'weapon' &&
        it?.system?.equipped === true &&
        String(it?.system?.weaponType || '') !== 'spellFocus',
    ) ?? null;
  if (!weapon) return 0;
  const innate: unknown[] = Array.isArray(weapon.system?.innateAbilities)
    ? weapon.system.innateAbilities
    : [];
  for (const a of innate) {
    const m = String(a).match(/reach\s*\(\s*\+?\s*(\d+)\s*m?\s*\)/i);
    if (m) return Math.max(0, Math.floor(Number(m[1]) || 0));
  }
  return 0;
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
      const stdPart =
        validation.parts.find((p) => p.kind === 'standardAttack') ??
        describeStandardAttackPart(actor);
      base = buildSyntheticStandardAttackOption(actor, stdPart, {
        idSuffix: 'weave-carrier',
        tags: ['weave-carrier'],
      });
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
  // Free Standard Attack attaches a slim damage hint under `.weave` but is not a Power Weave.
  const tags = option?.tags || [];
  if (tags.includes('standard-attack') && !tags.includes('weave')) return null;
  return w as WeaveRadialMeta;
}

/** Equipment-damage Standard Attack (martial or spell) — no Power Dice, no Weave required. */
export function isStandaloneStandardAttackOption(
  option: RadialCombatOption | null | undefined,
): boolean {
  const tags = option?.tags || [];
  return tags.includes('standard-attack') && !tags.includes('weave');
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
