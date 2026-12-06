/**
 * Core v0.9.9.8 (Prompt 06b) — seed Memories + safe Perception XP refund.
 *
 * Idempotent via actor flag `memoriesV0998Migrated`.
 * Never double-refunds Perception XP already credited by Prompt 1.
 */

import {
  createBackgroundMemory,
  ensureCharacterMemories,
  MEMORY_BACKGROUND_TITLE,
  readMemories,
  type MemoryRecord,
} from '../rules/memories.js';
import {
  isCharacterPerceptionSpec,
  stripCharacterPerceptionSpec,
} from '../rules/specializations.js';
import {
  PERCEPTION_DETECTION_BACKUP_FLAG,
  PERCEPTION_DETECTION_MIGRATED_FLAG,
  perceptionXpRefundForSpec,
} from './perception-detection-migration.js';

export const MEMORIES_V0998_MIGRATED_FLAG = 'memoriesV0998Migrated' as const;

export interface MemoriesPerceptionXpActorChange {
  actorId: string;
  actorName: string;
  actorType: string;
  alreadyMigrated: boolean;
  memoriesSeeded: boolean;
  backgroundSeededFromNotes: boolean;
  bankedXpBefore: number;
  bankedXpAfter: number;
  bankedXpRefund: number;
  perceptionAction:
    | 'strip-and-refund'
    | 'skip-already-refunded'
    | 'credit-from-backup'
    | 'report-no-data'
    | 'n/a';
  notes: string[];
}

export interface MemoriesPerceptionXpPlan {
  changes: MemoriesPerceptionXpActorChange[];
  totalBankedXpRefund: number;
  actorsTouched: number;
  dryRun: boolean;
}

function actorAlreadyMigrated(actor: any): boolean {
  try {
    return !!actor?.getFlag?.('mastery-system', MEMORIES_V0998_MIGRATED_FLAG);
  } catch {
    return false;
  }
}

function perceptionMigratedMeta(actor: any): { at?: string; bankedXpRefund?: number } | null {
  try {
    const flag = actor?.getFlag?.('mastery-system', PERCEPTION_DETECTION_MIGRATED_FLAG);
    return flag && typeof flag === 'object' ? flag : flag ? { at: String(flag) } : null;
  } catch {
    return null;
  }
}

function perceptionBackup(actor: any): {
  removedPerception?: Array<{ id?: string; name?: string; rank?: number; xpInvested?: number }>;
  bankedXpBefore?: number;
  bankedXpRefund?: number;
} | null {
  try {
    const flag = actor?.getFlag?.('mastery-system', PERCEPTION_DETECTION_BACKUP_FLAG);
    return flag && typeof flag === 'object' ? flag : null;
  } catch {
    return null;
  }
}

function expectedRefundFromRemoved(
  removed: Array<{ rank?: number; xpInvested?: number }>,
): number {
  let total = 0;
  for (const rem of removed) {
    total += perceptionXpRefundForSpec(rem);
  }
  return total;
}

