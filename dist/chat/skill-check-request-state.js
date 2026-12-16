/**
 * Pure state helpers for chat-driven Skill Check requests.
 * No Foundry globals — unit-testable.
 */
import { skillRefsEqual } from '../rules/index.js';
export const SKILL_CHECK_REQUEST_SCHEMA = 'df-skill-check-request-chat-driven-2026-10-26';
/** @deprecated Legacy Perception ref — Detection resolves this as Untrained. */
export const PERCEPTION_SKILL_REF = { kind: 'perception' };
/** Join a Detection Check: approved at once with Profession/Untrained + Attribute. */
export function applyPerceptionJoin(payload, actorId, attributeKey, skill = { kind: 'untrained' }) {
    if (!payload.perceptionCheck || !String(attributeKey || '').trim())
        return null;
    if (!canActorJoinRequest(payload, actorId))
        return null;
    const skillRef = skill?.kind === 'perception' ? { kind: 'untrained' } : skill;
    const proposed = applyProposal(payload, actorId, { skill: skillRef, attributeKey });
    return applyApprove(proposed, actorId, { skill: skillRef, attributeKey });
}
export function canActorJoinRequest(payload, actorId) {
    if (payload.lifecycle === 'completed' || payload.lifecycle === 'cancelled')
        return false;
    const existing = payload.participants[actorId];
    if (existing?.status === 'rolled')
        return false;
    if (existing?.status === 'approved')
        return false;
    if (existing?.status === 'proposed')
        return false;
    if (existing?.status === 'declined')
        return false;
    // rejected → may submit a revised proposal
    if (payload.invitedActorIds.length > 0 && !payload.invitedActorIds.includes(actorId)) {
        return false;
    }
    return true;
}
export function applyDecline(payload, actorId) {
    return {
        ...payload,
        participants: {
            ...payload.participants,
            [actorId]: { actorId, status: 'declined' },
        },
    };
}
export function applyProposal(payload, actorId, proposal) {
    return {
        ...payload,
        lifecycle: payload.lifecycle === 'completed' ? payload.lifecycle : 'open',
        participants: {
            ...payload.participants,
            [actorId]: {
                actorId,
                status: 'proposed',
                proposedSkill: proposal.skill,
                proposedAttributeKey: proposal.attributeKey,
                explanation: proposal.explanation?.trim() || undefined,
            },
        },
    };
}
export function applyReject(payload, actorId) {
    const prev = payload.participants[actorId];
    if (!prev)
        return payload;
    return {
        ...payload,
        participants: {
            ...payload.participants,
            [actorId]: {
                ...prev,
                status: 'rejected',
                skill: undefined,
                attributeKey: undefined,
                baseTn: undefined,
            },
        },
    };
}
export function applyApprove(payload, actorId, opts) {
    const prev = payload.participants[actorId];
    if (!prev)
        return payload;
    const skill = opts?.skill ?? prev.proposedSkill ?? prev.skill;
    const attributeKey = opts?.attributeKey ?? prev.proposedAttributeKey ?? prev.attributeKey ?? 'wits';
    if (!skill)
        return payload;
    const baseTn = payload.mode === 'comparative'
        ? 0
        : opts?.baseTn != null
            ? Math.max(0, Math.floor(Number(opts.baseTn) || 0))
            : prev.baseTn != null
                ? Math.max(0, Math.floor(Number(prev.baseTn) || 0))
                : Math.max(0, Math.floor(Number(payload.baseTn) || 0));
    return {
        ...payload,
        lifecycle: 'rolling',
        participants: {
            ...payload.participants,
            [actorId]: {
                ...prev,
                status: 'approved',
                skill,
                attributeKey,
                baseTn,
            },
        },
    };
}
export function applyRollResult(payload, actorId, result) {
    const prev = payload.participants[actorId];
    if (!prev || prev.status !== 'approved')
        return payload;
    return {
        ...payload,
        participants: {
            ...payload.participants,
            [actorId]: {
                ...prev,
                status: 'rolled',
                ...result,
            },
        },
    };
}
export function approvedAssignment(payload, actorId) {
    const p = payload.participants[actorId];
    if (!p || (p.status !== 'approved' && p.status !== 'rolled'))
        return null;
    if (!p.skill || !p.attributeKey)
        return null;
    return {
        skill: p.skill,
        attributeKey: p.attributeKey,
        baseTn: payload.mode === 'comparative' ? 0 : Math.max(0, Math.floor(Number(p.baseTn ?? payload.baseTn) || 0)),
        taskDescription: payload.taskDescription,
        mode: payload.mode,
    };
}
/** Response the card has not folded in yet. */
export function isResponsePending(payload, actorId, response) {
    if (!response || response.requestId !== payload.requestId)
        return false;
    return (Number(response.at) || 0) > (Number(payload.participants[actorId]?.responseAt) || 0);
}
/** Apply one player response with the same rules the GM uses. Returns null when it does not apply. */
export function applyResponse(payload, actorId, response) {
    if (payload.lifecycle === 'completed' || payload.lifecycle === 'cancelled')
        return null;
    const current = payload.participants[actorId];
    if (response.action === 'decline')
        return applyDecline(payload, actorId);
    if (response.action === 'propose') {
        if (!response.skill || !response.attributeKey)
            return null;
        if (payload.perceptionCheck) {
            return applyPerceptionJoin(payload, actorId, response.attributeKey);
        }
        if (!canActorJoinRequest(payload, actorId) && current?.status !== 'rejected')
            return null;
        return applyProposal(payload, actorId, {
            skill: response.skill,
            attributeKey: response.attributeKey,
        });
    }
    if (response.action === 'rolled') {
        if (current?.status === 'approved') {
            return applyRollResult(payload, actorId, response.patch || {});
        }
        // The roll replaced the join response on the actor before the GM folded it in.
        if (payload.perceptionCheck && response.attributeKey) {
            const joined = applyPerceptionJoin(payload, actorId, response.attributeKey);
            return joined ? applyRollResult(joined, actorId, response.patch || {}) : null;
        }
        return null;
    }
    return null;
}
/**
 * Card with every pending player response folded in (the GM's stored payload
 * plus answers players wrote to their own actors). Each consumed response marks
 * its entry with `responseAt`, so persisting the result never re-applies it.
 */
