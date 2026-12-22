/**
 * Dragon Head Breath Weapon — Damage Breath includes Bite; Ruin does not;
 * self-centered radius; shared Safe Haven Rest uses; other AoE unchanged.
 */
import { describe, expect, it } from 'vitest';
import { ECHO_ARTIFACTS, buildEchoProgressionPicks } from '../src/utils/echo-artifacts.js';
import { deriveLevelProgressionFromPicks } from '../src/artifacts/progression-compiler.js';
import { getTemplate } from '../src/utils/powers/templates/index.js';
import { weaponDamageForLevel } from '../src/utils/artifact-base-derive.js';
import {
  breathDamageRadiusMeters,
  breathPowerDamageDice,
  breathRuinRadiusMeters,
  breathRuinValue,
  damageBreathSharedPoolFormula,
  dragonHeadBiteDamage,
} from '../src/utils/breath-weapon.js';
import { martialWeaponDamageApplies } from '../src/combat/damage-transfer.js';
import { getAttackAttribute } from '../src/combat/attack-executor.js';
import { buildArtifactRadialOptions } from '../src/radial-menu/artifact-options.js';
import {
  assertDragonBreathAvailable,
  clearArtifactCombatUses,
  spendDragonBreathUse,
} from '../src/combat/artifact-rest-uses.js';

function mockActor(opts: {
  masteryRank?: number;
  combatUses?: Record<string, number>;
  restUses?: Record<string, number>;
} = {}) {
  const flags: Record<string, any> = { 'mastery-system': {} };
  if (opts.restUses) flags['mastery-system'].artifactRestUses = { ...opts.restUses };
  if (opts.combatUses) flags['mastery-system'].artifactCombatUses = { ...opts.combatUses };
  return {
    system: { mastery: { rank: opts.masteryRank ?? 4 } },
    flags,
    getFlag(scope: string, key: string) {
      return this.flags?.[scope]?.[key];
    },
    async setFlag(scope: string, key: string, value: unknown) {
      this.flags[scope] = this.flags[scope] || {};
      this.flags[scope][key] = value;
    },
    async unsetFlag(scope: string, key: string) {
      if (this.flags?.[scope]) delete this.flags[scope][key];
    },
  };
}

describe('Dragon Head Bite damage progression L1–10', () => {
  it('Bite is Nd8 across Artifact Levels', () => {
    for (let lvl = 1; lvl <= 10; lvl++) {
      expect(dragonHeadBiteDamage(lvl)).toBe(`${lvl}d8`);
      expect(weaponDamageForLevel(lvl)).toBe(`${lvl}d8`);
    }
  });

  it('Damage Breath shared pool = Bite + Power Dice at stages I/II/III', () => {
    expect(breathPowerDamageDice(1)).toBe(5);
    expect(breathPowerDamageDice(4)).toBe(7);
    expect(breathPowerDamageDice(7)).toBe(13);
    expect(damageBreathSharedPoolFormula(1)).toBe('1d8+5d8');
    expect(damageBreathSharedPoolFormula(4)).toBe('4d8+7d8');
    expect(damageBreathSharedPoolFormula(7)).toBe('7d8+13d8');
    expect(damageBreathSharedPoolFormula(10)).toBe('10d8+13d8');
  });

  it('Scurry at Dragon Head L3: Damage Breath = 3d8 Bite + 5d8 Power = 8d8; +PL4 Damage Buff = 12d8', () => {
    // L3 still uses Breath stage I (PL 4 Power Dice); Bite scales with Artifact Level.
    expect(dragonHeadBiteDamage(3)).toBe('3d8');
    expect(breathPowerDamageDice(3)).toBe(5);
    expect(damageBreathSharedPoolFormula(3)).toBe('3d8+5d8');
    const biteD8 = 3;
    const powerD8 = breathPowerDamageDice(3);
    const buffD8 = 4; // Active Buff: Damage PL4 (canonical rebalance)
    expect(biteD8 + powerD8).toBe(8);
    expect(biteD8 + powerD8 + buffD8).toBe(12);
    expect(
      martialWeaponDamageApplies({
        ignoreWeaponDamage: false,
        instantAoe: true,
        dragonHeadDamageBreath: true,
      }),
    ).toBe(true);
  });

  it('Ruin values and radii match Core PL 4/10/16', () => {
    expect(breathRuinValue(1)).toBe(10);
    expect(breathRuinValue(4)).toBe(14);
    expect(breathRuinValue(7)).toBe(18);
    expect(breathDamageRadiusMeters(1)).toBe(3);
    expect(breathDamageRadiusMeters(4)).toBe(6);
    expect(breathDamageRadiusMeters(7)).toBe(8);
    expect(breathRuinRadiusMeters(1)).toBe(3);
    expect(breathRuinRadiusMeters(4)).toBe(6);
    expect(breathRuinRadiusMeters(7)).toBe(8);
  });
});

