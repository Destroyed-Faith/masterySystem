/**
 * World setting: optional Power Weaving table rule.
 */

export const POWER_WEAVING_SETTING = 'powerWeavingEnabled';
export const POWER_WEAVING_SCOPE = 'mastery-system';

export function registerPowerWeavingSettings(): void {
  const g = globalThis as any;
  if (!g.game?.settings?.register) return;
  try {
    g.game.settings.register(POWER_WEAVING_SCOPE, POWER_WEAVING_SETTING, {
      name: 'Power Weaving (Optional)',
      hint: 'Allow weaving several learned Actives into one Attack Action (presets on the Powers tab). Cost: 2 Stones per Power beyond the first. Specials apply before Damage.',
      scope: 'world',
      config: true,
      type: Boolean,
      default: true,
    });
  } catch (err) {
    console.warn('Mastery System | powerWeavingEnabled setting register failed', err);
  }
}

export function isPowerWeavingEnabled(): boolean {
  const g = globalThis as any;
  try {
    const v = g.game?.settings?.get?.(POWER_WEAVING_SCOPE, POWER_WEAVING_SETTING);
    if (v === undefined || v === null) return true;
    return !!v;
  } catch {
    return true;
  }
}
