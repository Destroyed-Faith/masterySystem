/**
 * Round-state helpers for the General Stone Ability Power Weaving.
 */

import { getRoundState, setRoundState } from '../combat/action-economy.js';

export type PowerWeavingRoundInfo = {
  tier: number;
  maxParts: number;
  charges: number;
  allAttacks: boolean;
  /** True when at least one weave attack is still available. */
  available: boolean;
};

export function maxWeavePartsForTier(tier: number): number {
  const t = Math.max(0, Math.floor(Number(tier) || 0));
  if (t >= 3) return 4;
  if (t === 2) return 3;
  if (t === 1) return 2;
  return 0;
}

export function readPowerWeavingRound(
  actor: any,
  combat: any = (globalThis as any).game?.combat ?? null,
): PowerWeavingRoundInfo {
  const empty: PowerWeavingRoundInfo = {
    tier: 0,
    maxParts: 0,
    charges: 0,
    allAttacks: false,
    available: false,
  };
  if (!actor || !combat) return empty;
  try {
    const rs = getRoundState(actor, combat);
    const sb = rs?.stoneBonuses as any;
    if (!sb) return empty;
    const tier = Math.max(0, Math.floor(Number(sb.powerWeavingTier) || 0));
    const maxParts = Math.max(
      maxWeavePartsForTier(tier),
      Math.max(0, Math.floor(Number(sb.powerWeavingMaxParts) || 0)),
    );
    const allAttacks = sb.powerWeavingAllAttacks === true || tier >= 4;
    const charges = Math.max(0, Math.floor(Number(sb.powerWeavingCharges) || 0));
    const available = tier > 0 && maxParts >= 2 && (allAttacks || charges > 0);
    return { tier, maxParts, charges, allAttacks, available };
  } catch {
    return empty;
  }
}

/** Consume one weave charge after a woven attack is rolled (no-op for Tier 4). */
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
  }) as any;
  if (sb.powerWeavingAllAttacks === true || Math.floor(Number(sb.powerWeavingTier) || 0) >= 4) {
    return true;
  }
  const charges = Math.max(0, Math.floor(Number(sb.powerWeavingCharges) || 0));
  if (charges <= 0) return false;
  sb.powerWeavingCharges = charges - 1;
  await setRoundState(actor, rs);
  return true;
}
