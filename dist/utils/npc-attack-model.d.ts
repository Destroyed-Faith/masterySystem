/**
 * NPC attack helpers — d8 pool sizes, phase index, damage formula.
 */
import type { AttackValue, NpcAttackSpecialEntry } from '../types/actor.js';
/** Human-readable name for chat / attack card (catalog id or legacy key). */
export declare function displayNpcSpecialName(raw: string): string;
/**
 * Form expandObject often turns `specials.0.special` into a numeric-keyed
 * object instead of an array. Coerce both shapes (and legacy singles) to a
 * real array so sheet getData does not wipe the rows.
 */
export declare function coerceNpcAttackSpecials(raw: unknown): NpcAttackSpecialEntry[];
/**
 * Specials add/delete are button-driven. Keep list length from `existing` and
 * overlay submitted special / specialValue by index (same race pattern as
 * extra powers).
 */
export declare function mergeNpcAttackSpecials(existing: unknown, submitted: unknown): NpcAttackSpecialEntry[];
/** Foundry `actor.update` option: this write *is* the specials add/delete/select. */
export declare const NPC_ATTACK_SPECIALS_UPDATE = "msNpcAttackSpecials";
/** Merge specials onto one attack / reaction row for form submit. */
export declare function mergeNpcAttackRowSpecials<T extends Record<string, any>>(existingRow: T | null | undefined, submittedRow: T): T;
/** Effective attack row for display / damage (includes merged specials). */
export declare function normalizeNpcAttackRow(attack: AttackValue): AttackValue;
/**
 * Canonical Melee/Range + AoE resolution for NPC attack rows.
 * AoE is ON only when npcAoeRadiusM ≥ 2 (ignore leftover npcAoeShape).
 */
export type NpcAttackTargeting = {
    isRanged: boolean;
    reachM: number;
    rangedMinM: number;
    rangedMaxM: number;
    rangeM: number;
    hasAoe: boolean;
    aoeRad: number;
    aoeShape: 'none' | 'radius';
    burstMeleeAoE: boolean;
    rangedZone: boolean;
    tags: string[];
};
export declare function resolveNpcAttackTargeting(atk: AttackValue | null | undefined): NpcAttackTargeting;
/** Apply live sheet targeting onto a radial option (call at click time). */
export declare function applyNpcAttackTargetingToOption<T extends Record<string, any>>(option: T, atk: AttackValue | null | undefined): T;
/**
 * Normalize one attack row's targeting fields for persistence.
 * Radius &lt; 2 ⇒ no AoE (`npcAoeShape: 'none'`). Shape is always derived.
 */
export declare function sanitizeNpcAttackTargetingFields<T extends Record<string, any>>(row: T): T;
/**
 * Form submit must not change extra-power list length. Add/delete are
 * button-driven; a stale submitOnChange (old form without the new row, or
 * still containing a deleted row) would otherwise look like extras "collapsed".
 *
 * Length always comes from `existing` (including `[]`). Overlay submitted
 * fields onto those rows by index. Callers that *are* the add/delete write
 * should skip this merge (see `msNpcExtraPowers` update option).
 */
export declare function mergeNpcAttackValueLists(existing: unknown, submitted: unknown): any[];
/** Foundry `actor.update` option: this write *is* the extras add/delete. */
export declare const NPC_EXTRA_POWERS_UPDATE = "msNpcExtraPowers";
/** Foundry `actor.update` option: this write *is* the npcReactions add/delete. */
export declare const NPC_REACTIONS_UPDATE = "msNpcReactions";
/**
 * Keep extra-power rows when a form submit replaces `system.phases` /
 * `system.attackValues` without the latest button-driven rows.
 */
export declare function preserveNpcExtraPowersInSystemUpdate(currentSystem: any, updateSystem: any): void;
/**
 * Keep button-driven specials rows when a form submit expands `specials.0`
 * as an object or races an empty specials list.
 * Does not change attackValues / phases list length (extras add/delete own that).
 */
export declare function preserveNpcAttackSpecialsInSystemUpdate(currentSystem: any, updateSystem: any, opts?: {
    skipReactions?: boolean;
}): void;
/**
 * Sanitize all NPC attack targeting on a `system` blob (sheet submit / updates).
 * Coerces object-shaped `phases` to a real array so combat and sheet share one shape.
 */
export declare function sanitizeNpcSystemAttackTargeting(system: any): any;
/**
 * How many radial copies this power has (sheet dropdown 1–5; default 1).
 * Each copy is one Attack action in the radial menu.
 */
export declare function npcAttacksPerRoundCap(attack: AttackValue | null | undefined): number;
/** Stable usage key for an NPC attack row (shared by all radial copies). */
export declare function npcAttackUsageKey(phaseIndex: number | null | undefined, attackIndex: number): string;
/**
 * Sum of Angriffe/Runde (radial copies) across the active attack list.
 * Used as a fallback when no explicit `attackSlots` is stored on the phase / NPC.
 */
export declare function sumNpcAttackSlotsFromPowers(system: any): number;
/** Clamp NPC ATK budget to the sheet / economy range. */
export declare function clampNpcAttackSlots(raw: unknown): number;
/**
 * Combat ATK budget for the active phase (or root NPC).
 * Prefers an explicit stored `attackSlots` value so GMs can set attacks
 * freely per phase; falls back to the Angriffe/Runde copy sum for legacy data.
 */
