/**
 * Round-state helpers for the General Stone Ability Power Weaving (Premium).
 *
 * Tier options: attacks × powers-per-attack where attacks + powers = tier + 2,
 * and powers ≤ 4. There is no “every attack this Round” mode.
 */

import { getRoundState, setRoundState } from '../combat/action-economy.js';

export type PowerWeavingOption = {
  /** How many attacks this Round may be woven. */
  attacks: number;
  /** Max Powers per woven attack. */
  powers: number;
  /** Display label e.g. "2 × 2". */
  label: string;
};

export type PowerWeavingRoundInfo = {
  tier: number;
  /** Max Powers per woven attack (chosen option). */
  maxParts: number;
  /** Remaining woven attacks this Round. */
  charges: number;
  /** Total woven attacks granted this Round (chosen option). */
  wovenAttacks: number;
  /** @deprecated Legacy; always false after Premium rewrite. */
  allAttacks: boolean;
  /** True when at least one weave attack is still available. */
  available: boolean;
  optionLabel: string;
};

/** Options for each Tier (Homebrewery p. 177 / 211). */
export const POWER_WEAVING_OPTIONS_BY_TIER: Record<number, readonly PowerWeavingOption[]> = {
  1: [{ attacks: 1, powers: 2, label: '1 × 2' }],
  2: [
    { attacks: 1, powers: 3, label: '1 × 3' },
    { attacks: 2, powers: 2, label: '2 × 2' },
  ],
  3: [
    { attacks: 1, powers: 4, label: '1 × 4' },
    { attacks: 2, powers: 3, label: '2 × 3' },
    { attacks: 3, powers: 2, label: '3 × 2' },
  ],
  4: [
    { attacks: 2, powers: 4, label: '2 × 4' },
    { attacks: 3, powers: 3, label: '3 × 3' },
    { attacks: 4, powers: 2, label: '4 × 2' },
  ],
};

export function powerWeavingOptionsForTier(tier: number): readonly PowerWeavingOption[] {
  const t = Math.max(0, Math.min(4, Math.floor(Number(tier) || 0)));
  return POWER_WEAVING_OPTIONS_BY_TIER[t] ?? [];
}

/**
 * Highest Powers-per-attack among options for this Tier (legacy helper /
 * preset structural cap). Prefer the chosen option's `powers` at runtime.
 */
export function maxWeavePartsForTier(tier: number): number {
  const opts = powerWeavingOptionsForTier(tier);
  if (!opts.length) return 0;
  return Math.max(...opts.map((o) => o.powers));
}

/** Validate / normalize a chosen option for a Tier. Falls back to first option. */
export function resolvePowerWeavingOption(
  tier: number,
  choice?: Partial<PowerWeavingOption> | null,
): PowerWeavingOption | null {
  const opts = powerWeavingOptionsForTier(tier);
  if (!opts.length) return null;
  if (!choice) return opts[0]!;
  const attacks = Math.max(0, Math.floor(Number(choice.attacks) || 0));
  const powers = Math.max(0, Math.floor(Number(choice.powers) || 0));
  const hit = opts.find((o) => o.attacks === attacks && o.powers === powers);
  return hit ?? opts[0]!;
}

/**
 * Migrate legacy round state: Tier 4 + allAttacks → treat as first Tier-4 option
 * (2 × 4) without throwing. Old single-charge tiers keep their maxParts.
 */
export function migrateLegacyPowerWeavingBonuses(sb: Record<string, unknown>): void {
  const tier = Math.max(0, Math.floor(Number(sb.powerWeavingTier) || 0));
  if (tier <= 0) return;
  const hasOption =
    Math.floor(Number(sb.powerWeavingWovenAttacks) || 0) > 0 &&
    Math.floor(Number(sb.powerWeavingMaxParts) || 0) > 0;
  if (hasOption) {
    sb.powerWeavingAllAttacks = false;
    return;
  }
  // Legacy: allAttacks / missing wovenAttacks → default option for the Tier.
  const opt = resolvePowerWeavingOption(tier, {
    attacks: Math.max(0, Math.floor(Number(sb.powerWeavingCharges) || 0)) || undefined,
    powers: Math.max(0, Math.floor(Number(sb.powerWeavingMaxParts) || 0)) || undefined,
  });
  if (!opt) return;
  // Prefer matching powers from old maxParts when it fits an option.
  const byPowers = powerWeavingOptionsForTier(tier).find(
    (o) => o.powers === Math.floor(Number(sb.powerWeavingMaxParts) || 0),
  );
  const chosen = byPowers ?? opt;
  sb.powerWeavingWovenAttacks = chosen.attacks;
  sb.powerWeavingMaxParts = chosen.powers;
  const charges = Math.max(0, Math.floor(Number(sb.powerWeavingCharges) || 0));
  if (sb.powerWeavingAllAttacks === true || (tier >= 4 && charges <= 0)) {
    // Old “every attack” → full woven-attack allotment remaining.
    sb.powerWeavingCharges = chosen.attacks;
  } else if (charges <= 0) {
    sb.powerWeavingCharges = chosen.attacks;
  } else {
    sb.powerWeavingCharges = Math.min(charges, chosen.attacks);
  }
  sb.powerWeavingAllAttacks = false;
}

