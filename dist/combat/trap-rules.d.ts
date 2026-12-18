/**
 * Trap Delivery rules (Core: Delivery → Traps). Pure helpers, no Foundry access.
 *
 *  - Throw: Attack Action, empty hex up to MR m away.
 *  - At most MR of one owner's Traps lie at once; never two Traps on one hex.
 *  - Any creature entering the hex (own or forced movement) triggers it:
 *    automatic hit, no Raises, values stored at the throw; then it is gone.
 *  - Several Traps along one path trigger in path order.
 *  - Visible to everyone in combat; Traps laid before combat are hidden until
 *    found (Detection Check). All Traps disappear at the end of combat.
 */
import type { PowerSnapshot } from './raise-resolution.js';
export declare const TRAP_FLAG = "traps";
export interface TrapRecord {
    id: string;
    sceneId: string;
    /** Grid offset key `i,j` of the trapped hex. */
    key: string;
    /** Hex center (scene pixels). */
    x: number;
    y: number;
    powerItemId: string;
    powerName: string;
    templateId: string;
    powerLevel: number;
    /** AoE radius in meters (= grid steps); null for a single-target Trap. */
    aoeRadiusM: number | null;
    /** Printed Power payload when thrown. */
    snapshot: PowerSnapshot | null;
    damage: string;
    specials: string[];
    /** Weapon / Artifact carried into the Trap when thrown. */
    weaponItemId: string | null;
    weaponName: string;
    hidden: boolean;
    combatId: string | null;
    placedAt: number;
}
/** Validate one stored record (drops malformed entries). */
export declare function normalizeTrapRecord(raw: any): TrapRecord | null;
export declare function readTrapRecords(flagValue: unknown): TrapRecord[];
/** Owner's Trap cap: Mastery Rank (at least 1). */
export declare function trapLimit(masteryRank: number): number;
/** True when placing one more Trap requires removing one of the owner's. */
export declare function mustRemoveTrapBeforePlacing(ownTraps: readonly TrapRecord[], masteryRank: number): boolean;
/** Hex keys that already hold a Trap on this scene. */
export declare function trappedKeys(traps: readonly {
    sceneId: string;
    key: string;
}[], sceneId: string): Set<string>;
/** Empty hex for a throw: no creature and no Trap. */
export declare function isTrapHexFree(key: string, occupiedKeys: ReadonlySet<string>, trapKeys: ReadonlySet<string>): boolean;
/** Hidden Traps are seen only by the GM and the Trap's owner. */
export declare function trapVisibleTo(trap: Pick<TrapRecord, 'hidden'>, viewer: {
    isGM: boolean;
    isOwner: boolean;
}): boolean;
/** Laid outside of a running combat = battlefield preparation = hidden. */
export declare function trapStartsHidden(inRunningCombat: boolean): boolean;
/**
 * Ordered hex keys a mover passes through, origin hex excluded.
 * `points` are centers (origin, waypoints…, destination); `toKey` maps a point
 * to its grid key; `step` is the sampling distance in pixels.
 */
export declare function pathHexKeys(points: readonly {
    x: number;
    y: number;
}[], toKey: (p: {
    x: number;
    y: number;
}) => string | null, step: number): string[];
/** Traps hit by a path, in path order (each Trap once). */
export declare function trapsAlongPath<T extends {
    key: string;
    id: string;
}>(pathKeys: readonly string[], traps: readonly T[]): T[];
/** Traps removed when a combat on `sceneId` ends (all of that scene). */
export declare function trapsSurvivingCombatEnd(traps: readonly TrapRecord[], sceneId: string): TrapRecord[];
//# sourceMappingURL=trap-rules.d.ts.map