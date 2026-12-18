/**
 * Core Ritual check (DF 2026): the same check as every other roll. TN at least 12
 * (Task Level × 4), declare a Raise count (max 8, +4 TN each), roll Attribute k MR,
 * on success spend the Raises on the Ritual's Raise table (0–4) and normal Raise
 * effects. Stones are Sealed by declared Raises on the attempt (success or failure).
 */
import { type CoreRitualDefinition } from '../rules/core-rituals.js';
export declare function showRitualRollDialog(actor: Actor, ritualId?: string): Promise<void>;
export interface PerformRitualRollOptions {
    /** Pool attribute rolled (any of the seven). */
    attributeKey: string;
    /** Source / task level (Base TN = 4 × max(3, level)). */
    taskLevel: number;
    /** Free-text description of how the Ritual is performed. */
    approach?: string;
    /** Optional relevant Profession — Profession Advantage and optional Profession Crit. No Profession does not impose untrained Disadvantage. */
    specialization?: {
        id?: string;
        name: string;
        field?: string;
        rank: number;
    } | null;
    /** Spend one Profession Crit use before the roll when a fitting Profession is selected. */
    declareTrainingCrit?: boolean;
    /** Raises declared before rolling (0–8); spent on the Raise table after success. */
    declaredRaises?: number;
    /** Reserve one declared Raise for Speed (1 Forearm). */
    speed?: boolean;
    /** Seal Passage: open an existing seal (Raise 4 mode) instead of sealing. */
    sealOpen?: boolean;
    /** @deprecated Legacy named tier; summed with `genericRaises` when `declaredRaises` is absent. */
    namedTier?: number;
    /** @deprecated See `namedTier`. */
    genericRaises?: number;
    /** Situational TN modifier from the GM. */
    gmMod?: number;
    placedAttrs?: string[];
    /** Unused Memory ids → Free Raises (trained Profession, out of combat). */
    selectedMemoryIds?: string[];
}
export declare function performRitualRoll(actor: Actor, ritual: CoreRitualDefinition, opts: PerformRitualRollOptions): Promise<boolean>;
//# sourceMappingURL=ritual-roll-handler.d.ts.map