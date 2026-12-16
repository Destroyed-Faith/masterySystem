/**
 * Freely named Professions. Stored on `system.specializations` so existing
 * summon maps, export, and XP history keep their key. Legacy rows may still
 * carry a Field; new rows use `origin` and an id of `profession:<name>`.
 * The 90-entry catalogue is suggestion data only — never a whitelist.
 */
export declare const SKILL_FIELDS: readonly ["physical", "finesse", "survival", "science-craft", "occult", "social", "investigation", "perception"];
export type SkillField = (typeof SKILL_FIELDS)[number];
/** Fields a player may choose for paid Specializations (excludes universal Perception). */
export declare const PAID_SKILL_FIELDS: readonly SkillField[];
export declare const SKILL_FIELD_LABELS: Record<SkillField, string>;
export interface SpecializationRecord {
    /** Stable identity key. New rows: `profession:<name>`. Legacy rows may be `field:name`. */
    id: string;
    name: string;
    /** Legacy Field. Omitted on new Profession rows. */
    field?: SkillField;
    /** How the character acquired this Profession. */
    origin?: string;
    /** One-sentence agreed scope. */
    scope: string;
    /** Optional catalogue category (Trades / Wilderness / Society / Conflict / Knowledge). */
    category?: string;
    /**
     * True for one of the four free creation Professions.
     * Used by Rank-2 respec / GM clear; omitted on later XP-learned rows.
     */
    startingSlot?: boolean;
    /** True when the GM granted this Profession without XP. */
    gmGranted?: boolean;
    /**
     * XP actually spent on this Profession (learn + rank-ups).
     * Used for delete refunds and build-value. Missing → inferred from flags/rank.
     */
    xpInvested?: number;
    rank: number;
}
export declare function normalizeSpecializationName(name: string): string;
export declare function specializationIdentityKey(name: string, field: SkillField): string;
/** Identity for a new Profession. Not derived from a Field. */
export declare function professionIdentityKey(name: string): string;
/** True when this row still uses the pre-K8 Field identity. */
export declare function isLegacyFieldSpecialization(spec: Pick<Partial<SpecializationRecord>, 'id' | 'field' | 'name'>): boolean;
export declare function isSkillField(value: string | null | undefined): value is SkillField;
export interface SpecializationValidation {
    ok: boolean;
    errors: string[];
}
/**
 * Legacy free universal Perception row (retired in v0.9.9.8 — noticing is a
 * Detection Check). Constants stay so legacy actors can be recognised, filtered
 * and stripped by migration.
 */
export declare const CHARACTER_PERCEPTION_FIELD: SkillField;
/** Legacy id when Perception was wrongly stored under Investigation. */
export declare const CHARACTER_PERCEPTION_LEGACY_SPEC_ID = "investigation:perception";
export declare const CHARACTER_PERCEPTION_SPEC_ID: string;
export declare const CHARACTER_PERCEPTION_SCOPE = "Notice, search, and read the scene";
/** @deprecated Legacy Perception floor; no longer enforced. */
export declare const CHARACTER_PERCEPTION_MIN_RANK = 2;
/** @deprecated Detection Checks use any Attribute; the Wits/Intellect/Resolve Focus rule is retired. */
export declare const PERCEPTION_FOCUS_ATTRIBUTES: readonly ["wits", "intellect", "resolve"];
export type PerceptionFocusAttribute = (typeof PERCEPTION_FOCUS_ATTRIBUTES)[number];
export declare function isPerceptionFocusAttribute(value: string | null | undefined): value is PerceptionFocusAttribute;
export declare function isCharacterPerceptionSpec(spec: Pick<Partial<SpecializationRecord>, 'id' | 'name' | 'field'>): boolean;
/** Paid Specs only — free Perception never consumes a starting / review slot. */
export declare function paidSpecializations(specs: Array<Partial<SpecializationRecord>>): Array<Partial<SpecializationRecord>>;
/**
 * @deprecated Perception is no longer a free Spec (v0.9.9.8): noticing is a
 * Detection Check with a fitting Profession, or untrained. Kept so old callers
 * compile; it only normalizes the list and never adds, raises, or removes
 * Perception. Use {@link stripCharacterPerceptionSpec} to drop legacy rows.
 */
export declare function ensureCharacterHasPerceptionSpec(system: any): {
    specializations: SpecializationRecord[];
    changed: boolean;
};
/** Remove legacy free Perception rows (the future migration reuses this). */
export declare function stripCharacterPerceptionSpec(system: any): {
    specializations: SpecializationRecord[];
    changed: boolean;
};
export declare function validateSpecializationList(specs: Array<Partial<SpecializationRecord>>, opts?: {
    requireStartingBudget?: boolean;
}): SpecializationValidation;
/** Read an actor's Specialization list tolerant of array / keyed-object shapes. */
export declare function readActorSpecializations(system: any): Array<Partial<SpecializationRecord>>;
/**
 * Highest Rank among medical Professions: name or scope covers practical wound
 * care (medicine, medic, physician, surgery, first aid). One healer only —
 * ranks are not added together. Legacy Science & Craft rows named like medicine
 * still qualify.
 */
export declare function medicineSpecializationRank(system: any): number;
/** Closed Summon task list (owner mapping). */
export declare const SUMMON_TASKS: readonly ["perception", "tracking", "navigation", "weather-sense", "stealth", "concealment", "athletics", "acrobatics", "search", "survival"];
export type SummonTask = (typeof SUMMON_TASKS)[number];
export declare function isSummonTask(value: string): value is SummonTask;
/** Summons never receive Free Raises (DF 2026). */
export declare const SUMMON_FREE_RAISES = 0;
//# sourceMappingURL=specializations.d.ts.map