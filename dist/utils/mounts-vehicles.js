/**
 * Mounts and Vehicles (Homebrewery): combat Speed for vehicles is a fraction
 * of the puller's Speed, rounded up to whole meters.
 */
export const MOUNT_PROFILES = {
    ridingHorse: { name: 'Riding Horse', speedM: 16 },
    warhorse: { name: 'Warhorse', speedM: 14 },
    packHorse: { name: 'Pack Horse / Mule', speedM: 12 },
    draftHorse: { name: 'Draft Horse', speedM: 12 },
};
/** Default walking Speed for a person pulling a handcart (Homebrewery example). */
export const DEFAULT_PERSON_WALK_SPEED_M = 8;
/**
 * Vehicle combat Speed from the puller's Speed and draft count.
 * One draft → ¼ Speed; two or more → ½ Speed. Always round up.
 */
export function vehicleCombatSpeedM(pullerSpeedM, draftCount) {
    const speed = Math.max(0, Number(pullerSpeedM) || 0);
    const drafts = Math.max(0, Math.floor(Number(draftCount) || 0));
    if (speed <= 0 || drafts <= 0)
        return 0;
    const divisor = drafts >= 2 ? 2 : 4;
    return Math.ceil(speed / divisor);
}
//# sourceMappingURL=mounts-vehicles.js.map