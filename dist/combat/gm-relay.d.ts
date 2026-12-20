/**
 * Player → GM relays for writes Foundry only accepts from a GM
 * (combat turns, NPC/unlinked-target actor updates).
 */
export declare function settleGmRelay(requestId: string, ok: boolean, reason?: string): void;
/**
 * Like `askGm`, but keeps the GM's rejection reason. `gm-unavailable` means no
 * GM is connected; `gm-timeout` means the GM did not answer in time (the write
 * may still have happened — callers re-read state instead of retrying blindly).
 */
export declare function askGmForResult(payload: Record<string, unknown>, timeoutMs?: number): Promise<{
    ok: boolean;
    reason?: string;
}>;
/** With several GMs connected only Foundry's active GM answers, so a request is applied once. */
export declare function isResponsibleGm(): boolean;
/**
 * Ask a specific connected user (owner or GM) for a yes/no decision — e.g. the
 * defender's Dive for Cover when the attack resolves on another client.
 * Resolves false on timeout. The receiving client must reply with
 * `gmRelayResult` carrying the same `requestId`.
 */
export declare function askRemoteUserDecision(targetUserId: string, payload: Record<string, unknown>, timeoutMs?: number): Promise<boolean>;
/** Keys a player may ask the GM to write onto a target actor. */
export declare function isRelayableActorUpdate(update: unknown): boolean;
export declare function updateActorViaGm(actor: any, update: Record<string, unknown>, options?: Record<string, unknown>): Promise<void>;
/** Only contest and reaction cards may be rewritten by a non-author through the GM. */
export declare function isRelayableMessageUpdate(message: any, update: unknown): boolean;
/**
 * Update a chat message that the current user may not own (the opponent in
 * an Attribute Contest answers on the initiator's card). Authors and GMs
 * write directly; everyone else asks the GM.
 */
export declare function updateChatMessageViaGm(message: any, update: Record<string, unknown>): Promise<void>;
/** GM side of End Turn / Next Turn — undoable, and never advances twice for one click. */
export declare function gmAdvanceTurn(combat: any, requesterId: string, expectedCombatantId?: string): Promise<boolean>;
export declare function requestCombatNextTurn(): Promise<boolean>;
/** Write a combatant's initiative. Players cannot update the Combat document. */
export declare function requestSetCombatantInitiative(combatant: {
    id?: string;
    parent?: {
        id?: string;
    };
    combat?: {
        id?: string;
    };
}, initiative: number, flags?: Record<string, unknown>): Promise<boolean>;
/**
 * Yield to the next combatant: set this initiative just below theirs, then advance.
 * Returns false when already last in the round.
 */
export declare function initiativeAfterDelay(nextInitiative: number): number;
/** Ghost / restore a defeated enemy token + combatant. Players cannot write these. */
export declare function requestDefeatedPresentation(args: {
    actor?: {
        id?: string;
        uuid?: string;
    };
    tokenId?: string;
    defeated: boolean;
}): Promise<boolean>;
export declare function requestDelayInitiative(): Promise<boolean>;
export declare function gmDelayInitiative(combat: any, combatant: any, initiative: number, requesterId: string): Promise<void>;
/** Defer Turn: GM any open Turn, players their own current Turn. */
export declare function requestDeferTurn(combatantId?: string | null): Promise<{
    ok: boolean;
    message: string;
}>;
/** Undo the last combat step (players: only their own, GM: any). */
export declare function requestCombatUndo(): Promise<{
    ok: boolean;
    message: string;
}>;
/** Move an embedded Item to another actor (player give / give-back). */
export declare function requestGmTransferEmbeddedItem(args: {
    sourceActorId: string;
    sourceItemId: string;
    targetActorId: string;
}): Promise<boolean>;
export declare function applyGmTransferEmbeddedItem(args: {
    sourceActorId?: string;
    sourceItemId?: string;
    targetActorId?: string;
}, requester: any): Promise<boolean>;
export declare function requestGmDeleteEmbeddedItem(args: {
    actorId: string;
    itemId: string;
}): Promise<boolean>;
export declare function requestGmUpdateEmbeddedItem(args: {
    actorId: string;
    itemId: string;
    update: Record<string, unknown>;
}): Promise<boolean>;
/** Creator recalls/shatters a charge on another actor by ledger key. */
export declare function requestGmDeleteMinorMagicByKey(args: {
    creatorId: string;
    ledgerKey: string;
    holderActorId: string;
}): Promise<boolean>;
export declare function applyGmDeleteMinorMagicByKey(args: {
    creatorId?: string;
    ledgerKey?: string;
    holderActorId?: string;
}, requester: any): Promise<boolean>;
//# sourceMappingURL=gm-relay.d.ts.map