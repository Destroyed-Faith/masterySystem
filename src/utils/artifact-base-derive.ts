/**
 * Artifact Base Value derivation — turns a Base Profile + Base Value type +
 * Artifact Level into the concrete value, using the canonical scaling tables
 * from `D:\DestroyedFaith\Powers\Artefacts.md`.
 *
 * The Edit Artifact Node dialog uses these helpers so the GM never types a
 * raw value like "4d8 + 4". Damage / Armor / Evade / Movement / etc. are
 * derived automatically; only the *choice* (which Special, which type) is
 * manual. A small override is still allowed for fairness tuning.
 *
 * Pure data + pure helpers. No Foundry, no DOM.
 */

import {
  artifactThrownRangeForLevel,
  baselineLevelForSlot,
  type ArtifactBaseValueType,
  type BaseValueSlotLetter,
} from './artifact-rules.js';

/** Clamp an artifact level into the legal 1..10 range. */
function clampLevel(level: number): number {
  return Math.max(1, Math.min(10, Math.floor(Number(level) || 1)));
}

/** Stage index used by the per-stage Special tables (0=Basic..3=Ultimate). */
function stageIndex(level: number): number {
  const l = clampLevel(level);
  if (l <= 3) return 0;
  if (l <= 6) return 1;
  if (l <= 9) return 2;
  return 3;
}

// ---------------------------------------------------------------------------
// Weapon Special baseline (value-based Specials). Breakpoints: L1 / L4 / L7 / L10.
// Qualitative Specials (Finesse, Light, Reach, Thrown, Returning, Spell Focus,
// Ruin, …) do not scale by number and are intentionally absent here.
// ---------------------------------------------------------------------------

const WEAPON_SPECIAL_BASELINE: Record<string, [number, number, number, number]> = {
  // Instant / qualitative-value Specials
  penetration: [2, 4, 6, 8],
  push: [2, 4, 6, 8],
  precision: [1, 2, 3, 4],
  prone: [1, 2, 3, 4],
  // Start PP 4
  lacerate: [10, 20, 30, 40],
  mark: [2, 4, 6, 8],
  ruin: [4, 8, 12, 16],
  slow: [2, 4, 6, 8],
  // Start PP 6
  challenge: [1, 3, 4, 6],
  corrode: [1, 3, 4, 6],
  hex: [1, 2, 2, 3],
  sundered: [1, 2, 2, 3],
  // Start PP 8
  disoriented: [1, 2, 4, 5],
  expose: [1, 2, 4, 5],
  soulburn: [1, 2, 4, 5],
  weaken: [1, 2, 4, 5],
  blight: [2, 4, 7, 9],
};

