/**
 * Create / edit a named Power Weaving preset.
 */

import {
  maxWeavePartsForMasteryRank,
  validateWeavePowerItems,
  weaveStoneCostForPartCount,
} from './weave-eligibility.js';
import { upsertWeavePreset } from './weave-preset-storage.js';
import { buildWeavePresetsPanel } from './weave-presets-context.js';

type DialogOpts = {
  actor: any;
  presetId?: string;
  name?: string;
  powerItemIds?: string[];
};

export async function showWeavePresetDialog(opts: DialogOpts): Promise<boolean> {
  const actor = opts.actor;
  if (!actor) return false;

  const panel = buildWeavePresetsPanel(actor);
  const mr = Math.max(
    0,
    Math.floor(Number(actor?.system?.mastery?.rank ?? 0) || 0),
  );
  const maxParts = maxWeavePartsForMasteryRank(mr);
  if (maxParts < 2) {
    (globalThis as any).ui?.notifications?.warn?.(
      'Power Weaving requires Mastery Rank 2 or higher.',
    );
    return false;
  }

  const existingIds = new Set(opts.powerItemIds || []);
  const checkboxes = panel.eligibleActives
    .map((a) => {
      const checked = existingIds.has(a.id) ? ' checked' : '';
      return `<label class="weave-preset-pick" style="display:block;margin:0.25em 0;">
        <input type="checkbox" name="powerId" value="${a.id}"${checked}/>
        <strong>${escapeHtml(a.name)}</strong>
        <span class="hint" style="opacity:0.75;"> — ${escapeHtml(a.summary)}</span>
      </label>`;
    })
    .join('');

  if (!panel.eligibleActives.length) {
    (globalThis as any).ui?.notifications?.warn?.('No eligible Actives to weave.');
    return false;
  }

  const content = `
    <form class="mastery-weave-preset-form">
      <p class="notes">Same Delivery, Range and Area. Max ${maxParts} Powers at MR ${mr}. Cost: 2 Stones per Power beyond the first. Each effect only once.</p>
      <div class="form-group">
        <label>Name</label>
        <input type="text" name="name" value="${escapeAttr(opts.name || '')}" placeholder="e.g. Soulfire" required/>
      </div>
      <div class="form-group">
        <label>Actives</label>
        <div class="weave-preset-picks" style="max-height:280px;overflow:auto;border:1px solid #444;padding:0.5em;">
          ${checkboxes}
        </div>
      </div>
      <p class="weave-preset-status notes" data-status></p>
    </form>
  `;

  const DialogClass = (globalThis as any).Dialog;
  if (!DialogClass) return false;

  return await new Promise<boolean>((resolve) => {
    let resolved = false;
    const finish = (ok: boolean) => {
      if (resolved) return;
      resolved = true;
      resolve(ok);
    };

    const dlg = new DialogClass({
      title: opts.presetId ? 'Edit Weave Preset' : 'New Weave Preset',
      content,
      buttons: {
        save: {
          icon: '<i class="fas fa-check"></i>',
          label: 'Save',
          callback: async (html: any) => {
            const root = html?.[0] ?? html;
            const form = root?.querySelector?.('form') ?? root;
            const name = String(form?.querySelector?.('input[name="name"]')?.value || '').trim();
            const boxes = Array.from(
              form?.querySelectorAll?.('input[name="powerId"]:checked') ?? [],
            ) as HTMLInputElement[];
            const powerItemIds = boxes.map((b) => b.value).filter(Boolean);
            if (!name) {
              (globalThis as any).ui?.notifications?.warn?.('Name the weave preset.');
              finish(false);
              return;
            }
            const items = powerItemIds
              .map((id) => actor.items?.get?.(id) ?? Array.from(actor.items || []).find((i: any) => i.id === id))
              .filter(Boolean);
            const validation = validateWeavePowerItems(items, mr);
            if (!validation.ok) {
              (globalThis as any).ui?.notifications?.warn?.(validation.reason);
              finish(false);
              return;
            }
            await upsertWeavePreset(actor, {
              id: opts.presetId,
              name,
              powerItemIds,
            });
            (globalThis as any).ui?.notifications?.info?.(
              `Saved weave “${name}” (${validation.stoneCost} Stones).`,
            );
            finish(true);
          },
        },
        cancel: {
          icon: '<i class="fas fa-times"></i>',
          label: 'Cancel',
          callback: () => finish(false),
        },
      },
      default: 'save',
      close: () => finish(false),
      render: (html: any) => {
        const root = html?.[0] ?? html;
        const status = root?.querySelector?.('[data-status]') as HTMLElement | null;
        const update = () => {
          const boxes = Array.from(
            root?.querySelectorAll?.('input[name="powerId"]:checked') ?? [],
          ) as HTMLInputElement[];
          const ids = boxes.map((b) => b.value);
          const items = ids
            .map((id) => actor.items?.get?.(id) ?? Array.from(actor.items || []).find((i: any) => i.id === id))
            .filter(Boolean);
          const validation = validateWeavePowerItems(items, mr);
          const cost = validation.ok
            ? validation.stoneCost
            : weaveStoneCostForPartCount(ids.length);
          if (status) {
            status.textContent = validation.ok
              ? `Ready · ${ids.length} Powers · ${cost} Stones`
              : validation.reason;
            status.style.color = validation.ok ? '' : '#c44';
          }
        };
        root?.querySelectorAll?.('input[name="powerId"]')?.forEach?.((el: HTMLElement) => {
          el.addEventListener('change', update);
        });
        update();
      },
    });
    dlg.render(true);
  });
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/'/g, '&#39;');
}
