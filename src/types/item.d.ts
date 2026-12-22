/**
 * Type definitions for Mastery System Items
 */

export interface MasteryItemData {
  type: 'power' | 'echo' | 'schtick' | 'artifact' | 'condition' | 'weapon' | 'armor' | 'shield' | 'gear';
  system: PowerData | EchoData | SchtickData | ArtifactData | ConditionData | WeaponData | ArmorData | ShieldData | GearData;
}

// === Base Item Data (common to all items) ===
export interface BaseItemData {
  description: string;
  inventorySize: string; // e.g., "1x1", "2x1", "L", "2x2", etc.
  baseDamage: string; // e.g., "1d8", "2d8", "3d8", "4d8", "5d8" or empty
  specials: string[]; // Maximum 3 specials
}

// === Power Structure Types (New Structure) ===

export type PowerCategory = 'active' | 'activeBuff' | 'reaction' | 'passive' | 'movement';
export type PowerActionCost = 'attack' | 'movement' | 'full' | 'reaction' | 'none';
/** Power rank / spell level (1..16). */
export type PowerLevelKey =
  | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8'
  | '9' | '10' | '11' | '12' | '13' | '14' | '15' | '16';
export type PowerRollKind = string;

/** Casting attribute available when an Active is turned into a Spell. */
export type CastingAttribute = 'intellect' | 'resolve' | 'influence' | 'wits';

/** How an Active reaches its target (Core: Delivery: Martial, Spell or Trap). */
export type PowerDelivery = 'martial' | 'spell' | 'trap';
/**
 * How a Spell resolves. Saving throws were removed from the rules — every
 * Spell now resolves through the caster's roll (attack vs Evade / Casting TN).
 */
export type SpellResolution = 'spellAttack';
/** Tier of the Special slot on an Active damage template (cf. Actives.md). */
export type ActiveSpecialTier = 3 | 4 | 5 | 6;

export interface RangeSpec {
  kind: 'self' | 'touch' | 'melee' | 'distance';
  m?: number;
  note?: string;
}

/** Who is affected inside the AoE (distinct from `targets` = max count). */
export type AoeTargetFilter =
  | 'enemies'
  | 'allies'
  | 'allCreatures'
  | 'self'
  | 'sameAsAttackTarget'
  | 'attacker';

/** Where the AoE is centered (merged primitive: logical `area.center`). */
export type AoeCenter = 'self' | 'targetPoint' | 'targetCreature';

export interface AoeSpec {
  shape: 'radius' | 'cone' | 'line' | 'burst' | 'none' | 'single' | 'weapon' | 'aura' | 'zone';
  m?: number;
  /** Radius or zone size in meters (synonym-friendly with JSON `sizeM`). */
  radiusM?: number;
  /** Optional alias for `radiusM` / primary span in meters (import / docs). */
  sizeM?: number;
  lengthM?: number;
  widthM?: number;
  angleDeg?: number;
  /** Max targets or weapon-style count — not the same as `targetFilter`. */
  targets?: number;
  /** Optional: only enemies, only allies, etc. */
  targetFilter?: AoeTargetFilter;
  /** Optional: self-centered vs point vs creature anchor. */
  center?: AoeCenter;
  note?: string;
}

export interface DurationSpec {
  kind:
    | 'instant'
    | 'endOfTurn'
    | 'untilStartOfNextTurn'
    | 'rounds'
    | 'masteryRounds'
    | 'masteryRankRounds'
    | 'untilNextTurn'
    | 'untilUsed'
    | 'untilBroken'
    | 'scene';
  /** For kind `rounds` (and legacy numeric durations). */
  rounds?: number;
  note?: string;
}

export interface EffectSpec {
  text: string;
  dice?: string; // OPTIONAL and has NO TYPE - just untyped dice like "4d8"
}

/**
 * One applied special on a power row (`specials` array).
 * Canonical persisted form: lowercase `key` + optional `rank` (see `normalizePowerSpecial`).
 * `type` / `value` exist only as import aliases and are stripped on persist.
 */
export interface PowerSpecial {
  key: string;
  /** @deprecated Import-only alias for `key`; use `key` after normalization. */
  type?: string;
  rank?: number;
  /** @deprecated Import-only alias for `rank`; use `rank` after normalization. */
  value?: number;
  raiseCost?: number;
  note?: string;
  /** Default target when not the primary power target, e.g. attacker, self. */
  target?: string;
  /** Machine or narrative condition for this special only. */
  condition?: string;
  duration?: string;
  /** When this special applies, e.g. onHit. */
  applyOn?: string;
}

export type RaiseUpgrade =
  | { kind: 'rangePlus'; m: number; raiseCost: number }
  | { kind: 'aoeRadiusPlus'; m: number; raiseCost: number }
  | { kind: 'specialPlus'; key: string; delta: number; raiseCost: number }
  | { kind: 'custom'; text: string; raiseCost: number };

/**
 * Suggested `mechanics.trigger` values (extensible string).
 */
export type PowerMechanicsTrigger =
  | 'onUse'
  | 'onHit'
  | 'onMiss'
  | 'endOfTurn'
  | 'startOfTurn'
  | 'afterAttack'
  | (string & {});

export interface PowerLevelRow {
  type: string; // Table "Type" column like "Melee", "Ranged", "Buff", or "Passive, Defensive" etc
  range: RangeSpec | null;
  aoe: AoeSpec | null;
  duration: DurationSpec;
  /**
   * Narrative / UI copy only — never the mechanical source of truth.
   * SoT: `specials`, `aoe`, `range`, `duration`, `mechanics`.
   */
  effect: EffectSpec;
  /** Direct specials applied by this rank (not duplicated under `mechanics`). */
  specials: PowerSpecial[];
  trigger?: string;
  lvl?: number;
  /**
   * Optional structured mechanics block. When present the aggregator in
   * prepareDerivedData() and the roll-handler read numeric/diced bonuses
   * from here instead of parsing `effect.text`. Powers without a mechanics
   * block fall back to purely descriptive behavior (GM-ruling only).
   */
  mechanics?: PowerMechanics;
}

