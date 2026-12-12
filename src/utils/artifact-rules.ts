/**
 * Artifact Rules — canonical reference for the new Artifact spec.
 *
 * Sources: `D:\DestroyedFaith\Powers\Artefacts.md` and the Player's Guide
 * "Artifacts" / "Echo Artifacts" sections.
 *
 * This module is the single source of truth for:
 *   • The 7 canonical Equipment Slots.
 *   • Per-Slot Base Value limits (1–2 depending on slot).
 *   • Attributes allowed for Stone Functions (all 7, on every slot).
 *   • Slot Power Access (any Power/Stone Function; Passive Reinforcement → Ring/Amulet).
 *   • Artifact rank function budgets (Artifact / Relic / Divinity).
 *   • Artifact Level Stage mapping (Basic / Improved / Greater / Ultimate).
 *   • Default Power Level per Stage (PL 4 / 10 / 16).
 *   • All baseline scaling tables: weapon damage, thrown range, weapon
 *     specials, body armor bonus, no-armor evade, head minor armor,
 *     feet evade / movement, minor movement (Base Value B), passive
 *     reinforcement, save/ward support, stone function scaling, and so on.
 *
 * Everything in this file is pure data + pure helpers — no Foundry types,
 * no DOM, no item mutation. It is consumed by:
 *   • `src/utils/artifact-actor-rules.ts` (capacity / binding)
 *   • `src/artifacts/node-editor.ts` (builder UI constraints)
 *   • `src/artifacts/artifact-evolution-dialog.ts` (player progression)
 *   • `src/utils/echos/*` (echo-artifact authoring)
 *   • `src/documents/actor.ts` (combat-side base-value aggregation)
 */

import { deriveArtifactWeaponDamage } from './artifact-base-derive.js';
import type { ArtifactProgressionPick, ArtifactSlotKey } from '../types/item.js';

// ----------------------------------------------------------------------
// Canonical Equipment Slots
// ----------------------------------------------------------------------

/** The seven Equipment Slots defined by the new Artifact spec. */
export const ARTIFACT_SLOT_KEYS = [
  'mainHand',
  'offHand',
  'bothHands',
  'body',
  'head',
  'feet',
  'amulet',
  'ring',
] as const;

export type ArtifactSlot = (typeof ARTIFACT_SLOT_KEYS)[number];

/** Display label for each artifact slot. */
export const ARTIFACT_SLOT_LABELS: Record<ArtifactSlot, string> = {
  mainHand: 'Main Hand',
  offHand: 'Off Hand',
  bothHands: 'Both Hands (Main + Off)',
  body: 'Body',
  head: 'Head',
  feet: 'Feet',
  amulet: 'Amulet',
  ring: 'Ring',
};

/**
 * Map the canonical artifact slot key onto the legacy paperdoll slot key
 * (`src/utils/equip-slots.ts`). A two-handed artifact occupies two slots
 * (returns both keys).
 */
export const ARTIFACT_SLOT_TO_PAPERDOLL: Record<ArtifactSlot, string[]> = {
  mainHand: ['mainhand'],
  offHand: ['offhand'],
  bothHands: ['mainhand', 'offhand'],
  body: ['body'],
  head: ['head'],
  feet: ['feet'],
  amulet: ['amulet'],
  ring: ['ring'],
};

/**
 * Inverse map — used by migrations to derive a canonical slot from
 * paperdoll keys. Accepts both the new canonical paperdoll keys AND
 * legacy keys (`helmet`, `chest`, `boot`, `necklace`, `ring1`, `ring2`)
 * for backward compatibility.
 */
export const PAPERDOLL_TO_ARTIFACT_SLOT: Record<string, ArtifactSlot> = {
  mainhand: 'mainHand',
  offhand: 'offHand',
  body: 'body',
  head: 'head',
  feet: 'feet',
  amulet: 'amulet',
  ring: 'ring',
  chest: 'body',
  helmet: 'head',
  boot: 'feet',
  necklace: 'amulet',
  ring1: 'ring',
  ring2: 'ring',
};

// ----------------------------------------------------------------------
// Base Profile (Hand Artifacts + Body Robe etc.)
// ----------------------------------------------------------------------

/**
 * The Base Profile of an artifact — what physical category it falls into.
 * Hand Artifacts have only three legal profiles per spec; other slots
 * use a single profile that matches the slot.
 */
export type ArtifactBaseProfile =
  | 'oneHandedWeapon'
  | 'oneHandedWeaponRanged'
  | 'twoHandedWeapon'
  | 'twoHandedWeaponRanged'
  | 'shield'
  | 'bodyArmor'
  | 'noArmorBody'
  | 'robe'
  | 'headArmor'
  | 'feet'
  | 'amulet'
  | 'ring'
  | 'lantern'
  | 'custom';

