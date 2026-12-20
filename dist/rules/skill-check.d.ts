/**
 * Ordinary Skill Check helpers (Destroyed Faith Skill System).
 *
 * GM defines: task, Attribute, Specialization/Untrained, Base TN.
 * Player declares optional uncapped Paid Raises before rolling.
 * Profession Rank grants Profession Advantage / Profession Crit (not Free Raises).
 * Paid Raise effects allocate on the result chat card.
 */
import { type SkillRaiseAllowance, type SkillRaiseEffectAllocation } from './skill-raises.js';
import { type SpecAttributeKey } from './specialization-roll.js';
import { PERCEPTION_FOCUS_ATTRIBUTES, isPerceptionFocusAttribute, type SpecializationRecord } from './specializations.js';
/** @deprecated Legacy free Perception Rank; Perception is no longer a Skill. */
export declare const UNIVERSAL_PERCEPTION_RANK = 2;
/** @deprecated Detection Checks use any Attribute; re-exported for legacy callers. */
export { PERCEPTION_FOCUS_ATTRIBUTES, isPerceptionFocusAttribute };
export type SkillCheckSkillRef = {
    kind: 'specialization';
    id: string;
}
/** @deprecated Legacy Perception ref; resolves as an untrained Detection Check. */
 | {
    kind: 'perception';
} | {
    kind: 'untrained';
}
/** NPC/Summon situational pool entry (system.situationalSkills). */
 | {
    kind: 'npc-situational';
    id: string;
};
/**
 * Source of the check definition.
 * - `gm-request`: server-verified chat request; Attribute/Skill/TN locked from payload.
 * - `sheet-verbal`: locally recorded GM-announced values (not server-verified).
 */
export type SkillRollSource = {
    kind: 'gm-request';
    requestId: string;
    requestMessageId?: string;
    gmVerified: true;
    taskDescription: string;
    attributeKey: string;
    baseTn: number;
    skill: SkillCheckSkillRef;
    /** Limited GM-approved alternatives (optional). */
    allowedSkills?: SkillCheckSkillRef[];
    /** Standard vs TN, or Comparative (no Task TN / no Raises). */
    mode?: 'standard' | 'comparative';
} | {
    kind: 'sheet-verbal';
    gmVerified: false;
    taskDescription: string;
    attributeKey: string;
    baseTn: number;
    skill: SkillCheckSkillRef;
    mode?: 'standard' | 'comparative';
};
export type SkillCheckAllocationStatus = 'pending' | 'finalized' | 'not-applicable';
export interface SkillCheckDraft {
    actorId: string;
    /** Only player-chosen pre-roll values. */
    paidRaises: number;
    /** Declare Profession Crit before the roll (consumes one daily charge when available). */
    declareSkillCrit?: boolean;
    /** Physical Profession attempt: armor and shield dice penalties apply. */
    physicalAttempt?: boolean;
    /** Concealment approach. Stores the result for Hidden / Invisibility comparison. */
    concealmentAttempt?: boolean;
    /**
     * Detection Check: a Profession Check to notice something. The chosen Profession
     * (or Untrained) supplies Advantage / Crit; untrained gets no rerolls and no Raises.
     */
    detectionCheck?: boolean;
    /**
     * When true, this Standard Profession Check contributes to the active Challenge.
     * Comparative checks never contribute. Paid Raises count toward the four-Raise
     * progress threshold. Intellect Stone Free Raises do not apply.
     */
    challengeContribution?: boolean;
    /**
     * @deprecated Profession Check Free Raises are chosen after success on the result card.
     * Ignored at roll time; kept only for older callers.
     */
    selectedMemoryIds?: string[];
    /**
     * Skill / Attribute / Base TN / task — mirrored for convenience; authoritative
     * values always come from `source` via `authoritativeCheckContext`.
     */
    skill: SkillCheckSkillRef;
    attributeKey: SpecAttributeKey | string;
    baseTn: number;
    taskDescription?: string;
    source: SkillRollSource;
    /**
     * When set (NPC situational skill), pool = poolDice keep MR and Rank comes
     * from this snapshot — Attribute does not size the pool.
     */
    npcSituational?: {
        skillId: string;
        skillName: string;
        poolDice: number;
        skillRank: number;
    };
}
export interface AuthoritativeCheckContext {
    taskDescription: string;
    attributeKey: string;
    baseTn: number;
    skill: SkillCheckSkillRef;
    gmVerified: boolean;
    sourceKind: 'gm-request' | 'sheet-verbal';
    requestId?: string;
    allowedSkills?: SkillCheckSkillRef[];
}
export interface SkillCheckResolvedSnapshot {
    actorId: string;
    requestId?: string;
    taskDescription: string;
    skillName: string;
    skillRankAtRoll: number;
    attributeKey: string;
    attributeValue: number;
    masteryRank: number;
    numDice: number;
    keepDice: number;
    baseTn: number;
    paidRaisesDeclared: number;
    /**
     * Free Raises locked in after success (Memories + optional GM bonus).
     * Starts at 0; the result-card panel sets this when allocating.
     */
    freeRaisesAvailableAtSuccess: number;
    /** GM-awarded Free Raises after success (persisted so the player sees them). */
    gmBonusFreeRaises?: number;
    /** Trained Profession Check — Free Raises / Raise effects allowed after success. */
    trained: boolean;
    finalTn: number;
    rollTotal: number;
    success: boolean;
    allocationStatus: SkillCheckAllocationStatus;
    effectAllocation: SkillRaiseEffectAllocation;
    proposedBenefit: string;
    sourceKind: 'gm-request' | 'sheet-verbal';
    gmVerified: boolean;
}
export interface SkillCheckPlan {
    ok: boolean;
    error?: string;
    missing?: string[];
    trained: boolean;
    skillName: string;
    rank: number;
    allowance: SkillRaiseAllowance;
    attributeKey: string;
    attributeValue: number;
    masteryRank: number;
    baseTn: number;
    taskDescription: string;
    paidRaises: number;
    /**
     * Free Raises granted on success from selected Memories (0 when none / ineligible).
     * Skill-Rank Free Raises stay retired.
     */
    freeRaisesOnSuccess: number;
    finalTn: number;
    numDice: number;
    keepDice: number;
    rollDisadvantage: boolean;
    skillAdvantageRerollMax: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    skillCritDailyAllowance: 0 | 1 | 2;
    /** Skill id for Crit charge tracking (Spec id / situational id / ''). */
    skillCritTrackId: string;
    /** True for a Detection Check (Profession Check to notice something). */
    detectionCheck?: boolean;
    paidOptions: Array<{
        paid: number;
        finalTn: number;
        label: string;
    }>;
    /** Always false — Free Raise banner retired. */
    showFreeBanner: boolean;
    gmVerified: boolean;
    sourceKind: 'gm-request' | 'sheet-verbal';
}
export declare function isSpecAttributeKey(value: string): value is SpecAttributeKey;
export declare function taskLevelFromBaseTn(baseTn: number): number;
export declare function baseTnPresets(): number[];
export declare function skillRefKey(ref: SkillCheckSkillRef): string;
export declare function skillRefsEqual(a: SkillCheckSkillRef, b: SkillCheckSkillRef): boolean;
/**
 * Methods a character may name for a Detection Check: one of its own
 * Professions (legacy free Perception rows excluded) or Untrained.
 */
