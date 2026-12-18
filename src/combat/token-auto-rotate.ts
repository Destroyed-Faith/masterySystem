/**
 * Foundry v13+ auto-rotates tokens to face the movement direction.
 * DF uses portrait/pog art (not top-down), so that reads as a wrong 90°/180° flip.
 * Disable auto-rotate on every move; manual Ctrl+scroll rotation still works.
 */

/** Update option: keep an explicit `rotation` that is written together with x/y. */
export const MS_KEEP_ROTATION = 'msKeepRotation';

/** Foundry TokenPreMovementOperation — only autoRotate / showRuler are writable. */
export function disableMovementAutoRotate(movement: { autoRotate?: boolean } | null | undefined): void {
  if (!movement || typeof movement !== 'object') return;
  movement.autoRotate = false;
}

/**
 * Drop a rotation that rides along with a position change (the auto-rotate
 * result). Rotation-only updates (Ctrl+scroll) and callers that pass
 * `MS_KEEP_ROTATION` keep their value.
 */
export function stripMovementRotation(
  changes: Record<string, unknown> | null | undefined,
  options: Record<string, unknown> | null | undefined,
): boolean {
  if (!changes || typeof changes !== 'object') return false;
  if (options?.[MS_KEEP_ROTATION]) return false;
  if (!('rotation' in changes)) return false;
  if (!('x' in changes) && !('y' in changes)) return false;
  delete changes.rotation;
  return true;
}

function patchTokenMove(): void {
  const proto = (globalThis as any).CONFIG?.Token?.documentClass?.prototype;
  if (!proto || typeof proto.move !== 'function' || proto.move.__msNoAutoRotate) return;
  const original = proto.move;
  const wrapped = function (this: unknown, waypoints: unknown, options: Record<string, unknown> = {}) {
    return original.call(this, waypoints, { ...(options ?? {}), autoRotate: false });
  };
  (wrapped as any).__msNoAutoRotate = true;
  proto.move = wrapped;
}

function disableCoreAutoRotateSetting(): void {
  const settings = (globalThis as any).game?.settings;
  const key = 'core.tokenAutoRotate';
  if (!settings?.settings?.has?.(key)) return;
  try {
    if (settings.get('core', 'tokenAutoRotate')) void settings.set('core', 'tokenAutoRotate', false);
  } catch {
    /* setting not writable on this core version */
  }
}

export function registerTokenAutoRotateHooks(): void {
  Hooks.on('preMoveToken', (_tokenDoc: unknown, movement: { autoRotate?: boolean }) => {
    disableMovementAutoRotate(movement);
  });
  Hooks.on('preUpdateToken', (_tokenDoc: unknown, changes: Record<string, unknown>, options: Record<string, unknown>) => {
    stripMovementRotation(changes, options);
  });
  patchTokenMove();
  Hooks.once('setup', patchTokenMove);
  const onReady = () => {
    patchTokenMove();
    disableCoreAutoRotateSetting();
  };
  if ((globalThis as any).game?.ready) onReady();
  else Hooks.once('ready', onReady);
}
