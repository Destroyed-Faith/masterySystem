/**
 * Core v0.9.9.8 — retire Perception Spec / rename NPC Perception → Detection.
 *
 * PC: strip Perception Spec; refund XP above free Rank 2 into Banked XP
 * (`system.points.xp`). Lifetime XP unchanged.
 * NPC/Summon: rename situational Perception row to Detection (pool/rank kept).
 *
 * Idempotent via actor flag `perceptionDetectionMigrated`.
 */

import {
  isCharacterPerceptionSpec,
  stripCharacterPerceptionSpec,
  type SpecializationRecord,
} from '../rules/specializations.js';
import {
  ensureNpcHasDetection,
  findNpcDetectionSkill,
  isNpcDetectionSkill,
  NPC_DETECTION_SKILL_NAME,
  readSituationalSkills,
} from '../rules/npc-situational-skills.js';
import { specializationXpCostFromTo } from '../rules/skill-raises.js';

export const PERCEPTION_DETECTION_MIGRATED_FLAG = 'perceptionDetectionMigrated' as const;
export const PERCEPTION_DETECTION_BACKUP_FLAG = 'perceptionDetectionBackup' as const;

export interface PerceptionDetectionActorChange {
  actorId: string;
  actorName: string;
  actorType: string;
  alreadyMigrated: boolean;
  /** Perception Spec rows removed (PCs). */
  removedPerception: Array<{ id: string; name: string; rank: number; xpInvested?: number }>;
  /** XP credited to Banked XP (`system.points.xp`). */
  bankedXpRefund: number;
  bankedXpBefore: number;
  bankedXpAfter: number;
  /** NPC/Summon Detection rename details. */
  npcDetection?: {
    beforeName: string;
    afterName: string;
    poolDice: number;
    skillRank: number;
    renamed: boolean;
  };
  notes: string[];
}

export interface PerceptionDetectionPlan {
  changes: PerceptionDetectionActorChange[];
  totalBankedXpRefund: number;
  actorsTouched: number;
  dryRun: boolean;
}

function actorAlreadyMigrated(actor: any): boolean {
  try {
    return !!actor?.getFlag?.('mastery-system', PERCEPTION_DETECTION_MIGRATED_FLAG);
  } catch {
    return false;
  }
}

/** XP above free Rank 2 for a Perception Spec row. */
export function perceptionXpRefundForSpec(spec: Partial<SpecializationRecord>): number {
  const rank = Math.max(0, Math.min(8, Math.floor(Number(spec.rank) || 0)));
  const ladder = specializationXpCostFromTo(2, rank);
  const invested = Number(spec.xpInvested);
  if (Number.isFinite(invested) && invested >= 0) {
    // Prefer stored invested when it matches the ladder; otherwise use ladder from rank.
    const floor = Math.floor(invested);
    if (floor === ladder || (rank <= 2 && floor === 0)) return ladder;
    // If xpInvested looks like "above Rank 2 only", trust it when ≤ ladder.
    if (floor > 0 && floor <= ladder) return floor;
  }
  return ladder;
}

