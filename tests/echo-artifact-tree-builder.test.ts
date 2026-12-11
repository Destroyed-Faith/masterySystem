import { describe, expect, it } from 'vitest';
import {
  buildAllEchoArtifactTrees,
  buildEchoArtifactTree,
  ECHO_ARTIFACT_SEED_VERSION,
} from '../src/artifacts/echo-artifact-tree-builder.js';
import { ECHO_ARTIFACTS, getEchoArtifact, buildEchoProgressionPicks } from '../src/utils/echo-artifacts.js';
import { visibleAbilityRows, resolveFullLevelProgression } from '../src/utils/artifact-visible-abilities.js';
import { getEchoArtifactIcon } from '../src/utils/item-icons.js';

function flag(node: any, key: string) {
  return node.itemData.flags['mastery-system'][key];
}

describe('Echo Artifact tree builder — structure', () => {
  it('builds one tree per catalog entry', () => {
    const trees = buildAllEchoArtifactTrees();
    expect(trees.length).toBe(Object.keys(ECHO_ARTIFACTS).length);
  });

  it('each tree has exactly 10 levels, root + linear linkage', () => {
    for (const tree of buildAllEchoArtifactTrees()) {
      expect(tree.nodes.length).toBe(10);

      tree.nodes.forEach((node, idx) => {
        const level = idx + 1;
        expect(node.level).toBe(level);
        expect(node.itemData.type).toBe('artifact');
        expect((node.itemData.system as any).level).toBe(level);
        expect((node.itemData.system as any).currentLevel).toBe(level);
        expect((node.itemData.system as any).binding).toBe('echo');

        // Linking via stable nodeId flags (not document _id).
        if (idx === 0) {
          expect(flag(node, 'isRoot')).toBe(true);
          expect(flag(node, 'parentIds')).toEqual([]);
        } else {
          expect(flag(node, 'parentIds')).toEqual([tree.nodes[idx - 1].nodeId]);
        }
        if (idx === 9) {
          expect(flag(node, 'childIds')).toEqual([]);
        } else {
          expect(flag(node, 'childIds')).toEqual([tree.nodes[idx + 1].nodeId]);
        }
        expect(flag(node, 'echoArtifactKey')).toBe(tree.echoArtifactKey);
      });
    }
  });

  it('uses custom echo-artifact icons on every node when available', () => {
    const cases: [string, string][] = [
      ['dragonClaws', 'Dragon Claws.png'],
      ['elorianStride', 'Elven Stride.png'],
      ['wyrmScalesLight', 'Serpent Scales.png'],
      ['wyrmScalesHeavy', 'Wyrm Scales.png'],
      ['titanScars', 'Titan Scars.png'],
      ['sentinelFrame', 'Sentinel Frame.png'],
    ];
    for (const [key, fragment] of cases) {
      const icon = getEchoArtifactIcon(key);
      expect(icon, key).toContain('echo-artifacts/');
      expect(icon, key).toContain(fragment);
      const tree = buildEchoArtifactTree(getEchoArtifact(key)!);
      for (const node of tree.nodes) {
        expect(String(node.itemData.img), `${key} L${node.level}`).toContain(fragment);
      }
    }
  });

  it('node ids are deterministic and stable across builds', () => {
    const a = buildEchoArtifactTree(getEchoArtifact('wyrmScalesLight')!);
    const b = buildEchoArtifactTree(getEchoArtifact('wyrmScalesLight')!);
    expect(a.nodes.map((n) => n.nodeId)).toEqual(b.nodes.map((n) => n.nodeId));
    expect(a.nodes[0].nodeId).toBe('wyrmScalesLight-l1');
    expect(a.nodes[9].nodeId).toBe('wyrmScalesLight-l10');
  });

  it('embeds one power per visible ability row at each level', () => {
    for (const tree of buildAllEchoArtifactTrees()) {
      for (const node of tree.nodes) {
        const sys = node.itemData.system as any;
        expect(sys.powers.length).toBe(sys.levelProgression.length);
        for (const p of sys.powers) {
          expect(p.id).toMatch(/^[\w]+-pw-\d+$/);
          expect(p.name).toBeTruthy();
        }
      }
    }
  });
});