/** Display label for each Base Profile. */
export const BASE_PROFILE_LABELS: Record<ArtifactBaseProfile, string> = {
  oneHandedWeapon: 'One-Handed Melee Weapon',
  oneHandedWeaponRanged: 'One-Handed Ranged Weapon',
  twoHandedWeapon: 'Two-Handed Melee Weapon',
  twoHandedWeaponRanged: 'Two-Handed Ranged Weapon',
  shield: 'Shield',
  bodyArmor: 'Body Armor',
  noArmorBody: 'No-Armor Body (Evade)',
  robe: 'Robe',
  headArmor: 'Head Armor / Helm',
  feet: 'Feet',
  amulet: 'Amulet',
  ring: 'Ring',
  lantern: 'Lantern / Stone Battery',
  custom: 'Custom',
};

/** Profiles allowed for each canonical slot. */
export const BASE_PROFILES_BY_SLOT: Record<ArtifactSlot, ArtifactBaseProfile[]> = {
  mainHand: ['oneHandedWeapon', 'oneHandedWeaponRanged', 'shield'],
  offHand: ['oneHandedWeapon', 'oneHandedWeaponRanged', 'shield'],
  bothHands: ['twoHandedWeapon', 'twoHandedWeaponRanged'],
  body: ['bodyArmor', 'noArmorBody', 'robe'],
  head: ['headArmor'],
  feet: ['feet'],
  amulet: ['amulet'],
  ring: ['ring'],
};

/** Does this Base Profile occupy two hand slots (i.e. Main + Off)? */
export function isTwoHandedProfile(profile: ArtifactBaseProfile): boolean {
  return profile === 'twoHandedWeapon' || profile === 'twoHandedWeaponRanged';
}

/**
 * Weapon basics (melee/ranged + hand count) implied by a weapon Base Profile.
 * Returns null for non-weapon profiles. The Base Profile is the single source
 * of truth that drives the weapon's `weaponType`/`hands` (and, downstream, the
 * range shown on the printable sheet and in the combat radial menu).
 */
export function weaponBasicsForProfile(
  profile: ArtifactBaseProfile | string,
): { weaponType: 'melee' | 'ranged'; hands: number } | null {
  switch (profile) {
    case 'oneHandedWeapon':
      return { weaponType: 'melee', hands: 1 };
    case 'oneHandedWeaponRanged':
      return { weaponType: 'ranged', hands: 1 };
    case 'twoHandedWeapon':
      return { weaponType: 'melee', hands: 2 };
    case 'twoHandedWeaponRanged':
      return { weaponType: 'ranged', hands: 2 };
    default:
      return null;
  }
}

/** Parse a weapon range string to metres; null when there is no real metre value. */
export function parseArtifactWeaponRangeMeters(raw: unknown): number | null {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'self' || s === 'touch' || s === 'melee') return 0;
  const m = s.match(/(\d+(?:\.\d+)?)\s*m\b/);
  return m ? parseFloat(m[1]) : null;
}

/** Effective melee/ranged kind — `baseProfile` wins over stored `weaponType`. */
export function resolveArtifactWeaponKind(
  aw: { weaponType?: string } | null | undefined,
  baseProfile?: string | null,
): 'melee' | 'ranged' {
  const fromProfile = baseProfile ? weaponBasicsForProfile(baseProfile) : null;
  if (fromProfile) return fromProfile.weaponType;
  return aw?.weaponType === 'ranged' ? 'ranged' : 'melee';
}

function artifactWeaponHasReach(aw: {
  innateAbilities?: unknown;
  specials?: unknown;
} | null | undefined): boolean {
  const innate = Array.isArray(aw?.innateAbilities) ? aw!.innateAbilities : [];
  const specials = Array.isArray(aw?.specials) ? aw!.specials : [];
  const tags = [
    ...innate.map((t) => String(t)),
    ...specials.map((s: any) => String(s?.specialId ?? s?.key ?? s)),
  ];
  return tags.some((t) => /reach/i.test(t));
}

/**
 * Unified weapon range for display (print sheet, item info) and combat.
 *   • Melee: 1 m, or 2 m with Reach.
 *   • Ranged: authored metre value if it parses, else 24 m base.
 * Junk per-level tables like "1,2,3,4,5,6,7,8" have no `m` suffix → 24 m.
 */
