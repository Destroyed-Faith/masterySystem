import { beforeEach, describe, expect, it, vi } from 'vitest';

const roundStates = new Map<string, any>();

vi.mock('../src/combat/action-economy.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/combat/action-economy.js')>();
  return {
    ...actual,
    getActionEconomyActor: (a: any) => a,
    getRoundState: (actor: any, combat: any) => {
      const id = String(actor?.id ?? 'a');
      const combatId = String(combat?.id ?? '');
      const round = Math.max(1, Math.floor(Number(combat?.round ?? 1) || 1));
      const existing = roundStates.get(id);
      if (existing && String(existing.combatId ?? '') === combatId && existing.round === round) {
        return { ...existing };
      }
      const fresh = {
        combatId,
        round,
        turn: 0,
        isPC: true,
        movementActions: { total: 1, used: 0 },
        attackActions: { total: 1, used: 0 },
        reactionActions: { total: 1, used: 0 },
        moveBonusMeters: 0,
        usedPowerIdsThisRound: [],
        npcAttackUsesThisRound: {},
        stoneBonuses: { extraAttacks: 0, extraReactions: 0, extraMoveMeters: 0 },
        attackReflectionCombat: existing?.attackReflectionCombat,
      };
      roundStates.set(id, fresh);
      return fresh;
    },
    setRoundState: async (actor: any, state: any) => {
      roundStates.set(String(actor?.id ?? 'a'), { ...state });
    },
  };
});

import {
  attackReflectionUsesPerCombat,
  attackReflectionUsesRemaining,
  canSpendAttackReflectionUse,
  getAttackReflectionLedger,
  spendAttackReflectionUse,
} from '../src/combat/attack-reflection.js';
import { buildReflectionFormula } from '../src/combat/parry.js';
import { evaluateReactionEligibility } from '../src/combat/reaction-eligibility.js';
import { REACTION_TEMPLATES } from '../src/utils/powers/templates/reaction.js';
import { resolvePowerMechanicsById } from '../src/utils/power-mechanics.js';

beforeEach(() => {
  roundStates.clear();
  (globalThis as any).game = { combat: null };
  (globalThis as any).canvas = { tokens: { placeables: [] } };
  (globalThis as any).Hooks = { callAll: () => {} };
});

describe('attackReflectionUsesPerCombat', () => {
  it('matches Mastery Rank table', () => {
    expect(attackReflectionUsesPerCombat(1)).toBe(1);
    expect(attackReflectionUsesPerCombat(2)).toBe(1);
    expect(attackReflectionUsesPerCombat(3)).toBe(1);
    expect(attackReflectionUsesPerCombat(4)).toBe(2);
    expect(attackReflectionUsesPerCombat(8)).toBe(4);
  });
});

describe('reaction-parry-reflection template', () => {
  const tpl = REACTION_TEMPLATES.find((t) => t.templateId === 'reaction-parry-reflection')!;

  it('starts at MR 2 and does not scale with Power Level', () => {
    expect(tpl.minMasteryRank).toBe(2);
    const m1 = resolvePowerMechanicsById('reaction-parry-reflection', 1);
    const m16 = resolvePowerMechanicsById('reaction-parry-reflection', 16);
    expect(m1?.attackReflection).toBe(true);
    expect(m1?.damageRider).toBeUndefined();
    expect(m16?.damageRider).toBeUndefined();
    expect(m1).toEqual(m16);
  });
});

describe('buildReflectionFormula', () => {
  const attacker = {
    items: [{ type: 'weapon', system: { equipped: true, damage: '4d8' } }],
  };

  it('returns original payload without PL damage rider', () => {
    expect(buildReflectionFormula(0, attacker, '+5d8')).toBe('4d8');
    expect(buildReflectionFormula(9, attacker, '+1d8')).toBe('9');
    expect(buildReflectionFormula(0, attacker, '+2d8', { spell: true, powerDamageDice: 4 })).toBe('4d8');
  });
});

describe('Attack Reflection eligibility', () => {
  const reflection = {
    system: { templateId: 'reaction-parry-reflection', subfamily: 'parry' },
  };
  const ctxBase = {
    phase: 'defender' as const,
    hit: true,
    hasParryThisHit: true,
    parryDelivery: 'martial' as const,
    attackType: 'melee' as const,
  };

  it('requires full parry/counter delivery match', () => {
    expect(
      evaluateReactionEligibility(reflection, {
        ...ctxBase,
        spellFullyCountered: true,
        hasParryThisHit: false,
        parryDelivery: 'spell',
      }).shown,
    ).toBe(true);
    expect(
      evaluateReactionEligibility(reflection, {
        ...ctxBase,
        spellFullyCountered: false,
        hasParryThisHit: false,
      }).shown,
    ).toBe(false);
  });

  it('blocks spend when per-Combat uses are exhausted', () => {
    const combat = { id: 'c-reflect', round: 1 } as any;
    const actor = {
      id: 'def',
      type: 'character',
      system: { mastery: { rank: 2 } },
      getFlag: (_ns: string, key: string) =>
        key === 'roundState'
          ? {
              combatId: 'c-reflect',
              round: 1,
              attackReflectionCombat: { combatKey: 'c-reflect', spent: 1 },
            }
          : undefined,
      items: new Map(),
    };
    roundStates.set('def', {
      combatId: 'c-reflect',
      round: 1,
      attackReflectionCombat: { combatKey: 'c-reflect', spent: 1 },
    });
    const gate = evaluateReactionEligibility(reflection, {
      ...ctxBase,
      reactor: actor as any,
      combat,
    });
    expect(gate.shown).toBe(false);
    expect(gate.enabled).toBe(false);
    expect(attackReflectionUsesRemaining(actor, combat)).toBe(0);
    expect(canSpendAttackReflectionUse(actor, combat)).toBe(false);
  });
});

describe('spendAttackReflectionUse', () => {
  it('increments ledger within combat cap', async () => {
    const combat = { id: 'c2', round: 1 } as any;
    const actor = {
      id: 'pc',
      type: 'character',
      system: { mastery: { rank: 4 } },
      getFlag: () => roundStates.get('pc'),
      items: new Map(),
    };
    expect(attackReflectionUsesRemaining(actor, combat)).toBe(2);
    await spendAttackReflectionUse(actor, combat);
    expect(getAttackReflectionLedger(actor, combat).spent).toBe(1);
    await spendAttackReflectionUse(actor, combat);
    expect(getAttackReflectionLedger(actor, combat).spent).toBe(2);
    expect(canSpendAttackReflectionUse(actor, combat)).toBe(false);
  });
});