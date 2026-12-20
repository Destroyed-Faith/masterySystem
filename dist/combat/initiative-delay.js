/**
 * Player initiative delay — before your Turn, push your Ini later among PCs.
 * Unavailable after any Attack or Movement Action this Round (Reactions ignored).
 */
import { getActionEconomyActor, getRoundState, } from './action-economy.js';
import { arePlayerStonesReadyForRound, isEncounterPreparing } from './stone-round-gate.js';
function ownsActor(actor, user) {
    if (!actor || !user)
        return false;
    if (user.isGM)
        return true;
    if (typeof actor.testUserPermission === 'function') {
        return !!actor.testUserPermission(user, 'OWNER');
    }
    return actor.isOwner === true;
}
/** True when Attack or Movement has been spent this Round (Reactions do not count). */
export function hasSpentAttackOrMovementThisRound(actor, combat) {
    const economy = (getActionEconomyActor(actor) ?? actor);
    const rs = getRoundState(economy, combat);
    const attackUsed = Math.max(0, Math.floor(Number(rs.attackActions?.used) || 0));
    const movementUsed = Math.max(0, Math.floor(Number(rs.movementActions?.used) || 0));
    const attackLocked = rs.baseAttackLocked ? 1 : 0;
    return attackUsed + attackLocked > 0 || movementUsed > 0;
}
/**
 * Player may delay own PC initiative when:
 * - combat is live and stones are ready
 * - combatant is an owned character, not defeated
 * - their Turn is still upcoming this Round (before spotlight)
 * - no Attack / Movement spent this Round
 */
export function canPlayerDelayOwnInitiative(combat, combatant, user) {
    if (!combat || !combatant || !user || user.isGM)
        return false;
    if (!combat.started)
        return false;
    if (isEncounterPreparing(combat))
        return false;
    if (!arePlayerStonesReadyForRound(combat))
        return false;
    if (combatant.defeated)
        return false;
    const actor = combatant.actor;
    if (!actor || String(actor.type || '') !== 'character')
        return false;
    if (!ownsActor(actor, user))
        return false;
    if (hasSpentAttackOrMovementThisRound(actor, combat))
        return false;
    const turns = Array.isArray(combat.turns) ? combat.turns : [];
    const currentIdx = Math.floor(Number(combat.turn));
    const myIdx = turns.findIndex((c) => String(c?.id) === String(combatant.id));
    // Strictly before own Turn — once spotlight arrives, delay is gone.
    if (myIdx < 0 || !Number.isFinite(currentIdx) || myIdx <= currentIdx)
        return false;
    return true;
}
//# sourceMappingURL=initiative-delay.js.map