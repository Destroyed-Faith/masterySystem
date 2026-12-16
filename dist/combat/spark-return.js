/**
 * Spark return / Memory recovery / Fractured Self flashbacks (Core v0.9.9.8).
 */
import { CHARACTER_DEAD_FLAG, FLASHBACKS_USED_FLAG, MEMORY_RECOVERY_USED_FLAG, actorInActiveCombat, clearMemoryRestFlags, countMissingMemories, ensureCharacterMemories, flashbacksRemaining, getMissingMemories, isCharacterDead, isMemoriesDeathMovesModuleEnabled, memoryRecoveryUsedThisRest, readMemories, setMemoryStates, } from '../rules/memories.js';
import { performSparkRoll } from '../dice/spark-roll.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
const MODULE_OFF = 'Memories and Death Moves module is disabled.';
/** GM: allow one Memory recovery attempt (player then rolls). */
export async function allowMemoryRecovery(actor) {
    if (!isMemoriesDeathMovesModuleEnabled())
        return { ok: false, error: MODULE_OFF };
    if (!actor || actor.type !== 'character')
        return { ok: false, error: 'Not a character.' };
    const memories = ensureCharacterMemories(actor.system).memories;
    if (countMissingMemories(memories) <= 0) {
        return { ok: false, error: 'No faded Memories.' };
    }
    if (memoryRecoveryUsedThisRest(actor)) {
        return { ok: false, error: 'Recovery already attempted since the last Safe Haven Rest.' };
    }
    await actor.setFlag?.('mastery-system', 'memoryRecoveryPending', true);
    globalThis.ui?.notifications?.info?.(`${actor.name}: Memory recovery allowed — owner may attempt one Spark Roll.`);
    return { ok: true };
}
export async function attemptMemoryRecovery(actor) {
    if (!isMemoriesDeathMovesModuleEnabled())
        return { ok: false, error: MODULE_OFF };
    if (!actor?.isOwner && !globalThis.game?.user?.isGM) {
        return { ok: false, error: 'Only the owner or GM can attempt recovery.' };
    }
    if (memoryRecoveryUsedThisRest(actor)) {
        return { ok: false, error: 'Recovery already used this Safe Haven period.' };
    }
    const pending = !!actor.getFlag?.('mastery-system', 'memoryRecoveryPending');
    if (!pending && !globalThis.game?.user?.isGM) {
        return { ok: false, error: 'GM must allow recovery first.' };
    }
    const missing = getMissingMemories(ensureCharacterMemories(actor.system).memories);
    if (!missing.length)
        return { ok: false, error: 'No missing Memories.' };
    const DialogCls = globalThis.Dialog;
    const opts = missing
        .map((m) => `<option value="${m.id}">${String(m.title).replace(/</g, '&lt;')} (${m.state})</option>`)
        .join('');
    const memoryId = await new Promise((resolve) => {
        new DialogCls({
            title: 'Memory Recovery',
            content: `<p>Choose a faded Memory to recover:</p><select name="mem" class="md-select">${opts}</select>`,
            buttons: {
                ok: {
                    label: 'Spark Roll',
                    callback: (html) => {
                        const root = html?.[0] ?? html;
                        resolve(String(root.querySelector('[name="mem"]')?.value || '') || null);
                    },
                },
                cancel: { label: 'Cancel', callback: () => resolve(null) },
            },
            default: 'ok',
            close: () => resolve(null),
        }).render(true);
    });
    if (!memoryId)
        return { ok: false, error: 'Cancelled.' };
    await actor.setFlag?.('mastery-system', MEMORY_RECOVERY_USED_FLAG, true);
    await actor.unsetFlag?.('mastery-system', 'memoryRecoveryPending');
    const spark = await performSparkRoll(actor, { label: 'Memory Recovery — Spark Roll' });
    if (spark.successes >= 1) {
        const next = setMemoryStates(readMemories(actor.system), [memoryId], 'active');
        await actor.update?.({ 'system.memories': next });
        globalThis.ui?.notifications?.info?.(`${actor.name}: Memory restored to active.`);
    }
    else {
        globalThis.ui?.notifications?.warn?.(`${actor.name}: Recovery failed (no 4 or 8). Attempt consumed.`);
    }
    return { ok: true };
}
/** Fractured Self flashback: Resolve k1 vs TN 8. */
export async function triggerFlashback(actor) {
    if (!isMemoriesDeathMovesModuleEnabled())
        return { ok: false, error: MODULE_OFF };
    if (!globalThis.game?.user?.isGM) {
        return { ok: false, error: 'GM only.' };
    }
    if (actorInActiveCombat(actor)) {
        return { ok: false, error: 'Flashbacks are blocked during combat.' };
    }
    const memories = ensureCharacterMemories(actor.system).memories;
    const missing = countMissingMemories(memories);
    const mr = getRulesMasteryRank(actor);
    const remaining = flashbacksRemaining(actor, missing, mr);
    if (remaining <= 0) {
        return { ok: false, error: 'No flashbacks remaining this Safe Haven period.' };
    }
    const used = Math.max(0, Math.floor(Number(actor.getFlag?.('mastery-system', FLASHBACKS_USED_FLAG)) || 0));
    await actor.setFlag?.('mastery-system', FLASHBACKS_USED_FLAG, used + 1);
    const resolveVal = Math.max(1, Math.floor(Number(actor.system?.attributes?.resolve?.value) || 1));
    const { masteryRoll } = await import('../dice/roll-handler.js');
    const result = await masteryRoll({
        numDice: resolveVal,
        keepDice: 1,
        skill: 0,
        tn: 8,
        label: 'Fractured Self — Flashback',
        flavor: 'Resolve k1 vs TN 8 (no Raises).',
        actorId: String(actor.id),
        isSkillRoll: true,
        rollKind: 'skill',
        poolAttribute: 'resolve',
        raiseModel: 'skill',
        declaredRaiseSlots: 0,
        freeRaisesAvailableAtSuccess: 0,
    });
    const success = Math.floor(Number(result?.total) || 0) >= 8;
    const line = success
        ? 'fängt sich gerade noch / catches themselves just in time'
        : 'die Vergangenheit holt ihn ein / the past catches up with them';
    await globalThis.ChatMessage?.create?.({
        speaker: globalThis.ChatMessage?.getSpeaker?.({ actor }),
        content: `<div class="fractured-self-flashback"><h4>Flashback</h4><p>${line}</p></div>`,
    });
    return { ok: true };
}
/**
 * Funke kehrt zurück — create a new PC Actor from a dead one.
 * Transfers Lifetime XP → Banked, Memories, formerEchoes; leaves artifacts choice.
 */