/**
 * Structured, machine-readable description of what a power's effects do at
 * a given rank. This is the Source-of-Truth for the aggregator — `effect.text`
 * stays around for flavor and display, but numeric/diced bonuses live here.
 *
 * Do not duplicate the same direct specials as in `PowerLevelRow.specials`;
 * use `modifySpecial`, `grantNextHitEffect`, `healing`, riders, limits, and gates here.
 *
 * Powers that cannot be reduced to this schema (bespoke auras, narrative
 * compound lines, etc.) simply omit `mechanics` and keep running as they do
 * today (GM-ruling).
 */

/** Structured healing (merged primitive; narrative heal may stay in `effect.text`). */
export interface PowerMechanicsHealing {
  flat?: string;
  target?: string;
  condition?: string;
  trigger?: string;
  maxTargets?: number;
}

export type ModifySpecialMode =
  | 'increaseExisting'
  | 'decreaseExisting'
  | 'setIfHigher'
  | 'consume'
  | 'remove'
  | 'refreshDuration';

/** Modify stacks or duration of an existing special on a creature (declarative / future runtime). */
export interface PowerMechanicsModifySpecial {
  type: string;
  mode: ModifySpecialMode;
  amount?: number;
  /** Pool-reducing Specials (Challenge, Disoriented, Soulburn, Weaken) when their curve differs. */
  poolAmount?: number;
  minExisting?: number;
  maxValue?: number;
  target?: string;
  condition?: string;
}

/**
 * Next qualifying hit / spell riders (merged primitive; broader than a single special).
 * `specials` may be edited via raw JSON on the mechanics block when needed.
 */
export interface PowerMechanicsGrantNextHitEffect {
  damageRiderFlat?: string;
  specials?: PowerSpecial[];
  expires: string;
  qualifier?: string;
  condition?: string;
}

/**
 * Event-triggered slice of a mechanics block. Each sub-object describes
 * what fires on that specific combat event. Extend by adding new keys as
 * the runtime learns to handle additional triggers — unknown keys are
 * safely ignored by the dispatcher.
 */
export interface PowerMechanicsTriggers {
  /**
   * Fires once per combat for the owning actor, at `combatStart`. Values
   * with a dice-string (e.g. `'1d8'`) are rolled exactly once and the
   * resulting pool is persisted until `combatEnd`. Plain numeric strings
   * (e.g. `'3'`) act the same but without a roll. Non-stacking vs. itself.
   */
  combatStart?: {
    /** Temp HP pool to create. Dice-string or flat numeric string. */
    tempHP?: string;
    /** Phasing charges granted at combat start (passive base). */
    phasingCharges?: number;
  };
  /**
   * Fires at the owning actor's own turn-start. The declared value is
   * interpreted as a refresh floor for *this source only*: the pool is
   * raised to at least the declared number (rolled once per turn for dice
   * strings). Between turn-starts the pool can be reduced to 0 by damage;
   * the next turn-start refreshes again. Non-stacking vs. itself.
   */
  turnStartSelf?: {
    /** Temp HP refresh value. Dice-string or flat numeric string. */
    tempHP?: string;
  };
}

export interface PowerMechanics {
  /** Flat Armor bonus/malus (before equipment scaling). */
  armor?: number;
  /**
   * Attacker-side Armor Reduction for this Passive / Active Buff holder's
   * eligible damaging Attacks/Spells. Never lowers listed Armor on the sheet.
   */
  armorReduction?: number;
  /** Active Buff: Armor Reduction Aura — hostile targets in radius. */
  armorReductionAura?: { reduction: number; radiusM: number };
  /** Active Buff: Allied Damage Aura — other allied non-Summons in radius. */
  alliedDamageAura?: { dice: number; radiusM: number };
  /** Active Buff: Area Expansion — extra meters on instant circular AoE. */
  areaExpansionM?: number;
  /** Flat Evade bonus/malus. */
  evade?: number;
  /** Flat Initiative bonus added to the initial Initiative Score (before the Initiative Shop). */
  initiative?: number;
  /**
   * Reaction: flat Initiative added to the current Initiative Score after the
   * triggering attack fully resolves. Does not open the Initiative Shop.
   */
  initiativeGain?: number;
  /** Bonus d8 dice on the initiative roll. */
  initiativeD8?: number;
  /** Temp HP gained when the effect applies, as a dice string (e.g. "1d8") or flat ("3"). */
  tempHP?: string;
  /** HP regen per tick (end of turn / Mastery Rank rounds, per category). */
  regen?: number;

  /**
   * Damage Transfer (Vampyr). After this hit's damage resolution, the attacker
   * heals HP equal to the real HP this one damage instance removed from the
   * target. Not a separate heal roll and not Life Absorption.
   */
  damageTransfer?: boolean;

  /**
   * Special-only Attack: zero direct damage (no Power / Weapon / Spell Focus
   * pool, no Damage Roll, no Combat Damage Raises, no Maximization). On-hit
   * Specials still apply after a successful Attack / Casting delivery.
   */
  specialOnly?: boolean;
  /** Persistent Special Zone placement / maintenance (Z02–Z06). */
  persistentZone?: boolean;

  /**
   * Spell Resistance — increases Final Spell TN (not Spell Base TN) of
   * Spell-tagged Powers against this actor. Ward passives / Spell Resistance
   * active buffs only.
   */
  spellResistance?: number;
  /**
   * Active Buff: Damage Negation Pool — temporary DN points for the current
   * Round (spent before Passive Reserve). Refreshed at Preparation while maintained.
   */
  damageNegation?: number;
  /** Printed Temporary DN pool size for refresh (Active Buff DN Pool). */
  damageNegationPoolMax?: number;
  /**
   * Active Buff Temporary HP refreshes during Preparation (once per Round),
   * not at the owner's Start of Turn.
   */
  preparationTempHP?: boolean;
  /** Active Buff: Parry Recovery — maximum Parry refunded per Round. */
  parryRecoveryPerRound?: number;
  /** Reaction may be used again this Round. Each use still costs 1 Reaction. */
  repeatable?: boolean;
  /** Parry + Attack Reflection — redirect original payload; per-Combat cap is MR-based. */
  attackReflection?: boolean;

