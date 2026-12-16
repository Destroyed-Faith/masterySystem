/**
 * Absorption — closed premium Passive subsystem (Rules v0.9.9.5).
 *
 * No extra HP. Each Health Bar Scarred by eligible hostile damage is one
 * trigger (max 4 per combat) and grants Temporary Colorless Stones equal to
 * the Passive's stone rate. Stones arrive Ready and expire at combat end.
 */
import { getActionEconomyActor } from './action-economy.js';
const FLAG_SCOPE = 'mastery-system';
const FLAG_TRIGGERS = 'absorptionTriggers';
/** @deprecated Legacy HP-accumulator path — cleared on combat end only. */
const FLAG_ACCUM = 'absorbedDamage';
/** @deprecated Legacy turn-expiry path — cleared on combat end only. */
const FLAG_TEMP_STONE_EXPIRY = 'absorptionStoneExpiry';
function actorItems(actor) {
    const items = actor?.items;
    if (!items)
        return [];
    if (Array.isArray(items))
        return items;
    if (items instanceof Map)
        return Array.from(items.values());
    if (typeof items.values === 'function')
        return Array.from(items.values());
    return [];
}
/** Find the Absorption Passive power item on an actor. */
export function findAbsorptionItem(actor) {
    if (!actor)
        return null;
    for (const item of actorItems(actor)) {
        if (item?.type !== 'power')
            continue;
        if (String(item.system?.templateId ?? '').toLowerCase() === 'passive-absorption') {
            return item;
        }
    }
    return null;
}
/** v0.9.9.5: Absorption grants no extra HP. */
export function absorptionHpPerBar(_actor) {
    return 0;
}
function absorptionLevel(actor) {
    const item = findAbsorptionItem(actor);
    if (!item)
        return 0;
    return Math.max(1, Math.min(16, Math.floor(Number(item.system?.level) || 1)));
}
/** Active Buff: Absorption Stone Increase — printed extra Stones on first trigger/Round. */
export function getAbsorptionStoneIncreaseFromActiveBuff(actor) {
    if (!actor)
        return 0;
    try {
        // Lazy import avoids circular dependency with active-buffs helpers.
        const effects = Array.isArray(actor.effects)
            ? actor.effects
            : typeof actor.effects?.contents !== 'undefined'
                ? Array.from(actor.effects.contents)
                : [];
        let best = 0;
        for (const eff of effects) {
            const flags = eff?.flags?.['mastery-system'] ?? {};
            if (!flags.activeBuff)
                continue;
            const fromMech = Math.floor(Number(flags.mechanics?.absorptionStoneIncrease) || 0);
            const fromFlag = Math.floor(Number(flags.absorptionStoneIncrease) || 0);
            best = Math.max(best, fromMech, fromFlag);
        }
        return Math.max(0, best);
    }
    catch {
        return 0;
    }
}
/**
 * Grant Absorption stones for Health Bars that just became Scarred.
 * Returns stones granted (0 when the Passive is absent or the 4-trigger cap is full).
 */
