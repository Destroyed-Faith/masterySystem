/**
 * Colorless Stone ledger + Round-End Recovery helpers.
 *
 * Pool states are Ready, Exhausted and Sealed only. Stones bound to an Artifact or
 * Summon have left the pool (`stonePools.colorless.bound`) and get no ledger row.
 * Exhausted permanent and Initiative Colorless Stones cost 2 Recovery points
 * each and may return without designation. Sealed and Inspired stones
 * never recover this way. Absorption/granted/Inspired stones vanish when spent.
 * Influence: Inspire lives in `inspire.ts`.
 */
export type ColorlessStoneSource = 'permanent' | 'initiative' | 'absorption' | 'granted' | 'inspired';
export type ColorlessStoneState = 'ready' | 'exhausted' | 'sealed';
export interface ColorlessStoneRow {
    id: string;
    source: ColorlessStoneSource;
    state: ColorlessStoneState;
    temporary: boolean;
}
/**
 * Preparation is still open for Stone Ability activation (Inspire, etc.).
 * Kept under the historical name for existing call sites.
 */
export declare function colorlessRecoveryPreparationOpen(actor: any, combat: {
    id?: string;
    round?: number;
    started?: boolean;
} | null): boolean;
export declare function listColorlessStones(actor: any): ColorlessStoneRow[];
export declare function syncColorlessStoneLedger(actor: any): Promise<ColorlessStoneRow[]>;
/** Sources that can return through Round-End Recovery (2 points each). */
export declare function isRecoverableColorlessSource(source: string): boolean;
/**
 * Exhausted Colorless Stones eligible for Round-End Recovery.
 * Skips Sealed, Inspired, and spent Absorption/granted stones.
 */
export declare function exhaustedRecoverableColorlessIds(actor: any): string[];
/**
 * Restore Exhausted Colorless Stones by id for Round-End Recovery.
 * Permanent and Initiative only.
 */
export declare function restoreExhaustedColorlessStones(actor: any, ids: string[]): Promise<string[]>;
/** Remove a temporary source. */
export declare function expireTemporaryColorlessSource(actor: any, source: 'absorption' | 'granted' | 'initiative' | 'inspired'): Promise<void>;
/** Combat end: drop ledger + legacy Colorless Recovery flags. */
export declare function clearColorlessRecovery(actor: any): Promise<void>;
//# sourceMappingURL=colorless-recovery.d.ts.map