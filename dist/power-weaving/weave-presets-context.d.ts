/**
 * Character sheet panel context for weave presets.
 */
export type WeavePresetRow = {
    id: string;
    name: string;
    powerNames: string;
    powerItemIds: string[];
    partCount: number;
    valid: boolean;
    reason: string;
};
export type WeavePresetsPanelContext = {
    enabled: boolean;
    /** Structural max for saved presets (Tier 4). */
    maxParts: number;
    /** Live combat allowance when Power Weaving is paid. */
    activeMaxParts: number;
    activeTierLabel: string;
    rows: WeavePresetRow[];
    eligibleActives: Array<{
        id: string;
        name: string;
        summary: string;
    }>;
};
export declare function buildWeavePresetsPanel(actor: any): WeavePresetsPanelContext;
//# sourceMappingURL=weave-presets-context.d.ts.map