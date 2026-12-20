/**
 * Types and Constants for Radial Menu
 */
import type { CombatSlot, CombatManeuver } from '../system/combat-maneuvers';
/**
 * Target group for utility powers
 */
export type TargetGroup = 'self' | 'ally' | 'enemy' | 'creature' | 'any';
/**
 * AoE shape for utility powers
 */
export type AoEShape = 'none' | 'radius' | 'cone' | 'line';
/**
 * Combat option interface for the radial menu
 */
export interface RadialCombatOption {
    id: string;
    name: string;
    description: string;
    slot: CombatSlot;
    source: 'power' | 'maneuver' | 'npc-attack';
    /** Set when source is npc-attack */
    npcAttackIndex?: number;
    /** Phase index for phased bosses; null/undefined = use actor system.npcActivePhaseIndex */
    npcPhaseIndex?: number | null;
    range?: number;
    /** Movement Power distance before Enhancement and before Movement Reduction. */
    basisMeters?: number;
    meleeReachMeters?: number;
    /**
     * @deprecated Legacy Short/min band. Ignored — flat maximum only.
     */
    rangeMinMeters?: number;
    rangeMeters?: number;
    aoeShape?: AoEShape;
    aoeRadiusMeters?: number;
    defaultTargetGroup?: TargetGroup;
    allowManualTargetSelection?: boolean;
    /** Hex placement UX: utility (blue), heal/cleanse (green), hostile zone (orange). */
    aoePlacementProfile?: 'utility' | 'hostile-zone' | 'melee-burst' | 'heal' | 'cleanse';
    /** Definition duration string for persistent zones (table tracking). */
    zoneDurationNote?: string;
    item?: any;
    /** Force a specific weapon item (by id) for this attack, e.g. an artifact natural weapon (Bite). */
    forcedWeaponItemId?: string;
    maneuver?: CombatManeuver;
    powerType?: string;
    tags?: string[];
    /** Artifact level-progression metadata (set for artifact-derived options). */
    artifactRowSpecial?: string;
    artifactRowLevel?: number;
    /** Active-as-Spell metadata propagated from artifact progression picks. */
    artifactIsSpell?: boolean;
    artifactCastingAttribute?: string;
    artifactSpellResolution?: 'spellAttack';
    artifactPowerTemplateId?: string;
    /** Artifact-function overlay (Batch B): dragon-breath | titan-growth | life-absorption | artifact-awakening. */
    artifactFunctionId?: string;
    /** Numeric catalog Power Level for artifact-derived options. */
    rank?: number;
    artifactChosenSpecialKey?: string;
    costsMovement?: boolean;
    costsAction?: boolean;
    /** Melee attack power with a radius AoE: one pick applies the attack to every hostile in reach. */
    burstMeleeAoE?: boolean;
    burstMeleeRadiusMeters?: number;
    /** NSC-Angriff: Split wie mechanics.splitAttack (zwei Karten). */
    npcSplitAttack?: boolean;
    /** NSC-Angriff: Spell — Casting TN = (8 × MR) − 2 (+ Spell Resistance), nicht Evade. */
    npcIsSpell?: boolean;
    /** NSC-Angriff: Angriffswürfel explodieren auf 7 und 8 (wie Spieler-Crit). */
    npcCrit?: boolean;
    /** NSC-Angriff: Anzahl Radial-Kopien dieser Power (1–5). */
    npcAttacksPerRound?: number;
    /**
     * Stable usage key shared by all radial copies of one NPC attack row
     * (e.g. `npc-attack-root-0`). Used for per-round spend tracking.
     */
    npcAttackUsageKey?: string;
    /** Equipped consumable item id when this option is a Consumable Slot Attack Action. */
    consumableItemId?: string;
    /** Frozen creator attack pool from a Minor Magic snapshot. */
    storedAttackPool?: {
        attribute: string;
        numDice: number;
        keepDice: number;
    } | null;
    /** Consumables never add weapon damage dice or weapon Specials. */
    ignoreWeaponDamage?: boolean;
    /**
     * Special-only Attack: no direct damage pool (no Power / Weapon / Spell Focus
     * dice, no Damage Dialog / Raises / Maximization). On-hit Specials still apply.
     */
    specialOnly?: boolean;
    /**
     * Dragon Head Damage Breath: Instant Melee AoE that includes Bite Weapon Damage
     * on the shared Instant Damage AoE pool (same rule as other martial Instant AoE).
     */
    dragonHeadDamageBreath?: boolean;
    /** Dragon Head Breath mode selected from the radial (`damage` | `ruin`). */
    dragonHeadBreathMode?: 'damage' | 'ruin';
    /** Forced Attack Attribute for Breath (Might or Agility); never combine pools. */
    attackAttributeOverride?: 'might' | 'agility';
    /** Greyed when no Attack Actions remain (existing economy). */
    disabled?: boolean;
}
/**
 * Inner segment definition
 */
export interface InnerSegment {
    id: 'movement' | 'attack' | 'utility' | 'active-buff';
    color: number;
    label: string;
}
/**
 * Inner segments configuration
 */
export declare const MS_INNER_SEGMENTS: InnerSegment[];
/**
 * Radial menu dimensions
 */
export declare const MS_INNER_RADIUS = 60;
export declare const MS_OUTER_RING_INNER = 80;
export declare const MS_OUTER_RING_OUTER = 140;
/** World-space scale so the inner ring sits just outside the token at any grid / token size. */
export declare function radialMenuWorldScale(token: {
    w?: number;
    h?: number;
    width?: number;
    height?: number;
} | null | undefined): number;
/**
 * Soft screen-size boost from Foundry canvas zoom (`canvas.stage.scale.x`).
 * Zoomed out (scale &lt; 1): enlarge the menu a notch so wedges stay clickable.
 * Zoomed in (scale &gt; 1): slight shrink so it does not dominate the view.
 * At scale 1 → 1 (unchanged baseline).
 */
export declare function radialMenuZoomCompensation(stageScale: number): number;
/**
 * Check if grid is enabled on the current scene
 * @returns true if grid is enabled and not gridless
 */
export declare function hasGridEnabled(): boolean;
/**
 * Get the grid type of the current scene
 * @returns Grid type constant or null if no grid
 */
export declare function getGridType(): number | null;
/**
 * Get grid type name as string
 * @returns Human-readable grid type name
 */
export declare function getGridTypeName(): string;
//# sourceMappingURL=types.d.ts.map