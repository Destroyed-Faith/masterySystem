import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFENSIVE_STONE_KEYS,
  clearCombatStoneTurnBonusesForActor,
  resetRoundState,
  setRoundState,
  snapshotDefensiveStones,
} from '../src/combat/action-economy';
import { applyDefensiveMitigation } from '../src/combat/damage-mitigation';
import { getTargetSpellResistance } from '../src/combat/target-defenses';

function flagActor(id: string) {
  const flags: Record<string, any> = {};
  return {
    id,
    name: id,
    type: 'character',
    system: { combat: { armorTotal: 4, evade: 10, damageReductionPct: 0 } },
    getFlag(_s: string, key: string) {
      return flags[key];
    },
    setFlag: async (_s: string, key: string, value: unknown) => {
      flags[key] = value;
    },
    unsetFlag: async (_s: string, key: string) => {
      delete flags[key];
    },
  };
}

function roundOne(stoneBonuses: Record<string, number>) {
  return {
    combatId: 'c1',
    round: 1,
    turn: 0,
    isPC: true,
    movementActions: { total: 1, used: 0 },
    attackActions: { total: 1, used: 0 },
    reactionActions: { total: 1, used: 0 },
    moveBonusMeters: 0,
    usedPowerIdsThisRound: [],
    npcAttackUsesThisRound: {},
    stoneBonuses: { extraAttacks: 0, extraReactions: 0, extraMoveMeters: 0, ...stoneBonuses },
  };
}

describe('Defensive stone duration — until Round End', () => {
  beforeEach(() => {
    vi.stubGlobal('game', { combat: null });
    vi.stubGlobal('canvas', { tokens: { placeables: [] } });
    vi.stubGlobal('Hooks', { callAll: () => undefined });
  });

  it('keeps Armor / Evade / Parry / DR / Ward / Spell Resistance after spotlight end', async () => {
    const defender = flagActor('def');
    const combat = { id: 'c1', round: 1, turn: 0 } as any;
    await setRoundState(
      defender as any,
      roundOne({
        tempArmor: 8,
        evadeBonus: 16,
        tempParryPool: 4,
        damageReductionBoostPct: 20,
        spellResistanceBonus: 8,
        incomingSpecialReduction: 4,
        tempWard: 2,
        damageBonus: 3,
      }),
    );

    await clearCombatStoneTurnBonusesForActor(defender as any, combat);

    const mid = defender.getFlag('mastery-system', 'roundState') as any;
    expect(snapshotDefensiveStones(mid.stoneBonuses)).toEqual({
      tempArmor: 8,
      evadeBonus: 16,
      tempParryPool: 4,
      damageReductionBoostPct: 20,
      spellResistanceBonus: 8,
      incomingSpecialReduction: 4,
      tempWard: 2,
    });
    expect(mid.stoneBonuses.damageBonus).toBe(0);
    expect(getTargetSpellResistance(defender as any)).toBe(8);
    const duringEnemyHit = applyDefensiveMitigation({
      rawDamage: 20,
      armorTotal: 4 + Number(mid.stoneBonuses.tempArmor || 0),
      damageReductionPct: Number(mid.stoneBonuses.damageReductionBoostPct || 0),
    });
    // 20 − 12 Armor = 8 → ceil(8 × 0.80) = ceil(6.4) = 7
    expect(duringEnemyHit.mitigatedDamage).toBe(7);
  });

  it('drops every defensive stone at Round End, not at the next own turn', async () => {
    const defender = flagActor('def-round');
    const combat = { id: 'c1', round: 1, turn: 0 } as any;
    await setRoundState(
      defender as any,
      roundOne({
        tempArmor: 8,
        evadeBonus: 16,
        tempParryPool: 4,
        damageReductionBoostPct: 20,
        spellResistanceBonus: 8,
        incomingSpecialReduction: 4,
        tempWard: 4,
        tempDamageNegation: 2,
      }),
    );
    await clearCombatStoneTurnBonusesForActor(defender as any, combat);
    await resetRoundState(defender as any, { getFlag: () => undefined } as any, { ...combat, round: 2 } as any);

    const next = defender.getFlag('mastery-system', 'roundState') as any;
    for (const key of DEFENSIVE_STONE_KEYS) expect(next.stoneBonuses[key] ?? 0).toBe(0);
    expect(next.stoneBonuses.tempDamageNegation ?? 0).toBe(0);
  });

  it('a second reset in the same new Round keeps what was bought for it', async () => {
    const defender = flagActor('def-twice');
    const combat = { id: 'c1', round: 2, turn: 0 } as any;
    await resetRoundState(defender as any, { getFlag: () => undefined } as any, combat);
    const bought = defender.getFlag('mastery-system', 'roundState') as any;
    bought.stoneBonuses.tempWard = 8;
    bought.stoneBonuses.incomingSpecialReduction = 8;
    await setRoundState(defender as any, bought);

    await resetRoundState(defender as any, { getFlag: () => undefined } as any, combat);
    const after = defender.getFlag('mastery-system', 'roundState') as any;
    expect(after.stoneBonuses.tempWard).toBe(8);
    expect(after.stoneBonuses.incomingSpecialReduction).toBe(8);
  });
});
