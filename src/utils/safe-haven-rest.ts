/**
 * Safe Haven Rest — restore per-rest resources on a character.
 * Players Guide: one night rest in a Safe Haven (secure + comfortable).
 */

import { buildFreshTraitUses } from './echos/index.js';
import { beginMinorMagicRest } from './minor-magic-items.js';
import { clearLastBreathOnRest } from '../stones/last-breath.js';
import { safeHavenScarBarsRecovered } from '../rules/fear-health.js';
import { medicineSpecializationRank } from '../rules/specializations.js';
import { clearAllMemoryUsed, ensureCharacterMemories } from '../rules/memories.js';
import { skillCritUsesResetFlagUpdate } from '../rules/skill-advantage.js';
import {
  calculateDisadvantagePoints,
} from '../system/disadvantages.js';
import { STONE_POOL_ATTRIBUTE_KEYS } from '../combat/action-economy.js';
import {
  forceReadyStonePoolsOnCharacter,
  stonePoolReadyMax,
} from '../stones/stone-pool-sync.js';

/** Attribute pools + colorless — never rely on Object.keys(DataModel). */
const SAFE_HAVEN_STONE_POOL_KEYS = [...STONE_POOL_ATTRIBUTE_KEYS, 'colorless'] as const;

/** @deprecated Prefer stonePoolReadyMax — kept for existing imports/tests. */
export const safeHavenPoolMax = stonePoolReadyMax;

/** Reroll Point pool size = Disadvantage points (fallback: stored faithFractures.maximum). */
export function rerollPointsMaximumFromSystem(system: any): number {
  const rows = Array.isArray(system?.disadvantages) ? system.disadvantages : [];
  let fromDisadvantages = 0;
  for (const row of rows) {
    const id = String(row?.id ?? '').trim();
    const details = (row?.details ?? {}) as Record<string, unknown>;
    const calculated = id ? calculateDisadvantagePoints(id, details) : 0;
    const points = calculated > 0 ? calculated : Math.max(0, Number(row?.points) || 0);
    fromDisadvantages += points;
  }
  const storedMax = Math.max(0, Number(system?.faithFractures?.maximum) || 0);
  return fromDisadvantages > 0 ? fromDisadvantages : storedMax;
}

export const SAFE_HAVEN_REST_INFO =
  'Safe Haven Rest: active Health Bar + 1 Scarred Bar restored; Reroll Points, Mastery Charges, daily resources, Sealed Stones and Stones lost until Safe Haven Rest refreshed. You may create, replace, or dismiss Minor Magic Items.';

interface HealthBarLike {
  current?: number;
  max?: number;
}

/**
 * Health-bar updates for a rest (Players Guide "Rests"):
 *   - Night Rest / Safe Haven Rest: restore the current ACTIVE Health Bar to
 *     full (boxes only).
 *   - Safe Haven Rest additionally restores ONE Scarred Health Bar
 *     (counts as a Day of Rest).
 * Bars deplete from index 0 first, so scarred (fully emptied) bars form a
 * prefix and the active bar is the first bar with boxes left.
 */
