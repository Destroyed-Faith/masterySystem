/**
 * Intellect Special Boost + Passive: Special Amplification + Maximization.
 *
 * Delivery pipeline for eligible numeric Special(X) on the owner's attack:
 * printed X → Raise Special Increase → Stone Special Boost → Passive Amplification
 * → [Maximization doubles everything before Vulnerability]
 * → target Vulnerability → Special Negation → NPC Resistance → 4×MR application limit.
 *
 * Binary specials (no parentheses) are unchanged.
 * This is not Active Buff: Special Increase / Passive: Special Aura.
 */
export declare function readSpecialBoost(actor: any): number;
/** Passive: Special Amplification from slotted Passive mechanics. */
export declare function readPassiveSpecialAmplification(actor: any): number;
/** `Lacerate(3)` + 4 → `Lacerate(7)`. Labels without `(N)` stay as written. */
export declare function applySpecialBoostToLabel(label: string, bonus: number): string;
export declare function applySpecialBoostToLabels(labels: string[], bonus: number): string[];
/** Double every numeric `(N)` in a Special label (Maximization). */
export declare function doubleNumericSpecialsInLabel(label: string): string;
/**
 * Apply Stone Special Boost, then Passive Special Amplification, then optional Maximization.
 * Raise Special Increase is already folded into the printed label before this.
 * Maximization doubles the attacker-side total before Vulnerability / Negation.
 */
export declare function applySpecialDeliveryBonuses(label: string, actor: any, opts?: {
    maximize?: boolean;
}): string;
//# sourceMappingURL=special-boost.d.ts.map