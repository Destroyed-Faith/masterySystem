/**
 * Mounts and Vehicles (Homebrewery): combat Speed for vehicles is a fraction
 * of the puller's Speed, rounded up to whole meters.
 */
export declare const MOUNT_PROFILES: {
    readonly ridingHorse: {
        readonly name: "Riding Horse";
        readonly speedM: 16;
    };
    readonly warhorse: {
        readonly name: "Warhorse";
        readonly speedM: 14;
    };
    readonly packHorse: {
        readonly name: "Pack Horse / Mule";
        readonly speedM: 12;
    };
    readonly draftHorse: {
        readonly name: "Draft Horse";
        readonly speedM: 12;
    };
};
/** Default walking Speed for a person pulling a handcart (Homebrewery example). */
export declare const DEFAULT_PERSON_WALK_SPEED_M = 8;
/**
 * Vehicle combat Speed from the puller's Speed and draft count.
 * One draft → ¼ Speed; two or more → ½ Speed. Always round up.
 */
export declare function vehicleCombatSpeedM(pullerSpeedM: number, draftCount: number): number;
//# sourceMappingURL=mounts-vehicles.d.ts.map