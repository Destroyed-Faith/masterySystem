/**
 * Artifact Base Values → Actor Combat Stats aggregator
 *
 * Walks an actor's embedded artifact items and contributes the numeric
 * Base Values defined by the new Artifact spec (Artefacts.md) onto the
 * actor's derived combat stats.
 *
 * Only **equipped** artifacts contribute. An artifact is considered equipped
 * when:
 *   - `system.equipped === true`, OR
 *   - the mastery-system equipment flag is non-empty with a slot, OR
 *   - the artifact is echo-bound (echo-bound artifacts are intrinsic and
 *     always count).
 *
 * Contributions are returned as a structured breakdown so the character
 * sheet can show "Artifact: X" rows alongside Armor / Shield / Mechanics
 * / Manual rows.
 *
 * Slot-typed Base Value handling (per the spec):
 *   • mainHand / offHand → not aggregated here (weapon damage etc. is
 *     read by the damage roll pipeline directly from `baseValues`).
 *   • body                → armorBonus (always), or evade (only when no
 *                            body armor is equipped — "No-Armor Body Evade").
 *   • head                → headArmor (treated as additional armor).
 *   • feet                → movementBonus (m), evade baseline,
 *                            minorArmor (treated as armor).
 *   • amulet / ring        → minorArmor, evade, sense (informational).
 *
 * `sense` and `minorFeature` Base Values are exposed as informational
 * `notes` rows on the breakdown but do not modify combat numbers.
 */

import { listSpellDeliveryDamageSources } from '../combat/artifact-delivery-damage.js';
import { getArtifactBindingKind } from './artifact-actor-rules.js';
import {
  baseValueIsSpellFocus,
  isBaseValueSlotUnlocked,
  parseSpellFocusDice,
  type BaseValueSlotLetter,
} from './artifact-rules.js';
import {
  resolveArtifactBodyArmor,
  type ArtifactBodyArmorClassPenalty,
  type ArmorWeightClass,
} from './artifact-armor-weight.js';
import {
  ARTIFACT_ARMOR_MUNDANE_BASE,
  artifactBodyChassisEvadeForWeight,
  normalizeArtifactArmorWeight,
  type ArtifactArmorWeightClass,
} from './artifact-base-derive.js';
import { getArmorDefinitionForType } from './equipment.js';

const WEIGHT_RANK: Record<ArmorWeightClass, number> = {
  light: 0,
  veil: 0,
  medium: 1,
  heavy: 2,
};
import type {
  ArtifactBaseValue,
  ArtifactBaseValueType,
} from '../types/item.js';

export interface ArtifactStatContribution {
  /** Where the contribution comes from — usually the artifact item name. */
  source: string;
  /** Base Value type that produced the contribution. */
  type: ArtifactBaseValueType;
  /** Numeric value applied to the actor stat (0 if non-numeric). */
  value: number;
  /** Optional GM-facing label (e.g. "Slot A · Tremorsense"). */
  label?: string;
  /** Resolved weight class when this row is body armor. */
  armorWeightClass?: 'light' | 'medium' | 'heavy' | 'veil';
  baseArmor?: number;
  bonusArmor?: number;
  typeLabel?: string;
}

export interface ArtifactBaseValueBreakdown {
  /** Sum into `system.combat.armorTotal`. */
  armorBonus: number;
  /** Sum into `system.combat.evadeTotal`. */
  evadeBonus: number;
  /** Sum into a new `system.combat.artifactMovementBonus` (meters). */
  movementBonus: number;
  /** Sum into a new `system.combat.headArmor`. */
  headArmor: number;
  /** Sum into `system.combat.armorTotal` ("Minor Armor"). */
  minorArmor: number;
  /** Total Spell Focus bonus dice (d8) from equipped weapon-slot artifacts. */
  spellFocusBonusDice: number;
  /** Per-stat breakdown rows (for the sheet). */
  rows: {
    armor: ArtifactStatContribution[];
    evade: ArtifactStatContribution[];
    movement: ArtifactStatContribution[];
    headArmor: ArtifactStatContribution[];
    minorArmor: ArtifactStatContribution[];
    notes: ArtifactStatContribution[];
  };
  /** Drawbacks from equipped body artifact armor class (Medium / Heavy). */
  bodyArmorClassPenalty: ArtifactBodyArmorClassPenalty | null;
  /** Weight class of the primary body artifact armor (includes Light). */
  bodyArmorClassInfo: { weightClass: ArmorWeightClass; typeLabel: string; source: string } | null;
}

