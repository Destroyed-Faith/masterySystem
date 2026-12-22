/**
 * One path for setting a catalog status on a character or NPC.
 *
 * Combat, the sheet, and the carousel read flags first, then `system.statusEffects`.
 * The token status bar reads ActiveEffects. Both have to move together,
 * including when a Special never triggered on its own.
 */

import { canCurrentUserUpdateDocument, hasActiveGm } from '../combat/combat-permissions.js';
import { compareSpecialDisplayNames, getEffectById } from '../utils/special-effects.js';
import {
  coerceStatusEffectsArray,
  encodeStatusFlag,
  hasActiveSpecial,
  readActorStatusEffects,
  statusEntryId,
  type RawStatusEntry,
} from './active-specials.js';
import {
  isSelectableStatusId,
  isSystemStatusId,
  MASTERY_STATUS_EFFECTS,
} from './status-effects.js';
import { tokenDocOfActor } from './status-target.js';

export interface StatusAddChoice {
  id: string;
  name: string;
  hasValue: boolean;
  img: string;
}


const mirroring = new Map<string, Promise<void>>();

function catalogById(id: string): (typeof MASTERY_STATUS_EFFECTS)[number] | undefined {
  const key = String(id || '').trim().toLowerCase();
  return MASTERY_STATUS_EFFECTS.find((e) => e.id === key);
}

function choiceFromCatalog(id: string): StatusAddChoice | undefined {
  const key = String(id || '').trim().toLowerCase();
  const effect = catalogById(key);
  if (!effect) return undefined;
  const def = getEffectById(key);
  return {
    id: effect.id,
    name: effect.name,
    hasValue: def?.hasValue === true,
    img: effect.img,
  };
}

/**
 * Statuses combat / Powers / Grapple may write via setActorCatalogStatus.
 * Broader than the GM add menu (includes Stunned, Surprise, Regeneration, Crit).
 */
export function isAssignableStatusId(id: string): boolean {
  const key = String(id || '').trim().toLowerCase();
  if (key === 'invisible') return false;
  return isSystemStatusId(key);
}

/** Statuses offered in the sheet / Token HUD add menus (DF Core persistent Specials). */
export function isMenuAssignableStatusId(id: string): boolean {
  return isSelectableStatusId(id);
}

export function listAssignableStatuses(): StatusAddChoice[] {
  const out: StatusAddChoice[] = [];
  for (const effect of MASTERY_STATUS_EFFECTS) {
    if (!isSelectableStatusId(effect.id)) continue;
    const choice = choiceFromCatalog(effect.id);
    if (choice) out.push(choice);
  }
  out.sort((a, b) => compareSpecialDisplayNames(a.name, b.name));
  return out;
}

/** Selectable + system-managed choices for token icon sync. */
export function listSystemStatusChoices(): StatusAddChoice[] {
  const out: StatusAddChoice[] = [];
  for (const effect of MASTERY_STATUS_EFFECTS) {
    if (!isSystemStatusId(effect.id)) continue;
    const choice = choiceFromCatalog(effect.id);
    if (choice) out.push(choice);
  }
  return out;
}

export function choiceForStatus(id: string): StatusAddChoice | undefined {
  const key = String(id || '').trim().toLowerCase();
  if (!isSystemStatusId(key)) return undefined;
  return choiceFromCatalog(key);
}

function entryMatches(entry: RawStatusEntry, id: string): boolean {
  const resolved = statusEntryId(entry) || String(entry?.id || '').trim().toLowerCase();
  return resolved === id;
}

/** Add a missing status, or replace its rank when `value` is given. */
export function upsertStatusEntry(list: unknown, statusId: string, value?: number | null): RawStatusEntry[] {
  const id = String(statusId || '').trim().toLowerCase();
  const next = coerceStatusEffectsArray(list).map((e) => ({ ...(e as object) })) as RawStatusEntry[];
  if (!isAssignableStatusId(id)) return next;
  const choice = choiceForStatus(id);
  const numeric =
    value === undefined || value === null || value === ('' as any)
      ? null
      : Math.floor(Number(value));
  const idx = next.findIndex((e) => entryMatches(e, id));
  if (idx >= 0) {
    if (choice?.hasValue && numeric != null && Number.isFinite(numeric) && numeric > 0) {
      next[idx] = { ...next[idx], id, name: choice.name, value: numeric };
    }
    return next;
  }
  const entry: RawStatusEntry = { id, name: choice?.name || id };
  if (choice?.hasValue) {
    entry.value = numeric != null && Number.isFinite(numeric) && numeric > 0 ? numeric : 1;
  }
  next.push(entry);
  return next;
}

