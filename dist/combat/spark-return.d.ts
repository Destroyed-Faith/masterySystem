/**
 * Spark return / Memory recovery / Fractured Self flashbacks (Core v0.9.9.8).
 */
import { clearMemoryRestFlags } from '../rules/memories.js';
/** GM: allow one Memory recovery attempt (player then rolls). */
export declare function allowMemoryRecovery(actor: any): Promise<{
    ok: boolean;
    error?: string;
}>;
export declare function attemptMemoryRecovery(actor: any): Promise<{
    ok: boolean;
    error?: string;
}>;
/** Fractured Self flashback: Resolve k1 vs TN 8. */
export declare function triggerFlashback(actor: any): Promise<{
    ok: boolean;
    error?: string;
}>;
/**
 * Funke kehrt zurück — create a new PC Actor from a dead one.
 * Transfers Lifetime XP → Banked, Memories, formerEchoes; leaves artifacts choice.
 */
export declare function sparkReturnCreateActor(deadActor: any): Promise<{
    ok: boolean;
    actorId?: string;
    error?: string;
}>;
export { clearMemoryRestFlags };
//# sourceMappingURL=spark-return.d.ts.map