export function readPowerWeavingRound(
  actor: any,
  combat: any = (globalThis as any).game?.combat ?? null,
): PowerWeavingRoundInfo {
  const empty: PowerWeavingRoundInfo = {
    tier: 0,
    maxParts: 0,
    charges: 0,
    wovenAttacks: 0,
    allAttacks: false,
    available: false,
    optionLabel: '',
  };
  if (!actor || !combat) return empty;
  try {
    const rs = getRoundState(actor, combat);
    const sb = rs?.stoneBonuses as Record<string, unknown> | undefined;
    if (!sb) return empty;
    migrateLegacyPowerWeavingBonuses(sb);
    const tier = Math.max(0, Math.floor(Number(sb.powerWeavingTier) || 0));
    const wovenAttacks = Math.max(0, Math.floor(Number(sb.powerWeavingWovenAttacks) || 0));
    const maxParts = Math.max(0, Math.floor(Number(sb.powerWeavingMaxParts) || 0));
    const charges = Math.max(0, Math.floor(Number(sb.powerWeavingCharges) || 0));
    const available = tier > 0 && maxParts >= 2 && wovenAttacks > 0 && charges > 0;
    const optionLabel =
      wovenAttacks > 0 && maxParts > 0 ? `${wovenAttacks} × ${maxParts}` : '';
    return {
      tier,
      maxParts,
      charges,
      wovenAttacks,
      allAttacks: false,
      available,
      optionLabel,
    };
  } catch {
    return empty;
  }
}

/**
 * Apply (or raise) Power Weaving for the Round. Highest Tier wins; when the
 * Tier rises, the chosen option replaces the previous allotment.
 */
export async function applyPowerWeavingTier(
  actor: any,
  tier: number,
  choice?: Partial<PowerWeavingOption> | null,
  combat: any = (globalThis as any).game?.combat ?? null,
): Promise<PowerWeavingOption | null> {
  const t = Math.max(0, Math.min(4, Math.floor(Number(tier) || 0)));
  if (t <= 0 || !actor || !combat) return null;
  const opt = resolvePowerWeavingOption(t, choice);
  if (!opt) return null;

  const roundState = getRoundState(actor, combat);
  const sb = (roundState.stoneBonuses ||= {
    extraAttacks: 0,
    extraReactions: 0,
    extraMoveMeters: 0,
  }) as Record<string, unknown>;

  const prev = Math.max(0, Math.floor(Number(sb.powerWeavingTier) || 0));
  const next = Math.max(prev, t);
  const finalOpt =
    next === t ? opt : resolvePowerWeavingOption(next, choice) ?? opt;

  sb.powerWeavingTier = next;
  sb.powerWeavingWovenAttacks = finalOpt.attacks;
  sb.powerWeavingMaxParts = finalOpt.powers;
  sb.powerWeavingCharges = finalOpt.attacks;
  sb.powerWeavingAllAttacks = false;
  await setRoundState(actor, roundState);
  return finalOpt;
}

/** Consume one woven-attack charge after a woven attack is rolled. */
export async function consumePowerWeavingCharge(
  actor: any,
  combat: any = (globalThis as any).game?.combat ?? null,
): Promise<boolean> {
  if (!actor || !combat) return false;
  const rs = getRoundState(actor, combat);
  const sb = (rs.stoneBonuses ||= {
    extraAttacks: 0,
    extraReactions: 0,
    extraMoveMeters: 0,
  }) as Record<string, unknown>;
  migrateLegacyPowerWeavingBonuses(sb);
  const charges = Math.max(0, Math.floor(Number(sb.powerWeavingCharges) || 0));
  if (charges <= 0) return false;
  sb.powerWeavingCharges = charges - 1;
  sb.powerWeavingAllAttacks = false;
  await setRoundState(actor, rs);
  return true;
}
