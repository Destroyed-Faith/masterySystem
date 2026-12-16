/**
 * Resolve a Support-only Power Weaving preset: no Attack/Casting Roll.
 * Applies each woven Heal / Cleanse part to the same willing ally targets.
 */
import type { RadialCombatOption } from '../radial-menu/types.js';
export declare function resolveWeaveSupportOnTokens(args: {
    casterToken: any;
    option: RadialCombatOption;
    targetTokens: any[];
    spentAction?: boolean;
}): Promise<{
    ok: boolean;
    reason?: string;
}>;
//# sourceMappingURL=weave-support-resolve.d.ts.map