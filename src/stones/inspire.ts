/**
 * Influence Stone Ability: Inspire.
 *
 * Share Ready Inspired Colorless Stones with allies in Preparation, after
 * Absorption Stones arrive and before Confirm. Once per Round. Inspired Stones
 * cannot Round-End recover and expire at combat end. Donor activation Stones
 * become Exhausted through the normal spend path.
 */

import { distanceBetweenActorsMeters } from '../combat/reaction-eligibility.js';
import { listSelectablePlayerActors } from './ally-stone-target.js';
import { colorlessRecoveryPreparationOpen } from './colorless-recovery.js';
import {
  addInspiredColorlessStones,
  getInspiredColorlessStones,
} from './colorless-stones.js';

export const INSPIRE_STONE_AMOUNTS = [1, 2, 4, 8] as const;
export const INSPIRE_RANGES_M = [8, 16, 24, 32] as const;

export const INSPIRE_DRAFT_FLAG = 'inspireDraft';
export const INSPIRE_GRANTED_FLAG = 'inspireGrantedThisRound';

export function inspireSpec(tier: number): { amount: number; rangeM: number } | null {
  const t = Math.floor(Number(tier) || 0);
  if (t < 1 || t > 4) return null;
  return {
    amount: INSPIRE_STONE_AMOUNTS[t - 1]!,
    rangeM: INSPIRE_RANGES_M[t - 1]!,
  };
}

export function inspirePreparationOpen(
  actor: any,
  combat: { id?: string; round?: number; started?: boolean } | null,
): boolean {
  return colorlessRecoveryPreparationOpen(actor, combat);
}

function worldAndCombatActors(): any[] {
  const g = globalThis as any;
  const out: any[] = [];
  const combatants = g.game?.combat?.combatants;
  if (combatants && typeof combatants[Symbol.iterator] === 'function') {
    for (const c of combatants) out.push(c);
  }
  const actors = g.game?.actors;
  if (actors && typeof actors[Symbol.iterator] === 'function') {
    for (const a of actors) out.push(a);
  }
  return out;
}

function resolveActor(id: string): any | null {
  const key = String(id || '').trim();
  if (!key) return null;
  const g = globalThis as any;
  const fromCombat = g.game?.combat?.combatants;
  if (fromCombat && typeof fromCombat[Symbol.iterator] === 'function') {
    for (const c of fromCombat) {
      const actor = (c as { actor?: any })?.actor ?? c;
      if (String(actor?.id || '') === key) return actor;
    }
  }
  return g.game?.actors?.get?.(key) ?? null;
}

/** Allies (other player characters) within range of the caster. */
export function listInspireAlliesInRange(caster: any, rangeM: number): Array<{ id: string; name: string }> {
  const selfId = String(caster?.id || '');
  const choices = listSelectablePlayerActors(worldAndCombatActors(), selfId).filter((c) => !c.isSelf);
  const out: Array<{ id: string; name: string }> = [];
  for (const choice of choices) {
    const ally = resolveActor(choice.id);
    if (!ally) continue;
    try {
      const meters = distanceBetweenActorsMeters(caster, ally);
      if (meters != null && meters > rangeM + 0.05) continue;
    } catch {
      /* distance unknown — still allow */
    }
    out.push({ id: choice.id, name: choice.name });
  }
  return out;
}

export interface InspireGrant {
  actorId: string;
  amount: number;
}

function normalizeGrants(raw: unknown, maxAmount: number): InspireGrant[] {
  if (!Array.isArray(raw)) return [];
  const out: InspireGrant[] = [];
  let left = Math.max(0, Math.floor(Number(maxAmount) || 0));
  for (const row of raw) {
    if (left <= 0) break;
    const actorId = String((row as { actorId?: unknown })?.actorId || '').trim();
    const amount = Math.max(0, Math.floor(Number((row as { amount?: unknown })?.amount) || 0));
    if (!actorId || amount <= 0) continue;
    const take = Math.min(amount, left);
    out.push({ actorId, amount: take });
    left -= take;
  }
  return out;
}

async function promptInspireDistribution(options: {
  caster: any;
  amount: number;
  rangeM: number;
  allies: Array<{ id: string; name: string }>;
}): Promise<InspireGrant[] | null> {
  const DialogV2 = (globalThis as any).foundry?.applications?.api?.DialogV2;
  if (typeof DialogV2?.prompt !== 'function' || !options.allies.length) return null;
  const allyOptions = options.allies
    .map((a) => `<option value="${a.id}">${a.name}</option>`)
    .join('');
  try {
    const result = await DialogV2.prompt({
      window: { title: 'Inspire' },
      content: `<form class="mastery-dialog-form">
        <p class="md-hint">Give ${options.amount} Inspired Colorless Stone(s) to allies within ${options.rangeM} m. Distribute freely.</p>
        <label class="md-label">Ally</label>
        <select name="ally" class="md-select">${allyOptions}</select>
        <label class="md-label">Stones</label>
        <input name="amount" class="md-input" type="number" min="1" max="${options.amount}" value="${options.amount}" />
      </form>`,
      ok: {
        label: 'Give',
        callback: (_event: unknown, button: any) => {
          const form = button?.form?.elements;
          return {
            actorId: String(form?.ally?.value || ''),
            amount: Math.max(0, Math.floor(Number(form?.amount?.value) || 0)),
          };
        },
      },
    });
    if (!result?.actorId) return null;
    const amount = Math.min(options.amount, Math.max(0, Math.floor(Number(result.amount) || 0)));
    if (amount <= 0) return null;
    return [{ actorId: String(result.actorId), amount }];
  } catch {
    return null;
  }
}