describe('Echo Artifact tree builder — exact Base Values', () => {
  it('Light Wyrm Scales stores Light Armor path only on A (+1/level)', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('wyrmScalesLight')!);
    const armor = (lvl: number) =>
      (tree.nodes[lvl - 1].itemData.system as any).baseValues.find((b: any) => b.type === 'bodyArmor');
    const evade = (lvl: number) =>
      (tree.nodes[lvl - 1].itemData.system as any).baseValues.find((b: any) => b.type === 'evade');
    expect(armor(1).value).toBe(1);
    expect(armor(1).armorWeightClass).toBe('light');
    expect(evade(1)).toBeUndefined();
    expect(armor(10).value).toBe(10);
  });

  it('Stonebound Tunneling rounds halved level bands up (C9)', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('stoneboundSoles')!);
    const tunnelAt = (lvl: number) => {
      const rows = (tree.nodes[lvl - 1].itemData.system as any).baseValues as any[];
      return rows.find((b) => b.label === 'Tunneling')?.value as string | undefined;
    };
    expect(tunnelAt(4)).toBe('+1 m');
    expect(tunnelAt(5)).toBe('+2 m');
    expect(tunnelAt(7)).toBe('+3 m');
    expect(tunnelAt(9)).toBe('+4 m');
    expect(tunnelAt(10)).toBe('+4 m');
  });

  it('Dragon Claws unlock weapon specials at L4 / L7', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('dragonClaws')!);
    const types = (lvl: number) =>
      (tree.nodes[lvl - 1].itemData.system as any).baseValues.map((b: any) => b.type);
    // L1: only weapon damage. L4: +penetration. L7: +precision.
    expect(types(1)).toEqual(['weaponDamage']);
    expect(types(4)).toContain('weaponSpecial');
    expect(types(3)).not.toContain('weaponSpecial');
    expect(types(10).filter((t: string) => t === 'weaponSpecial').length).toBe(2);
    expect((tree.nodes[9].itemData.system as any).baseValues[0].value).toBe('16d8');
  });

  it('Dragon Claws use the two-handed bothHands slot and occupy both hands', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('dragonClaws')!);
    const sys = tree.nodes[0].itemData.system as any;
    expect(sys.slot).toBe('bothHands');
    expect(sys.baseProfile).toBe('twoHandedWeapon');
    expect(sys.equipSlots).toEqual(['mainhand', 'offhand']);
  });

  it('stores only abilities unlocked at each node level (1 / 2 / 3 slots)', () => {
    for (const tree of buildAllEchoArtifactTrees()) {
      const def = getEchoArtifact(tree.echoArtifactKey)!;
      const full = resolveFullLevelProgression(
        def.levelProgression,
        (tree.nodes[0].itemData.system as any).progressionPicks,
        { preferAuthored: def.useAuthoredLevelProgression === true },
      );
      for (const node of tree.nodes) {
        const sys = node.itemData.system as any;
        expect(sys.levelProgression).toEqual(visibleAbilityRows(full, node.level));
        expect(sys.levelProgression.length).toBeLessThanOrEqual(node.level >= 10 ? 4 : 3);
        // Some Core tables leave early slots blank (e.g. Primal Vestment L1/4/7).
        if (node.level === 1) expect(sys.levelProgression.length).toBeLessThanOrEqual(1);
        if (node.level === 2) expect(sys.levelProgression.length).toBeLessThanOrEqual(2);
        if (node.level >= 3 && node.level <= 9) expect(sys.levelProgression.length).toBeLessThanOrEqual(3);
      }
    }
  });

  it('stamps the current seed version on every node (for in-place refresh)', () => {
    expect(ECHO_ARTIFACT_SEED_VERSION).toBeGreaterThanOrEqual(40);
    const tree = buildEchoArtifactTree(getEchoArtifact('titanScars')!);
    for (const node of tree.nodes) {
      expect(flag(node, 'seedVersion')).toBe(ECHO_ARTIFACT_SEED_VERSION);
    }
  });
});