function emptyBreakdown(): ArtifactBaseValueBreakdown {
  return {
    armorBonus: 0,
    evadeBonus: 0,
    movementBonus: 0,
    headArmor: 0,
    minorArmor: 0,
    spellFocusBonusDice: 0,
    rows: {
      armor: [],
      evade: [],
      movement: [],
      headArmor: [],
      minorArmor: [],
      notes: [],
    },
    bodyArmorClassPenalty: null,
    bodyArmorClassInfo: null,
  };
}

function isArtifactEquipped(item: any): boolean {
  if (!item) return false;
  // Echo-bound artifacts are intrinsic and always contribute.
  try {
    if (getArtifactBindingKind(item) === 'echo') return true;
  } catch {
    // ignore
  }
  const sysEq = (item.system as any)?.equipped;
  if (sysEq === true) return true;
  try {
    const flagSlot = item.getFlag?.('mastery-system', 'equipment')?.slot;
    if (typeof flagSlot === 'string' && flagSlot.length > 0) return true;
  } catch {
    // ignore
  }
  return false;
}

function actorHasEquippedBodyArmor(actor: any): boolean {
  const items: any[] = Array.from(actor?.items ?? []);
  for (const it of items) {
    if (it.type === 'armor' && (it.system as any)?.equipped === true) return true;
  }
  return false;
}

function numericValueOf(bv: ArtifactBaseValue): number {
  if (typeof bv.value === 'number' && Number.isFinite(bv.value)) return bv.value;
  if (typeof bv.value === 'string') {
    const trimmed = bv.value.trim();
    if (!trimmed) return 0;
    // Strip suffixes like " m", "+", "%" and read the leading number.
    const match = trimmed.match(/-?\d+(\.\d+)?/);
    if (match) {
      const n = Number(match[0]);
      if (Number.isFinite(n)) return n;
    }
  }
  return 0;
}

function rowLabel(bv: ArtifactBaseValue): string {
  const slot = bv.slot ? `Slot ${String(bv.slot).toUpperCase()}` : '—';
  const label = bv.label ? ` · ${bv.label}` : '';
  return `${slot}${label}`;
}

function baseValueSlotLetter(bv: ArtifactBaseValue): BaseValueSlotLetter {
  return bv.slot === 'b' || bv.slot === 'c' ? bv.slot : 'a';
}

function unlockedBaseValues(baseValues: ArtifactBaseValue[], currentLevel: number): ArtifactBaseValue[] {
  return baseValues.filter((bv) => isBaseValueSlotUnlocked(baseValueSlotLetter(bv), currentLevel));
}

function bodyArtifactWeightClass(
  sys: any,
  baseValues: ArtifactBaseValue[],
): ArtifactArmorWeightClass | null {
  for (const bv of baseValues) {
    if (bv.type === 'bodyArmor' || bv.type === 'evade') {
      const w = normalizeArtifactArmorWeight(bv.armorWeightClass);
      if (w) return w;
    }
  }
  return normalizeArtifactArmorWeight(sys?.artifactArmor?.type);
}

