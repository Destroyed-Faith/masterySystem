/**
 * Player initiative delay — before your Turn, push your Ini later among PCs.
 * Unavailable after any Attack or Movement Action this Round (Reactions ignored).
 */
/** True when Attack or Movement has been spent this Round (Reactions do not count). */
export declare function hasSpentAttackOrMovementThisRound(actor: any, combat: any): boolean;
/**
 * Player may delay own PC initiative when:
 * - combat is live and stones are ready
 * - combatant is an owned character, not defeated
 * - their Turn is still upcoming this Round (before spotlight)
 * - no Attack / Movement spent this Round
 */
export declare function canPlayerDelayOwnInitiative(combat: any, combatant: any, user: any): boolean;
//# sourceMappingURL=initiative-delay.d.ts.map