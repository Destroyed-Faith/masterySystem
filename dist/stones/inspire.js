/**
 * Influence Stone Ability: Inspire.
 *
 * Share Ready Inspired Colorless Stones with allies in Preparation, after
 * Absorption Stones arrive and before Confirm. Once per Round. Inspired Stones
 * cannot Round-End recover and expire at combat end. Donor activation Stones
 * become Exhausted through the normal spend path.
 */
import { distanceBetweenActorsMeters } from '../combat/reaction-eligibility.js';
import { listSelectablePlayerActors } from './ally-stone-target.js';
import { colorlessRecoveryPreparationOpen } from './colorless-recovery.js';
import { addInspiredColorlessStones, getInspiredColorlessStones, } from './colorless-stones.js';
export const INSPIRE_STONE_AMOUNTS = [1, 2, 4, 8];
export const INSPIRE_RANGES_M = [8, 16, 24, 32];
export const INSPIRE_DRAFT_FLAG = 'inspireDraft';
export const INSPIRE_GRANTED_FLAG = 'inspireGrantedThisRound';
export function inspireSpec(tier) {
    const t = Math.floor(Number(tier) || 0);
    if (t < 1 || t > 4)
        return null;
    return {
        amount: INSPIRE_STONE_AMOUNTS[t - 1],
        rangeM: INSPIRE_RANGES_M[t - 1],
    };
}
export function inspirePreparationOpen(actor, combat) {
    return colorlessRecoveryPreparationOpen(actor, combat);
}
function worldAndCombatActors() {
    const g = globalThis;
    const out = [];
    const combatants = g.game?.combat?.combatants;
    if (combatants && typeof combatants[Symbol.iterator] === 'function') {
        for (const c of combatants)
            out.push(c);
    }
    const actors = g.game?.actors;
    if (actors && typeof actors[Symbol.iterator] === 'function') {
        for (const a of actors)
            out.push(a);
    }
    return out;
}
function resolveActor(id) {
    const key = String(id || '').trim();
    if (!key)
        return null;
    const g = globalThis;
    const fromCombat = g.game?.combat?.combatants;
    if (fromCombat && typeof fromCombat[Symbol.iterator] === 'function') {
        for (const c of fromCombat) {
            const actor = c?.actor ?? c;
            if (String(actor?.id || '') === key)
                return actor;
        }
    }
    return g.game?.actors?.get?.(key) ?? null;
}
/** Allies (other player characters) within range of the caster. */
export function listInspireAlliesInRange(caster, rangeM) {
    const selfId = String(caster?.id || '');
    const choices = listSelectablePlayerActors(worldAndCombatActors(), selfId).filter((c) => !c.isSelf);
    const out = [];
    for (const choice of choices) {
        const ally = resolveActor(choice.id);
        if (!ally)
            continue;
        try {
            const meters = distanceBetweenActorsMeters(caster, ally);
            if (meters != null && meters > rangeM + 0.05)
                continue;
        }
        catch {
            /* distance unknown — still allow */
        }
        out.push({ id: choice.id, name: choice.name });
    }
    return out;
}
function normalizeGrants(raw, maxAmount) {
    if (!Array.isArray(raw))
        return [];
    const out = [];
    let left = Math.max(0, Math.floor(Number(maxAmount) || 0));
    for (const row of raw) {
        if (left <= 0)
            break;
        const actorId = String(row?.actorId || '').trim();
        const amount = Math.max(0, Math.floor(Number(row?.amount) || 0));
        if (!actorId || amount <= 0)
            continue;
        const take = Math.min(amount, left);
        out.push({ actorId, amount: take });
        left -= take;
    }
    return out;
}
async function promptInspireDistribution(options) {
    const DialogV2 = globalThis.foundry?.applications?.api?.DialogV2;
    if (typeof DialogV2?.prompt !== 'function' || !options.allies.length)
        return null;
    const allyOptions = options.allies
        .map((a) => `<option value="${a.id}">${a.name}</option>`)
        .join('');
    try {
        const result = await DialogV2.prompt({
            window: { title: 'Inspire' },
            content: `<form class="mastery-dialog-form">
        <p class="md-hint">Give ${options.amount} Inspired Colorless Stone(s) to allies within ${options.rangeM} m. Distribute freely.</p>
        <label class="md-label">Ally</label>
        <select name="ally" class="md-select">${allyOptions}</select>
        <label class="md-label">Stones</label>
        <input name="amount" class="md-input" type="number" min="1" max="${options.amount}" value="${options.amount}" />
      </form>`,
            ok: {
                label: 'Give',
                callback: (_event, button) => {
                    const form = button?.form?.elements;
                    return {
                        actorId: String(form?.ally?.value || ''),
                        amount: Math.max(0, Math.floor(Number(form?.amount?.value) || 0)),
                    };
                },
            },
        });
        if (!result?.actorId)
            return null;
        const amount = Math.min(options.amount, Math.max(0, Math.floor(Number(result.amount) || 0)));
        if (amount <= 0)
            return null;
        return [{ actorId: String(result.actorId), amount }];
    }
    catch {
        return null;
    }
}
function readGrantedThisRound(actor, combat) {
    const raw = actor?.getFlag?.('mastery-system', INSPIRE_GRANTED_FLAG);
    if (!raw)
        return 0;
    if (String(raw.combatId || '') !== String(combat?.id || ''))
        return 0;
    if (Math.floor(Number(raw.round) || 0) !== Math.floor(Number(combat?.round) || 0))
        return 0;
    return Math.max(0, Math.floor(Number(raw.amount) || 0));
}
/**
 * Apply Inspire for the chosen Tier. Grants only the difference above stones
 * already given this Round when the player raises the Tier mid-Preparation.
 */
