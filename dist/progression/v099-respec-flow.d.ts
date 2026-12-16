/**
 * Pure rules for the two-step v0.9.9 migration dialog:
 * starting package gate, Final +/- spending, and per-slot Stone placement.
 */
import { type AttributeKeyName } from './v099-rules.js';
export interface StartingPackageStatus {
    fours: number;
    threes: number;
    twos: number;
    valid: boolean;
    summary: string;
}
/** Live check for the Starting column. Exactly two 4s, two 3s, three 2s. */
export declare function describeStartingPackage(values: Record<string, number>): StartingPackageStatus;
export interface FinalAdjustRow {
    key: AttributeKeyName;
    value: number;
    canIncrease: boolean;
    canDecrease: boolean;
    increaseCost: number;
}
export interface FinalAdjust {
    spent: number;
    remaining: number;
    overBudget: boolean;
    rows: FinalAdjustRow[];
}
/** What + and − may do on Final after Starting has been applied. */
export declare function planFinalAttributes(starting: Record<string, number>, finalValues: Record<string, number>, budget: number): FinalAdjust;
export type StoneSlotChoice = string | null;
/** Unlocked migration slots: two Start boxes, then one box per 20 Lifetime XP. */
export declare function migrationStoneSlotCount(lifetimeXp: number): number;
export declare function migrationStoneSlotLabel(index: number): string;
export declare function emptyStoneSlotOrder(lifetimeXp: number): StoneSlotChoice[];
export interface StoneSlotProgress {
    assignments: Record<AttributeKeyName, number>;
    colorless: number;
    filled: number;
    openIndexes: number[];
}
export declare function isColorlessSlot(choice: string | null | undefined): boolean;
/**
 * Keep linked Colorless pairs (`colorless#a-b` on two boxes). Legacy single
 * `colorless` markers stay as-is (2:1 accounting still charges two earned Stones).
 */
export declare function normalizeColorlessSlotOrder(order: readonly (string | null)[]): (string | null)[];
/** Count Permanent Colorless Stones in a slot order (one linked pair = one Stone). */
export declare function countColorlessInOrder(order: readonly (string | null)[]): number;
export declare function stoneSlotProgress(order: readonly (string | null)[]): StoneSlotProgress;
export interface StoneSlotTally {
    ok: boolean;
    reason?: string;
    assignments: Record<AttributeKeyName, number>;
    colorless: number;
}
/** A finished slot list: every box filled. Colorless is 2:1 and cannot use a starting Stone. */
export declare function tallyStoneSlotOrder(order: readonly (string | null)[]): StoneSlotTally;
export interface StonePlacementOptions {
    attributes: AttributeKeyName[];
    colorless: boolean;
    colorlessReason: string;
}
export declare function stonePlacementOptions(order: readonly (string | null)[], storedRank?: number, lifetimeXp?: number | null, slotIndex?: number): StonePlacementOptions;
/**
 * Fill empty track boxes from `stoneAssignments` / permanent Colorless when the
 * map is ahead of the track. Prevents the first + click from wiping the map
 * (stoneOrderActorUpdate treats the track as authoritative).
 */
export declare function hydrateStoneSlotOrder(order: readonly (string | null)[], assignments: Record<string, number>, permanentColorless?: number): (string | null)[];
/** Slot list for an actor. A stored order wins; otherwise the current sheet order. */
export declare function stoneOrderForActor(system: any, lifetimeXp: number): (string | null)[];
/** Actor update that keeps assignments, pools and the clicked slot order together. */
export declare function stoneOrderActorUpdate(system: any, order: readonly (string | null)[]): Record<string, unknown>;
/** Drop one box. A Colorless pair drops both boxes (one Permanent Colorless Stone). */
export declare function releaseStoneSlot(order: readonly (string | null)[], index: number): (string | null)[];
/** Place one Permanent Colorless Stone across two open boxes (2:1). */
export declare function placeColorlessPair(order: readonly (string | null)[], index: number, otherIndex: number): (string | null)[] | null;
/** Every earned box becomes empty again. Lifetime XP is untouched. */
export declare function releaseAllStoneSlots(order: readonly (string | null)[]): (string | null)[];
/**
 * GM unblock: Attribute pools and Permanent Colorless return to Ready.
 * Assignment is unchanged. Exhausted, Sustained, Sealed and Burned are cleared.
 * Caps use the same resolution as Safe Haven (v0.9.9 assignments / stored max),
 * not a possibly stale `pool.max` of 0.
 */
export declare function unblockStonePoolsUpdate(system: any): Record<string, unknown>;
export declare function slotAbbrev(choice: string | null): string;
//# sourceMappingURL=v099-respec-flow.d.ts.map