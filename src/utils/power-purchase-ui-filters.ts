/**
 * UI-only filter metadata for the Character Sheet Power Purchase Dialog.
 *
 * Does NOT change Power Categories, template IDs, costs, eligibility, or combat
 * resolution. Values are discovery labels so players can find approved Actives
 * and Active Buffs without reading technical subfamilies.
 */

/** What the Active Power accomplishes (multi-label). */
export const ACTIVE_UI_EFFECTS = [
  'damage',
  'special',
  'control',
  'healing',
  'protection',
  'illusion',
  'utility',
] as const;

export type ActiveUiEffect = (typeof ACTIVE_UI_EFFECTS)[number];

/** How the Active is delivered / applied (multi-label). */
export const ACTIVE_UI_DELIVERIES = [
  'single-target',
  'area',
  'zone-persistent',
  'self',
] as const;

export type ActiveUiDelivery = (typeof ACTIVE_UI_DELIVERIES)[number];

export const ACTIVE_UI_EFFECT_LABELS: Record<ActiveUiEffect, string> = {
  damage: 'Damage',
  special: 'Special',
  control: 'Control',
  // One umbrella for Restoration, Cleanse and Damage Transfer self-heal.
  healing: 'Healing & Cleanse',
  protection: 'Protection',
  illusion: 'Illusion',
  utility: 'Utility',
};

export const ACTIVE_UI_DELIVERY_LABELS: Record<ActiveUiDelivery, string> = {
  'single-target': 'Single Target',
  area: 'Area of Effect',
  'zone-persistent': 'Zone / Persistent Area',
  self: 'Self',
};

export interface ActiveUiFilterMeta {
  effects: readonly ActiveUiEffect[];
  deliveries: readonly ActiveUiDelivery[];
}

/**
 * UI-only Active Buff focus filter (not a mechanical Power Category).
 * `all` exposes every approved buff; Defensive / Offensive narrow by purpose.
 * A buff may appear under both foci (e.g. Thorns) without duplicating list rows.
 */
export const ACTIVE_BUFF_UI_FOCI = ['defensive', 'offensive'] as const;
export type ActiveBuffUiFocus = (typeof ACTIVE_BUFF_UI_FOCI)[number];

export const ACTIVE_BUFF_UI_FOCUS_LABELS: Record<ActiveBuffUiFocus, string> = {
  defensive: 'Defensive',
  offensive: 'Offensive',
};

/**
 * Canonical Active Buff templateId → UI focus labels (multi allowed).
 * Matches FINAL_ACTIVE_BUFF_TEMPLATE_IDS (v0.9.9.6: 3 Protective Auras; 14 Special Auras).
 */
export const ACTIVE_BUFF_UI_FOCUS_BY_TEMPLATE_ID: Readonly<
  Record<string, readonly ActiveBuffUiFocus[]>
> = {
  'ab-armor': ['defensive'],
  'ab-evade': ['defensive'],
  'ab-temp-hp': ['defensive'],
  'ab-damage-reduction': ['defensive'],
  'ab-phasing': ['defensive'],
  'ab-spell-resistance': ['defensive'],
  'ab-cleanse-maintenance': ['defensive'],
  'ab-invisibility': ['defensive'],
  'ab-reinforced-parry': ['defensive'],
  'ab-reinforced-damage-negation': ['defensive'],
  'ab-intensified-absorption': ['defensive'],
  'ab-damage': ['offensive'],
  'ab-critical': ['offensive'],
  // Retaliation: defensive posture with offensive payload — discoverable in both.
  'ab-thorns': ['defensive', 'offensive'],
  'ab-armor-reduction': ['offensive'],
  'ab-enemy-evade-reduction': ['offensive'],
  'ab-spell-resistance-piercing': ['offensive'],
  'ab-special-amplification': ['offensive'],
  'ab-mending-surge': ['defensive'],
  'ab-area-expansion': ['offensive'],
  'ab-armor-aura': ['defensive'],
  'ab-evade-aura': ['defensive'],
  'ab-spell-resistance-aura': ['defensive'],
  'ab-blight-aura': ['offensive'],
  'ab-challenge-aura': ['offensive'],
  'ab-corrode-aura': ['offensive'],
  'ab-disoriented-aura': ['offensive'],
  'ab-expose-aura': ['offensive'],
  'ab-hex-aura': ['offensive'],
  'ab-lacerate-aura': ['offensive'],
  'ab-mark-aura': ['offensive'],
  'ab-root-aura': ['offensive'],
  'ab-ruin-aura': ['offensive'],
  'ab-slow-aura': ['offensive'],
  'ab-soulburn-aura': ['offensive'],
  'ab-sundered-aura': ['offensive'],
  'ab-weaken-aura': ['offensive'],
};

