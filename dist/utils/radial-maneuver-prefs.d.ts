/**
 * Actor preferences for which standard combat maneuvers appear in the token radial menu.
 */
/** Maneuver IDs the radial menu can show (subset of COMBAT_MANEUVERS). */
export declare const RADIAL_STANDARD_MANEUVER_IDS: readonly string[];
/**
 * Maneuver IDs hidden by default; only appear when the player opts in
 * (Standard-Manöver checkbox unchecked = show).
 */
export declare const OPT_IN_RADIAL_MANEUVER_IDS: readonly string[];
/** Shared id for Universal Standard Attack (radial + combat carousel). */
export declare const STANDARD_ATTACK_MANEUVER_ID = "standard-attack";
export declare function isStandardRadialManeuverId(id: string): boolean;
export declare function isOptInRadialManeuverId(id: string): boolean;
export declare function isManeuverHiddenFromActorRadial(actor: any, maneuverId: string): boolean;
export type RadialManeuverPrefsRow = {
    id: string;
    name: string;
    group: string;
    /** Checkbox "ausblenden" = hidden from radial */
    hideFromRadial: boolean;
    /** When true, per-row checkboxes are disabled (master hides all). */
    masterHideAll: boolean;
};
/**
 * Data for the character sheet collapsible panel (checkbox = hide from radial).
 */
export declare function buildRadialManeuverPrefsContext(system: any): {
    hideAllStandard: boolean;
    rows: RadialManeuverPrefsRow[];
    rowsByGroup: {
        group: string;
        rows: RadialManeuverPrefsRow[];
    }[];
};
/** True when Universal Standard Attack is opted in for radial and carousel. */
export declare function isStandardAttackPreferred(actor: any): boolean;
//# sourceMappingURL=radial-maneuver-prefs.d.ts.map