export async function sparkReturnCreateActor(deadActor) {
    if (!isMemoriesDeathMovesModuleEnabled())
        return { ok: false, error: MODULE_OFF };
    if (!deadActor || deadActor.type !== 'character') {
        return { ok: false, error: 'Not a character.' };
    }
    if (!isCharacterDead(deadActor) && !globalThis.game?.user?.isGM) {
        return { ok: false, error: 'Character is not marked dead.' };
    }
    const deepClone = globalThis.foundry?.utils?.deepClone ??
        ((v) => JSON.parse(JSON.stringify(v)));
    const system = deepClone(deadActor.system ?? {});
    const lifetime = Math.max(0, Math.floor(Number(system.progression?.lifetimeXp) || 0)) ||
        Math.max(0, Math.floor(Number(system.xp?.totalEarned) || 0));
    const mr = getRulesMasteryRank(deadActor);
    const echo = system.echo || {};
    const former = Array.isArray(echo.formerEchoes) ? [...echo.formerEchoes] : [];
    if (echo.key) {
        former.push({
            key: echo.key,
            subChoiceKey: echo.subChoiceKey ?? null,
            name: echo.name || echo.key,
            at: new Date().toISOString(),
        });
    }
    const memories = ensureCharacterMemories(system).memories;
    // Artifact picker: which bound artifacts return (re-paid later from Banked XP).
    const artifactItems = [...(deadActor.items ?? [])].filter((i) => i.type === 'artifact' || i.type === 'echoArtifact' || i.system?.isArtifact);
    const DialogCls = globalThis.Dialog;
    const artOpts = artifactItems
        .map((i) => `<label style="display:block;"><input type="checkbox" name="art" value="${i.id}" checked /> ${String(i.name || i.id).replace(/</g, '&lt;')} (Lv ${Math.max(1, Number(i.system?.level) || 1)})</label>`)
        .join('');
    const keepArtifactIds = await new Promise((resolve) => {
        if (!artifactItems.length) {
            resolve([]);
            return;
        }
        new DialogCls({
            title: 'Funke kehrt zurück — Artifacts',
            content: '<p>Choose Artifacts to bring back (levels must be paid again from Banked XP). Others go to world folder „Zurückgelassene Artefakte“.</p>' +
                `<form style="max-height:240px;overflow:auto;">${artOpts}</form>`,
            buttons: {
                ok: {
                    label: 'Continue',
                    callback: (html) => {
                        const root = html?.[0] ?? html;
                        resolve(Array.from(root.querySelectorAll('input[name="art"]:checked')).map((el) => String(el.value)));
                    },
                },
            },
            default: 'ok',
            close: () => resolve([]),
        }).render(true);
    });
    const keepSet = new Set(keepArtifactIds);
    let folder = [...(globalThis.game?.folders ?? [])].find((f) => f.type === 'Item' && f.name === 'Zurückgelassene Artefakte');
    if (!folder) {
        folder = await globalThis.Folder?.create?.({
            name: 'Zurückgelassene Artefakte',
            type: 'Item',
        });
    }
    for (const item of artifactItems) {
        if (keepSet.has(String(item.id)))
            continue;
        try {
            const data = item.toObject?.() ?? item;
            delete data._id;
            await globalThis.Item?.create?.({ ...data, folder: folder?.id ?? null }, { renderSheet: false });
        }
        catch (err) {
            console.warn('Mastery System | left-behind artifact create failed', err);
        }
    }
    // Attribute XP cost ladder is paid again during creation — bank all lifetime as spendable.
    const newSystem = {
        ...system,
        creation: { ...(system.creation || {}), complete: false },
        points: { ...(system.points || {}), xp: lifetime, xpFree: Math.max(0, Number(system.points?.xpFree) || 0) },
        xp: {
            ...(system.xp || {}),
            totalEarned: lifetime,
            totalSpent: 0,
            freeEarned: Math.max(0, Number(system.xp?.freeEarned) || 0),
            freeSpent: 0,
        },
        progression: {
            ...(system.progression || {}),
            lifetimeXp: lifetime,
        },
        mastery: { ...(system.mastery || {}), rank: mr },
        memories,
        echo: {
            ...echo,
            formerEchoes: former,
        },
        specializations: [],
        disadvantages: [],
    };
    // Clear powers — rebuild via creation.
    const actorData = {
        name: String(deadActor.name || 'Character').replace(/^\[Dead\]\s*/i, '').trim() || 'Returned Spark',
        type: 'character',
        img: deadActor.img,
        system: newSystem,
        flags: {
            'mastery-system': {
                sparkReturnedFrom: deadActor.id,
                at: new Date().toISOString(),
            },
        },
    };
    const created = await globalThis.Actor?.create?.(actorData);
    if (!created)
        return { ok: false, error: 'Failed to create actor.' };
    // Copy kept artifacts onto new actor (levels stay; XP repayment is player responsibility / Banked).
    for (const item of artifactItems) {
        if (!keepSet.has(String(item.id)))
            continue;
        try {
            const data = item.toObject?.() ?? item;
            delete data._id;
            await created.createEmbeddedDocuments?.('Item', [data]);
        }
        catch (err) {
            console.warn('Mastery System | spark return artifact copy failed', err);
        }
    }
    await deadActor.setFlag?.('mastery-system', CHARACTER_DEAD_FLAG, {
        at: new Date().toISOString(),
        sparkReturnedAs: created.id,
    });
    globalThis.ui?.notifications?.info?.(`Spark returned as ${created.name}. Lifetime XP ${lifetime} is Banked; rebuild Professions, Attributes, Powers, Disadvantages.`);
    created.sheet?.render?.(true);
    return { ok: true, actorId: String(created.id) };
}
export { clearMemoryRestFlags };
//# sourceMappingURL=spark-return.js.map