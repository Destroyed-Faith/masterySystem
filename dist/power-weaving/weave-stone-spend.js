/**
 * Spend any Ready Stones (Attribute or Colorless) for weave cost.
 * Order: Colorless first, then attribute pools by current descending.
 */
import { getStonePool, setStonePool, isFleeLocked, } from '../combat/action-economy.js';
const ATTR_ORDER = [
    'might',
    'agility',
    'vitality',
    'intellect',
    'resolve',
    'influence',
    'wits',
];
export async function countAnyReadyStones(actor) {
    let total = 0;
    try {
        const { getSpendableColorlessStones } = await import('../stones/colorless-stones.js');
        total += getSpendableColorlessStones(actor);
    }
    catch {
        /* ignore */
    }
    for (const attr of ATTR_ORDER) {
        try {
            total += Math.max(0, getStonePool(actor, attr).current);
        }
        catch {
            /* ignore */
        }
    }
    return total;
}
/**
 * Deduct `amount` Ready Stones. Colorless first, then highest current attribute pools.
 */
export async function spendAnyReadyStones(actor, amount) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (n <= 0)
        return { ok: true, spent: 0 };
    const combat = globalThis.game?.combat ?? null;
    try {
        if (combat && isFleeLocked(actor, combat)) {
            return { ok: false, reason: 'Flee: you cannot spend Stones until the start of your next Turn.' };
        }
    }
    catch {
        /* ignore */
    }
    const have = await countAnyReadyStones(actor);
    if (have < n) {
        return { ok: false, reason: `Not enough Ready Stones for the weave (need ${n}, have ${have}).` };
    }
    let remaining = n;
    try {
        const { getSpendableColorlessStones, spendColorlessStones } = await import('../stones/colorless-stones.js');
        const colorless = getSpendableColorlessStones(actor);
        const takeC = Math.min(remaining, colorless);
        if (takeC > 0) {
            const ok = await spendColorlessStones(actor, takeC);
            if (!ok)
                return { ok: false, reason: 'Failed to spend Colorless Stones for the weave.' };
            remaining -= takeC;
        }
    }
    catch {
        /* colorless module optional */
    }
    if (remaining <= 0)
        return { ok: true, spent: n };
    const pools = ATTR_ORDER.map((attr) => ({
        attr,
        current: Math.max(0, getStonePool(actor, attr).current),
    })).sort((a, b) => b.current - a.current);
    for (const pool of pools) {
        if (remaining <= 0)
            break;
        if (pool.current <= 0)
            continue;
        const take = Math.min(remaining, pool.current);
        await setStonePool(actor, pool.attr, pool.current - take);
        remaining -= take;
    }
    if (remaining > 0) {
        return { ok: false, reason: `Could not fully pay weave Stones (short ${remaining}).` };
    }
    return { ok: true, spent: n };
}
//# sourceMappingURL=weave-stone-spend.js.map