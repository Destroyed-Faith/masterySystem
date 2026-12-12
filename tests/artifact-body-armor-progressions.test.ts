import { describe, expect, it } from 'vitest';
import {
  ARTIFACT_ARMOR_CHASSIS_EVADE,
  ARTIFACT_ARMOR_MUNDANE_BASE,
  artifactArmorBonusForLevel,
  artifactArmorEvadeForLevel,
  artifactArmorTotalForLevel,
  artifactBodyArmorMayGrowEvade,
  artifactBodyChassisEvadeForWeight,
  deriveBaseValueDisplay,
  type ArtifactArmorWeightClass,
} from '../src/utils/artifact-base-derive';
import { resolveArtifactBodyArmor } from '../src/utils/artifact-armor-weight';
import { buildArtifactBaseValueBreakdown } from '../src/utils/artifact-base-values';
import {
  BASE_VALUE_LIMIT_BY_SLOT,
  bodyArtifactArmorEvadeXorError,
  bodyArtifactEvadePathAllowedError,
} from '../src/utils/artifact-rules';
import { buildEchoArtifactTree } from '../src/artifacts/echo-artifact-tree-builder';
import { getEchoArtifact } from '../src/utils/echo-artifacts';
import { getGeneralArtifact } from '../src/utils/general-artifacts';
import { getArmorDefinitionForType } from '../src/utils/equipment';

const LIGHT_ARMOR_PATH = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const LIGHT_EVADE_PATH = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const MEDIUM_ARMOR_PATH = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const MEDIUM_EVADE_PATH = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8];
const HEAVY_ARMOR_PATH = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const HEAVY_EVADE_PATH = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
const VEIL_ARMOR_PATH = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const VEIL_EVADE_PATH = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

type BodyArmorEchoKey =
  | 'titanScars'
  | 'wyrmScalesHeavy'
  | 'wyrmScalesLight'
  | 'sentinelFrame'
  | 'judicatorFrame'
  | 'oracleFrame'
  | 'alchemistCoat'
  | 'greenWardenMantle';

const ARMOR_PATH_BODIES: Array<{
  key: BodyArmorEchoKey | 'shadowgraveArmor' | 'soulSigil';
  weight: ArtifactArmorWeightClass;
  via: 'echo' | 'general';
  path: 'armor' | 'evade';
}> = [
  { key: 'titanScars', weight: 'medium', via: 'echo', path: 'armor' },
  { key: 'wyrmScalesHeavy', weight: 'heavy', via: 'echo', path: 'armor' },
  { key: 'wyrmScalesLight', weight: 'light', via: 'echo', path: 'armor' },
  { key: 'sentinelFrame', weight: 'light', via: 'echo', path: 'armor' },
  { key: 'judicatorFrame', weight: 'light', via: 'echo', path: 'armor' },
  { key: 'oracleFrame', weight: 'light', via: 'echo', path: 'armor' },
  { key: 'alchemistCoat', weight: 'medium', via: 'echo', path: 'armor' },
  { key: 'greenWardenMantle', weight: 'medium', via: 'echo', path: 'armor' },
  { key: 'shadowgraveArmor', weight: 'light', via: 'general', path: 'evade' },
  { key: 'soulSigil', weight: 'veil', via: 'general', path: 'evade' },
];

function armorPathTotal(weight: ArtifactArmorWeightClass, level: number): number {
  return artifactArmorTotalForLevel(weight, level);
}

function evadePathTotal(weight: ArtifactArmorWeightClass, level: number): number {
  return artifactArmorEvadeForLevel(weight, level);
}

function defFor(key: string, via: 'echo' | 'general') {
  return via === 'echo' ? getEchoArtifact(key)! : getGeneralArtifact(key)!;
}