export function removeStatusById(list: unknown, statusId: string): RawStatusEntry[] {
  const id = String(statusId || '').trim().toLowerCase();
  return coerceStatusEffectsArray(list).filter((e) => !entryMatches(e, id));
}

function listChanged(before: unknown, after: RawStatusEntry[]): boolean {
  return JSON.stringify(coerceStatusEffectsArray(before)) !== JSON.stringify(after);
}

function actorEffects(actor: any): any[] {
  const effects = actor?.effects;
  if (!effects) return [];
  if (Array.isArray(effects.contents)) return effects.contents;
  if (typeof effects[Symbol.iterator] === 'function') return Array.from(effects);
  return [];
}

/** Catalog id carried by a token ActiveEffect, ignoring active buffs. */
export function statusIdFromEffect(effect: any): string | null {
  if (!effect) return null;
  if (effect.flags?.['mastery-system']?.activeBuff === true) return null;
  const core = String(effect.flags?.core?.statusId ?? '').trim().toLowerCase();
  if (isAssignableStatusId(core)) return core;
  const statuses = effect.statuses;
  const ids: string[] = [];
  if (statuses?.forEach) {
    statuses.forEach((entry: unknown) => ids.push(String(entry)));
  } else if (Array.isArray(statuses)) {
    ids.push(...statuses.map((entry) => String(entry)));
  } else if (statuses && typeof statuses === 'object') {
    ids.push(...Object.keys(statuses));
  }
  for (const raw of ids) {
    const id = raw.trim().toLowerCase();
    if (isAssignableStatusId(id)) return id;
  }
  const name = String(effect.name ?? effect.label ?? '').trim().toLowerCase();
  const byName = MASTERY_STATUS_EFFECTS.find(
    (e) => e.id === name || e.name.toLowerCase() === name,
  );
  return byName && isAssignableStatusId(byName.id) ? byName.id : null;
}

export function tokenHasStatus(actor: any, statusId: string): boolean {
  const id = String(statusId || '').trim().toLowerCase();
  if (!id) return false;
  if (actor?.statuses?.has?.(id)) return true;
  return actorEffects(actor).some((effect) => statusIdFromEffect(effect) === id);
}

function shouldMirrorIcons(actor: any): boolean {
  if (typeof actor?.toggleStatusEffect !== 'function' && typeof actor?.createEmbeddedDocuments !== 'function') {
    return false;
  }
  const user = typeof game !== 'undefined' ? (game as any).user : null;
  if (!user) return true;
  if (!canCurrentUserUpdateDocument(actor)) return false;
  if (user.isGM) return true;
  return !hasActiveGm();
}

async function fallbackToggle(actor: any, choice: StatusAddChoice, active: boolean): Promise<void> {
  const matches = actorEffects(actor).filter((effect) => statusIdFromEffect(effect) === choice.id);
  if (!active) {
    const ids = matches.map((effect) => String(effect.id ?? effect._id ?? '')).filter(Boolean);
    if (ids.length && typeof actor.deleteEmbeddedDocuments === 'function') {
      await actor.deleteEmbeddedDocuments('ActiveEffect', ids);
    }
    return;
  }
  if (matches.length || typeof actor.createEmbeddedDocuments !== 'function') return;
  const base = { name: choice.name, img: choice.img, icon: choice.img };
  try {
    await actor.createEmbeddedDocuments('ActiveEffect', [{ ...base, statuses: [choice.id] }]);
  } catch {
    await actor.createEmbeddedDocuments('ActiveEffect', [{ ...base, statuses: new Set([choice.id]) }]);
  }
}

function effectIconSrc(effect: any): string {
  return String(effect?.img || effect?.icon || '').trim();
}

