/**
 * Burned is no longer a Stone state (Regelwerk 7: Ready / Exhausted / Sealed).
 * Leftover `stonePools.<pool>.burned` counts become Sealed — both returned on
 * Safe Haven Rest — and the field is removed. Idempotent; GM only.
 */
/** Dotted-path updates folding Burned into Sealed; empty when nothing is stored. */
export declare function burnedToSealedUpdates(system: any): Record<string, unknown>;
export declare function runBurnedStonesMigration(): Promise<number>;
//# sourceMappingURL=burned-stones-migration.d.ts.map