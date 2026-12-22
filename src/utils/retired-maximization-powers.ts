/**
 * Rule change 2026-12-21: Passive: Maximization and Active Buff: Maximization
 * are removed. Maximization comes only from the Vitality Stone Ability, which is
 * now a Premium Stone Ability (2 / 6 / 12 / 20 Stones), once per combat.
 *
 * Owned items of the removed templates are NOT deleted or changed. They grant
 * nothing, an old Buff cannot be activated, and the GM gets one whispered list
 * so the Powers can be removed from the sheet (sheet deletion refunds the XP).
 */

const SETTING_NAMESPACE = 'mastery-system';
const SETTING_KEY = 'retiredMaximizationNoticeShown';

export const RETIRED_MAXIMIZATION_TEMPLATE_IDS: ReadonlySet<string> = new Set([
  'passive-maximization',
  'ab-maximization',
]);

export const RETIRED_MAXIMIZATION_MESSAGE =
  'Maximization is no longer a Passive or Active Buff. Use the Vitality Stone Ability Maximization (Premium, once per combat).';

/** True for an owned power item of a removed Maximization template. */
export function isRetiredMaximizationPower(item: any): boolean {
  if (!item || item.type !== 'power') return false;
  const tid = String(item.system?.templateId ?? '').trim().toLowerCase();
  return RETIRED_MAXIMIZATION_TEMPLATE_IDS.has(tid);
}

function itemsOf(actor: any): any[] {
  const items = actor?.items;
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (typeof items.values === 'function') return Array.from(items.values());
  return [];
}

export interface RetiredMaximizationEntry {
  actorName: string;
  itemName: string;
  templateId: string;
}

/** Pure: owned items of the removed templates across the given actors. */
export function listRetiredMaximizationPowers(actors: readonly any[]): RetiredMaximizationEntry[] {
  const out: RetiredMaximizationEntry[] = [];
  for (const actor of actors || []) {
    for (const item of itemsOf(actor)) {
      if (!isRetiredMaximizationPower(item)) continue;
      out.push({
        actorName: String(actor?.name ?? '?'),
        itemName: String(item?.name ?? '?'),
        templateId: String(item.system?.templateId ?? ''),
      });
    }
  }
  return out;
}

function esc(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Pure: GM whisper body for the list. */
export function retiredMaximizationNoticeHtml(entries: readonly RetiredMaximizationEntry[]): string {
  const rows = entries
    .map((e) => `<li><strong>${esc(e.actorName)}</strong>: ${esc(e.itemName)}</li>`)
    .join('');
  return (
    `<div class="mastery-system"><h3>Maximization: removed Powers</h3>` +
    `<p>Passive: Maximization and Active Buff: Maximization no longer exist. ` +
    `Maximization is now only the Vitality Stone Ability (Premium: 2 / 6 / 12 / 20 Stones, once per combat).</p>` +
    `<p>These Powers still sit on characters and do nothing. Delete them on the sheet to refund the XP:</p>` +
    `<ul>${rows}</ul></div>`
  );
}

export function registerRetiredMaximizationNoticeSetting(): void {
  try {
    (game as any).settings.register(SETTING_NAMESPACE, SETTING_KEY, {
      name: 'Retired Maximization notice shown',
      hint: 'Internal flag: true after the GM was told which characters still own removed Maximization Powers.',
      scope: 'world',
      config: false,
      type: Boolean,
      default: false,
    });
  } catch (err) {
    console.warn('Mastery System | retired Maximization: settings.register failed', err);
  }
}

/** Player-facing warning: pick a replacement for removed Maximization Powers. */
export async function warnOwnersOfRetiredMaximization(actors: readonly any[]): Promise<void> {
  const g = (globalThis as any).game;
  if (!g?.user) return;
  for (const actor of actors || []) {
    const owned = listRetiredMaximizationPowers([actor]);
    if (!owned.length) continue;
    const isOwner = actor?.isOwner === true || g.user.isGM;
    if (!isOwner) continue;
    const names = owned.map((row) => row.itemName).join(', ');
    try {
      const DialogV2 = g.foundry?.applications?.api?.DialogV2 ?? (globalThis as any).foundry?.applications?.api?.DialogV2;
      if (typeof DialogV2?.prompt === 'function') {
        await DialogV2.prompt({
          window: { title: `${actor.name}: replace Maximization` },
          content:
            `<p>Passive: Maximization and Active Buff: Maximization no longer exist.</p>` +
            `<p><strong>${names}</strong> grant nothing. Delete them on the sheet (XP is refunded) and pick a replacement Power. Maximization is now only the Vitality Stone Ability.</p>`,
          ok: { label: 'Understood' },
        });
      } else {
        (globalThis as any).ui?.notifications?.warn?.(
          `${actor.name}: ${names} no longer work. Delete them and pick a replacement.`,
        );
      }
    } catch {
      /* dialog optional */
    }
  }
}

/** GM world load: whisper the list once. Changes no actor or item. */
export async function reportRetiredMaximizationPowers(actors: readonly any[]): Promise<void> {
  const g = (globalThis as any).game;
  await warnOwnersOfRetiredMaximization(actors);
  if (!g?.user?.isGM) return;
  let shown = false;
  try {
    shown = g.settings.get(SETTING_NAMESPACE, SETTING_KEY) === true;
  } catch {
    shown = false;
  }
  if (shown) return;
  const entries = listRetiredMaximizationPowers(actors);
  if (!entries.length) return;
  console.info('Mastery System | Removed Maximization Powers still owned:', entries);
  try {
    const CM = (globalThis as any).ChatMessage;
    const whisper = CM?.getWhisperRecipients?.('GM')?.map((u: any) => u.id) ?? [g.user.id];
    await CM?.create?.({ content: retiredMaximizationNoticeHtml(entries), whisper });
    await g.settings.set(SETTING_NAMESPACE, SETTING_KEY, true);
  } catch (err) {
    console.warn('Mastery System | retired Maximization notice failed', err);
  }
}