export async function applyInspire(args) {
    const actor = args.actor;
    const combat = args.combat ?? globalThis.game?.combat ?? null;
    const spec = inspireSpec(args.tier);
    if (!spec)
        return { ok: false, granted: 0, reason: 'tier' };
    if (!inspirePreparationOpen(actor, combat)) {
        globalThis.ui?.notifications?.warn?.(`${actor?.name ?? 'Character'}: Inspire can only be activated during a Preparation Phase.`);
        return { ok: false, granted: 0, reason: 'preparation' };
    }
    const already = readGrantedThisRound(actor, combat);
    const need = Math.max(0, spec.amount - already);
    if (need <= 0) {
        return { ok: true, granted: 0 };
    }
    const draft = actor?.getFlag?.('mastery-system', INSPIRE_DRAFT_FLAG);
    let grants = normalizeGrants(draft?.grants, need);
    const allies = listInspireAlliesInRange(actor, spec.rangeM);
    if (!grants.length) {
        const prompted = await promptInspireDistribution({
            caster: actor,
            amount: need,
            rangeM: spec.rangeM,
            allies,
        });
        grants = normalizeGrants(prompted, need);
    }
    if (!grants.length && allies.length) {
        // Tests / no Dialog: give the full remainder to the first in-range ally.
        grants = [{ actorId: allies[0].id, amount: need }];
    }
    if (!grants.length) {
        globalThis.ui?.notifications?.warn?.(`${actor?.name ?? 'Character'}: No ally within ${spec.rangeM} m for Inspire.`);
        return { ok: false, granted: 0, reason: 'target' };
    }
    let granted = 0;
    for (const grant of grants) {
        const target = resolveActor(grant.actorId);
        if (!target)
            continue;
        if (String(target.id || '') === String(actor?.id || ''))
            continue;
        try {
            const meters = distanceBetweenActorsMeters(actor, target);
            if (meters != null && meters > spec.rangeM + 0.05) {
                globalThis.ui?.notifications?.warn?.(`${actor?.name ?? 'Character'}: ${target.name ?? 'Ally'} is beyond Inspire range (${spec.rangeM} m).`);
                continue;
            }
        }
        catch {
            /* distance unknown — still grant */
        }
        const before = getInspiredColorlessStones(target);
        await addInspiredColorlessStones(target, grant.amount);
        const { syncColorlessStoneLedger } = await import('./colorless-recovery.js');
        await syncColorlessStoneLedger(target);
        granted += Math.max(0, getInspiredColorlessStones(target) - before);
    }
    await actor?.setFlag?.('mastery-system', INSPIRE_GRANTED_FLAG, {
        combatId: String(combat?.id || ''),
        round: Math.floor(Number(combat?.round) || 0),
        amount: already + granted,
    });
    await actor?.unsetFlag?.('mastery-system', INSPIRE_DRAFT_FLAG);
    if (granted > 0) {
        globalThis.ui?.notifications?.info?.(`${actor?.name ?? 'Character'}: Inspired allies with ${granted} Colorless Stone(s).`);
    }
    return { ok: granted > 0, granted, reason: granted > 0 ? undefined : 'target' };
}
export async function clearInspireRoundState(actor) {
    await actor?.unsetFlag?.('mastery-system', INSPIRE_DRAFT_FLAG);
    await actor?.unsetFlag?.('mastery-system', INSPIRE_GRANTED_FLAG);
}
//# sourceMappingURL=inspire.js.map