export function formatArtifactWeaponRangeDisplay(
  aw: {
    weaponType?: string;
    range?: unknown;
    innateAbilities?: unknown;
    specials?: unknown;
  } | null | undefined,
  baseProfile?: string | null,
): { kind: 'melee' | 'ranged'; label: string; meters: number } {
  const kind = resolveArtifactWeaponKind(aw, baseProfile);
  if (kind === 'melee') {
    const meters = artifactWeaponHasReach(aw) ? 2 : 1;
    return { kind, label: `${meters} m`, meters };
  }
  const parsed = parseArtifactWeaponRangeMeters(aw?.range);
  const meters = parsed != null && parsed > 0 ? parsed : 24;
  return { kind, label: `${meters} m`, meters };
}

// ----------------------------------------------------------------------
// Spell Focus (weapon-slot Base Value that boosts Spell damage, not weapon)
// ----------------------------------------------------------------------

/** Parse the leading d8 dice count from a value like "+5d8", "5d8", 5. */
export function parseSpellFocusDice(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.floor(value));
  }
  if (typeof value === 'string') {
    const m = value.match(/(\d+)\s*d\s*8/i) || value.match(/-?\d+/);
    if (m) {
      const n = Number(m[1] ?? m[0]);
      if (Number.isFinite(n)) return Math.max(0, Math.floor(n));
    }
  }
  return 0;
}

/**
 * True when a Base Value row is Spell Focus — including legacy Staff of the Dark
 * rows that were baked as `minorFeature` + "Spell Focus Bonus" + "+Nd8".
 */
export function baseValueIsSpellFocus(bv: { type?: unknown; label?: unknown; value?: unknown } | null | undefined): boolean {
  if (!bv) return false;
  if (String(bv.type || '') === 'spellFocus') return true;
  if (String(bv.type || '') !== 'minorFeature') return false;
  if (!/spell\s*focus/i.test(String(bv.label ?? ''))) return false;
  return parseSpellFocusDice(bv.value) > 0;
}

/**
 * True when an artifact's `system` carries a Spell Focus Base Value. Such a
 * weapon adds its dice to Spell damage instead of dealing normal weapon damage.
 */
export function artifactSystemHasSpellFocus(system: any): boolean {
  const bvs = Array.isArray(system?.baseValues) ? system.baseValues : [];
  return bvs.some((bv: any) => baseValueIsSpellFocus(bv));
}

/** Total Spell Focus bonus dice (d8) authored on an artifact `system`. */
export function spellFocusDiceFromSystem(system: any): number {
  const bvs = Array.isArray(system?.baseValues) ? system.baseValues : [];
  let dice = 0;
  for (const bv of bvs) {
    if (baseValueIsSpellFocus(bv)) dice += parseSpellFocusDice(bv?.value);
  }
  return dice;
}

/**
 * True when an artifact authors Spell Focus and no Weapon Damage Base Value /
 * baked weapon profile. Classification only — under Artifact Delivery
 * Unification the Focus dice may still back Martial delivery. Witch Staffs
 * and similar hybrids that carry both Staff Damage and Spell Focus return false.
 */
export function artifactIsSpellFocusOnly(system: any): boolean {
  if (!artifactSystemHasSpellFocus(system)) return false;
  const bvs = Array.isArray(system?.baseValues) ? system.baseValues : [];
  if (bvs.some((bv: any) => String(bv?.type || '') === 'weaponDamage')) return false;
  const baked =
    typeof system?.artifactWeapon?.damage === 'string' ? system.artifactWeapon.damage.trim() : '';
  if (baked.length > 0) return false;
  const level = Math.max(1, Math.min(10, Number(system?.currentLevel) || Number(system?.level) || 1));
  if (deriveArtifactWeaponDamage(system?.baseProfile, level)) return false;
  return true;
}

// ----------------------------------------------------------------------
// Base Value Limits per Slot
// ----------------------------------------------------------------------

/**
 * Max number of Base Values per slot (Artefacts.md "Base Values" table):
 *   Main Hand / Off Hand: 2 · Both Hands: 3 · Body: 1 (Armor or Evade on A)
 *   Head: 2 · Feet: 2 · Ring / Amulet: 3 each — but an equipped Ring + Amulet
 *   share a combined maximum of 4 printed Base Values
 *   (see ringAmuletCombinedBaseValueError).
 *
 * Body Armor uses a single Base Value on slot A — **either** Armor **or** Evade.
 */
export const BASE_VALUE_LIMIT_BY_SLOT: Record<ArtifactSlot, number> = {
  mainHand: 2,
  offHand: 2,
  // Two-handed weapons may carry Weapon Damage + two Weapon Specials
  // (e.g. Dragon Claws: Damage A, Penetration B, Precision C).
  bothHands: 3,
  body: 1,
  head: 2,
  feet: 2,
  amulet: 3,
  ring: 3,
};

/** Combined printed Base Values allowed on an equipped Ring + Amulet pair. */
export const RING_AMULET_COMBINED_BASE_VALUE_CAP = 4;

