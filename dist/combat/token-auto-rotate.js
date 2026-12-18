/**
 * Foundry v13+ auto-rotates tokens to face the movement direction.
 * DF uses portrait/pog art (not top-down), so that reads as a wrong 90°/180° flip.
 * Disable auto-rotate on every move; manual Ctrl+scroll rotation still works.
 */
/** Update option: keep an explicit `rotation` that is written together with x/y. */
export const MS_KEEP_ROTATION = 'msKeepRotation';
/** Foundry TokenPreMovementOperation — only autoRotate / showRuler are writable. */
export function disableMovementAutoRotate(movement) {
    if (!movement || typeof movement !== 'object')
        return;
    movement.autoRotate = false;
}
/**
 * Drop a rotation that rides along with a position change (the auto-rotate
 * result). Rotation-only updates (Ctrl+scroll) and callers that pass
 * `MS_KEEP_ROTATION` keep their value.
 */
export function stripMovementRotation(changes, options) {
    if (!changes || typeof changes !== 'object')
        return false;
    if (options?.[MS_KEEP_ROTATION])
        return false;
    if (!('rotation' in changes))
        return false;
    if (!('x' in changes) && !('y' in changes))
        return false;
    delete changes.rotation;
    return true;
}
function patchTokenMove() {
    const proto = globalThis.CONFIG?.Token?.documentClass?.prototype;
    if (!proto || typeof proto.move !== 'function' || proto.move.__msNoAutoRotate)
        return;
    const original = proto.move;
    const wrapped = function (waypoints, options = {}) {
        return original.call(this, waypoints, { ...(options ?? {}), autoRotate: false });
    };
    wrapped.__msNoAutoRotate = true;
    proto.move = wrapped;
}
function disableCoreAutoRotateSetting() {
    const settings = globalThis.game?.settings;
    const key = 'core.tokenAutoRotate';
    if (!settings?.settings?.has?.(key))
        return;
    try {
        if (settings.get('core', 'tokenAutoRotate'))
            void settings.set('core', 'tokenAutoRotate', false);
    }
    catch {
        /* setting not writable on this core version */
    }
}
export function registerTokenAutoRotateHooks() {
    Hooks.on('preMoveToken', (_tokenDoc, movement) => {
        disableMovementAutoRotate(movement);
    });
    Hooks.on('preUpdateToken', (_tokenDoc, changes, options) => {
        stripMovementRotation(changes, options);
    });
    patchTokenMove();
    Hooks.once('setup', patchTokenMove);
    const onReady = () => {
        patchTokenMove();
        disableCoreAutoRotateSetting();
    };
    if (globalThis.game?.ready)
        onReady();
    else
        Hooks.once('ready', onReady);
}
//# sourceMappingURL=token-auto-rotate.js.map