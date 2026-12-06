/**
 * Death Moves (Core v0.9.9.8) — PC only, when Broken becomes Scarred.
 * Last Flare / Hold Fast / All In. NPCs stay on normal Incapacitation.
 */

import {
  CHARACTER_DEAD_FLAG,
  PENDING_DEATH_MOVE_FLAG,
  ensureCharacterMemories,
  getActiveMemories,
  readMemories,
  setMemoryStates,
  type MemoryRecord,
} from '../rules/memories.js';
import { performSparkRoll, type SparkRollResult } from '../dice/spark-roll.js';
import { applySpecialDeliveryBonuses } from './special-boost.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';

export type DeathMoveChoice = 'last-flare' | 'hold-fast' | 'all-in';

function barIndexByName(bars: Array<{ name?: string }>, name: string): number {
  const needle = name.toLowerCase();
  return bars.findIndex((b) => String(b?.name || '').toLowerCase() === needle);
}

export function isPlayerCharacterActor(actor: any): boolean {
  return String(actor?.type || '') === 'character';
}

export function isBrokenNewlyScarred(
  barsBefore: Array<{ name?: string; current?: number }>,
  barsAfter: Array<{ name?: string; current?: number }>,
): boolean {
  const bi = barIndexByName(barsBefore as any, 'Broken');
  const ai = barIndexByName(barsAfter as any, 'Broken');
  if (bi < 0 || ai < 0) return false;
  const before = Math.max(0, Number(barsBefore[bi]?.current) || 0);
  const after = Math.max(0, Number(barsAfter[ai]?.current) || 0);
  return before > 0 && after <= 0;
}

/** Undo overflow into Incapacitated so the PC is not yet Incapacitated. */
export function holdIncapacitatedUntilDeathMove(
  bars: Array<{ name?: string; current?: number; max?: number }>,
): void {
  const idx = barIndexByName(bars, 'Incapacitated');
  if (idx < 0) return;
  const bar = bars[idx];
  if (!bar) return;
  bar.current = Math.max(0, Number(bar.max) || 0);
}

export function hasPendingDeathMove(actor: any): boolean {
  try {
    return !!actor?.getFlag?.('mastery-system', PENDING_DEATH_MOVE_FLAG);
  } catch {
    return false;
  }
}

export async function setPendingDeathMove(actor: any, pending: boolean): Promise<void> {
  if (!actor?.setFlag) return;
  if (pending) {
    await actor.setFlag('mastery-system', PENDING_DEATH_MOVE_FLAG, {
      at: new Date().toISOString(),
    });
  } else {
    await actor.unsetFlag?.('mastery-system', PENDING_DEATH_MOVE_FLAG);
  }
}

/** Restore scarred bars starting at Broken, then Wounded, … (toward Healthy). */
export function restoreScarredBarsFromBroken(
  bars: Array<{ name?: string; current?: number; max?: number }>,
  count: number,
): number {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n <= 0) return 0;
  const brokenIdx = barIndexByName(bars, 'Broken');
  const start = brokenIdx >= 0 ? brokenIdx : Math.max(0, bars.length - 2);
  let recovered = 0;
  for (let i = start; i >= 0 && recovered < n; i -= 1) {
    const bar = bars[i];
    if (!bar) continue;
    if (String(bar.name || '').toLowerCase() === 'incapacitated') continue;
    if (Math.max(0, Number(bar.current) || 0) > 0) continue;
    bar.current = Math.max(0, Number(bar.max) || 0);
    recovered += 1;
  }
  return recovered;
}

/** Empty all bars (Incapacitated). */
export function markBarsIncapacitated(
  bars: Array<{ name?: string; current?: number; max?: number }>,
): void {
  for (const bar of bars) {
    if (bar) bar.current = 0;
  }
}

