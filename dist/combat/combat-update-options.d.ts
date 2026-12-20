/**
 * Foundry `Combat#update` option keys used by Mastery combat hooks.
 *
 * When initiative is re-sorted after Stone Powers (or combat launch),
 * `combat.turn` jumps to the highest-init combatant. That must NOT expire
 * "this turn" stone bonuses (Martial Damage, Evade, Armor, …) that were just
 * bought for the round — those last until that actor's own spotlight ends.
 */
export declare const MASTERY_SKIP_TURN_BONUS_CLEAR: "masterySkipTurnBonusClear";
/**
 * Undo restore: the turn/round jump only puts the encounter back. Turn-end,
 * turn-start and round-advance effects must not run for it.
 */
export declare const MASTERY_COMBAT_UNDO: "masteryCombatUndo";
/** Defer Turn: the spotlight moves on but the deferred Turn is not completed. */
export declare const MASTERY_DEFER_TURN: "masteryDeferTurn";
/** True when an `updateCombat` came from an undo restore. */
export declare function isCombatUndoUpdate(options: unknown): boolean;
/**
 * Whether leaving the previous spotlight should expire per-turn stone bonuses.
 * Administrative turn jumps (initiative sync, round wrap) must return false.
 */
export declare function shouldClearTurnStoneBonuses(opts: {
    skipFlag?: boolean;
    roundChanged?: boolean;
    prevSpotlightId?: string | null;
    newSpotlightId?: string | null;
}): boolean;
//# sourceMappingURL=combat-update-options.d.ts.map