/**
 * Complete auditable mapping: every selectable Active templateId → UI filters.
 * Derived from real template mechanics (damage riders, specialSlot, aoe/range,
 * cleanse/heal/control/illusion/barrier/mental), not from Kind labels alone.
 *
 * Templates may list multiple effects and deliveries. Filter dimensions AND
 * across Effect / Delivery / Special; within a dimension, any listed label matches.
 */
export const ACTIVE_UI_FILTER_BY_TEMPLATE_ID: Readonly<Record<string, ActiveUiFilterMeta>> = {
  // Damage transfer (Vampyr) — damage + self-heal on real HP loss
  'active-melee-single-target-damage-transfer': {
    effects: ['damage', 'healing'],
    deliveries: ['single-target'],
  },
  'active-ranged-single-target-damage-transfer': {
    effects: ['damage', 'healing'],
    deliveries: ['single-target'],
  },

  // Instant Single-Special (Special-only ST — no damage axis)
  'active-melee-instant-special-t3': { effects: ['special'], deliveries: ['single-target'] },
  'active-ranged-instant-special-t3': { effects: ['special'], deliveries: ['single-target'] },
  'active-melee-instant-special-t4': { effects: ['special'], deliveries: ['single-target'] },
  'active-ranged-instant-special-t4': { effects: ['special'], deliveries: ['single-target'] },
  'active-melee-instant-special-t5': { effects: ['special'], deliveries: ['single-target'] },
  'active-ranged-instant-special-t5': { effects: ['special'], deliveries: ['single-target'] },
  'active-melee-instant-special-t6': { effects: ['special'], deliveries: ['single-target'] },
  'active-ranged-instant-special-t6': { effects: ['special'], deliveries: ['single-target'] },

  // Limited Instant Damage (Batch 5 C07) — shared Safe Haven charge; ×4 printed Power Dice
  'active-melee-limited-single': { effects: ['damage'], deliveries: ['single-target'] },
  'active-ranged-limited-single': { effects: ['damage'], deliveries: ['single-target'] },
  'active-melee-limited-aoe': { effects: ['damage'], deliveries: ['area', 'self'] },
  'active-ranged-limited-aoe': { effects: ['damage'], deliveries: ['area'] },

  // Instant AoE Special (0 Power dice — Special-only; UI label "special" not "damage")
  'active-melee-aoe-damage-t3': { effects: ['special'], deliveries: ['area', 'self'] },
  'active-melee-aoe-damage-t4': { effects: ['special'], deliveries: ['area', 'self'] },
  'active-melee-aoe-damage-t5': { effects: ['special'], deliveries: ['area', 'self'] },
  'active-melee-aoe-damage-t6': { effects: ['special'], deliveries: ['area', 'self'] },
  'active-ranged-aoe-damage-t3': { effects: ['special'], deliveries: ['area'] },
  'active-ranged-aoe-damage-t4': { effects: ['special'], deliveries: ['area'] },
  'active-ranged-aoe-damage-t5': { effects: ['special'], deliveries: ['area'] },
  'active-ranged-aoe-damage-t6': { effects: ['special'], deliveries: ['area'] },

  // Persistent zones — Special auto-apply hazard fields (no damage rider)
  'active-ranged-zone-t3': { effects: ['special'], deliveries: ['zone-persistent'] },
  'active-ranged-zone-t4': { effects: ['special'], deliveries: ['zone-persistent'] },
  'active-ranged-zone-t5': { effects: ['special'], deliveries: ['zone-persistent'] },
  'active-ranged-zone-t6': { effects: ['special'], deliveries: ['zone-persistent'] },

  // Control (Push / Pull)
  'active-melee-control-push-pull': { effects: ['control'], deliveries: ['single-target'] },
  'active-ranged-control-push-pull': { effects: ['control'], deliveries: ['single-target'] },

  // Cleanse (listed under Healing & Cleanse)
  'active-melee-single-cleanse': { effects: ['healing'], deliveries: ['single-target'] },
  'active-ranged-single-cleanse': { effects: ['healing'], deliveries: ['single-target'] },
  'active-melee-aoe-cleanse': { effects: ['healing'], deliveries: ['area', 'self'] },
  'active-ranged-aoe-cleanse': { effects: ['healing'], deliveries: ['area'] },

  // Scarred Bar Restoration
  'active-melee-health-level-heal': { effects: ['healing'], deliveries: ['single-target'] },
  'active-ranged-health-level-heal': { effects: ['healing'], deliveries: ['single-target'] },
  'active-melee-aoe-restoration': { effects: ['healing'], deliveries: ['area', 'self'] },
  'active-ranged-aoe-restoration': { effects: ['healing'], deliveries: ['area'] },

  // Barrier
  'active-ranged-barrier': { effects: ['protection'], deliveries: ['area', 'zone-persistent'] },

  // Illusion (sensory images)
  'active-ranged-illusion-image': { effects: ['illusion'], deliveries: ['single-target', 'area'] },

  // Weapon attacks
  'active-melee-weapon-single': { effects: ['damage'], deliveries: ['single-target'] },
  'active-ranged-weapon-single': { effects: ['damage'], deliveries: ['single-target'] },
  'active-melee-weapon-aoe': { effects: ['damage'], deliveries: ['area', 'self'] },
  'active-ranged-weapon-aoe': { effects: ['damage'], deliveries: ['area'] },
  // Split / Autofire: discrete multi-target chains (shape:'weapon'), not radius AoE
  'active-melee-weapon-split': { effects: ['damage'], deliveries: ['single-target'] },
  'active-ranged-weapon-split': { effects: ['damage'], deliveries: ['single-target'] },
  'active-ranged-weapon-autofire': { effects: ['damage'], deliveries: ['single-target'] },

  // Mental
  'active-mental-control': { effects: ['control'], deliveries: ['single-target'] },
  'active-mind-illusion': { effects: ['illusion'], deliveries: ['single-target', 'area'] },
  'active-mind-probe': { effects: ['utility'], deliveries: ['single-target'] },
};

