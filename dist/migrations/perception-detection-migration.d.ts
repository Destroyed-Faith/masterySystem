/**
 * Core v0.9.9.8 — retire Perception Spec / rename NPC Perception → Detection.
 *
 * PC: strip Perception Spec; refund XP above free Rank 2 into Banked XP
 * (`system.points.xp`). Lifetime XP unchanged.
 * NPC/Summon: rename situational Perception row to Detection (pool/rank kept).
 *
 * Idempotent via actor flag `perceptionDetectionMigrated`.
 */
import { type SpecializationRecord } from '../rules/specializations.js';
export declare const PERCEPTION_DETECTION_MIGRATED_FLAG: "perceptionDetectionMigrated";
export declare const PERCEPTION_DETECTION_BACKUP_FLAG: "perceptionDetectionBackup";
export interface PerceptionDetectionActorChange {
    actorId: string;
    actorName: string;
    actorType: string;
    alreadyMigrated: boolean;
    /** Perception Spec rows removed (PCs). */
    removedPerception: Array<{
        id: string;
        name: string;
        rank: number;
        xpInvested?: number;
    }>;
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
/** XP above free Rank 2 for a Perception Spec row. */
export declare function perceptionXpRefundForSpec(spec: Partial<SpecializationRecord>): number;
export declare function planPerceptionDetectionMigration(actors: any[], opts?: {
    dryRun?: boolean;
}): PerceptionDetectionPlan;
export declare function formatPerceptionDetectionReport(plan: PerceptionDetectionPlan): string;
export declare function applyPerceptionDetectionMigration(actors: any[]): Promise<PerceptionDetectionPlan>;
/** Collect world actors for the migration. */
export declare function collectWorldActorsForPerceptionMigration(): any[];
//# sourceMappingURL=perception-detection-migration.d.ts.map