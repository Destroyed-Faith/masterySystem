import { describe, expect, it } from 'vitest';
import {
  isManeuverHiddenFromActorRadial,
  isOptInRadialManeuverId,
  isStandardAttackPreferred,
  STANDARD_ATTACK_MANEUVER_ID,
} from '../src/utils/radial-maneuver-prefs';

describe('Standard Attack opt-in (radial + carousel)', () => {
  it('is an opt-in maneuver hidden by default', () => {
    expect(isOptInRadialManeuverId(STANDARD_ATTACK_MANEUVER_ID)).toBe(true);
    expect(isManeuverHiddenFromActorRadial({ system: {} }, STANDARD_ATTACK_MANEUVER_ID)).toBe(true);
    expect(isStandardAttackPreferred({ system: {} })).toBe(false);
  });

  it('appears when the player opts in via showIds', () => {
    const actor = {
      system: { radialManeuverPrefs: { showIds: { [STANDARD_ATTACK_MANEUVER_ID]: true } } },
    };
    expect(isManeuverHiddenFromActorRadial(actor, STANDARD_ATTACK_MANEUVER_ID)).toBe(false);
    expect(isStandardAttackPreferred(actor)).toBe(true);
  });
});