describe('Echo Artifact tree builder — Sentinel frames map to catalog Powers + Stone Functions', () => {
  // The frames now carry real, editable picks: catalog Powers/empowerments on
  // their ability track, and one Stone Function per stone slot. An artifact may
  // hold up to three Stone Functions (one per Basic-level pick).
  const pick = (key: string, lvl: number) =>
    ((buildEchoArtifactTree(getEchoArtifact(key)!).nodes[0].itemData.system as any)
      .progressionPicks as any[]).find((p) => p.level === lvl);

  it('Judicator: Armor empowerment + Wits Stone Pool + Resolve Healing Support', () => {
    expect(pick('judicatorFrame', 1).kind).toBe('power');
    expect(pick('judicatorFrame', 1).powerTemplateId).toBe('empower-buff-armor');

    const l2 = pick('judicatorFrame', 2);
    expect(l2.kind).toBe('stoneFunction');
    expect(l2.stoneFunction).toEqual({ kind: 'stonePool', attribute: 'wits' });

    const l3 = pick('judicatorFrame', 3);
    expect(l3.kind).toBe('stoneFunction');
    expect(l3.stoneFunction).toEqual({
      kind: 'stonePowerSupport',
      attribute: 'resolve',
      stonePowerId: 'resolve.healing',
    });
  });

  it('Stonebound Soles map all three tracks to catalog Powers with rulebook names', () => {
    expect(pick('stoneboundSoles', 1).powerTemplateId).toBe('ab-temp-hp');
    expect(pick('stoneboundSoles', 1).displayName).toBe('Anchoring Stance');
    expect(pick('stoneboundSoles', 2).powerTemplateId).toBe('movement-safe-movement');
    expect(pick('stoneboundSoles', 2).displayName).toBe('Stone-Sure Step');
    expect(pick('stoneboundSoles', 3).powerTemplateId).toBe('empower-buff-armor');
    expect(pick('stoneboundSoles', 3).displayName).toBe('Stoneweave Guard');

    const tree = buildEchoArtifactTree(getEchoArtifact('stoneboundSoles')!);
    const l1Rows = (tree.nodes[0].itemData.system as any).levelProgression as any[];
    expect(l1Rows[0].name).toBe('Anchoring Stance I');
    expect(l1Rows[0].effect).toMatch(/32 Temporary HP/);
    expect(l1Rows[0].effect).not.toMatch(/Immovable/i);
    const l4Rows = (tree.nodes[3].itemData.system as any).levelProgression as any[];
    const stance = l4Rows.find((r: any) => String(r.name).includes('Anchoring Stance'));
    expect(stance?.effect).toMatch(/77 Temporary HP/);
  });

  it('Wyrm Scales Heavy: Dragon Wings + Wyrm Scales armor buff + Might ARMOR Support', () => {
    expect(pick('wyrmScalesHeavy', 1).powerTemplateId).toBe('movement-flight');
    expect(pick('wyrmScalesHeavy', 1).displayName).toBe('Dragon Wings');

    const l2Pick = pick('wyrmScalesHeavy', 2);
    expect(l2Pick.kind).toBe('power');
    expect(l2Pick.powerTemplateId).toBe('ab-armor');
    expect(l2Pick.displayName).toBe('Wyrm Scales');

    // ARMOR Stone Power lives in the Might pool since the Vitality pool was
    // aligned with the rules table (TempHP / Damage Negation / Remove Scar /
    // Extend Active Buff). Might is slot-legal for Body artifacts.
    const l3 = pick('wyrmScalesHeavy', 3);
    expect(l3.kind).toBe('stoneFunction');
    expect(l3.stoneFunction).toEqual({
      kind: 'stonePowerSupport',
      attribute: 'might',
      stonePowerId: 'might.armor',
    });

    const tree = buildEchoArtifactTree(getEchoArtifact('wyrmScalesHeavy')!);
    const l2Rows = (tree.nodes[1].itemData.system as any).levelProgression as any[];
    expect(l2Rows.find((r: any) => r.name === 'Wyrm Scales I')?.effect).toContain('+8 Armor');
    expect(l2Rows.find((r: any) => r.name === 'Wyrm Scales I')?.powerTemplateId).toBe('ab-armor');
    const l5Rows = (tree.nodes[4].itemData.system as any).levelProgression as any[];
    expect(l5Rows.find((r: any) => r.name === 'Wyrm Scales II')?.effect).toContain('+20 Armor');
  });

  it('Serpent Scales: Dragon Wings + Serpent Evasion (ab-evade) + EVADE Stone Support', () => {
    expect(pick('wyrmScalesLight', 1).powerTemplateId).toBe('movement-flight');
    expect(pick('wyrmScalesLight', 1).displayName).toBe('Dragon Wings');

    const l2Pick = pick('wyrmScalesLight', 2);
    expect(l2Pick.kind).toBe('power');
    expect(l2Pick.powerTemplateId).toBe('ab-evade');
    expect(l2Pick.displayName).toBe('Serpent Evasion');
    expect(l2Pick.stageTemplateIds).toBeUndefined();
    expect(l2Pick.stageNames).toEqual([
      'Serpent Evasion I',
      'Serpent Evasion II',
      'Serpent Evasion III',
    ]);

    const l3 = pick('wyrmScalesLight', 3);
    expect(l3.kind).toBe('stoneFunction');
    expect(l3.stoneFunction).toEqual({
      kind: 'stonePowerSupport',
      attribute: 'agility',
      stonePowerId: 'agility.evade',
    });

    const tree = buildEchoArtifactTree(getEchoArtifact('wyrmScalesLight')!);
    expect(tree.folderName).toBe('Serpent Scales');
    const l2Rows = (tree.nodes[1].itemData.system as any).levelProgression as any[];
    expect(l2Rows.some((r: any) => r.name === 'Serpent Evasion I')).toBe(true);
    const l5Rows = (tree.nodes[4].itemData.system as any).levelProgression as any[];
    const evasionII = l5Rows.find((r: any) => r.name === 'Serpent Evasion II');
    expect(evasionII?.powerTemplateId).toBe('ab-evade');
    expect(evasionII?.effect).toMatch(/\+20 Evade/);
    expect(l5Rows.some((r: any) => /Mobility Extension/i.test(r.name))).toBe(false);
    const l10 = (tree.nodes[9].itemData.system as any).levelProgression as any[];
    expect(l10.some((r: any) => r.name === 'Artifact Awakening')).toBe(true);
    expect(l10.some((r: any) => /True Serpent/i.test(String(r.name)))).toBe(false);
  });

  it('Dragon Claws bind Instant AoE Lacerate and ST Push+Weapon Tail Sweep', () => {
    const l2 = pick('dragonClaws', 2);
    const l3 = pick('dragonClaws', 3);
    expect(l2.powerTemplateId).toBe('active-melee-aoe-damage-t4');
    expect(l2.chosenSpecial?.key).toBe('lacerate');
    expect(l3.powerTemplateId).toBe('active-melee-control-push-pull');
    expect(l3.chosenSpecial?.key).toBe('push');
    const tree = buildEchoArtifactTree(getEchoArtifact('dragonClaws')!);
    const l2Rows = (tree.nodes[1].itemData.system as any).levelProgression as any[];
    const spiral = l2Rows.find((r) => String(r.name).includes('Rending Spiral'));
    expect(spiral?.special).toBe('Lacerate(5)');
    expect(spiral?.powerTemplateId).toBe('active-melee-aoe-damage-t4');
    expect(String(spiral?.effect)).toMatch(/no damage/i);
    expect(String(spiral?.aoe)).toMatch(/3/);
    const l5Rows = (tree.nodes[4].itemData.system as any).levelProgression as any[];
    const spiral2 = l5Rows.find((r) => String(r.name).includes('Rending Spiral'));
    expect(spiral2?.special).toBe('Lacerate(9)');
    expect(String(spiral2?.aoe)).toMatch(/5/);
    const l8Rows = (tree.nodes[7].itemData.system as any).levelProgression as any[];
    const spiral3 = l8Rows.find((r) => String(r.name).includes('Rending Spiral'));
    expect(spiral3?.special).toBe('Lacerate(10)');
    expect(String(spiral3?.aoe)).toMatch(/7/);
    const l3Rows = (tree.nodes[2].itemData.system as any).levelProgression as any[];
    const tail = l3Rows.find((r) => String(r.name).includes('Tail Sweep'));
    expect(tail?.powerTemplateId).toBe('active-melee-control-push-pull');
    expect(String(tail?.effect)).toMatch(/Push 8 m/);
    expect(String(tail?.effect)).toMatch(/Weapon Damage/i);
    expect(String(tail?.aoe || '')).not.toMatch(/radius/i);
  });

  it('Oracle: Oracle Field Active Buff Armor + Enemy Evade Reduction Support + Influence Stone Pool', () => {
    expect(pick('oracleFrame', 1).kind).toBe('power');
    expect(pick('oracleFrame', 1).powerTemplateId).toBe('ab-armor');
    expect(pick('oracleFrame', 1).stagePowerLevels).toEqual(['4', '10', '16']);

    const l2 = pick('oracleFrame', 2);
    expect(l2.kind).toBe('stoneFunction');
    expect(l2.displayName).toBe('Oracle Evade Reduction');
    expect(l2.stoneFunction).toEqual({
      kind: 'stonePowerSupport',
      attribute: 'influence',
      stonePowerId: 'influence.enemyEvadeReduction',
    });

    const l3 = pick('oracleFrame', 3);
    expect(l3.kind).toBe('stoneFunction');
    expect(l3.stoneFunction).toEqual({ kind: 'stonePool', attribute: 'influence' });

    const tree = buildEchoArtifactTree(getEchoArtifact('oracleFrame')!);
    const l7Rows = (tree.nodes[6].itemData.system as any).levelProgression as any[];
    const field = l7Rows.find((r) => String(r.name).includes('Oracle Field'));
    expect(field?.name).toBe('Oracle Field III');
    expect(field?.powerTemplateId).toBe('ab-armor');
    expect(field?.effect).toMatch(/\+32 Armor/);
    expect(String(field?.aoe || '')).not.toMatch(/radius/i);
    expect(String(field?.effect || '')).not.toMatch(/allies/i);
  });

  it('Sentinel: Ranged Restoration Active + Resolve Stone Pool + Resolve Healing Support', () => {
    expect(pick('sentinelFrame', 1).kind).toBe('power');
    expect(pick('sentinelFrame', 1).powerTemplateId).toBe('active-ranged-health-level-heal');

    const l2 = pick('sentinelFrame', 2);
    expect(l2.kind).toBe('stoneFunction');
    expect(l2.stoneFunction).toEqual({
      kind: 'stonePool',
      attribute: 'resolve',
      poolStages: [2, 6, 11],
    });

    const l3 = pick('sentinelFrame', 3);
    expect(l3.kind).toBe('stoneFunction');
    expect(l3.stoneFunction).toEqual({
      kind: 'stonePowerSupport',
      attribute: 'resolve',
      stonePowerId: 'resolve.healing',
      supportStages: [3, 8, 8],
    });
  });

  it('R-05: Sentinel Frame stages Ranged ST Restoration at PL 4 / 10 / 16 (no Single Heal)', () => {
    const def = getEchoArtifact('sentinelFrame')!;
    const picks = buildEchoProgressionPicks(def) as any[];
    expect(picks[0].powerTemplateId).toBe('active-ranged-health-level-heal');
    const rows = resolveFullLevelProgression(def.levelProgression, picks as any, {
      preferAuthored: true,
    }).filter((r: any) => /Single Restoration/.test(r.name)) as any[];
    expect(rows.map((r) => r.level)).toEqual([1, 4, 7]);
    expect(rows[0].effect).toMatch(/\b2 full Scarred Health Bars\b/);
    expect(rows[1].effect).toMatch(/\b6 full Scarred Health Bars\b/);
    expect(rows[2].effect).toMatch(/\b10 full Scarred Health Bars\b/);
    for (const r of rows) {
      expect(r.range).toBe('8 m');
      expect(r.powerTemplateId).not.toMatch(/single-heal/);
      expect(r.effect).not.toMatch(/\d+d8/);
    }
  });

  it('R-05: Ringchain Hearth Circle / Remembered Hands are Restoration rows with template ids', () => {
    const def = getEchoArtifact('ringchainOfKeptNames')!;
    const byName = (n: string) => def.levelProgression.find((r: any) => r.name === n) as any;
    expect(byName('Hearth Circle I')).toMatchObject({ powerTemplateId: 'active-melee-aoe-restoration', aoe: 'Radius 2 m' });
    expect(byName('Hearth Circle II')).toMatchObject({ powerTemplateId: 'active-melee-aoe-restoration', aoe: 'Radius 4 m' });
    expect(byName('Hearth Circle I').effect).toMatch(/up to 2 Scarred Health Bars/);
    expect(byName('Hearth Circle II').effect).toMatch(/up to 10 Scarred Health Bars/);
    expect(byName('Remembered Hands I')).toMatchObject({ powerTemplateId: 'active-ranged-health-level-heal' });
    expect(byName('Remembered Hands I').effect).toMatch(/up to 6 Scarred Health Bars/);
    expect(byName('Remembered Hands II').effect).toMatch(/up to 10 Scarred Health Bars/);
    for (const row of def.levelProgression as any[]) {
      expect(`${row.effect} ${row.special}`).not.toMatch(/Healing Aura|Single Target Heal|\d+d8 HP/);
    }
  });

  it('exposes all three Stone Functions as level-gated picks on every node', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('sentinelFrame')!);
    for (const node of tree.nodes) {
      const picks = (node.itemData.system as any).progressionPicks as any[];
      const stoneFns = picks.filter((p) => p.kind === 'stoneFunction');
      expect(stoneFns).toHaveLength(2);
    }
  });
});