export function planPerceptionDetectionMigration(
  actors: any[],
  opts?: { dryRun?: boolean },
): PerceptionDetectionPlan {
  const dryRun = opts?.dryRun !== false;
  const changes: PerceptionDetectionActorChange[] = [];
  let totalBankedXpRefund = 0;

  for (const actor of actors) {
    const type = String(actor?.type || '');
    if (type !== 'character' && type !== 'npc' && type !== 'summon') continue;

    const already = actorAlreadyMigrated(actor);
    const system = actor?.system ?? {};
    const notes: string[] = [];
    const change: PerceptionDetectionActorChange = {
      actorId: String(actor?.id ?? ''),
      actorName: String(actor?.name ?? actor?.id ?? 'Actor'),
      actorType: type,
      alreadyMigrated: already,
      removedPerception: [],
      bankedXpRefund: 0,
      bankedXpBefore: Math.max(0, Math.floor(Number(system?.points?.xp) || 0)),
      bankedXpAfter: Math.max(0, Math.floor(Number(system?.points?.xp) || 0)),
      notes,
    };

    if (already) {
      notes.push('Already migrated — skipped.');
      changes.push(change);
      continue;
    }

    if (type === 'character') {
      const raw = Array.isArray(system.specializations)
        ? system.specializations
        : system.specializations && typeof system.specializations === 'object'
          ? Object.values(system.specializations)
          : [];
      const removed = raw.filter((s: any) => isCharacterPerceptionSpec(s));
      let refund = 0;
      for (const rem of removed) {
        const amt = perceptionXpRefundForSpec(rem);
        refund += amt;
        change.removedPerception.push({
          id: String(rem.id || ''),
          name: String(rem.name || 'Perception'),
          rank: Math.max(0, Math.floor(Number(rem.rank) || 0)),
          ...(Number.isFinite(Number(rem.xpInvested))
            ? { xpInvested: Math.floor(Number(rem.xpInvested)) }
            : {}),
        });
        notes.push(
          `Remove Perception Rank ${Math.floor(Number(rem.rank) || 0)}` +
            (amt > 0 ? ` → refund ${amt} Banked XP` : ' (≤ Rank 2, no refund)'),
        );
      }
      change.bankedXpRefund = refund;
      change.bankedXpAfter = change.bankedXpBefore + refund;
      totalBankedXpRefund += refund;
      if (!removed.length) notes.push('No Perception Spec on character.');
    } else {
      const skills = readSituationalSkills(system);
      const found = findNpcDetectionSkill(skills);
      if (!found) {
        const ensured = ensureNpcHasDetection(system);
        const det = findNpcDetectionSkill(ensured.skills);
        change.npcDetection = {
          beforeName: '(missing)',
          afterName: NPC_DETECTION_SKILL_NAME,
          poolDice: det?.poolDice ?? 0,
          skillRank: det?.skillRank ?? 0,
          renamed: true,
        };
        notes.push('Seed Detection situational skill.');
      } else if (!isNpcDetectionSkill(found) || found.name !== NPC_DETECTION_SKILL_NAME) {
        change.npcDetection = {
          beforeName: found.name,
          afterName: NPC_DETECTION_SKILL_NAME,
          poolDice: found.poolDice,
          skillRank: found.skillRank,
          renamed: true,
        };
        notes.push(`Rename situational "${found.name}" → Detection (pool ${found.poolDice}, Rank ${found.skillRank}).`);
      } else {
        change.npcDetection = {
          beforeName: found.name,
          afterName: found.name,
          poolDice: found.poolDice,
          skillRank: found.skillRank,
          renamed: false,
        };
        notes.push('Detection row already present.');
      }
    }

    const touched =
      change.removedPerception.length > 0 ||
      change.bankedXpRefund > 0 ||
      !!change.npcDetection?.renamed;
    if (touched || already) changes.push(change);
    else if (notes.length) changes.push(change);
  }

  return {
    changes,
    totalBankedXpRefund,
    actorsTouched: changes.filter((c) => !c.alreadyMigrated && (c.removedPerception.length || c.npcDetection?.renamed || c.bankedXpRefund)).length,
    dryRun,
  };
}

export function formatPerceptionDetectionReport(plan: PerceptionDetectionPlan): string {
  const lines: string[] = [
    `# Perception → Detection migration (${plan.dryRun ? 'DRY RUN' : 'APPLIED'})`,
    '',
    `Actors listed: ${plan.changes.length}`,
    `Actors with pending changes: ${plan.actorsTouched}`,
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
    if (c.removedPerception.length) {
      lines.push(
        `- Banked XP: ${c.bankedXpBefore} → ${c.bankedXpAfter} (+${c.bankedXpRefund})`,
      );
    }
    if (c.npcDetection) {
      lines.push(
        `- Detection: "${c.npcDetection.beforeName}" → "${c.npcDetection.afterName}" (${c.npcDetection.poolDice}k, Rank ${c.npcDetection.skillRank})`,
      );
    }
    lines.push('');
  }
  return lines.join('\n');
}

export async function applyPerceptionDetectionMigration(
  actors: any[],
): Promise<PerceptionDetectionPlan> {
  const plan = planPerceptionDetectionMigration(actors, { dryRun: false });
  const now = new Date().toISOString();

  for (const change of plan.changes) {
    if (change.alreadyMigrated) continue;
    const actor = actors.find((a) => String(a?.id) === change.actorId);
    if (!actor) continue;

    const system = actor.system ?? {};
    const updates: Record<string, unknown> = {};
    const backup: Record<string, unknown> = {
      at: now,
      actorType: change.actorType,
      bankedXpBefore: change.bankedXpBefore,
      removedPerception: change.removedPerception,
      npcDetection: change.npcDetection ?? null,
    };

    if (change.actorType === 'character') {
      const stripped = stripCharacterPerceptionSpec(system);
      if (stripped.changed) {
        backup.specializationsBefore = system.specializations;
        updates['system.specializations'] = stripped.specializations;
      }
      if (change.bankedXpRefund > 0) {
        updates['system.points.xp'] = change.bankedXpAfter;
      }
    } else {
      const ensured = ensureNpcHasDetection(system);
      backup.situationalSkillsBefore = system.situationalSkills;
      updates['system.situationalSkills'] = ensured.skills;
    }

    if (Object.keys(updates).length) {
      await actor.update(updates);
    }
    await actor.setFlag('mastery-system', PERCEPTION_DETECTION_BACKUP_FLAG, backup);
    await actor.setFlag('mastery-system', PERCEPTION_DETECTION_MIGRATED_FLAG, {
      at: now,
      bankedXpRefund: change.bankedXpRefund,
    });
  }

  return plan;
}

/** Collect world actors for the migration. */
export function collectWorldActorsForPerceptionMigration(): any[] {
  const game = (globalThis as any).game;
  const list: any[] = [];
  for (const a of game?.actors ?? []) {
    const t = String(a?.type || '');
    if (t === 'character' || t === 'npc' || t === 'summon') list.push(a);
  }
  return list;
}