describe('Damage Breath weapon damage on Instant AoE', () => {
  it('allows Bite on Instant Damage AoE; Special-only / ignore flag still block it', () => {
    expect(
      martialWeaponDamageApplies({
        ignoreWeaponDamage: false,
        instantAoe: true,
        dragonHeadDamageBreath: true,
      }),
    ).toBe(true);
    expect(
      martialWeaponDamageApplies({
        ignoreWeaponDamage: false,
        instantAoe: true,
      }),
    ).toBe(true);
    expect(
      martialWeaponDamageApplies({
        ignoreWeaponDamage: true,
        instantAoe: true,
        dragonHeadDamageBreath: true,
      }),
    ).toBe(false);
  });
});

describe('Breath Attack Attribute', () => {
  it('uses the normal Martial melee attribute (no Breath-specific choice)', () => {
    const actor = { system: { attributes: { might: { value: 4 }, agility: { value: 3 } } } };
    expect(
      getAttackAttribute(actor, null, { dragonHeadBreathMode: 'damage' } as any, 'melee'),
    ).toBe('might');
  });
});

describe('Shared Safe Haven Rest Breath uses', () => {
  it('Damage and Ruin share ceil(MR/2) uses per Safe Haven Rest; no once-per-Combat limit', async () => {
    const actor = mockActor({ masteryRank: 4 });
    expect(assertDragonBreathAvailable(actor)).toEqual({ ok: true });
    expect(await spendDragonBreathUse(actor)).toBe(true);
    expect(assertDragonBreathAvailable(actor)).toEqual({ ok: true });
    expect(await spendDragonBreathUse(actor)).toBe(true);
    expect(assertDragonBreathAvailable(actor)).toEqual({ ok: false, reason: 'rest' });
    await clearArtifactCombatUses(actor);
    expect(assertDragonBreathAvailable(actor)).toEqual({ ok: false, reason: 'rest' });
  });
});

describe('Dragon Head Level 3 always exposes both Breath modes', () => {
  function activatedHead(progression: any[], level = 3) {
    const flag = (extra: Record<string, unknown> = {}) => (scope: string, key: string) => {
      if (scope !== 'mastery-system') return undefined;
      if (key === 'artifactActivated') return true;
      if (key === 'equipment') return { equipped: true, slot: 'head' };
      return (extra as any)[key];
    };
    return {
      id: 'IqH2PUiBdJzevU5Q',
      type: 'artifact',
      name: 'Dragon Head - Level 3-1',
      system: {
        binding: 'echo',
        currentLevel: level,
        naturalWeapon: { name: 'Bite', weaponType: 'melee', hands: 0 },
        artifactWeapon: { damage: `${level}d8`, name: 'Bite', isNatural: true },
        baseProfile: 'headArmor',
        levelProgression: progression,
      },
      getFlag: flag({ echoArtifactKey: 'dragonHead', seedVersion: 57 }),
      flags: {
        'mastery-system': {
          artifactActivated: true,
          equipment: { equipped: true, slot: 'head' },
          echoArtifactKey: 'dragonHead',
        },
      },
    };
  }

  it('exposes Damage + Ruin Breath from catalogue tree node at L3 (8d8 shared pool)', async () => {
    const { buildAllEchoArtifactTrees } = await import(
      '../src/artifacts/echo-artifact-tree-builder.js'
    );
    const tree = buildAllEchoArtifactTrees().find((t) => t.echoArtifactKey === 'dragonHead');
    const node = tree!.nodes.find((n) => n.nodeId === 'dragonHead-l3')!;
    const head = activatedHead(node.itemData.system.levelProgression as any[], 3);
    head.system = { ...node.itemData.system, equipped: true, currentLevel: 3 };
    const opts = buildArtifactRadialOptions({
      items: [head],
      system: { mastery: { rank: 3 } },
      getFlag: () => undefined,
    });
    const damage = opts.find((o) => /Damage Breath/i.test(o.name));
    const ruin = opts.find((o) => /Ruin Breath/i.test(o.name));
    expect(damage).toBeTruthy();
    expect(ruin).toBeTruthy();
    expect(damage?.dragonHeadDamageBreath).toBe(true);
    expect(damage?.forcedWeaponItemId).toBe('IqH2PUiBdJzevU5Q');
    expect(damage?.aoeShape).toBe('radius');
    expect(damage?.burstMeleeAoE).toBe(true);
    expect(damageBreathSharedPoolFormula(3)).toBe('3d8+5d8');
    expect(ruin?.dragonHeadBreathMode).toBe('ruin');
    expect(ruin?.ignoreWeaponDamage).toBe(true);
    expect(ruin?.aoeShape).toBe('radius');
  });

  it('exposes both Breath modes even when embed still has stale Artifact Active type', () => {
    const head = activatedHead([
      {
        level: 1,
        name: 'Breath Weapon I',
        type: 'Artifact Active',
        range: 'Self',
        aoe: 'Damage: Cone 3 m / Ruin: Cone 3 m',
        effect: 'Damage or Ruin',
      },
      {
        level: 2,
        name: 'Draconic Roar I',
        type: 'Active Buff',
        range: 'Self',
        aoe: 'Radius 8 m',
      },
      {
        level: 3,
        name: 'Draconic Recovery I',
        type: 'Stone Refresh',
      },
    ]);
    const opts = buildArtifactRadialOptions({
      items: [head],
      system: { mastery: { rank: 3 } },
      getFlag: () => undefined,
    });
    expect(opts.some((o) => /Damage Breath/i.test(o.name))).toBe(true);
    expect(opts.some((o) => /Ruin Breath/i.test(o.name))).toBe(true);
    expect(opts.find((o) => /Damage Breath/i.test(o.name))?.aoeShape).toBe('radius');
    expect(opts.find((o) => /Damage Breath/i.test(o.name))?.aoeRadiusMeters).toBe(3);
    expect(opts.find((o) => /Ruin Breath/i.test(o.name))?.artifactRowSpecial).toMatch(/Ruin\(10\)/);
  });
});