async function pickDeathMove(actor: any): Promise<DeathMoveChoice | null> {
  const DialogV2 = (globalThis as any).foundry?.applications?.api?.DialogV2;
  const name = String(actor?.name || 'Character');
  const content = `
    <p><strong>${name}</strong>'s Broken Health Bar is Scarred. Choose a Death Move before becoming Incapacitated:</p>
    <ul>
      <li><strong>Last Flare</strong> — one auto-hit maximized Attack/Special, then death.</li>
      <li><strong>Hold Fast</strong> — Incapacitated; Spark Roll fades Memories on failed dice.</li>
      <li><strong>All In</strong> — Spark Roll; each 4/8 restores a Scarred bar from Broken up. No successes → death.</li>
    </ul>`;
  if (typeof DialogV2?.wait === 'function') {
    const choice = await DialogV2.wait({
      window: { title: 'Death Moves' },
      content,
      buttons: [
        { action: 'last-flare', label: 'Last Flare' },
        { action: 'hold-fast', label: 'Hold Fast' },
        { action: 'all-in', label: 'All In' },
      ],
      rejectClose: false,
    });
    if (choice === 'last-flare' || choice === 'hold-fast' || choice === 'all-in') return choice;
    return null;
  }
  const DialogCls = (globalThis as any).Dialog;
  return await new Promise((resolve) => {
    new DialogCls({
      title: 'Death Moves',
      content,
      buttons: {
        lastFlare: { label: 'Last Flare', callback: () => resolve('last-flare') },
        holdFast: { label: 'Hold Fast', callback: () => resolve('hold-fast') },
        allIn: { label: 'All In', callback: () => resolve('all-in') },
      },
      default: 'holdFast',
      close: () => resolve(null),
    }).render(true);
  });
}

async function pickMemoryIds(
  actor: any,
  memories: MemoryRecord[],
  count: number,
  title: string,
): Promise<string[]> {
  if (count <= 0 || !memories.length) return [];
  const n = Math.min(count, memories.length);
  const opts = memories
    .map(
      (m) =>
        `<label style="display:block;margin:2px 0;"><input type="checkbox" name="mem" value="${m.id}" /> ${String(
          m.title,
        )
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')}</label>`,
    )
    .join('');
  const DialogCls = (globalThis as any).Dialog;
  const selected = await new Promise<string[]>((resolve) => {
    new DialogCls({
      title,
      content: `<p>Select up to <strong>${n}</strong> Memory(ies):</p><form style="max-height:240px;overflow:auto;">${opts}</form>`,
      buttons: {
        ok: {
          label: 'Confirm',
          callback: (html: any) => {
            const root = html?.[0] ?? html;
            const ids = Array.from(root.querySelectorAll('input[name="mem"]:checked')).map((el: any) =>
              String(el.value || ''),
            );
            resolve(ids.slice(0, n));
          },
        },
        cancel: { label: 'Cancel', callback: () => resolve([]) },
      },
      default: 'ok',
      close: () => resolve([]),
    }).render(true);
  });
  // If player picked fewer than required and memories remain, auto-fill from top.
  if (selected.length < n) {
    const have = new Set(selected);
    for (const m of memories) {
      if (selected.length >= n) break;
      if (!have.has(m.id)) selected.push(m.id);
    }
  }
  return selected.slice(0, n);
}

function listLastFlarePowers(actor: any): Array<{ id: string; name: string; damageDice: number; specials: string[] }> {
  const items = [...(actor?.items ?? [])].filter((i: any) => i.type === 'power');
  const out: Array<{ id: string; name: string; damageDice: number; specials: string[] }> = [];
  for (const item of items) {
    const sys = item.system ?? {};
    const damageDice = Math.max(
      0,
      Math.floor(Number(sys.damageDice ?? sys.damage?.dice ?? sys.mechanics?.damageDice) || 0),
    );
    const specialsRaw = sys.specials ?? sys.mechanics?.specials ?? [];
    const specials = Array.isArray(specialsRaw)
      ? specialsRaw.map(String).filter(Boolean)
      : [];
    if (damageDice <= 0 && !specials.length) continue;
    out.push({ id: String(item.id), name: String(item.name || 'Power'), damageDice, specials });
  }
  return out;
}