/**
 * Specials that also make a Special-slot Active discoverable under another
 * Effect (UI only). Root stops movement → Control, next to Push / Pull.
 */
export const ACTIVE_UI_EFFECTS_BY_SPECIAL: Readonly<Record<string, readonly ActiveUiEffect[]>> = {
  root: ['control'],
};

/** Retired Effect keys still accepted from old filter state. */
const ACTIVE_UI_EFFECT_ALIASES: Readonly<Record<string, ActiveUiEffect>> = {
  cleanse: 'healing',
};

export function getActiveUiFilterMeta(templateId: string): ActiveUiFilterMeta | null {
  const id = String(templateId || '').trim();
  return ACTIVE_UI_FILTER_BY_TEMPLATE_ID[id] ?? null;
}

export function activeMatchesUiEffect(
  templateId: string,
  effect: string | null | undefined,
  specialKey?: string | null,
): boolean {
  const raw = String(effect || '').trim();
  if (!raw) return true;
  const key = ACTIVE_UI_EFFECT_ALIASES[raw] ?? raw;
  const meta = getActiveUiFilterMeta(templateId);
  if (!meta) return true; // unmapped templates stay visible under Any / still discoverable
  if (meta.effects.includes(key as ActiveUiEffect)) return true;
  const bySpecial = ACTIVE_UI_EFFECTS_BY_SPECIAL[String(specialKey || '').trim().toLowerCase()];
  return !!bySpecial?.includes(key as ActiveUiEffect);
}

export function activeMatchesUiDelivery(templateId: string, delivery: string | null | undefined): boolean {
  const key = String(delivery || '').trim();
  if (!key) return true;
  const meta = getActiveUiFilterMeta(templateId);
  if (!meta) return true;
  return meta.deliveries.includes(key as ActiveUiDelivery);
}

export function getActiveBuffUiFoci(templateId: string): readonly ActiveBuffUiFocus[] {
  return ACTIVE_BUFF_UI_FOCUS_BY_TEMPLATE_ID[String(templateId || '').trim()] ?? [];
}

/** True when focus is empty/`all`, or the buff lists that focus. */
export function activeBuffMatchesUiFocus(
  templateId: string,
  focus: string | null | undefined,
): boolean {
  const key = String(focus || '').trim().toLowerCase();
  if (!key || key === 'all') return true;
  const foci = getActiveBuffUiFoci(templateId);
  if (!foci.length) return true; // unmapped stay visible under Any/All
  return foci.includes(key as ActiveBuffUiFocus);
}

export function labelActiveUiEffect(key: string): string {
  return ACTIVE_UI_EFFECT_LABELS[key as ActiveUiEffect] || key;
}

export function labelActiveUiDelivery(key: string): string {
  return ACTIVE_UI_DELIVERY_LABELS[key as ActiveUiDelivery] || key;
}
