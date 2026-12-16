/**
 * Create / edit a named Power Weaving preset.
 */
import { STANDARD_ATTACK_PART_ID, validateWeavePartIds } from './weave-eligibility.js';
import { upsertWeavePreset } from './weave-preset-storage.js';
import { buildWeavePresetsPanel } from './weave-presets-context.js';
export async function showWeavePresetDialog(opts) {
    const actor = opts.actor;
    if (!actor)
        return false;
    const panel = buildWeavePresetsPanel(actor);
    const maxParts = 4;
    const existingIds = new Set(opts.powerItemIds || []);
    const checkboxes = panel.eligibleActives
        .map((a) => {
        const checked = existingIds.has(a.id) ? ' checked' : '';
        const isStd = a.id === STANDARD_ATTACK_PART_ID;
        return `<label class="weave-preset-pick" style="display:block;margin:0.25em 0;">
        <input type="checkbox" name="powerId" value="${escapeAttr(a.id)}"${checked}/>
        <strong>${escapeHtml(a.name)}</strong>${isStd ? ' <em>(Damage)</em>' : ''}
        <span class="hint" style="opacity:0.75;"> — ${escapeHtml(a.summary)}</span>
      </label>`;
    })
        .join('');
    if (!panel.eligibleActives.length) {
        globalThis.ui?.notifications?.warn?.('No eligible parts to weave.');
        return false;
    }
    const content = `
    <form class="mastery-weave-preset-form">
      <p class="notes">Same Delivery, Range, Area and targets. Include Actives and/or <strong>Standard Attack</strong> (counts as the Damage part). Save up to ${maxParts} parts. Pay <strong>Power Weaving</strong> in Preparation (Premium 2 / 6 / 12 / 20) and choose a Tier option (attacks × Powers). Split Attack and Autofire cannot be woven. Each effect only once.</p>
      <div class="form-group">
        <label>Name</label>
        <input type="text" name="name" value="${escapeAttr(opts.name || '')}" placeholder="e.g. Soulfire" required/>
      </div>
      <div class="form-group">
        <label>Parts</label>
        <div class="weave-preset-picks" style="max-height:280px;overflow:auto;border:1px solid #444;padding:0.5em;">
          ${checkboxes}
        </div>
      </div>
      <p class="weave-preset-status notes" data-status></p>
    </form>
  `;
    const DialogClass = globalThis.Dialog;
    if (!DialogClass)
        return false;
    return await new Promise((resolve) => {
        let resolved = false;
        const finish = (ok) => {
            if (resolved)
                return;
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
                    callback: async (html) => {
                        const root = html?.[0] ?? html;
                        const form = root?.querySelector?.('form') ?? root;
                        const name = String(form?.querySelector?.('input[name="name"]')?.value || '').trim();
                        const boxes = Array.from(form?.querySelectorAll?.('input[name="powerId"]:checked') ?? []);
                        const powerItemIds = boxes.map((b) => b.value).filter(Boolean);
                        if (!name) {
                            globalThis.ui?.notifications?.warn?.('Name the weave preset.');
                            finish(false);
                            return;
                        }
                        const validation = validateWeavePartIds(actor, powerItemIds, maxParts);
                        if (!validation.ok) {
                            globalThis.ui?.notifications?.warn?.(validation.reason);
                            finish(false);
                            return;
                        }
                        await upsertWeavePreset(actor, {
                            id: opts.presetId,
                            name,
                            powerItemIds,
                        });
                        globalThis.ui?.notifications?.info?.(`Saved weave “${name}” (${powerItemIds.length} parts).`);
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
            render: (html) => {
                const root = html?.[0] ?? html;
                const status = root?.querySelector?.('[data-status]');
                const update = () => {
                    const boxes = Array.from(root?.querySelectorAll?.('input[name="powerId"]:checked') ?? []);
                    const ids = boxes.map((b) => b.value);
                    const validation = validateWeavePartIds(actor, ids, maxParts);
                    if (status) {
                        status.textContent = validation.ok
                            ? `Ready · ${ids.length} parts (needs Power Weaving Tier ≥ ${ids.length <= 2 ? 1 : ids.length === 3 ? 2 : 3})`
                            : validation.reason;
                        status.style.color = validation.ok ? '' : '#c44';
                    }
                };
                root?.querySelectorAll?.('input[name="powerId"]')?.forEach?.((el) => {
                    el.addEventListener('change', update);
                });
                update();
            },
        });
        dlg.render(true);
    });
}
function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function escapeAttr(s) {
    return escapeHtml(s).replace(/'/g, '&#39;');
}
//# sourceMappingURL=weave-presets-dialog.js.map