  /**
   * Recurring self-Cleanse at the start of each turn. The value may be
   * distributed freely across eligible Specials (Cleanse rule).
   * Passive: Self Cleanse / Active Buff: Self Cleanse.
   */
  cleanseMaintenance?: number;
  /** Passive: Enemy Evade Reduction — cut to target Evade vs owner's Martial attacks. */
  enemyEvadeReduction?: number;
  /** Passive: Spell Resistance Piercing — ignore this much SR vs owner's Spells. */
  spellResistancePiercing?: number;
  /** Passive: Special Amplification — +N to eligible delivered numeric Special(X). */
  specialAmplification?: number;
  /** Active Buff: Special Amplification — stacks with the Passive. */
  specialAmplificationBuff?: number;
  /** Passive: Mending Reserve — daily Restoration Limit bonus. */
  mendingReserveLimit?: number;
  /** Passive: Mending Reserve — Cleanse bonus. */
  mendingReserveCleanse?: number;
  /** Active Buff: Mending Surge — extra Bars per Restoration use. */
  mendingSurgeBars?: number;
  /** Active Buff: Mending Surge — Cleanse bonus. */
  mendingSurgeCleanse?: number;
  /** Passive: Speed — flat meters added once to the Speed statistic. */
  speedBonus?: number;
  /** Passive / Active Buff: Thorns — Nd8 retaliation on final HP damage. */
  thornsDice?: number;

  /**
   * Ward — reduces every incoming eligible hostile Special(X) by this value
   * before it is applied (Players Guide "Ward"). Ward passives only.
   */
  wardIncoming?: number;
  /** Passive: Fortitude — normal Health Bars use Vitality × this (4 = no change). */
  healthBarMultiplier?: number;
  /** Passive: Absorption — Temporary Colorless Stones per Scarred Health Bar. */
  absorptionStonesPerTrigger?: number;
  /** Reaction: Absorption Surge — extra Temporary Colorless Stones once per triggering damage instance. */
  absorptionSurgeStones?: number;
  /** Active Buff: Absorption Stone Increase — extra Stones on first eligible trigger per Round. */
  absorptionStoneIncrease?: number;

  /**
   * Invisibility Bonus — raises Perception TN to locate/target/read you
   * (Passive: Invisibility / Active Buff: Invisibility). Not Evade.
   */
  invisibilityBonus?: number;
  /**
   * How many Special Combat Senses Passive: Invisibility may block
   * (chosen senses; runtime fills defaults until chosen on the power).
   */
  blockedSpecialSenseSlots?: number;

  /**
   * Percentage-based Damage Reduction applied to incoming damage AFTER flat
   * Armor mitigation. Closed subsystem: may only originate from the three
   * sanctioned power lines (`Damage Reduction` passive, `Unyielding Shell`
   * active buff, `Unyielding Intercept` reaction). The aggregator enforces
   * gating rules: Buff/Reaction bonuses only count if a Passive DR source is
   * active; otherwise they contribute 0.
   * Range: 0–100 (percentage points). Aggregated additively per rule table.
   */
  damageReductionPct?: number;

  /**
   * Declares this power as a Split Attack. Runtime splits the Attack/Casting
   * Pool between strikes (accuracy). Each successful strike deals full weapon
   * + power damage. Power-declared (not a runtime toggle).
   */
  splitAttack?: boolean;

  /**
   * Declares this power as Autofire. This is an attack *mode*, not a Special:
   * it does not appear in the Raise-Special catalog. Before rolling, declare an
   * ordered chain of up to `1 + extraTargets` creatures. Every target after the
   * first must be within 4 m of the previous target and within Range. One
   * Attack Roll is compared against each target's Evade in order; the first
   * miss ends the chain. No Raises are required for target count. Every hit
   * receives the full printed payload. Dive for Cover cannot be used.
   */
  autofire?: {
    /** Maximum additional targets after the first (Autofire(X) = X). */
    extraTargets: number;
  };

  /**
   * Phasing subsystem — a premium, closed defensive axis. Only the three
   * sanctioned powers (`Ghostform` passive, `Ghost Mantle` active buff,
   * `Ghost Slip` reaction) may declare this field. The passive grants base
   * charges at combat start, the buff augments existing charges by +1 (only
   * if a passive base already exists), the reaction grants one charge for
   * exactly the triggering hit.
   */
  phasing?: {
    /** Passive: grant N base charges on combatStart. Idempotent per combat. */
    combatStart?: { charges: number };
    /** Active buff: add N charges to an existing passive base. */
    augment?: { addCharges: number };
    /** Reaction: grant one charge for exactly the triggering attack. */
    reactionSingleHit?: boolean;
  };

  /**
   * Active Buff: Critical(X) — X Critical-capable attacks per Round.
   * (Not Passive: Critical combat charges — see passiveCritical.)
   */
  critical?: number;

  /** Passive: Critical — free Critical(1) designations per Combat. */
  passiveCritical?: {
    combatStart?: { charges: number };
  };

  /**
   * Auto-fail condition metadata — declarative mapping from this condition
   * (when present on an actor) to forced skill/attack fails. Currently only
   * `Disoriented` consumes this at runtime via `autoFail.checkTags`; the
   * `attackDicePenalty` is applied to any attack whose weapon/power carries
   * a matching tag, and the penalty scales with condition rank.
   * Status-effect keyed; not a power-level mechanic.
   */
  autoFail?: {
    /** Force check failure if the check carries any of these tags. */
    checkTags?: string[];
    /** Subtract `perRank * rank` attack dice for sight-based / tagged attacks. */
    attackDicePenalty?: { tags: string[]; perRank: number };
  };

