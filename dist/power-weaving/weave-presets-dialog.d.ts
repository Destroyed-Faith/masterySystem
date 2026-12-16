/**
 * Create / edit a named Power Weaving preset.
 */
type DialogOpts = {
    actor: any;
    presetId?: string;
    name?: string;
    powerItemIds?: string[];
};
export declare function showWeavePresetDialog(opts: DialogOpts): Promise<boolean>;
export {};
//# sourceMappingURL=weave-presets-dialog.d.ts.map