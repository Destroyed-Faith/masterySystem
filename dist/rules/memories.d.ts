/**
 * Character Memories (Core v0.9.9.8) — Free Raises on trained Profession Checks
 * (including during combat) and on combat Attack/Casting Rolls that allow Raises.
 * Death Moves use state active / faded (legacy lost → faded).
 */
export declare const MEMORY_BACKGROUND_TITLE: "Background Story";
export declare const PENDING_ADVENTURE_MEMORY_FLAG: "pendingAdventureMemory";
export declare const MEMORY_RECOVERY_USED_FLAG: "memoryRecoveryUsed";
export declare const FLASHBACKS_USED_FLAG: "flashbacksUsedThisRest";
export declare const PENDING_DEATH_MOVE_FLAG: "pendingDeathMove";
export declare const CHARACTER_DEAD_FLAG: "characterDead";
/** World setting key: Memories + Death Moves optional module (default on). */
export declare const MEMORIES_DEATH_MOVES_MODULE_SETTING: "memoriesDeathMovesModule";
/**
 * Optional module gate (Core v0.9.9.8). Default on when unset / unavailable.
 * When off: no Memory Free Raises; PCs Incapacitate like NPCs (no Death Moves).
 */
export declare function isMemoriesDeathMovesModuleEnabled(): boolean;
export type MemoryKind = 'background' | 'adventure';
/** Memories only fade; they are never permanently lost (Homebrewery). */
export type MemoryState = 'active' | 'faded';
export interface MemoryRecord {
    id: string;
    kind: MemoryKind;
    title: string;
    text: string;
    used: boolean;
    /** Death Moves / Fractured Self. Default active. */
    state: MemoryState;
}
export declare function newMemoryId(): string;
export declare function createBackgroundMemory(text?: string): MemoryRecord;
/** Short label for roll dialogs and chat: the first line of the Memory text. */
export declare function memoryTitleFromText(text: string): string;
export declare function createAdventureMemory(opts?: {
    title?: string;
    text?: string;
    used?: boolean;
    state?: MemoryState;
}): MemoryRecord;
export declare function readMemories(system: any): MemoryRecord[];
/** Ensure exactly one Background Story entry. Optionally seed text from notes.background. */
export declare function ensureCharacterMemories(system: any): {
    memories: MemoryRecord[];
    changed: boolean;
};
export declare function getBackgroundMemory(memories: MemoryRecord[]): MemoryRecord | null;
export declare function getActiveMemories(memories: MemoryRecord[]): MemoryRecord[];
/** Active and not yet spent for a Free Raise this rest. */
export declare function getUnusedMemories(memories: MemoryRecord[]): MemoryRecord[];
export declare function getMissingMemories(memories: MemoryRecord[]): MemoryRecord[];
export declare function countMissingMemories(memories: MemoryRecord[]): number;
export declare function setMemoryStates(memories: MemoryRecord[], ids: string[], state: MemoryState): MemoryRecord[];
export declare function actorInActiveCombat(actor: any): boolean;
/**
 * Memories may grant Free Raises on trained Profession Checks after success
 * (including while the character is in active combat). Failed checks gain none.
 */
export declare function memoriesEligibleForCheck(opts: {
    actor: any;
    trained: boolean;
}): boolean;
/**
 * Memories may grant Free Raises on combat Attack / Casting Rolls that allow Raises.
 * Commit before the roll (+0 TN); spent even on a miss. Stacks with Intellect Free Raises.
 */
export declare function memoriesEligibleForCombatRoll(opts: {
    actor: any;
}): boolean;
export declare function markMemoriesUsed(memories: MemoryRecord[], selectedIds: string[]): MemoryRecord[];
export declare function clearAllMemoryUsed(memories: MemoryRecord[]): MemoryRecord[];
export declare function formatMemoriesChatLine(selected: Array<Pick<MemoryRecord, 'title'>>, flavour?: string): string;
export declare function hasPendingAdventureMemory(actor: any): boolean;
export declare function setPendingAdventureMemory(actor: any, pending: boolean): Promise<void>;
export declare function flashbackBudget(missing: number, masteryRank: number): number;
export declare function flashbacksUsedThisRest(actor: any): number;
export declare function flashbacksRemaining(actor: any, missing: number, masteryRank: number): number;
export declare function memoryRecoveryUsedThisRest(actor: any): boolean;
export declare function clearMemoryRestFlags(actor: any): Promise<void>;
export declare function isCharacterDead(actor: any): boolean;
//# sourceMappingURL=memories.d.ts.map