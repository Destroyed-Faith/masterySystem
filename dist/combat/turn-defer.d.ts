/**
 * GM Turn Deferral — preserve a Turn without Delay Initiative (score change)
 * and without End Turn completion.
 */
export declare const DEFERRED_IDS_FLAG = "deferredCombatantIds";
export declare const TURN_STARTED_IDS_FLAG = "turnStartedCombatantIds";
export declare const COMPLETED_IDS_FLAG = "completedCombatantIds";
export declare const DEFER_ORDER_FLAG = "deferOrderIds";
export declare function readDeferredIds(combat: any): string[];
export declare function readTurnStartedIds(combat: any): string[];
export declare function readCompletedIds(combat: any): string[];
export declare function readDeferOrderIds(combat: any): string[];
export declare function isCombatantDeferred(combat: any, combatantId: string): boolean;
export declare function hasCombatantStartedTurn(combat: any, combatantId: string): boolean;
export declare function markTurnStarted(combat: any, combatantId: string): Promise<void>;
export declare function markTurnCompleted(combat: any, combatantId: string): Promise<void>;
/** Whether start-of-turn effects should run for this combatant. */
export declare function shouldRunTurnStartEffects(combat: any, combatantId: string): boolean;
/**
 * Build executable order: completed (in current turns order) →
 * non-deferred remaining (initiative / surprise order) → deferred remaining.
 */
export declare function buildDeferredRoundOrder(turnIds: string[], deferredIds: string[], completedIds: string[]): string[];
/**
 * Who takes the spotlight after `deferringId` defers: the first combatant in
 * the new order that has not completed its Turn — non-deferred before deferred.
 */
export declare function pickDeferTarget(order: string[], deferringId: string, completedIds: string[], defeatedIds?: string[]): string | null;
export declare function deferCombatantTurn(combat: any, combatantId?: string | null, requesterId?: string): Promise<{
    ok: boolean;
    message: string;
}>;
/**
 * A Round may not end while a deferred combatant still owes its Turn. The
 * spotlight combatant is exempt — its own End Turn is what wraps the Round.
 */
export declare function pendingDeferredBlocksRoundAdvance(combat: any): boolean;
export declare function clearDeferStateForNewRound(combat: any): Promise<void>;
/** Changed keys touch the defer order — every client must re-sort `combat.turns`. */
export declare function changesTouchDeferOrder(changes: any): boolean;
/** Sort compare aid: when defer order cache present, use it. */
export declare function compareByDeferOrder(combat: any, aId: string, bId: string): number | null;
//# sourceMappingURL=turn-defer.d.ts.map