  /**
   * Action-lock metadata for conditions like Stunned. Subtracts from the
   * actor's available attack actions for the current round (clamp ≥ 0).
   * Status-effect keyed; not a power-level mechanic.
   */
  actionLock?: {
    /** Attack actions lost; 'perRank' means condition rank, number is flat. */
    attackActions: 'perRank' | number;
  };

  /** Generic heal dice or flat (aggregator lists under breakdown.healing). */
  healing?: PowerMechanicsHealing;

  /**
   * Scarred Bar Restoration / Heal HLR: Scarred Health Bars reopenable from this
   * Power's Safe Haven Rest pool (not HP dice).
   */
  healthLevelRecovery?: number;

  /**
   * R-05 Passive: Restoration — Scarred Health Bars the bearer may restore (full HP)
   * per period. Not turn-start HP regen.
   */
  scarredBarRestoration?: {
    pool: number;
    period: 'tyhranDay' | 'safeHavenRest';
    target: 'self' | 'target' | 'allies';
  };

  /** Change an existing special stack (Walking Furnace, cleanse, consume Bulwark, …). */
  modifySpecial?: PowerMechanicsModifySpecial;

  /**
   * Prepared rider on next qualifying hit/spell. Automatic combat application is not
   * implied — stored for tooling, editor, and future roll pipeline.
   */
  grantNextHitEffect?: PowerMechanicsGrantNextHitEffect;

  /** When this block’s non-damage effects fire, if distinct from row `trigger`. */
  trigger?: PowerMechanicsTrigger;

  /**
   * Free-form condition when `condition` enum is insufficient. Do not set both
   * `condition` and `conditionExpr` for the same gate; persist strips `conditionExpr` if `condition` is set.
   */
  conditionExpr?: string;

  /**
   * @deprecated Import-only alias for `usageLimit`. Stripped on persist; use `usageLimit` only.
   */
  triggerLimit?: { per: 'round' | 'combat' | 'day'; max: number };

  /** Dice-pool bonus/malus for specific roll kinds (attack, skill, damage). */
  rollDice?: { attack?: number; skill?: number; damage?: number };

  /**
   * Optional damage rider applied when attacking with this power (or when
   * another active power of the actor rolls damage — context-dependent
   * based on applyWhen).
   */
  damageRider?: {
    flat?: string;                                                        // "+1d8"
    vsCondition?: 'mark' | 'ruin' | 'challenge' | 'slow' | 'hex';  // only when target has condition
    vsConditionDamage?: string;                                           // "+2d8" extra under condition
  };

  /** Flat movement bonus in meters. For Phase Passage this is material thickness, not travel. */
  movementBonus?: number;
  /** Which of the ten Movement Powers this row is. */
  movementMode?: string;
  /** Leap vertical cap. Not added to the horizontal cap. */
  verticalMeters?: number;
  /** Phase Passage cumulative material thickness. Stone move-distance bonuses do not raise it. */
  materialThicknessMeters?: number;
  /** Trample contact damage, in d8. Not an attack rider. */
  trampleDice?: number;
  /** Printed dash: this Power Level cannot be used. */
  movementUnavailable?: boolean;
  /** Ignore difficult-terrain movement penalties. */
  ignoreTerrain?: boolean;

  /**
   * Event-based triggers for this mechanics block. Where the top-level
   * fields (`armor`, `evade`, …) describe *continuous* modifiers while
   * `applyWhen` is satisfied, `triggers.*` declares discrete effects that
   * fire on a specific combat event and may persist with their own
   * lifetime (e.g. a once-per-combat Temp HP roll that survives until
   * combat end).
   *
   * Currently implemented consumers (see `src/combat/passive-triggers.ts`):
   * - `combatStart.tempHP`: rolled once at combat start, kept until combat
   *   end. Non-stacking vs. itself.
   * - `turnStartSelf.tempHP`: refreshed on the owner's turn-start to at
   *   least the declared value. Non-stacking vs. itself.
   *
   * Future-reserved (declarative only, no runtime yet): `turnEndSelf`,
   * `roundStart`, `onceHexedHitPerRound`.
   */
  triggers?: PowerMechanicsTriggers;

  /**
   * When this mechanics block is active.
   * - passive-slotted-active: Passive sitting in a slot that is toggled active.
   * - activeBuff-active: An ActiveEffect flagged activeBuff is currently running.
   * - reaction-once-per-round: Applies when the reaction triggers; limited to 1/round.
   * - attack-rider: Only applies when the actor makes this specific power's attack.
   * - manual: GM applies at their discretion; aggregator ignores unless force-flagged.
   */
  applyWhen:
    | 'passive-slotted-active'
    | 'activeBuff-active'
    | 'reaction-once-per-round'
    | 'attack-rider'
    | 'manual';

  /** Duration family (ignored for passive-slotted-active — those run as long as active). */
  duration?: 'masteryRankRounds' | 'untilNextTurn' | 'scene' | 'instant';

  /** Per-round / per-combat / per-day usage limit (e.g. "first time each round"). */
  usageLimit?: { per: 'round' | 'combat' | 'day'; max: number };

  /** Gate the whole mechanics block behind a condition on the target/self. */
  condition?:
    | 'targetMark'
    | 'targetRuin'
    | 'targetChallenge'
    | 'targetSlow'
    | 'targetHex'
    | 'self-hp-below-50'
    | null;

