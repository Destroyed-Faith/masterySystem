/**
 * Player → GM relays for writes Foundry only accepts from a GM
 * (combat turns, NPC/unlinked-target actor updates).
 */

import { ENCOUNTER_SOCKET, canCurrentUserUpdateDocument, hasActiveGm } from './combat-permissions.js';

const pending = new Map<string, (ok: boolean, reason?: string) => void>();

export function settleGmRelay(requestId: string, ok: boolean, reason?: string): void {
  const fn = pending.get(requestId);
  if (!fn) return;
  pending.delete(requestId);
  fn(!!ok, reason ? String(reason) : undefined);
}

function newRequestId(): string {
  return `gm-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

async function askGm(payload: Record<string, unknown>): Promise<boolean> {
  const g = globalThis as any;
  if (!g.game?.socket) return false;
  const requestId = newRequestId();
  const replyTo = String(g.game.user?.id || '');
  const gmVisible = hasActiveGm();
  const ok = await new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(requestId);
      resolve(false);
    }, 8000);
    pending.set(requestId, (answered) => {
      clearTimeout(timer);
      resolve(answered);
    });
    g.game.socket.emit(ENCOUNTER_SOCKET, { ...payload, requestId, replyTo });
  });
  if (!ok && !gmVisible) {
    g.ui?.notifications?.warn?.('Kein GM verbunden — Änderung nicht möglich.');
  }
  return ok;
}

/**
 * Like `askGm`, but keeps the GM's rejection reason. `gm-unavailable` means no
 * GM is connected; `gm-timeout` means the GM did not answer in time (the write
 * may still have happened — callers re-read state instead of retrying blindly).
 */
export async function askGmForResult(
  payload: Record<string, unknown>,
  timeoutMs = 8000,
): Promise<{ ok: boolean; reason?: string }> {
  const g = globalThis as any;
  if (!g.game?.socket) return { ok: false, reason: 'gm-unavailable' };
  if (!hasActiveGm()) return { ok: false, reason: 'gm-unavailable' };
  const requestId = newRequestId();
  const replyTo = String(g.game.user?.id || '');
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(requestId);
      resolve({ ok: false, reason: 'gm-timeout' });
    }, timeoutMs);
    pending.set(requestId, (ok, reason) => {
      clearTimeout(timer);
      resolve(ok ? { ok: true } : { ok: false, reason: reason ?? 'gm-rejected' });
    });
    g.game.socket.emit(ENCOUNTER_SOCKET, { ...payload, requestId, replyTo });
  });
}

/** With several GMs connected only Foundry's active GM answers, so a request is applied once. */
export function isResponsibleGm(): boolean {
  const g = globalThis as any;
  const user = g.game?.user;
  if (!user?.isGM) return false;
  const active = g.game?.users?.activeGM;
  if (active?.id) return String(active.id) === String(user.id);
  return true;
}

/**
 * Ask a specific connected user (owner or GM) for a yes/no decision — e.g. the
 * defender's Dive for Cover when the attack resolves on another client.
 * Resolves false on timeout. The receiving client must reply with
 * `gmRelayResult` carrying the same `requestId`.
 */
export async function askRemoteUserDecision(
  targetUserId: string,
  payload: Record<string, unknown>,
  timeoutMs = 90_000,
): Promise<boolean> {
  const g = globalThis as any;
  if (!g.game?.socket || !targetUserId) return false;
  const requestId = newRequestId();
  const replyTo = String(g.game.user?.id || '');
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(requestId);
      resolve(false);
    }, timeoutMs);
    pending.set(requestId, (answered) => {
      clearTimeout(timer);
      resolve(answered);
    });
    g.game.socket.emit(ENCOUNTER_SOCKET, { ...payload, requestId, replyTo, targetUserId });
  });
}

/** Keys a player may ask the GM to write onto a target actor. */
export function isRelayableActorUpdate(update: unknown): boolean {
  if (!update || typeof update !== 'object' || Array.isArray(update)) return false;
  const keys = Object.keys(update as object);
  if (!keys.length) return false;
  return keys.every(
    (k) =>
      k === 'system.health' ||
      k.startsWith('system.health.') ||
      k === 'system.stress' ||
      k.startsWith('system.stress.') ||
      k === 'system.statusEffects' ||
      k.startsWith('system.statusEffects.') ||
      k === 'system.phases' ||
      k.startsWith('system.phases.') ||
      k === 'system.npcActivePhaseIndex' ||
      k.startsWith('flags.mastery-system.'),
  );
}

export async function updateActorViaGm(
  actor: any,
  update: Record<string, unknown>,
  options?: Record<string, unknown>,
): Promise<void> {
  if (!actor) return;
  const g = globalThis as any;
  if (canCurrentUserUpdateDocument(actor) || typeof g.game === 'undefined' || !g.game?.user) {
    await actor.update(update, options);
    return;
  }
  if (!isRelayableActorUpdate(update)) {
    console.warn('Mastery System | Refusing non-relayable actor update', Object.keys(update));
    return;
  }
  const ok = await askGm({
    type: 'gmActorUpdate',
    actorId: String(actor.id || ''),
    tokenActorUuid: String(actor.uuid || ''),
    update,
    options: options ?? {},
  });
  if (!ok) {
    throw new Error('GM actor update failed or timed out');
  }
}

/** Only contest and reaction cards may be rewritten by a non-author through the GM. */
export function isRelayableMessageUpdate(message: any, update: unknown): boolean {
  if (!message || !update || typeof update !== 'object' || Array.isArray(update)) return false;
  const flags = message.flags?.['mastery-system'] ?? {};
  if (!flags.attributeContest && !flags.reactionWindow) return false;
  const keys = Object.keys(update as object);
  if (!keys.length) return false;
  return keys.every((k) => k === 'content' || k === 'flags' || k.startsWith('flags.mastery-system.'));
}

/**
 * Update a chat message that the current user may not own (the opponent in
 * an Attribute Contest answers on the initiator's card). Authors and GMs
 * write directly; everyone else asks the GM.
 */
export async function updateChatMessageViaGm(
  message: any,
  update: Record<string, unknown>,
): Promise<void> {
  if (!message) return;
  const g = globalThis as any;
  const user = g.game?.user;
  const isAuthor =
    !!user && (String(message.author?.id ?? message.user?.id ?? '') === String(user.id ?? ''));
  if (!user || user.isGM || isAuthor) {
    await message.update(update);
    return;
  }
  if (!isRelayableMessageUpdate(message, update)) {
    console.warn('Mastery System | Refusing non-relayable message update', Object.keys(update));
    return;
  }
  const ok = await askGm({
    type: 'gmMessageUpdate',
    messageId: String(message.id || ''),
    update,
  });
  if (!ok) {
    throw new Error('GM message update failed or timed out');
  }
}

function spotlightCombatantId(combat: any): string {
  const turns: any[] = Array.isArray(combat?.turns) ? combat.turns : [];
  const idx = Math.floor(Number(combat?.turn));
  if (Number.isFinite(idx) && idx >= 0 && idx < turns.length) return String(turns[idx]?.id ?? '');
  return String(combat?.combatant?.id ?? '');
}

/** GM side of End Turn / Next Turn — undoable, and never advances twice for one click. */
export async function gmAdvanceTurn(
  combat: any,
  requesterId: string,
  expectedCombatantId?: string,
): Promise<boolean> {
  if (!combat) return false;
  const current = spotlightCombatantId(combat);
  if (expectedCombatantId && current && expectedCombatantId !== current) return false;
  const { withCombatUndo } = await import('./combat-undo.js');
  const name = combat.combatant?.name || 'Turn';
  const before = `${combat.round}:${combat.turn}`;
  await withCombatUndo(combat, `End Turn (${name})`, requesterId, () => combat.nextTurn());
  return `${combat.round}:${combat.turn}` !== before;
}

export async function requestCombatNextTurn(): Promise<boolean> {
  const g = globalThis as any;
  const combat = g.game?.combat;
  if (!combat) return false;
  const user = g.game?.user;
  if (user?.isGM) {
    return gmAdvanceTurn(combat, String(user.id || ''));
  }
  // With a GM online the GM writes the turn: one authoritative turn order,
  // one set of turn-end / turn-start effects, and the step stays undoable.
  if (hasActiveGm()) {
    const res = await askGmForResult({
      type: 'gmNextTurn',
      combatId: combat.id,
      expectedCombatantId: spotlightCombatantId(combat),
    });
    return res.ok || res.reason === 'gm-timeout';
  }
  const beforeTurn = combat.turn;
  const beforeRound = combat.round;
  try {
    await combat.nextTurn();
    if (combat.turn !== beforeTurn || combat.round !== beforeRound) return true;
  } catch (err) {
    console.warn('Mastery System | player nextTurn local failed, asking GM', err);
  }
  return askGm({ type: 'gmNextTurn', combatId: combat.id });
}

/** Write a combatant's initiative. Players cannot update the Combat document. */
export async function requestSetCombatantInitiative(
  combatant: { id?: string; parent?: { id?: string }; combat?: { id?: string } },
  initiative: number,
  flags: Record<string, unknown> = {},
): Promise<boolean> {
  const g = globalThis as any;
  const combat = g.game?.combat;
  const combatId = String(combat?.id || combatant.parent?.id || combatant.combat?.id || '');
  const combatantId = String(combatant.id || '');
  if (!combatId || !combatantId || !Number.isFinite(Number(initiative))) return false;
  if (g.game?.user?.isGM) {
    const live = combat?.combatants?.get?.(combatantId) ?? combatant;
    await live.update?.({ initiative: Number(initiative) });
    for (const [key, value] of Object.entries(flags)) {
      if (value == null) await live.unsetFlag?.('mastery-system', key);
      else await live.setFlag?.('mastery-system', key, value);
    }
    return true;
  }
  return askGm({
    type: 'gmSetInitiative',
    combatId,
    combatantId,
    initiative: Number(initiative),
    flags,
  });
}

/**
 * Yield to the next combatant: set this initiative just below theirs, then advance.
 * Returns false when already last in the round.
 */
export function initiativeAfterDelay(nextInitiative: number): number {
  const next = Number(nextInitiative);
  if (!Number.isFinite(next)) return next;
  return Math.round((next - 0.01) * 100) / 100;
}

/** Ghost / restore a defeated enemy token + combatant. Players cannot write these. */
export async function requestDefeatedPresentation(args: {
  actor?: { id?: string; uuid?: string };
  tokenId?: string;
  defeated: boolean;
}): Promise<boolean> {
  const g = globalThis as any;
  if (g.game?.user?.isGM) {
    const { writeDefeatedPresentation } = await import('./defeated-token.js');
    await writeDefeatedPresentation(args);
    return true;
  }
  return askGm({
    type: 'gmDefeatedPresentation',
    actorId: String(args.actor?.id || ''),
    tokenActorUuid: String(args.actor?.uuid || ''),
    tokenId: String(args.tokenId || ''),
    defeated: !!args.defeated,
  });
}

export async function requestDelayInitiative(): Promise<boolean> {
  const g = globalThis as any;
  const combat = g.game?.combat;
  if (!combat?.combatant) return false;
  const turns: any[] = Array.isArray(combat.turns) ? combat.turns : [];
  const idx = turns.findIndex((c) => c?.id === combat.combatant.id);
  const next = idx >= 0 ? turns[idx + 1] : null;
  if (!next || next.initiative == null || !Number.isFinite(Number(next.initiative))) {
    g.ui?.notifications?.info?.('Initiative verzögern: du bist bereits der letzte in der Runde.');
    return false;
  }
  const initiative = initiativeAfterDelay(Number(next.initiative));
  if (g.game.user?.isGM) {
    await gmDelayInitiative(combat, combat.combatant, initiative, String(g.game.user.id || ''));
    return true;
  }
  return askGm({
    type: 'gmDelayInitiative',
    combatId: combat.id,
    combatantId: combat.combatant.id,
    initiative,
  });
}

export async function gmDelayInitiative(
  combat: any,
  combatant: any,
  initiative: number,
  requesterId: string,
): Promise<void> {
  const { withCombatUndo } = await import('./combat-undo.js');
  await withCombatUndo(combat, `Delay (${combatant?.name || 'Turn'})`, requesterId, async () => {
    await combatant.update({ initiative });
    await combat.nextTurn();
  });
}

/** Defer Turn: GM any open Turn, players their own current Turn. */
export async function requestDeferTurn(combatantId?: string | null): Promise<{ ok: boolean; message: string }> {
  const g = globalThis as any;
  const combat = g.game?.combat;
  if (!combat) return { ok: false, message: 'No active combat.' };
  if (g.game?.user?.isGM) {
    const { deferCombatantTurn } = await import('./turn-defer.js');
    return deferCombatantTurn(combat, combatantId, String(g.game.user.id || ''));
  }
  const res = await askGmForResult({
    type: 'gmDeferTurn',
    combatId: combat.id,
    combatantId: String(combatantId || spotlightCombatantId(combat)),
  });
  if (res.ok) return { ok: true, message: 'Turn deferred.' };
  return {
    ok: false,
    message:
      res.reason === 'gm-unavailable'
        ? 'No GM connected — Defer needs the GM.'
        : res.reason && !res.reason.startsWith('gm-')
          ? res.reason
          : 'Defer failed.',
  };
}

/** Undo the last combat step (players: only their own, GM: any). */
export async function requestCombatUndo(): Promise<{ ok: boolean; message: string }> {
  const g = globalThis as any;
  const combat = g.game?.combat;
  if (!combat) return { ok: false, message: 'No active combat.' };
  if (g.game?.user?.isGM) {
    const { applyCombatUndo } = await import('./combat-undo.js');
    return applyCombatUndo(combat, String(g.game.user.id || ''));
  }
  const res = await askGmForResult({ type: 'gmCombatUndo', combatId: combat.id }, 15000);
  if (res.ok) return { ok: true, message: 'Undone.' };
  return {
    ok: false,
    message:
      res.reason === 'gm-unavailable'
        ? 'No GM connected — Undo needs the GM.'
        : res.reason && !res.reason.startsWith('gm-')
          ? res.reason
          : 'Undo failed.',
  };
}

function requesterOwnsActor(requester: any, actor: any): boolean {
  if (!requester || !actor) return false;
  if (requester.isGM) return true;
  return typeof actor.testUserPermission === 'function'
    ? !!actor.testUserPermission(requester, 'OWNER')
    : false;
}

/** Move an embedded Item to another actor (player give / give-back). */
export async function requestGmTransferEmbeddedItem(args: {
  sourceActorId: string;
  sourceItemId: string;
  targetActorId: string;
}): Promise<boolean> {
  const g = globalThis as any;
  if (g.game?.user?.isGM) {
    return applyGmTransferEmbeddedItem(args, g.game.user);
  }
  return askGm({
    type: 'gmTransferEmbeddedItem',
    sourceActorId: String(args.sourceActorId || ''),
    sourceItemId: String(args.sourceItemId || ''),
    targetActorId: String(args.targetActorId || ''),
  });
}

export async function applyGmTransferEmbeddedItem(
  args: {
    sourceActorId?: string;
    sourceItemId?: string;
    targetActorId?: string;
  },
  requester: any,
): Promise<boolean> {
  const g = globalThis as any;
  const source = g.game?.actors?.get?.(String(args.sourceActorId || ''));
  const target = g.game?.actors?.get?.(String(args.targetActorId || ''));
  const item = source?.items?.get?.(String(args.sourceItemId || ''));
  if (!source || !target || !item) return false;
  if (!requesterOwnsActor(requester, source)) return false;
  const { itemDataForConsumableTransfer } = await import('../utils/consumable-slots.js');
  const { MINOR_MAGIC_TRANSFER_DELETE } = await import('../utils/minor-magic-items.js');
  const data = itemDataForConsumableTransfer(item);
  const [created] = await target.createEmbeddedDocuments('Item', [data]);
  await source.deleteEmbeddedDocuments('Item', [item.id], {
    [MINOR_MAGIC_TRANSFER_DELETE]: true,
  } as any);
  return !!created;
}

export async function requestGmDeleteEmbeddedItem(args: {
  actorId: string;
  itemId: string;
}): Promise<boolean> {
  const g = globalThis as any;
  if (g.game?.user?.isGM) {
    const actor = g.game?.actors?.get?.(String(args.actorId || ''));
    if (!actor?.deleteEmbeddedDocuments || !args.itemId) return false;
    await actor.deleteEmbeddedDocuments('Item', [String(args.itemId)]);
    return true;
  }
  return askGm({
    type: 'gmDeleteEmbeddedItem',
    actorId: String(args.actorId || ''),
    itemId: String(args.itemId || ''),
  });
}

export async function requestGmUpdateEmbeddedItem(args: {
  actorId: string;
  itemId: string;
  update: Record<string, unknown>;
}): Promise<boolean> {
  const g = globalThis as any;
  if (g.game?.user?.isGM) {
    const actor = g.game?.actors?.get?.(String(args.actorId || ''));
    const item = actor?.items?.get?.(String(args.itemId || ''));
    if (!item?.update || !args.update) return false;
    await item.update(args.update);
    return true;
  }
  return askGm({
    type: 'gmUpdateEmbeddedItem',
    actorId: String(args.actorId || ''),
    itemId: String(args.itemId || ''),
    update: args.update ?? {},
  });
}

/** Creator recalls/shatters a charge on another actor by ledger key. */
export async function requestGmDeleteMinorMagicByKey(args: {
  creatorId: string;
  ledgerKey: string;
  holderActorId: string;
}): Promise<boolean> {
  const g = globalThis as any;
  if (g.game?.user?.isGM) {
    return applyGmDeleteMinorMagicByKey(args, g.game.user);
  }
  return askGm({
    type: 'gmDeleteMinorMagicByKey',
    creatorId: String(args.creatorId || ''),
    ledgerKey: String(args.ledgerKey || ''),
    holderActorId: String(args.holderActorId || ''),
  });
}

export async function applyGmDeleteMinorMagicByKey(
  args: {
    creatorId?: string;
    ledgerKey?: string;
    holderActorId?: string;
  },
  requester: any,
): Promise<boolean> {
  const g = globalThis as any;
  const creator = g.game?.actors?.get?.(String(args.creatorId || ''));
  if (!requesterOwnsActor(requester, creator)) return false;
  const key = String(args.ledgerKey || '').trim();
  if (!key) return false;
  const {
    findMinorMagicItemByLedgerKey,
    ledgerKeyForMinorMagic,
    readMinorMagicFlag,
    isMinorMagicCreatedBy,
  } = await import('../utils/minor-magic-items.js');
  const found = findMinorMagicItemByLedgerKey(key);
  if (found) {
    const flag = readMinorMagicFlag(found.item);
    if (!flag || !isMinorMagicCreatedBy(flag, String(args.creatorId || ''))) return false;
    await found.actor.deleteEmbeddedDocuments('Item', [found.item.id]);
    return true;
  }
  const holder = g.game?.actors?.get?.(String(args.holderActorId || ''));
  if (!holder?.items) return true; // nothing to delete; creator will free the ledger slot
  for (const item of holder.items) {
    const flag = readMinorMagicFlag(item);
    if (flag && ledgerKeyForMinorMagic(flag, item.id) === key) {
      if (!isMinorMagicCreatedBy(flag, String(args.creatorId || ''))) return false;
      await holder.deleteEmbeddedDocuments('Item', [item.id]);
      return true;
    }
  }
  return true;
}
