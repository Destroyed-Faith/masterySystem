/**
 * Temp HP pools: no per-round stacking, no silent loss, separate deduction.
 */
import { describe, it, expect } from 'vitest';
import {
  MANUAL_TEMP_HP_KEY,
  STONE_TEMP_HP_KEY,
  describeTempHPSources,
  getTempHPSources,
  grantReactionInstanceTempHP,
  grantStoneTempHP,
  previewTempHPConsumption,
  reconcileTempHPSources,
  removeTempHPSource,
  rewriteDirectTempHPWrite,
  sumTempHPSources,
  upsertTempHPSource,
  type TempHPSource,
} from '../src/combat/passive-triggers';
import { refreshActiveBuffTempHPAtPreparation } from '../src/combat/active-buff-lifecycle';

function mergeDotPath(target: any, path: string, value: unknown): void {
  const parts = path.split('.');
  let cur = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const seg = parts[i];
    if (cur[seg] == null || typeof cur[seg] !== 'object') cur[seg] = {};
    cur = cur[seg];
  }
  const last = parts[parts.length - 1];
  if (last.startsWith('-=')) delete cur[last.substring(2)];
  else cur[last] = value;
}

function makeBuff(id: string, tempHP: number): any {
  const effect: any = {
    id,
    name: 'Active Buff: Temporary HP',
    disabled: false,
    flags: {
      'mastery-system': {
        activeBuff: true,
        powerName: 'Active Buff: Temporary HP',
        powerTemplateId: 'ab-temp-hp',
        mechanics: { applyWhen: 'activeBuff-active', tempHP },
      },
    },
  };
  effect.update = async (patch: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(patch)) mergeDotPath(effect, k, v);
  };
  return effect;
}

function makeActor(effects: any[] = []): any {
  const actor: any = {
    id: 'hero',
    name: 'Hero',
    system: { health: { tempHP: 0, bars: [{ max: 40, current: 40 }], currentBar: 0 }, combat: {} },
    flags: { 'mastery-system': {} },
    effects,
  };
  actor.update = async (patch: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(patch)) mergeDotPath(actor, k, v);
  };
  actor.setFlag = async (_s: string, key: string, value: unknown) => {
    actor.flags['mastery-system'][key] = value;
  };
  actor.getFlag = (_s: string, key: string) => actor.flags['mastery-system'][key];
  return actor;
}

describe('Temp HP pools stay separate', () => {
  it('Stone Temp HP is its own pool next to the Active Buff pool', async () => {
    const buff = makeBuff('eff1', 32);
    const actor = makeActor([buff]);
    const combat = { id: 'c1', round: 1, combatants: [] };
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    await grantStoneTempHP(actor, 20, combat);

    expect(actor.system.health.tempHP).toBe(52);
    const pools = describeTempHPSources(actor);
    expect(pools.map((p) => [p.ownerKind, p.value])).toEqual([
      ['stone', 20],
      ['buff', 32],
    ]);
  });

  it('damage drains pool by pool and reports each source', async () => {
    const buff = makeBuff('eff1', 32);
    const actor = makeActor([buff]);
    const combat = { id: 'c1', round: 1, combatants: [] };
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    await grantStoneTempHP(actor, 20, combat);
    await grantReactionInstanceTempHP(actor, 5, { combat });

    const hit = previewTempHPConsumption(actor, 30);
    expect(hit.reducedBy).toBe(30);
    expect(hit.breakdown?.map((b) => [b.ownerKind, b.taken, b.left])).toEqual([
      ['reaction', 5, 0],
      ['stone', 20, 0],
      ['buff', 5, 27],
    ]);
    await actor.update(hit.patch);
    expect(actor.system.health.tempHP).toBe(27);
    expect(getTempHPSources(actor)[STONE_TEMP_HP_KEY]).toBeUndefined();
  });

  it('Preparation refills the buff pool up to its value — never on top', async () => {
    const buff = makeBuff('eff1', 32);
    const actor = makeActor([buff]);
    const combat: any = { id: 'c1', round: 1, combatants: [] };
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    expect(actor.system.health.tempHP).toBe(32);

    await actor.update(previewTempHPConsumption(actor, 10).patch);
    expect(actor.system.health.tempHP).toBe(22);

    combat.round = 2;
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    expect(actor.system.health.tempHP).toBe(32);
  });

  it('a pool whose Active Buff is gone no longer counts', async () => {
    const actor = makeActor([]);
    const orphan: TempHPSource = {
      value: 32,
      declared: 32,
      kind: 'refresh',
      origin: { ownerKind: 'buff', powerId: 'gone', name: 'Old Buff', triggerKind: 'turnStartSelf' },
      combatId: 'c1',
      createdAt: 1,
    };
    actor.flags['mastery-system'].tempHPSources = { 'buff:gone:turnStartSelf': orphan };
    actor.system.health.tempHP = 32;
    expect(sumTempHPSources(reconcileTempHPSources(actor))).toBe(0);

    await grantStoneTempHP(actor, 20, { id: 'c1' });
    expect(actor.system.health.tempHP).toBe(20);
    expect(Object.keys(getTempHPSources(actor))).toEqual([STONE_TEMP_HP_KEY]);
  });

  it('a later write keeps the Stone pool (no silent loss)', async () => {
    const buff = makeBuff('eff1', 32);
    const actor = makeActor([buff]);
    const combat: any = { id: 'c1', round: 1, combatants: [] };
    await grantStoneTempHP(actor, 40, combat);
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    combat.round = 2;
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    expect(actor.system.health.tempHP).toBe(72);
    expect(getTempHPSources(actor)[STONE_TEMP_HP_KEY]?.value).toBe(40);
  });

  it('removing the Stone pool only removes the Stone Temp HP', async () => {
    const buff = makeBuff('eff1', 32);
    const actor = makeActor([buff]);
    const combat = { id: 'c1', round: 1, combatants: [] };
    await refreshActiveBuffTempHPAtPreparation(actor, combat);
    await grantStoneTempHP(actor, 20, combat);
    expect(await removeTempHPSource(actor, STONE_TEMP_HP_KEY)).toBe(20);
    expect(actor.system.health.tempHP).toBe(32);
  });
});

