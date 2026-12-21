import { describe, expect, it } from 'vitest';
import {
  buildRadialManeuverPrefsContext,
  isManeuverHiddenFromActorRadial,
  STANDARD_ATTACK_MANEUVER_ID,
} from '../src/utils/radial-maneuver-prefs';

/**
 * The sheet writes explicit booleans (`hideIds.move: false`) instead of `-=move`
 * deletions. A deletion only drops the document's own value; an explicit `false`
 * must always show the maneuver again.
 */
describe('radial maneuver prefs — explicit false re-shows', () => {
  it('hideIds false shows Move, Dash and Quick Load again', () => {
    const actor = {
      system: { radialManeuverPrefs: { hideAllStandard: false, hideIds: { move: false, dash: false, 'quick-load': false, flee: true } } },
    };
    expect(isManeuverHiddenFromActorRadial(actor, 'move')).toBe(false);
    expect(isManeuverHiddenFromActorRadial(actor, 'dash')).toBe(false);
    expect(isManeuverHiddenFromActorRadial(actor, 'quick-load')).toBe(false);
    expect(isManeuverHiddenFromActorRadial(actor, 'flee')).toBe(true);
    const ctx = buildRadialManeuverPrefsContext(actor.system);
    const row = (id: string) => ctx.rows.find((r: any) => r.id === id);
    expect(row('move')?.hideFromRadial).toBe(false);
    expect(row('flee')?.hideFromRadial).toBe(true);
  });

  it('showIds false keeps the opt-in Standard Attack hidden', () => {
    const actor = { system: { radialManeuverPrefs: { showIds: { [STANDARD_ATTACK_MANEUVER_ID]: false } } } };
    expect(isManeuverHiddenFromActorRadial(actor, STANDARD_ATTACK_MANEUVER_ID)).toBe(true);
  });

  it('hide all standard still wins over per-row false', () => {
    const actor = { system: { radialManeuverPrefs: { hideAllStandard: true, hideIds: { move: false } } } };
    expect(isManeuverHiddenFromActorRadial(actor, 'move')).toBe(true);
  });
});
