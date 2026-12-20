/**
 * Who may show encounter dialogs and who may write combat documents.
 */
export declare const ENCOUNTER_SOCKET = "system.mastery-system";
export declare function canCurrentUserUpdateDocument(doc: unknown): boolean;
/**
 * Whether this client may write the actor.
 * Unlinked token actors persist as an ActorDelta on the Token. Actor ownership
 * is not the permission the server checks, so players were toasting
 * "lacks permission to update ActorDelta" on every health change.
 * No session (unit tests) is treated as allowed.
 */
export declare function userMayPersistActor(actor: any): boolean;
/** Combat documents are GM-only on the server, even if the client reports ownership. */
export declare function canCurrentUserUpdateCombat(combat: unknown): boolean;
export declare function listActiveUsers(): Array<{
    id: string;
    isGM?: boolean;
    active?: boolean;
    role?: number;
}>;
export declare function hasActiveGm(): boolean;
export declare function canCurrentUserCreateCombat(): boolean;
export declare function findConnectedPlayerOwners(actor: Actor | null | undefined): Array<{
    id: string;
    isGM?: boolean;
    active?: boolean;
}>;
/**
 * Hook-driven writes (Active Buff Temp HP, round upkeep) must run on exactly
 * one client: the active GM, or without a GM the first connected owner.
 * Every other client would write from a stale copy of the same actor.
 */
export declare function isDesignatedActorWriter(actor: any): boolean;
export declare function setSimulatePlayerEncounter(combatId: string | null): void;
export declare function getSimulatePlayerEncounterId(): string | null;
/**
 * Auto-show / socket receive: only the owning player.
 * The GM never gets Passives / Stones automatically — they open those
 * with the per-character buttons when they need to intervene.
 */
export declare function shouldShowEncounterDialogLocally(actor: Actor | null | undefined): boolean;
export declare function emitEncounterSocketToPlayerOwners(actor: Actor | null | undefined, payload: Record<string, unknown>): number;
export declare function resolveLiveCombat(combatOrId: Combat | string | null | undefined): Combat | null;
//# sourceMappingURL=combat-permissions.d.ts.map