describe('Echo Artifact tree builder — Stone Function auto-fill', () => {
  it('Dragon Claws carry a slot-legal Might stone support + matching L1 pick', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('dragonClaws')!);
    // The Stone Function unlocks at level 1, so it is active on every node.
    for (const node of tree.nodes) {
      const sys = node.itemData.system as any;
      expect(sys.stoneFunction).toEqual({
        kind: 'stonePowerSupport',
        attribute: 'might',
        stonePowerId: 'might.meleeDamage',
      });
      const l1 = (sys.progressionPicks as any[]).find((p) => p.level === 1);
      expect(l1.kind).toBe('stoneFunction');
      expect(l1.stoneFunction.stonePowerId).toBe('might.meleeDamage');
    }
  });

  it('gates the ARMOR Stone Support by pick level on Wyrm Scales Heavy', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('wyrmScalesHeavy')!);
    expect((tree.nodes[0].itemData.system as any).stoneFunction).toBeNull();
    const picks = (tree.nodes[0].itemData.system as any).progressionPicks as any[];
    const l3 = picks.find((p) => p.level === 3);
    expect(l3.kind).toBe('stoneFunction');
    expect(l3.stoneFunction).toEqual({
      kind: 'stonePowerSupport',
      attribute: 'might',
      stonePowerId: 'might.armor',
    });
  });

  it('omits a Stone Function for artifacts without a slot-legal one (Elorian Stride)', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('elorianStride')!);
    for (const node of tree.nodes) {
      expect((node.itemData.system as any).stoneFunction).toBeNull();
    }
  });

  it('Elorian Stride maps reflex, cling, and Crit Support to editable picks', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('elorianStride')!);
    const l3 = (tree.nodes[2].itemData.system as any).levelProgression.map((r: any) => r.name);
    expect(l3).toEqual(['Otherworld Reflex I', 'Elorian Cling I', 'Crit Support I']);

    const picks = (tree.nodes[0].itemData.system as any).progressionPicks as any[];
    const byLevel = (lvl: number) => picks.find((p) => p.level === lvl);
    expect(byLevel(1).kind).toBe('power');
    expect(byLevel(1).powerTemplateId).toBe('reaction-evade');
    expect(byLevel(1).stagePowerLevels).toBeUndefined();
    expect(byLevel(2).powerTemplateId).toBe('movement-wall-walk');
    // Crit Support is a catalog Stone Function pick (editable), not authored Focus.
    expect(byLevel(3).kind).toBe('stoneFunction');
    expect(byLevel(3).displayName).toBe('Crit Support');
    expect(byLevel(3).stoneFunction).toMatchObject({
      kind: 'stonePowerSupport',
      attribute: 'agility',
      stonePowerId: 'agility.crit',
      supportStages: [3, 6, 9],
    });
    expect((tree.nodes[0].itemData.system as any).extraStoneFunctions ?? []).toEqual([]);

    const reflexEffectAt = (nodeLevel: number) =>
      ((tree.nodes[nodeLevel - 1].itemData.system as any).levelProgression.find((r: any) =>
        /Otherworld Reflex/.test(r.name),
      )?.effect as string) || '';
    expect(reflexEffectAt(1)).toMatch(/\+4 Evade/);
    expect(reflexEffectAt(4)).toMatch(/\+10 Evade/);
    expect(reflexEffectAt(7)).toMatch(/\+16 Evade/);

    const clingEffectAt = (nodeLevel: number) =>
      ((tree.nodes[nodeLevel - 1].itemData.system as any).levelProgression.find((r: any) =>
        /Elorian Cling/.test(r.name),
      )?.effect as string) || '';
    expect(clingEffectAt(2)).toContain('10 m');
    expect(clingEffectAt(5)).toContain('25 m');
    expect(clingEffectAt(8)).toContain('28 m');

    const critEffectAt = (nodeLevel: number) =>
      ((tree.nodes[nodeLevel - 1].itemData.system as any).levelProgression.find((r: any) =>
        /Crit Support/.test(r.name),
      )?.effect as string) || '';
    expect(critEffectAt(3)).toMatch(/pre-fills Rank 2/i);
    expect(critEffectAt(6)).toMatch(/pre-fills Rank 3/i);
    const critRowAt9 = (tree.nodes[8].itemData.system as any).levelProgression.find((r: any) =>
      /Crit Support/.test(r.name),
    );
    expect(critRowAt9?.type).toBe('Stone Power Support');
    expect(critRowAt9?.effect).toMatch(/pre-fills Rank 4/i);
  });

  it('Elorian Stride Evade (+1..+5 paired bands) and Movement (L4+) base values scale per spec', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('elorianStride')!);
    const bvAt = (lvl: number, label: string) =>
      (tree.nodes[lvl - 1].itemData.system as any).baseValues.find((b: any) => b.label === label);
    expect(bvAt(1, 'Evade').value).toBe(1);
    expect(bvAt(2, 'Evade').value).toBe(1);
    expect(bvAt(3, 'Evade').value).toBe(2);
    expect(bvAt(4, 'Evade').value).toBe(2);
    expect(bvAt(9, 'Evade').value).toBe(5);
    expect(bvAt(10, 'Evade').value).toBe(5);
    expect(bvAt(3, 'Movement')).toBeUndefined();
    expect(bvAt(4, 'Movement').value).toBe(1);
    expect(bvAt(6, 'Movement').value).toBe(2);
    expect(bvAt(8, 'Movement').value).toBe(3);
    expect(bvAt(10, 'Movement').value).toBe(4);
  });
});