  /** Passive Special Aura. The chosen Special is stored on the passive, not here. */
  specialAura?: { radiusM: number; step: 1 };
  specialAuraUnavailable?: boolean;
  /** Active Buff: extra damage dice for the owner's own Summons inside the radius. */
  summonDamageAura?: { dice: number; radiusM: number };
  /** Active Buff: extra Armor for the owner's own Summons inside the radius. */
  summonArmorAura?: { armor: number; radiusM: number };
  /** Protective Aura (Armor / Evade / Spell Resistance) — caster and allies in radius; highest Active Buff bonus wins. */
  protectiveAura?: { stat: 'armor' | 'evade' | 'spellResistance'; value: number; radiusM: number };
  /** End-of-turn pulse for Damage Aura and Healing Aura only. */
  auraPayload?: {
    kind: 'damage' | 'healing' | 'special';
    /** Damage / Healing dice (e.g. "5d8"). */
    dice?: string;
    /** Chosen Special key for special auras (e.g. "ruin"). */
    special?: string;
    /** Special(X) magnitude for special auras. */
    x?: number;
    /** Who the aura affects when it triggers. */
    targets: 'enemies' | 'allies' | 'allCreatures';
    radiusM: number;
  };
  /**
   * Active Buff Special Aura (Batch 8 / Z05): automatic Special(X) field.
   * Owner is immune; every other creature in radius is affected once per Round.
   */
  activeSpecialAura?: {
    special:
      | 'blight'
      | 'challenge'
      | 'corrode'
      | 'disoriented'
      | 'expose'
      | 'hex'
      | 'lacerate'
      | 'mark'
      | 'root'
      | 'ruin'
      | 'slow'
      | 'soulburn'
      | 'sundered'
      | 'weaken';
    rank: number;
    radiusM: number;
  };

  /**
   * Growth Form package (Titan-style size buff). Damage/Armor are carried via
   * the normal `damageRider`/`armor`/`evade`/`initiativeD8` fields; this block
   * holds the size/footprint/reach/stability rider. NOTE: the visible token
   * Token resize is applied for Artifact Growth Form. Reach, forced-movement
   * reduction, and Prone resistance are read by `growth-form.ts`.
   */
  growthForm?: {
    /** Size stage label (e.g. "Large Form"). */
    sizeStage: string;
    /** Number of connected hexes the form occupies. */
    footprintHexes: number;
    /** Melee/touch reach bonus in metres (0 = none). */
    reachBonusM: number;
    /** Push / Pull / forced-movement reduction in metres (0 = none). */
    pushReductionM: number;
    /** Prone resistance band granted by the current stage. */
    proneImmunity: 'none' | 'smaller' | 'standard';
    /** Physical-skill d8 penalty (except Strength/Body), 0 = none. */
    physicalSkillPenaltyD8?: number;
  };
}

export interface PowerCostLimit {
  per: 'round' | 'combat' | 'day' | 'week';
  uses: number;
}

export interface PowerCost {
  action?: PowerActionCost;
  stones?: number;
  charges?: number;
  limit?: PowerCostLimit;
}

/** Slot on an Active template declaring which Specials can be chosen at item creation. */
export interface ActiveSpecialSlot {
  tier: ActiveSpecialTier;
  eligibleSpecialKeys: string[];
}

/** The Special the user picked when adding an Active variant from the catalog. */
export interface ChosenSpecial {
  key: string;
  tier: ActiveSpecialTier;
}

/** Template-side hints that pre-fill the Spell configuration when an Active is
 *  turned into a Spell. Never persisted on the Item, lives only on the template. */
export interface SpellHints {
  defaultResolution: SpellResolution;
  /** Future: map a chosenSpecial.key → casting attribute. */
  attributeBySpecial?: Record<string, CastingAttribute>;
}

// Embedded Power Data (the canonical Power definition — shared by templates and items)
export interface EmbeddedPowerData {
  id?: string;
  /** @deprecated Tree depth (1 = root). UI label only — no longer used under Templates. */
  treeDepthDefined?: number;
  name: string;
  /** Narrative flavor copied to power items when added to a character */
  fluff?: string;
  category: PowerCategory;
  tags: string[]; // e.g. "spell", "charged", etc

  /** Template identifier in kebab-case (e.g. "movement-teleport", "active-melee-instant-special-t3"). */
  templateId?: string;
  /** Display name of the template without the category prefix (e.g. "Teleport"). */
  templateName?: string;
  /** Subfamily key inside the category (e.g. "teleport", "damage-single", "combined"). */
  subfamily?: string;
  /** Only on Active damage templates — declares the Special slot. */
  specialSlot?: ActiveSpecialSlot;
  /** Only on Active items that were instantiated from a template with a slot. */
  chosenSpecial?: ChosenSpecial;
  /** Template-side defaults for Active-as-Spell. Never persisted on the item. */
  spellHints?: SpellHints;

  /** Item-only: the user turned this Active into a Spell at creation time. */
  isSpell?: boolean;
  /** Item-only: Active Delivery fixed at learning; '' = player still has to choose. */
  delivery?: PowerDelivery | '';
  /** Item-only: which attribute the Spell is cast with. Required if isSpell. */
  castingAttribute?: CastingAttribute;
  /** Item-only: chosen resolution mode for the Spell. */
  spellResolution?: SpellResolution;
  /**
   * Limited Instant Damage Attack (Batch 5 C07). Template and item flag.
   * Spends the character's one global Limited charge at declaration; ×4 printed
   * Power Dice once at resolution.
   */
  limited?: boolean;
  /** Item-only reserved: future Overcast stacks (rules pending). */
  overcast?: number;

  cost: PowerCost;
  trigger?: string; // mainly for reaction/passive
  roll?: {
    kind: PowerRollKind;
    attribute?: string;
    vs?: string;
  };
  levels: Record<PowerLevelKey, PowerLevelRow>;
  /** Optional echo-gating: power is only offered in the picker if the actor's Echo key matches one of these values. */
  requiresEcho?: string[];
  /**
   * Power-level default mechanics block (applies when a rank-specific
   * `levels[rank].mechanics` is not set). Useful when the mechanics are
   * identical across all ranks of the power.
   */
  mechanics?: PowerMechanics;
}

// Legacy alias for backwards compatibility
export interface NewArtifactPowerData extends EmbeddedPowerData {
  rank?: number; // Legacy field - kept for backwards compatibility
}