/** Point an existing token status at the current catalog art (effect-token icons included). */
async function refreshStatusIconArt(actor: any, choice: StatusAddChoice): Promise<void> {
  const stale = actorEffects(actor).filter(
    (effect) => statusIdFromEffect(effect) === choice.id && effectIconSrc(effect) !== choice.img,
  );
  if (!stale.length) return;
  for (const effect of stale) {
    try {
      if (typeof effect.update === 'function') {
        await effect.update({ img: choice.img });
        continue;
      }
    } catch (err) {
      console.warn('Mastery System | status icon art update failed', choice.id, err);
    }
  }
  if (typeof actor.updateEmbeddedDocuments !== 'function') return;
  const pending = stale.filter((effect) => effectIconSrc(effect) !== choice.img);
  if (!pending.length) return;
  try {
    await actor.updateEmbeddedDocuments(
      'ActiveEffect',
      pending.map((effect) => ({
        _id: String(effect.id ?? effect._id ?? ''),
        img: choice.img,
      })),
    );
  } catch (err) {
    console.warn('Mastery System | status icon art update failed', choice.id, err);
  }
}

/** Make the token status-bar icons match `system.statusEffects`. */
export function syncTokenStatusIcons(actor: any): Promise<void> {
  const actorId = String(actor?.id || '');
  if (!actorId) return Promise.resolve();
  const existing = mirroring.get(actorId);
  if (existing) return existing;
  if (!shouldMirrorIcons(actor)) return Promise.resolve();

  const job = (async () => {
    for (const choice of listSystemStatusChoices()) {
      const want = hasActiveSpecial(actor, choice.id);
      const have = tokenHasStatus(actor, choice.id);
      if (want && have) {
        await refreshStatusIconArt(actor, choice);
        continue;
      }
      if (want === have) continue;
      try {
        if (typeof actor.toggleStatusEffect === 'function') {
          await actor.toggleStatusEffect(choice.id, { active: want, overlay: false });
        } else {
          await fallbackToggle(actor, choice, want);
        }
      } catch (err) {
        try {
          await fallbackToggle(actor, choice, want);
        } catch (err2) {
          console.warn('Mastery System | status icon failed', choice.id, err2 ?? err);
        }
      }
    }
  })().finally(() => {
    mirroring.delete(actorId);
  });
  mirroring.set(actorId, job);
  return job;
}

export function isMirroringStatusIcons(actor: any): boolean {
  return mirroring.has(String(actor?.id || ''));
}

async function applyStatusUpdate(
  actor: any,
  update: Record<string, unknown>,
  options?: Record<string, unknown>,
): Promise<void> {
  const g = globalThis as any;
  if (typeof g.game === 'undefined' || !g.game?.user) {
    await actor.update(update, options);
    return;
  }
  const { updateActorViaGm } = await import('../combat/gm-relay.js');
  await updateActorViaGm(actor, update, options);
}

export async function writeTokenStatusJson(token: any, encoded: string): Promise<void> {
  if (!token) return;
  if (typeof token.setFlag === 'function') {
    await token.setFlag('mastery-system', 'statusJson', encoded);
    return;
  }
  token.flags = token.flags || {};
  token.flags['mastery-system'] = {
    ...(token.flags['mastery-system'] || {}),
    statusJson: encoded,
  };
}

async function persistStatusList(
  actor: any,
  list: RawStatusEntry[],
  extra: Record<string, unknown> = {},
): Promise<void> {
  const encoded = encodeStatusFlag(list);
  const token = tokenDocOfActor(actor);
  const g = globalThis as any;
  const noGame = typeof g.game === 'undefined' || !g.game?.user;
  if (token && (noGame || canCurrentUserUpdateDocument(token))) {
    try {
      await writeTokenStatusJson(token, encoded);
    } catch (err) {
      console.warn('Mastery System | token status flag write failed', err);
    }
  }

  // Actor flags next. ActorDelta may still drop this on unlinked tokens;
  // the token flag above is what the carousel and token sheet read.
  await applyStatusUpdate(actor, {
    'flags.mastery-system.statusJson': encoded,
    ...extra,
  });
  try {
    await applyStatusUpdate(actor, { 'system.statusEffects': list }, { diff: false });
  } catch (err) {
    console.warn('Mastery System | system.statusEffects write dropped', err);
  }
}

