/**
 * Parry + Attack Reflection — per-Combat use cap from Mastery Rank (not Power Level).
 */
import { type RoundState } from './action-economy.js';
export type AttackReflectionCombatLedger = {
    /** Combat id — survives round changes within the same fight. */
    combatKey: string;
    /** Uses spent this combat. */
    spent: number;
};
/** Uses per Combat = floor(MR / 2), minimum 1 (MR 2–3 → 1, MR 4–5 → 2, MR 6–7 → 3, MR 8 → 4). */
export declare function attackReflectionUsesPerCombat(masteryRank: number): number;
/** Ledger for the current combat (spent count), regardless of round field on roundState. */
export declare function getAttackReflectionLedger(actor: any, combat: Combat | null | undefined): AttackReflectionCombatLedger;
export declare function attackReflectionUsesRemaining(actor: any, combat: Combat | null | undefined): number;
export declare function canSpendAttackReflectionUse(actor: any, combat: Combat | null | undefined): boolean;
/** Merge combat-wide reflection ledger into the active round state and persist. */
export declare function spendAttackReflectionUse(actor: any, combat: Combat | null | undefined): Promise<boolean>;
/** Copy per-combat reflection ledger when advancing rounds in the same fight. */
export declare function preserveAttackReflectionLedger(next: RoundState, previous: RoundState | null | undefined, combat: Combat | null | undefined): void;
//# sourceMappingURL=attack-reflection.d.ts.map