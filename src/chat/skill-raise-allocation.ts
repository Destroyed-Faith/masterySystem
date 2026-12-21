/**
 * Post-success ordinary Skill Raise effect allocation on the result chat card.
 * Free Raises (Memories + optional GM bonus) are chosen here after success — never before the roll.
 * Combat / Ritual cards never receive this panel.
 */

import {
  SKILL_RAISE_EFFECTS,
  SKILL_RAISE_EFFECT_LABELS,
  ensureCharacterMemories,
  finalizeSkillCheckAllocation,
  getUnusedMemories,
  markMemoriesUsed,
  memoriesEligibleForCheck,
  readMemories,
  skillCheckSuccessRaiseBudget,
  type SkillCheckResolvedSnapshot,
  type SkillRaiseEffect,
} from '../rules/index.js';

const FLAG_SCOPE = 'mastery-system';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readSnapshot(message: any): SkillCheckResolvedSnapshot | null {
  const flags = message?.flags?.[FLAG_SCOPE] ?? message?.getFlag?.(FLAG_SCOPE) ?? {};
  const raw = flags.skillCheckSnapshot;
  if (!raw || typeof raw !== 'object') return null;
  if (raw.schema && raw.schema !== 'df-skill-check-2026-10-24') return null;
  return raw as SkillCheckResolvedSnapshot;
}

function userMayAllocate(user: any, snapshot: SkillCheckResolvedSnapshot): boolean {
  if (!user) return false;
  if (user.isGM) return true;
  const actor = (globalThis as any).game?.actors?.get?.(snapshot.actorId);
  if (!actor) return false;
  return typeof actor.testUserPermission === 'function'
    ? actor.testUserPermission(user, 'OWNER')
    : false;
}

function isGmUser(): boolean {
  return !!(globalThis as any).game?.user?.isGM;
}

function snapshotTrained(snapshot: SkillCheckResolvedSnapshot): boolean {
  if (typeof snapshot.trained === 'boolean') return snapshot.trained;
  // Legacy cards without `trained`: treat non-Untrained names as trained.
  const name = String(snapshot.skillName || '')
    .trim()
    .toLowerCase();
  return name !== 'untrained' && !name.startsWith('untrained');
}

function budgetOf(snapshot: SkillCheckResolvedSnapshot, freeOverride?: number) {
  const free =
    freeOverride !== undefined
      ? Math.max(0, Math.floor(Number(freeOverride) || 0))
      : Math.max(0, Math.floor(Number(snapshot.freeRaisesAvailableAtSuccess) || 0));
  return skillCheckSuccessRaiseBudget(
    snapshot.skillRankAtRoll,
    snapshot.paidRaisesDeclared,
    free,
  );
}

function listUnusedMemoriesForSnapshot(snapshot: SkillCheckResolvedSnapshot): Array<{
  id: string;
  title: string;
}> {
  const actor = (globalThis as any).game?.actors?.get?.(snapshot.actorId);
  if (!actor) return [];
  if (!memoriesEligibleForCheck({ actor, trained: snapshotTrained(snapshot) })) return [];
  try {
    return getUnusedMemories(ensureCharacterMemories(actor.system).memories).map((m) => ({
      id: m.id,
      title: m.title,
    }));
  } catch {
    return [];
  }
}