describe('Artifact Body Armor progressions (canonical tables)', () => {
  it('Light / Medium / Heavy Armor and Evade paths match +1/level on chassis', () => {
    for (let lvl = 1; lvl <= 10; lvl++) {
      expect(armorPathTotal('light', lvl)).toBe(LIGHT_ARMOR_PATH[lvl - 1]);
      expect(evadePathTotal('light', lvl)).toBe(LIGHT_EVADE_PATH[lvl - 1]);
      expect(armorPathTotal('medium', lvl)).toBe(MEDIUM_ARMOR_PATH[lvl - 1]);
      expect(evadePathTotal('medium', lvl)).toBe(MEDIUM_EVADE_PATH[lvl - 1]);
      expect(armorPathTotal('heavy', lvl)).toBe(HEAVY_ARMOR_PATH[lvl - 1]);
      expect(evadePathTotal('heavy', lvl)).toBe(HEAVY_EVADE_PATH[lvl - 1]);
    }
  });

  it('Veil profile exists — 0 Armor chassis, +4 Evade, +1/level paths', () => {
    expect(ARTIFACT_ARMOR_MUNDANE_BASE.veil).toBe(0);
    expect(ARTIFACT_ARMOR_CHASSIS_EVADE.veil).toBe(4);
    expect(getArmorDefinitionForType('veil')?.name).toBe('Veil');
    for (let lvl = 1; lvl <= 10; lvl++) {
      expect(armorPathTotal('veil', lvl)).toBe(VEIL_ARMOR_PATH[lvl - 1]);
      expect(evadePathTotal('veil', lvl)).toBe(VEIL_EVADE_PATH[lvl - 1]);
    }
  });

  it('Heavy L1 Armor path = 13 and L10 = 22', () => {
    expect(armorPathTotal('heavy', 1)).toBe(13);
    expect(armorPathTotal('heavy', 10)).toBe(22);
  });

  it('stores Armor bonus as +level on mundane chassis', () => {
    expect(ARTIFACT_ARMOR_MUNDANE_BASE).toEqual({ light: 4, medium: 8, heavy: 12, veil: 0 });
    for (const weight of ['light', 'medium', 'heavy', 'veil'] as const) {
      for (let lvl = 1; lvl <= 10; lvl++) {
        expect(artifactArmorBonusForLevel(weight, lvl)).toBe(lvl);
        expect(artifactArmorBonusForLevel(weight, lvl)).toBe(
          artifactArmorTotalForLevel(weight, lvl) - ARTIFACT_ARMOR_MUNDANE_BASE[weight],
        );
      }
    }
  });

  it('Body slot allows one Base Value (Armor or Evade on A)', () => {
    expect(BASE_VALUE_LIMIT_BY_SLOT.body).toBe(1);
    expect(bodyArtifactArmorEvadeXorError([{ type: 'bodyArmor' }, { type: 'evade' }])).toMatch(/not both/i);
    expect(bodyArtifactArmorEvadeXorError([{ type: 'bodyArmor' }])).toBeNull();
    expect(bodyArtifactArmorEvadeXorError([{ type: 'evade' }])).toBeNull();
  });
});

describe('resolveArtifactBodyArmor — chassis + bonus', () => {
  it('returns Armor total from base + bonus and leaves Evade at 0 (Evade is its own BV)', () => {
    const resolved = resolveArtifactBodyArmor({
      slot: 'a',
      type: 'bodyArmor',
      label: 'Medium Armor',
      value: 3,
      armorWeightClass: 'medium',
    } as any);
    expect(resolved).toMatchObject({
      baseArmor: 8,
      bonusArmor: 3,
      totalArmor: 11,
      evadeModifier: 0,
      initiativeModifier: -4,
      skillPenaltyDice: 1,
    });
  });

  it('keeps Heavy Initiative −8 and −2d8 Physical Skills', () => {
    const resolved = resolveArtifactBodyArmor({
      slot: 'a',
      type: 'bodyArmor',
      label: 'Heavy Armor',
      value: 1,
      armorWeightClass: 'heavy',
    } as any);
    expect(resolved?.initiativeModifier).toBe(-8);
    expect(resolved?.skillPenaltyDice).toBe(2);
    expect(resolved?.totalArmor).toBe(13);
    expect(resolved?.evadeModifier).toBe(0);
  });
});

describe('Artifact Body Armors — single slot-A Base Value', () => {
  for (const { key, weight, via, path } of ARMOR_PATH_BODIES) {
    it(`${key} (${weight} ${path}) has only Armor or Evade on A at every level`, () => {
      const tree = buildEchoArtifactTree(defFor(key, via));
      for (let lvl = 1; lvl <= 10; lvl++) {
        const bvs = (tree.nodes[lvl - 1]!.itemData.system as any).baseValues as any[];
        const armorBv = bvs.find((b) => b.type === 'bodyArmor');
        const evadeBv = bvs.find((b) => b.type === 'evade');
        expect(Boolean(armorBv) !== Boolean(evadeBv)).toBe(true);
        if (path === 'armor') {
          expect(armorBv?.slot).toBe('a');
          expect(evadeBv).toBeFalsy();
          expect(armorBv.armorWeightClass).toBe(weight);
          expect(armorBv.value).toBe(lvl);
        } else {
          expect(evadeBv?.slot).toBe('a');
          expect(armorBv).toBeFalsy();
          expect(evadeBv.armorWeightClass).toBe(weight);
          expect(evadeBv.value).toBe(evadePathTotal(weight, lvl));
        }
        const profile = (tree.nodes[lvl - 1]!.itemData.system as any).artifactArmor;
        expect(profile.type).toBe(weight);
      }
    });
  }
});

