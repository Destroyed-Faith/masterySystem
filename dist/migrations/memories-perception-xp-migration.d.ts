/**
 * Core v0.9.9.8 (Prompt 06b) — seed Memories + safe Perception XP refund.
 *
 * Idempotent via actor flag `memoriesV0998Migrated`.
 * Never double-refunds Perception XP already credited by Prompt 1.
 */
export declare const MEMORIES_V0998_MIGRATED_FLAG: "memoriesV0998Migrated";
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
    perceptionAction: 'strip-and-refund' | 'skip-already-refunded' | 'credit-from-backup' | 'report-no-data' | 'n/a';
    notes: string[];
}
export interface MemoriesPerceptionXpPlan {
    changes: MemoriesPerceptionXpActorChange[];
    totalBankedXpRefund: number;
    actorsTouched: number;
    dryRun: boolean;
}
export declare function planMemoriesPerceptionXpMigration(actors: any[], opts?: {
    dryRun?: boolean;
}): MemoriesPerceptionXpPlan;
export declare function formatMemoriesPerceptionXpReport(plan: MemoriesPerceptionXpPlan): string;
export declare function applyMemoriesPerceptionXpMigration(actors: any[]): Promise<MemoriesPerceptionXpPlan>;
export declare function collectWorldCharactersForMemoriesMigration(): any[];
//# sourceMappingURL=memories-perception-xp-migration.d.ts.map