import { beforeEach, describe, expect, it } from 'vitest';
import { applyStoneRegenAllocation } from '../src/combat/action-economy.js';
import {
  clearColorlessRecovery,
  expireTemporaryColorlessSource,
  exhaustedRecoverableColorlessIds,
  listColorlessStones,
  syncColorlessStoneLedger,
} from '../src/stones/colorless-recovery.js';
import {
  addInitiativeColorlessStones,
  addInspiredColorlessStones,
  clearInspiredColorlessStones,
  getInspiredColorlessStones,
  spendTempColorlessStones,
} from '../src/stones/colorless-stones.js';
import {
  applyInspire,
  inspirePreparationOpen,
  inspireSpec,
  listInspireAlliesInRange,
} from '../src/stones/inspire.js';
import { STONE_POWERS } from '../src/stones/stone-powers.js';

const combat = { id: 'enc', round: 1, started: true, combatants: [] as any[] };

function makeActor(id: string) {
  const flags: Record<string, any> = {
    roundState: {
      combatId: 'enc',
      round: 1,
      isPC: true,
      movementActions: { total: 1, used: 0 },
      attackActions: { total: 1, used: 0 },
      reactionActions: { total: 1, used: 0 },
      moveBonusMeters: 0,
      stoneBonuses: {},
    },
    preparationPhase: {
      combatId: 'enc',
      round: 1,
      boost: 'applied',
      boostTier: 0,
      exchange: 'done',
      exchangeStones: 0,
      assignment: 'open',
    },
  };
  const system: any = {
    stonePools: {
      influence: { current: 20, max: 20, sealed: 0, sustained: 0, burned: 0 },
      colorless: { current: 0, max: 2, sealed: 0, bound: 0, sustained: 0, burned: 0 },
      might: { current: 0, max: 4, sustained: 0, sealed: 0, burned: 0 },
    },
    mastery: { rank: 3 },
  };
  const actor: any = {
    id,
    name: id,
    type: 'character',
    system,
    flags,
    token: { document: { actorLink: true } },
    getFlag: (_scope: string, key: string) => flags[key],
    setFlag: async (_scope: string, key: string, value: unknown) => {
      flags[key] = value;
    },
    unsetFlag: async (_scope: string, key: string) => {
      delete flags[key];
    },
    update: async (patch: Record<string, number>) => {
      for (const [path, value] of Object.entries(patch)) {
        const match = path.match(/^system\.stonePools\.(\w+)\.current$/);
        if (match?.[1] && system.stonePools[match[1]]) system.stonePools[match[1]].current = value;
      }
    },
  };
  return actor;
}

beforeEach(() => {
  (globalThis as any).game = {
    combat,
    user: { isGM: true },
    actors: { get: () => undefined },
  };
  (globalThis as any).canvas = { tokens: { placeables: [] } };
  (globalThis as any).Hooks = { callAll: () => undefined };
  (globalThis as any).ui = { notifications: { info: () => undefined, warn: () => undefined, error: () => undefined } };
});

describe('Inspire Stone Ability', () => {
  it('publishes tiers 1/2/4/8 stones at 8/16/24/32 m', () => {
    expect([1, 2, 3, 4].map((tier) => inspireSpec(tier))).toEqual([
      { amount: 1, rangeM: 8 },
      { amount: 2, rangeM: 16 },
      { amount: 4, rangeM: 24 },
      { amount: 8, rangeM: 32 },
    ]);
    const power = STONE_POWERS['influence.inspire'];
    expect(power.name).toBe('Inspire');
    expect(power.oncePerCombat).toBeFalsy();
    expect(power.tiers.map((t) => t.value)).toEqual([1, 2, 4, 8]);
  });

  it('refuses activation outside Preparation', async () => {
    const donor = makeActor('donor');
    const ally = makeActor('ally');
    donor.flags.preparationPhase.assignment = 'confirmed';
    (globalThis as any).game.actors = {
      get: (id: string) => (id === 'ally' ? ally : id === 'donor' ? donor : undefined),
      [Symbol.iterator]: function* () {
        yield donor;
        yield ally;
      },
    };
    expect(inspirePreparationOpen(donor, combat)).toBe(false);
    const closed = await applyInspire({ actor: donor, tier: 1, combat });
    expect(closed.ok).toBe(false);
    expect(closed.reason).toBe('preparation');
    expect(getInspiredColorlessStones(ally)).toBe(0);
  });

  it('grants Ready Inspired Colorless to an in-range ally once per Round', async () => {
    const donor = makeActor('donor');
    const ally = makeActor('ally');
    (globalThis as any).game.actors = {
      get: (id: string) => (id === 'ally' ? ally : id === 'donor' ? donor : undefined),
      [Symbol.iterator]: function* () {
        yield donor;
        yield ally;
      },
    };
    expect(listInspireAlliesInRange(donor, 8).map((a) => a.id)).toContain('ally');

    const first = await applyInspire({ actor: donor, tier: 2, combat });
    expect(first.ok).toBe(true);
    expect(first.granted).toBe(2);
    expect(getInspiredColorlessStones(ally)).toBe(2);

    const againSameTier = await applyInspire({ actor: donor, tier: 2, combat });
    expect(againSameTier.ok).toBe(true);
    expect(againSameTier.granted).toBe(0);
    expect(getInspiredColorlessStones(ally)).toBe(2);

    const raised = await applyInspire({ actor: donor, tier: 3, combat });
    expect(raised.ok).toBe(true);
    expect(raised.granted).toBe(2);
    expect(getInspiredColorlessStones(ally)).toBe(4);
  });

  it('clears Inspired stones and Inspire round state at combat end', async () => {
    const donor = makeActor('donor-clear');
    const ally = makeActor('ally-clear');
    (globalThis as any).game.actors = {
      get: (id: string) => (id === ally.id ? ally : id === donor.id ? donor : undefined),
      [Symbol.iterator]: function* () {
        yield donor;
        yield ally;
      },
    };
    await applyInspire({ actor: donor, tier: 1, combat });
    expect(getInspiredColorlessStones(ally)).toBe(1);
    await clearInspiredColorlessStones(ally);
    await clearColorlessRecovery(donor);
    expect(getInspiredColorlessStones(ally)).toBe(0);
    expect(donor.getFlag('mastery-system', 'inspireGrantedThisRound')).toBeUndefined();
  });
});

