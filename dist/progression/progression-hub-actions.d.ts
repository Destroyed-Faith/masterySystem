/**
 * Shared XP progression helpers for the character sheet and Progression Hub.
 */
import { buildArtifactEvolutionCards } from '../artifacts/artifact-evolution-actions.js';
import { type SpecializationRecord } from '../rules/index.js';
export declare const ATTRIBUTE_KEYS: readonly ["might", "agility", "vitality", "intellect", "resolve", "influence", "wits"];
export interface XpState {
    available: number;
    regularAvailable: number;
    freeAvailable: number;
    freeEarned: number;
    freeSpent: number;
    totalEarned: number;
    totalSpent: number;
    history: any[];
}
export declare function getXpState(actor: any): XpState;
export declare function hasFreeXp(actor: any): boolean;
export declare function applyXpCost(xpState: Pick<XpState, 'regularAvailable' | 'freeAvailable' | 'freeEarned' | 'freeSpent' | 'totalSpent'>, netCost: number): {
    pointsXp: number;
    pointsXpFree: number;
    totalSpent: number;
    freeSpent: number;
};
export declare function getAttributeXpBaseline(actor: any, attributeKey: string): number;
export declare function calculateAttributePendingNetCost(actor: any, pendingMap: Record<string, number>): number;
export declare function getPowerMinLevel(item: any): number;
export declare function getMaxPurchasablePowerLevel(actor: any): number;
export declare function calculatePowerPendingNetCost(actor: any, pendingMap: Record<string, number>): number;
export interface ProgressionHubContext {
    xp: XpState;
    masteryRank: number;
    hasFreeXpPhase: boolean;
    artifactCapacity: {
        bound: number;
        max: number;
        full: boolean;
    };
    attributes: Array<{
        key: string;
        label: string;
        value: number;
        baseline: number;
    }>;
    /** Specializations — Rank-up uses the Skill XP ladder (cost to reach next Rank). */
    specializations: Array<{
        id: string;
        name: string;
        field: string;
        fieldLabel: string;
        scope: string;
        rank: number;
        cost: number;
        canRankUp: boolean;
        bumpedThisStep: boolean;
    }>;
    /** @deprecated Flat cost retired — each Spec row carries its own `cost`. */
    specializationXpPerRank: number | null;
    powers: Array<{
        id: string;
        name: string;
        level: number;
        minLevel: number;
        maxLevel: number;
    }>;
    artifactCards: ReturnType<typeof buildArtifactEvolutionCards>;
    unwiredArtifacts: Array<{
        id: string;
        name: string;
    }>;
    hasArtifacts: boolean;
}
export declare function buildProgressionHubContext(actor: Actor): ProgressionHubContext;
/** Lowest value a GM may set an Attribute to from the sheet (below the creation baseline). */
export declare const GM_ATTRIBUTE_FLOOR = 1;
export interface ApplyAttributePendingOptions {
    /** False: change the values without spending or refunding XP (GM only). */
    payXp?: boolean;
    /** GM override: allow values below the creation baseline (down to GM_ATTRIBUTE_FLOOR). */
    gmOverride?: boolean;
}
export declare function applyAttributePendingChanges(actor: Actor, pendingMap: Record<string, number>, options?: ApplyAttributePendingOptions): Promise<{
    ok: boolean;
    error?: string;
}>;
/**
 * Remove a Profession under lifecycle rules and refund only invested XP
 * (never the free Rank-2 starting base).
 */
export declare function applySpecializationDeleteWithRefund(actor: Actor, specId: string): Promise<{
    ok: boolean;
    error?: string;
    refunded?: number;
    name?: string;
    mode?: string;
}>;
/** Raise an existing Specialization by one Rank (ladder XP for next Rank). */
export declare function applySpecializationRankUp(actor: Actor, specId: string): Promise<{
    ok: boolean;
    error?: string;
    newRank?: number;
}>;
/** Profession Ranks the GM may set from the sheet (deleting a Profession has its own flow). */
export declare const GM_PROFESSION_FLOOR = 1;
/** Professions with stamped starting slots, so invested XP can be inferred. */
export declare function readProfessionsForXp(actor: any): SpecializationRecord[];
/**
 * Lowest Rank reachable by refunding XP-paid Ranks only
 * (free starting Ranks and GM grants never refund).
 */
export declare function getProfessionPaidFloor(spec: SpecializationRecord): number;
/** Signed XP for moving one Profession from `fromRank` to `toRank` (negative = refund). */
export declare function professionRankChangeCost(spec: SpecializationRecord, fromRank: number, toRank: number): number;
export declare function calculateProfessionPendingNetCost(actor: any, pendingMap: Record<string, number>): number;
export interface ApplyProfessionPendingOptions {
    /** False: change Ranks without spending or refunding XP (GM only). */
    payXp?: boolean;
    /** GM override: allow Ranks below the XP-paid floor (down to GM_PROFESSION_FLOOR). */
    gmOverride?: boolean;
}
/** Commit signed pending Profession Rank changes (sheet +/− with Confirm). */
export declare function applyProfessionPendingChanges(actor: Actor, pendingMap: Record<string, number>, options?: ApplyProfessionPendingOptions): Promise<{
    ok: boolean;
    error?: string;
}>;
/** Learn a new Profession at Rank 1 (4 XP). */
export declare function applySpecializationLearn(actor: Actor, input: {
    name: string;
    origin?: string;
    scope: string;
}): Promise<{
    ok: boolean;
    error?: string;
    id?: string;
}>;
export declare function applyPowerPendingChanges(actor: Actor, pendingMap: Record<string, number>): Promise<{
    ok: boolean;
    error?: string;
}>;
//# sourceMappingURL=progression-hub-actions.d.ts.map