export function mergePendingResponses(payload, responses) {
    let out = payload;
    for (const { actorId, response } of responses) {
        if (!response || !isResponsePending(out, actorId, response))
            continue;
        const applied = applyResponse(out, actorId, response);
        if (!applied?.participants[actorId])
            continue;
        out = {
            ...applied,
            participants: {
                ...applied.participants,
                [actorId]: { ...applied.participants[actorId], responseAt: Number(response.at) || 0 },
            },
        };
    }
    return out;
}
/** True when every active (non-declined) participant has finished or none remain. */
export function readyToFinalize(payload) {
    const entries = Object.values(payload.participants);
    const active = entries.filter((p) => p.status !== 'declined' && p.status !== 'rejected');
    if (!active.length)
        return true;
    return active.every((p) => p.status === 'rolled');
}
export function listJoinableActorIds(payload, allPcIds) {
    return allPcIds.filter((id) => canActorJoinRequest(payload, id));
}
export function proposalFingerprint(p) {
    const skill = p.proposedSkill ?? p.skill;
    const attr = p.proposedAttributeKey ?? p.attributeKey ?? '';
    const skillKey = !skill
        ? ''
        : skill.kind === 'specialization' || skill.kind === 'npc-situational'
            ? `${skill.kind}:${skill.id}`
            : skill.kind;
    return `${skillKey}|${attr}|${p.explanation || ''}`;
}
export function skillsMatch(a, b) {
    if (!a || !b)
        return false;
    return skillRefsEqual(a, b);
}
//# sourceMappingURL=skill-check-request-state.js.map