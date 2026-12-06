/**
 * Damage Negation → Maximization sequencing (Players Guide).
 *
 * Order for every eligible Damage Roll (Single Target, Instant AoE, Autofire):
 *   1. Build the complete eligible Damage Pool
 *   2. Resolve defender Damage Negation (remove designated dice)
 *   3. Offer Maximization on the *remaining* dice only
 *   4. If chosen and remainingDice > 0, spend exactly one charge
 *   5. Roll / resolve the remaining pool
 *
 * Maximization must never be spent before Negation for the damage pool.
 * Special-only Attacks may still spend Maximization to double numeric Specials
 * (and maximize any remaining damage dice on the same attack).
 */

/** True when a Maximization charge may be spent after Negation for this roll. */
export function shouldSpendMaximizationAfterNegation(opts: {
  wantMaximization: boolean;
  remainingDice: number;
  /**
   * When true and remainingDice is 0, still allow spend for numeric Special doubling
   * (Core v0.9.9.8 Maximization + Specials).
   */
  allowSpecialOnlySpend?: boolean;
  /** @deprecated Prefer allowSpecialOnlySpend — special-only no longer blocks Max. */
  specialOnly?: boolean;
}): boolean {
  if (opts.wantMaximization !== true) return false;
  const remaining = Math.floor(Number(opts.remainingDice) || 0);
  if (remaining > 0) return true;
  // Special-only / emptied pool: still spend once to double numeric Specials.
  if (opts.allowSpecialOnlySpend === true || opts.specialOnly === true) return true;
  return false;
}

/**
 * Pure: maximize a remaining d8 pool after Negation removed `removed` dice from `original`.
 * Returns the maximized flat total string when Maximization applies; otherwise the remaining formula.
 */
export function maximizedRemainingPool(opts: {
  originalDice: number;
  diceRemovedByNegation: number;
  maximize: boolean;
  maximizeFormula: (formula: string) => string;
}): { remainingDice: number; formula: string; spentMaximization: boolean } {
  const original = Math.max(0, Math.floor(Number(opts.originalDice) || 0));
  const removed = Math.max(0, Math.min(original, Math.floor(Number(opts.diceRemovedByNegation) || 0)));
  const remaining = original - removed;
  if (!shouldSpendMaximizationAfterNegation({ wantMaximization: opts.maximize, remainingDice: remaining })) {
    return {
      remainingDice: remaining,
      formula: remaining > 0 ? `${remaining}d8` : '0',
      spentMaximization: false,
    };
  }
  return {
    remainingDice: remaining,
    formula: opts.maximizeFormula(`${remaining}d8`),
    spentMaximization: true,
  };
}