/**
 * Artefacts.md: "An equipped Ring and equipped Amulet share a combined maximum
 * of four printed Base Values" — counting every assigned Base Value, including
 * ones not yet unlocked. Returns an error string, or null when legal.
 */
export function ringAmuletCombinedBaseValueError(
  ringBaseValues: number,
  amuletBaseValues: number,
): string | null {
  const ring = Math.max(0, Math.floor(Number(ringBaseValues) || 0));
  const amulet = Math.max(0, Math.floor(Number(amuletBaseValues) || 0));
  if (ring > 3 || amulet > 3) {
    return 'A Ring or Amulet may individually have at most 3 Base Values.';
  }
  if (ring + amulet > RING_AMULET_COMBINED_BASE_VALUE_CAP) {
    return `Equipped Ring + Amulet share a combined maximum of ${RING_AMULET_COMBINED_BASE_VALUE_CAP} printed Base Values (currently ${ring} + ${amulet}).`;
  }
  return null;
}

/** Hard cap on Base Values per artifact regardless of slot. */
export const BASE_VALUE_HARD_CAP = 3;

// ----------------------------------------------------------------------
// Base Value Types (catalog)
// ----------------------------------------------------------------------

export type ArtifactBaseValueType =
  | 'weaponDamage'
  | 'spellFocus'
  | 'thrownRange'
  | 'weaponSpecial'
  | 'bodyArmor'
  | 'headArmor'
  | 'shieldValue'
  | 'evade'
  | 'movement'
  | 'sense'
  | 'minorFeature';

export const BASE_VALUE_TYPE_LABELS: Record<ArtifactBaseValueType, string> = {
  weaponDamage: 'Weapon Damage',
  spellFocus: 'Spell Focus',
  thrownRange: 'Thrown Range',
  weaponSpecial: 'Weapon Special',
  bodyArmor: 'Body Armor',
  headArmor: 'Armor',
  shieldValue: 'Shield Value',
  evade: 'Evade',
  movement: 'Movement',
  sense: 'Sense',
  minorFeature: 'Slot Feature',
};

// ----------------------------------------------------------------------
// Stone Function rules
// ----------------------------------------------------------------------

/** Stone Function variants per spec. */
export type ArtifactStoneFunctionKind =
  | 'stonePowerSupport'
  | 'stonePool'
  | 'stoneRefresh'
  | 'stoneBattery';

export const STONE_FUNCTION_LABELS: Record<ArtifactStoneFunctionKind, string> = {
  stonePowerSupport: 'Stone Power Support',
  stonePool: 'Stone Pool',
  stoneRefresh: 'Stone Refresh',
  stoneBattery: 'Stone Battery',
};

/** The 7 canonical Attribute keys usable by Stone Functions. */
const ALL_STONE_FUNCTION_ATTRIBUTES = [
  'might',
  'agility',
  'vitality',
  'intellect',
  'resolve',
  'influence',
  'wits',
] as const;

/**
 * Attributes allowed for an Artifact's Stone Function, keyed by slot.
 *
 * Rules update: the old per-slot restriction (e.g. Body = Vitality/Might only)
 * is obsolete — every slot accepts every Attribute.
 */
export const ATTRIBUTE_ACCESS_BY_SLOT: Record<ArtifactSlot, string[]> = {
  mainHand: [...ALL_STONE_FUNCTION_ATTRIBUTES],
  offHand: [...ALL_STONE_FUNCTION_ATTRIBUTES],
  bothHands: [...ALL_STONE_FUNCTION_ATTRIBUTES],
  body: [...ALL_STONE_FUNCTION_ATTRIBUTES],
  head: [...ALL_STONE_FUNCTION_ATTRIBUTES],
  feet: [...ALL_STONE_FUNCTION_ATTRIBUTES],
  amulet: [...ALL_STONE_FUNCTION_ATTRIBUTES],
  ring: [...ALL_STONE_FUNCTION_ATTRIBUTES],
};

// ----------------------------------------------------------------------
// Artifact Level / Stage
// ----------------------------------------------------------------------

/** Stage of an artifact level (Basic / Improved / Greater / Ultimate). */
export type ArtifactStage = 'basic' | 'improved' | 'greater' | 'ultimate';

export const ARTIFACT_STAGE_LABELS: Record<ArtifactStage, string> = {
  basic: 'Basic',
  improved: 'Improved',
  greater: 'Greater',
  ultimate: 'Ultimate',
};

/** Map artifact level (1–10) → Stage. */
export function getArtifactStageForLevel(level: number): ArtifactStage {
  const l = Math.max(1, Math.min(10, Math.floor(Number(level) || 1)));
  if (l <= 3) return 'basic';
  if (l <= 6) return 'improved';
  if (l <= 9) return 'greater';
  return 'ultimate';
}

