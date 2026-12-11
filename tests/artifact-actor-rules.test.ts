import { describe, expect, it } from 'vitest';
import {
  ARTIFACT_LINK_STONE_COST,
  ARTIFACT_MAX_SYSTEM_LEVEL,
  ARTIFACT_UPGRADE_XP_COST,
  artifactLevelXpCost,
  totalArtifactXpToLevel,
  actorStonesCurrent,
  artifactPowersUnlocked,
  canArtifactLink,
  canSpendArtifactLinkStone,
  canSpendArtifactLinkStoneFromPool,
  listArtifactSpendableStonePools,
  poolSpendableStones,
  artifactExceedsMasteryRankCap,
  getMaxArtifactSystemLevelForMasteryRank,
  getMaxArtifactSpecLevelForMasteryRank,
  canBindDivinityArtifact,
  countBoundDivinityArtifacts,
  getArtifactRank,
  getArtifactBindingKind,
  isArtifactLinkedOnActor,
  isArtifactMechanicallyActive,
  readActorArtifactProgress,
  serializeActorArtifactProgress,
} from '../src/utils/artifact-actor-rules.js';

describe('Artifact constants (new spec)', () => {
  it('activation is free (Artefacts.md — no 1-Stone link)', () => {
    expect(ARTIFACT_LINK_STONE_COST).toBe(0);
  });

  it('uses banded XP costs by target level (L2–3=8, L4–6=16, L7–9=32, L10=64)', () => {
    expect(ARTIFACT_UPGRADE_XP_COST).toBe(8); // deprecated L2/L3 alias
    expect(artifactLevelXpCost(1)).toBe(0);
    expect(artifactLevelXpCost(2)).toBe(8);
    expect(artifactLevelXpCost(3)).toBe(8);
    expect(artifactLevelXpCost(4)).toBe(16);
    expect(artifactLevelXpCost(6)).toBe(16);
    expect(artifactLevelXpCost(7)).toBe(32);
    expect(artifactLevelXpCost(9)).toBe(32);
    expect(artifactLevelXpCost(10)).toBe(64);
    expect(totalArtifactXpToLevel(3)).toBe(16);
    expect(totalArtifactXpToLevel(6)).toBe(64); // L2–3=8+8, L4–6=16×3
    expect(totalArtifactXpToLevel(10)).toBe(8 + 8 + 16 + 16 + 16 + 32 + 32 + 32 + 64);
  });

  it('hard caps system level at 10', () => {
    expect(ARTIFACT_MAX_SYSTEM_LEVEL).toBe(10);
  });
});

describe('getMaxArtifactSystemLevelForMasteryRank', () => {
  it('enforces the MR Artifact Level Gate at every breakpoint', () => {
    expect(getMaxArtifactSystemLevelForMasteryRank(1)).toBe(1);
    expect(getMaxArtifactSystemLevelForMasteryRank(2)).toBe(2);
    expect(getMaxArtifactSystemLevelForMasteryRank(3)).toBe(4);
    expect(getMaxArtifactSystemLevelForMasteryRank(4)).toBe(6);
    expect(getMaxArtifactSystemLevelForMasteryRank(5)).toBe(8);
    expect(getMaxArtifactSystemLevelForMasteryRank(6)).toBe(10);
    expect(getMaxArtifactSystemLevelForMasteryRank(7)).toBe(10);
    expect(getMaxArtifactSystemLevelForMasteryRank(99)).toBe(ARTIFACT_MAX_SYSTEM_LEVEL);
  });

  it('matches min(10, max(1, (MR − 1) × 2))', () => {
    for (let mr = 1; mr <= 12; mr++) {
      expect(getMaxArtifactSystemLevelForMasteryRank(mr)).toBe(
        Math.min(10, Math.max(1, (mr - 1) * 2)),
      );
      expect(getMaxArtifactSpecLevelForMasteryRank(mr)).toBe(
        getMaxArtifactSystemLevelForMasteryRank(mr),
      );
    }
  });

  it('flags over-cap legacy levels without implying a silent reduce', () => {
    expect(artifactExceedsMasteryRankCap(1, 1)).toBe(false);
    expect(artifactExceedsMasteryRankCap(2, 1)).toBe(true);
    expect(artifactExceedsMasteryRankCap(4, 3)).toBe(false);
    expect(artifactExceedsMasteryRankCap(5, 3)).toBe(true);
    expect(artifactExceedsMasteryRankCap(10, 6)).toBe(false);
    expect(artifactExceedsMasteryRankCap(10, 5)).toBe(true);
  });
});

describe('canArtifactLink', () => {
  it('every MR can activate (no rulebook gate)', () => {
    expect(canArtifactLink(1)).toBe(true);
    expect(canArtifactLink(2)).toBe(true);
    expect(canArtifactLink(8)).toBe(true);
  });
});

