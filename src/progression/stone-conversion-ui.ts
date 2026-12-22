/**
 * Safe Haven Rest conversion dialog. Never offered during combat.
 */

import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { effectiveStoneAssignments } from './v099-rules.js';
import {
  STONE_ATTRIBUTE_KEYS,
  applyStoneConversion,
  canConvertStones,
  emptyStoneConversion,
  readStoneConversion,
  remainingAssignedStones,
  type StoneConversionKind,
  type StoneConversionState,
} from './stone-conversion.js';

function inCombat(actor: any): boolean {
  try {
    const combat = (globalThis as any).game?.combat;
    if (!combat?.started && !combat?.id) return false;
    return [...(combat.combatants ?? [])].some(
      (c: any) => String(c?.actorId || c?.actor?.id || '') === String(actor?.id || ''),
    );
  } catch {
    return false;
  }
}

export async function revertStoneConversion(actor: any): Promise<void> {
  if (!actor?.update) return;
  const current = readStoneConversion(actor.system);
  if (current.colorless + current.recovery + current.mending <= 0) {
    if (actor.system?.progression?.stoneConversion) {
      await actor.update({ 'system.progression.stoneConversion': emptyStoneConversion() });
    }
    return;
  }
  await actor.update({
    'system.progression.stoneConversion': emptyStoneConversion(),
    'system.stonePools.colorless.max': 0,
    'system.stonePools.colorless.current': 0,
  });
}

export async function persistStoneConversion(actor: any, next: StoneConversionState): Promise<void> {
  const assignments = effectiveStoneAssignments(actor.system);
  const remaining = remainingAssignedStones(assignments, next);
  const updates: Record<string, unknown> = {
    'system.progression.stoneConversion': next,
    'system.stonePools.colorless.max': next.colorless,
    'system.stonePools.colorless.current': next.colorless,
  };
  for (const key of STONE_ATTRIBUTE_KEYS) {
    const max = remaining[key];
    const current = Math.max(0, Math.floor(Number(actor.system?.stonePools?.[key]?.current) || 0));
    updates[`system.stonePools.${key}.max`] = max;
    updates[`system.stonePools.${key}.current`] = Math.min(current, max);
  }
  await actor.update(updates);
}

export async function promptStoneConversion(actor: any): Promise<void> {
  if (!actor) return;
  const mr = getRulesMasteryRank(actor);
  if (mr < 3) return;
  if (inCombat(actor)) {
    (globalThis as any).ui?.notifications?.warn?.('Stones cannot be converted during combat.');
    return;
  }
  const DialogV2 = (globalThis as any).foundry?.applications?.api?.DialogV2;
  if (typeof DialogV2?.prompt !== 'function') return;

  const assignments = effectiveStoneAssignments(actor.system);
  let conversion = readStoneConversion(actor.system);
  const remaining = remainingAssignedStones(assignments, conversion);
  const attrRows = STONE_ATTRIBUTE_KEYS.map(
    (key) =>
      `<label class="md-label">${key} <input type="number" name="from-${key}" min="0" max="${remaining[key]}" value="0"></label>`,
  ).join('');

  try {
    const result = await DialogV2.prompt({
      window: { title: `${actor.name}: Convert Stones` },
      content:
        `<form class="mastery-dialog-form">` +
        `<p>At this Safe Haven Rest you may convert Attribute Stones until the next rest. Two Stones become one Colorless, Recovery, or Mending Stone.</p>` +
        `<label class="md-label">Convert to <select name="kind"><option value="colorless">Colorless Stone</option><option value="recovery">Recovery Stone</option><option value="mending">Mending Stone</option></select></label>` +
        `<label class="md-label">How many <input type="number" name="count" min="0" value="0"></label>` +
        `<p>Take two Attribute Stones for each conversion:</p>${attrRows}` +
        `<p class="md-hint">Leave the count at 0 to convert nothing. Recovery Stones: at most one per Mastery Rank.</p>` +
        `</form>`,
      ok: {
        label: 'Convert',
        callback: (_e: unknown, button: any) => {
          const form = button?.form;
          const from: Record<string, number> = {};
          for (const key of STONE_ATTRIBUTE_KEYS) {
            from[key] = Math.max(0, Math.floor(Number(form?.elements?.[`from-${key}`]?.value) || 0));
          }
          return {
            kind: String(form?.elements?.kind?.value || 'colorless') as StoneConversionKind,
            count: Math.max(0, Math.floor(Number(form?.elements?.count?.value) || 0)),
            from,
          };
        },
      },
    });
    if (!result || !result.count) return;
    const check = canConvertStones({
      masteryRank: mr,
      assignments,
      conversion,
      request: result,
      inCombat: false,
    });
    if (!check.ok) {
      (globalThis as any).ui?.notifications?.warn?.(check.reason || 'Conversion refused.');
      return;
    }
    if (check.emptiedAttributes.length) {
      (globalThis as any).ui?.notifications?.warn?.(
        `This conversion removes the last Stone(s) of ${check.emptiedAttributes.join(', ')}. Those Stone Abilities stay locked until the next Safe Haven Rest.`,
      );
    }
    conversion = applyStoneConversion(conversion, result);
    await persistStoneConversion(actor, conversion);
    await promptStoneConversion(actor);
  } catch {
    /* cancelled */
  }
}
