/**
 * Boss Special Negation (Regelwerk 2026-12-22).
 *
 * Default Boss: Special Negation 2 × MR against every hostile Special.
 * Alternative: Negation Pool 8 × MR points per Round, spent by the GM.
 */

import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { heavyPointsToClear, heavyStoredDelta } from './heavy-specials.js';

export const BOSS_NEGATION_POOL_FLAG = 'bossNegationPoolSpent';

export type BossNegationMode = 'off' | 'default' | 'pool';

export function readBossNegationMode(actor: any): BossNegationMode {
  const raw = String(actor?.system?.bossNegationMode ?? 'off').trim().toLowerCase();
  if (raw === 'pool') return 'pool';
  if (raw === 'default') return 'default';
  // Every Boss has Special Negation 2 × MR unless the GM chooses the pool variant.
  if (actor?.system?.isBoss === true) return 'default';
  return 'off';
}

export function bossDefaultNegation(masteryRank: number): number {
  return Math.max(0, Math.floor(Number(masteryRank) || 0)) * 2;
}

export function bossNegationPoolMax(masteryRank: number): number {
  return Math.max(0, Math.floor(Number(masteryRank) || 0)) * 8;
}

function actorMr(actor: any): number {
  try {
    return getRulesMasteryRank(actor);
  } catch {
    return Math.max(1, Math.floor(Number(actor?.system?.mastery?.rank) || 1));
  }
}

export function getBossDefaultNegation(actor: any): number {
  if (readBossNegationMode(actor) !== 'default') return 0;
  return bossDefaultNegation(actorMr(actor));
}

export function getBossNegationPoolRemaining(actor: any): number {
  if (readBossNegationMode(actor) !== 'pool') return 0;
  const max = bossNegationPoolMax(actorMr(actor));
  let spent = 0;
  try {
    spent = Math.max(0, Math.floor(Number(actor?.getFlag?.('mastery-system', BOSS_NEGATION_POOL_FLAG)) || 0));
  } catch {
    spent = 0;
  }
  return Math.max(0, max - spent);
}

export async function spendBossNegationPool(actor: any, amount: number): Promise<number> {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!actor || n <= 0) return 0;
  const remaining = getBossNegationPoolRemaining(actor);
  const spend = Math.min(n, remaining);
  if (spend <= 0) return 0;
  const spent = Math.max(
    0,
    Math.floor(Number(actor.getFlag?.('mastery-system', BOSS_NEGATION_POOL_FLAG)) || 0),
  );
  const next = spent + spend;
  const g = globalThis as any;
  const { canCurrentUserUpdateDocument } = await import('./combat-permissions.js');
  const { updateActorViaGm } = await import('./gm-relay.js');
  if (!g.game?.user || canCurrentUserUpdateDocument(actor)) {
    await actor.setFlag?.('mastery-system', BOSS_NEGATION_POOL_FLAG, next);
  } else {
    await updateActorViaGm(actor, {
      [`flags.mastery-system.${BOSS_NEGATION_POOL_FLAG}`]: next,
    });
  }
  return spend;
}

/** GM chooses the Negation Pool spend, including when a player resolves the Special. */
export async function chooseBossNegationPoolSpend(
  actor: any,
  effectName: string,
  incoming: number,
  specialId?: string,
): Promise<number> {
  const g = globalThis as any;
  if (g.game?.user?.isGM) return promptBossNegationPoolSpend(actor, effectName, incoming, specialId);
  if (!g.game?.user) return 0;
  const { askGmForNumber } = await import('./gm-relay.js');
  return askGmForNumber({
    type: 'gmBossNegationPool',
    actorId: String(actor?.id || ''),
    tokenActorUuid: String(actor?.uuid || ''),
    effectName,
    incoming,
  });
}

export async function resetBossNegationPool(actor: any): Promise<void> {
  try {
    if (actor?.getFlag?.('mastery-system', BOSS_NEGATION_POOL_FLAG) != null) {
      await actor.unsetFlag?.('mastery-system', BOSS_NEGATION_POOL_FLAG);
    }
  } catch {
    /* optional */
  }
}

/**
 * Apply Boss Special Negation after Ward. Pool mode uses the GM's spend
 * (`poolSpend`). Until the GM chooses, nothing is spent from the pool.
 */
export function applyBossNegationToValue(
  actor: any,
  incoming: number,
  poolSpend?: number | null,
  specialId?: string,
): { value: number | null; negated: number; fullyNegated: boolean; mode: BossNegationMode } {
  const mode = readBossNegationMode(actor);
  const before = Math.max(0, Math.floor(Number(incoming) || 0));
  if (mode === 'off' || before <= 0) {
    return { value: incoming, negated: 0, fullyNegated: false, mode };
  }
  let points = 0;
  if (mode === 'default') {
    points = Math.min(heavyPointsToClear(specialId, before), getBossDefaultNegation(actor));
  } else {
    const remaining = getBossNegationPoolRemaining(actor);
    const asked = poolSpend == null ? 0 : Math.max(0, Math.floor(Number(poolSpend) || 0));
    points = Math.min(heavyPointsToClear(specialId, before), remaining, asked);
  }
  const negated = Math.min(before, heavyStoredDelta(specialId, points));
  const next = before - negated;
  return {
    value: next > 0 ? next : null,
    negated: points,
    fullyNegated: negated > 0 && next <= 0,
    mode,
  };
}

/** GM chooses how many Negation Pool points to spend on one incoming Special. */
export async function promptBossNegationPoolSpend(
  actor: any,
  effectName: string,
  incoming: number,
  specialId?: string,
): Promise<number> {
  const remaining = getBossNegationPoolRemaining(actor);
  const cap = Math.min(heavyPointsToClear(specialId || effectName, incoming), remaining);
  if (cap <= 0) return 0;
  const DialogV2 = (globalThis as any).foundry?.applications?.api?.DialogV2;
  if (typeof DialogV2?.prompt !== 'function') return 0;
  try {
    const spend = await DialogV2.prompt({
      window: { title: `${actor?.name ?? 'Boss'}: Negation Pool` },
      content:
        `<form class="mastery-dialog-form">` +
        `<p>${effectName}(${incoming}) is incoming. Negation Pool remaining: <strong>${remaining}</strong>.</p>` +
        `<label class="md-label">Spend <input type="number" name="spend" min="0" max="${cap}" value="0"></label>` +
        `<p class="md-hint">0 lets the Special through. ${cap} fully negates it if the pool can pay.</p>` +
        `</form>`,
      ok: {
        label: 'Spend',
        callback: (_e: unknown, button: any) =>
          Math.max(0, Math.min(cap, Math.floor(Number(button?.form?.elements?.spend?.value) || 0))),
      },
    });
    return Math.max(0, Math.floor(Number(spend) || 0));
  } catch {
    return 0;
  }
}