export function planMemoriesPerceptionXpMigration(
  actors: any[],
  opts?: { dryRun?: boolean },
): MemoriesPerceptionXpPlan {
  const dryRun = opts?.dryRun !== false;
  const changes: MemoriesPerceptionXpActorChange[] = [];
  let totalBankedXpRefund = 0;

  for (const actor of actors) {
    const type = String(actor?.type || '');
    if (type !== 'character') continue;

    const already = actorAlreadyMigrated(actor);
    const system = actor?.system ?? {};
    const notes: string[] = [];
    const bankedBefore = Math.max(0, Math.floor(Number(system?.points?.xp) || 0));
    const change: MemoriesPerceptionXpActorChange = {
      actorId: String(actor?.id ?? ''),
      actorName: String(actor?.name ?? actor?.id ?? 'Actor'),
      actorType: type,
      alreadyMigrated: already,
      memoriesSeeded: false,
      backgroundSeededFromNotes: false,
      bankedXpBefore: bankedBefore,
      bankedXpAfter: bankedBefore,
      bankedXpRefund: 0,
      perceptionAction: 'n/a',
      notes,
    };

    if (already) {
      notes.push('Already migrated (memoriesV0998Migrated) — skipped.');
      changes.push(change);
      continue;
    }

    // --- Memories seed ---
    const existing = readMemories(system);
    const hasBackground = existing.some((m) => m.kind === 'background');
    if (!hasBackground || !Array.isArray(system.memories) || system.memories.length === 0) {
      const ensured = ensureCharacterMemories(system);
      change.memoriesSeeded = true;
      const seedNotes = String(system?.notes?.background ?? '').trim();
      change.backgroundSeededFromNotes = !!seedNotes && !hasBackground;
      notes.push(
        change.backgroundSeededFromNotes
          ? `Seeded Background Story from notes.background (${seedNotes.length} chars).`
          : 'Seeded empty Background Story Memory.',
      );
      void ensured;
    } else {
      notes.push('Memories already present — background kept.');
    }

    // --- Perception XP (safe, no double refund) ---
    const rawSpecs = Array.isArray(system.specializations)
      ? system.specializations
      : system.specializations && typeof system.specializations === 'object'
        ? Object.values(system.specializations)
        : [];
    const stillPresent = rawSpecs.filter((s: any) => isCharacterPerceptionSpec(s));
    const migratedMeta = perceptionMigratedMeta(actor);
    const backup = perceptionBackup(actor);
    const backupRemoved = Array.isArray(backup?.removedPerception) ? backup!.removedPerception! : [];
    const expectedFromBackup = expectedRefundFromRemoved(backupRemoved);
    const creditedAlready = Math.max(0, Math.floor(Number(migratedMeta?.bankedXpRefund) || 0));

    if (stillPresent.length) {
      let refund = 0;
      for (const rem of stillPresent) refund += perceptionXpRefundForSpec(rem);
      change.bankedXpRefund = refund;
      change.bankedXpAfter = bankedBefore + refund;
      change.perceptionAction = 'strip-and-refund';
      notes.push(
        `Perception Spec still present (ranks ${stillPresent
          .map((s: any) => s.rank)
          .join(', ')}) — strip and refund ${refund} Banked XP.`,
      );
    } else if (backupRemoved.length && expectedFromBackup > creditedAlready) {
      const delta = expectedFromBackup - creditedAlready;
      change.bankedXpRefund = delta;
      change.bankedXpAfter = bankedBefore + delta;
      change.perceptionAction = 'credit-from-backup';
      notes.push(
        `Backup ranks present; prior refund ${creditedAlready} vs ladder ${expectedFromBackup} — credit delta ${delta}.`,
      );
    } else if (migratedMeta) {
      // Prompt 1 already ran — do not double-credit even if backup ranks are missing.
      change.perceptionAction = 'skip-already-refunded';
      notes.push(
        `perceptionDetectionMigrated set (credited ${creditedAlready}` +
          (backupRemoved.length ? `, backup ladder ${expectedFromBackup}` : '') +
          ') — skip XP.',
      );
    } else if (!backupRemoved.length) {
      change.perceptionAction = 'report-no-data';
      notes.push('No Perception Spec and no backup ranks — report only; invent no XP.');
    } else {
      change.perceptionAction = 'skip-already-refunded';
      notes.push(
        `Perception already handled (credited ${creditedAlready}, expected ${expectedFromBackup}) — skip XP.`,
      );
    }

    totalBankedXpRefund += change.bankedXpRefund;
    changes.push(change);
  }

  return {
    changes,
    totalBankedXpRefund,
    actorsTouched: changes.filter(
      (c) =>
        !c.alreadyMigrated &&
        (c.memoriesSeeded || c.bankedXpRefund > 0 || c.perceptionAction === 'strip-and-refund'),
    ).length,
    dryRun,
  };
}

