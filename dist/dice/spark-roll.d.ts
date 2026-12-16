/**
 * Spark Roll (Core v0.9.9.8) — MR × d8, no explosions, no rerolls.
 * Faces 4 and 8 are successes; all others fail.
 */
export declare const SPARK_SUCCESS_FACES: Set<number>;
export interface SparkRollResult {
    faces: number[];
    successes: number;
    fails: number;
    masteryRank: number;
}
export declare function isSparkSuccessFace(face: number): boolean;
/** Pure: evaluate a Spark Roll from known faces. */
export declare function evaluateSparkFaces(faces: number[]): Omit<SparkRollResult, 'masteryRank'>;
export declare function rollSparkFaces(masteryRank: number): number[];
export declare function formatSparkRollChatHtml(opts: {
    actorName: string;
    label?: string;
    result: SparkRollResult;
}): string;
/**
 * Roll a Spark Roll for an actor, post a chat card, and return the result.
 */
export declare function performSparkRoll(actor: any, opts?: {
    label?: string;
    whisperToOwners?: boolean;
}): Promise<SparkRollResult>;
//# sourceMappingURL=spark-roll.d.ts.map