/** Default Power Level for a Power granted at this artifact level. */
export function getDefaultPowerLevelForArtifactLevel(level: number): number {
  const stage = getArtifactStageForLevel(level);
  switch (stage) {
    case 'basic':
      return 4;
    case 'improved':
      return 10;
    case 'greater':
      return 16;
    case 'ultimate':
      return 16;
  }
}

/** Spec maximum artifact level (Ultimate). */
export const ARTIFACT_MAX_LEVEL = 10;

/** Base Value slot letters (A / B / C on a single artifact). */
export type BaseValueSlotLetter = 'a' | 'b' | 'c';

/** Artifact level at which each Base Value slot unlocks (A@1, B@4, C@7). */
export const BASE_VALUE_SLOT_UNLOCK_LEVEL: Record<BaseValueSlotLetter, number> = {
  a: 1,
  b: 4,
  c: 7,
};

/**
 * Level index into generic per-level baseline tables for a Base Value slot.
 * Slot A uses the artifact level; B and C shift so the first unlocked
 * artifact level maps to table level 1. Returns 0 when the slot is locked.
 */
export function baselineLevelForSlot(
  slot: BaseValueSlotLetter,
  artifactLevel: number,
): number {
  const al = clampLevel(artifactLevel);
  if (slot === 'a') return al;
  if (al < BASE_VALUE_SLOT_UNLOCK_LEVEL[slot]) return 0;
  return slot === 'b' ? al - 3 : al - 6;
}

/** True when `artifactLevel` has unlocked the given Base Value slot. */
export function isBaseValueSlotUnlocked(
  slot: BaseValueSlotLetter,
  artifactLevel: number,
): boolean {
  return clampLevel(artifactLevel) >= BASE_VALUE_SLOT_UNLOCK_LEVEL[slot];
}

// ----------------------------------------------------------------------
// Artifact rank & function budget (C1)
// ----------------------------------------------------------------------

export const ARTIFACT_RANK_KEYS = ['artifact', 'relic', 'divinity'] as const;
export type ArtifactRank = (typeof ARTIFACT_RANK_KEYS)[number];

export const ARTIFACT_RANK_LABELS: Record<ArtifactRank, string> = {
  artifact: 'Artifact',
  relic: 'Relic',
  divinity: 'Divinity',
};

export function normalizeArtifactRank(raw: unknown): ArtifactRank {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'relic' || s === 'divinity') return s;
  return 'artifact';
}

export interface ArtifactFunctionCounts {
  powerFunctions: number;
  stoneFunctions: number;
}

/** Catalog / pick ids that grant Passive Reinforcement (Ring and Amulet only). */
export const PASSIVE_REINFORCEMENT_POWER_TEMPLATE_IDS = new Set([
  'passive-reinforcement',
  'artifact-passive-reinforcement',
]);

export function isPassiveReinforcementPowerTemplate(templateId: string): boolean {
  const id = String(templateId || '').trim().toLowerCase();
  if (!id) return false;
  if (PASSIVE_REINFORCEMENT_POWER_TEMPLATE_IDS.has(id)) return true;
  return /passive[-_ ]?reinforcement/.test(id);
}

export function isPassiveReinforcementProgressionPick(
  pick: Pick<
    ArtifactProgressionPick,
    'kind' | 'powerTemplateId' | 'artifactFunctionId' | 'displayName'
  >,
): boolean {
  if (pick.kind !== 'power' && pick.kind !== 'authored') return false;
  if (pick.artifactFunctionId === 'passive-reinforcement') return true;
  if (isPassiveReinforcementPowerTemplate(String(pick.powerTemplateId || ''))) return true;
  const name = String(pick.displayName || '').toLowerCase();
  return name.includes('passive reinforcement');
}

/** Count budgeted Level 1–3 picks. Passive Reinforcement does not count toward the budget. */
export function countArtifactProgressionFunctions(
  picks: ArtifactProgressionPick[] | null | undefined,
): ArtifactFunctionCounts {
  let powerFunctions = 0;
  let stoneFunctions = 0;
  for (const pick of picks || []) {
    if (!pick || pick.kind === 'none') continue;
    if (pick.kind === 'stoneFunction') {
      stoneFunctions += 1;
      continue;
    }
    if (pick.kind === 'power' || pick.kind === 'authored') {
      if (isPassiveReinforcementProgressionPick(pick)) continue;
      powerFunctions += 1;
    }
  }
  return { powerFunctions, stoneFunctions };
}

export function artifactSkipsFunctionBudgetFromSystem(sys: Record<string, unknown> | null | undefined): boolean {
  if (!sys) return false;
  if (String(sys.echoKey || '').trim()) return true;
  const binding = String(sys.binding || '').trim();
  return binding === 'echo';
}