export function buildRestHealthBarUpdates(
  system: any,
  opts: {
    restoreOneScarredBar: boolean;
    /** DF 2026: Scarred Bars to reopen (overrides `restoreOneScarredBar` when set). */
    scarBarsToRestore?: number;
  },
): Record<string, unknown> {
  const src: HealthBarLike[] = Array.isArray(system?.health?.bars) ? system.health.bars : [];
  if (src.length === 0) return {};
  const bars = src.map((b: any) => ({ ...b }));

  // Active bar = first bar with boxes left; if everything is depleted the
  // last bar acts as the one being reopened.
  let activeIdx = bars.findIndex((b) => (Number(b?.current) || 0) > 0);
  if (activeIdx < 0) activeIdx = bars.length - 1;

  bars[activeIdx] = { ...bars[activeIdx], current: Number(bars[activeIdx]?.max) || 0 };

  // Scarred Bars: the most recent ones (directly before the active bar).
  const toRestore =
    opts.scarBarsToRestore != null
      ? Math.max(0, Math.floor(Number(opts.scarBarsToRestore) || 0))
      : opts.restoreOneScarredBar
        ? 1
        : 0;
  let restored = 0;
  for (let i = activeIdx - 1; i >= 0 && restored < toRestore; i--) {
    if ((Number(src[i]?.current) || 0) === 0) {
      bars[i] = { ...bars[i], current: Number(bars[i]?.max) || 0 };
      restored += 1;
    }
  }

  const newActive = bars.findIndex((b) => (Number(b?.current) || 0) > 0);
  const scarredCount = bars.filter((b) => (Number(b?.current) || 0) === 0).length;
  return {
    'system.health.bars': bars,
    'system.health.currentBar': Math.max(0, newActive),
    'system.health.tempHP': 0,
    ...(Object.prototype.hasOwnProperty.call(system?.health ?? {}, 'scarred')
      ? { 'system.health.scarred': scarredCount }
      : {}),
  };
}

/** Sealed stones a Word of Recall mark keeps out of the refresh. */
export interface SafeHavenSealHold {
  /** Per stone-pool attribute counts that must stay Sealed. */
  attrCounts?: Record<string, number>;
  /** Generic `system.stones.sealed` count that must stay Sealed. */
  generic?: number;
}