describe('readActorArtifactProgress', () => {
  const root = 'node-root';
  it('reads object form (linked + nodeId)', () => {
    expect(readActorArtifactProgress({ nodeId: 'a', linked: true }, root)).toEqual({
      nodeId: 'a',
      linked: true,
    });
  });

  it('ignores the retired ultimateUnlocked flag if present in old data', () => {
    expect(readActorArtifactProgress({ nodeId: 'a', linked: true, ultimateUnlocked: true } as any, root)).toEqual({
      nodeId: 'a',
      linked: true,
    });
  });

  it('legacy number falls back to root node, unlinked', () => {
    const out = readActorArtifactProgress(3, root);
    expect(out.nodeId).toBe(root);
    expect(out.linked).toBe(false);
  });
});

describe('artifact link stone helpers', () => {
  it('activation never requires Stones (free per Artefacts.md)', () => {
    expect(canSpendArtifactLinkStone({ system: { stones: { current: 0 } } })).toBe(true);
    expect(canSpendArtifactLinkStoneFromPool({ system: { stonePools: {} } }, 'might')).toBe(true);
  });

  it('sums spendable Ready stones (current already net of sustained)', () => {
    const actor = {
      system: {
        stonePools: {
          // Ready model: current is Ready; sustained held separately.
          might: { current: 1, max: 2, sustained: 1 },
          agility: { current: 1, max: 1, sustained: 0 },
          vitality: { current: 0, max: 0, sustained: 0 },
        },
      },
    };
    expect(actorStonesCurrent(actor)).toBe(2);
    const pools = listArtifactSpendableStonePools(actor);
    expect(pools.map((p) => p.key)).toEqual(['might', 'agility']);
  });

  it('does not double-subtract sustained when current is already Ready', () => {
    const actor = {
      system: {
        stonePools: {
          vitality: { current: 1, max: 3, sustained: 2, sealed: 0, burned: 0 },
        },
      },
    };
    expect(poolSpendableStones(actor, 'vitality')).toBe(1);
  });

  it('clamps legacy gross current (current == max while sustained > 0)', () => {
    const actor = {
      system: {
        stonePools: {
          might: { current: 2, max: 2, sustained: 1 },
        },
      },
    };
    expect(poolSpendableStones(actor, 'might')).toBe(1);
  });

  it('Available follows spent pool.current, capped by Lifetime readyExpected', () => {
    const actor = {
      system: {
        progression: {
          v099Stones: true,
          stoneAssignments: { might: 3, agility: 0, vitality: 0, intellect: 0, resolve: 0, influence: 0, wits: 0 },
          stoneSlotOrder: ['might', 'might', 'might'],
        },
        stonePools: {
          might: { current: 0, max: 1, sustained: 0, sealed: 0, burned: 0 },
        },
      },
    };
    // Spent stones stay spent until Stone Recovery (MR) or end of combat.
    expect(poolSpendableStones(actor, 'might')).toBe(0);
  });

  it('subtracts sealed/burned and summon-hold from Lifetime Ready', () => {
    const actor = {
      system: {
        progression: {
          v099Stones: true,
          stoneAssignments: { vitality: 4, might: 0, agility: 0, intellect: 0, resolve: 0, influence: 0, wits: 0 },
          stoneSlotOrder: ['vitality', 'vitality', 'vitality', 'vitality'],
        },
        stonePools: {
          vitality: { current: 99, max: 1, sustained: 1, sealed: 1, burned: 0 },
        },
      },
    };
    // 4 − sealed1 − burned0 − max(sustained1, summon0) = 2
    expect(poolSpendableStones(actor, 'vitality')).toBe(2);
  });

  it('legacy activation-stone flags do not reserve spendable stones', () => {
    const actor = mockActorWithArtifacts(
      { might: { current: 2, max: 2, sustained: 0 } },
      [{ activated: true, stoneAttr: 'might' }],
    );
    expect(poolSpendableStones(actor, 'might')).toBe(2);
    expect(actorStonesCurrent(actor)).toBe(2);

    const leftover = mockActorWithArtifacts(
      { might: { current: 1, max: 1, sustained: 0 } },
      [{ activated: true, stoneAttr: 'might' }],
    );
    expect(poolSpendableStones(leftover, 'might')).toBe(1);
  });
});

function mockActorWithArtifacts(
  pools: Record<string, { current: number; max: number; sustained?: number }>,
  artifacts: Array<{ activated: boolean; stoneAttr?: string }>,
) {
  return {
    system: { stonePools: pools },
    items: {
      filter: (fn: (i: any) => boolean) =>
        artifacts
          .map((a, index) => ({
            // Distinct ids: bindings are deduplicated per artifact tree/id.
            id: `artifact-${index}`,
            type: 'artifact',
            // A stone is only bound by an artifact that is actually WORN —
            // unequipped/stale copies must release it (self-healing).
            system: { equipped: true },
            getFlag: (_ns: string, key: string) => {
              if (key === 'artifactActivated') return a.activated;
              if (key === 'artifactActivationStoneAttr') return a.stoneAttr;
              return undefined;
            },
          }))
          .filter(fn),
    },
  };
}