async function resolveLastFlare(actor: any): Promise<void> {
  const powers = listLastFlarePowers(actor);
  const DialogCls = (globalThis as any).Dialog;
  const powerOpts = powers
    .map(
      (p) =>
        `<option value="${p.id}">${p.name} (${p.damageDice}d8${
          p.specials.length ? ` · ${p.specials.join(', ')}` : ''
        })</option>`,
    )
    .join('');
  const targets = [...((globalThis as any).game?.actors ?? [])]
    .filter((a: any) => a?.id && a.id !== actor.id && (a.type === 'npc' || a.type === 'character' || a.type === 'summon'))
    .slice(0, 40);
  const combatTargets = [
    ...new Set(
      [...((globalThis as any).game?.combat?.combatants ?? [])]
        .map((c: any) => c?.actor)
        .filter((a: any) => a && a.id !== actor.id),
    ),
  ];
  const targetList = combatTargets.length ? combatTargets : targets;
  const targetOpts = targetList
    .map((a: any) => `<option value="${a.id}">${String(a.name || a.id)}</option>`)
    .join('');

  if (!powers.length) {
    (globalThis as any).ui?.notifications?.warn?.('No Attack/Special Powers available for Last Flare.');
  }

  const pick = await new Promise<{ powerId: string; targetId: string } | null>((resolve) => {
    new DialogCls({
      title: 'Last Flare',
      content: `
        <form>
          <label>Power<br/><select name="power" class="md-select">${powerOpts || '<option value="">—</option>'}</select></label>
          <label style="display:block;margin-top:8px;">Target<br/><select name="target" class="md-select">${targetOpts || '<option value="">—</option>'}</select></label>
        </form>`,
      buttons: {
        ok: {
          label: 'Strike',
          callback: (html: any) => {
            const root = html?.[0] ?? html;
            resolve({
              powerId: String(root.querySelector('[name="power"]')?.value || ''),
              targetId: String(root.querySelector('[name="target"]')?.value || ''),
            });
          },
        },
        cancel: { label: 'Skip strike', callback: () => resolve(null) },
      },
      default: 'ok',
      close: () => resolve(null),
    }).render(true);
  });

  if (pick?.powerId && pick?.targetId) {
    const power = powers.find((p) => p.id === pick.powerId);
    const target = (globalThis as any).game?.actors?.get?.(pick.targetId);
    if (power && target) {
      const maxDamage = power.damageDice * 8;
      const boostedSpecials = power.specials.map((s) =>
        applySpecialDeliveryBonuses(s, actor, { maximize: true }),
      );
      try {
        if (maxDamage > 0) {
          const { applyDamageToTarget } = await import('../dice/damage-dialog.js');
          await applyDamageToTarget(target, maxDamage, actor, {
            skipPhasing: true,
            skipReactionPrompt: true,
            lastFlare: true,
          } as any);
        }
        if (boostedSpecials.length) {
          const { applySpecialStringsToTarget } = await import('./apply-special-effects.js');
          await applySpecialStringsToTarget(target, boostedSpecials, actor, {
            sourceName: `${actor.name} · Last Flare · ${power.name}`,
          } as any);
        }
        await (globalThis as any).ChatMessage?.create?.({
          speaker: (globalThis as any).ChatMessage?.getSpeaker?.({ actor }),
          content: `<div class="last-flare-outcome"><h4>Last Flare — ${String(power.name)
            .replace(/</g, '&lt;')}</h4>
            <p>Auto-hit · Damage maximized: <strong>${maxDamage}</strong> (${power.damageDice}×8) before Armor.
            ${boostedSpecials.length ? ` Specials (×2 before Vulnerability): ${boostedSpecials.join(', ')}.` : ''}</p></div>`,
        });
      } catch (err) {
        console.warn('Mastery System | Last Flare apply failed', err);
      }
    }
  }

  await markCharacterDeadAndDeathSpark(actor);
}

async function resolveHoldFast(actor: any): Promise<void> {
  const bars = [...((actor.system?.health?.bars as any[]) || [])].map((b) => ({ ...b }));
  markBarsIncapacitated(bars);
  await actor.update?.({
    'system.health.bars': bars,
    'system.health.currentBar': Math.max(0, bars.length - 1),
  });

  const spark = await performSparkRoll(actor, { label: 'Hold Fast — Spark Roll' });
  const active = getActiveMemories(ensureCharacterMemories(actor.system).memories);
  const fadeCount = Math.min(spark.fails, active.length);
  if (fadeCount > 0) {
    const ids = await pickMemoryIds(
      actor,
      active,
      fadeCount,
      `Hold Fast — fade ${fadeCount} Memory(ies)`,
    );
    const next = setMemoryStates(readMemories(actor.system), ids, 'faded');
    await actor.update?.({ 'system.memories': next });
    (globalThis as any).ui?.notifications?.info?.(
      `${actor.name}: Hold Fast — ${fadeCount} Memory(ies) faded.`,
    );
  } else {
    (globalThis as any).ui?.notifications?.info?.(
      `${actor.name}: Hold Fast — Incapacitated (no Memories faded).`,
    );
  }
}