export function validateArtifactFunctionBudget(
  rank: ArtifactRank,
  counts: ArtifactFunctionCounts,
): { valid: boolean; errors: string[] } {
  const p = counts.powerFunctions;
  const sf = counts.stoneFunctions;
  const errors: string[] = [];
  switch (rank) {
    case 'artifact':
      if (sf > 1) errors.push('Artifact rank allows at most one Stone Function.');
      if (p > 3) errors.push('Artifact rank allows at most three Power functions.');
      if (p + sf > 3) {
        errors.push('Artifact rank allows three functions (two Powers + one Stone Function, or three Powers).');
      }
      if (sf >= 1 && p > 2) {
        errors.push('With a Stone Function, Artifact rank allows at most two Powers.');
      }
      break;
    case 'relic':
      if (p > 1) errors.push('Relic rank allows at most one Power.');
      if (sf > 2) errors.push('Relic rank allows at most two Stone Functions.');
      if (p + sf > 3) errors.push('Relic rank allows three functions (two Stone Functions + one Power).');
      if (p + sf === 3 && (p !== 1 || sf !== 2)) {
        errors.push('Relic rank requires exactly two Stone Functions and one Power.');
      }
      break;
    case 'divinity':
      if (p > 0) errors.push('Divinity rank grants Stone Functions only (no Power picks in the budget).');
      if (sf > 3) errors.push('Divinity rank allows at most three Stone Functions.');
      break;
    default:
      break;
  }
  return { valid: errors.length === 0, errors };
}

export function describeArtifactFunctionBudget(rank: ArtifactRank): string {
  switch (rank) {
    case 'relic':
      return 'Relic: two Stone Functions + one Power.';
    case 'divinity':
      return 'Divinity: up to three Stone Functions (no Power picks). At most one Divinity per character.';
    default:
      return 'Artifact: two Powers + one Stone Function, or three Powers (at most one Stone Function).';
  }
}

// ----------------------------------------------------------------------
// Slot Power Access (C2 — only Passive Reinforcement is slot-restricted)
// ----------------------------------------------------------------------

export function isPassiveReinforcementAllowedOnSlot(
  slot: ArtifactSlot | ArtifactSlotKey | '' | null | undefined,
): boolean {
  return slot === 'ring' || slot === 'amulet';
}

/** True when this power pick may occupy the artifact's Equipment Slot. */
export function isPowerProgressionPickAllowedOnSlot(
  pick: Pick<
    ArtifactProgressionPick,
    'kind' | 'powerTemplateId' | 'artifactFunctionId' | 'displayName'
  >,
  slot: ArtifactSlot | ArtifactSlotKey | '' | null | undefined,
): boolean {
  if (pick.kind !== 'power' && pick.kind !== 'authored') return true;
  if (!isPassiveReinforcementProgressionPick(pick)) return true;
  return isPassiveReinforcementAllowedOnSlot(slot);
}

export function getSlotPowerAccessHint(
  slot: ArtifactSlot | ArtifactSlotKey | '' | null | undefined,
): string {
  const rule =
    'Any Slot may grant any Power or Stone Function. Only Passive Reinforcement is reserved for Ring and Amulet.';
  if (!slot) return `${rule} Choose a Slot to check Passive Reinforcement.`;
  const label = ARTIFACT_SLOT_LABELS[slot as ArtifactSlot] || String(slot);
  return `${rule} Slot: ${label}.`;
}

// ----------------------------------------------------------------------
// Baseline scaling tables (level 1..10)
// ----------------------------------------------------------------------

/** Weapon Damage Baseline — `NdN` where N = level. */
export function getWeaponDamageBaseline(level: number): string {
  const l = clampLevel(level);
  return `${l}d8`;
}

/**
 * Artifact Weapon **Thrown** property range by Artifact Level (metres).
 * Every thrown Artifact Weapon also has **Returning** automatically (paired innate).
 * When the base mundane weapon already has Thrown, use `effectiveArtifactThrownRange`.
 */
export const ARTIFACT_THROWN_RANGE_BY_LEVEL: readonly number[] = [
  4, 6, 8, 10, 12, 14, 16, 18, 20, 24,
] as const;

/** Thrown range (m) granted by the Artifact Thrown property at this Artifact Level. */
export function artifactThrownRangeForLevel(level: number): number {
  return ARTIFACT_THROWN_RANGE_BY_LEVEL[clampLevel(level) - 1]!;
}

/**
 * Effective thrown range for an Artifact Weapon: max(base mundane Thrown metres,
 * Artifact table at level). Returning is always present with Thrown on artifacts.
 */
