import { describe, expect, it } from 'vitest';
import {
  perceptionXpRefundForSpec,
  planPerceptionDetectionMigration,
} from '../src/migrations/perception-detection-migration.js';

describe('Perception → Detection migration', () => {
  it('refunds ladder XP above free Rank 2', () => {
    expect(perceptionXpRefundForSpec({ rank: 2 })).toBe(0);
    expect(perceptionXpRefundForSpec({ rank: 3 })).toBe(6);
    expect(perceptionXpRefundForSpec({ rank: 4 })).toBe(14);
    expect(perceptionXpRefundForSpec({ rank: 5 })).toBe(24);
  });

  it('plans PC strip + Banked XP and NPC Detection rename', () => {
    const pc = {
      id: 'pc1',
      name: 'Hero',
      type: 'character',
      system: {
        points: { xp: 10 },
        specializations: [
          {
            id: 'perception:perception',
            name: 'Perception',
            field: 'perception',
            rank: 4,
            scope: 'Notice',
          },
          {
            id: 'profession:scout',
            name: 'Wilderness Scout',
            rank: 2,
            scope: 'Scout',
          },
        ],
      },
      getFlag: () => undefined,
    };
    const npc = {
      id: 'npc1',
      name: 'Guard',
      type: 'npc',
      system: {
        situationalSkills: [
          { id: 'nss-perception', name: 'Perception', poolDice: 6, skillRank: 0 },
        ],
      },
      getFlag: () => undefined,
    };
    const plan = planPerceptionDetectionMigration([pc, npc], { dryRun: true });
    const pcChange = plan.changes.find((c) => c.actorId === 'pc1')!;
    expect(pcChange.bankedXpRefund).toBe(14);
    expect(pcChange.bankedXpAfter).toBe(24);
    expect(pcChange.removedPerception[0]?.rank).toBe(4);
    const npcChange = plan.changes.find((c) => c.actorId === 'npc1')!;
    expect(npcChange.npcDetection?.renamed).toBe(true);
    expect(npcChange.npcDetection?.afterName).toBe('Detection');
  });
});
