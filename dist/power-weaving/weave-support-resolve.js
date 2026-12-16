/**
 * Resolve a Support-only Power Weaving preset: no Attack/Casting Roll.
 * Applies each woven Heal / Cleanse part to the same willing ally targets.
 */
import { STANDARD_ATTACK_PART_ID } from './weave-types.js';
import { weaveMetaFromOption } from './weave-radial-option.js';
export async function resolveWeaveSupportOnTokens(args) {
    const meta = weaveMetaFromOption(args.option);
    if (!meta || meta.weaveNeedsAttackRoll !== false) {
        return { ok: false, reason: 'Not a Support-only weave.' };
    }
    const caster = args.casterToken?.actor;
    if (!caster)
        return { ok: false, reason: 'Missing caster.' };
    if (!args.targetTokens?.length) {
        return { ok: false, reason: 'No willing ally targets.' };
    }
    const combat = globalThis.game?.combat ?? null;
    // Gate + spend Power Weaving charge (same as attack-card path).
    try {
        const { readPowerWeavingRound, consumePowerWeavingCharge } = await import('./weave-round-state.js');
        const live = readPowerWeavingRound(caster, combat);
        if (!live.available) {
            return {
                ok: false,
                reason: 'Power Weaving is not active — pay the General Stone Ability in Preparation.',
            };
        }
        if (meta.weavePowerItemIds.length > live.maxParts) {
            return {
                ok: false,
                reason: `This weave needs ${meta.weavePowerItemIds.length} Powers; Tier ${live.tier} allows ${live.maxParts}.`,
            };
        }
        const consumed = await consumePowerWeavingCharge(caster, combat);
        if (!consumed) {
            return { ok: false, reason: 'No Power Weaving charges left this Round.' };
        }
    }
    catch (err) {
        console.warn('Mastery System | weave support charge failed', err);
        return { ok: false, reason: 'Power Weaving charge failed.' };
    }
    // Mark every woven Power used this round (skip Standard Attack sentinel).
    if (combat) {
        try {
            const { markPowerUsedThisRound, hasPowerBeenUsedThisRound } = await import('../combat/action-economy.js');
            for (const pid of meta.weavePowerItemIds) {
                if (!pid || pid === STANDARD_ATTACK_PART_ID)
                    continue;
                if (hasPowerBeenUsedThisRound(caster, combat, pid)) {
                    globalThis.ui?.notifications?.warn?.('A woven Power was already used this round.');
                }
                await markPowerUsedThisRound(caster, combat, pid);
            }
        }
        catch (err) {
            console.warn('Mastery System | weave support mark-used failed', err);
        }
    }
    const { isHealPowerItem, resolveHealOnTokens } = await import('../combat/heal-resolution.js');
    const { isCleansePowerItem, resolveCleanseOnTokens } = await import('../combat/cleanse-resolution.js');
    const weaveName = String(args.option.name || meta.weavePresetName || 'Weave');
    let applied = 0;
    for (const part of meta.weaveParts) {
        if (part.kind !== 'power')
            continue;
        const item = caster.items?.get?.(part.itemId) ??
            Array.from(caster.items || []).find((i) => String(i.id) === part.itemId);
        if (!item)
            continue;
        if (isHealPowerItem(item)) {
            await resolveHealOnTokens({
                casterToken: args.casterToken,
                powerItem: item,
                powerName: `${weaveName}: ${item.name || part.name}`,
                targetTokens: args.targetTokens,
            });
            applied += 1;
            continue;
        }
        if (isCleansePowerItem(item)) {
            await resolveCleanseOnTokens({
                casterToken: args.casterToken,
                powerItem: item,
                powerName: `${weaveName}: ${item.name || part.name}`,
                targetTokens: args.targetTokens,
                powerUsageId: String(part.itemId),
                spentAction: args.spentAction === true && applied === 0,
            });
            applied += 1;
            continue;
        }
    }
    if (!applied) {
        // Support weave with no heal/cleanse catalog match: still post a notice.
        try {
            const ChatMessage = globalThis.ChatMessage;
            if (ChatMessage?.create) {
                await ChatMessage.create({
                    speaker: globalThis.ChatMessage?.getSpeaker?.({
                        token: args.casterToken,
                        actor: caster,
                    }),
                    content: `<div class="mastery-weave-support"><h3>${escapeHtml(weaveName)}</h3><p>Support weave applied to ${args.targetTokens.length} ally target(s) (no Attack Roll). Parts: ${escapeHtml(meta.weaveParts.map((p) => p.name).join(' + '))}.</p></div>`,
                });
            }
        }
        catch {
            /* ignore */
        }
        globalThis.ui?.notifications?.info?.(`${weaveName}: Support weave (no Attack Roll).`);
    }
    return { ok: true };
}
function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
//# sourceMappingURL=weave-support-resolve.js.map