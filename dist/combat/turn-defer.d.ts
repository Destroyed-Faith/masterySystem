/**
 * Per-round turn bookkeeping: each combatant runs turn-start effects once,
 * and completed Turns are tracked for undo / round clear.
 *
 * (Turn Defer was removed — players delay via initiative edit on the carousel.)
 */
export declare const TURN_STARTED_IDS_FLAG = "turnStartedCombatantIds";
export declare const COMPLETED_IDS_FLAG = "completedCombatantIds";
export declare function readTurnStartedIds(combat: any): string[];
export declare function readCompletedIds(combat: any): string[];
export declare function hasCombatantStartedTurn(combat: any, combatantId: string): boolean;
export declare function markTurnStarted(combat: any, combatantId: string): Promise<void>;
export declare function markTurnCompleted(combat: any, combatantId: string): Promise<void>;
/** Whether start-of-turn effects should run for this combatant. */
export declare function shouldRunTurnStartEffects(combat: any, combatantId: string): boolean;
/** Clear per-round turn bookkeeping when a new Round begins. */
export declare function clearDeferStateForNewRound(combat: any): Promise<void>;
//# sourceMappingURL=turn-defer.d.ts.map