describe('Runtime breakdown — chassis + chosen path', () => {
  function equippedBody(
    weight: ArtifactArmorWeightClass,
    level: number,
    name: string,
    path: 'armor' | 'evade',
  ) {
    const baseValues =
      path === 'armor'
        ? [
            {
              slot: 'a',
              type: 'bodyArmor',
              label: `${weight} Armor`,
              value: artifactArmorBonusForLevel(weight, level),
              armorWeightClass: weight,
            },
          ]
        : [
            {
              slot: 'a',
              type: 'evade',
              label: 'Evade',
              value: artifactArmorEvadeForLevel(weight, level),
              armorWeightClass: weight,
            },
          ];
    return {
      items: [
        {
          type: 'artifact',
          name,
          system: {
            slot: 'body',
            equipped: true,
            currentLevel: level,
            level,
            artifactArmor: { type: weight },
            baseValues,
          },
          getFlag: () => ({ slot: 'body' }),
        },
      ],
    };
  }

  it('Light armor path L1 → Armor 5, Evade +0', () => {
    const bd = buildArtifactBaseValueBreakdown(equippedBody('light', 1, 'Light Suit', 'armor'));
    expect(bd.armorBonus).toBe(5);
    expect(bd.evadeBonus).toBe(0);
    expect(bd.bodyArmorClassPenalty).toBeNull();
  });

  it('Light evade path L1 → Armor 4, Evade +1', () => {
    const bd = buildArtifactBaseValueBreakdown(equippedBody('light', 1, 'Shadow Suit', 'evade'));
    expect(bd.armorBonus).toBe(4);
    expect(bd.evadeBonus).toBe(1);
  });

  it('Medium armor path L1 → Armor 9, chassis Evade −2, Init −4', () => {
    const bd = buildArtifactBaseValueBreakdown(equippedBody('medium', 1, 'Titan Scars', 'armor'));
    expect(bd.armorBonus).toBe(9);
    expect(bd.evadeBonus).toBe(artifactBodyChassisEvadeForWeight('medium'));
    expect(bd.bodyArmorClassPenalty).toMatchObject({
      evade: 0,
      initiative: -4,
      skillPenaltyDice: 1,
    });
  });

  it('Heavy armor path L1 → Armor 13, chassis Evade −4', () => {
    const bd = buildArtifactBaseValueBreakdown(equippedBody('heavy', 1, 'Wyrm Scales', 'armor'));
    expect(bd.armorBonus).toBe(13);
    expect(bd.evadeBonus).toBe(-4);
  });

  it('Veil evade path L1 → Armor 0, Evade +5', () => {
    const bd = buildArtifactBaseValueBreakdown(equippedBody('veil', 1, 'Soul Sigil', 'evade'));
    expect(bd.armorBonus).toBe(0);
    expect(bd.evadeBonus).toBe(5);
    expect(bd.bodyArmorClassPenalty).toBeNull();
  });

  it('Medium and Heavy may not grow Evade (F1)', () => {
    expect(artifactBodyArmorMayGrowEvade('light')).toBe(true);
    expect(artifactBodyArmorMayGrowEvade('veil')).toBe(true);
    expect(artifactBodyArmorMayGrowEvade('medium')).toBe(false);
    expect(artifactBodyArmorMayGrowEvade('heavy')).toBe(false);
    expect(bodyArtifactEvadePathAllowedError('medium', [{ type: 'evade' }])).toMatch(
      /Medium and Heavy/i,
    );
    expect(bodyArtifactEvadePathAllowedError('light', [{ type: 'evade' }])).toBeNull();
  });
});

describe('deriveBaseValueDisplay for body armor weight class', () => {
  it('returns parseable bonus / evade for node-editor data-derived', () => {
    const armor = deriveBaseValueDisplay('bodyArmor', 1, 'medium');
    expect(armor.display).toBe('1');
    expect(armor.label).toMatch(/Armor 9/);
    const evade = deriveBaseValueDisplay('evade', 1, 'heavy');
    expect(evade.display).toBe('-3');
    expect(evade.label).toMatch(/-3 Evade/);
    const veil = deriveBaseValueDisplay('evade', 10, 'veil');
    expect(veil.display).toBe('14');
  });
});