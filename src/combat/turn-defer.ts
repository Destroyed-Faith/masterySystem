/**
 * GM Turn Deferral — preserve a Turn without Delay Initiative (score change)
 * and without End Turn completion.
 */

export const DEFERRED_IDS_FLAG = 'deferredCombatantIds';
export const TURN_STARTED_IDS_FLAG = 'turnStartedCombatantIds';
export const COMPLETED_IDS_FLAG = 'completedCombatantIds';
export const DEFER_ORDER_FLAG = 'deferOrderIds';

function combatantList(combat: any): any[] {
  const bag = combat?.combatants;
  if (!bag) return [];
  if (Array.isArray(bag.contents)) return bag.contents;
  if (typeof bag.values === 'function') return Array.from(bag.values());
  return Array.from(bag);
}

function readIdList(combat: any, flag: string): string[] {
  const raw =
    typeof combat?.getFlag === 'function'
      ? combat.getFlag('mastery-system', flag)
      : combat?.flags?.['mastery-system']?.[flag];
  if (!Array.isArray(raw)) return [];
  return raw.map((id) => String(id || '').trim()).filter(Boolean);
}

async function writeIdList(combat: any, flag: string, ids: string[]): Promise<void> {
  if (!combat?.setFlag) return;
  await combat.setFlag('mastery-system', flag, [...new Set(ids.map(String))]);
}

export function readDeferredIds(combat: any): string[] {
  return readIdList(combat, DEFERRED_IDS_FLAG);
}

export function readTurnStartedIds(combat: any): string[] {
  return readIdList(combat, TURN_STARTED_IDS_FLAG);
}

export function readCompletedIds(combat: any): string[] {
  return readIdList(combat, COMPLETED_IDS_FLAG);
}

export function readDeferOrderIds(combat: any): string[] {
  return readIdList(combat, DEFER_ORDER_FLAG);
}

export function isCombatantDeferred(combat: any, combatantId: string): boolean {
  return readDeferredIds(combat).includes(String(combatantId));
}

export function hasCombatantStartedTurn(combat: any, combatantId: string): boolean {
  return readTurnStartedIds(combat).includes(String(combatantId));
}

export async function markTurnStarted(combat: any, combatantId: string): Promise<void> {
  const id = String(combatantId || '').trim();
  if (!id || !combat) return;
  const list = readTurnStartedIds(combat);
  if (list.includes(id)) return;
  await writeIdList(combat, TURN_STARTED_IDS_FLAG, [...list, id]);
}

export async function markTurnCompleted(combat: any, combatantId: string): Promise<void> {
  const id = String(combatantId || '').trim();
  if (!id || !combat) return;
  const completed = readCompletedIds(combat);
  const prevDeferred = readDeferredIds(combat);
  const nextCompleted = completed.includes(id) ? completed : [...completed, id];
  const deferred = prevDeferred.filter((x) => x !== id);
  let order: string[] = [];
  if (deferred.length) {
    const turns: any[] = Array.isArray(combat.turns) ? combat.turns : combatantList(combat);
    const turnIds = turns.map((c) => String(c.id ?? '')).filter(Boolean);
    order = buildDeferredRoundOrder(turnIds, deferred, nextCompleted);
  }
  const unchanged =
    nextCompleted === completed &&
    deferred.length === prevDeferred.length &&
    order.join('|') === readDeferOrderIds(combat).join('|');
  if (unchanged || !combat?.update) return;
  await combat.update({
    [`flags.mastery-system.${COMPLETED_IDS_FLAG}`]: [...new Set(nextCompleted)],
    [`flags.mastery-system.${DEFERRED_IDS_FLAG}`]: deferred,
    [`flags.mastery-system.${DEFER_ORDER_FLAG}`]: order,
  });
}

/** Whether start-of-turn effects should run for this combatant. */
export function shouldRunTurnStartEffects(combat: any, combatantId: string): boolean {
  const id = String(combatantId || '').trim();
  if (!id) return true;
  // Already ran this Round — never replay.
  if (hasCombatantStartedTurn(combat, id)) return false;
  return true;
}

/**
 * Build executable order: completed (in current turns order) →
 * non-deferred remaining (initiative / surprise order) → deferred remaining.
 */
export function buildDeferredRoundOrder(
  turnIds: string[],
  deferredIds: string[],
  completedIds: string[],
): string[] {
  const deferred = new Set(deferredIds.map(String));
  const completed = new Set(completedIds.map(String));
  const done = turnIds.filter((id) => completed.has(id));
  const remaining = turnIds.filter((id) => !completed.has(id));
  const active = remaining.filter((id) => !deferred.has(id));
  const def = remaining.filter((id) => deferred.has(id));
  // Preserve relative order within each bucket (turnIds already sorted).
  return [...done, ...active, ...def];
}

function currentCombatantId(combat: any): string {
  const turns: any[] = Array.isArray(combat?.turns) ? combat.turns : [];
  const idx = Math.floor(Number(combat?.turn));
  if (Number.isFinite(idx) && idx >= 0 && idx < turns.length) return String(turns[idx]?.id ?? '');
  return String(combat?.combatant?.id ?? '');
}

/**
 * Who takes the spotlight after `deferringId` defers: the first combatant in
 * the new order that has not completed its Turn — non-deferred before deferred.
 */
