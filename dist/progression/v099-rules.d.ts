/**
 * Destroyed Faith DF Core. Schema stays v0.9.9.0 so the attribute migration
 * does not replay. The live rules label is DF Core v0.9.9.1.
 * Guaranteed Eight, Target Numbers, Martial Damage, and Stone Ability tier cap.
 *
 * Skill XP costs stay on the existing 1–32 band table. Do not route Skills
 * through `attributeBandCost`.
 */
export declare const V099_SCHEMA_VERSION = "0.9.9.0";
/** Rules text currently implemented. Does not replay the 0.9.9.0 migration. */
export declare const DF_CORE_RULES_VERSION = "0.9.9.8";
export declare const ATTRIBUTE_KEYS: readonly ["might", "agility", "vitality", "intellect", "resolve", "influence", "wits"];
export type AttributeKeyName = (typeof ATTRIBUTE_KEYS)[number];
export declare const ATTRIBUTE_ABBREV: Record<AttributeKeyName, string>;
/** Old free starting package 8/8/6/6/4/4/2, valued on the old 1-XP band. */
export declare const OLD_STARTING_ATTRIBUTE_XP = 38;
/** New free starting package. */
export declare const NEW_STARTING_PACKAGE: readonly [4, 4, 3, 3, 2, 2, 2];
export declare const NEW_STARTING_COUNTS: Record<number, number>;
export declare const STONE_ABILITY_MAX_TIER = 4;
/**
 * Lifetime XP span shown on the character sheet / print stone track.
 * Core displays progression through the permanent Stone Cap at 2200 XP.
 */
export declare const PRINT_LIFETIME_XP_SPAN = 2200;
/** Old Attribute step cost to reach `nextValue` (1–80 bands of 8). */
export declare function oldAttributeStepCost(nextValue: number): number;
/** Cumulative old-table XP to raise one Attribute from 0 to `value`. */
export declare function cumulativeOldAttributeXp(value: number): number;
export declare function readAttributeValues(source: Record<string, any> | null | undefined): Record<AttributeKeyName, number>;
/**
 * Post-creation Attribute XP on the old cost table.
 * Uses the creation snapshot when it exists (exact purchased increases).
 * Otherwise cumulative current value minus the free 38 XP package.
 */
export declare function earnedAttributeXpInvestment(current: Record<string, number>, snapshot: Record<string, number> | null | undefined): {
    xp: number;
    source: 'snapshot' | 'package';
};
export declare function startingPackageIsValid(values: Record<string, number>): boolean;
/** New compressed Attribute cost to reach `nextValue` (1–40). */
export declare function compressedAttributeStepCost(nextValue: number): number;
/** XP to raise Attributes from `base` to `target` on the compressed table. */
export declare function compressedAttributeXpBetween(base: Record<string, number>, target: Record<string, number>): number;
export type LifetimeXpDerivation = {
    lifetimeXp: number | null;
    source: 'stored' | 'earnedCounters' | 'spentPlusUnspent' | 'unknown';
};
/**
 * Lifetime XP never decreases. Take the max of every known source:
 * stored field, earned counters, and spent + unspent. A stale stored value
 * (set at migration / last grant) must not block Stone milestones after more
 * XP has been earned into `xp.totalEarned` or `points.xp`.
 */
export declare function deriveLifetimeXp(system: any): LifetimeXpDerivation;
export declare function nextLifetimeXp(system: any, amount: number): number | null;
/**
 * Lifetime XP from system counters only (stored / earned / spent+unspent).
 * Character sheets and stone unlocks use `lifetimeXpForActor` (Nach Ausgabe)
 * in `build-value.ts` instead — that matches the GM XP table.
 */
export declare function lifetimeXpForStoneProgress(system: any): number | null;
/** Permanent Stones = 2 + floor(Lifetime XP / 20), capped at 2200 XP → 112 Stones. */
export declare function permanentStonesFromLifetimeXp(lifetimeXp: number): number;
/**
 * Mastery Rank for Stone caps. Lifetime XP wins. Without it, the earned
 * permanent Stone total implies the XP that produced it. A stored sheet
 * rank does not change the cap, and allocated Stones are not a rank.
 */
export declare function masteryRankForStoneLimits(totalPermanentStones: number, lifetimeXp?: number | null): number;
/**
 * MR × 2 Stones on one Attribute.
 * `storedRank` remains in the signature for existing callers and is ignored.
 */
export declare function stoneConcentrationCap(totalPermanentStones: number, storedRank?: number, lifetimeXp?: number | null): number;
export declare function emptyAssignments(): Record<AttributeKeyName, number>;
export declare function readAssignments(source: any): Record<AttributeKeyName, number>;
export declare function sumAssignments(assignments: Record<string, number>): number;
/** Permanent Colorless Stones owned by this character (2:1 after the 2 starting Stones). */
export declare function permanentColorlessCount(system: any): number;
/**
 * How many Permanent Colorless Stones may be owned.
 * Each Colorless Stone costs **2** earned Stones after the 2 starting Attribute Stones.
 * There is no Mastery Rank cap. `totalPermanent` is the earned stone count.
 */
export declare function permanentColorlessCap(totalPermanent: number): number;
/** Earned Stones consumed by Permanent Colorless Stones (2:1). */
export declare function permanentColorlessEarnedCost(permanentColorless: number): number;
/**
 * Unassigned permanent progression Stones: earned total minus assigned
 * Attribute Stones minus Permanent Colorless cost (2 earned each).
 */
