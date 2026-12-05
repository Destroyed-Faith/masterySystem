import { describe, it, expect, beforeAll, vi } from 'vitest';
import { SKILL_CHECK_REQUEST_SCHEMA } from '../src/chat/skill-check-request-state.js';

const FLAG = 'mastery-system';
const QUERY = 'mastery-system.skillCheckAction';

function makeMessage(payload: any) {
  const msg: any = {
    id: 'msg1',
    content: '',
    timestamp: 1,
    flags: { [FLAG]: { skillCheckRequest: payload } },
    update: vi.fn(async (data: any) => {
      if (data.content !== undefined) msg.content = data.content;
      if (data.timestamp !== undefined) msg.timestamp = data.timestamp;
      const next = data[`flags.${FLAG}.skillCheckRequest`] ?? data.flags?.[FLAG]?.skillCheckRequest;
      if (next) msg.flags[FLAG].skillCheckRequest = next;
      return msg;
    }),
  };
  return msg;
}

describe('Profession Check player relay (GM side)', () => {
  let message: any;
  const gmUser = { id: 'gm', name: 'GM', isGM: true };
  const player = { id: 'p1', name: 'Player', isGM: false };
  const actor = {
    id: 'a1',
    name: 'Hero',
    type: 'character',
    system: { specializations: [{ id: 'spec-tracking', name: 'Tracking', rank: 2 }] },
    testUserPermission: (u: any) => u.id === 'p1' || u.isGM,
  };

  beforeAll(async () => {
    message = makeMessage({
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
    });
    const g: any = globalThis as any;
    g.CONFIG = {};
    g.Hooks = { on: vi.fn(), once: vi.fn() };
    g.document = g.document ?? { addEventListener: vi.fn(), querySelectorAll: () => [] };
    g.ui = { notifications: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } };
    g.game = {
      ready: true,
      user: gmUser,
      users: { get: (id: string) => (id === 'p1' ? player : gmUser), activeGM: gmUser },
      actors: { get: (id: string) => (id === 'a1' ? actor : undefined), [Symbol.iterator]: function* () { yield actor; } },
      messages: { get: (id: string) => (id === 'msg1' ? message : undefined), [Symbol.iterator]: function* () { yield message; } },
      socket: { on: vi.fn(), emit: vi.fn() },
    };
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const mod = await import('../src/chat/skill-check-request.js');
    mod.registerSkillCheckRequestHandlers();
  });

  it('registers the GM query handler', () => {
    expect(typeof (globalThis as any).CONFIG.queries[QUERY]).toBe('function');
  });

  it('a player proposal writes the participant into the same card', async () => {
    const result = await (globalThis as any).CONFIG.queries[QUERY]({
      type: 'skillCheckRequestAction',
      requesterUserId: 'p1',
      messageId: 'msg1',
      requestId: 'req1',
      actorId: 'a1',
      action: 'propose',
      skill: { kind: 'specialization', id: 'spec-tracking' },
      attributeKey: 'wits',
    });
    expect(result).toMatchObject({ ok: true, action: 'propose' });
    expect(message.update).toHaveBeenCalledTimes(1);
    expect(message.flags[FLAG].skillCheckRequest.participants.a1.status).toBe('proposed');
    expect(message.content).toContain('Hero');
    expect(message.content).toContain('Pending approval');
  });

  it('rejects a proposal for a character the requester does not own', async () => {
    const result = await (globalThis as any).CONFIG.queries[QUERY]({
      requesterUserId: 'p2',
      messageId: 'msg1',
      requestId: 'req1',
      actorId: 'missing',
      action: 'propose',
      skill: { kind: 'specialization', id: 'spec-tracking' },
      attributeKey: 'wits',
    });
    expect(result.ok).toBe(false);
  });
});