// === Legacy Artifact Power Data (for backwards compatibility) ===
export interface ArtifactPowerData {
  name: string;
  powerType: 'active' | 'buff' | 'utility' | 'passive' | 'reaction' | 'movement';
  level: number;
  tree: string;
  tags: string[]; // Can include "spell", "charged", etc.
  range: string;
  aoe: string;
  duration: string;
  effect: string;
  specials: string[];
  ap: number;
  cost: {
    action: boolean;
    movement: boolean;
    reaction: boolean;
    stones: number;
    charges: number;
  };
  roll: {
    attribute: string;
    tn: number;
    damage: string;
    healing: string;
    raises: string;
  };
  requirements: {
    masteryRank: number;
    other: string;
  };
}

// === Power Data (Item-level Power, supports both old and new format) ===
export interface PowerData extends BaseItemData {
  // Legacy fields (for backwards compatibility)
  powerType?: 'active' | 'buff' | 'utility' | 'passive' | 'reaction' | 'movement';
  level?: number;
  tree?: string;
  tags?: string[];
  /** Ranged attack powers: opt in to Threatened Ranged (disadvantage + OA window) like weapons */
  threatenedRanged?: boolean;
  range?: string;
  aoe?: string;
  duration?: string;
  effect?: string;
  ap?: number;
  cost?: {
    action: boolean;
    movement: boolean;
    reaction: boolean;
    stones: number;
    charges: number;
  };
  roll?: {
    attribute: string;
    tn: number;
    damage: string;
    healing: string;
    raises: string;
  };
  requirements?: {
    masteryRank: number;
    other: string;
  };
  
  // New structure fields
  category?: PowerCategory;
  rank?: number; // 1–16, aktuelles Level der Power (= Spell Level if isSpell)
  minLevel?: number; // Minimum level allowed (baseline from character creation)
  trigger?: string; // für Reactions
  newCost?: {
    action?: PowerActionCost;
    stones?: number;
    charges?: number;
    note?: string;
  };
  newRoll?: {
    kind: PowerRollKind;
    attribute?: string;
    vs?: string;
  };
  levels?: Record<PowerLevelKey, PowerLevelRow>;
  /** Optional narrative flavor (shown above the rank table on the sheet) */
  fluff?: string;

  // Template metadata (Templates replaced Mastery Trees in v0.5+)
  templateId?: string;
  templateName?: string;
  subfamily?: string;
  chosenSpecial?: ChosenSpecial;

  // Active-as-Spell (see plan §6)
  isSpell?: boolean;
  castingAttribute?: CastingAttribute;
  spellResolution?: SpellResolution;
  overcast?: number;
}

// === Echo Data ===
export interface EchoData extends BaseItemData {
  echoType: string;
  traits: string[];
  bonuses: {
    attributes: Record<string, number>;
    skills: Record<string, number>;
    other: string;
  };
  options: any[];
}

// === Schtick Data ===
export interface SchtickData extends BaseItemData {
  manifestation: string;
  masteryRank: number;
  notes: string;
}

export type ArtifactKind = 'weapon' | 'armor' | 'shield' | 'gear';

/**
 * Canonical artifact slot keys (new spec). Distinct from the legacy
 * `artifactKind` enum which is kept for backwards compatibility.
 */
export type ArtifactSlotKey =
  | 'mainHand'
  | 'offHand'
  | 'bothHands'
  | 'body'
  | 'head'
  | 'feet'
  | 'amulet'
  | 'ring';

/** Base Profile (physical/inherent kind) per the new Artifacts spec. */
export type ArtifactBaseProfileKey =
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

/** Type of Base Value (catalog entry from the spec). */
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

/** Stone Function variant on an artifact (most artifacts: 1; rare artifacts such as the Lantern: up to 3). */
export type ArtifactStoneFunctionKind =
  | 'stonePowerSupport'
  | 'stonePool'
  | 'stoneRefresh'
  | 'stoneBattery';

/**
 * One Base Value entry on an artifact. The `kind` field hints at the
 * baseline table that should be consulted; `value` holds either the
 * resolved numeric/string baseline (autocomputed at level-up time) or
 * a custom override the GM entered manually.
 */
export interface ArtifactBaseValue {
  /** Stable id within the artifact (`a` / `b` / `c` per the spec). */
  slot: 'a' | 'b' | 'c';
  type: ArtifactBaseValueType;
  /** Human-readable label (shown in builder/sheet). */
  label: string;
  /**
   * Resolved scalar — meaning depends on `type`:
   *   weaponDamage → dice string ("4d8")
   *   spellFocus → bonus dice string ("+4d8") added to Spell damage, not weapon
   *   thrownRange (legacy) → metres; prefer Thrown innate on artifactWeapon
   *   movement / armor / evade / shieldValue → numeric meters/points
   *   weaponSpecial → numeric rank
   *   sense / minorFeature (legacy) → free-form note (kept in `note` field)
   */
  value?: number | string;
  /** Optional descriptive note. */
  note?: string;
  /** True if the value follows the spec baseline, false if GM overrode. */
  isBaseline?: boolean;
  /** Light / Medium / Heavy / Veil — chassis base + class drawbacks apply on top of `value`. */
  armorWeightClass?: 'light' | 'medium' | 'heavy' | 'veil';
  /** Printed per-level drawback override (e.g. Wyrm Scales −2/−4/−6 Evade). Overrides the class default. */
  evadeModifier?: number;
  /** Printed per-level drawback override (e.g. Wyrm Scales −2/−4/−6 Initiative). Overrides the class default. */
  initiativeModifier?: number;
}

/** A Stone Function block on an artifact. */
export interface ArtifactStoneFunction {
  kind: ArtifactStoneFunctionKind;
  /** Attribute key (`might`, `agility`, …) the function targets. */
  attribute?: string;
  /** For Stone Power Support: the supported Stone Power id (string). */
  stonePowerId?: string;
  /** Optional descriptive note. */
  note?: string;
  /** Artifact levels at which Support prefills Rank 2 / 3 / 4. Default 1 / 4 / 7. */
  supportStages?: [number, number, number];
  /** Artifact levels at which Pool stores 2 / 4 / 8. Default 1 / 4 / 7. */
  poolStages?: [number, number, number];
}

