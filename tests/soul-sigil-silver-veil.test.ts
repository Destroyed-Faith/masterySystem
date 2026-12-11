import { describe, expect, it } from 'vitest';
import { buildEchoArtifactTree } from '../src/artifacts/echo-artifact-tree-builder';
import { getGeneralArtifact } from '../src/utils/general-artifacts';
import { buildArtifactBaseValueBreakdown } from '../src/utils/artifact-base-values';
import {
  artifactArmorEvadeForLevel,
  noArmorEvadeForLevel,
  soulSigilArmorForLevel,
  soulSigilArmorTotalForLevel,
} from '../src/utils/artifact-base-derive';
import { resolveArtifactBodyArmor } from '../src/utils/artifact-armor-weight';

describe('Soul Sigil Silver Veil curves', () => {
  it('Veil Evade path: 0 Armor, Evade +5 → +14', () => {
    for (let lvl = 1; lvl <= 10; lvl++) {
      expect(soulSigilArmorTotalForLevel(lvl)).toBe(0);
      expect(soulSigilArmorForLevel(lvl)).toBe(0);
      expect(noArmorEvadeForLevel(lvl)).toBe(4 + lvl);
      expect(artifactArmorEvadeForLevel('veil', lvl)).toBe(4 + lvl);
    }
  });

  it('equipped L1 Soul Sigil contributes Armor 0 and Evade +5 to breakdown', () => {
    const tree = buildEchoArtifactTree(getGeneralArtifact('soulSigil')!);
    const node = tree.nodes[0]!.itemData;
    const actor = {
      items: [
        {
          ...node,
          type: 'artifact',
          name: 'Soul Sigil - Level 1-1',
          system: {
            ...(node.system as any),
            equipped: true,
            currentLevel: 1,
            slot: 'body',
          },
        },
      ],
    };
    const bv = buildArtifactBaseValueBreakdown(actor);
    expect(bv.armorBonus).toBe(0);
    expect(bv.evadeBonus).toBe(5);
    expect(bv.rows.evade[0]?.value).toBe(5);
    const bvs = (node.system as any).baseValues as any[];
    expect(bvs).toHaveLength(1);
    expect(bvs[0].type).toBe('evade');
    expect(bvs[0].armorWeightClass).toBe('veil');
  });
});