import { beforeEach, describe, expect, it } from 'vitest';
import { applyStoneRegenAllocation } from '../src/combat/action-economy.js';
import {
  addInitiativeColorlessStones,
  getExhaustedInitiativeColorlessStones,
  getInitiativeColorlessStones,
  spendTempColorlessStones,
} from '../src/stones/colorless-stones.js';
import {
  STONE_RECOVERY_COST_COLORLESS,
  colorlessRecoveryPointsSpent,
} from '../src/stones/stone-recovery.js';
import {
  exhaustedRecoverableColorlessIds,
  syncColorlessStoneLedger,
} from '../src/stones/colorless-recovery.js';

function mockRegenActor(stonePools: Record<string, any>) {
  const own: Record<string, unknown> = {};
  const updates: Record<string, number> = {};
  const actor = {
    type: 'character',
    system: { stonePools },
    updates,
    getFlag: (_scope: string, key: string) => own[key],
    setFlag: async (_scope: string, key: string, value: unknown) => {
      own[key] = value;
    },
    unsetFlag: async (_scope: string, key: string) => {
      delete own[key];
    },
    update: async (u: Record<string, number>) => {
      Object.assign(updates, u);
      for (const [path, value] of Object.entries(u)) {
        const m = path.match(/^system\.stonePools\.(\w+)\.current$/);
        if (m && stonePools[m[1]]) stonePools[m[1]].current = value;
      }
    },
  };
  return actor;
}

describe('applyStoneRegenAllocation', () => {
  beforeEach(() => {
    (globalThis as any).game = { actors: { get: () => undefined }, combat: null };
    (globalThis as any).canvas = {};
  });

  it('puts chosen stones back only into the selected pools', async () => {
    const actor = mockRegenActor({
      might: { current: 0, max: 4, sustained: 0 },
      agility: { current: 1, max: 2, sustained: 0 },
      vitality: { current: 0, max: 3, sustained: 0 },
    });
    await applyStoneRegenAllocation(actor as unknown as Actor, { might: 2, agility: 1 });
    expect(actor.updates['system.stonePools.might.current']).toBe(2);
    expect(actor.updates['system.stonePools.agility.current']).toBe(2);
    expect(actor.updates['system.stonePools.vitality.current']).toBeUndefined();
  });

  it('restores Exhausted Permanent Colorless Stones at 2 Recovery points each', async () => {
    const actor = mockRegenActor({
      might: { current: 0, max: 4, sustained: 0 },
      colorless: { current: 0, max: 2, sustained: 0 },
    });
    await syncColorlessStoneLedger(actor);
    const ids = exhaustedRecoverableColorlessIds(actor);
    expect(ids.length).toBe(2);
    await applyStoneRegenAllocation(actor as unknown as Actor, {
      colorlessIds: ids.slice(0, 1),
      recoveryLimit: 2,
    } as any);
    expect(actor.updates['system.stonePools.colorless.current']).toBe(1);
  });

  it('cannot restore a Colorless Stone when fewer than 2 Recovery points remain', async () => {
    const actor = mockRegenActor({
      might: { current: 0, max: 4, sustained: 0 },
      colorless: { current: 0, max: 2, sustained: 0 },
    });
    await syncColorlessStoneLedger(actor);
    const ids = exhaustedRecoverableColorlessIds(actor);
    await applyStoneRegenAllocation(actor as unknown as Actor, {
      might: 1,
      colorlessIds: ids,
      recoveryLimit: 1,
    } as any);
    expect(actor.updates['system.stonePools.might.current']).toBe(1);
    expect(actor.updates['system.stonePools.colorless.current']).toBeUndefined();
  });

  it('Attribute Stones leave enough points for at most floor(remaining/2) Colorless', async () => {
    const actor = mockRegenActor({
      might: { current: 0, max: 4, sustained: 0 },
      colorless: { current: 0, max: 2, sustained: 0 },
    });
    await syncColorlessStoneLedger(actor);
    const ids = exhaustedRecoverableColorlessIds(actor);
    // MR 3: spend 1 Attribute + 1 Colorless (2 pts) = 3 points.
    await applyStoneRegenAllocation(actor as unknown as Actor, {
      might: 1,
      colorlessIds: ids,
      recoveryLimit: 3,
    } as any);
    expect(actor.updates['system.stonePools.might.current']).toBe(1);
    expect(actor.updates['system.stonePools.colorless.current']).toBe(1);
  });

  it('returns Exhausted Initiative Colorless Stones through Round-End Recovery', async () => {
    const actor = mockRegenActor({
      colorless: { current: 0, max: 0, sustained: 0 },
    });
    await addInitiativeColorlessStones(actor, 2);
    await spendTempColorlessStones(actor, 2);
    await syncColorlessStoneLedger(actor);
    const ids = exhaustedRecoverableColorlessIds(actor).filter((id) => id.startsWith('initiative:'));
    expect(ids.length).toBe(2);
    await applyStoneRegenAllocation(actor as unknown as Actor, {
      colorlessIds: ids.slice(0, 1),
      recoveryLimit: 2,
    } as any);
    expect(getInitiativeColorlessStones(actor)).toBe(1);
    expect(getExhaustedInitiativeColorlessStones(actor)).toBe(1);
  });

  it('does not exceed pool max minus sustained', async () => {
    const actor = mockRegenActor({
      might: { current: 1, max: 3, sustained: 1 },
    });
    await applyStoneRegenAllocation(actor as unknown as Actor, { might: 5 });
    expect(actor.updates['system.stonePools.might.current']).toBe(2);
  });
});

describe('colorless recovery point costs', () => {
  it('charges 2 Recovery points per Colorless Stone', () => {
    expect(STONE_RECOVERY_COST_COLORLESS).toBe(2);
    expect(colorlessRecoveryPointsSpent(0)).toBe(0);
    expect(colorlessRecoveryPointsSpent(1)).toBe(2);
    expect(colorlessRecoveryPointsSpent(3)).toBe(6);
  });
});