export async function writeActorStatusList(
  actor: any,
  list: RawStatusEntry[],
  extra: Record<string, unknown> = {},
  opts?: { deferVisuals?: boolean },
): Promise<void> {
  if (!actor) return;
  const before = readActorStatusEffects(actor);
  await persistStatusList(actor, list, extra);
  void import('../ui/special-token-arrival.js')
    .then((mod) => mod.announceStatusGains(actor, before, list))
    .catch(() => undefined);

  const finishVisuals = async () => {
    await syncTokenStatusIcons(actor);
    const sheet = actor.sheet;
    if (sheet?.rendered) {
      try {
        await sheet.render(false);
      } catch {
        /* sheet may already be redrawing */
      }
    }
  };

  if (opts?.deferVisuals) {
    const anim = tokenDocOfActor(actor)?.object?.movementAnimationPromise;
    if (anim && typeof anim.then === 'function') {
      void anim.then(() => finishVisuals()).catch(() => void finishVisuals());
    } else {
      void Promise.resolve().then(() => finishVisuals());
    }
    return;
  }
  await finishVisuals();
}

/**
 * Turn a catalog status on or off for this actor.
 * `value` sets the rank when the status is new or when a number is passed.
 */
export async function setActorCatalogStatus(
  actor: any,
  statusId: string,
  active: boolean,
  value?: number | null,
  options?: { notify?: boolean },
): Promise<void> {
  if (!actor) return;
  const id = String(statusId || '').trim().toLowerCase();
  if (!isAssignableStatusId(id)) return;
  const choice = choiceForStatus(id);
  const before = readActorStatusEffects(actor);
  const had = before.some((e) => entryMatches(e, id));
  const next = active ? upsertStatusEntry(before, id, value) : removeStatusById(before, id);
  const changed = listChanged(before, next);
  if (changed) await writeActorStatusList(actor, next);
  else await syncTokenStatusIcons(actor);

  if (!options?.notify) return;
  const g = globalThis as any;
  const label = choice?.name || id;
  const who = String(actor.name || 'dem Ziel');
  if (!active) return;
  if (!had) {
    g.ui?.notifications?.info?.(`${label} liegt jetzt auf ${who}.`);
    return;
  }
  if (changed && choice?.hasValue) {
    const row = next.find((e) => entryMatches(e, id));
    g.ui?.notifications?.info?.(`${label} auf ${who} ist jetzt ${row?.value}.`);
    return;
  }
  g.ui?.notifications?.info?.(`${label} liegt schon auf ${who}.`);
}

/** HUD toggle created or deleted an ActiveEffect — copy that into the sheet list. */
export async function adoptEffectStatus(actor: any, effect: any, active: boolean): Promise<void> {
  if (!actor || isMirroringStatusIcons(actor)) return;
  const id = statusIdFromEffect(effect);
  if (!id) return;
  if (active) {
    if (hasActiveSpecial(actor, id)) return;
    await setActorCatalogStatus(actor, id, true);
    return;
  }
  if (!hasActiveSpecial(actor, id)) return;
  const effectId = String(effect?.id ?? effect?._id ?? '');
  const stillThere = actorEffects(actor).some((other) => {
    const otherId = String(other?.id ?? other?._id ?? '');
    return otherId !== effectId && statusIdFromEffect(other) === id;
  });
  if (stillThere) return;
  await setActorCatalogStatus(actor, id, false);
}

function selectedHasValue(select: { selectedOptions?: ArrayLike<{ dataset?: { hasValue?: string } }> } | null): boolean {
  const opt = select?.selectedOptions?.[0];
  return String(opt?.dataset?.hasValue || '').includes('1');
}

function escHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function asJquery(root: any): any {
  if (root?.find) return root;
  const jq = (globalThis as any).$;
  return typeof jq === 'function' ? jq(root) : null;
}

function readPickedStatus(root: any): { id: string; value: number | null } {
  const $root = asJquery(root);
  const select = $root?.find?.('select.js-status-add-pick')?.[0] as HTMLSelectElement | null;
  const input = $root?.find?.('input.js-status-add-value')?.[0] as HTMLInputElement | null;
  const id = String(select?.value || '').trim();
  const hasValue = selectedHasValue(select);
  const value = hasValue ? Math.max(1, Math.floor(Number(input?.value) || 1)) : null;
  return { id, value };
}

