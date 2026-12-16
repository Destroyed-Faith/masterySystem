/**
 * Preparation UI: after choosing a Power Weaving Tier, pick one option
 * (attacks × powers) via a segment switcher dialog.
 */
import { type PowerWeavingOption } from './weave-round-state.js';
/**
 * Prompt for a Tier option when more than one exists. Tier 1 returns immediately.
 * Returns null if the user cancels.
 */
export declare function promptPowerWeavingOption(tier: number, preferred?: Partial<PowerWeavingOption> | null): Promise<PowerWeavingOption | null>;
//# sourceMappingURL=weave-option-prompt.d.ts.map