/**
 * Daily Restoration Limit (Regelwerk 2026-12-22).
 *
 * Each healer may restore at most MR × 4 Scarred Bars per Safe Haven Rest,
 * plus Passive: Mending Reserve and +2 per Mending Stone. Counts every Bar
 * the healer restores: Restoration Actives, Artifact Restoration, Remove Scar,
 * and Regeneration. Natural Safe Haven Rest recovery does not count.
 */

import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { mendingStoneLimitBonus, readStoneConversion } from '../progression/stone-conversion.js';

export const RESTORATION_LIMIT_FLAG = 'restorationLimitSpent';
export const RESTORATION_LIMIT_PER_MR = 4;

export function restorationLimitBase(masteryRank: number): number {
  return Math.max(0, Math.floor(Number(masteryRank) || 0)) * RESTORATION_LIMIT_PER_MR;
}

export function mendingReserveLimitBonus(powerLevel: number): number {
  const pl = Math.max(0, Math.min(16, Math.floor(Number(powerLevel) || 0)));
  return Math.ceil(pl / 2);
}

export function mendingReserveCleanseBonus(powerLevel: number): number {
  const pl = Math.max(0, Math.min(16, Math.floor(Number(powerLevel) || 0)));
  return Math.ceil(pl / 4);
}

export function mendingSurgeBarBonus(powerLevel: number): number {
  const pl = Math.max(0, Math.min(16, Math.floor(Number(powerLevel) || 0)));
  return Math.ceil(pl / 4);
}

export function mendingSurgeCleanseBonus(powerLevel: number): number {
  const pl = Math.max(0, Math.min(16, Math.floor(Number(powerLevel) || 0)));
  return Math.ceil(pl / 2);
}

export function specialAmplificationBuffBonus(powerLevel: number): number {
  const pl = Math.max(0, Math.min(16, Math.floor(Number(powerLevel) || 0)));
  return Math.ceil(pl / 2);
}

function slottedPassiveLevel(actor: any, templateId: string): number {
  const items = actor?.items;
  const list: any[] = !items
    ? []
    : Array.isArray(items)
      ? items
      : Array.isArray(items.contents)
        ? items.contents
        : typeof items.values === 'function'
          ? Array.from(items.values())
          : [];
  let best = 0;
  for (const item of list) {
    if (String(item?.type || '') !== 'power') continue;
    if (String(item?.system?.templateId || '') !== templateId) continue;
    const slotted =
      item?.system?.equipped === true ||
      item?.system?.slotted === true ||
      /^slot\d+$/i.test(String(item?.system?.passiveSlot || '')) ||
      item?.system?.prepared === true;
    if (!slotted && item?.system?.equipped !== false) {
      // Passive catalogue items are often always-on once owned; accept owned rank.
    }
    const rank = Math.max(1, Math.min(16, Math.floor(Number(item?.system?.rank ?? item?.system?.level) || 1)));
    if (rank > best) best = rank;
  }
  return best;
}

function maintainedBuffLevel(actor: any, templateId: string): number {
  try {
    const effects = actor?.effects;
    const list: any[] = !effects
      ? []
      : Array.isArray(effects)
        ? effects
        : Array.isArray(effects.contents)
          ? effects.contents
          : typeof effects.values === 'function'
            ? Array.from(effects.values())
            : [];
    let best = 0;
    for (const effect of list) {
      const tid = String(
        effect?.flags?.['mastery-system']?.templateId ??
          effect?.getFlag?.('mastery-system', 'templateId') ??
          '',
      );
      if (tid !== templateId) continue;
      const rank = Math.max(
        1,
        Math.min(16, Math.floor(Number(effect?.flags?.['mastery-system']?.rank ?? effect?.flags?.['mastery-system']?.powerLevel) || 1)),
      );
      if (rank > best) best = rank;
    }
    if (best > 0) return best;
  } catch {
    /* no effects */
  }
  const items = actor?.items;
  const list: any[] = !items
    ? []
    : Array.isArray(items)
      ? items
      : Array.isArray(items.contents)
        ? items.contents
        : typeof items.values === 'function'
          ? Array.from(items.values())
          : [];
  let best = 0;
  for (const item of list) {
    if (String(item?.system?.templateId || '') !== templateId) continue;
    const active = item?.system?.active === true || item?.system?.equipped === true;
    if (!active) continue;
    const rank = Math.max(1, Math.min(16, Math.floor(Number(item?.system?.rank ?? item?.system?.level) || 1)));
    if (rank > best) best = rank;
  }
  return best;
}