export function formatMemoriesPerceptionXpReport(plan: MemoriesPerceptionXpPlan): string {
  const lines: string[] = [
    `# Memories + Perception XP migration (${plan.dryRun ? 'DRY RUN' : 'APPLIED'})`,
    '',
    `Characters listed: ${plan.changes.length}`,
    `Characters with pending changes: ${plan.actorsTouched}`,
    `Total Banked XP to refund: ${plan.totalBankedXpRefund}`,
    '',
  ];
  for (const c of plan.changes) {
    lines.push(`## ${c.actorName} (${c.actorType} · ${c.actorId})`);
    if (c.alreadyMigrated) {
      lines.push('- Already migrated — skipped.');
      lines.push('');
      continue;
    }
    for (const n of c.notes) lines.push(`- ${n}`);
    lines.push(
      `- Banked XP: ${c.bankedXpBefore} → ${c.bankedXpAfter} (+${c.bankedXpRefund}) · action=${c.perceptionAction}`,
    );
    lines.push('');
  }
  return lines.join('\n');
}

export async function applyMemoriesPerceptionXpMigration(
  actors: any[],
): Promise<MemoriesPerceptionXpPlan> {
  const plan = planMemoriesPerceptionXpMigration(actors, { dryRun: false });
  const now = new Date().toISOString();

  for (const change of plan.changes) {
    if (change.alreadyMigrated) continue;
    const actor = actors.find((a) => String(a?.id) === change.actorId);
    if (!actor) continue;

    const system = actor.system ?? {};
    const updates: Record<string, unknown> = {};

    // Seed / normalize Memories
    const ensured = ensureCharacterMemories(system);
    let memories: MemoryRecord[] = ensured.memories;
    if (!memories.some((m) => m.kind === 'background')) {
      memories = [createBackgroundMemory(String(system?.notes?.background ?? '')), ...memories];
    } else {
      memories = memories.map((m) =>
        m.kind === 'background' ? { ...m, title: MEMORY_BACKGROUND_TITLE } : m,
      );
    }
    updates['system.memories'] = memories;

    if (change.perceptionAction === 'strip-and-refund') {
      const stripped = stripCharacterPerceptionSpec(system);
      if (stripped.changed) {
        updates['system.specializations'] = stripped.specializations;
      }
      if (change.bankedXpRefund > 0) {
        updates['system.points.xp'] = change.bankedXpAfter;
      }
      // Align Prompt 1 flags if Spec was still present
      await actor.setFlag('mastery-system', PERCEPTION_DETECTION_MIGRATED_FLAG, {
        at: now,
        bankedXpRefund: change.bankedXpRefund,
      });
    } else if (change.perceptionAction === 'credit-from-backup' && change.bankedXpRefund > 0) {
      updates['system.points.xp'] = change.bankedXpAfter;
      const prior = perceptionMigratedMeta(actor);
      const priorCredit = Math.max(0, Math.floor(Number(prior?.bankedXpRefund) || 0));
      await actor.setFlag('mastery-system', PERCEPTION_DETECTION_MIGRATED_FLAG, {
        at: now,
        bankedXpRefund: priorCredit + change.bankedXpRefund,
      });
    }

    if (Object.keys(updates).length) {
      await actor.update(updates);
    }
    await actor.setFlag('mastery-system', MEMORIES_V0998_MIGRATED_FLAG, {
      at: now,
      bankedXpRefund: change.bankedXpRefund,
      perceptionAction: change.perceptionAction,
      memoriesSeeded: change.memoriesSeeded,
    });
  }

  return plan;
}

export function collectWorldCharactersForMemoriesMigration(): any[] {
  const game = (globalThis as any).game;
  const list: any[] = [];
  for (const a of game?.actors ?? []) {
    if (String(a?.type || '') === 'character') list.push(a);
  }
  return list;
}
