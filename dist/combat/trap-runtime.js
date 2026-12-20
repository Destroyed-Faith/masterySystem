/**
 * Trap Delivery runtime: throw, draw, trigger on movement, combat-end cleanup.
 *
 * Traps live on their owner's Actor flags (`flags.mastery-system.traps`) so a
 * player can lay and clear their own Traps without Scene permissions. Every
 * client draws the Traps it may see; the trigger is resolved by exactly one
 * client (the owner's player viewing the scene, else the GM viewing it).
 */
import { TRAP_FLAG, mustRemoveTrapBeforePlacing, pathHexKeys, readTrapRecords, trapLimit, trapStartsHidden, trapVisibleTo, trappedKeys, trapsAlongPath, isTrapHexFree, } from './trap-rules.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
const FLAG_SCOPE = 'mastery-system';
const HIGHLIGHT_RANGE = 'mastery-trap-throw-range';
const HIGHLIGHT_HOVER = 'mastery-trap-throw-hover';
const TRAP_FILL = 0xd98a1f;
const TRAP_LINE = 0xffd27a;
const g = () => globalThis;
function escapeHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function newTrapId() {
    const rid = g().foundry?.utils?.randomID;
    return typeof rid === 'function' ? rid(12) : `trap${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
function gridOf() {
    return g().canvas?.grid ?? null;
}
function isGridless() {
    const grid = gridOf();
    return !grid || grid.type === g().CONST?.GRID_TYPES?.GRIDLESS;
}
function keyAt(p) {
    const grid = gridOf();
    if (!grid?.getOffset)
        return null;
    const o = grid.getOffset(p);
    if (o?.i === undefined || o?.j === undefined)
        return null;
    return `${o.i},${o.j}`;
}
function centerOfKey(key) {
    const grid = gridOf();
    const [i, j] = key.split(',').map(Number);
    if (!grid || !Number.isFinite(i) || !Number.isFinite(j))
        return null;
    const c = grid.getCenterPoint?.({ i, j });
    if (c && Number.isFinite(c.x) && Number.isFinite(c.y))
        return { x: c.x, y: c.y };
    const tl = grid.getTopLeftPoint?.({ i, j });
    if (!tl)
        return null;
    const size = Number(grid.size) || 100;
    return { x: tl.x + size / 2, y: tl.y + size / 2 };
}
/** Center of a token document placed at top-left (x, y). */
function docCenterAt(tokenDoc, x, y) {
    const size = Number(gridOf()?.size ?? tokenDoc?.parent?.grid?.size ?? 100) || 100;
    const w = Number(tokenDoc?.width ?? 1) * size;
    const h = Number(tokenDoc?.height ?? 1) * size;
    return { x: Number(x) + w / 2, y: Number(y) + h / 2 };
}
function docCenter(tokenDoc) {
    return docCenterAt(tokenDoc, Number(tokenDoc?.x) || 0, Number(tokenDoc?.y) || 0);
}
function sceneTokenDocs(scene) {
    const tokens = scene?.tokens;
    if (!tokens)
        return [];
    return Array.isArray(tokens) ? tokens : Array.from(tokens.values?.() ?? tokens.contents ?? []);
}
/** Every Actor that may hold Traps for this scene (world actors + unlinked tokens). */
function trapOwnerCandidates(scene) {
    const out = [];
    const seen = new Set();
    const add = (a) => {
        if (!a)
            return;
        const uuid = String(a.uuid || a.id || '');
        if (!uuid || seen.has(uuid))
            return;
        seen.add(uuid);
        out.push(a);
    };
    for (const a of Array.from(g().game?.actors ?? []))
        add(a);
    for (const td of sceneTokenDocs(scene)) {
        if (td?.actorLink === false && td.actor)
            add(td.actor);
    }
    return out;
}
export function readActorTraps(actor) {
    return readTrapRecords(actor?.getFlag?.(FLAG_SCOPE, TRAP_FLAG) ?? actor?.flags?.[FLAG_SCOPE]?.[TRAP_FLAG]);
}
async function writeActorTraps(actor, traps) {
    if (!traps.length) {
        await actor.unsetFlag?.(FLAG_SCOPE, TRAP_FLAG);
        return;
    }
    await actor.setFlag(FLAG_SCOPE, TRAP_FLAG, traps);
}
/** All Traps on a scene with their owners. */
export function collectSceneTraps(scene) {
    const sceneId = String(scene?.id || '');
    if (!sceneId)
        return [];
    const out = [];
    for (const owner of trapOwnerCandidates(scene)) {
        for (const trap of readActorTraps(owner)) {
            if (trap.sceneId === sceneId)
                out.push({ owner, trap });
        }
    }
    return out;
}
function viewerCanSee(owned) {
    const user = g().game?.user;
    return trapVisibleTo(owned.trap, { isGM: !!user?.isGM, isOwner: !!owned.owner?.isOwner });
}
function runningCombatOnScene(sceneId) {
    const combat = g().game?.combat;
    if (!combat?.started)
        return null;
    const cs = String(combat.scene?.id ?? combat.sceneId ?? combat._source?.scene ?? '');
    return !cs || cs === sceneId ? combat : null;
}
// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
function trapLayer() {
    const canvas = g().canvas;
    if (!canvas?.ready)
        return null;
    const existing = canvas.msTrapLayer;
    if (existing && !existing.destroyed && existing.parent)
        return existing;
    const PIXI = g().PIXI;
    if (!PIXI?.Container)
        return null;
    const layer = new PIXI.Container();
    layer.eventMode = 'none';
    layer.interactiveChildren = false;
    const primary = canvas.primary;
    if (primary?.addChild) {
        const SORT = primary.constructor?.SORT_LAYERS ?? {};
        const tilesSort = Number(SORT.TILES ?? 500);
        const tokensSort = Number(SORT.TOKENS ?? 700);
        layer.sortLayer = tilesSort + Math.max(1, Math.floor((tokensSort - tilesSort) / 3));
        layer.zIndex = layer.sortLayer;
        primary.addChild(layer);
        primary.sortChildren?.();
    }
    else {
        const host = canvas.tiles?.container ?? canvas.tiles ?? canvas.stage;
        host?.addChild?.(layer);
    }
    canvas.msTrapLayer = layer;
    return layer;
}
function cellShape(center) {
    const grid = gridOf();
    const shape = grid?.getShape?.();
    if (Array.isArray(shape) && shape.length >= 3) {
        const pts = [];
        for (const p of shape)
            pts.push(center.x + Number(p.x), center.y + Number(p.y));
        return pts;
    }
    const r = (Number(grid?.size) || 100) / 2;
    const pts = [];
    for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        pts.push(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r);
    }
    return pts;
}
function drawTrap(gfx, owned) {
    const { trap } = owned;
    const center = centerOfKey(trap.key) ?? { x: trap.x, y: trap.y };
    const size = Number(gridOf()?.size) || 100;
    const hidden = trap.hidden;
    gfx.lineStyle(hidden ? 2 : 3, TRAP_LINE, hidden ? 0.55 : 0.95);
    gfx.beginFill(TRAP_FILL, hidden ? 0.12 : 0.28);
    gfx.drawPolygon(cellShape(center));
    gfx.endFill();
    const d = size * 0.18;
    gfx.lineStyle(hidden ? 2 : 3, TRAP_LINE, hidden ? 0.6 : 1);
    gfx.moveTo(center.x - d, center.y - d);
    gfx.lineTo(center.x + d, center.y + d);
    gfx.moveTo(center.x + d, center.y - d);
    gfx.lineTo(center.x - d, center.y + d);
    gfx.drawCircle(center.x, center.y, d * 1.5);
}
/** Redraw every Trap of the viewed scene that this user may see. */
export function refreshTrapLayer() {
    const canvas = g().canvas;
    if (!canvas?.ready || !canvas.scene)
        return;
    const layer = trapLayer();
    if (!layer)
        return;
    for (const child of [...layer.children]) {
        layer.removeChild(child);
        child.destroy?.();
    }
    const PIXI = g().PIXI;
    if (!PIXI?.Graphics)
        return;
    const traps = collectSceneTraps(canvas.scene).filter(viewerCanSee);
    if (!traps.length)
        return;
    const gfx = new PIXI.Graphics();
    for (const owned of traps)
        drawTrap(gfx, owned);
    layer.addChild(gfx);
}
let throwing = null;
function occupiedKeys(exceptTokenId) {
    const out = new Set();
    for (const td of sceneTokenDocs(g().canvas?.scene)) {
        if (!td?.actor)
            continue;
        const k = keyAt(docCenter(td));
        if (k)
            out.add(k);
    }
    void exceptTokenId;
    return out;
}
function paintKeys(layerId, keys, color, alpha) {
    const grid = gridOf();
    const gridUI = g().canvas?.interface?.grid;
    if (!grid || !gridUI)
        return;
    gridUI.addHighlightLayer?.(layerId);
    gridUI.clearHighlightLayer?.(layerId);
    for (const key of keys) {
        const [i, j] = key.split(',').map(Number);
        if (!Number.isFinite(i) || !Number.isFinite(j))
            continue;
        const tl = grid.getTopLeftPoint?.({ i, j });
        if (!tl)
            continue;
        gridUI.highlightPosition?.(layerId, { x: tl.x, y: tl.y, color, alpha });
    }
}
function endThrow(ok) {
    const state = throwing;
    if (!state)
        return;
    throwing = null;
    const stage = g().canvas?.stage;
    stage?.off?.('pointermove', state.onMove);
    stage?.off?.('pointerdown', state.onDown);
    window.removeEventListener('keydown', state.onKey);
    const gridUI = g().canvas?.interface?.grid;
    gridUI?.clearHighlightLayer?.(HIGHLIGHT_RANGE);
    gridUI?.clearHighlightLayer?.(HIGHLIGHT_HOVER);
    state.resolve(ok);
}
async function chooseTrapToRemove(actor, own) {
    const DialogV2 = g().foundry?.applications?.api?.DialogV2;
    if (!DialogV2?.wait)
        return own[0]?.id ?? null;
    const scenes = g().game?.scenes;
    const rows = own
        .map((t, idx) => {
        const sceneName = scenes?.get?.(t.sceneId)?.name ?? 'Scene';
        return `<label class="pd-choice"><input type="radio" name="trapId" value="${escapeHtml(t.id)}" ${idx === 0 ? 'checked' : ''}/>
        <strong>${escapeHtml(t.powerName)}</strong> <span class="pd-hint">${escapeHtml(sceneName)} · hex ${escapeHtml(t.key)}${t.hidden ? ' · hidden' : ''}</span></label>`;
    })
        .join('');
    const res = await DialogV2.wait({
        window: { title: 'Trap limit reached', icon: 'fa-solid fa-bomb' },
        position: { width: 440 },
        content: `<div class="ms-power-delivery-dialog"><p>${escapeHtml(actor.name)} already has <strong>${own.length}</strong> Trap(s) (limit = Mastery Rank). Choose one to remove.</p><div class="pd-choices">${rows}</div></div>`,
        rejectClose: false,
        buttons: [
            {
                action: 'ok',
                label: 'Remove and place',
                icon: 'fa-solid fa-check',
                default: true,
                callback: (_ev, button) => {
                    const form = button?.form ?? button?.closest?.('form');
                    return String(form?.elements?.namedItem?.('trapId')?.value || '');
                },
            },
            { action: 'cancel', label: 'Cancel', icon: 'fa-solid fa-xmark' },
        ],
    });
    return typeof res === 'string' && res && res !== 'cancel' ? res : null;
}
async function buildTrapRecord(actor, item, key, sceneId, hidden, combatId) {
    const { loadPowerSnapshotForItem, snapshotToDamageFormula, snapshotToSpecialStrings } = await import('./raise-resolution.js');
    const loaded = await loadPowerSnapshotForItem(item);
    const items = Array.from(actor.items ?? []);
    let weapon = null;
    try {
        const { resolveEquippedWeaponForAttackType, isVirtualUnarmedWeapon } = await import('../utils/unarmed-fallback.js');
        weapon = resolveEquippedWeaponForAttackType(items, 'melee', actor);
        if (weapon && isVirtualUnarmedWeapon(weapon))
            weapon = { ...weapon, id: null };
    }
    catch {
        weapon = null;
    }
    const center = centerOfKey(key) ?? { x: 0, y: 0 };
    const radius = loaded.snapshot.hasAoe ? Number(loaded.snapshot.aoeRadiusM) || 0 : 0;
    return {
        id: newTrapId(),
        sceneId,
        key,
        x: center.x,
        y: center.y,
        powerItemId: String(item.id || ''),
        powerName: String(item.name || 'Trap'),
        templateId: String(item.system?.templateId || ''),
        powerLevel: Math.max(1, Math.floor(Number(item.system?.level) || 1)),
        aoeRadiusM: radius > 0 ? radius : null,
        snapshot: loaded.snapshot,
        damage: snapshotToDamageFormula(loaded.snapshot),
        specials: snapshotToSpecialStrings(loaded.snapshot),
        weaponItemId: weapon?.id ? String(weapon.id) : null,
        weaponName: String(weapon?.name || ''),
        hidden,
        combatId,
        placedAt: Date.now(),
    };
}
async function commitThrow(state, key) {
    const { token, option } = state;
    const actor = token.actor;
    const item = option.item;
    const scene = g().canvas?.scene;
    if (!actor || !item || !scene)
        return endThrow(false);
    const combat = runningCombatOnScene(String(scene.id));
    if (combat) {
        const { getAvailableAttackActions } = await import('./action-economy.js');
        if (getAvailableAttackActions(actor, combat) <= 0) {
            g().ui?.notifications?.warn?.('No Attack Actions remaining.');
            return endThrow(false);
        }
    }
    let own = readActorTraps(actor);
    const mr = getRulesMasteryRank(actor);
    if (mustRemoveTrapBeforePlacing(own, mr)) {
        const removeId = await chooseTrapToRemove(actor, own);
        if (!removeId)
            return endThrow(false);
        own = own.filter((t) => t.id !== removeId);
        while (own.length >= trapLimit(mr))
            own = own.slice(1);
    }
    const hidden = trapStartsHidden(!!combat);
    const record = await buildTrapRecord(actor, item, key, String(scene.id), hidden, combat ? String(combat.id) : null);
    if (combat) {
        const { consumeAttackAction, markPowerUsedThisRound, powerUseInstanceIdFromOption } = await import('./action-economy.js');
        const spent = await consumeAttackAction(actor, combat);
        if (!spent) {
            g().ui?.notifications?.warn?.('Could not spend the Attack Action.');
            return endThrow(false);
        }
        const usageId = powerUseInstanceIdFromOption(option);
        if (usageId)
            await markPowerUsedThisRound(actor, combat, usageId);
    }
    await writeActorTraps(actor, [...own, record]);
    endThrow(true);
    const ChatMessage = g().ChatMessage;
    const radius = record.aoeRadiusM ? ` · AoE ${record.aoeRadiusM} m` : '';
    const content = `<div class="mastery-status-tick"><i class="fas fa-bomb"></i> <strong>${escapeHtml(actor.name)}</strong> ${hidden ? 'lays a <strong>hidden</strong> Trap' : 'throws a Trap'}: <strong>${escapeHtml(record.powerName)}</strong> (PL ${record.powerLevel}${radius}${record.weaponName ? ` · ${escapeHtml(record.weaponName)}` : ''}).</div>`;
    try {
        const whisper = hidden
            ? Array.from(g().game?.users ?? [])
                .filter((u) => u.isGM || actor.testUserPermission?.(u, 'OWNER'))
                .map((u) => u.id)
            : undefined;
        await ChatMessage?.create?.({ speaker: ChatMessage.getSpeaker?.({ actor }), content, ...(whisper ? { whisper } : {}) });
    }
    catch {
        /* chat optional */
    }
}
/**
 * Interactive Trap throw for a Trap-delivery Active: highlight empty hexes up
 * to MR m, click to place. In a running combat this spends the Attack Action;
 * outside of combat the Trap is laid hidden (battlefield preparation).
 */
export function startTrapThrow(token, option) {
    return new Promise((resolve) => {
        if (throwing)
            endThrow(false);
        const canvas = g().canvas;
        const actor = token?.actor;
        if (!canvas?.ready || !canvas.scene || !actor || !option?.item) {
            resolve(false);
            return;
        }
        if (isGridless()) {
            g().ui?.notifications?.warn?.('Traps need a gridded scene (hex or square).');
            resolve(false);
            return;
        }
        const mr = getRulesMasteryRank(actor);
        const origin = docCenter(token.document ?? token);
        const originKey = keyAt(origin);
        const occupied = occupiedKeys();
        const trapKeys = trappedKeys(collectSceneTraps(canvas.scene).map((o) => o.trap), String(canvas.scene.id));
        void (async () => {
            const { collectHexKeysWithinStepsFromPoint } = await import('../utils/hex-highlighting.js');
            const { eventWorldPoint } = await import('../utils/grid-snap.js');
            const inRange = collectHexKeysWithinStepsFromPoint(origin, Math.max(1, Math.floor(mr))) ?? new Set();
            const legal = new Set();
            for (const k of inRange) {
                if (k === originKey)
                    continue;
                if (isTrapHexFree(k, occupied, trapKeys))
                    legal.add(k);
            }
            if (!legal.size) {
                g().ui?.notifications?.warn?.('No empty hex within range for a Trap.');
                resolve(false);
                return;
            }
            const onMove = (ev) => {
                if (!throwing)
                    return;
                const k = keyAt(eventWorldPoint(ev));
                paintKeys(HIGHLIGHT_HOVER, k && throwing.legal.has(k) ? [k] : [], 0xffe08a, 0.55);
            };
            const onDown = (ev) => {
                if (!throwing || throwing.busy)
                    return;
                if (ev.button === 2 || ev.button === 1) {
                    endThrow(false);
                    return;
                }
                if (ev.button !== 0)
                    return;
                const k = keyAt(eventWorldPoint(ev));
                if (!k || !throwing.legal.has(k)) {
                    g().ui?.notifications?.warn?.('Choose a highlighted empty hex.');
                    return;
                }
                throwing.busy = true;
                void commitThrow(throwing, k).catch((err) => {
                    console.error('Mastery System | Trap throw failed', err);
                    g().ui?.notifications?.error?.('Trap throw failed — see console.');
                    endThrow(false);
                });
            };
            const onKey = (ev) => {
                if (ev.key === 'Escape')
                    endThrow(false);
            };
            throwing = { token, option, legal, onMove, onDown, onKey, resolve, busy: false };
            paintKeys(HIGHLIGHT_RANGE, legal, TRAP_FILL, 0.3);
            canvas.stage.on('pointermove', onMove);
            canvas.stage.on('pointerdown', onDown);
            window.addEventListener('keydown', onKey);
            const inCombat = !!runningCombatOnScene(String(canvas.scene.id));
            g().ui?.notifications?.info?.(`${option.name || 'Trap'}: click an empty hex within ${mr} m${inCombat ? ' (Attack Action)' : ' — hidden until found (preparation)'}. Esc / right-click cancels.`);
        })();
    });
}
// ---------------------------------------------------------------------------
// Trigger
// ---------------------------------------------------------------------------
const lastKnownTopLeft = new Map();
const consumedTrapIds = new Set();
function rememberTokenPositions(scene) {
    for (const td of sceneTokenDocs(scene)) {
        if (td?.id)
            lastKnownTopLeft.set(String(td.id), { x: Number(td.x) || 0, y: Number(td.y) || 0 });
    }
}
/** True when this client resolves the Trap's trigger (exactly one client). */
function isTriggerExecutor(owner, sceneId) {
    const game = g().game;
    const me = game?.user;
    if (!me)
        return false;
    const users = Array.from(game.users ?? []).filter((u) => u.active);
    const viewing = (u) => String(u.viewedScene ?? '') === sceneId;
    const owners = users
        .filter((u) => !u.isGM && viewing(u) && owner?.testUserPermission?.(u, 'OWNER'))
        .sort((a, b) => String(a.id).localeCompare(String(b.id)));
    if (owners.length)
        return owners[0].id === me.id;
    const gm = game.users?.activeGM ?? users.find((u) => u.isGM) ?? null;
    return !!gm && viewing(gm) && gm.id === me.id;
}
function movementPoints(tokenDoc, changes, options) {
    const id = String(tokenDoc.id);
    const mv = options?.movement?.[id];
    const originTL = mv?.origin && Number.isFinite(Number(mv.origin.x))
        ? { x: Number(mv.origin.x), y: Number(mv.origin.y) }
        : lastKnownTopLeft.get(id) ?? null;
    const dest = {
        x: changes.x !== undefined ? Number(changes.x) : Number(tokenDoc.x),
        y: changes.y !== undefined ? Number(changes.y) : Number(tokenDoc.y),
    };
    const traversal = String(tokenDoc.getFlag?.(FLAG_SCOPE, 'movementTraversal') || '');
    const destCenter = docCenterAt(tokenDoc, dest.x, dest.y);
    if (!originTL || traversal === 'teleport') {
        return originTL ? [docCenterAt(tokenDoc, originTL.x, originTL.y), destCenter] : [destCenter, destCenter];
    }
    const points = [docCenterAt(tokenDoc, originTL.x, originTL.y)];
    const passed = mv?.passed?.waypoints;
    if (Array.isArray(passed)) {
        for (const w of passed) {
            if (Number.isFinite(Number(w?.x)) && Number.isFinite(Number(w?.y))) {
                points.push(docCenterAt(tokenDoc, Number(w.x), Number(w.y)));
            }
        }
    }
    points.push(destCenter);
    return points;
}
function tokenIdsInTrapArea(scene, trap, triggeringTokenId, radiusKeys) {
    if (!radiusKeys)
        return [triggeringTokenId];
    const ids = [];
    for (const td of sceneTokenDocs(scene)) {
        if (!td?.actor || td.hidden && !g().game?.user?.isGM)
            continue;
        const k = keyAt(docCenter(td));
        if (k && radiusKeys.has(k))
            ids.push(String(td.id));
    }
    if (!ids.includes(triggeringTokenId))
        ids.unshift(triggeringTokenId);
    void trap;
    return ids;
}
async function resolveTrapTrigger(owned, tokenDoc) {
    const { owner, trap } = owned;
    const scene = tokenDoc.parent ?? g().canvas?.scene;
    const victim = tokenDoc.actor;
    const ChatMessage = g().ChatMessage;
    const remaining = readActorTraps(owner).filter((t) => t.id !== trap.id);
    await writeActorTraps(owner, remaining);
    try {
        await ChatMessage?.create?.({
            speaker: ChatMessage.getSpeaker?.({ actor: owner }),
            content: `<div class="mastery-status-tick"><i class="fas fa-bomb"></i> <strong>${escapeHtml(victim?.name ?? 'A creature')}</strong> triggers ${trap.hidden ? 'a <strong>hidden</strong> ' : ''}Trap <strong>${escapeHtml(trap.powerName)}</strong> of <strong>${escapeHtml(owner.name)}</strong> — automatic hit, no Raises.</div>`,
        });
    }
    catch {
        /* chat optional */
    }
    let radiusKeys = null;
    if (trap.aoeRadiusM) {
        const { collectHexKeysWithinStepsFromPoint } = await import('../utils/hex-highlighting.js');
        const center = centerOfKey(trap.key) ?? { x: trap.x, y: trap.y };
        radiusKeys = collectHexKeysWithinStepsFromPoint(center, Math.max(0, Math.floor(trap.aoeRadiusM))) ?? null;
    }
    const tokenIds = tokenIdsInTrapArea(scene, trap, String(tokenDoc.id), radiusKeys);
    const { isSpecialOnlyTemplateId } = await import('./damage-transfer.js');
    const powerStillOwned = !!owner.items?.get?.(trap.powerItemId);
    const masteryRank = getRulesMasteryRank(owner);
    const flags = {
        attackType: 'melee',
        costsAction: false,
        trapTrigger: true,
        attackerId: owner.id,
        masteryRank,
        weaponId: trap.weaponItemId,
        forcedWeaponItemId: trap.weaponItemId,
        selectedPowerId: powerStillOwned ? trap.powerItemId : null,
        selectedPowerLevel: trap.powerLevel,
        selectedPowerName: trap.powerName,
        selectedPowerSpecials: trap.specials,
        selectedPowerDamage: trap.damage,
        selectedPowerTemplateId: trap.templateId || undefined,
        specialOnly: isSpecialOnlyTemplateId(trap.templateId) || undefined,
        ignoreWeaponDamage: false,
        powerIsSpell: false,
        tnKind: 'evade',
        ...(trap.snapshot ? { basePowerSnapshot: trap.snapshot } : {}),
        raiseOptions: [],
        npcRaisesDisabled: true,
        declaredRaises: [],
        declaredRaiseSlots: 0,
        freeRaiseSlots: 0,
        successfulRaiseSlots: 0,
    };
    const { resolveAoeMeleeSecondaries } = await import('./aoe-melee-resolution.js');
    await resolveAoeMeleeSecondaries({
        attacker: owner,
        attackerMasteryRank: masteryRank,
        secondaryTokenIds: tokenIds,
        powerBonusDice: 0,
        isSpell: false,
        attackTotal: 9999,
        flags,
        weaponId: trap.weaponItemId,
        declaredRaiseSlots: 0,
        allowDiveForCover: !!trap.aoeRadiusM,
        label: 'Trap',
    });
}
async function onTokenMoved(tokenDoc, changes, options) {
    if (changes?.x === undefined && changes?.y === undefined)
        return;
    const scene = tokenDoc?.parent;
    const canvas = g().canvas;
    const id = String(tokenDoc?.id || '');
    try {
        if (!scene || !canvas?.ready || canvas.scene?.id !== scene.id || isGridless())
            return;
        if (!tokenDoc.actor)
            return;
        const sceneId = String(scene.id);
        const traps = collectSceneTraps(scene).filter((o) => !consumedTrapIds.has(o.trap.id));
        if (!traps.length)
            return;
        const points = movementPoints(tokenDoc, changes, options);
        const size = Number(gridOf()?.size) || 100;
        const keys = pathHexKeys(points, keyAt, size / 6);
        const hit = trapsAlongPath(keys, traps.map((o) => ({ ...o.trap, owned: o })));
        for (const t of hit) {
            const owned = t.owned;
            if (!isTriggerExecutor(owned.owner, sceneId))
                continue;
            if (consumedTrapIds.has(owned.trap.id))
                continue;
            consumedTrapIds.add(owned.trap.id);
            try {
                await resolveTrapTrigger(owned, tokenDoc);
            }
            catch (err) {
                console.error('Mastery System | Trap trigger failed', err);
            }
        }
    }
    finally {
        if (id) {
            lastKnownTopLeft.set(id, {
                x: changes.x !== undefined ? Number(changes.x) : Number(tokenDoc.x),
                y: changes.y !== undefined ? Number(changes.y) : Number(tokenDoc.y),
            });
        }
    }
}
// ---------------------------------------------------------------------------
// Cleanup, GM list
// ---------------------------------------------------------------------------
/** End of combat: every Trap on that combat's scene disappears (GM). */
export async function clearTrapsForCombat(combat) {
    if (!g().game?.user?.isGM)
        return 0;
    const sceneId = String(combat?.scene?.id ?? combat?.sceneId ?? combat?._source?.scene ?? '');
    const scene = sceneId ? g().game?.scenes?.get?.(sceneId) : g().canvas?.scene;
    if (!scene)
        return 0;
    let removed = 0;
    for (const owner of trapOwnerCandidates(scene)) {
        const all = readActorTraps(owner);
        const keep = all.filter((t) => t.sceneId !== String(scene.id));
        if (keep.length === all.length)
            continue;
        removed += all.length - keep.length;
        await writeActorTraps(owner, keep);
    }
    if (removed > 0) {
        g().ui?.notifications?.info?.(`Combat ended: ${removed} Trap(s) removed.`);
    }
    return removed;
}
/** GM / owner list of Traps on the viewed scene: reveal (Detection Check) or remove. */
export async function openTrapListDialog() {
    const DialogV2 = g().foundry?.applications?.api?.DialogV2;
    const scene = g().canvas?.scene;
    if (!DialogV2?.wait || !scene)
        return;
    const isGM = !!g().game?.user?.isGM;
    for (;;) {
        const visible = collectSceneTraps(scene).filter(viewerCanSee);
        if (!visible.length) {
            g().ui?.notifications?.info?.('No Traps you can see on this scene.');
            return;
        }
        const rows = visible
            .map((o, idx) => `<label class="pd-choice"><input type="radio" name="trapId" value="${escapeHtml(o.trap.id)}" ${idx === 0 ? 'checked' : ''}/>
          <strong>${escapeHtml(o.trap.powerName)}</strong>
          <span class="pd-hint">${escapeHtml(o.owner.name)} · PL ${o.trap.powerLevel}${o.trap.aoeRadiusM ? ` · AoE ${o.trap.aoeRadiusM} m` : ''} · ${o.trap.hidden ? 'hidden' : 'visible'}</span></label>`)
            .join('');
        const buttons = [];
        if (isGM) {
            buttons.push({
                action: 'reveal',
                label: 'Found (reveal)',
                icon: 'fa-solid fa-eye',
                callback: (_ev, button) => ({ action: 'reveal', id: readRadio(button) }),
            });
        }
        buttons.push({
            action: 'remove',
            label: 'Remove',
            icon: 'fa-solid fa-trash',
            callback: (_ev, button) => ({ action: 'remove', id: readRadio(button) }),
        }, { action: 'close', label: 'Close', icon: 'fa-solid fa-xmark', default: true });
        const res = await DialogV2.wait({
            window: { title: `Traps — ${scene.name}`, icon: 'fa-solid fa-bomb' },
            position: { width: 460 },
            content: `<div class="ms-power-delivery-dialog"><p>Hidden Traps are found with a <strong>Detection Check</strong>; reveal them here.</p><div class="pd-choices">${rows}</div></div>`,
            rejectClose: false,
            buttons,
        });
        if (!res || typeof res !== 'object')
            return;
        const target = visible.find((o) => o.trap.id === res.id);
        if (!target)
            return;
        if (!isGM && !target.owner.isOwner) {
            g().ui?.notifications?.warn?.('Only the GM or the Trap owner can change this Trap.');
            return;
        }
        const list = readActorTraps(target.owner);
        if (res.action === 'reveal') {
            await writeActorTraps(target.owner, list.map((t) => (t.id === target.trap.id ? { ...t, hidden: false } : t)));
        }
        else if (res.action === 'remove') {
            await writeActorTraps(target.owner, list.filter((t) => t.id !== target.trap.id));
        }
    }
}
function readRadio(button) {
    const form = button?.form ?? button?.closest?.('form');
    return String(form?.elements?.namedItem?.('trapId')?.value || '');
}
let registered = false;
/** Hooks: draw on canvas / flag changes, trigger on movement, clear at combat end. */
export function registerTrapRuntime() {
    if (registered)
        return;
    registered = true;
    const Hooks = g().Hooks;
    Hooks.on('canvasReady', () => {
        rememberTokenPositions(g().canvas?.scene);
        refreshTrapLayer();
    });
    Hooks.on('createToken', (tokenDoc) => {
        if (tokenDoc?.id)
            lastKnownTopLeft.set(String(tokenDoc.id), { x: Number(tokenDoc.x) || 0, y: Number(tokenDoc.y) || 0 });
        refreshTrapLayer();
    });
    Hooks.on('deleteToken', () => refreshTrapLayer());
    Hooks.on('updateActor', (_actor, changes) => {
        if (changes?.flags?.[FLAG_SCOPE] && (TRAP_FLAG in changes.flags[FLAG_SCOPE] || `-=${TRAP_FLAG}` in changes.flags[FLAG_SCOPE])) {
            refreshTrapLayer();
        }
    });
    Hooks.on('updateToken', (tokenDoc, changes, options) => {
        const deltaFlags = (changes?.delta ?? changes?.actorData)?.flags?.[FLAG_SCOPE];
        if (deltaFlags && (TRAP_FLAG in deltaFlags || `-=${TRAP_FLAG}` in deltaFlags))
            refreshTrapLayer();
        void onTokenMoved(tokenDoc, changes, options);
    });
    Hooks.on('deleteCombat', (combat) => {
        void clearTrapsForCombat(combat);
    });
    Hooks.on('combatEnd', (combat) => {
        void clearTrapsForCombat(combat);
    });
    if (g().canvas?.ready) {
        rememberTokenPositions(g().canvas?.scene);
        refreshTrapLayer();
    }
}
//# sourceMappingURL=trap-runtime.js.map