describe('isArtifactLinkedOnActor (echo)', () => {
  it('explicit artifactActivated false is the player opt-out', () => {
    const actor = { id: 'a1' };
    const echoItem = {
      type: 'artifact',
      system: { binding: 'echo' },
      getFlag: (_ns: string, key: string) => {
        if (key === 'echoBound') return 'dragonborn';
        if (key === 'artifactActivated') return false;
        return undefined;
      },
    };
    expect(getArtifactBindingKind(echoItem)).toBe('echo');
    expect(isArtifactLinkedOnActor(actor, echoItem)).toBe(false);

    const activeEcho = {
      ...echoItem,
      getFlag: (_ns: string, key: string) => (key === 'artifactActivated' ? true : echoItem.getFlag(_ns, key)),
    };
    expect(isArtifactLinkedOnActor(actor, activeEcho)).toBe(true);
  });

  it('echo items with no activation flag default to active', () => {
    const actor = { id: 'a1' };
    const echoItem = {
      type: 'artifact',
      system: { binding: 'echo' },
      getFlag: (_ns: string, key: string) => (key === 'echoBound' ? 'dragonborn' : undefined),
    };
    expect(isArtifactLinkedOnActor(actor, echoItem)).toBe(true);
  });
});

describe('isArtifactMechanicallyActive', () => {
  it('returns false without linked progress (no game.items)', () => {
    const actor = { id: 'a1', items: [] };
    const item = {
      type: 'artifact',
      id: 'emb1',
      system: { binding: 'echo' },
      getFlag: (_ns: string, key: string) => {
        if (key === 'artifactActivated') return false;
        if (key === 'echoBound') return true;
        return undefined;
      },
    };
    expect(isArtifactMechanicallyActive(actor, item)).toBe(false);
  });
});

describe('artifactPowersUnlocked', () => {
  const actor = { id: 'a1' };
  const makeArtifact = (flags: Record<string, unknown>) => ({
    type: 'artifact',
    system: {},
    getFlag: (_ns: string, key: string) => flags[key],
  });

  it('explicit artifactActivated flag wins', () => {
    expect(artifactPowersUnlocked(actor, makeArtifact({ artifactActivated: true }))).toBe(true);
    expect(artifactPowersUnlocked(actor, makeArtifact({ artifactActivated: false }))).toBe(false);
  });

  it('inactive wired artifact grants no powers (no game.items → unlinked)', () => {
    expect(
      artifactPowersUnlocked(actor, makeArtifact({ evolutionRootItemId: 'root-1' })),
    ).toBe(false);
  });

  it('ad-hoc artifact without activation tracking stays enabled', () => {
    expect(artifactPowersUnlocked(actor, makeArtifact({}))).toBe(true);
  });

  it('non-artifact items are never power sources', () => {
    expect(artifactPowersUnlocked(actor, { type: 'weapon', getFlag: () => true })).toBe(false);
  });
});

describe('Divinity binding cap', () => {
  const makeDivinity = (id: string, binding: 'bound' | 'echo' | 'unbound' = 'bound') => ({
    id,
    type: 'artifact',
    system: { artifactRank: 'divinity', binding },
    getFlag: (_ns: string, key: string) => (key === 'echoBound' && binding === 'echo' ? 'elf' : undefined),
  });

  it('counts bound Divinity artifacts', () => {
    const actor = {
      items: {
        filter: (fn: (i: any) => boolean) => [
          makeDivinity('a'),
          makeDivinity('b', 'unbound'),
          { id: 'c', type: 'artifact', system: { artifactRank: 'artifact', binding: 'bound' } },
        ].filter(fn),
      },
    };
    expect(getArtifactRank(makeDivinity('a'))).toBe('divinity');
    expect(countBoundDivinityArtifacts(actor)).toBe(1);
  });

  it('allows at most one Divinity bind per actor', () => {
    const actor = {
      items: {
        filter: (fn: (i: any) => boolean) => [makeDivinity('existing')].filter(fn),
      },
    };
    expect(canBindDivinityArtifact(actor, makeDivinity('new'))).toBe(false);
    expect(canBindDivinityArtifact(actor, makeDivinity('existing'))).toBe(true);
    expect(canBindDivinityArtifact(actor, { id: 'x', type: 'artifact', system: { artifactRank: 'artifact' } })).toBe(
      true,
    );
  });
});

describe('serializeActorArtifactProgress', () => {
  it('serializes node + linked', () => {
    expect(serializeActorArtifactProgress({ nodeId: 'x', linked: true })).toEqual({
      nodeId: 'x',
      linked: true,
    });
  });

  it('does not emit the retired ultimateUnlocked field', () => {
    const out = serializeActorArtifactProgress({ nodeId: 'x', linked: true }) as Record<string, unknown>;
    expect(out).not.toHaveProperty('ultimateUnlocked');
  });
});
