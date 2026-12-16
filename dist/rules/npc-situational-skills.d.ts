/**
 * NPC / Summon situational noncombat skill pools (DF Players Guide).
 * Not full PC Specializations — only a few scene pools: Nd8 keep MR.
 */
export declare const NPC_SITUATIONAL_SKILL_MAX_RANK = 8;
export interface NpcSituationalSkill {
    id: string;
    name: string;
    /** Dice in the pool (N in NkMR). */
    poolDice: number;
    /** 0 = no Raises; 1–8 for Paid/Free allowances. */
    skillRank: number;
    notes?: string;
}
export type NpcPoolPreset = 'capable' | 'specialist';
export declare function suggestNpcPool(masteryRank: number, preset: NpcPoolPreset): number;
export declare function newSituationalSkillId(): string;
export declare function readSituationalSkills(system: any): NpcSituationalSkill[];
export declare function findSituationalSkillById(skills: NpcSituationalSkill[], id: string | null | undefined): NpcSituationalSkill | null;
export declare function findSituationalSkillByName(skills: NpcSituationalSkill[], name: string): NpcSituationalSkill | null;
export declare function upsertSituationalSkill(skills: NpcSituationalSkill[], record: NpcSituationalSkill, replaceId?: string): NpcSituationalSkill[];
export declare function removeSituationalSkill(skills: NpcSituationalSkill[], id: string): NpcSituationalSkill[];
export declare function poolPreviewLabel(poolDice: number, masteryRank: number): string;
/** Display name of the required NPC / Summon noticing pool. */
export declare const NPC_DETECTION_SKILL_NAME = "Detection";
/**
 * Stable id of the required NPC Detection entry. Kept as `nss-perception` so
 * existing actors, statblocks and flags keep resolving after the rename.
 */
export declare const NPC_DETECTION_SKILL_ID = "nss-perception";
/** @deprecated Use {@link NPC_DETECTION_SKILL_ID} (same stable id). */
export declare const NPC_PERCEPTION_SKILL_ID = "nss-perception";
/** True for the required Detection row (stable id, or name Detection / legacy Perception). */
export declare function isNpcDetectionSkill(skill: Pick<NpcSituationalSkill, 'id' | 'name'>): boolean;
/** @deprecated Legacy name; also matches Detection. */
export declare const isNpcPerceptionSkill: typeof isNpcDetectionSkill;
/** Find the Detection row (accepts legacy Perception name / id). */
export declare function findNpcDetectionSkill(skills: NpcSituationalSkill[]): NpcSituationalSkill | null;
/**
 * Every NPC/Summon must have Detection. If missing, append a Capable-pool Detection.
 * A legacy "Perception" row is relabelled "Detection" (pool, Rank and id are kept).
 * `added` is true when the returned list differs from the stored one.
 */
export declare function ensureNpcHasDetection(system: any, masteryRank?: number): {
    skills: NpcSituationalSkill[];
    added: boolean;
};
/** @deprecated Use {@link ensureNpcHasDetection}. */
export declare const ensureNpcHasPerception: typeof ensureNpcHasDetection;
/**
 * Resolve an NPC Detection pool for combat gates.
 * Uses the situational Detection row (seeded on every NPC).
 * Returns pool dice + skill rank, or null when none can be resolved.
 */
export declare function resolveNpcDetectionSituational(system: any): {
    poolDice: number;
    skillRank: number;
    name: string;
} | null;
/** @deprecated Use {@link resolveNpcDetectionSituational}. */
export declare const resolveNpcPerceptionSituational: typeof resolveNpcDetectionSituational;
//# sourceMappingURL=npc-situational-skills.d.ts.map