function applyBodyClassPenalty(
  out: ArtifactBaseValueBreakdown,
  weight: ArmorWeightClass,
  source: string,
): void {
  const def = getArmorDefinitionForType(weight);
  if (!def) return;
  const skillPenalty = def.skillPenalty === '—' ? '' : def.skillPenalty;
  let skillPenaltyDice = 0;
  if (skillPenalty) {
    const re = /[−\-]\s*(\d+)\s*d8/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(skillPenalty)) !== null) {
      skillPenaltyDice += parseInt(m[1], 10) || 0;
    }
  }
  const initiative = def.initiativeModifier ?? 0;
  if (weight === 'light' && initiative === 0 && skillPenaltyDice === 0) return;
  if (weight === 'veil' && initiative === 0 && skillPenaltyDice === 0) return;

  const rank = WEIGHT_RANK[weight];
  const cur = out.bodyArmorClassPenalty;
  const curPenRank =
    cur?.weightClass === 'heavy' ? 2 : cur?.weightClass === 'medium' ? 1 : cur ? 0 : -1;
  if (rank > curPenRank) {
    out.bodyArmorClassPenalty = {
      weightClass: weight,
      typeLabel: def.name,
      source,
      evade: 0,
      initiative,
      skillPenalty,
      skillPenaltyDice,
    };
  }
  const curInfo = out.bodyArmorClassInfo;
  const curRank =
    curInfo?.weightClass === 'heavy'
      ? 2
      : curInfo?.weightClass === 'medium'
        ? 1
        : curInfo
          ? 0
          : -1;
  if (rank >= curRank) {
    out.bodyArmorClassInfo = { weightClass: weight, typeLabel: def.name, source };
  }
}

/**
 * Aggregate Base Values from all equipped artifacts on the actor.
 * Pure function — never mutates the actor.
 */