describe('Echo Artifact tree builder — Titan Scars', () => {
  it('Medium Echo Armor stores only Armor on A (L1 bonus +1, total 9)', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('titanScars')!);
    const bvs = (tree.nodes[0].itemData.system as any).baseValues;
    const armor = bvs.find((b: any) => b.type === 'bodyArmor');
    const evade = bvs.find((b: any) => b.type === 'evade');
    expect(armor.value).toBe(1);
    expect(armor.armorWeightClass).toBe('medium');
    expect(evade).toBeUndefined();
    expect((tree.nodes[9].itemData.system as any).baseValues.find((b: any) => b.type === 'bodyArmor').value).toBe(10);
    expect((tree.nodes[0].itemData.system as any).artifactArmor.type).toBe('medium');
  });

  it('renders Titan Growth / Titan Might Support / Titan Healing Support', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('titanScars')!);
    const l3rows = (tree.nodes[2].itemData.system as any).levelProgression as any[];
    expect(l3rows.map((r) => r.name)).toEqual([
      'Titan Growth I',
      'Titan Might I',
      'Titan Healing I',
    ]);

    const growth = l3rows.find((r) => r.name === 'Titan Growth I');
    expect(String(growth.type)).toMatch(/Transformation/i);
    expect(String(growth.effect)).toMatch(/Growth 1/i);

    const picks = (tree.nodes[0].itemData.system as any).progressionPicks as any[];
    const l2pick = picks.find((p) => p.level === 2);
    expect(l2pick.kind).toBe('stoneFunction');
    expect(l2pick.stoneFunction.kind).toBe('stonePowerSupport');
    expect(l2pick.stoneFunction.attribute).toBe('might');
    expect(l2pick.stoneFunction.stonePowerId).toBe('might.meleeDamage');
    expect(picks.find((p) => p.level === 1).kind).toBe('authored');
    const l3pick = picks.find((p) => p.level === 3);
    expect(l3pick.kind).toBe('stoneFunction');
    expect(l3pick.stoneFunction.kind).toBe('stonePowerSupport');
    expect(l3pick.stoneFunction.attribute).toBe('vitality');
    expect(l3pick.stoneFunction.stonePowerId).toBe('vitality.removeScar');
  });

  it('Titan Growth upgrades by L7 and keeps Artifact Awakening at L10', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('titanScars')!);
    const l7 = (tree.nodes[6].itemData.system as any).levelProgression as any[];
    const growth7 = l7.find((r) => r.name === 'Titan Growth III');
    expect(growth7).toBeTruthy();
    expect(String(growth7.effect)).toMatch(/Growth 3|Size|Armor|Damage/i);

    const l10 = (tree.nodes[9].itemData.system as any).levelProgression.map((r: any) => r.name);
    expect(l10).toContain('Artifact Awakening');
    expect(l10.some((n: string) => /True Titan/i.test(n))).toBe(false);
  });
});