export function pickDeferTarget(
  order: string[],
  deferringId: string,
  completedIds: string[],
  defeatedIds: string[] = [],
): string | null {
  const completed = new Set(completedIds.map(String));
  const defeated = new Set(defeatedIds.map(String));
  return (
    order.find((oid) => oid !== deferringId && !completed.has(oid) && !defeated.has(oid)) ?? null
  );
}

export async function deferCombatantTurn(
  combat: any,
  combatantId?: string | null,
  requesterId?: string,
): Promise<{
  ok: boolean;
  message: string;
}> {
  const g = globalThis as any;
  if (!g.game?.user?.isGM) {
    return { ok: false, message: 'GM only' };
  }
  if (!combat?.started) return { ok: false, message: 'Combat is not live.' };
  const currentId = currentCombatantId(combat);
  const id = String(combatantId || currentId || '').trim();
  if (!id) return { ok: false, message: 'No combatant to defer.' };
  const completed = readCompletedIds(combat);
  if (completed.includes(id)) {
    return { ok: false, message: 'That Turn is already completed.' };
  }

  const turns: any[] = Array.isArray(combat.turns) ? combat.turns : combatantList(combat);
  const turnIds = turns.map((c) => String(c.id ?? '')).filter(Boolean);
  const defeatedIds = turns.filter((c) => c?.defeated).map((c) => String(c.id));
  // Deferring again moves the combatant to the back of the deferred queue.
  const deferred = [...readDeferredIds(combat).filter((x) => x !== id), id];
  const order = buildDeferredRoundOrder(turnIds, deferred, completed);
  const isSpotlight = id === currentId;
  const targetId = isSpotlight ? pickDeferTarget(order, id, completed, defeatedIds) : null;
  if (isSpotlight && !targetId) {
    return { ok: false, message: 'Nobody else is left to act this Round — end the Turn instead.' };
  }

  const name = turns.find((c) => String(c.id) === id)?.name || id;
  const { withCombatUndo } = await import('./combat-undo.js');
  const userId = String(requesterId || g.game.user.id || '');
  await withCombatUndo(combat, `Defer (${name})`, userId, async () => {
    await combat.update({
      [`flags.mastery-system.${DEFERRED_IDS_FLAG}`]: deferred,
      [`flags.mastery-system.${DEFER_ORDER_FLAG}`]: order,
    });
    if (typeof combat.setupTurns === 'function') {
      await combat.setupTurns();
    }
    if (!isSpotlight || !targetId) return;
    const refreshed: any[] = Array.isArray(combat.turns) ? combat.turns : combatantList(combat);
    const targetIdx = refreshed.findIndex((c) => String(c.id) === targetId);
    if (targetIdx < 0) return;
    const { MASTERY_SKIP_TURN_BONUS_CLEAR, MASTERY_DEFER_TURN } = await import('./combat-update-options.js');
    // `diff: false` keeps `turn` in the change set even when the re-sorted index
    // is unchanged — otherwise the next combatant's turn start would never run.
    await combat.update(
      { turn: targetIdx },
      { [MASTERY_SKIP_TURN_BONUS_CLEAR]: true, [MASTERY_DEFER_TURN]: true, diff: false },
    );
  });

  try {
    const ChatMessage = g.ChatMessage;
    await ChatMessage?.create?.({
      content: `<p><strong>Defer Turn</strong>: ${name} acts later this Round (Turn preserved).</p>`,
      style: g.CONST?.CHAT_MESSAGE_STYLES?.OTHER,
    });
  } catch {
    /* ignore */
  }

  return { ok: true, message: 'Turn deferred.' };
}

/**
 * A Round may not end while a deferred combatant still owes its Turn. The
 * spotlight combatant is exempt — its own End Turn is what wraps the Round.
 */
export function pendingDeferredBlocksRoundAdvance(combat: any): boolean {
  const deferred = readDeferredIds(combat);
  if (!deferred.length) return false;
  const completed = new Set(readCompletedIds(combat));
  const current = currentCombatantId(combat);
  const defeated = new Set(
    combatantList(combat)
      .filter((c) => c?.defeated)
      .map((c) => String(c.id)),
  );
  return deferred.some((id) => id !== current && !completed.has(id) && !defeated.has(id));
}

export async function clearDeferStateForNewRound(combat: any): Promise<void> {
  if (!combat?.update) return;
  const keys = [DEFERRED_IDS_FLAG, TURN_STARTED_IDS_FLAG, COMPLETED_IDS_FLAG, DEFER_ORDER_FLAG];
  if (keys.every((k) => readIdList(combat, k).length === 0)) return;
  await combat.update(
    Object.fromEntries(keys.map((k) => [`flags.mastery-system.${k}`, []])),
  );
}

/** Changed keys touch the defer order — every client must re-sort `combat.turns`. */
export function changesTouchDeferOrder(changes: any): boolean {
  const ms = changes?.flags?.['mastery-system'];
  if (!ms || typeof ms !== 'object') return false;
  return DEFER_ORDER_FLAG in ms || `-=${DEFER_ORDER_FLAG}` in ms;
}

/** Sort compare aid: when defer order cache present, use it. */
export function compareByDeferOrder(combat: any, aId: string, bId: string): number | null {
  const order = readDeferOrderIds(combat);
  if (!order.length) return null;
  const ia = order.indexOf(String(aId));
  const ib = order.indexOf(String(bId));
  if (ia < 0 && ib < 0) return null;
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  return 1;
}