/** Normalize a Special label/id so "Penetration" / "penetration" all match. */
function normalizeSpecialKey(idOrLabel: string): string {
  return String(idOrLabel || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Derived value for a value-based Weapon Special at the given level, or `null`
 * if the Special is qualitative (no numeric value).
 */
export function scaleWeaponSpecial(idOrLabel: string, level: number): number | null {
  const key = normalizeSpecialKey(idOrLabel);
  const table = WEAPON_SPECIAL_BASELINE[key];
  if (!table) return null;
  return table[stageIndex(level)];
}

/** Weapon Special rank for a Base Value row, with B/C table shift applied. */
export function scaleWeaponSpecialForBaseValueSlot(
  idOrLabel: string,
  artifactLevel: number,
  slot: BaseValueSlotLetter = 'a',
): number | null {
  const tableLevel =
    slot === 'a' ? clampLevel(artifactLevel) : baselineLevelForSlot(slot, artifactLevel);
  if (tableLevel === 0) return null;
  return scaleWeaponSpecial(idOrLabel, tableLevel);
}

/** Is this Special value-based (scales) vs qualitative (no number)? */
export function isScalingWeaponSpecial(idOrLabel: string): boolean {
  return WEAPON_SPECIAL_BASELINE[normalizeSpecialKey(idOrLabel)] !== undefined;
}

// ---------------------------------------------------------------------------
// Per-type derivation (Damage / Armor / Evade / Movement / Range / Sense …)
// ---------------------------------------------------------------------------

export interface DerivedBaseValue {
  /** Human-readable or parseable derived value (stored when no override). */
  display: string;
  /** Optional richer label for UI (e.g. "Armor 4 (Light)"); falls back to display. */
  label?: string;
  /** Whether this type derives a value at all (false ⇒ free-form qualitative). */
  derivable: boolean;
}

export type ArtifactArmorWeightClass = 'light' | 'medium' | 'heavy' | 'veil';

/** Mundane armor chassis (Light 4 / Medium 8 / Heavy 12 / Veil 0). */
export const ARTIFACT_ARMOR_MUNDANE_BASE: Record<ArtifactArmorWeightClass, number> = {
  light: 4,
  medium: 8,
  heavy: 12,
  veil: 0,
};

/** Chassis Evade modifier before the Body Base Value path (Light +0 … Veil +4). */
export const ARTIFACT_ARMOR_CHASSIS_EVADE: Record<ArtifactArmorWeightClass, number> = {
  light: 0,
  medium: -2,
  heavy: -4,
  veil: 4,
};

export function normalizeArtifactArmorWeight(
  raw: string | null | undefined,
): ArtifactArmorWeightClass | null {
  const t = String(raw || '')
    .toLowerCase()
    .trim();
  if (t === 'light' || t === 'medium' || t === 'heavy' || t === 'veil') return t;
  if (t.includes('veil') || t.includes('silver')) return 'veil';
  if (t.includes('heavy')) return 'heavy';
  if (t.includes('medium')) return 'medium';
  if (t.includes('light') || t.includes('hybrid') || t.includes('robe') || t.includes('noarmor')) {
    return 'light';
  }
  return null;
}

/**
 * Absolute Armor total for an Artifact Body Armor on the **Armor** Base Value path
 * (+1 Armor per Artifact Level on the weight-class chassis).
 */
export function artifactArmorTotalForLevel(
  weight: ArtifactArmorWeightClass,
  level: number,
): number {
  return ARTIFACT_ARMOR_MUNDANE_BASE[weight] + clampLevel(level);
}

/**
 * Artifact Armor Bonus stored on the `bodyArmor` Base Value
 * (absolute total minus mundane chassis base).
 */
export function artifactArmorBonusForLevel(
  weight: ArtifactArmorWeightClass,
  level: number,
): number {
  return clampLevel(level);
}

/**
 * Final Evade Modifier on the **Evade** Base Value path
 * (+1 Evade per Artifact Level on the chassis Evade).
 */
export function artifactArmorEvadeForLevel(
  weight: ArtifactArmorWeightClass,
  level: number,
): number {
  return ARTIFACT_ARMOR_CHASSIS_EVADE[weight] + clampLevel(level);
}

/** Chassis Evade while the Body Artifact uses the Armor Base Value path. */
export function artifactBodyChassisEvadeForWeight(weight: ArtifactArmorWeightClass): number {
  return ARTIFACT_ARMOR_CHASSIS_EVADE[weight];
}

/**
 * Only Light Armor and Veil may grow Evade as their Body Base Value.
 * Medium and Heavy always grow Armor; their Evade penalty stays fixed.
 */
export function artifactBodyArmorMayGrowEvade(weight: ArtifactArmorWeightClass): boolean {
  return weight === 'light' || weight === 'veil';
}

/**
 * @deprecated Body Armor bonus — now `artifactArmorBonusForLevel(weight, level)`.
 */
export function bodyArmorBonusForLevel(level: number): number {
  return artifactArmorBonusForLevel('light', level);
}

/** @deprecated Silver Veil / Veil Evade path (`artifactArmorEvadeForLevel('veil', …)`). */
export function noArmorEvadeForLevel(level: number): number {
  return artifactArmorEvadeForLevel('veil', level);
}

/** @deprecated Veil Evade path — Soul Sigil has 0 Armor on the Evade path. */
export function soulSigilArmorForLevel(_level: number): number {
  return 0;
}

/** @deprecated Veil Evade path — Soul Sigil keeps 0 Armor. */
export function soulSigilArmorTotalForLevel(_level: number): number {
  return 0;
}

/** Feet Evade (Lyrian Stride). L1–2=+1, L3–4=+2, … L9–10=+5. */
export function feetEvadeForLevel(level: number): number {
  return Math.ceil(clampLevel(level) / 2);
}

/** Head / Feet Armor and Evade Baseline. L1-2=+1, L3-4=+2 … L9-10=+5. */
export function minorArmorForLevel(level: number): number {
  return Math.min(5, Math.ceil(clampLevel(level) / 2));
}

/** Feet movement bonus. L1-2=+1, L3-4=+2 … L9-10=+5. */
export function feetMovementForLevel(level: number): number {
  return Math.min(5, Math.ceil(clampLevel(level) / 2));
}

/**
 * Base weapon dice from the physical Base Profile (before the per-level
 * artifact bonus):
 *   • One-handed (melee or ranged) → 2d8
 *   • Two-handed (melee or ranged) → 4d8
 *   • anything else (natural weapon / unknown) → 0 (pure per-level scaling)
 */
export function baseProfileWeaponDice(profile?: string | null): number {
  const p = String(profile || '').toLowerCase();
  if (p.includes('twohanded')) return 4;
  if (p.includes('onehanded')) return 2;
  return 0;
}

/**
 * Weapon Damage. A weapon deals its Base Profile dice (2d8 one-handed / 4d8
 * two-handed) plus +1d8 for the Artifact Level itself.
 * One-handed L1 = 3d8, L2 = 4d8; two-handed L1 = 5d8, L2 = 6d8.
 * Profiles without a base (natural / unknown) use the flat Damage Baseline:
 * Level N → Nd8.
 */
export function weaponDamageForLevel(level: number, profile?: string | null): string {
  const base = baseProfileWeaponDice(profile);
  const lvl = clampLevel(level);
  if (base > 0) return `${base + lvl}d8`;
  return `${lvl}d8`;
}

/**
 * Spell Focus baseline — 1:1 the same value as Weapon Damage for the profile,
 * but the dice boost Spell damage instead of dealing weapon damage.
 */
export function spellFocusForLevel(level: number, profile?: string | null): string {
  return `+${weaponDamageForLevel(level, profile)}`;
}

/**
 * Canonical weapon damage for a standard one/two-handed (melee or ranged)
 * Artifact Weapon, derived live from its physical Base Profile + Artifact
 * level: 2d8 (one-handed) / 4d8 (two-handed) at Level 1, plus +1d8 for that
 * level, so two-handed Level 1 is 5d8. Then +1d8 per further level.
 *
 * Returns `null` for non-weapon / custom / natural / Spell-Focus profiles
 * (base dice 0) so callers fall back to the value stored on the item. Deriving
 * live means existing artifacts always reflect the current rule even when their
 * baked `artifactWeapon.damage` predates the base-profile scaling fix.
 */
export function deriveArtifactWeaponDamage(profile: string | null | undefined, level: number): string | null {
  const base = baseProfileWeaponDice(profile);
  if (base <= 0) return null;
  return weaponDamageForLevel(level, profile);
}

/** Thrown Range baseline (Artifact Thrown property). L1=4 m … L10=24 m. */
export function thrownRangeForLevel(level: number): number {
  return artifactThrownRangeForLevel(level);
}

/** Sense depth tier word. L1-3 Detect, L4-6 Locate, L7-9 Identify, L10 Target. */
export function senseTierForLevel(level: number): string {
  return ['Detect', 'Locate', 'Identify', 'Target'][stageIndex(level)];
}

/**
 * Derive the read-only display string for a non-Special Base Value type at the
 * given level. `profile` disambiguates `evade` (body vs feet) and body armor
 * weight class for Armor / Evade paths.
 */
export function deriveBaseValueDisplay(
  type: ArtifactBaseValueType,
  level: number,
  profile?: string,
  slot: BaseValueSlotLetter = 'a',
): DerivedBaseValue {
  const tableLevel = baselineLevelForSlot(slot, level);
  if (tableLevel === 0) {
    return { display: '', derivable: true };
  }
  switch (type) {
    case 'weaponDamage':
      return { display: weaponDamageForLevel(tableLevel, profile), derivable: true };
    case 'spellFocus':
      return {
        display: `${spellFocusForLevel(tableLevel, profile)} to Spells`,
        derivable: true,
      };
    case 'thrownRange':
      return { display: `${thrownRangeForLevel(tableLevel)} m`, derivable: true };
    case 'bodyArmor': {
      const weight =
        normalizeArtifactArmorWeight(profile) ||
        (profile === 'bodyArmor' || profile === 'robe' || profile === 'noArmorBody'
          ? 'light'
          : null);
      if (weight) {
        const total = artifactArmorTotalForLevel(weight, tableLevel);
        const bonus = artifactArmorBonusForLevel(weight, tableLevel);
        const weightLabel =
          weight === 'veil' ? 'Veil' : `${weight[0]!.toUpperCase()}${weight.slice(1)}`;
        return {
          display: String(bonus),
          label: `Armor ${total} (${weightLabel})`,
          derivable: true,
        };
      }
      return { display: String(artifactArmorBonusForLevel('light', tableLevel)), derivable: true };
    }
    case 'headArmor':
      return { display: `+${minorArmorForLevel(tableLevel)} Armor`, derivable: true };
    case 'shieldValue':
      // Shield Value is per shield type (Parry +1 / Medium +4 / Tower +8); no
      // generic level scaling in the spec. Default to Medium; override allowed.
      return { display: '+4 Armor', derivable: true };
    case 'evade': {
      if (profile === 'feet') {
        return { display: `+${feetEvadeForLevel(tableLevel)} Evade`, derivable: true };
      }
      if (profile === 'headArmor') {
        return { display: `+${minorArmorForLevel(tableLevel)} Evade`, derivable: true };
      }
      const weight =
        normalizeArtifactArmorWeight(profile) ||
        (profile === 'bodyArmor' || profile === 'robe' || profile === 'noArmorBody'
          ? 'light'
          : null);
      if (weight) {
        const val = artifactArmorEvadeForLevel(weight, tableLevel);
        const signed = val > 0 ? `+${val}` : String(val);
        return { display: String(val), label: `${signed} Evade`, derivable: true };
      }
      const val = artifactArmorEvadeForLevel('light', tableLevel);
      const signed = val > 0 ? `+${val}` : String(val);
      return { display: signed + ' Evade', derivable: true };
    }
    case 'movement':
      return { display: `+${feetMovementForLevel(tableLevel)} m`, derivable: true };
    case 'sense':
      return { display: senseTierForLevel(tableLevel), derivable: true };
    case 'weaponSpecial':
      return { display: '', derivable: false };
    case 'minorFeature':
    default:
      return { display: '', derivable: false };
  }
}