/** Actor updates for one Safe Haven Rest (no flags / side effects). */
export function buildSafeHavenRestUpdates(
  system: any,
  opts?: {
    sealHold?: SafeHavenSealHold | null;
    /**
     * Medicine Specialization Rank used for aftercare scar recovery. Defaults to the
     * best Medicine-like Spec found on `system.specializations`.
     */
    medicineRank?: number | null;
  },
): Record<string, unknown> {
  // Reroll Points: restore to Disadvantage total (source of truth). Also sync
  // faithFractures.maximum when it drifted (e.g. still 0/8 while disadvantages
  // grant 5) — otherwise current stays spent and the print sheet looks empty.
  const faithMax = rerollPointsMaximumFromSystem(system);
  const echo = system?.echo || {};
  const masteryRank = Math.max(1, Number(system?.mastery?.rank) || 1);
  const echoUpdates: Record<string, unknown> = {};
  if (echo && echo.key) {
    echoUpdates['system.echo.traitUses'] = buildFreshTraitUses(
      echo.key,
      echo.subChoiceKey || null,
      masteryRank,
    );
  }

  const updates: Record<string, unknown> = {
    'system.fear': 0,
    ...echoUpdates,
  };
  if (faithMax > 0) {
    updates['system.faithFractures.current'] = faithMax;
    updates['system.faithFractures.maximum'] = faithMax;
  }

  // Health: restore the active Health Bar to full and reopen Scarred Bars:
  // 1 base + Medicine aftercare (DF 2026: Rank 4–7 → +1, Rank 8 → +2).
  // No full-track reset; Stress is not part of the documented refresh list.
  const medicineRank =
    opts?.medicineRank != null ? opts.medicineRank : medicineSpecializationRank(system);
  Object.assign(
    updates,
    buildRestHealthBarUpdates(system, {
      restoreOneScarredBar: true,
      scarBarsToRestore: safeHavenScarBarsRecovered(medicineRank),
    }),
  );

  if (system?.mastery && Object.prototype.hasOwnProperty.call(system.mastery, 'charges')) {
    updates['system.mastery.charges'] = masteryRank;
  }

  // Word of Recall: Stones stay Sealed while the mark exists (PG Special
  // Cost Rule) — they return only after the mark ends AND a Safe Haven Rest.
  const holdGeneric = Math.max(0, Math.floor(Number(opts?.sealHold?.generic) || 0));
  const holdAttrs: Record<string, number> = {};
  for (const [attr, n] of Object.entries(opts?.sealHold?.attrCounts ?? {})) {
    const v = Math.max(0, Math.floor(Number(n) || 0));
    if (v > 0) holdAttrs[attr] = v;
  }

  if (system?.stones) {
    if (Object.prototype.hasOwnProperty.call(system.stones, 'sealed')) {
      updates['system.stones.sealed'] = holdGeneric;
    }
    if (Object.prototype.hasOwnProperty.call(system.stones, 'lost')) {
      updates['system.stones.lost'] = 0;
    }
    // `stones.bound` (Artifacts / Familiars / permanent bonds) does NOT
    // return on rest — only Stone-Bound Form is released.
    if (Object.prototype.hasOwnProperty.call(system.stones, 'bondedFormActive')) {
      updates['system.stones.bondedFormActive'] = false;
    }
  }

  // Sealed stones (Rituals, Remove Scar, Last Breath) return on Safe Haven Rest. Use a fixed key list — Foundry
  // DataModel / SchemaField pools often yield Object.keys([]) so a dynamic
  // loop would skip every attribute and leave Sealed stuck forever.
  // Sustained from combat buffs is cleared here; Summon/Familiar holds are
  // re-applied by forceReadyStonePoolsOnCharacter after this update.
  const pools = system?.stonePools;
  if (pools && typeof pools === 'object') {
    for (const attr of SAFE_HAVEN_STONE_POOL_KEYS) {
      const poolData = (pools as any)[attr];
      if (poolData == null && attr === 'colorless') continue;
      const maxStones = safeHavenPoolMax(system, attr, poolData ?? {});
      const heldSealed = Math.min(holdAttrs[attr] ?? 0, maxStones);
      updates[`system.stonePools.${attr}.sealed`] = heldSealed;
      updates[`system.stonePools.${attr}.sustained`] = 0;
      updates[`system.stonePools.${attr}.max`] = maxStones;
      updates[`system.stonePools.${attr}.current`] = Math.max(0, maxStones - heldSealed);
    }
  }

  if (Array.isArray(system?.statusEffects) && system.statusEffects.length > 0) {
    updates['system.statusEffects'] = [];
  }

  // Memories: clear USED so each Memory can grant a Free Raise again.
  const ensuredMemories = ensureCharacterMemories(system);
  if (ensuredMemories.memories.length) {
    updates['system.memories'] = clearAllMemoryUsed(ensuredMemories.memories);
  }

  // Profession Crit refreshes on Safe Haven Rest (Homebrewery).
  Object.assign(updates, skillCritUsesResetFlagUpdate());

  return updates;
}

