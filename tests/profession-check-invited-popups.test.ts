import { describe, it, expect, beforeAll, vi } from 'vitest';
import {
  SKILL_CHECK_REQUEST_SCHEMA,
  applyApprove,
  applyProposal,
  type SkillCheckRequestPayload,
} from '../src/chat/skill-check-request-state.js';

const FLAG = 'mastery-system';

function payload(over: Partial<SkillCheckRequestPayload> = {}): SkillCheckRequestPayload {
  return {
    schema: SKILL_CHECK_REQUEST_SCHEMA,
    requestId: 'req-invite',
    lifecycle: 'open',
    title: 'Profession Check',
    taskDescription: 'Climb the wall',
    note: '',
    mode: 'standard',
    baseTn: 12,
    showTn: true,
    invitedActorIds: ['a1'],
    participants: {},
    createdBy: 'gm',
    ...over,
  };
}

describe('Profession Check popups for invited characters', () => {
  let hooks: Record<string, Function[]>;
  const dialogs: string[] = [];

  beforeAll(async () => {
    hooks = {};
    const player = { id: 'p1', name: 'Player', isGM: false, active: true, character: null };
    const hero = {
      id: 'a1',
      name: 'Hero',
      type: 'character',
      flags: {},
      system: { specializations: [{ id: 'spec-climb', name: 'Climbing', rank: 2 }] },
      testUserPermission: (u: any) => u.id === 'p1',
      update: vi.fn(),
    };
    const other = { ...hero, id: 'a2', name: 'Other', testUserPermission: () => false };
    const g: any = globalThis as any;
    g.Hooks = { on: (name: string, fn: Function) => (hooks[name] ??= []).push(fn), once: vi.fn() };
    g.document = { addEventListener: vi.fn(), querySelectorAll: () => [] };
    g.ui = { notifications: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } };
    g.Dialog = class {
      constructor(public data: any) {}
      render() {
        dialogs.push(String(this.data.title));
        return this;
      }
    };
    g.game = {
      ready: true,
      user: player,
      users: { get: () => player, activeGM: null, [Symbol.iterator]: function* () { yield player; } },
      actors: {
        get: (id: string) => (id === 'a1' ? hero : id === 'a2' ? other : undefined),
        [Symbol.iterator]: function* () { yield hero; yield other; },
      },
      messages: { get: () => undefined, [Symbol.iterator]: function* () {} },
    };
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const mod = await import('../src/chat/skill-check-request.js');
    mod.registerSkillCheckRequestHandlers();
  });

  const fire = (name: string, message: any) => {
    for (const fn of hooks[name] ?? []) fn(message, {}, {}, 'gm');
  };
  const msg = (id: string, p: SkillCheckRequestPayload) => ({
    id,
    content: '',
    flags: { [FLAG]: { skillCheckRequest: p } },
  });

  it('opens the proposal popup once for the invited character', () => {
    dialogs.length = 0;
    const m = msg('m1', payload());
    fire('createChatMessage', m);
    fire('updateChatMessage', m);
    expect(dialogs).toEqual(['Propose approach']);
  });

  it('does not open anything for an open request or a character the player does not own', () => {
    dialogs.length = 0;
    fire('createChatMessage', msg('m2', payload({ requestId: 'req-open', invitedActorIds: [] })));
    fire('createChatMessage', msg('m3', payload({ requestId: 'req-other', invitedActorIds: ['a2'] })));
    expect(dialogs).toEqual([]);
  });

  it('opens the roll popup once after the GM approves', () => {
    dialogs.length = 0;
    const proposed = applyProposal(payload({ requestId: 'req-roll' }), 'a1', {
      skill: { kind: 'specialization', id: 'spec-climb' },
      attributeKey: 'might',
    });
    const approved = applyApprove(proposed, 'a1')!;
    const m = msg('m4', approved);
    fire('updateChatMessage', m);
    fire('updateChatMessage', m);
    expect(dialogs).toEqual(['Roll Profession Check']);
  });
});