export function effectiveArtifactThrownRange(baseThrownM: number, artifactLevel: number): number {
  const base = Math.max(0, Math.floor(Number(baseThrownM) || 0));
  return Math.max(base, artifactThrownRangeForLevel(artifactLevel));
}

/** Thrown Range Baseline — m (alias of the Artifact Thrown property table). */
export function getThrownRangeBaseline(level: number): number {
  return artifactThrownRangeForLevel(level);
}

/** Body Armor Bonus on the Armor Base Value path (+1 per Artifact Level). */
export function getBodyArmorBaselineBonus(level: number): number {
  return clampLevel(level);
}

/**
 * Body Evade on the Evade Base Value path (+1 per level on the chassis).
 * Veil (+4 chassis) → +5 at L1, +14 at L10.
 */
export function getNoArmorBodyEvadeBaseline(level: number): number {
  return 4 + clampLevel(level);
}

/** Head / Feet Armor and Evade Baseline — Feet Evade (Base Value A). */
export function getFeetEvadeBaseline(level: number): number {
  const l = clampLevel(level);
  if (l === 10) return 12;
  return 1 + l; // L1=+2, L9=+10
}

/** Head / Feet Armor and Evade Baseline (+1 every two Artifact Levels). */
export function getMinorArmorBaseline(level: number): number {
  const l = clampLevel(level);
  // Pattern: 1,1,2,2,3,3,4,4,5,5
  return Math.ceil(l / 2);
}

/**
 * Halve a movement distance in metres, always rounding up.
 * Prefer this (or `halveMovementMeters`) for tunnel/flight halves and any
 * artifact path that halves Speed — never `Math.floor(m / 2)`.
 */
export function halfMovementMetersCeil(meters: number): number {
  const n = Math.max(0, Number(meters) || 0);
  if (n <= 0) return 0;
  return Math.ceil(n / 2);
}

/** Feet Movement scaling (Base Value A: walking/climbing/swim/tunnel speed). */
export function getFeetMovementBaseline(level: number): number {
  const l = clampLevel(level);
  return halfMovementMetersCeil(l); // L1=1 … L10=5 (+1 m every two levels)
}

/** Base Value B Minor Movement (additive; starts at L4). */
export function getMinorMovementBaselineB(artifactLevel: number): number {
  const tableLevel = baselineLevelForSlot('b', artifactLevel);
  if (tableLevel === 0) return 0;
  return getFeetMovementBaseline(tableLevel);
}

/** Base Value B Minor Flight / Safe Movement (reduced scaling). */
export function getMinorFlightBaselineB(level: number): number {
  const l = clampLevel(level);
  if (l < 4) return 0;
  if (l === 10) return 3;
  if (l <= 7) return 1;
  return 2;
}

/** Weapon Special baseline value at a given level for high-value scaling specials. */
export interface WeaponSpecialBaseline {
  /** Penetration / Expose / Corrode / Push / Slow / Disrupt / Mark. */
  standard: number;
  /** Precision / Prone. */
  precision: number;
}

export function getWeaponSpecialBaseline(level: number): WeaponSpecialBaseline {
  const l = clampLevel(level);
  if (l >= 10) return { standard: 8, precision: 4 };
  if (l >= 7) return { standard: 6, precision: 3 };
  if (l >= 4) return { standard: 4, precision: 2 };
  return { standard: 2, precision: 1 };
}

/** Passive Reinforcement levels added by an Amulet/Ring at this artifact level. */
export function getPassiveReinforcementBaseline(level: number): number {
  const l = clampLevel(level);
  if (l === 10) return 4;
  if (l >= 7) return 3;
  if (l >= 4) return 2;
  return 1;
}

/**
 * Stone Power Support (empower-buff-* passives): Empowerment uses per Safe Haven Rest.
 * Not a separate Artifact Empowerment resource — only applies to SPS-granted empowerment passives.
 */
export function stonePowerSupportBuffEmpowermentUsesPerRest(masteryRank: number): number {
  const mr = Math.max(1, Math.floor(Number(masteryRank) || 1));
  return Math.max(1, Math.ceil(mr / 2));
}

/** @deprecated Use {@link stonePowerSupportBuffEmpowermentUsesPerRest}. */
export function getActiveBuffEmpowermentUsesPerRest(masteryRank: number): number {
  return stonePowerSupportBuffEmpowermentUsesPerRest(masteryRank);
}

// ----------------------------------------------------------------------
// Stone Function scaling
// ----------------------------------------------------------------------

/** Stone Power Support pre-fill tier at an artifact level. */
export function getStonePowerSupportPrefillTier(level: number): 0 | 2 | 3 | 4 {
  const l = clampLevel(level);
  if (l >= 7) return 4;
  if (l >= 4) return 3;
  if (l >= 1) return 2;
  return 0;
}