export declare function resolveNpcAttackSlots(system: any): number;
/**
 * Valid actor update paths for NPC attack targeting writes.
 * Rejects empty segments (`system.phases..attackValues.0`) which Foundry
 * expands into object-shaped phases and wipes power rows.
 */
export declare function isValidNpcAttackWritePath(path: string): boolean;
/**
 * Foundry often stores `system.phases` as a plain object `{ "0": {...} }` after
 * dotted-path updates. Combat must treat that the same as an array, otherwise
 * it falls back to root `npcBaseAttack` (stale Melee AoE) while the sheet edits
 * phase rows. Non-numeric keys (e.g. `""` from `system.phases..*`) are ignored.
 */
export declare function coerceNpcPhasesArray(raw: unknown): any[];
/**
 * Actor update that replaces `system.phases` and deletes leftover numeric keys.
 * Foundry stores object-shaped phases after form expands; writing a shorter
 * array alone merges and leaves deleted phases behind.
 */
export declare function buildNpcPhasesReplacePatch(previousRaw: unknown, nextPhases: any[]): Record<string, unknown>;
/**
 * Same for attackValues (extras) lists that may be object-shaped.
 * `pathPrefix` is e.g. `system.attackValues` or `system.phases.0.attackValues`.
 */
/**
 * Replace one numeric list by index writes plus `-=N` deletes.
 * Do not also assign the whole array in the same update: Foundry's expand
 * drops the deletion keys and the removed row comes back.
 */
export declare function buildNpcIndexedListPatch(pathPrefix: string, previousRaw: unknown, nextRows: any[]): Record<string, unknown>;
export declare function buildNpcAttackValuesReplacePatch(pathPrefix: string, previousRaw: unknown, nextRows: any[]): Record<string, unknown>;
/** Default single-bar NPC / phase HP block (editable current/max). */
export declare function defaultNpcHealth(): {
    bars: Array<{
        name: string;
        max: number;
        current: number;
        penalty: number;
    }>;
    currentBar: number;
    tempHP: number;
};
/**
 * Ensure an NPC (or boss-phase) health blob has at least one usable bar.
 * Repairs empty / object-shaped `bars` left behind after bad sheet submits.
 */
export declare function ensureNpcHealthState(raw: unknown): {
    bars: Array<{
        name: string;
        max: number;
        current: number;
        penalty: number;
    }>;
    currentBar: number;
    tempHP: number;
};
/** True when health already has at least one bar (array or numeric-key object). */
export declare function npcHealthHasBars(raw: unknown): boolean;
export declare function resolveNpcAttackList(system: any): {
    attacks: AttackValue[];
    phaseIndex: number | null;
};
export declare function getNpcAttackByIndex(system: any, attackIndex: number, phaseIndex: number | null | undefined): AttackValue | null;
/** Overlay authoritative targeting flags (if present) onto an attack row. */
export declare function mergeNpcAttackTargetingFlag(atk: AttackValue | null | undefined, actor: any, usageKey: string): AttackValue | null;
/** Attack roll pool. Explicit count wins. An empty sheet field is 6, the number the input shows — not Might. Explicit 0 stays 0. A missing row is 0. */
export declare function npcAttackDiceCount(attack: AttackValue | null | undefined): number;
/** True when the sheet never stored a count. Explicit 0 is not blank. */
export declare function npcAttackDiceCountIsBlank(attack: AttackValue | null | undefined): boolean;
/** True when this NPC power's attack dice explode on 4 and 8 (player Crit). */
export declare function npcAttackExplodesOnCrit(attack: {
    npcCrit?: unknown;
} | null | undefined): boolean;
/** @deprecated Prefer npcAttackExplodesOnCrit — Crit faces are now 4 and 8. */
export declare const npcAttackExplodesOn7: typeof npcAttackExplodesOnCrit;
export interface NpcSheetToHit {
    dice: number;
    keep: number;
    name: string;
    /** Attack pool explodes on 4 and 8. Damage dice do not. */
    crit: boolean;
}
/**
 * To-hit pool for an NPC or summon at click time.
 * The token row wins when it has a stored count (including 0 and 2).
 * A blank token field falls through to the prototype, then to 6 for NPCs —
 * the number the sheet input shows. Summons are not forced to 6 when the
 * row already says 2, and a summon with no row stays on the attribute.
 */
export declare function resolveNpcSheetToHit(args: {
    actorType: string | null | undefined;
    system: any;
    masteryRank: number;
    attackIndex?: number | null;
    phaseIndex?: number | null;
    prototypeSystem?: any | null;
}): NpcSheetToHit | null;
/**
 * Keep value for one NPC attack row (PG statblocks print e.g. "6d8, Keep 1").
 * Explicit `keepDice` wins; unset rows fall back to the actor's Mastery Rank.
 */
export declare function npcAttackKeepDice(attack: AttackValue | null | undefined, actorMasteryRank: number): number;
/** Damage formula: Nd8 from count (4–16 typical), else legacy damage string */
export declare function npcDamageDiceFormula(attack: AttackValue | null | undefined): string;
export declare function formatNpcSpecialLabel(name: string, value: string | number | undefined | null): string;
/** All specials on one attack (array or legacy single). */
export declare function formatNpcAttackSpecialsLine(attack: AttackValue | null | undefined): string;
/** Compact "Name(12)" for status / effect application (no spaces). */
export declare function npcSpecialEffectString(name: string, value: string | number | undefined | null): string;
//# sourceMappingURL=npc-attack-model.d.ts.map