describe('Round-End Colorless Recovery (A1)', () => {
  it('shares Recovery points: Attribute = 1, Colorless = 2', async () => {
    const actor = makeActor('shared');
    actor.system.stonePools.colorless.max = 2;
    actor.system.stonePools.colorless.current = 0;
    const stones = await syncColorlessStoneLedger(actor);
    await applyStoneRegenAllocation(actor, {
      might: 1,
      colorlessIds: stones.map((row) => row.id),
      recoveryLimit: 3,
    });
    expect(actor.system.stonePools.might.current).toBe(1);
    expect(actor.system.stonePools.colorless.current).toBe(1);

    const over = makeActor('over');
    over.system.stonePools.colorless.max = 2;
    over.system.stonePools.colorless.current = 0;
    const overStones = await syncColorlessStoneLedger(over);
    await applyStoneRegenAllocation(over, {
      might: 3,
      colorlessIds: overStones.map((row) => row.id),
      recoveryLimit: 3,
    });
    expect(over.system.stonePools.might.current).toBe(3);
    expect(over.system.stonePools.colorless.current).toBe(0);
  });

  it('recovers Exhausted permanent Colorless without designation', async () => {
    const actor = makeActor('nodesig');
    actor.system.stonePools.colorless.max = 2;
    actor.system.stonePools.colorless.current = 0;
    const stones = await syncColorlessStoneLedger(actor);
    expect(exhaustedRecoverableColorlessIds(actor)).toEqual(stones.map((row) => row.id));
    await applyStoneRegenAllocation(actor, {
      colorlessIds: [stones[0]!.id],
      recoveryLimit: 2,
    });
    expect(actor.system.stonePools.colorless.current).toBe(1);
    expect(listColorlessStones(actor).find((row) => row.id === stones[0]!.id)?.state).toBe('ready');
  });

  it('does not recover Inspired or Bound Colorless Stones', async () => {
    const inspired = makeActor('inspired');
    inspired.system.stonePools.colorless = { current: 0, max: 0, sealed: 0, bound: 0, sustained: 0, burned: 0 };
    await addInspiredColorlessStones(inspired, 2);
    await syncColorlessStoneLedger(inspired);
    expect(listColorlessStones(inspired).filter((row) => row.source === 'inspired')).toHaveLength(2);
    expect(exhaustedRecoverableColorlessIds(inspired)).toEqual([]);
    await applyStoneRegenAllocation(inspired, {
      colorlessIds: listColorlessStones(inspired).map((row) => row.id),
      recoveryLimit: 4,
    });
    expect(getInspiredColorlessStones(inspired)).toBe(2);

    // Bound Stones have left the pool: no ledger row, nothing to recover.
    const bound = makeActor('bound');
    bound.system.stonePools.colorless = { current: 0, max: 2, sealed: 0, bound: 1, sustained: 0, burned: 0 };
    const boundRows = await syncColorlessStoneLedger(bound);
    const permanentRows = boundRows.filter((row) => row.source === 'permanent');
    expect(permanentRows).toHaveLength(1);
    expect(permanentRows[0]?.state).toBe('exhausted');
    await applyStoneRegenAllocation(bound, { colorlessIds: [permanentRows[0]!.id], recoveryLimit: 3 });
    expect(bound.system.stonePools.colorless.current).toBe(1);
  });

  it('drops temporary Absorption when its source ends', async () => {
    const actor = makeActor('temp');
    actor.system.stonePools.colorless.max = 0;
    await actor.setFlag('mastery-system', 'tempColorlessStones', 1);
    await actor.setFlag('mastery-system', 'absorptionReadyStones', 1);
    const stones = await syncColorlessStoneLedger(actor);
    const absorption = stones.find((row) => row.source === 'absorption');
    expect(absorption?.state).toBe('ready');
    await expireTemporaryColorlessSource(actor, 'absorption');
    expect(listColorlessStones(actor).some((row) => row.id === absorption!.id)).toBe(false);
  });

  it('recovers Exhausted Initiative Colorless for 2 points', async () => {
    const actor = makeActor('init');
    actor.system.stonePools.colorless.max = 0;
    await addInitiativeColorlessStones(actor, 1);
    await spendTempColorlessStones(actor, 1);
    const after = await syncColorlessStoneLedger(actor);
    const initiative = after.find((row) => row.source === 'initiative');
    expect(initiative?.state).toBe('exhausted');
    await applyStoneRegenAllocation(actor, {
      colorlessIds: [initiative!.id],
      recoveryLimit: 2,
    });
    expect(listColorlessStones(actor).find((row) => row.id === initiative!.id)?.state).toBe('ready');
  });
});