function buildPanelHtml(snapshot: SkillCheckResolvedSnapshot, interactive: boolean): string {
  if (!snapshot.success || snapshot.allocationStatus === 'not-applicable') {
    return `<div class="ms-sra-fail-note">Failed — Final TN ${escapeHtml(
      snapshot.finalTn,
    )}. No Raise effects.</div>`;
  }

  const trained = snapshotTrained(snapshot);
  const budget = budgetOf(snapshot);
  const alloc = snapshot.effectAllocation ?? {
    scope: 0,
    speed: 0,
    quality: 0,
    efficiency: 0,
    insight: 0,
    safety: 0,
  };
  const spent = SKILL_RAISE_EFFECTS.reduce(
    (n, k) => n + Math.max(0, Math.floor(Number(alloc[k]) || 0)),
    0,
  );
  const left = Math.max(0, budget.available - spent);

  // Untrained successes are stored as finalized with an empty budget — say so
  // before the "Raises assigned" summary so GMs are not looking for a missing table.
  if (!trained) {
    return `<div class="ms-sra-pending-ro">Untrained — no Raise effects (Scope / Speed / Quality / …).</div>`;
  }

  if (snapshot.allocationStatus === 'finalized') {
    const parts = SKILL_RAISE_EFFECTS.filter((k) => (alloc[k] ?? 0) > 0)
      .map((k) => `${SKILL_RAISE_EFFECT_LABELS[k].label} ${alloc[k]}`)
      .join(' · ');
    const freeBit =
      budget.free > 0 ? ` (${budget.paid} Paid + ${budget.free} Free)` : ` (${budget.paid} Paid)`;
    return `
      <div class="ms-sra-finalized">
        <div class="ms-sra-balance"><b>Raises assigned</b><strong>${spent} / ${budget.available}${freeBit}</strong></div>
        <p class="ms-sra-summary success">${parts ? escapeHtml(parts) : 'No effects used.'}</p>
        ${
          snapshot.proposedBenefit
            ? `<p class="ms-sra-benefit">${escapeHtml(snapshot.proposedBenefit)}</p>`
            : ''
        }
        <p class="ms-sra-hint">GM adjudicates the concrete fiction.</p>
      </div>`;
  }

  if (!interactive) {
    return `<div class="ms-sra-pending-ro">Raises: ${budget.paid} Paid · Free Raises after success — waiting for the player or GM.</div>`;
  }

  const memories = listUnusedMemoriesForSnapshot(snapshot);
  const memoryRows = memories.length
    ? memories
        .map(
          (m) =>
            `<label class="ms-sra-memory-row">
              <input type="checkbox" class="ms-sra-memory-check" value="${escapeHtml(m.id)}" form="ms-ui-only" />
              ${escapeHtml(m.title)} <span class="ms-sra-memory-tag">+1 Free</span>
            </label>`,
        )
        .join('')
    : `<p class="ms-sra-hint">No unused Memories.</p>`;

  const gmBonus = Math.max(0, Math.floor(Number(snapshot.gmBonusFreeRaises) || 0));
  const gmBlock = isGmUser()
    ? `<div class="ms-sra-gm-free">
        <span>GM Free Raises</span>
        <div class="ms-sra-stepper">
          <button type="button" class="ms-sra-gm-free-minus" aria-label="Decrease GM Free Raises">−</button>
          <output class="ms-sra-gm-free-count">${gmBonus}</output>
          <button type="button" class="ms-sra-gm-free-plus" aria-label="Increase GM Free Raises">+</button>
        </div>
      </div>`
    : gmBonus > 0
      ? `<p class="ms-sra-hint">GM Free Raises: <strong>${gmBonus}</strong></p><input type="hidden" class="ms-sra-gm-free-count" value="${gmBonus}" />`
      : `<input type="hidden" class="ms-sra-gm-free-count" value="0" />`;

  const rows = SKILL_RAISE_EFFECTS.map((key) => {
    const meta = SKILL_RAISE_EFFECT_LABELS[key];
    const n = Math.max(0, Math.floor(Number(alloc[key]) || 0));
    return `
      <div class="ms-sra-row" data-effect="${key}">
        <div>
          <div class="ms-sra-effect-title">${escapeHtml(meta.label)}</div>
          <div class="ms-sra-effect-desc">${escapeHtml(meta.summary)}</div>
        </div>
        <div class="ms-sra-stepper">
          <button type="button" class="ms-sra-minus" data-effect="${key}" aria-label="${escapeHtml(
            meta.label,
          )} decrease" ${n <= 0 ? 'disabled' : ''}>−</button>
          <output class="ms-sra-count" data-effect="${key}">${n}</output>
          <button type="button" class="ms-sra-plus" data-effect="${key}" aria-label="${escapeHtml(
            meta.label,
          )} increase" ${left <= 0 ? 'disabled' : ''}>+</button>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="ms-sra-panel" data-ms-sra="1">
      <div class="ms-sra-free-block">
        <div class="ms-sra-balance">
          <b>Free Raises (after success)</b>
          <strong class="ms-sra-free-live">0 Free</strong>
        </div>
        <p class="ms-sra-hint">Memories and/or GM Free Raises. Add Free first, then spend them on effects below.</p>
        <div class="ms-sra-memories">${memoryRows}</div>
        ${gmBlock}
      </div>
      <div class="ms-sra-balance">
        <b>Raise effects</b>
        <strong class="ms-sra-left">${left} / ${budget.available} left</strong>
      </div>
      <div class="ms-sra-hint ms-sra-budget-hint">${budget.paid} Paid + <span class="ms-sra-free-in-hint">0</span> Free — Scope / Speed / Quality / Efficiency / Insight / Safety</div>
      ${rows}
      <div class="ms-sra-field">
        <label for="ms-sra-benefit">Specific benefit (agree with GM)</label>
        <textarea class="ms-sra-benefit-input" rows="2" placeholder="e.g. two more related track groups" name="ms-ms-sra-benefit-input" form="ms-ui-only">${escapeHtml(
          snapshot.proposedBenefit || '',
        )}</textarea>
      </div>
      <div class="ms-sra-actions">
        <button type="button" class="ms-sra-finish-empty">Finish without effects</button>
        <button type="button" class="ms-sra-apply">Apply Raises</button>
      </div>
    </div>`;
}

function emptyZeroAllocation(): Record<SkillRaiseEffect, number> {
  return {
    scope: 0,
    speed: 0,
    quality: 0,
    efficiency: 0,
    insight: 0,
    safety: 0,
  };
}

function localCounts(host: HTMLElement): Record<SkillRaiseEffect, number> {
  const out = emptyZeroAllocation();
  for (const key of SKILL_RAISE_EFFECTS) {
    const el = host.querySelector(`.ms-sra-count[data-effect="${key}"]`);
    out[key] = Math.max(0, Math.floor(Number(el?.textContent) || 0));
  }
  return out;
}

function readLiveFree(panel: HTMLElement): { free: number; memoryIds: string[]; gmBonus: number } {
  const memoryIds = Array.from(panel.querySelectorAll('.ms-sra-memory-check:checked')).map((el) =>
    String((el as HTMLInputElement).value || ''),
  ).filter(Boolean);
  const gmEl = panel.querySelector('.ms-sra-gm-free-count');
  const gmBonus = Math.max(
    0,
    Math.floor(Number(gmEl?.textContent ?? (gmEl as HTMLInputElement | null)?.value) || 0),
  );
  return { free: memoryIds.length + gmBonus, memoryIds, gmBonus };
}

async function persistSnapshot(message: any, snapshot: SkillCheckResolvedSnapshot): Promise<void> {
  await message.setFlag(FLAG_SCOPE, 'skillCheckSnapshot', snapshot);
}

async function commitMemories(actorId: string, memoryIds: string[]): Promise<void> {
  if (!memoryIds.length) return;
  const actor = (globalThis as any).game?.actors?.get?.(actorId);
  if (!actor) return;
  const next = markMemoriesUsed(readMemories(actor.system), memoryIds);
  await actor.update({ 'system.memories': next });
}

function renderIntoHost(message: any, html: HTMLElement): void {
  const snapshot = readSnapshot(message);
  const host = html.querySelector('[data-ms-skill-raise-host]') as HTMLElement | null;
  if (!host) return;
  if (!snapshot) {
    host.innerHTML = '';
    return;
  }
  const user = (globalThis as any).game?.user;
  const interactive =
    snapshot.allocationStatus === 'pending' && userMayAllocate(user, snapshot);
  host.innerHTML = buildPanelHtml(snapshot, interactive);

  if (!interactive || snapshot.allocationStatus !== 'pending') return;

  const panel = host.querySelector('[data-ms-sra]') as HTMLElement | null;
  if (!panel) return;

  const refreshDisabled = () => {
    const { free } = readLiveFree(panel);
    const budget = budgetOf(snapshot, free);
    const counts = localCounts(panel);
    const spent = SKILL_RAISE_EFFECTS.reduce((n, k) => n + counts[k], 0);
    const left = Math.max(0, budget.available - spent);
    const leftEl = panel.querySelector('.ms-sra-left');
    if (leftEl) leftEl.textContent = `${left} / ${budget.available} left`;
    const freeLive = panel.querySelector('.ms-sra-free-live');
    if (freeLive) freeLive.textContent = `${free} Free`;
    const freeHint = panel.querySelector('.ms-sra-free-in-hint');
    if (freeHint) freeHint.textContent = String(free);
    for (const key of SKILL_RAISE_EFFECTS) {
      const minus = panel.querySelector(`.ms-sra-minus[data-effect="${key}"]`) as HTMLButtonElement | null;
      const plus = panel.querySelector(`.ms-sra-plus[data-effect="${key}"]`) as HTMLButtonElement | null;
      if (minus) minus.disabled = counts[key] <= 0;
      if (plus) plus.disabled = left <= 0;
    }
  };

  panel.querySelectorAll('.ms-sra-memory-check').forEach((el) => {
    el.addEventListener('change', () => refreshDisabled());
  });

  const bumpGm = (delta: number) => {
    const out = panel.querySelector('.ms-sra-gm-free-count');
    if (!out || !isGmUser()) return;
    const n = Math.max(0, Math.floor(Number(out.textContent) || 0) + delta);
    out.textContent = String(n);
    refreshDisabled();
    // Persist so the owning player sees the GM award on their client.
    void persistSnapshot(message, {
      ...snapshot,
      gmBonusFreeRaises: n,
    }).then(() => {
      // Keep interactive panel; other clients re-render from flags on sync.
    });
  };
  panel.querySelector('.ms-sra-gm-free-minus')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    bumpGm(-1);
  });
  panel.querySelector('.ms-sra-gm-free-plus')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    bumpGm(1);
  });

  panel.querySelectorAll('.ms-sra-minus').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      const key = (btn as HTMLElement).dataset.effect as SkillRaiseEffect;
      const out = panel.querySelector(`.ms-sra-count[data-effect="${key}"]`);
      if (!out) return;
      const n = Math.max(0, Math.floor(Number(out.textContent) || 0) - 1);
      out.textContent = String(n);
      refreshDisabled();
    });
  });
  panel.querySelectorAll('.ms-sra-plus').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      const key = (btn as HTMLElement).dataset.effect as SkillRaiseEffect;
      const { free } = readLiveFree(panel);
      const budget = budgetOf(snapshot, free);
      const counts = localCounts(panel);
      const spent = SKILL_RAISE_EFFECTS.reduce((n, k) => n + counts[k], 0);
      if (spent >= budget.available) return;
      const out = panel.querySelector(`.ms-sra-count[data-effect="${key}"]`);
      if (!out) return;
      out.textContent = String(counts[key] + 1);
      refreshDisabled();
    });
  });

  const apply = async (allowZero: boolean) => {
    if (!userMayAllocate((globalThis as any).game?.user, snapshot)) {
      (globalThis as any).ui?.notifications?.warn?.('You cannot allocate Raises for this character.');
      return;
    }
    const benefit =
      (panel.querySelector('.ms-sra-benefit-input') as HTMLTextAreaElement | null)?.value ?? '';
    // Finish without effects: do not spend Memories / GM Free Raises.
    const live = allowZero
      ? { free: 0, memoryIds: [] as string[], gmBonus: 0 }
      : readLiveFree(panel);
    const allocation = allowZero
      ? emptyZeroAllocation()
      : localCounts(panel);
    const gmBonus = allowZero
      ? 0
      : Math.max(0, Math.floor(Number(snapshot.gmBonusFreeRaises) || live.gmBonus || 0));
    const freeTotal = allowZero ? 0 : live.memoryIds.length + gmBonus;
    const withFree: SkillCheckResolvedSnapshot = {
      ...snapshot,
      freeRaisesAvailableAtSuccess: freeTotal,
      gmBonusFreeRaises: gmBonus,
      trained: true,
    };
    const next = finalizeSkillCheckAllocation(withFree, allocation, benefit, { allowZero });
    if (!next.ok) {
      (globalThis as any).ui?.notifications?.warn?.(next.error ?? 'Invalid allocation.');
      return;
    }
    if (!allowZero) {
      const budget = budgetOf(withFree);
      const spent = SKILL_RAISE_EFFECTS.reduce((n, k) => n + allocation[k], 0);
      if (spent > budget.available) {
        (globalThis as any).ui?.notifications?.warn?.('Too many Raise effects.');
        return;
      }
    }
    try {
      await commitMemories(String(snapshot.actorId), live.memoryIds);
    } catch (err) {
      console.warn('Mastery System | mark Memories used failed', err);
      (globalThis as any).ui?.notifications?.warn?.('Could not mark Memories used.');
      return;
    }
    await persistSnapshot(message, {
      ...next.snapshot,
      allocationStatus: 'finalized',
      freeRaisesAvailableAtSuccess: freeTotal,
      gmBonusFreeRaises: gmBonus,
    });
    renderIntoHost(message, html);
  };

  panel.querySelector('.ms-sra-apply')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    void apply(false);
  });
  panel.querySelector('.ms-sra-finish-empty')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    void apply(true);
  });

  refreshDisabled();
}

let registered = false;

export function registerSkillRaiseAllocationHandlers(): void {
  if (registered) return;
  registered = true;

  // Foundry v13+: renderChatMessage is deprecated — use HTMLElement hook only.
  Hooks.on('renderChatMessageHTML', (message: any, html: HTMLElement | JQuery) => {
    const root =
      html instanceof HTMLElement ? html : ((html as JQuery)?.[0] as HTMLElement | undefined);
    if (!root) return;
    try {
      renderIntoHost(message, root);
    } catch (err) {
      console.warn('Mastery System | skill raise allocation render failed', err);
    }
  });
}