describe('Echo Artifact tree builder — Dragon Head', () => {
  it('has Bite damage, Head Armor, and Predator Sense', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('dragonHead')!);
    const l1 = (tree.nodes[0].itemData.system as any).baseValues;
    expect(l1.map((b: any) => b.type)).toEqual(['weaponDamage', 'headArmor', 'sense']);
    expect(l1[0].value).toBe('1d8');
    expect(l1.find((b: any) => b.label === 'Head Armor')?.value).toBe(1);
    expect(l1.find((b: any) => b.label === 'Predator Sense')?.value).toBe('20 m');

    const l10bv = (tree.nodes[9].itemData.system as any).baseValues;
    expect(l10bv.find((b: any) => b.label === 'Head Armor')?.value).toBe(5);
  });

  it('exposes Breath / Roar / Recovery from authored progression', () => {
    const tree = buildEchoArtifactTree(getEchoArtifact('dragonHead')!);
    const l3 = (tree.nodes[2].itemData.system as any).levelProgression.map((r: any) => r.name);
    expect(l3).toEqual(['Breath Weapon I', 'Draconic Roar I', 'Draconic Recovery I']);

    const l10 = (tree.nodes[9].itemData.system as any).levelProgression.map((r: any) => r.name);
    expect(l10).toContain('Artifact Awakening');
    expect(l10.some((n: string) => /True Dragon Head/i.test(n))).toBe(false);
    expect(l10).toHaveLength(4);
  });
});