export function buildArtifactBaseValueBreakdown(actor: any): ArtifactBaseValueBreakdown {
  const out = emptyBreakdown();
  if (!actor?.items) return out;

  const items: any[] = Array.from(actor.items);
  for (const item of items) {
    if (item?.type !== 'artifact') continue;
    if (!isArtifactEquipped(item)) continue;

    const sys = (item.system as any) || {};
    const slot = String(sys.slot || '');
    const baseValues: ArtifactBaseValue[] = Array.isArray(sys.baseValues) ? sys.baseValues : [];
    if (baseValues.length === 0) continue;

    const source = item.name || 'Artifact';
    const currentLevel = Number(sys.currentLevel) || Number(sys.level) || 1;
    const activeBvs = unlockedBaseValues(baseValues, currentLevel);
    const bodyHasArmorBv = slot === 'body' && activeBvs.some((b) => b.type === 'bodyArmor');
    const bodyHasEvadeBv = slot === 'body' && activeBvs.some((b) => b.type === 'evade');
    const bodyWeight = slot === 'body' ? bodyArtifactWeightClass(sys, baseValues) : null;

    for (const bv of baseValues) {
      if (!isBaseValueSlotUnlocked(baseValueSlotLetter(bv), currentLevel)) continue;

      const type = (bv.type || 'minorFeature') as ArtifactBaseValueType;
      const value = numericValueOf(bv);
      const contribLabel = rowLabel(bv);

      switch (type) {
        case 'bodyArmor': {
          const resolved = resolveArtifactBodyArmor(bv, sys);
          const armorValue = resolved ? resolved.totalArmor : value;
          const row: ArtifactStatContribution = {
            source,
            type,
            value: armorValue,
            label: contribLabel,
            ...(resolved
              ? {
                  armorWeightClass: resolved.weightClass,
                  baseArmor: resolved.baseArmor,
                  bonusArmor: resolved.bonusArmor,
                  typeLabel: resolved.typeLabel,
                }
              : {}),
          };
          if (slot === 'body') {
            out.armorBonus += armorValue;
            out.rows.armor.push(row);
            if (resolved) {
              applyBodyClassPenalty(out, resolved.weightClass, source);
            }
          } else {
            out.minorArmor += armorValue;
            out.rows.minorArmor.push(row);
          }
          break;
        }

        case 'headArmor':
          if (slot === 'head') {
            out.headArmor += value;
            out.rows.headArmor.push({ source, type, value, label: contribLabel });
          } else {
            // Per spec the same scaling table covers Head + Feet Minor Armor.
            out.minorArmor += value;
            out.rows.minorArmor.push({ source, type, value, label: contribLabel });
          }
          break;

        case 'evade':
          if (slot === 'body' && actorHasEquippedBodyArmor(actor) && !bv.armorWeightClass) {
            out.rows.notes.push({
              source,
              type,
              value,
              label: `${contribLabel} (suppressed — mundane Body Armor equipped)`,
            });
          } else {
            out.evadeBonus += value;
            out.rows.evade.push({ source, type, value, label: contribLabel });
            if (slot === 'body' && bodyWeight) {
              applyBodyClassPenalty(out, bodyWeight, source);
            }
          }
          break;

        case 'movement':
          out.movementBonus += value;
          out.rows.movement.push({ source, type, value, label: contribLabel });
          break;

        case 'shieldValue':
          // Artifact shields: Shield Value stacks with Armor Value as normal
          // Armor resolution (e.g. Starfallen Forceshield).
          out.armorBonus += value;
          out.rows.armor.push({ source, type, value, label: contribLabel });
          break;

        case 'spellFocus': {
          const dice = parseSpellFocusDice(bv.value);
          out.spellFocusBonusDice += dice;
          out.rows.notes.push({
            source,
            type: 'spellFocus',
            value: dice,
            label: `${contribLabel} (+${dice}d8 to Spells)`,
          });
          break;
        }

        case 'weaponDamage':
        case 'thrownRange':
        case 'weaponSpecial':
        case 'sense':
        case 'minorFeature':
        default:
          // Legacy Staff of the Dark: Spell Focus was authored as minorFeature.
          if (baseValueIsSpellFocus(bv)) {
            const dice = parseSpellFocusDice(bv.value);
            out.spellFocusBonusDice += dice;
            out.rows.notes.push({
              source,
              type: 'spellFocus',
              value: dice,
              label: `${contribLabel} (+${dice}d8 to Spells)`,
            });
            break;
          }
          out.rows.notes.push({ source, type, value, label: contribLabel });
          break;
      }
    }

    if (slot === 'body' && bodyWeight) {
      if (bodyHasArmorBv && !bodyHasEvadeBv) {
        const chassisEvade = artifactBodyChassisEvadeForWeight(bodyWeight);
        if (chassisEvade !== 0) {
          out.evadeBonus += chassisEvade;
          out.rows.evade.push({
            source,
            type: 'evade',
            value: chassisEvade,
            label: 'Slot A · Chassis Evade',
          });
        }
      }
      if (bodyHasEvadeBv && !bodyHasArmorBv) {
        const chassisArmor = ARTIFACT_ARMOR_MUNDANE_BASE[bodyWeight];
        if (chassisArmor > 0) {
          const def = getArmorDefinitionForType(bodyWeight);
          out.armorBonus += chassisArmor;
          out.rows.armor.push({
            source,
            type: 'bodyArmor',
            value: chassisArmor,
            label: 'Slot A · Chassis Armor',
            armorWeightClass: bodyWeight,
            baseArmor: chassisArmor,
            bonusArmor: 0,
            typeLabel: def?.name,
          });
        }
      }
    }
  }

  return out;
}

export type SpellFocusSource = { name: string; dice: number };

/**
 * Spell delivery damage sources for chat cards / damage pools.
 * Artifacts contribute once via unified Delivery resolution (Spell Focus BV,
 * or Weapon Damage fallback when the Artifact has no Focus BV). Mundane
 * weapons with a printed `Spell Focus (+Xd8)` innate remain unchanged.
 */
export function listActorSpellFocusSources(actor: any): SpellFocusSource[] {
  return listSpellDeliveryDamageSources(actor);
}

/**
 * Total Spell delivery bonus dice (d8) from Artifacts + mundane Focus weapons.
 */
export function getActorSpellFocusBonusDice(actor: any): number {
  return listActorSpellFocusSources(actor).reduce((sum, s) => sum + s.dice, 0);
}