/**
 * One Level Progression pick (the authoring shorthand for the spec's Level
 * Progression table). An artifact has up to three picks, introduced at Basic
 * levels 1, 2 and 3. Each pick is either a Power (chosen from the catalog) or
 * a Stone Function. The runtime auto-scales the pick across the Improved /
 * Greater stages (PL 4 → 10 → 16) and an Ultimate at Level 10.
 */
export interface ArtifactProgressionPick {
  /** Basic level that introduces this line (1, 2 or 3). */
  level: 1 | 2 | 3;
  /**
   * What this pick grants. `none` = empty slot. `authored` = a bespoke,
   * hand-written line whose staged rows are stored on the pick itself (used by
   * legacy/special artifacts like Dragon Head whose powers have no catalog
   * template). Authored picks are shown read-only in the Node Editor and are
   * preserved across saves and child inheritance (never recompiled away).
   */
  kind: 'none' | 'power' | 'stoneFunction' | 'authored';
  /** For `power`: the catalog `templateId`. */
  powerTemplateId?: string;
  /**
   * Artifact-function overlay (Batch B). Propagated onto compiled levelProgression rows.
   * Values: 'dragon-breath' | 'titan-growth' | 'life-absorption' | 'artifact-awakening'.
   */
  artifactFunctionId?: string;
  /** For martial damage picks: delivery form (Special-first UI). */
  delivery?: 'melee-single' | 'melee-aoe' | 'ranged-single' | 'ranged-aoe';
  /** For martial damage picks: bound Special + derived tier. */
  chosenSpecial?: { key: string; tier: ActiveSpecialTier };
  /** For `stoneFunction`: the Stone Function definition. */
  stoneFunction?: ArtifactStoneFunction | null;
  /**
   * For `authored`: the up-to-three staged rows this line expands to, in stage
   * order (I / II / III → artifact levels `level`, `level+3`, `level+6`).
   */
  authoredStages?: ArtifactLevelProgressionRow[];
  /**
   * Optional flavor name override for `power`/`stoneFunction` picks (e.g. a
   * Dragon Head Breath Weapon that is mechanically a Ranged AoE Special Damage
   * active). The generated rows are named `<displayName> I/II/III`. The
   * underlying catalog template/mechanics are unchanged and still editable.
   */
  displayName?: string;
  /**
   * Override the catalog Power Levels used for the three staged rows (default
   * PL 4 / 10 / 16). Rare picks may supply a custom triple (e.g. PL 1 / 3 / 5).
   */
  stagePowerLevels?: PowerLevelKey[];
  /** Override stage suffixes in row names (default I / II / III). */
  stageNumerals?: string[];
  /**
   * Per-stage catalog template ids (length 3). When set, each staged row pulls
   * from a different template at PL 4 / 10 / 16 (or `stagePowerLevels`).
   * Used when one pick slot stages different catalog templates per stage.
   */
  stageTemplateIds?: [string, string, string];
  /** Full row names per stage when `stageTemplateIds` is set (length 3). */
  stageNames?: [string, string, string];
  /**
   * Printed artifact-exclusive per-stage effect texts (length 3). When set,
   * each staged row uses this text instead of the catalog template's effect
   * column (e.g. Wyrm Scales' printed +6/+12/+18 Armor buff).
   */
  stageEffectTexts?: [string, string, string];
  /** Printed Type column for every staged row (e.g. "Active, Martial"). */
  rowType?: string;
  /** Ranged Active picks only: cast this line as a Spell (Intellect / Resolve). */
  isSpell?: boolean;
  castingAttribute?: CastingAttribute;
  spellResolution?: SpellResolution;
  /** Limited Instant Active (mechanical; e.g. Moonlight Judgment). */
  limited?: boolean;
}

/**
 * A single row in an Artifact's Level Progression (Level 1..10).
 * Each row describes the named Active / Reaction / Passive / Stone
 * Function the artifact grants at that level.
 */
export interface ArtifactLevelProgressionRow {
  level: number;
  name: string;
  /** Active, Reaction, Passive, Active Buff, Movement, Stone Function, Ultimate, Support. */
  type: string;
  range?: string;
  aoe?: string;
  duration?: string;
  effect?: string;
  special?: string;
  /** Catalog template backing this row (power picks only). */
  powerTemplateId?: string;
  /**
   * Artifact-function overlay id (Batch B). K2 = function only; K3 = with powerTemplateId.
   * Values: 'dragon-breath' | 'titan-growth' | 'life-absorption' | 'artifact-awakening'.
   */
  artifactFunctionId?: string;
  /** Numeric Power Level (1..16) for catalog mechanics. Never derived from effect text. */
  rank?: number;
  /** Bound Special key when the pick uses a catalog Special slot. */
  chosenSpecialKey?: string;
  /** Propagated from the pick when this Active is cast as a Spell. */
  isSpell?: boolean;
  castingAttribute?: CastingAttribute;
  spellResolution?: SpellResolution;
  /**
   * Limited Instant Active: ×4 printed Power Damage Dice once; spends the one
   * global Limited charge at declaration. Mechanical flag — not description-only.
   */
  limited?: boolean;
  /** Optional structured power if this row also grants a usable Active/Reaction. */
  embeddedPowerId?: string;
}

/** Weapon special line: effect id + optional rank/strength (same shape as SpecialEffectReference). */
export interface ArtifactWeaponSpecialRef {
  specialId: string;
  value?: number;
}

/** Weapon-shaped stats for an artifact tree node (edited in Node Editor). */
export interface ArtifactWeaponProfile {
  weaponType: 'melee' | 'ranged';
  damage: string;
  range: string;
  hands: number;
  innateAbilities: string[];
  specials: ArtifactWeaponSpecialRef[];
  requiresAmmunition?: boolean;
  ammunitionType?: string;
}

export interface ArtifactArmorProfile {
  type: string;
  armorValue: number;
  evadeModifier: number;
  skillPenalty: string;
}

