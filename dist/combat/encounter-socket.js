/**
 * Encounter dialogs (passives, stone powers, initiative shop) for the
 * owning player — not only the GM. Combat document writes stay on the GM.
 */
import { ENCOUNTER_SOCKET, resolveLiveCombat, shouldShowEncounterDialogLocally, } from './combat-permissions.js';
import { isRelayableActorUpdate, isRelayableMessageUpdate } from './gm-relay.js';
import { canViewerSeeEndTurn } from './end-turn.js';
function requesterMayAdvanceTurn(combat, userId) {
    const user = game.users?.get?.(userId);
    if (!user)
        return false;
    return canViewerSeeEndTurn(combat?.combatant?.actor, user);
}
async function applyRelayedActorUpdate(payload) {
    if (!isRelayableActorUpdate(payload.update))
        return false;
    let actor = null;
    const uuid = String(payload.tokenActorUuid || '');
    if (uuid && typeof globalThis.fromUuid === 'function') {
        try {
            actor = await globalThis.fromUuid(uuid);
        }
        catch {
            actor = null;
        }
    }
    if (!actor && payload.actorId) {
        actor = game.actors?.get?.(payload.actorId) ?? null;
    }
    if (actor?.documentName === 'Token' && actor.actor) {
        actor = actor.actor;
    }
    if (!actor || typeof actor.update !== 'function')
        return false;
    const encoded = payload.update?.['flags.mastery-system.statusJson'];
    if (encoded !== undefined) {
        try {
            const { tokenDocOfActor } = await import('../system/status-target.js');
            const { writeTokenStatusJson } = await import('../system/assign-status.js');
            const token = tokenDocOfActor(actor);
            if (token)
                await writeTokenStatusJson(token, String(encoded));
        }
        catch (err) {
            console.warn('Mastery System | relay token status flag failed', err);
        }
    }
    try {
        await actor.update(payload.update, payload.options || {});
    }
    catch (err) {
        if (encoded === undefined)
            throw err;
        console.warn('Mastery System | relay actor update dropped after token status write', err);
    }
    return true;
}
let socketRegistered = false;
export function registerEncounterSocket() {
    if (socketRegistered)
        return;
    if (typeof game === 'undefined' || !game.socket)
        return;
    socketRegistered = true;
    game.socket.on(ENCOUNTER_SOCKET, (payload) => {
        void handleEncounterSocket(payload);
    });
}
async function handleEncounterSocket(payload) {
    if (!payload || typeof payload !== 'object')
        return;
    if (payload.type === 'raisePlanLive') {
        if (payload.fromUserId && payload.fromUserId === game.user?.id)
            return;
        const { applyRemoteRaisePlan } = await import('./attack-executor.js');
        applyRemoteRaisePlan(payload);
        return;
    }
    if (payload.type === 'regionApplySpecial') {
        if (!game.user?.isGM)
            return;
        try {
            const { handleRegionApplySpecialSocket } = await import('../regions/apply-special-behavior.js');
            await handleRegionApplySpecialSocket(payload);
        }
        catch (err) {
            console.warn('Mastery System | regionApplySpecial socket failed', err);
        }
        return;
    }
    if (payload.action)
        return;
    const { type, combatId, combatantId, actorId, userId, data, finalInitiative, round } = payload;
    if (type === 'gmRelayResult') {
        if (payload.replyTo && payload.replyTo !== game.user?.id && userId !== game.user?.id)
            return;
        const { settleGmRelay } = await import('./gm-relay.js');
        settleGmRelay(String(payload.requestId || ''), !!payload.ok, payload.reason ? String(payload.reason) : undefined);
        return;
    }
    if (type === 'gmTeamworkTransfer' || type === 'gmTeamworkFreeRaises') {
        const { isResponsibleGm } = await import('./gm-relay.js');
        if (!isResponsibleGm())
            return;
        let result;
        try {
            const { handleGmTeamworkRequest } = await import('./teamwork-transactions.js');
            const requester = game.users?.get?.(payload.replyTo) ?? null;
            result = await handleGmTeamworkRequest(payload, requester);
        }
        catch (err) {
            console.error('Mastery System | GM teamwork relay failed', err);
            result = { ok: false, reason: 'write-failed' };
        }
        game.socket?.emit(ENCOUNTER_SOCKET, {
            type: 'gmRelayResult',
            requestId: payload.requestId,
            ok: result.ok,
            reason: result.ok ? undefined : result.reason,
            userId: payload.replyTo,
            replyTo: payload.replyTo,
        });
        return;
    }
    if (type === 'showBlood') {
        if (payload.fromUserId && payload.fromUserId === game.user?.id)
            return;
        try {
            const { showDamageBloodEffect } = await import('../utils/blood-pool.js');
            const scene = canvas?.scene;
            if (payload.sceneId && scene?.id && payload.sceneId !== scene.id)
                return;
            const tokenDoc = scene?.tokens?.get?.(payload.tokenId);
            const token = tokenDoc?.object ?? tokenDoc;
            if (!token)
                return;
            await showDamageBloodEffect(token, {
                barDamage: Number(payload.barDamage) || 0,
                healthLevelLost: !!payload.healthLevelLost,
                bloodColor: payload.bloodColor,
                barMax: payload.barMax,
                skipBroadcast: true,
            });
        }
        catch (err) {
            console.warn('Mastery System | remote blood FX failed', err);
        }
        return;
    }
    // Defender decision routed to the owner / GM client (attack resolves elsewhere).
    if (type === 'remoteDiveForCover') {
        if (!payload.targetUserId || String(payload.targetUserId) !== String(game.user?.id))
            return;
        let ok = false;
        try {
            let actor = null;
            const uuid = String(payload.actorUuid || '');
            if (uuid && typeof globalThis.fromUuid === 'function') {
                try {
                    actor = await globalThis.fromUuid(uuid);
                }
                catch {
                    actor = null;
                }
            }
            if (actor?.documentName === 'Token' && actor.actor)
                actor = actor.actor;
            if (!actor && payload.actorId)
                actor = game.actors?.get?.(String(payload.actorId)) ?? null;
            const tokenId = String(payload.tokenId || '');
            const tok = tokenId ? (canvas?.tokens?.get?.(tokenId) ?? null) : null;
            if (actor) {
                const { promptDiveForCoverEscapeLocal } = await import('./aoe-melee-resolution.js');
                ok = await promptDiveForCoverEscapeLocal(actor, tok);
            }
        }
        catch (err) {
            console.error('Mastery System | remote Dive for Cover failed', err);
            ok = false;
        }
        game.socket?.emit(ENCOUNTER_SOCKET, {
            type: 'gmRelayResult',
            requestId: payload.requestId,
            ok,
            userId: payload.replyTo,
            replyTo: payload.replyTo,
        });
        return;
    }
    if (type === 'gmActorUpdate' ||
        type === 'gmMessageUpdate' ||
        type === 'gmNextTurn' ||
        type === 'gmDelayInitiative' ||
        type === 'gmSetInitiative' ||
        type === 'gmDefeatedPresentation' ||
        type === 'gmTransferEmbeddedItem' ||
        type === 'gmDeleteEmbeddedItem' ||
        type === 'gmUpdateEmbeddedItem' ||
        type === 'gmDeleteMinorMagicByKey' ||
        type === 'gmDeferTurn' ||
        type === 'gmCombatUndo') {
        const { isResponsibleGm } = await import('./gm-relay.js');
        // Several GMs online: only one may apply the write (no double Next Turn).
        if (!isResponsibleGm())
            return;
        let ok = false;
        let reason;
        try {
            if (type === 'gmActorUpdate') {
                ok = await applyRelayedActorUpdate(payload);
            }
            else if (type === 'gmMessageUpdate') {
                const message = game.messages?.get?.(String(payload.messageId || ''));
                if (message && isRelayableMessageUpdate(message, payload.update)) {
                    await message.update(payload.update);
                    ok = true;
                }
            }
            else if (type === 'gmTransferEmbeddedItem') {
                const { applyGmTransferEmbeddedItem } = await import('./gm-relay.js');
                const requester = game.users?.get?.(payload.replyTo);
                ok = await applyGmTransferEmbeddedItem(payload, requester);
            }
            else if (type === 'gmDeleteEmbeddedItem') {
                const actor = game.actors?.get?.(String(payload.actorId || ''));
                const itemId = String(payload.itemId || '');
                const requester = game.users?.get?.(payload.replyTo);
                const owns = !!requester &&
                    !!actor &&
                    (requester.isGM ||
                        (typeof actor.testUserPermission === 'function' &&
                            actor.testUserPermission(requester, 'OWNER')));
                // Creator shatter on another PC: allow when requester owns the item's creator flag.
                let allowed = owns;
                if (!allowed && actor && itemId && requester) {
                    const item = actor.items?.get?.(itemId);
                    const flag = item?.getFlag?.('mastery-system', 'minorMagic') ??
                        item?.flags?.['mastery-system']?.minorMagic;
                    const creatorId = String(flag?.creatorId || '');
                    const creator = creatorId ? game.actors?.get?.(creatorId) : null;
                    allowed =
                        !!creator &&
                            (requester.isGM ||
                                (typeof creator.testUserPermission === 'function' &&
                                    creator.testUserPermission(requester, 'OWNER')));
                }
                if (allowed && actor?.deleteEmbeddedDocuments && itemId) {
                    await actor.deleteEmbeddedDocuments('Item', [itemId]);
                    ok = true;
                }
            }
            else if (type === 'gmUpdateEmbeddedItem') {
                const actor = game.actors?.get?.(String(payload.actorId || ''));
                const item = actor?.items?.get?.(String(payload.itemId || ''));
                const update = payload.update;
                const keys = update && typeof update === 'object' ? Object.keys(update) : [];
                const equipmentOnly = keys.length > 0 &&
                    keys.every((k) => k === 'flags.mastery-system.equipment' ||
                        k.startsWith('flags.mastery-system.equipment.'));
                if (item?.update && equipmentOnly) {
                    await item.update(update);
                    ok = true;
                }
            }
            else if (type === 'gmDeleteMinorMagicByKey') {
                const { applyGmDeleteMinorMagicByKey } = await import('./gm-relay.js');
                const requester = game.users?.get?.(payload.replyTo);
                ok = await applyGmDeleteMinorMagicByKey(payload, requester);
            }
            else if (type === 'gmDefeatedPresentation') {
                const { writeDefeatedPresentation } = await import('./defeated-token.js');
                let actor = null;
                const uuid = String(payload.tokenActorUuid || '');
                if (uuid && typeof globalThis.fromUuid === 'function') {
                    try {
                        actor = await globalThis.fromUuid(uuid);
                    }
                    catch {
                        actor = null;
                    }
                }
                if (!actor && payload.actorId) {
                    actor = game.actors?.get?.(payload.actorId) ?? null;
                }
                if (actor?.documentName === 'Token' && actor.actor) {
                    actor = actor.actor;
                }
                await writeDefeatedPresentation({
                    actor,
                    tokenId: String(payload.tokenId || ''),
                    defeated: !!payload.defeated,
                });
                ok = true;
            }
            else if (type === 'gmNextTurn') {
                const combat = resolveLiveCombat(payload.combatId);
                if (combat && requesterMayAdvanceTurn(combat, payload.replyTo)) {
                    const { gmAdvanceTurn } = await import('./gm-relay.js');
                    ok = await gmAdvanceTurn(combat, String(payload.replyTo || ''), payload.expectedCombatantId ? String(payload.expectedCombatantId) : undefined);
                    if (!ok)
                        reason = 'The Turn could not advance (stones open or deferred Turns pending).';
                }
            }
            else if (type === 'gmDeferTurn') {
                const combat = resolveLiveCombat(payload.combatId);
                const requester = game.users?.get?.(payload.replyTo);
                const id = String(payload.combatantId || '');
                const current = String(combat?.combatant?.id ?? '');
                if (!combat || !requester) {
                    reason = 'Combat not found.';
                }
                else if (!requester.isGM && (id !== current || !requesterMayAdvanceTurn(combat, payload.replyTo))) {
                    reason = 'You can only defer your own current Turn.';
                }
                else {
                    const { deferCombatantTurn } = await import('./turn-defer.js');
                    const res = await deferCombatantTurn(combat, id, String(payload.replyTo || ''));
                    ok = res.ok;
                    if (!res.ok)
                        reason = res.message;
                }
            }
            else if (type === 'gmCombatUndo') {
                const { applyCombatUndo } = await import('./combat-undo.js');
                const res = await applyCombatUndo(payload.combatId, String(payload.replyTo || ''));
                ok = res.ok;
                if (!res.ok)
                    reason = res.message;
            }
            else if (type === 'gmDelayInitiative') {
                const combat = resolveLiveCombat(payload.combatId);
                const combatant = combat?.combatants?.get?.(payload.combatantId) ?? combat?.combatant;
                if (combat &&
                    combatant &&
                    requesterMayAdvanceTurn(combat, payload.replyTo) &&
                    Number.isFinite(Number(payload.initiative))) {
                    const { gmDelayInitiative } = await import('./gm-relay.js');
                    await gmDelayInitiative(combat, combatant, Number(payload.initiative), String(payload.replyTo || ''));
                    ok = true;
                }
            }
            else if (type === 'gmSetInitiative') {
                const combat = resolveLiveCombat(payload.combatId);
                const combatant = combat?.combatants?.get?.(payload.combatantId);
                const requester = game.users?.get?.(payload.replyTo);
                const actor = combatant?.actor;
                const owns = !!requester &&
                    !!actor &&
                    (requester.isGM ||
                        (typeof actor.testUserPermission === 'function' &&
                            actor.testUserPermission(requester, 'OWNER')));
                if (combatant && owns && Number.isFinite(Number(payload.initiative))) {
                    await combatant.update({ initiative: Number(payload.initiative) });
                    const flags = payload.flags;
                    if (flags && typeof flags === 'object') {
                        for (const [key, value] of Object.entries(flags)) {
                            if (value == null)
                                await combatant.unsetFlag?.('mastery-system', key);
                            else
                                await combatant.setFlag?.('mastery-system', key, value);
                        }
                    }
                    ok = true;
                }
            }
        }
        catch (err) {
            console.error('Mastery System | GM relay failed', err);
            ok = false;
        }
        game.socket?.emit(ENCOUNTER_SOCKET, {
            type: 'gmRelayResult',
            requestId: payload.requestId,
            ok,
            reason: ok ? undefined : reason,
            userId: payload.replyTo,
            replyTo: payload.replyTo,
        });
        return;
    }
    if (userId && userId !== game.user?.id)
        return;
    if (type === 'playerStartEncounter') {
        if (!game.user?.isGM)
            return;
        try {
            const { createAndBeginEncounter } = await import('./start-encounter.js');
            await createAndBeginEncounter({
                tokenIds: Array.isArray(payload.tokenIds) ? payload.tokenIds.map(String) : [],
                sceneId: String(payload.sceneId ?? ''),
                openLocally: false,
            });
        }
        catch (err) {
            console.error('Mastery System | Player Start Encounter failed', err);
        }
        return;
    }
    const combat = resolveLiveCombat(combatId);
    if (!combat || (combatId && combat.id !== combatId))
        return;
    switch (type) {
        case 'openPassiveSelection':
        case 'openStonePowers':
        case 'openInitiativeShop': {
            if (!shouldShowEncounterDialogLocally(combat.combatants.get(combatantId)?.actor))
                return;
            try {
                const { resumePlayerEncounterSetup } = await import('./player-encounter-setup.js');
                await resumePlayerEncounterSetup(combat);
            }
            catch (err) {
                console.error('Mastery System | Error resuming player encounter setup', err);
            }
            break;
        }
        case 'passiveSelectionComplete': {
            if (!game.user?.isGM)
                return;
            const { handlePassiveSelectionComplete } = await import('./encounter-start.js');
            await handlePassiveSelectionComplete(combat, actorId, data);
            break;
        }
        case 'stonePowersComplete': {
            if (!game.user?.isGM)
                return;
            const { handleStonePowersComplete } = await import('./stone-powers-flow.js');
            await handleStonePowersComplete(combat, combatantId, Number(round) || combat.round || 1);
            break;
        }
        case 'stoneRecoveryComplete': {
            if (!game.user?.isGM)
                return;
            const { handleStoneRecoveryComplete } = await import('./stone-powers-flow.js');
            await handleStoneRecoveryComplete(combat, combatantId, Number(round) || combat.round || 1);
            break;
        }
        case 'forceEncounterDialog': {
            const combatant = combat.combatants.get(combatantId);
            if (!combatant?.actor || !shouldShowEncounterDialogLocally(combatant.actor))
                return;
            try {
                const { openEncounterDialogLocally } = await import('./encounter-setup-status.js');
                await openEncounterDialogLocally(payload.kind, combatant, combat);
            }
            catch (err) {
                console.error('Mastery System | Forced encounter dialog failed', err);
            }
            break;
        }
        case 'initiativeConfirmed': {
            if (!game.user?.isGM)
                return;
            const { handleInitiativeConfirmed } = await import('./encounter-start.js');
            await handleInitiativeConfirmed(combat, combatantId, Number(finalInitiative) || 0);
            break;
        }
        case 'msShowCarousel': {
            const { CombatCarouselApp } = await import('../ui/combat-carousel.js');
            CombatCarouselApp.open();
            break;
        }
        case 'msRefreshCarousel': {
            const { CombatCarouselApp } = await import('../ui/combat-carousel.js');
            CombatCarouselApp.refresh();
            break;
        }
        default:
            break;
    }
}
//# sourceMappingURL=encounter-socket.js.map