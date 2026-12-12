/**
 * Death Moves (Core v0.9.9.8) — PC only, when Broken becomes Scarred.
 * Last Flare / Hold Fast / All In. NPCs stay on normal Incapacitation.
 */

import {
  CHARACTER_DEAD_FLAG,
  PENDING_DEATH_MOVE_FLAG,
  ensureCharacterMemories,
  getActiveMemories,
  isMemoriesDeathMovesModuleEnabled,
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

/**
 * Legacy no-op for the five-bar track: Incapacitated is a state, not a bar.
 * Pending Death Move is gated via `pendingDeathMove` so `isIncapacitated` stays false
 * until the player chooses Last Flare / Hold Fast / All In.
 */
export function holdIncapacitatedUntilDeathMove(
  bars: Array<{ name?: string; current?: number; max?: number }>,
): void {
  // Strip any leftover sixth-bar Incapacitated entry from pre-migration actors.
  for (let i = bars.length - 1; i >= 0; i--) {
    if (String(bars[i]?.name || '').toLowerCase() === 'incapacitated') {
      bars.splice(i, 1);
    }
  }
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
      <li><strong>Last Flare</strong> — one Architect-approved last action (Attack, Special, another Power or heroic deed); succeeds automatically and is maximized, then death.</li>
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

export type LastFlarePowerInfo = {
  id: string;
  name: string;
  damageDice: number;
  specials: string[];
  /** True when the Power has damage dice and/or numeric Specials (Attack/Special path). */
  combatCapable: boolean;
};

export type LastFlareActionKind = 'attack-special' | 'other-power' | 'heroic-deed';

export function listLastFlarePowers(
  actor: any,
  opts?: { combatCapableOnly?: boolean },
): LastFlarePowerInfo[] {
  const items = [...(actor?.items ?? [])].filter((i: any) => i.type === 'power');
  const out: LastFlarePowerInfo[] = [];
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
    const combatCapable = damageDice > 0 || specials.length > 0;
    if (opts?.combatCapableOnly && !combatCapable) continue;
    out.push({
      id: String(item.id),
      name: String(item.name || 'Power'),
      damageDice,
      specials,
      combatCapable,
    });
  }
  return out;
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function collectLastFlareTargets(actor: any): any[] {
  const targets = [...((globalThis as any).game?.actors ?? [])]
    .filter(
      (a: any) =>
        a?.id &&
        a.id !== actor.id &&
        (a.type === 'npc' || a.type === 'character' || a.type === 'summon'),
    )
    .slice(0, 40);
  const combatTargets = [
    ...new Set(
      [...((globalThis as any).game?.combat?.combatants ?? [])]
        .map((c: any) => c?.actor)
        .filter((a: any) => a && a.id !== actor.id),
    ),
  ];
  return combatTargets.length ? combatTargets : targets;
}

async function applyLastFlarePowerToTarget(
  actor: any,
  power: LastFlarePowerInfo,
  target: any,
): Promise<void> {
  const maxDamage = power.damageDice * 8;
  const boostedSpecials = power.specials.map((s) =>
    applySpecialDeliveryBonuses(s, actor, { maximize: true }),
  );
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
    content: `<div class="last-flare-outcome"><h4>Last Flare — ${escapeHtml(power.name)}</h4>
      <p>Succeeds automatically · maximized.
      ${maxDamage > 0 ? ` Damage: <strong>${maxDamage}</strong> (${power.damageDice}×8) before Armor.` : ''}
      ${boostedSpecials.length ? ` Specials (×2 before Vulnerability): ${escapeHtml(boostedSpecials.join(', '))}.` : ''}
      ${maxDamage <= 0 && !boostedSpecials.length ? ' (no damage or Specials to maximize.)' : ''}</p></div>`,
  });
}