export interface ArtifactShieldProfile {
  type: string;
  shieldValue: number;
  evadeBonus: number;
  skillPenalty: string;
}

// === Artifact Data ===
export interface ArtifactData extends BaseItemData {
  /** Paperdoll slot keys this artifact may occupy (required for drag-equip). */
  equipSlots?: string[];
  level: number;
  equipped: boolean;
  effects: string[];
  /** Legacy flat bonuses; kept for migration / folder sync until fully unused. */
  bonuses: {
    attack: number;
    damage: string;
    defense: number;
    specials: string[];
  };
  lore: string;
  requirements: {
    stones: number;
    masteryRank: number;
  };
  powers: (EmbeddedPowerData | NewArtifactPowerData | ArtifactPowerData)[]; // Powers embedded in the artifact (supports both old and new format)
  /** What kind of item this node represents (drives which profile fields apply). */
  artifactKind?: ArtifactKind;
  /** When artifactKind is gear: canonical paperdoll slot key (head, amulet, ring, feet, body). */
  gearSlot?: string;
  artifactWeapon?: ArtifactWeaponProfile;
  artifactArmor?: ArtifactArmorProfile;
  artifactShield?: ArtifactShieldProfile;

  // ----- New Artifact spec (Artefacts.md) -----
  /** Artifact rank — drives the Level 1–3 function budget (default Artifact). */
  artifactRank?: 'artifact' | 'relic' | 'divinity';
  /** Canonical Equipment Slot the artifact occupies. */
  slot?: ArtifactSlotKey | '';
  /** Base Profile (physical kind) — drives which Base Values are allowed. */
  baseProfile?: ArtifactBaseProfileKey | '';
  /**
   * Optional standard rulebook base the artifact was built on (e.g.
   * `weapon:light-crossbow`, `armor:heavy`). Remembered so the Node Editor's
   * "Base Type" dropdown can round-trip the choice; empty = Custom / hand-built.
   */
  baseTypeKey?: string;
  /**
   * Free Trait: one free weapon property (Finesse, Light, Versatile,
   * Reach (+1 m), Balanced or Defensive) granted on top of the base type's
   * innate abilities. Stored redundantly inside
   * `artifactWeapon.innateAbilities` for the combat pipeline; this field
   * remembers which innate is the free pick so the editor can swap it.
   */
  freeTrait?: string;
  /**
   * Hard To-Hit attribute for attacks with this artifact weapon.
   * Empty or `default` keeps the inferred pool (Finesse → Agility, tree, Might/Agility).
   */
  attackAttribute?: string;
  /** Base Values that define what the artifact physically is (max per slot). */
  baseValues?: ArtifactBaseValue[];
  /** Optional Stone Function — at most one per artifact. */
  stoneFunction?: ArtifactStoneFunction | null;
  /**
   * Extra Stone Functions that do not occupy a Basic 1/2/3 pick
   * (e.g. Sentinel Frame Special Reduction at Artifact Level 5).
   */
  extraStoneFunctions?: Array<
    ArtifactStoneFunction & {
      level?: number;
      name?: string;
      supportStages?: [number, number, number];
      poolStages?: [number, number, number];
    }
  >;
  /** Level Progression picks (up to 3, introduced at Basic levels 1–3). */
  progressionPicks?: ArtifactProgressionPick[];
  /**
   * When true, keep the authored `levelProgression` table instead of
   * recompiling 1–9 rows from Basic picks (irregular printed tables).
   */
  useAuthoredLevelProgression?: boolean;
  /** Binding kind on this character. */
  binding?: 'unbound' | 'bound' | 'echo';
  /** When binding is `echo`: which Echo key granted it (e.g. `dwarfs`). */
  echoKey?: string;
  /** Current player-progression level (1..10) on this artifact. */
  currentLevel?: number;
  /** Authored Level Progression — rows for levels 1..10. */
  levelProgression?: ArtifactLevelProgressionRow[];
  /**
   * Optional second portrait (combined / showcase art). Shown next to the
   * item icon; click opens it as a full picture. Empty = none.
   */
  imgAlt?: string;
}

// === Condition Data ===
export interface ConditionData extends BaseItemData {
  conditionType: string;
  value: number;
  diminishing: boolean;
  duration: string;
  effect: string;
  save: string;
  removal: string;
}

// === Weapon Data ===
export interface WeaponData extends BaseItemData {
  weaponType: 'melee' | 'ranged';
  damage: string;
  range: string;
  equipped: boolean;
  hands: number;
  innateAbilities: string[];
  /** Non-empty = may be equipped only to these paperdoll slots. Empty/missing = not equippable. */
  equipSlots?: string[];
  /** When true, this weapon fires only with a matching quiver in the other hand. */
  requiresAmmunition?: boolean;
  ammunitionType?: string;
}

// === Armor Data ===
export interface ArmorData extends BaseItemData {
  type: string;
  armorValue: number;
  evadeModifier: number;
  /** Free text (e.g. −1d8…). Empty uses skill penalty from armor type table. */
  skillPenalty?: string;
  equipped: boolean;
  equipSlots?: string[];
}

// === Shield Data ===
export interface ShieldData extends BaseItemData {
  type: string;
  shieldValue: number;
  evadeBonus?: number;
  skillPenalty?: string;
  equipped: boolean;
  equipSlots?: string[];
}

// === Gear Data ===
export interface GearData extends BaseItemData {
  weight: number;
  quantity: number;
  equipped: boolean;
  equipSlots?: string[];
  /** Data-level mark: only these items may occupy Consumable Slots. */
  consumable?: boolean;
  /** Loose ammunition stack (Arrows / Bolts). */
  ammunition?: boolean;
  ammunitionType?: string;
  /** Max shots in one inventory stack. 0 / missing = no stack cap (non-ammo gear). */
  maxStack?: number;
  /** Quiver / bolt case: stores a count, not nested items. */
  ammoContainer?: boolean;
  capacity?: number;
  currentAmmunition?: number;
}




