export declare function unassignedPermanentStones(args: {
    assignments: Record<string, number>;
    totalPermanent: number;
    permanentColorless?: number;
}): number;
/**
 * Convert **2** unassigned earned Stones into **1** Permanent Colorless Stone.
 * The 2 starting Stones cannot be converted. There is no Mastery Rank cap.
 */
export declare function canConvertToPermanentColorless(args: {
    assignments: Record<string, number>;
    totalPermanent: number;
    permanentColorless: number;
    storedRank?: number;
    lifetimeXp?: number | null;
}): {
    ok: boolean;
    masteryRank: number;
    cap: number;
    reason?: string;
};
export declare function canPlacePermanentStone(args: {
    attribute: string;
    assignments: Record<string, number>;
    totalPermanent: number;
    storedRank?: number;
    permanentColorless?: number;
    lifetimeXp?: number | null;
}): {
    ok: boolean;
    cap: number;
    masteryRank: number;
    reason?: string;
};
export declare function assignmentsAreLegal(assignments: Record<string, number>, totalPermanent: number, storedRank?: number, permanentColorless?: number, lifetimeXp?: number | null): {
    ok: boolean;
    reason?: string;
};
export interface StoneProgressSlot {
    index: number;
    kind: 'start' | 'milestone';
    label: string;
    milestoneXp: number | null;
    unlocked: boolean;
    assigned: boolean;
    attribute: string | null;
    abbrev: string;
}
/** Stone milestones are every 20 Lifetime XP. The full track still runs to {@link PRINT_LIFETIME_XP_SPAN}. */
export declare const STONE_MILESTONE_XP = 20;
/**
 * First milestone strictly above `lifetimeXp`.
 * 0 and 1 show 20; 84 shows 100; 100 shows 120.
 */
export declare function nextProgressionMilestoneXp(lifetimeXp: number): number;
export declare function buildStoneProgressionSlots(lifetimeXp: number, assignments: Record<string, number>, throughXp?: number, permanentColorless?: number, slotOrder?: readonly (string | null)[] | null, 
/** `visible` draws reached milestones plus the one upcoming breakpoint. `full` keeps the canonical track. */
spanMode?: 'full' | 'visible'): StoneProgressSlot[];
export declare function chunkSlots<T>(slots: T[], size: number): T[][];
/** Boxes on one Lifetime XP line: two Start Stones, then one box every 20 XP through `span`. */
export declare function lifetimeLineSlotCount(span?: number): number;
/**
 * Split Lifetime XP / Stone slots into print lines. Default `lineSize` is the
 * full Stone Cap track ({@link PRINT_LIFETIME_XP_SPAN}). Callers may pass a
 * smaller size to wrap onto multiple lines without reshuffling earlier rows.
 */
export declare function chunkLifetimeSlots<T>(slots: T[], lineSize?: number): T[][];
/** v0.9.9 characters store assignments. Older actors still derive Stones from Attributes until respec. */
export declare function usesV099Stones(system: any): boolean;
/** Count Attribute Stones placed on the Lifetime XP track (stoneSlotOrder). */
export declare function assignmentsFromStoneSlotOrder(order: unknown): Record<AttributeKeyName, number>;
/**
 * Authoritative assignment counts: max of stored `stoneAssignments` and the
 * Lifetime track (`stoneSlotOrder`). The track is what players click; the map
 * can lag after imports / older builds.
 */
export declare function effectiveStoneAssignments(system: any): Record<AttributeKeyName, number>;
/**
 * Lifetime-assigned Stones (v0.9.9+) — not floor(Attribute/8).
 * True when the flag is set, or when progression already carries a track /
 * assignment map (so pools never fall back to the old ÷8 rule mid-migration).
 */
export declare function isLifetimeStoneMode(system: any): boolean;
/**
 * Unlinked token actors often omit `system.progression` (track lives on the
 * world prototype). Merge the donor's progression so pool math never falls
 * back to Attribute÷8 while the sheet track still shows assignments.
 */
export declare function systemWithStoneProgression(baseSystem: any, progressionDonor: any): any;
export declare function resolvedStonePoolMax(system: any, attr: string, attributeValue: number): number;
export declare function resolvedPermanentStoneTotal(system: any, attributeDerivedTotal: number): number;
/** Standard / Spell Base / Attribute Check / Death / Stress / Ritual base TN. */
export declare function standardTnForMasteryRank(masteryRank: number): number;
export declare function maxGuaranteedEights(finalDicePool: number, masteryRank: number): number;
export declare function applyGuaranteedEightExchange(finalDicePool: number, masteryRank: number, requested: number): {
    ok: boolean;
    rolledDice: number;
    guaranteedEights: number;
    reason?: string;
};
/** A Guaranteed Eight starts at natural 8 and explodes; it is not auto-kept. */
export declare function rollGuaranteedEightChain(rollD8: () => number): {
    faces: number[];
    total: number;
};
export declare function highestKeptIndices(totals: number[], keep: number): number[];
export declare function martialDamageApplies(opts: {
    powerIsSpell?: boolean;
    npcIsSpell?: boolean;
    attackKind?: string;
}): boolean;
/** Total Stones for Rank 4: Normal 1+2+4+8 = 15, Premium 2+4+6+8 = 20. */
export declare function maxStoneCommitment(premium: boolean): number;
/** Passive Skill Value on the compressed scale. */
export declare function passiveSkillValue(attributeValue: number): number;
//# sourceMappingURL=v099-rules.d.ts.map