export async function grantAbsorptionForScarredBars(actor, newlyScarred) {
    const scars = Math.max(0, Math.floor(Number(newlyScarred) || 0));
    if (scars <= 0)
        return 0;
    const owner = getActionEconomyActor(actor) ?? actor;
    const lvl = absorptionLevel(owner);
    if (lvl <= 0)
        return 0;
    const combat = globalThis.game?.combat ?? null;
    if (!combat?.id || !combat.started)
        return 0;
    const prev = owner?.getFlag?.(FLAG_SCOPE, FLAG_TRIGGERS);
    const used = prev && String(prev.combatId) === String(combat.id)
        ? Math.max(0, Math.floor(Number(prev.count) || 0))
        : 0;
    const room = Math.max(0, 4 - used);
    const triggers = Math.min(scars, room);
    if (triggers <= 0)
        return 0;
    const { absorptionStonesPerTrigger } = await import('../utils/powers/templates/passives.js');
    let stones = triggers * absorptionStonesPerTrigger(lvl);
    // Active Buff: Absorption Stone Increase — once on the first eligible trigger this Round.
    const round = Math.max(1, Math.floor(Number(combat.round) || 1));
    const bonusFlag = owner?.getFlag?.(FLAG_SCOPE, 'absorptionBuffBonusRound');
    const bonusAlready = bonusFlag &&
        String(bonusFlag.combatId) === String(combat.id) &&
        Math.floor(Number(bonusFlag.round) || 0) === round;
    if (!bonusAlready) {
        const buffBonus = getAbsorptionStoneIncreaseFromActiveBuff(owner);
        if (buffBonus > 0) {
            stones += buffBonus;
            await owner.setFlag?.(FLAG_SCOPE, 'absorptionBuffBonusRound', {
                combatId: String(combat.id),
                round,
            });
        }
    }
    await owner.setFlag?.(FLAG_SCOPE, FLAG_TRIGGERS, {
        combatId: String(combat.id),
        count: used + triggers,
    });
    if (stones <= 0)
        return 0;
    try {
        const { queueAbsorptionStones } = await import('../stones/colorless-stones.js');
        await queueAbsorptionStones(owner, stones, combat);
        const g = globalThis;
        await g.ChatMessage?.create?.({
            user: g.game?.user?.id,
            speaker: g.ChatMessage?.getSpeaker?.({ actor: owner }),
            content: `<p class="mastery-reaction-msg"><strong>${String(owner.name ?? 'Character')}</strong> absorbs the wound — ` +
                `<strong>${stones} Temporary Colorless Stone${stones === 1 ? '' : 's'}</strong> ` +
                `become Ready in the next Preparation Phase ` +
                `(${triggers} Scarred bar${triggers === 1 ? '' : 's'}; ${used + triggers}/4 triggers this combat).</p>`,
        });
    }
    catch (e) {
        console.warn('Mastery System | Absorption stone grant failed', e);
        return 0;
    }
    return stones;
}
/** Combat end: clear Scar-trigger tracking and any leftover legacy Absorption flags. */
export async function clearAbsorptionForCombat(combat, actors) {
    const list = [];
    if (Array.isArray(actors) && actors.length) {
        list.push(...actors);
    }
    else if (combat?.combatants) {
        for (const c of combat.combatants) {
            if (c?.actor)
                list.push(c.actor);
        }
    }
    if (!list.length)
        return;
    const { dropItemColorlessStones } = await import('../stones/colorless-stones.js');
    const seen = new Set();
    for (const actor of list) {
        const owner = getActionEconomyActor(actor) ?? actor;
        const key = String(owner?.id ?? owner?._id ?? actor?.id ?? '');
        if (key && seen.has(key))
            continue;
        if (key)
            seen.add(key);
        try {
            const flag = owner?.getFlag?.(FLAG_SCOPE, FLAG_TEMP_STONE_EXPIRY);
            const drop = Math.max(0, Math.floor(Number(flag?.count) || 0));
            if (drop > 0)
                await dropItemColorlessStones(owner, drop);
            await owner?.unsetFlag?.(FLAG_SCOPE, FLAG_ACCUM);
            await owner?.unsetFlag?.(FLAG_SCOPE, FLAG_TEMP_STONE_EXPIRY);
            await owner?.unsetFlag?.(FLAG_SCOPE, FLAG_TRIGGERS);
            if (actor && actor !== owner) {
                await actor.unsetFlag?.(FLAG_SCOPE, FLAG_ACCUM);
                await actor.unsetFlag?.(FLAG_SCOPE, FLAG_TEMP_STONE_EXPIRY);
                await actor.unsetFlag?.(FLAG_SCOPE, FLAG_TRIGGERS);
            }
        }
        catch {
            /* best-effort */
        }
    }
}
//# sourceMappingURL=absorption.js.map