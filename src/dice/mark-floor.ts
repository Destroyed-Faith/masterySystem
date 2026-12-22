/**
 * Mark(X) spend helpers (no Foundry dependency).
 *
 * On a later hit, before damage is rolled, the attacker may spend any amount
 * of Mark present before that hit. Each spent point adds +1d8. Mark is then
 * reduced by the amount spent.
 */

/** Each spent Mark point adds one d8. */
export function markBonusDice(spend: number): number {
  return Math.max(0, Math.floor(Number(spend) || 0));
}

/**
 * Mark Damage Floor: each active damage-die face below `spend` is raised to
 * `spend`. Returns the flat bonus added to the damage total.
 * Spend 0 → no floor (attacker declined to use Mark).
 */
export function computeMarkFloorBonus(
  damageChatRolls: Array<{ terms?: any[] } | null | undefined>,
  spend: number,
  existingFloor = 0,
): number {
  const floor = Math.max(0, Math.floor(Number(spend) || 0));
  if (floor <= 0) return 0;
  const prior = Math.max(0, Math.floor(Number(existingFloor) || 0));
  let bonus = 0;
  for (const roll of damageChatRolls) {
    for (const term of roll?.terms || []) {
      const results = term?.results;
      if (!Array.isArray(results)) continue;
      for (const res of results) {
        if (res?.active === false) continue;
        const face = Number(res?.result);
        if (!Number.isFinite(face)) continue;
        // A previously applied floor already raised this die — only the
        // remaining gap counts.
        const effective = Math.max(face, prior);
        if (effective < floor) bonus += floor - effective;
      }
    }
  }
  return bonus;
}

/** Clamp a chosen Mark spend to `[0, markOnTarget]`. */
export function clampMarkSpend(markOnTarget: number, chosen: number): number {
  const max = Math.max(0, Math.floor(Number(markOnTarget) || 0));
  const spend = Math.max(0, Math.floor(Number(chosen) || 0));
  return Math.min(max, spend);
}

export type UsefulMarkSpend = {
  spend: number;
  bonus: number;
};

/**
 * Spends of 1..markOnTarget that actually raise the damage total.
 * A higher spend that does not beat a cheaper option's bonus is omitted
 * (same damage for more Mark is never useful).
 */
export function listUsefulMarkSpends(
  damageChatRolls: Array<{ terms?: any[] } | null | undefined>,
  markOnTarget: number,
  existingFloor = 0,
): UsefulMarkSpend[] {
  const mark = Math.max(0, Math.floor(Number(markOnTarget) || 0));
  const out: UsefulMarkSpend[] = [];
  let lastBonus = 0;
  for (let n = 1; n <= mark; n++) {
    const bonus = computeMarkFloorBonus(damageChatRolls, n, existingFloor);
    if (bonus > lastBonus) {
      out.push({ spend: n, bonus });
      lastBonus = bonus;
    }
  }
  return out;
}
