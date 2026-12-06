import { describe, expect, it } from 'vitest';
import {
  planMemoriesPerceptionXpMigration,
} from '../src/migrations/memories-perception-xp-migration.js';
import { perceptionXpRefundForSpec } from '../src/migrations/perception-detection-migration.js';

function fakeActor(partial: Record<string, unknown>) {
  const flags: Record<string, any> = { ...(partial.flags as any)?.['mastery-system'] };
  return {
    id: partial.id ?? 'a1',
    name: partial.name ?? 'PC',
    type: 'character',
    system: partial.system ?? {},
    getFlag: (_scope: string, key: string) => flags[key],
    setFlag: async (_scope: string, key: string, value: unknown) => {
      flags[key] = value;
    },
  };
}

describe('memories + perception XP migration (06b)', () => {
  it('seeds Background Story when memories missing', () => {
    const actor = fakeActor({
      system: { points: { xp: 0 }, notes: { background: 'Once a scout.' }, specializations: [] },
    });
    const plan = planMemoriesPerceptionXpMigration([actor], { dryRun: true });
    const change = plan.changes[0]!;
    expect(change.memoriesSeeded).toBe(true);
    expect(change.backgroundSeededFromNotes).toBe(true);
    expect(change.perceptionAction).toBe('report-no-data');
    expect(change.bankedXpRefund).toBe(0);
  });

  it('strips remaining Perception Spec and refunds ladder XP', () => {
    const actor = fakeActor({
      system: {
        points: { xp: 2 },
        specializations: [{ id: 'p1', name: 'Perception', rank: 4 }],
      },
    });
    const plan = planMemoriesPerceptionXpMigration([actor], { dryRun: true });
    const change = plan.changes[0]!;
    expect(change.perceptionAction).toBe('strip-and-refund');
    expect(change.bankedXpRefund).toBe(perceptionXpRefundForSpec({ rank: 4 }));
    expect(change.bankedXpAfter).toBe(2 + 14);
  });

  it('does not double-refund when Prompt 1 already migrated', () => {
    const actor = fakeActor({
      system: { points: { xp: 16 }, specializations: [] },
      flags: {
        'mastery-system': {
          perceptionDetectionMigrated: { at: 'x', bankedXpRefund: 14 },
          perceptionDetectionBackup: {
            removedPerception: [{ id: 'p1', name: 'Perception', rank: 4 }],
            bankedXpBefore: 2,
          },
        },
      },
    });
    const plan = planMemoriesPerceptionXpMigration([actor], { dryRun: true });
    const change = plan.changes[0]!;
    expect(change.perceptionAction).toBe('skip-already-refunded');
    expect(change.bankedXpRefund).toBe(0);
  });

  it('credits ladder delta from backup when prior refund was missing', () => {
    const actor = fakeActor({
      system: { points: { xp: 2 }, specializations: [] },
      flags: {
        'mastery-system': {
          perceptionDetectionMigrated: { at: 'x', bankedXpRefund: 0 },
          perceptionDetectionBackup: {
            removedPerception: [{ id: 'p1', name: 'Perception', rank: 4 }],
          },
        },
      },
    });
    const plan = planMemoriesPerceptionXpMigration([actor], { dryRun: true });
    const change = plan.changes[0]!;
    expect(change.perceptionAction).toBe('credit-from-backup');
    expect(change.bankedXpRefund).toBe(14);
    expect(change.bankedXpAfter).toBe(16);
  });

  it('Rank 2 Perception refunds 0', () => {
    expect(perceptionXpRefundForSpec({ rank: 2 })).toBe(0);
  });
});
