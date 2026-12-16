/**
 * Reaction trigger eligibility — when a reaction button may appear / stay enabled.
 *
 * Predicates are based on templateId / subfamily / mechanics shape (not free-text
 * trigger strings). Used by the Reaction Window card filters.
 */
export { reactionMayRepeatThisRound } from './reaction-kind.js';
/** Shared with the Reaction Window chat card. */
export type ReactionWindowPhase = 'defender' | 'allies' | 'others' | 'opportunity';
export interface ReactionTriggerContext {
    phase: ReactionWindowPhase;
    hit: boolean;
    attackTotal?: number | null;
    evadeTn?: number | null;
    attackType?: 'melee' | 'ranged' | null;
    /** Distance defender ↔ attacker in meters (null if unknown). */
    rangeToAttackerM?: number | null;
    /** Ally's distance to defender (ally role only). */
    allyDistanceM?: number | null;
    hasPassiveDR?: boolean;
    hasPassivePhasing?: boolean;
    /** Fully Parried Martial attack (Parry + Weapon Damage / matching Reflection). */
    hasParryThisHit?: boolean;
    /** Fully Countered Spell. Opens Attack Reflection for Spell Parry only. */
    spellFullyCountered?: boolean;
    /** Which Parry delivery produced the full stop. */
    parryDelivery?: 'martial' | 'spell' | null;
    /** Split, Autofire, or any effect that is not a single direct target. */
    multiTarget?: boolean;
    /** Actual HP was lost from this damage instance (Overload). */
    hpLost?: boolean;
    /** Ongoing/status application surface (Cleanse) — not the attack window. */
    statusSurface?: boolean;
    isAoE?: boolean;
    /** When false, Dive for Cover is hidden even if `isAoE` (e.g. Autofire). */
    allowDiveForCover?: boolean;
    suppressCounterattack?: boolean;
    /** Set when this window is a Threat Zone entry or exit, not an attack. */
    movementThreat?: 'entry' | 'exit' | null;
    /**
     * Whether the reactor can make a Basic Attack that reaches the triggering
     * creature (melee reach or equipped ranged weapon). `null` = unknown
     * (distance/tokens missing) — Counterattack stays available.
     */
    canReachAttackerWithBasicAttack?: boolean | null;
    /** Reactor for per-Combat caps (Attack Reflection). */
    reactor?: Actor | null;
    combat?: Combat | null;
}
export interface ReactionEligibility {
    shown: boolean;
    enabled: boolean;
    reason?: string;
}
/** A reaction whose only combat effect is an Evade bonus (e.g. Reaction: Evade). */
export declare function isEvadeOnlyReaction(item: any): boolean;
/** True when the reaction's only / primary defensive effect is Armor (hit/damage). */
export declare function isArmorAxisReaction(item: any): boolean;
/** Damage-buffer reactions that need a hit / incoming damage (Temp HP, Armor+Temp, DR). */
export declare function isDamageTriggerReaction(item: any): boolean;
export declare function isCounterDamageReaction(item: any): boolean;
export declare function isSpecialIncreaseReaction(item: any): boolean;
export declare function isRepositionReaction(item: any): boolean;
export declare function isGhostSlipReaction(item: any): boolean;
export declare function isCleanseReaction(item: any): boolean;
export declare function isOverloadReaction(item: any): boolean;
export declare function isAbsorptionSurgeReaction(item: any): boolean;
export declare function isParryFollowUpReaction(item: any): boolean;
export declare function isInterposeReaction(item: any): boolean;
export declare function actorHasPassiveDR(actor: any): boolean;
export declare function actorHasPassivePhasing(actor: any): boolean;
/** Meters between two actors' primary tokens, or null. */
export declare function distanceBetweenActorsMeters(a: Actor | null | undefined, b: Actor | null | undefined): number | null;
/**
 * True when `actor` can land a Basic Attack on a creature `rangeM` meters away:
 * melee reach (unarmed / Reach weapon / stones), or an equipped ranged weapon
 * whose range covers the gap. Returns `null` when distance is unknown.
 */
export declare function actorCanReachWithBasicAttack(actor: any, rangeM: number | null | undefined): boolean | null;
/**
 * Evaluate whether a reaction should appear (and be clickable) for this context.
 */
export declare function evaluateReactionEligibility(power: any, ctx: ReactionTriggerContext): ReactionEligibility;
/** Build a context snapshot for filtering a reaction window card. */
export declare function buildReactionTriggerContext(params: {
    phase: ReactionWindowPhase;
    hit: boolean;
    attackTotal?: number | null;
    evadeTn?: number | null;
    defender?: Actor | null;
    attacker?: Actor | null;
    allyDistanceM?: number | null;
    suppressCounterattack?: boolean;
    hasParryThisHit?: boolean;
    spellFullyCountered?: boolean;
    parryDelivery?: 'martial' | 'spell' | null;
    multiTarget?: boolean;
    hpLost?: boolean;
    statusSurface?: boolean;
    isAoE?: boolean;
    allowDiveForCover?: boolean;
    attackType?: 'melee' | 'ranged' | null;
    movementThreat?: 'entry' | 'exit' | null;
    reactor?: Actor | null;
    combat?: Combat | null;
}): ReactionTriggerContext;
//# sourceMappingURL=reaction-eligibility.d.ts.map