/** Dialog: pick a catalog status and optional rank, then write it. */
export async function openStatusAddDialog(actor: any): Promise<void> {
  if (!actor) return;
  const choices = listAssignableStatuses();
  if (!choices.length) return;
  const DialogCtor = (globalThis as any).Dialog;
  if (typeof DialogCtor !== 'function') return;
  const options = choices
    .map(
      (choice) =>
        `<option value="${escHtml(choice.id)}" data-has-value="${choice.hasValue ? '1' : '0'}">${escHtml(choice.name)}</option>`,
    )
    .join('');
  const who = escHtml(String(actor.name || 'Ziel'));
  await new Promise<void>((resolve) => {
    const dialog = new DialogCtor(
      {
      title: `Status — ${who}`,
      content: `<form class="ms-status-add-dialog" style="min-width:32rem;min-height:16rem">
        <p class="ms-status-add-dialog__hint">Status auf ${who} setzen.</p>
        <label class="ms-status-add-dialog__field">
          <span>Status</span>
          <select class="js-status-add-pick" aria-label="Status" name="ms-js-status-add-pick" form="ms-ui-only">${options}</select>
        </label>
        <label class="ms-status-add-dialog__field js-status-add-value-wrap">
          <span>Stufe</span>
          <input type="number" class="js-status-add-value" min="1" max="200" step="1" value="1" title="Stufe" name="ms-js-status-add-value" form="ms-ui-only"/>
        </label>
      </form>`,
      buttons: {
        add: {
          label: 'Setzen',
          callback: async (html: any) => {
            const { id, value } = readPickedStatus(html);
            if (!id) return;
            await setActorCatalogStatus(actor, id, true, value, { notify: true });
          },
        },
        cancel: { label: 'Abbrechen' },
      },
      default: 'add',
      close: () => resolve(),
      render: (html: any) => {
        const $html = asJquery(html);
        $html?.closest?.('.window-app.dialog')?.addClass?.('mastery-system ms-status-add-app');
        const sync = () => {
          const wrap = $html?.find?.('.js-status-add-value-wrap');
          const select = $html?.find?.('select.js-status-add-pick')?.[0];
          if (wrap?.length) wrap.toggle(selectedHasValue(select));
        };
        $html?.find?.('select.js-status-add-pick')?.on?.('change', sync);
        sync();
        try {
          dialog.setPosition?.({ width: 560, height: 'auto' });
        } catch {
          /* position is best-effort */
        }
      },
    },
    {
      width: 560,
      height: 'auto',
      classes: ['mastery-system', 'ms-status-add-app'],
    },
    );
    dialog.render(true);
  });
}

/** Sheet control: plus next to the Status heading opens the add dialog. */
export function bindStatusAddControls(html: { find: (sel: string) => any }, actor: any): void {
  const openers = html.find('.js-status-add-open');
  if (openers?.length) {
    openers.on('click', async (ev: any) => {
      ev.preventDefault?.();
      ev.stopPropagation?.();
      ev.stopImmediatePropagation?.();
      await openStatusAddDialog(actor);
    });
  }

  const rows = html.find('.status-add-row');
  if (!rows?.length) return;

  const syncValueFields = () => {
    rows.each?.((_i: number, el: HTMLElement) => {
      const select = el.querySelector('select.js-status-add-pick') as HTMLSelectElement | null;
      const input = el.querySelector('input.js-status-add-value') as HTMLInputElement | null;
      if (!input) return;
      input.hidden = !selectedHasValue(select);
    });
  };
  rows.find('select.js-status-add-pick').on('change', (ev: any) => {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    syncValueFields();
  });
  syncValueFields();

  rows.find('.js-status-add').on('click', async (ev: any) => {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    ev.stopImmediatePropagation?.();
    const row = ev.currentTarget?.closest?.('.status-add-row') as HTMLElement | null;
    const select = row?.querySelector('select.js-status-add-pick') as HTMLSelectElement | null;
    const input = row?.querySelector('input.js-status-add-value') as HTMLInputElement | null;
    const id = String(select?.value || '').trim();
    if (!id) return;
    const value = selectedHasValue(select)
      ? Math.max(1, Math.floor(Number(input?.value) || 1))
      : null;
    await setActorCatalogStatus(actor, id, true, value, { notify: true });
  });
}
