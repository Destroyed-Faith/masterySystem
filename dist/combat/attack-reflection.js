/**
 * Parry + Attack Reflection — per-Combat use cap from Mastery Rank (not Power Level).
 */
import { getActionEconomyActor, getRoundState, setRoundState, } from './action-economy.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
/** Uses per Combat = floor(MR / 2), minimum 1 (MR 2–3 → 1, MR 4–5 → 2, MR 6–7 → 3, MR 8 → 4). */
export function attackReflectionUsesPerCombat(masteryRank) {
    const mr = Math.max(1, Math.floor(Number(masteryRank) || 1));
    return Math.max(1, Math.floor(mr / 2));
}
function combatKeyOf(combat) {
    return String(combat?.id ?? '');
}
function readStoredRoundState(actor, combat) {
    const owner = getActionEconomyActor(actor) ?? actor;
    const fromFlag = owner?.getFlag?.('mastery-system', 'roundState');
    if (fromFlag && typeof fromFlag === 'object')
        return fromFlag;
    try {
        const rs = getRoundState(owner, combat ?? null);
        return rs ?? null;
    }
    catch {
        return null;
    }
}
/** Ledger for the current combat (spent count), regardless of round field on roundState. */
export function getAttackReflectionLedger(actor, combat) {
    const key = combatKeyOf(combat);
    const stored = readStoredRoundState(actor, combat);
    const leg = stored?.attackReflectionCombat;
    if (key && leg?.combatKey === key) {
        return {
            combatKey: key,
            spent: Math.max(0, Math.floor(Number(leg.spent) || 0)),
        };
    }
    return { combatKey: key, spent: 0 };
}
export function attackReflectionUsesRemaining(actor, combat) {
    const owner = getActionEconomyActor(actor) ?? actor;
    const granted = attackReflectionUsesPerCombat(getRulesMasteryRank(owner));
    const spent = getAttackReflectionLedger(actor, combat).spent;
    return Math.max(0, granted - spent);
}
export function canSpendAttackReflectionUse(actor, combat) {
    return attackReflectionUsesRemaining(actor, combat) > 0;
}
/** Merge combat-wide reflection ledger into the active round state and persist. */
export async function spendAttackReflectionUse(actor, combat) {
    const key = combatKeyOf(combat);
    if (!key)
        return false;
    if (!canSpendAttackReflectionUse(actor, combat))
        return false;
    const rs = getRoundState(actor, combat);
    const prev = getAttackReflectionLedger(actor, combat);
    rs.attackReflectionCombat = {
        combatKey: key,
        spent: prev.spent + 1,
    };
    await setRoundState(actor, rs);
    return true;
}
/** Copy per-combat reflection ledger when advancing rounds in the same fight. */
export function preserveAttackReflectionLedger(next, previous, combat) {
    const key = combatKeyOf(combat);
    if (!key || !previous)
        return;
    if (String(previous.combatId ?? '') !== key && previous.attackReflectionCombat?.combatKey !== key) {
        return;
    }
    const leg = previous.attackReflectionCombat;
    if (leg?.combatKey === key) {
        next.attackReflectionCombat = {
            combatKey: key,
            spent: Math.max(0, Math.floor(Number(leg.spent) || 0)),
        };
    }
}
//# sourceMappingURL=attack-reflection.js.map