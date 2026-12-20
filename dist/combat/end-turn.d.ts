/** The assigned character, an owned PC, or the GM. Not an NPC. */
export declare function canViewerSeeEndTurn(actor: any, user: any): boolean;
/** Current combatant is this viewer's own turn. */
export declare function userMayEndCurrentTurn(user: any, combat: any): boolean;
/**
 * Request to advance the active encounter one turn (same as Foundry's next turn).
 * If user is GM or owns the current combatant, advance turn.
 */
export declare function requestEndTurn(): Promise<void>;
//# sourceMappingURL=end-turn.d.ts.map