/**
 * Pure state helpers for chat-driven Skill Check requests.
 * No Foundry globals — unit-testable.
 */
import type { SkillCheckSkillRef } from '../rules/index.js';
export declare const SKILL_CHECK_REQUEST_SCHEMA: "df-skill-check-request-chat-driven-2026-10-26";
export type SkillCheckRequestMode = 'standard' | 'comparative';
export type SkillCheckLifecycle = 'open' | 'rolling' | 'completed' | 'cancelled';
export type ParticipantStatus = 'declined' | 'proposed' | 'rejected' | 'approved' | 'rolled';
export interface SkillCheckComparativeMeta {
    source: 'npc' | 'virtual';
    npcActorId?: string;
    npcSkillKey?: string;
    npcAttributeKey?: string;
    virtual?: {
        name: string;
        skillName: string;
        poolDice: number;
        masteryRank: number;
        skillRank: number;
        attributeKey: string;
        allowSkillCrit: boolean;
    };
    groupAmbush?: boolean;
    ambushParticipantIds?: string[];
    stealthSpecialistId?: string;
    /** Chosen concealment Profession on the specialist. Empty / omitted = untrained. */
    ambushProfessionId?: string;
    /** Declared Profession Crit for the Group Ambush concealment roll. */
    declareSkillCrit?: boolean;
}
export interface SkillCheckParticipant {
    actorId: string;
    status: ParticipantStatus;
    proposedSkill?: SkillCheckSkillRef;
    proposedAttributeKey?: string;
    explanation?: string;
    skill?: SkillCheckSkillRef;
    attributeKey?: string;
    baseTn?: number;
    paidRaises?: number;
    finalTn?: number;
    rollTotal?: number;
    success?: boolean;
    comparativeOutcome?: 'wins' | 'loses' | 'tie-defender';
    /** `at` of the last player response folded into this entry; older responses are ignored. */
    responseAt?: number;
}
/**
 * A player's answer to a Profession Check, stored on their own actor
 * (`flags.mastery-system.professionCheckResponses[requestId]`). Players cannot
 * update the GM's chat message; every client merges these into the card view and
 * the GM client folds them into the card when it is connected.
 */
export interface ProfessionCheckResponse {
    requestId: string;
    messageId: string;
    action: 'propose' | 'decline' | 'rolled';
    skill?: SkillCheckSkillRef;
    attributeKey?: string;
    patch?: {
        paidRaises?: number;
        finalTn?: number;
        rollTotal?: number;
        success?: boolean;
    };
    at: number;
}
export interface SkillCheckRequestPayload {
    schema: typeof SKILL_CHECK_REQUEST_SCHEMA;
    requestId: string;
    lifecycle: SkillCheckLifecycle;
    title: string;
    taskDescription: string;
    note: string;
    mode: SkillCheckRequestMode;
    /** Default Base TN for Standard checks (GM may override per participant). */
    baseTn: number;
    showTn: boolean;
    /**
     * Optional audience restriction. Empty = any eligible PC may join.
     * When non-empty, only listed actor ids may Participate.
     */
    invitedActorIds: string[];
    participants: Record<string, SkillCheckParticipant>;
    comparative?: SkillCheckComparativeMeta;
    opposition?: {
        rolled: boolean;
        total: number;
        label: string;
    };
    resultsPublished?: boolean;
    createdBy: string;
    /**
     * @deprecated Legacy flag from retired Detection-Check auto-approve mode.
     * New requests never set this. Old world cards with the flag still use the
     * normal Profession Check propose → GM approve → roll flow.
     */
    perceptionCheck?: boolean;
}
/** @deprecated Legacy Perception ref — resolves as Untrained. */
export declare const PERCEPTION_SKILL_REF: SkillCheckSkillRef;
/**
 * @deprecated Detection is no longer a special chat mode.
 * Kept as a thin wrapper that only submits a normal proposal (no auto-approve).
 */
export declare function applyPerceptionJoin(payload: SkillCheckRequestPayload, actorId: string, attributeKey: string, skill?: SkillCheckSkillRef): SkillCheckRequestPayload | null;
export declare function canActorJoinRequest(payload: SkillCheckRequestPayload, actorId: string): boolean;
export declare function applyDecline(payload: SkillCheckRequestPayload, actorId: string): SkillCheckRequestPayload;
export declare function applyProposal(payload: SkillCheckRequestPayload, actorId: string, proposal: {
    skill: SkillCheckSkillRef;
    attributeKey: string;
    explanation?: string;
}): SkillCheckRequestPayload;
export declare function applyReject(payload: SkillCheckRequestPayload, actorId: string): SkillCheckRequestPayload;
export declare function applyApprove(payload: SkillCheckRequestPayload, actorId: string, opts?: {
    skill?: SkillCheckSkillRef;
    attributeKey?: string;
    baseTn?: number;
}): SkillCheckRequestPayload;
export declare function applyRollResult(payload: SkillCheckRequestPayload, actorId: string, result: {
    paidRaises?: number;
    finalTn?: number;
    rollTotal?: number;
    success?: boolean;
    comparativeOutcome?: 'wins' | 'loses' | 'tie-defender';
}): SkillCheckRequestPayload;
export declare function approvedAssignment(payload: SkillCheckRequestPayload, actorId: string): {
    skill: SkillCheckSkillRef;
    attributeKey: string;
    baseTn: number;
    taskDescription: string;
    mode: SkillCheckRequestMode;
} | null;
/** Response the card has not folded in yet. */
export declare function isResponsePending(payload: SkillCheckRequestPayload, actorId: string, response: ProfessionCheckResponse | null | undefined): boolean;
/** Apply one player response with the same rules the GM uses. Returns null when it does not apply. */
export declare function applyResponse(payload: SkillCheckRequestPayload, actorId: string, response: ProfessionCheckResponse): SkillCheckRequestPayload | null;
/**
 * Card with every pending player response folded in (the GM's stored payload
 * plus answers players wrote to their own actors). Each consumed response marks
 * its entry with `responseAt`, so persisting the result never re-applies it.
 */
export declare function mergePendingResponses(payload: SkillCheckRequestPayload, responses: Array<{
    actorId: string;
    response: ProfessionCheckResponse | null | undefined;
}>): SkillCheckRequestPayload;
/** True when every active (non-declined) participant has finished or none remain. */
export declare function readyToFinalize(payload: SkillCheckRequestPayload): boolean;
export declare function listJoinableActorIds(payload: SkillCheckRequestPayload, allPcIds: string[]): string[];
export declare function proposalFingerprint(p: SkillCheckParticipant): string;
export declare function skillsMatch(a: SkillCheckSkillRef | undefined, b: SkillCheckSkillRef | undefined): boolean;
//# sourceMappingURL=skill-check-request-state.d.ts.map