import { describe, it, expect, beforeAll, vi } from 'vitest';
import {
  PERCEPTION_SKILL_REF,
  SKILL_CHECK_REQUEST_SCHEMA,
  applyApprove,
  applyPerceptionJoin,
  applyReject,
  isResponsePending,
  mergePendingResponses,
  type ProfessionCheckResponse,
  type SkillCheckRequestPayload,
} from '../src/chat/skill-check-request-state.js';

const FLAG = 'mastery-system';

function basePayload(): SkillCheckRequestPayload {
  return {
    schema: SKILL_CHECK_REQUEST_SCHEMA,
    requestId: 'req1',
    lifecycle: 'open',
    title: 'Profession Check',
    taskDescription: 'Follow the tracks',
    note: '',
    mode: 'standard',
    baseTn: 12,
    showTn: true,
    invitedActorIds: ['a1'],
    participants: {},
    createdBy: 'gm',
  };
}

const propose = (at: number): ProfessionCheckResponse => ({
  requestId: 'req1',
  messageId: 'msg1',
  action: 'propose',
  skill: { kind: 'specialization', id: 'spec-tracking' },
  attributeKey: 'wits',
  at,
});

describe('Profession Check player responses (merge rules)', () => {
  it('shows a pending proposal without any card write', () => {
    const merged = mergePendingResponses(basePayload(), [{ actorId: 'a1', response: propose(100) }]);
    expect(merged.participants.a1.status).toBe('proposed');
    expect(merged.participants.a1.responseAt).toBe(100);
  });

  it('a GM decision on a folded response is not undone by the same response', () => {
    const folded = mergePendingResponses(basePayload(), [{ actorId: 'a1', response: propose(100) }]);
    const rejected = applyReject(folded, 'a1');
    expect(isResponsePending(rejected, 'a1', propose(100))).toBe(false);
    const view = mergePendingResponses(rejected, [{ actorId: 'a1', response: propose(100) }]);
    expect(view.participants.a1.status).toBe('rejected');
  });

  it('GM Modify skill is not overwritten by the original propose', () => {
    const folded = mergePendingResponses(basePayload(), [
      {
        actorId: 'a1',
        response: {
          ...propose(100),
          skill: { kind: 'untrained' },
          attributeKey: 'might',
        },
      },
    ]);
    expect(folded.participants.a1.proposedSkill).toEqual({ kind: 'untrained' });
    const modified = applyApprove(folded, 'a1', {
      skill: { kind: 'specialization', id: 'physical:tracking' },
      attributeKey: 'wits',
      baseTn: 16,
    });
    expect(modified.participants.a1).toMatchObject({
      status: 'approved',
      skill: { kind: 'specialization', id: 'physical:tracking' },
      attributeKey: 'wits',
      baseTn: 16,
    });
    const view = mergePendingResponses(modified, [
      {
        actorId: 'a1',
        response: {
          ...propose(100),
          skill: { kind: 'untrained' },
          attributeKey: 'might',
        },
      },
    ]);
    expect(view.participants.a1.skill).toEqual({ kind: 'specialization', id: 'physical:tracking' });
    expect(view.participants.a1.status).toBe('approved');
    // Even a newer propose must not undo an approved Modify.
    const newerPropose = mergePendingResponses(modified, [
      {
        actorId: 'a1',
        response: {
          ...propose(Date.now() + 10_000),
          skill: { kind: 'untrained' },
          attributeKey: 'might',
        },
      },
    ]);
    expect(newerPropose.participants.a1.skill).toEqual({
      kind: 'specialization',
      id: 'physical:tracking',
    });
    expect(newerPropose.participants.a1.status).toBe('approved');
  });

  it('a revised proposal after a rejection shows again', () => {
    const folded = mergePendingResponses(basePayload(), [{ actorId: 'a1', response: propose(100) }]);
    const rejected = applyReject(folded, 'a1');
    const view = mergePendingResponses(rejected, [{ actorId: 'a1', response: propose(200) }]);
    expect(view.participants.a1.status).toBe('proposed');
  });

  it('a roll response applies only after approval', () => {
    const roll: ProfessionCheckResponse = {
      requestId: 'req1',
      messageId: 'msg1',
      action: 'rolled',
      patch: { rollTotal: 17, finalTn: 12, success: true },
      at: 300,
    };
    const proposed = mergePendingResponses(basePayload(), [{ actorId: 'a1', response: propose(100) }]);
    expect(mergePendingResponses(proposed, [{ actorId: 'a1', response: roll }]).participants.a1.status).toBe(
      'proposed',
    );
    const approved = applyApprove(proposed, 'a1');
    const rolled = mergePendingResponses(approved, [{ actorId: 'a1', response: roll }]);
    expect(rolled.participants.a1).toMatchObject({ status: 'rolled', rollTotal: 17, success: true });
  });

  it('ignores responses for other requests and uninvited actors', () => {
    const other = { ...propose(100), requestId: 'other' };
    expect(mergePendingResponses(basePayload(), [{ actorId: 'a1', response: other }]).participants).toEqual({});
    expect(mergePendingResponses(basePayload(), [{ actorId: 'a2', response: propose(100) }]).participants).toEqual({});
  });
});

