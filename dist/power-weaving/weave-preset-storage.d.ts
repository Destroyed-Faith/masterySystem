/**
 * Persist weave presets on actor.system.weavePresets.
 */
import type { WeavePreset } from './weave-types.js';
export declare function normalizeWeavePreset(raw: unknown): WeavePreset | null;
export declare function readWeavePresets(actor: any): WeavePreset[];
export declare function writeWeavePresets(actor: any, presets: WeavePreset[]): Promise<void>;
export declare function upsertWeavePreset(actor: any, preset: {
    id?: string;
    name: string;
    powerItemIds: string[];
}): Promise<WeavePreset>;
export declare function deleteWeavePreset(actor: any, presetId: string): Promise<void>;
export declare function getWeavePreset(actor: any, presetId: string): WeavePreset | null;
//# sourceMappingURL=weave-preset-storage.d.ts.map