export async function applySafeHavenRest(
  actor: any,
  opts?: { medicineRank?: number | null },
): Promise<void> {
  if (!actor) return;
  // Word of Recall: Stones stay Sealed while the mark exists.
  let sealHold: SafeHavenSealHold | null = null;
  try {
    const { getWordOfRecallMark } = await import('../stones/word-of-recall-mark.js');
    const mark = getWordOfRecallMark(actor);
    if (mark) sealHold = { attrCounts: mark.attrCounts, generic: mark.generic };
  } catch {
    /* mark module unavailable */
  }
  const sealedBefore = Math.max(
    0,
    Math.floor(Number(actor?.system?.stonePools?.vitality?.sealed) || 0),
  );
  const updates = buildSafeHavenRestUpdates(actor.system, {
    sealHold,
    medicineRank: opts?.medicineRank ?? null,
  });
  try {
    if (actor.getFlag?.('mastery-system', 'bloodRaiseHpLostThisCombat') != null) {
      await actor.unsetFlag?.('mastery-system', 'bloodRaiseHpLostThisCombat');
    }
    if (actor.getFlag?.('mastery-system', 'bloodRaiseHpLost') != null) {
      await actor.unsetFlag?.('mastery-system', 'bloodRaiseHpLost');
    }
  } catch (err) {
    console.warn('Mastery System | Safe Haven blood raise flag clear failed', err);
  }
  try {
    const { clearRemoveScarResolvedTiers } = await import('../stones/remove-scar.js');
    await clearRemoveScarResolvedTiers(actor);
  } catch (err) {
    console.warn('Mastery System | Safe Haven Remove Scar flag clear failed', err);
  }
  try {
    const { clearHlrSpentOnCaster } = await import('../combat/heal-resolution.js');
    await clearHlrSpentOnCaster(actor);
  } catch (err) {
    console.warn('Mastery System | Safe Haven HLR pool clear failed', err);
  }
  try {
    const { clearArtifactRestUses } = await import('../combat/artifact-rest-uses.js');
    await clearArtifactRestUses(actor);
  } catch (err) {
    console.warn('Mastery System | Safe Haven artifact rest-use clear failed', err);
  }
  try {
    const { clearLimitedCharge } = await import('../combat/limited-charge.js');
    await clearLimitedCharge(actor);
  } catch (err) {
    console.warn('Mastery System | Safe Haven Limited charge clear failed', err);
  }
  // Minor Expression uses (Mastery Rank × 2 per Safe Haven Rest) refresh here.
  if (actor.getFlag?.('mastery-system', 'minorExpressionUses') != null) {
    updates['flags.mastery-system.minorExpressionUses'] = 0;
  }
  try {
    const { encodeStatusFlag, readActorStatusEffects } = await import('../system/active-specials.js');
    if (readActorStatusEffects(actor).length) {
      updates['system.statusEffects'] = [];
      updates['flags.mastery-system.statusJson'] = encodeStatusFlag([]);
    }
  } catch (err) {
    console.warn('Mastery System | Safe Haven status clear failed', err);
  }
  try {
    const { revertStoneConversion } = await import('../progression/stone-conversion-ui.js');
    await revertStoneConversion(actor);
  } catch (err) {
    console.warn('Mastery System | Safe Haven stone conversion revert failed', err);
  }
  await actor.update(updates);
  try {
    const { clearMemoryRestFlags } = await import('../rules/memories.js');
    await clearMemoryRestFlags(actor);
  } catch (err) {
    console.warn('Mastery System | Safe Haven memory rest flags clear failed', err);
  }
  // Nuclear Ready sync: world actor + unlinked token actors, whole stonePools
  // replace so Sealed cannot survive on a different economy document.
  const forced = await forceReadyStonePoolsOnCharacter(actor, sealHold);
  await beginMinorMagicRest(actor);
  await clearLastBreathOnRest(actor);
  try {
    const { clearDeathState } = await import('../combat/death-check.js');
    await clearDeathState(actor);
  } catch {
    /* death-check module unavailable */
  }
  try {
    const { promptStoneConversion } = await import('../progression/stone-conversion-ui.js');
    if (actor.isOwner || (globalThis as any).game?.user?.isGM) {
      await promptStoneConversion(actor);
    }
  } catch (err) {
    console.warn('Mastery System | Safe Haven stone conversion prompt failed', err);
  }
  const sealedAfter = forced.vitalitySealed;
  const ready = forced.vitalityReady;
  if (sealedBefore > 0 || sealedAfter > 0 || ready > 0) {
    (ui as any).notifications?.info?.(
      `${actor.name}: Safe Haven — Vitality Sealed ${sealedBefore}→${sealedAfter}, Ready ${ready}` +
        (forced.actors > 1 ? ` (${forced.actors} actor docs)` : '') +
        '.',
    );
  }
}

/**
 * Night Rest (8 h, anywhere): restores the current active Health Bar to full
 * (boxes only). No Scarred Bars, no daily/Sealed refresh.
 */
export async function applyNightRest(actor: any): Promise<void> {
  if (!actor) return;
  const updates = buildRestHealthBarUpdates(actor.system, { restoreOneScarredBar: false });
  if (Object.keys(updates).length > 0) await actor.update(updates);
}

