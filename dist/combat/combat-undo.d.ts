/**
 * Combat undo — every turn step (End Turn / Next Turn, initiative delay,
 * tracker arrows) can be taken back without consequence.
 *
 * A snapshot holds turn, round, turn bookkeeping, initiative scores and the
 * round state (Actions / Reactions) of every combatant. The GM that writes the
 * Combat keeps the stack in memory: players ask the responsible GM to undo
 * their own last step, the GM may undo any step.
 */
export type CombatUndoSnapshot = {
    id: string;
    label: string;
    userId: string;
    at: number;
    round: number;
    turn: number;
    currentCombatantId: string;
    flags: Record<string, string[]>;
    initiatives: Record<string, number | null>;
    actors: Array<{
        uuid: string;
        roundState: unknown | null;
        loadWeapons?: Record<string, boolean>;
    }>;
};
export declare function buildCombatUndoSnapshot(combat: any, label: string, userId: string): CombatUndoSnapshot;
/**
 * Record a snapshot, run the step, and keep the snapshot only when the step
 * actually changed the encounter (a gate may refuse the turn change).
 */
export declare function withCombatUndo<T>(combat: any, label: string, userId: string, fn: () => Promise<T>): Promise<T>;
/** Topmost snapshot this user may undo, or null. */
export declare function peekCombatUndo(combatId: string, user: any): CombatUndoSnapshot | null;
/** GM side: restore the newest snapshot (players: only their own, and only when it is the newest). */
export declare function applyCombatUndo(combatOrId: any, requesterId: string): Promise<{
    ok: boolean;
    message: string;
}>;
/**
 * Tracker arrows / direct GM writes: capture inside the same update. Register
 * after the stone round gate so refused turn changes leave no snapshot.
 */
export declare function registerCombatUndoHooks(): void;
/** Test hook. */
export declare function _resetCombatUndoForTests(): void;
//# sourceMappingURL=combat-undo.d.ts.map