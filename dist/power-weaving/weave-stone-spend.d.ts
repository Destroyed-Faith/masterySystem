/**
 * Spend any Ready Stones (Attribute or Colorless) for weave cost.
 * Order: Colorless first, then attribute pools by current descending.
 */
export declare function countAnyReadyStones(actor: any): Promise<number>;
/**
 * Deduct `amount` Ready Stones. Colorless first, then highest current attribute pools.
 */
export declare function spendAnyReadyStones(actor: any, amount: number): Promise<{
    ok: true;
    spent: number;
} | {
    ok: false;
    reason: string;
}>;
//# sourceMappingURL=weave-stone-spend.d.ts.map