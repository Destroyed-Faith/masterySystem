/**
 * Preparation UI: after choosing a Power Weaving Tier, pick one option
 * (attacks × powers) via a segment switcher dialog.
 */
import { powerWeavingOptionsForTier, resolvePowerWeavingOption, } from './weave-round-state.js';
/**
 * Prompt for a Tier option when more than one exists. Tier 1 returns immediately.
 * Returns null if the user cancels.
 */
export async function promptPowerWeavingOption(tier, preferred) {
    const opts = powerWeavingOptionsForTier(tier);
    if (!opts.length)
        return null;
    if (opts.length === 1)
        return opts[0];
    if (preferred) {
        const hit = resolvePowerWeavingOption(tier, preferred);
        // Only auto-accept preferred when it matches a real option the caller chose.
        if (hit &&
            preferred.attacks != null &&
            preferred.powers != null &&
            hit.attacks === Math.floor(Number(preferred.attacks)) &&
            hit.powers === Math.floor(Number(preferred.powers))) {
            return hit;
        }
    }
    const DialogV2 = globalThis.foundry?.applications?.api?.DialogV2;
    const buttons = opts.map((o) => ({
        action: `${o.attacks}x${o.powers}`,
        label: o.label,
    }));
    const content = `
    <p><strong>Power Weaving</strong> — Tier ${Math.floor(Number(tier) || 0)}</p>
    <p class="notes">Choose how many attacks this Round may be woven, and with how many Powers each:</p>
    <p class="stone-weaving-option-segments" style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      ${opts.map((o) => `<span class="tag">${o.label}</span>`).join('')}
    </p>`;
    if (typeof DialogV2?.wait === 'function') {
        const action = await DialogV2.wait({
            window: { title: 'Power Weaving Option' },
            content,
            buttons,
            rejectClose: false,
        });
        if (!action)
            return null;
        const m = String(action).match(/^(\d+)x(\d+)$/);
        if (!m)
            return opts[0];
        return (resolvePowerWeavingOption(tier, {
            attacks: Number(m[1]),
            powers: Number(m[2]),
        }) ?? opts[0]);
    }
    // Headless / tests: first option.
    return opts[0];
}
//# sourceMappingURL=weave-option-prompt.js.map