import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PERSON_WALK_SPEED_M,
  MOUNT_PROFILES,
  vehicleCombatSpeedM,
} from '../src/utils/mounts-vehicles.js';

describe('vehicle combat Speed (Homebrewery)', () => {
  it('uses ¼ with one draft and ½ with two+, always rounding up', () => {
    // Cart behind one Draft Horse (12 m) → 3 m
    expect(vehicleCombatSpeedM(MOUNT_PROFILES.draftHorse.speedM, 1)).toBe(3);
    // Wagon behind two Draft Horses → 6 m
    expect(vehicleCombatSpeedM(MOUNT_PROFILES.draftHorse.speedM, 2)).toBe(6);
    // Handcart pulled by one person (8 m) → 2 m
    expect(vehicleCombatSpeedM(DEFAULT_PERSON_WALK_SPEED_M, 1)).toBe(2);
    // Odd speeds still round up: 14 m / 4 → 4; 14 m / 2 → 7
    expect(vehicleCombatSpeedM(MOUNT_PROFILES.warhorse.speedM, 1)).toBe(4);
    expect(vehicleCombatSpeedM(MOUNT_PROFILES.warhorse.speedM, 2)).toBe(7);
  });

  it('returns 0 without a puller or Speed', () => {
    expect(vehicleCombatSpeedM(12, 0)).toBe(0);
    expect(vehicleCombatSpeedM(0, 1)).toBe(0);
  });
});
