/**
 * Combat resolution for Stone Abilities that outlive the Preparation click:
 * Reaction Denial, Movement Reduction, Not a Target, Maximization.
 */
export declare const REACTION_DENIAL_FLAG = "reactionDenial";
export declare const MOVEMENT_REDUCTION_FLAG = "movementReduction";
export declare const NOT_A_TARGET_FLAG = "notATarget";
/** Flag key kept as damageMaximization for saved character compatibility (R-02). */
export declare const DAMAGE_MAX_FLAG = "damageMaximization";
export declare const MAXIMIZATION_FLAG = "damageMaximization";
export declare const ABSORPTION_PENDING_FLAG = "absorptionPendingStones";
export declare const ABSORPTION_READY_FLAG = "absorptionReadyStones";
export interface ReactionDenialState {
    remaining: number;
    combatId: string;
    round: number;
    denied: Array<{
        reactionId: string;
        triggerId: string;
    }>;
}
export interface MovementReductionState {
    combatId: string;
    round: number;
}
export interface NotATargetState {
    enemyIds: string[];
    usedIds: string[];
    combatId: string;
    round: number;
}
/**
 * Halve movement metres, always rounding up (Homebrewery: tunnel/flight halves,
 * Movement Reduction, and artifact half-movement paths).
 * 5 → 3, 7 → 4, 9 → 5.
 */
export declare function halveMovementMeters(meters: number): number;
/** Every d8 in a damage/healing formula becomes 8. Flat bonuses stay. Forced 8s do not explode. */
export declare function maximizeDamageFormula(formula: string): string;
/** Alias — Maximization applies to Damage Rolls and Healing Rolls (R-02). */
export declare const maximizeDiceFormula: typeof maximizeDamageFormula;
export declare function getMaximizationRemaining(actor: any): number;
export declare function sameCombatRound(state: {
    combatId?: string;
    round?: number;
} | null | undefined, combatId: string, round: number): boolean;
export declare function reactionDenialDecision(state: ReactionDenialState | null | undefined, attempt: {
    reactionId: string;
    triggerId: string;
    combatId: string;
    round: number;
}): {
    allow: boolean;
    next: ReactionDenialState | null;
    reason?: string;
};
export declare function notATargetDecision(state: NotATargetState | null | undefined, attackerId: string, otherValidTargets: number, combatId: string, round: number): {
    block: boolean;
    next: NotATargetState | null;
    reason?: string;
};
export declare function readReactionDenial(actor: any): ReactionDenialState | null;
export declare function denyReactionIfMarked(actor: any, attempt?: {
    reactionId?: string;
    triggerId?: string;
}): Promise<{
    denied: boolean;
    reason?: string;
}>;
export declare function movementReductionActive(actor: any): boolean;
export declare function movementMetersAfterStoneEffects(actor: any, meters: number): number;
/** Write the round-scoped flag on the first `count` chosen enemies. Rank 1–4 is that count. */
export declare function markMovementReductionTargets(targets: Array<{
    setFlag?: (scope: string, key: string, value: unknown) => Promise<unknown>;
}>, count: number, combat: {
    id?: string;
    round?: number;
} | null | undefined): Promise<number>;
/**
 * Token actors and the world actor can each hold the Maximization flag.
 * Stone Powers write the economy owner; the damage card may be holding the other document.
 * Return every document that might carry the charge, without duplicates.
 */
export declare function maximizationActorCandidates(actor: any): any[];
/** The related actor that currently has the most Maximization charges. */
export declare function resolveMaximizationActor(actor: any): any;
export type MaximizationSource = 'stone' | 'passive' | 'activeBuff';
/**
 * Shared stone Maximization pool for this combat.
 * Token + world actor can each hold a copy of the flag; treat them as one pool
 * by taking the minimum remaining (a spent copy must not be ignored in favour
 * of a stale sibling that still shows 1).
 */
export declare function remainingStoneMaximizations(actor: any): number;
/**
 * Active Buff Maximization combat quota (Z01).
 * `spent` survives Buff end / swap / reactivate so switching cannot farm uses.
 * When no Maximization Buff is maintained (`granted === 0`), returns null for
 * spend/UI but callers that only need persistence should read roundState.
 */
export declare function syncActiveBuffMaximizationQuotaState(existing: {
    roundKey?: string;
    granted?: number;
    remaining?: number;
    spent?: number;
} | null | undefined, combatId: string, granted: number): {
    roundKey: string;
    granted: number;
    remaining: number;
    spent: number;
};
export declare function remainingActiveBuffMaximizations(actor: any): number;
/** Total Maximizations (stone + Passive + Active Buff) available for UI enablement. */
export declare function remainingMaximizations(actor: any): number;
export declare function listAvailableMaximizationSources(actor: any): Array<{
    source: MaximizationSource;
    remaining: number;
    label: string;
}>;
/**
 * Damage-card source picker: hide when empty, plain hint for one source,
 * dropdown only when 2+ Maximization sources remain.
 */
export declare function maximizationSourcePickerMode(sourceCount: number): 'hidden' | 'hint' | 'select';
/**
 * Spend one Maximization charge from exactly one source.
 * Prefer `preferred` when that source still has charges; else stone then Passive.
 * Stone charges are a shared combat pool across token/world actor copies.
 */
export declare function spendMaximization(actor: any, preferred?: MaximizationSource | null): Promise<boolean>;
/**
 * @deprecated Prefer Roll / Roll Maximum buttons + {@link spendMaximization}.
 * Kept for tests and any legacy callers that still expect a confirm dialog.
 */
export declare function offerMaximization(actor: any, kind?: 'damage' | 'healing'): Promise<boolean>;
/** @deprecated Use spendMaximization — kept for callers / Hunter's Scourge. */
export declare function offerDamageMaximization(actor: any): Promise<boolean>;
/**
 * True when `target` is a valid enemy for Stone powers (Reaction Denial,
 * Movement Reduction). PC casters never see other PCs or PC summons; NPC
 * casters still may target opposing PCs via normal hostility.
 */
export declare function isHostileNpcStoneTarget(caster: any, target: any, combatantToken?: any): boolean;
export declare function chooseCombatantActors(opts: {
    title: string;
    hint: string;
    caster: any;
    max: number;
    maxRangeM?: number;
    /** When true, only hostile NPCs (not PCs / PC summons). */
    enemiesOnly?: boolean;
}): Promise<any[]>;
//# sourceMappingURL=stone-combat-effects.d.ts.map