describe('direct writes of the Temp HP total', () => {
  it('a raise lands in the manual pool', async () => {
    const actor = makeActor();
    await grantStoneTempHP(actor, 20, { id: 'c1' });
    const changed: any = { system: { health: { tempHP: 25 } } };
    expect(rewriteDirectTempHPWrite(actor, changed)).toBe(true);
    expect(changed.system.health.tempHP).toBe(25);
    expect(changed.flags['mastery-system'].tempHPSources[MANUAL_TEMP_HP_KEY].value).toBe(5);
    expect(changed.flags['mastery-system'].tempHPSources[STONE_TEMP_HP_KEY].value).toBe(20);
  });

  it('a reduction drains pools instead of desyncing the total', async () => {
    const actor = makeActor();
    await grantStoneTempHP(actor, 20, { id: 'c1' });
    const changed: any = { 'system.health.tempHP': 0 };
    expect(rewriteDirectTempHPWrite(actor, changed)).toBe(true);
    expect(changed['system.health.tempHP']).toBe(0);
    // The spent Stone pool is zeroed (not deleted) so the write also survives the GM relay.
    expect(changed[`flags.mastery-system.tempHPSources.${STONE_TEMP_HP_KEY}.value`]).toBe(0);
  });

  it('source-aware writes pass through untouched', async () => {
    const actor = makeActor();
    const patch: any = { 'system.health.tempHP': 5, 'flags.mastery-system.tempHPSources.x': {} };
    expect(rewriteDirectTempHPWrite(actor, patch)).toBe(false);
  });

  it('an unsourced legacy total becomes the manual pool on the next write', async () => {
    const actor = makeActor();
    actor.system.health.tempHP = 15;
    await upsertTempHPSource(actor, STONE_TEMP_HP_KEY, {
      value: 20,
      declared: 20,
      kind: 'one-shot',
      origin: { ownerKind: 'stone', powerId: 'vitality.tempHp', name: 'Stone: Temporary HP', triggerKind: 'stone' },
      combatId: 'c1',
      createdAt: 2,
    });
    expect(actor.system.health.tempHP).toBe(35);
    expect(getTempHPSources(actor)[MANUAL_TEMP_HP_KEY]?.value).toBe(15);
  });
});

describe('spent pools are zeroed, not deleted (survives the GM relay)', () => {
  it('a hit that empties Stone + passive pools leaves 0 Temp HP and no live pool', async () => {
    const actor = makeActor();
    const combat = { id: 'c1', round: 1, combatants: [] };
    await grantStoneTempHP(actor, 40, combat);
    await upsertTempHPSource(actor, 'passive:p1:combatStart', {
      value: 20,
      declared: 20,
      kind: 'one-shot',
      origin: { ownerKind: 'passive', powerId: 'p1', name: 'Temporary Hit Points', triggerKind: 'combatStart' },
      combatId: 'c1',
      createdAt: Date.now() + 1,
    });
    expect(actor.system.health.tempHP).toBe(60);
    const hit = previewTempHPConsumption(actor, 68);
    expect(hit.reducedBy).toBe(60);
    expect(hit.remainingDamage).toBe(8);
    // Simulate the socket: operators would become {}, plain values survive.
    const wire = JSON.parse(JSON.stringify(hit.patch));
    await actor.update(wire);
    expect(actor.system.health.tempHP).toBe(0);
    expect(sumTempHPSources(getTempHPSources(actor))).toBe(0);
    expect(describeTempHPSources(actor)).toEqual([]);
  });
});