describe('Radial emits Damage Breath + Ruin Breath', () => {
  it('surfaces both self-centered radius modes; Damage carries Bite; Ruin does not', () => {
    const flag = (extra: Record<string, unknown> = {}) => (scope: string, key: string) => {
      if (scope !== 'mastery-system') return undefined;
      if (key === 'artifactActivated') return true;
      if (key === 'equipment') return { equipped: true, slot: 'head' };
      return (extra as any)[key];
    };
    const head: any = {
      id: 'dh1',
      type: 'artifact',
      name: 'Dragon Head',
      system: {
        binding: 'echo',
        currentLevel: 4,
        naturalWeapon: { name: 'Bite', weaponType: 'melee', hands: 0 },
        artifactWeapon: { damage: '4d8', name: 'Bite', isNatural: true },
        levelProgression: [
          {
            level: 4,
            name: 'Breath Weapon II',
            type: 'Melee AoE',
            range: 'Self',
            aoe: 'Damage: Cone 6 m / Ruin: Cone 5 m',
            effect: 'Damage or Ruin',
            powerTemplateId: 'active-melee-weapon-aoe',
            artifactFunctionId: 'dragon-breath',
          },
        ],
      },
      getFlag: flag(),
      flags: {
        'mastery-system': {
          artifactActivated: true,
          equipment: { equipped: true, slot: 'head' },
        },
      },
    };
    const actor: any = {
      items: [head],
      system: { mastery: { rank: 4 } },
      getFlag: () => undefined,
    };
    const opts = buildArtifactRadialOptions(actor);
    const damage = opts.find((o) => /Damage Breath/i.test(o.name));
    const ruin = opts.find((o) => /Ruin Breath/i.test(o.name));
    expect(damage).toBeTruthy();
    expect(ruin).toBeTruthy();
    expect(damage?.dragonHeadDamageBreath).toBe(true);
    expect(damage?.forcedWeaponItemId).toBe('dh1');
    expect(damage?.ignoreWeaponDamage).toBe(false);
    expect(damage?.aoeShape).toBe('radius');
    expect(damage?.aoeRadiusMeters).toBe(6);
    expect(damage?.burstMeleeAoE).toBe(true);
    expect(ruin?.dragonHeadBreathMode).toBe('ruin');
    expect(ruin?.ignoreWeaponDamage).toBe(true);
    expect(ruin?.forcedWeaponItemId).toBeUndefined();
    expect(ruin?.artifactRowSpecial).toMatch(/Ruin\(14\)/);
    expect(ruin?.aoeShape).toBe('radius');
    expect(ruin?.aoeRadiusMeters).toBe(6);
  });
});

describe('Core mapping still uses canonical Melee AoE Attack', () => {
  it('Damage Breath power dice match active-melee-weapon-aoe; texts include Bite', () => {
    const def = ECHO_ARTIFACTS.dragonHead;
    const picks = buildEchoProgressionPicks(def);
    const fromPicks = deriveLevelProgressionFromPicks(picks as any);
    expect(picks[0].powerTemplateId).toBe('active-melee-weapon-aoe');
    const melee = getTemplate('active-melee-weapon-aoe');
    expect(String(melee?.levels?.['4']?.effect?.dice || melee?.levels?.['4']?.mechanics?.damageRider?.flat)).toMatch(
      /5d8/,
    );
    const b1 = fromPicks.find((r) => r.level === 1);
    expect(String(b1?.effect)).toMatch(/\*\*5d8\*\* Power Damage \(plus matching Bite Weapon Damage\)/);
    expect(String(b1?.effect)).toMatch(/Ruin\(10\)/);
    expect(String(b1?.effect)).not.toMatch(/Might or Agility|Cone/);
    expect(String(b1?.effect)).not.toMatch(/no Bite damage/i);
  });

  it('other Instant Damage AoE templates also include Weapon Damage on the shared pool', () => {
    expect(
      martialWeaponDamageApplies({
        ignoreWeaponDamage: false,
        instantAoe: true,
      }),
    ).toBe(true);
    const ranged = getTemplate('active-ranged-weapon-aoe');
    expect(ranged?.levels?.['4']?.aoe?.radiusM).toBe(3);
  });
});