describe('Legacy Detection flag is a normal Profession Check proposal', () => {
  const legacyDetectionPayload = (): SkillCheckRequestPayload => ({
    ...basePayload(),
    title: 'Notice the ambush',
    perceptionCheck: true,
  });
  const joinWoodcutter = (attributeKey: string, at: number): ProfessionCheckResponse => ({
    requestId: 'req1',
    messageId: 'msg1',
    action: 'propose',
    skill: { kind: 'specialization', id: 'spec-tracking' },
    attributeKey,
    at,
  });

  it('legacy Detection cards stay pending until GM approval (no auto-approve)', () => {
    const view = mergePendingResponses(legacyDetectionPayload(), [
      { actorId: 'a1', response: joinWoodcutter('intellect', 100) },
    ]);
    expect(view.participants.a1).toMatchObject({
      status: 'proposed',
      proposedSkill: { kind: 'specialization', id: 'spec-tracking' },
      proposedAttributeKey: 'intellect',
    });
  });

  it('applyPerceptionJoin only proposes and keeps the chosen Profession', () => {
    const next = applyPerceptionJoin(
      legacyDetectionPayload(),
      'a1',
      'intellect',
      { kind: 'specialization', id: 'woodcutter' },
    );
    expect(next?.participants.a1).toMatchObject({
      status: 'proposed',
      proposedSkill: { kind: 'specialization', id: 'woodcutter' },
      proposedAttributeKey: 'intellect',
    });
  });

  it('legacy Perception skill refs normalize to Untrained proposals', () => {
    const next = applyPerceptionJoin(legacyDetectionPayload(), 'a1', 'wits', PERCEPTION_SKILL_REF);
    expect(next?.participants.a1).toMatchObject({
      status: 'proposed',
      proposedSkill: { kind: 'untrained' },
      proposedAttributeKey: 'wits',
    });
  });

  it('rolls still require approval even on legacy Detection cards', () => {
    const roll: ProfessionCheckResponse = {
      ...joinWoodcutter('wits', 200),
      action: 'rolled',
      patch: { rollTotal: 19, finalTn: 12, success: true },
    };
    const view = mergePendingResponses(legacyDetectionPayload(), [{ actorId: 'a1', response: roll }]);
    expect(view.participants).toEqual({});
    const proposed = mergePendingResponses(legacyDetectionPayload(), [
      { actorId: 'a1', response: joinWoodcutter('wits', 100) },
    ]);
    const approved = applyApprove(proposed, 'a1');
    const rolled = mergePendingResponses(approved, [{ actorId: 'a1', response: roll }]);
    expect(rolled.participants.a1).toMatchObject({ status: 'rolled', rollTotal: 19, success: true });
  });
});

describe('Profession Check player responses (Foundry wiring)', () => {
  let message: any;
  let actor: any;
  let hooks: Record<string, Function[]>;

  beforeAll(async () => {
    message = {
      id: 'msg1',
      content: '',
      timestamp: 1,
      flags: { [FLAG]: { skillCheckRequest: basePayload() } },
      update: vi.fn(async (data: any) => {
        if (data.content !== undefined) message.content = data.content;
        const next = data[`flags.${FLAG}.skillCheckRequest`];
        if (next) message.flags[FLAG].skillCheckRequest = next;
        return message;
      }),
    };
    actor = {
      id: 'a1',
      name: 'Hero',
      type: 'character',
      flags: {},
      system: { specializations: [{ id: 'spec-tracking', name: 'Tracking', rank: 2 }] },
      testUserPermission: (u: any) => u.id === 'p1' || u.isGM,
      update: vi.fn(async (data: any) => {
        const changed: any = {};
        for (const [path, value] of Object.entries(data)) {
          const parts = path.split('.');
          let target = actor as any;
          let diff = changed;
          parts.forEach((k, i) => {
            if (i === parts.length - 1) {
              target[k] = value;
              diff[k] = value;
            } else {
              target = target[k] ??= {};
              diff = diff[k] ??= {};
            }
          });
        }
        for (const fn of hooks.updateActor ?? []) fn(actor, changed, {}, 'p1');
        return actor;
      }),
    };
    hooks = {};
    const gmUser = { id: 'gm', name: 'GM', isGM: true, active: true };
    const g: any = globalThis as any;
    g.Hooks = {
      on: (name: string, fn: Function) => (hooks[name] ??= []).push(fn),
      once: vi.fn(),
    };
    g.document = { addEventListener: vi.fn(), querySelectorAll: () => [] };
    g.ui = { notifications: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } };
    g.game = {
      ready: true,
      user: gmUser,
      users: { get: () => gmUser, activeGM: gmUser, [Symbol.iterator]: function* () { yield gmUser; } },
      actors: { get: (id: string) => (id === 'a1' ? actor : undefined), [Symbol.iterator]: function* () { yield actor; } },
      messages: { get: (id: string) => (id === 'msg1' ? message : undefined), [Symbol.iterator]: function* () { yield message; } },
    };
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const mod = await import('../src/chat/skill-check-request.js');
    mod.registerSkillCheckRequestHandlers();
  });

  it('a response on the player actor shows on the card and the GM folds it in', async () => {
    await actor.update({
      [`flags.${FLAG}.professionCheckResponses.req1`]: propose(Date.now()),
    });
    const mod = await import('../src/chat/skill-check-request.js');
    expect(mod.effectiveSkillCheckRequest(message)?.participants.a1?.status).toBe('proposed');
    await vi.waitFor(() => expect(message.update).toHaveBeenCalled());
    const stored = message.flags[FLAG].skillCheckRequest;
    expect(stored.participants.a1.status).toBe('proposed');
    expect(message.content).toContain('Pending approval');
  });
});