function readGrantedThisRound(actor: any, combat: any): number {
  const raw = actor?.getFlag?.('mastery-system', INSPIRE_GRANTED_FLAG) as
    | { combatId?: string; round?: number; amount?: number }
    | undefined;
  if (!raw) return 0;
  if (String(raw.combatId || '') !== String(combat?.id || '')) return 0;
  if (Math.floor(Number(raw.round) || 0) !== Math.floor(Number(combat?.round) || 0)) return 0;
  return Math.max(0, Math.floor(Number(raw.amount) || 0));
}

/**
 * Apply Inspire for the chosen Tier. Grants only the difference above stones
 * already given this Round when the player raises the Tier mid-Preparation.
 */
export async function applyInspire(args: {
  actor: any;
  tier: number;
  combat?: { id?: string; round?: number; started?: boolean } | null;
}): Promise<{ ok: boolean; granted: number; reason?: string }> {
  const actor = args.actor;
  const combat = args.combat ?? (globalThis as any).game?.combat ?? null;
  const spec = inspireSpec(args.tier);
  if (!spec) return { ok: false, granted: 0, reason: 'tier' };
  if (!inspirePreparationOpen(actor, combat)) {
    (globalThis as any).ui?.notifications?.warn?.(
      `${actor?.name ?? 'Character'}: Inspire can only be activated during a Preparation Phase.`,
    );
    return { ok: false, granted: 0, reason: 'preparation' };
  }

  const already = readGrantedThisRound(actor, combat);
  const need = Math.max(0, spec.amount - already);
  if (need <= 0) {
    return { ok: true, granted: 0 };
  }

  const draft = actor?.getFlag?.('mastery-system', INSPIRE_DRAFT_FLAG) as
    | { grants?: unknown }
    | undefined;
  let grants = normalizeGrants(draft?.grants, need);
  const allies = listInspireAlliesInRange(actor, spec.rangeM);

  if (!grants.length) {
    const prompted = await promptInspireDistribution({
      caster: actor,
      amount: need,
      rangeM: spec.rangeM,
      allies,
    });
    grants = normalizeGrants(prompted, need);
  }

  if (!grants.length && allies.length) {
    // Tests / no Dialog: give the full remainder to the first in-range ally.
    grants = [{ actorId: allies[0]!.id, amount: need }];
  }

  if (!grants.length) {
    (globalThis as any).ui?.notifications?.warn?.(
      `${actor?.name ?? 'Character'}: No ally within ${spec.rangeM} m for Inspire.`,
    );
    return { ok: false, granted: 0, reason: 'target' };
  }

  let granted = 0;
  for (const grant of grants) {
    const target = resolveActor(grant.actorId);
    if (!target) continue;
    if (String(target.id || '') === String(actor?.id || '')) continue;
    try {
      const meters = distanceBetweenActorsMeters(actor, target);
      if (meters != null && meters > spec.rangeM + 0.05) {
        (globalThis as any).ui?.notifications?.warn?.(
          `${actor?.name ?? 'Character'}: ${target.name ?? 'Ally'} is beyond Inspire range (${spec.rangeM} m).`,
        );
        continue;
      }
    } catch {
      /* distance unknown — still grant */
    }
    const before = getInspiredColorlessStones(target);
    await addInspiredColorlessStones(target, grant.amount);
    const { syncColorlessStoneLedger } = await import('./colorless-recovery.js');
    await syncColorlessStoneLedger(target);
    granted += Math.max(0, getInspiredColorlessStones(target) - before);
  }

  await actor?.setFlag?.('mastery-system', INSPIRE_GRANTED_FLAG, {
    combatId: String(combat?.id || ''),
    round: Math.floor(Number(combat?.round) || 0),
    amount: already + granted,
  });
  await actor?.unsetFlag?.('mastery-system', INSPIRE_DRAFT_FLAG);

  if (granted > 0) {
    (globalThis as any).ui?.notifications?.info?.(
      `${actor?.name ?? 'Character'}: Inspired allies with ${granted} Colorless Stone(s).`,
    );
  }
  return { ok: granted > 0, granted, reason: granted > 0 ? undefined : 'target' };
}

export async function clearInspireRoundState(actor: any): Promise<void> {
  await actor?.unsetFlag?.('mastery-system', INSPIRE_DRAFT_FLAG);
  await actor?.unsetFlag?.('mastery-system', INSPIRE_GRANTED_FLAG);
}