/** Stone Pool stored stones per Safe Haven Rest. */
export function getStonePoolStoredStones(level: number): number {
  const l = clampLevel(level);
  if (l >= 7) return 8;
  if (l >= 4) return 4;
  if (l >= 1) return 2;
  return 0;
}

/** Stone Refresh stones restored per Safe Haven Rest. */
export function getStoneRefreshAmount(level: number): number {
  const l = clampLevel(level);
  if (l >= 7) return 4;
  if (l >= 4) return 2;
  if (l >= 1) return 1;
  return 0;
}

/** Stone Battery capacity. */
export function getStoneBatteryCapacity(level: number): number {
  const l = clampLevel(level);
  if (l >= 7) return 40;
  if (l >= 4) return 20;
  if (l >= 1) return 10;
  return 0;
}

/** Stone Power Cost Chain. Tier (1..4) → stones spent. */
export const STONE_POWER_COST_CHAIN: Record<1 | 2 | 3 | 4, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
};

// ----------------------------------------------------------------------
// Internal
// ----------------------------------------------------------------------

function clampLevel(level: number): number {
  return Math.max(1, Math.min(ARTIFACT_MAX_LEVEL, Math.floor(Number(level) || 1)));
}

// ----------------------------------------------------------------------
// Public helpers for builders / sheets / aggregator
// ----------------------------------------------------------------------

/** True if the given slot can host the given Base Profile. */
export function isBaseProfileAllowedForSlot(
  slot: ArtifactSlot,
  profile: ArtifactBaseProfile,
): boolean {
  return BASE_PROFILES_BY_SLOT[slot]?.includes(profile) ?? false;
}

/** True if the given Base Value type is generally allowed in the given slot. */
/** Body slot must not carry both Armor and Evade Base Values. */
export function bodyArtifactArmorEvadeXorError(
  baseValues: Array<{ type?: string }> | null | undefined,
): string | null {
  if (!baseValues?.length) return null;
  const hasArmor = baseValues.some((b) => b?.type === 'bodyArmor');
  const hasEvade = baseValues.some((b) => b?.type === 'evade');
  if (hasArmor && hasEvade) {
    return 'Body Artifacts may have either an Armor or an Evade Base Value on slot A, not both.';
  }
  return null;
}

/**
 * Medium / Heavy Body Armor may not use the Evade Base Value path
 * (only Light Armor and Veil may grow Evade).
 */
export function bodyArtifactEvadePathAllowedError(
  weight: string | null | undefined,
  baseValues: Array<{ type?: string }> | null | undefined,
): string | null {
  const hasEvade = !!baseValues?.some((b) => b?.type === 'evade');
  if (!hasEvade) return null;
  const w = String(weight || '')
    .toLowerCase()
    .trim();
  if (w === 'medium' || w === 'heavy' || w.includes('medium') || w.includes('heavy')) {
    return 'Medium and Heavy Body Armor always grow Armor; only Light Armor and Veil may grow Evade.';
  }
  return null;
}

export function isBaseValueTypeAllowedForSlot(
  slot: ArtifactSlot,
  type: ArtifactBaseValueType,
): boolean {
  switch (slot) {
    case 'mainHand':
    case 'offHand':
    case 'bothHands':
      return ['weaponDamage', 'spellFocus', 'weaponSpecial', 'shieldValue'].includes(type);
    case 'body':
      return ['bodyArmor', 'evade'].includes(type);
    case 'head':
      return ['headArmor', 'evade', 'sense'].includes(type);
    case 'feet':
      return ['evade', 'movement', 'headArmor', 'sense'].includes(type);
    case 'amulet':
    case 'ring':
      return ['weaponDamage', 'headArmor', 'evade', 'movement', 'weaponSpecial'].includes(type);
    default:
      return false;
  }
}

/**
 * True if the given Attribute (`might`, `agility`, …) is legal for this slot's
 * Stone Function. Since the slot-restriction rule was dropped this only
 * rejects unknown slots / non-attribute strings.
 */
export function isAttributeAllowedForStoneFunctionInSlot(
  slot: ArtifactSlot,
  attr: string,
): boolean {
  return ATTRIBUTE_ACCESS_BY_SLOT[slot]?.includes(attr) ?? false;
}

/** Map an Artifact's canonical slot to the paperdoll slot keys it should occupy. */
export function getPaperdollSlotsForArtifact(
  slot: ArtifactSlot,
  baseProfile: ArtifactBaseProfile,
): string[] {
  if (isTwoHandedProfile(baseProfile)) {
    return ['mainhand', 'offhand'];
  }
  return ARTIFACT_SLOT_TO_PAPERDOLL[slot] ?? [];
}
