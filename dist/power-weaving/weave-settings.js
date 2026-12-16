/**
 * Power Weaving is a core General Stone Ability (not an optional table rule).
 * Setting kept as a soft kill-switch for GMs who need to disable radial weaves.
 */
export const POWER_WEAVING_SETTING = 'powerWeavingEnabled';
export const POWER_WEAVING_SCOPE = 'mastery-system';
export function registerPowerWeavingSettings() {
    const g = globalThis;
    if (!g.game?.settings?.register)
        return;
    try {
        g.game.settings.register(POWER_WEAVING_SCOPE, POWER_WEAVING_SETTING, {
            name: 'Power Weaving (Stone Ability)',
            hint: 'Show weave presets in the radial when Power Weaving was paid in Preparation. Off disables radial weave options only; the Stone Ability itself remains in the Stones dialog.',
            scope: 'world',
            config: true,
            type: Boolean,
            default: true,
        });
    }
    catch (err) {
        console.warn('Mastery System | powerWeavingEnabled setting register failed', err);
    }
}
export function isPowerWeavingEnabled() {
    const g = globalThis;
    try {
        const v = g.game?.settings?.get?.(POWER_WEAVING_SCOPE, POWER_WEAVING_SETTING);
        if (v === undefined || v === null)
            return true;
        return !!v;
    }
    catch {
        return true;
    }
}
//# sourceMappingURL=weave-settings.js.map