export declare function listDetectionSkillRefs(system: any): SkillCheckSkillRef[];
/** True when `skill` is a valid Detection method for this character's own data. */
export declare function isValidDetectionSkill(system: any, skill: SkillCheckSkillRef | undefined): boolean;
/** @deprecated Perception is no longer a Skill; Detection uses a chosen Profession or Untrained. */
export declare function resolvePerceptionRank(_system: any): number;
export declare function resolveSkillForDraft(system: any, skill: SkillCheckSkillRef, npcSituational?: SkillCheckDraft['npcSituational']): {
    name: string;
    rank: number;
    spec: SpecializationRecord | null;
    trained: boolean;
};
/** Pull immutable GM-defined fields from the source — never trust mutable draft mirrors. */
export declare function authoritativeCheckContext(draft: SkillCheckDraft): AuthoritativeCheckContext;
/** Apply a GM request assignment onto a draft (Paid Raises preserved). */
export declare function bindDraftToGmRequest(draft: SkillCheckDraft, assignment: {
    requestId: string;
    requestMessageId?: string;
    taskDescription: string;
    attributeKey: string;
    baseTn: number;
    skill: SkillCheckSkillRef;
    allowedSkills?: SkillCheckSkillRef[];
}): SkillCheckDraft;
/**
 * Reject client-side overrides of GM-locked fields.
 * Only `paidRaises` may differ from the authoritative assignment.
 */
export declare function validateAgainstGmAssignment(draft: SkillCheckDraft, assignment: {
    attributeKey: string;
    baseTn: number;
    skill: SkillCheckSkillRef;
    allowedSkills?: SkillCheckSkillRef[];
}): {
    ok: boolean;
    error?: string;
};
export declare function missingGmContextFields(input: {
    taskDescription?: string;
    attributeKey?: string;
    baseTn?: number | null;
    /** NPC situational pools: Attribute is flavor only — not required. */
    npcSituational?: boolean;
}): string[];
/** Plan a Skill Check from a draft (pure; does not roll). */
export declare function planSkillCheckDraft(input: {
    system: any;
    draft: SkillCheckDraft;
    /** When true, reject unknown specialization ids. */
    requireKnownSkill?: boolean;
}): SkillCheckPlan;
/** Build the post-roll snapshot payload stored on chat flags. */
export declare function buildSkillCheckResolvedSnapshot(input: {
    plan: SkillCheckPlan;
    actorId: string;
    source: SkillRollSource;
    rollTotal: number;
    success: boolean;
    /**
     * Optional Free Raises already known at snapshot build (normally 0).
     * Profession Check Memories / GM bonus are applied after success on the result card.
     */
    memoryFreeRaises?: number;
}): SkillCheckResolvedSnapshot;
export declare function finalizeSkillCheckAllocation(snapshot: SkillCheckResolvedSnapshot, allocation: Partial<SkillRaiseEffectAllocation>, proposedBenefit: string, opts?: {
    allowZero?: boolean;
}): {
    ok: boolean;
    error?: string;
    snapshot: SkillCheckResolvedSnapshot;
};
/** @deprecated Use authoritativeCheckContext — kept for older call sites. */
export declare function authoritativeBaseTn(draft: SkillCheckDraft): number;
//# sourceMappingURL=skill-check.d.ts.map