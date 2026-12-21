import { describe, expect, it } from 'vitest';

import {
  equippedLoadWeapons,
  findLoadWeaponForAttack,
  hasLoadProperty,
  isWeaponUnloaded,
  markWeaponLoaded,
  markWeaponUnloaded,
  reloadAllLoadWeapons,
} from '../src/utils/weapon-properties.js';

function item(opts: { id: string; type?: string; innates?: string[]; artifactInnates?: string[]; slot?: string; name?: string }) {
  const it: any = {
    id: opts.id,
    name: opts.name ?? opts.id,
    type: opts.type ?? 'weapon',
    system: {
      innateAbilities: opts.innates ?? [],
      weaponType: 'ranged',
      ...(opts.artifactInnates ? { artifactWeapon: { innateAbilities: opts.artifactInnates, weaponType: 'ranged' } } : {}),
    },
    flags: { 'mastery-system': { equipment: opts.slot ? { slot: opts.slot } : {} } },
  };
  it.getFlag = (_s: string, k: string) => it.flags['mastery-system'][k];
  it.setFlag = async (_s: string, k: string, v: unknown) => {
    it.flags['mastery-system'][k] = v;
  };
  it.unsetFlag = async (_s: string, k: string) => {
    delete it.flags['mastery-system'][k];
  };
  return it;
}

function actor(items: any[]) {
  return { items: new Map(items.map((i) => [i.id, i])) };
}

describe('Load weapons (Light / Heavy Crossbow)', () => {
  it('detects Load on Artifact crossbows (artifactWeapon innates)', () => {
    const heartseeker = item({ id: 'hs', type: 'artifact', artifactInnates: ['Ranged (32 m)', 'Load'] });
    expect(hasLoadProperty(heartseeker)).toBe(true);
    expect(hasLoadProperty(item({ id: 'bow', innates: ['Ranged (48 m)'] }))).toBe(false);
  });

  it('finds the crossbow in the hand slot, and respects the rolled weapon', () => {
    const xbow = item({ id: 'x', innates: ['Ranged (32 m)', 'Load'], slot: 'mainhand' });
    const bow = item({ id: 'b', innates: ['Ranged (48 m)'] });
    const a = actor([bow, xbow]);
    expect(equippedLoadWeapons(a)).toEqual([xbow]);
    expect(findLoadWeaponForAttack(a, null)).toBe(xbow);
    expect(findLoadWeaponForAttack(a, 'b')).toBeNull();
    expect(findLoadWeaponForAttack(a, 'x')).toBe(xbow);
  });

  it('fire → Unloaded, reload → Loaded', async () => {
    const xbow = item({ id: 'x', innates: ['Load'], slot: 'mainhand' });
    expect(isWeaponUnloaded(xbow)).toBe(false);
    await markWeaponUnloaded(xbow);
    expect(isWeaponUnloaded(xbow)).toBe(true);
    await markWeaponLoaded(xbow);
    expect(isWeaponUnloaded(xbow)).toBe(false);
  });
});

describe('combat start: every Load weapon is loaded', () => {
  it('reloads all unloaded Load weapons, equipped or not, and leaves others alone', async () => {
    const xbow = item({ id: 'x', innates: ['Load'], slot: 'mainhand', name: 'Crossbow' });
    const spare = item({ id: 's', type: 'artifact', artifactInnates: ['Load'], name: 'Divine Crossbow' });
    const bow = item({ id: 'b', innates: ['Ranged (48 m)'], name: 'Bow' });
    await markWeaponUnloaded(xbow);
    await markWeaponUnloaded(spare);
    const a = actor([xbow, spare, bow]);
    const names = await reloadAllLoadWeapons(a);
    expect(names.sort()).toEqual(['Crossbow', 'Divine Crossbow']);
    expect(isWeaponUnloaded(xbow)).toBe(false);
    expect(isWeaponUnloaded(spare)).toBe(false);
    expect(await reloadAllLoadWeapons(a)).toEqual([]);
  });
});