async function resolveAllIn(actor: any): Promise<void> {
  const spark = await performSparkRoll(actor, { label: 'All In — Spark Roll' });
  if (spark.successes <= 0) {
    await markCharacterDeadAndDeathSpark(actor);
    return;
  }
  const bars = [...((actor.system?.health?.bars as any[]) || [])].map((b) => ({ ...b }));
  const restored = restoreScarredBarsFromBroken(bars, spark.successes);
  let newActive = bars.findIndex((b) => Math.max(0, Number(b?.current) || 0) > 0);
  if (newActive < 0) newActive = Math.max(0, bars.length - 1);
  await actor.update?.({
    'system.health.bars': bars,
    'system.health.currentBar': newActive,
  });
  (globalThis as any).ui?.notifications?.info?.(
    `${actor.name}: All In — restored ${restored} Scarred bar(s). Still standing.`,
  );
}

export async function markCharacterDeadAndDeathSpark(actor: any): Promise<void> {
  await actor.setFlag?.('mastery-system', CHARACTER_DEAD_FLAG, {
    at: new Date().toISOString(),
  });
  // Archive: prefix name if not already
  const name = String(actor.name || 'Character');
  if (!name.startsWith('[Dead]')) {
    try {
      await actor.update?.({ name: `[Dead] ${name}` });
    } catch {
      /* ignore */
    }
  }

  const spark = await performSparkRoll(actor, { label: 'Death — Spark Roll (keep Memories)' });
  const all = ensureCharacterMemories(actor.system).memories;
  const keepCount = spark.successes;
  let keepIds: string[] = [];
  if (keepCount > 0 && all.length) {
    keepIds = await pickMemoryIds(actor, all, keepCount, `Death — keep up to ${keepCount} Memory(ies)`);
  }
  const keepSet = new Set(keepIds);
  const next = all.map((m) => ({
    ...m,
    state: (keepSet.has(m.id) ? 'active' : 'lost') as MemoryRecord['state'],
    used: false,
  }));
  await actor.update?.({ 'system.memories': next });
  (globalThis as any).ui?.notifications?.warn?.(
    `${actor.name}: Dead. Kept ${keepIds.length} Memory(ies); others lost.`,
  );
}

/**
 * Offer Death Moves when Broken newly scars. Mutates `bars` (holds Incapacitated).
 * Returns true if Death Moves handled the outcome (caller should still persist bars).
 */
export async function maybeOfferDeathMoves(
  actor: any,
  barsBefore: Array<{ name?: string; current?: number; max?: number }>,
  barsAfter: Array<{ name?: string; current?: number; max?: number }>,
): Promise<boolean> {
  if (!isPlayerCharacterActor(actor)) return false;
  if (!isBrokenNewlyScarred(barsBefore, barsAfter)) return false;

  holdIncapacitatedUntilDeathMove(barsAfter);
  await setPendingDeathMove(actor, true);

  // Persist intermediate bars so the sheet shows Broken scarred but not Incapacitated.
  try {
    const brokenIdx = barIndexByName(barsAfter, 'Broken');
    await actor.update?.({
      'system.health.bars': barsAfter,
      'system.health.currentBar': brokenIdx >= 0 ? brokenIdx : Math.max(0, barsAfter.length - 2),
    });
  } catch (err) {
    console.warn('Mastery System | Death Moves interim bar write failed', err);
  }

  const choice = await pickDeathMove(actor);
  await setPendingDeathMove(actor, false);

  if (choice === 'last-flare') {
    await resolveLastFlare(actor);
    return true;
  }
  if (choice === 'hold-fast') {
    await resolveHoldFast(actor);
    return true;
  }
  if (choice === 'all-in') {
    await resolveAllIn(actor);
    return true;
  }
  // Closed without choice → Hold Fast default
  await resolveHoldFast(actor);
  return true;
}

export async function offerDeathMovesForBrokenScar(actor: any): Promise<void> {
  const bars = [...((actor.system?.health?.bars as any[]) || [])].map((b) => ({ ...b }));
  const brokenIdx = barIndexByName(bars, 'Broken');
  if (brokenIdx < 0) return;
  const before = bars.map((b) => ({ ...b, current: Math.max(1, Number(b.current) || 0) }));
  // Synthetic: Broken was just scarred
  before[brokenIdx] = { ...before[brokenIdx]!, current: Math.max(1, Number(before[brokenIdx]!.max) || 1) };
  bars[brokenIdx] = { ...bars[brokenIdx]!, current: 0 };
  holdIncapacitatedUntilDeathMove(bars);
  await maybeOfferDeathMoves(actor, before, bars);
}

void getRulesMasteryRank;