/**
 * Day of Rest (24 h natural recovery): restores 1 Scarred Health Bar.
 * Lacerate / Blight block natural recovery until treated.
 */
export async function applyDayOfRest(actor: any): Promise<boolean> {
  if (!actor) return false;
  const list: any[] = Array.isArray(actor.system?.statusEffects) ? actor.system.statusEffects : [];
  const blocked = list.some((e: any) => {
    const id = String(e?.id ?? e?.name ?? '').toLowerCase();
    return id.includes('lacerate') || id.includes('blight');
  });
  if (blocked) {
    (ui as any).notifications?.warn?.(
      `${actor.name}: Lacerate/Blight prevents natural recovery until treated.`,
    );
    return false;
  }
  const src: any[] = Array.isArray(actor.system?.health?.bars) ? actor.system.health.bars : [];
  const idx = (() => {
    let active = src.findIndex((b: any) => (Number(b?.current) || 0) > 0);
    if (active < 0) active = src.length;
    for (let i = active - 1; i >= 0; i--) {
      if ((Number(src[i]?.current) || 0) === 0) return i;
    }
    return -1;
  })();
  if (idx < 0) return false;
  const bars = src.map((b: any) => ({ ...b }));
  bars[idx] = { ...bars[idx], current: Number(bars[idx]?.max) || 0 };
  const newActive = bars.findIndex((b: any) => (Number(b?.current) || 0) > 0);
  const scarredCount = bars.filter((b: any) => (Number(b?.current) || 0) === 0).length;
  await actor.update({
    'system.health.bars': bars,
    'system.health.currentBar': Math.max(0, newActive),
    ...(Object.prototype.hasOwnProperty.call(actor.system?.health ?? {}, 'scarred')
      ? { 'system.health.scarred': scarredCount }
      : {}),
  });
  return true;
}

export function listWorldCharacters(): any[] {
  return ((game as any).actors?.filter((actor: any) => actor.type === 'character') as any[]) || [];
}

async function confirmPartySafeHaven(count: number): Promise<boolean> {
  const content =
    `Apply Safe Haven Rest to <strong>${count}</strong> character${count === 1 ? '' : 's'}? ` +
    `This restores the active Health Bar + 1 Scarred Bar and refreshes Reroll Points, ` +
    `Mastery Charges, daily resources, Sealed Stones and Stones lost until Safe Haven Rest.`;
  const DialogV2 = (globalThis as any).foundry?.applications?.api?.DialogV2;
  if (typeof DialogV2?.confirm === 'function') {
    return !!(await DialogV2.confirm({
      window: { title: 'Safe Haven Rest — All Characters' },
      content: `<p>${content}</p>`,
      yes: { label: 'Rest' },
      no: { label: 'Cancel' },
    }));
  }
  return !!(await (Dialog as any).confirm({
    title: 'Safe Haven Rest — All Characters',
    content: `<p>${content}</p>`,
    yes: () => true,
    no: () => false,
  }));
}

/** GM: confirm, then rest every world character actor. */
export async function confirmAndApplySafeHavenRestToAllCharacters(): Promise<number> {
  if (!(game as any).user?.isGM) {
    (ui as any).notifications?.warn('Only the GM can rest all characters.');
    return 0;
  }
  const characters = listWorldCharacters();
  if (characters.length === 0) {
    (ui as any).notifications?.warn('No player characters found.');
    return 0;
  }
  const ok = await confirmPartySafeHaven(characters.length);
  if (!ok) return 0;

  let updated = 0;
  for (const actor of characters) {
    try {
      await applySafeHavenRest(actor);
      updated += 1;
    } catch (err) {
      console.warn('Mastery System | Safe Haven Rest failed for', actor?.name, err);
    }
  }
  (ui as any).notifications?.info(
    `Safe Haven Rest applied to ${updated} character${updated === 1 ? '' : 's'}. ${SAFE_HAVEN_REST_INFO}`,
  );
  return updated;
}
