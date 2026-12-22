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

import { specialAmplificationBuffBonus, specialAmplificationBuffLevel } from './restoration-limit.js';

export function readSpecialBoost(actor: any): number {
  if (!actor) return 0;
  try {
    const rs = actor.getFlag?.('mastery-system', 'roundState');
    const raw = Number(rs?.stoneBonuses?.specialBoost ?? rs?.stoneBonuses?.spellSpecialBoost ?? 0);
    return Math.max(0, Math.floor(raw) || 0);
  } catch {
    return 0;
  }
}

/** Passive: Special Amplification from slotted Passive mechanics. */
export function readPassiveSpecialAmplification(actor: any): number {
  if (!actor) return 0;
  try {
    return Math.max(
      0,
      Math.floor(Number(actor.system?.derived?.mechanicsBreakdown?.totals?.specialAmplification) || 0),
    );
  } catch {
    return 0;
  }
}

/** `Lacerate(3)` + 4 → `Lacerate(7)`. Labels without `(N)` stay as written. */
export function applySpecialBoostToLabel(label: string, bonus: number): string {
  const b = Math.max(0, Math.floor(Number(bonus) || 0));
  if (b <= 0) return String(label ?? '');
  return String(label ?? '').replace(/\((\d+)\)/g, (_m, n) => `(${Number(n) + b})`);
}

export function applySpecialBoostToLabels(labels: string[], bonus: number): string[] {
  if (!Array.isArray(labels) || bonus <= 0) return labels;
  return labels.map((label) => applySpecialBoostToLabel(label, bonus));
}

/** Double every numeric `(N)` in a Special label (Maximization). */
export function doubleNumericSpecialsInLabel(label: string): string {
  return String(label ?? '').replace(/\((\d+)\)/g, (_m, n) => `(${Number(n) * 2})`);
}

/**
 * Apply Stone Special Boost, then Passive Special Amplification, then optional Maximization.
 * Raise Special Increase is already folded into the printed label before this.
 * Maximization doubles the attacker-side total before Vulnerability / Negation.
 */
export function applySpecialDeliveryBonuses(
  label: string,
  actor: any,
  opts?: { maximize?: boolean },
): string {
  let out = String(label ?? '');
  out = applySpecialBoostToLabel(out, readSpecialBoost(actor));
  out = applySpecialBoostToLabel(out, readPassiveSpecialAmplification(actor));
  const buffLvl = specialAmplificationBuffLevel(actor);
  if (buffLvl > 0) out = applySpecialBoostToLabel(out, specialAmplificationBuffBonus(buffLvl));
  if (opts?.maximize) out = doubleNumericSpecialsInLabel(out);
  return out;
}