export function mendingReserveLevel(actor: any): number {
  return slottedPassiveLevel(actor, 'passive-mending-reserve');
}

export function mendingSurgeLevel(actor: any): number {
  return maintainedBuffLevel(actor, 'ab-mending-surge');
}

export function specialAmplificationBuffLevel(actor: any): number {
  return maintainedBuffLevel(actor, 'ab-special-amplification');
}

export function restorationLimitMax(actor: any): number {
  if (!actor) return 0;
  let mr = 2;
  try {
    mr = getRulesMasteryRank(actor);
  } catch {
    mr = Math.max(1, Math.floor(Number(actor?.system?.mastery?.rank) || 2));
  }
  const conversion = readStoneConversion(actor?.system);
  const reserve = mendingReserveLevel(actor);
  return (
    restorationLimitBase(mr) +
    (reserve > 0 ? mendingReserveLimitBonus(reserve) : 0) +
    mendingStoneLimitBonus(conversion)
  );
}

export function restorationLimitSpent(actor: any): number {
  try {
    return Math.max(0, Math.floor(Number(actor?.getFlag?.('mastery-system', RESTORATION_LIMIT_FLAG)) || 0));
  } catch {
    return 0;
  }
}

export function restorationLimitRemaining(actor: any): number {
  return Math.max(0, restorationLimitMax(actor) - restorationLimitSpent(actor));
}

export async function spendRestorationLimit(actor: any, bars: number): Promise<number> {
  const n = Math.max(0, Math.floor(Number(bars) || 0));
  if (!actor?.setFlag || n <= 0) return 0;
  const remaining = restorationLimitRemaining(actor);
  const spend = Math.min(n, remaining);
  if (spend <= 0) return 0;
  await actor.setFlag('mastery-system', RESTORATION_LIMIT_FLAG, restorationLimitSpent(actor) + spend);
  return spend;
}

export async function setRestorationLimitSpent(actor: any, spent: number): Promise<number> {
  if (!actor?.setFlag) return 0;
  const max = restorationLimitMax(actor);
  const next = Math.max(0, Math.min(max, Math.floor(Number(spent) || 0)));
  await actor.setFlag('mastery-system', RESTORATION_LIMIT_FLAG, next);
  return next;
}

export async function clearRestorationLimit(actor: any): Promise<void> {
  try {
    if (actor?.getFlag?.('mastery-system', RESTORATION_LIMIT_FLAG) != null) {
      await actor.unsetFlag?.('mastery-system', RESTORATION_LIMIT_FLAG);
    }
  } catch {
    /* optional */
  }
}

export function restorationUseCap(args: {
  barsPerUse: number;
  surgeLevel?: number;
  limitRemaining: number;
}): number {
  const base = Math.max(0, Math.floor(Number(args.barsPerUse) || 0));
  const surge = Math.max(0, Math.floor(Number(args.surgeLevel) || 0));
  const extra = surge > 0 ? mendingSurgeBarBonus(surge) : 0;
  return Math.min(base + extra, Math.max(0, Math.floor(Number(args.limitRemaining) || 0)));
}

export function cleanseBonusFromMending(actor: any): number {
  const reserve = mendingReserveLevel(actor);
  const surge = mendingSurgeLevel(actor);
  return (
    (reserve > 0 ? mendingReserveCleanseBonus(reserve) : 0) +
    (surge > 0 ? mendingSurgeCleanseBonus(surge) : 0)
  );
}