async function resolveLastFlare(actor: any): Promise<void> {
  const DialogCls = (globalThis as any).Dialog;
  const combatPowers = listLastFlarePowers(actor, { combatCapableOnly: true });
  const allPowers = listLastFlarePowers(actor);
  const targetList = collectLastFlareTargets(actor);
  const targetOpts = targetList
    .map((a: any) => `<option value="${a.id}">${escapeHtml(String(a.name || a.id))}</option>`)
    .join('');

  const kind = await new Promise<LastFlareActionKind | null>((resolve) => {
    new DialogCls({
      title: 'Last Flare — choose action',
      content: `
        <p>One last action the <strong>Architect approves</strong>. It succeeds automatically and is maximized; then death.</p>
        <ul>
          <li><strong>Attack / Special</strong> — auto-hit maximized Power with damage or Specials.</li>
          <li><strong>Another Power</strong> — any owned Power; maximized where applicable.</li>
          <li><strong>Heroic deed</strong> — narrative last act; Architect confirms success.</li>
        </ul>`,
      buttons: {
        attack: { label: 'Attack / Special', callback: () => resolve('attack-special') },
        other: { label: 'Another Power', callback: () => resolve('other-power') },
        deed: { label: 'Heroic deed', callback: () => resolve('heroic-deed') },
        skip: { label: 'Skip (die only)', callback: () => resolve(null) },
      },
      default: 'attack',
      close: () => resolve(null),
    }).render(true);
  });

  if (kind === 'heroic-deed') {
    const deed = await new Promise<string | null>((resolve) => {
      new DialogCls({
        title: 'Last Flare — Heroic deed',
        content: `
          <form>
            <p>Describe the deed. The Architect must approve; it succeeds automatically (no roll).</p>
            <label>Deed<br/><textarea name="deed" rows="4" style="width:100%;" placeholder="e.g. hold the gate while the others escape…"></textarea></label>
          </form>`,
        buttons: {
          ok: {
            label: 'Confirm deed',
            callback: (html: any) => {
              const root = html?.[0] ?? html;
              resolve(String(root.querySelector('[name="deed"]')?.value || '').trim());
            },
          },
          cancel: { label: 'Cancel', callback: () => resolve(null) },
        },
        default: 'ok',
        close: () => resolve(null),
      }).render(true);
    });
    if (deed) {
      await (globalThis as any).ChatMessage?.create?.({
        speaker: (globalThis as any).ChatMessage?.getSpeaker?.({ actor }),
        content: `<div class="last-flare-outcome"><h4>Last Flare — Heroic deed</h4>
          <p>Succeeds automatically (Architect-approved).</p>
          <blockquote>${escapeHtml(deed)}</blockquote></div>`,
      });
    }
  } else if (kind === 'attack-special' || kind === 'other-power') {
    const powers = kind === 'attack-special' ? combatPowers : allPowers;
    if (!powers.length) {
      (globalThis as any).ui?.notifications?.warn?.(
        kind === 'attack-special'
          ? 'No Attack/Special Powers available for Last Flare.'
          : 'No Powers available for Last Flare.',
      );
    }
    const powerOpts = powers
      .map(
        (p) =>
          `<option value="${p.id}">${escapeHtml(p.name)}${
            p.damageDice > 0 || p.specials.length
              ? ` (${p.damageDice}d8${p.specials.length ? ` · ${escapeHtml(p.specials.join(', '))}` : ''})`
              : ''
          }</option>`,
      )
      .join('');

    const pick = await new Promise<{ powerId: string; targetId: string } | null>((resolve) => {
      new DialogCls({
        title: kind === 'attack-special' ? 'Last Flare — Attack / Special' : 'Last Flare — Power',
        content: `
          <form>
            <p>Architect-approved. Succeeds automatically; damage and numeric Specials are maximized.</p>
            <label>Power<br/><select name="power" class="md-select">${powerOpts || '<option value="">—</option>'}</select></label>
            <label style="display:block;margin-top:8px;">Target (optional for non-damage Powers)<br/>
              <select name="target" class="md-select"><option value="">— none —</option>${targetOpts}</select>
            </label>
          </form>`,
        buttons: {
          ok: {
            label: 'Resolve',
            callback: (html: any) => {
              const root = html?.[0] ?? html;
              resolve({
                powerId: String(root.querySelector('[name="power"]')?.value || ''),
                targetId: String(root.querySelector('[name="target"]')?.value || ''),
              });
            },
          },
          cancel: { label: 'Skip action', callback: () => resolve(null) },
        },
        default: 'ok',
        close: () => resolve(null),
      }).render(true);
    });

    if (pick?.powerId) {
      const power = powers.find((p) => p.id === pick.powerId);
      const target = pick.targetId
        ? (globalThis as any).game?.actors?.get?.(pick.targetId)
        : null;
      if (power) {
        try {
          if (target && (power.damageDice > 0 || power.specials.length)) {
            await applyLastFlarePowerToTarget(actor, power, target);
          } else {
            await (globalThis as any).ChatMessage?.create?.({
              speaker: (globalThis as any).ChatMessage?.getSpeaker?.({ actor }),
              content: `<div class="last-flare-outcome"><h4>Last Flare — ${escapeHtml(power.name)}</h4>
                <p>Succeeds automatically (Architect-approved)${
                  power.damageDice > 0 || power.specials.length
                    ? '; pick a target next time to apply maximized damage/Specials.'
                    : '.'
                }</p></div>`,
            });
          }
        } catch (err) {
          console.warn('Mastery System | Last Flare apply failed', err);
        }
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
    state: (keepSet.has(m.id) ? 'active' : 'faded') as MemoryRecord['state'],
    used: false,
  }));
  await actor.update?.({ 'system.memories': next });
  (globalThis as any).ui?.notifications?.warn?.(
    `${actor.name}: Dead. Kept ${keepIds.length} Memory(ies); others faded.`,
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
  if (!isMemoriesDeathMovesModuleEnabled()) return false;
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
