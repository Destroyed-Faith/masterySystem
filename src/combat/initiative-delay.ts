/**
 * Player mid-round Initiative fine-tune: lower own score (no Stones) so the
 * carousel reorders. Locked after any Attack or Movement Action this Round.
 * Reactions ignored. Starting your Turn alone does not lock.
 */

import {
  getActionEconomyActor,
  getRoundState,
} from './action-economy.js';
import { arePlayerStonesReadyForRound, isEncounterPreparing } from './stone-round-gate.js';

function ownsActor(actor: any, user: any): boolean {
  if (!actor || !user) return false;
  if (user.isGM) return true;
  if (typeof actor.testUserPermission === 'function') {
    return !!actor.testUserPermission(user, 'OWNER');
  }
  return actor.isOwner === true;
}

/** True when Attack or Movement has been spent this Round (Reactions do not count). */
export function hasSpentAttackOrMovementThisRound(actor: any, combat: any): boolean {
  const economy = (getActionEconomyActor(actor) ?? actor) as any;
  const rs = getRoundState(economy, combat);
  const attackUsed = Math.max(0, Math.floor(Number(rs.attackActions?.used) || 0));
  const movementUsed = Math.max(0, Math.floor(Number(rs.movementActions?.used) || 0));
  const attackLocked = rs.baseAttackLocked ? 1 : 0;
  return attackUsed + attackLocked > 0 || movementUsed > 0;
}

/**
 * Player may lower own PC initiative when:
 * - combat is live and stones are ready
 * - combatant is an owned character, not defeated
 * - no Attack / Movement spent this Round (own Turn may already have started)
 */
export function canPlayerLowerOwnInitiative(combat: any, combatant: any, user: any): boolean {
  if (!combat || !combatant || !user || user.isGM) return false;
  if (!(combat as any).started) return false;
  if (isEncounterPreparing(combat)) return false;
  if (!arePlayerStonesReadyForRound(combat)) return false;
  if (combatant.defeated) return false;
  const actor = combatant.actor;
  if (!actor || String(actor.type || '') !== 'character') return false;
  if (!ownsActor(actor, user)) return false;
  if (hasSpentAttackOrMovementThisRound(actor, combat)) return false;
  return true;
}

/** @deprecated Use canPlayerLowerOwnInitiative */
export const canPlayerDelayOwnInitiative = canPlayerLowerOwnInitiative;

/** Combatants who already finished their Turn this Round (strictly before current index). */
export function collectFinishedCombatantIds(
  turns: Array<{ id?: string } | null | undefined>,
  currentTurnIdx: number,
): Set<string> {
  const set = new Set<string>();
  const cap = Math.max(0, Math.floor(Number(currentTurnIdx) || 0));
  for (let i = 0; i < cap && i < turns.length; i++) {
    const id = String(turns[i]?.id || '');
    if (id) set.add(id);
  }
  return set;
}

/**
 * After a mid-round re-sort, spotlight the first combatant who has not yet
 * finished a Turn this Round (already-finished keep their “done” status).
 */
export function firstUnfinishedTurnIndex(
  turns: Array<{ id?: string } | null | undefined>,
  finishedIds: Set<string>,
): number {
  const idx = turns.findIndex((c) => {
    const id = String(c?.id || '');
    return id && !finishedIds.has(id);
  });
  return idx >= 0 ? idx : 0;
}

export function clampPlayerInitiativeLower(current: number, proposed: number): number {
  const cur = Math.max(0, Math.floor(Number(current) || 0));
  const next = Math.max(0, Math.floor(Number(proposed) || 0));
  return Math.min(cur, next);
}

export interface InitiativeOrderPreviewRow {
  id: string;
  name: string;
  initiative: number;
  defeated?: boolean;
}

export interface InitiativeLandingPreview {
  /** 1-based slot in the active (non-defeated) order. */
  position: number;
  total: number;
  /** Acts immediately before you (earlier in the Round), if any. */
  beforeName: string | null;
  /** Acts immediately after you (later in the Round), if any. */
  afterName: string | null;
  /** @deprecated Prefer the live ordered list in the dialog; kept for tests. */
  summary: string;
  /** Full active order after applying the mover's proposed Initiative. */
  ordered: InitiativeOrderPreviewRow[];
}

/** Sort higher Initiative first (Mastery carousel order). */
export function sortCombatantsByInitiativeDesc<T extends InitiativeOrderPreviewRow>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const ai = Math.floor(Number(a.initiative) || 0);
    const bi = Math.floor(Number(b.initiative) || 0);
    if (ai !== bi) return bi - ai;
    return String(a.name).localeCompare(String(b.name));
  });
}

/**
 * Full Initiative order if the mover's score becomes `proposedIni`.
 * Includes every non-defeated combatant (PCs and enemies).
 */
export function previewInitiativeOrder(opts: {
  combatants: InitiativeOrderPreviewRow[];
  moverId: string;
  proposedIni: number;
}): InitiativeOrderPreviewRow[] {
  const moverId = String(opts.moverId || '');
  const proposed = Math.max(0, Math.floor(Number(opts.proposedIni) || 0));
  const active = opts.combatants
    .filter((c) => !c.defeated)
    .map((c) =>
      String(c.id) === moverId
        ? { ...c, initiative: proposed }
        : { ...c, initiative: Math.floor(Number(c.initiative) || 0) },
    );
  return sortCombatantsByInitiativeDesc(active);
}

/** Where the mover lands if their Initiative becomes `proposedIni`. */
export function previewInitiativeLanding(opts: {
  combatants: InitiativeOrderPreviewRow[];
  moverId: string;
  proposedIni: number;
}): InitiativeLandingPreview {
  const moverId = String(opts.moverId || '');
  const ordered = previewInitiativeOrder(opts);
  const idx = ordered.findIndex((c) => String(c.id) === moverId);
  const position = idx >= 0 ? idx + 1 : ordered.length;
  const total = ordered.length;
  const beforeName = idx > 0 ? ordered[idx - 1]?.name ?? null : null;
  const afterName = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1]?.name ?? null : null;
  return {
    position,
    total,
    beforeName,
    afterName,
    summary: `Slot ${position} / ${total}`,
    ordered,
  };
}

export const MS_INITIAL_INITIATIVE_FLAG = 'msInitialInitiativeScore';

export function readInitialInitiativeScore(combatant: any): number | null {
  const raw =
    combatant?.getFlag?.('mastery-system', MS_INITIAL_INITIATIVE_FLAG) ??
    combatant?.flags?.['mastery-system']?.[MS_INITIAL_INITIATIVE_FLAG];
  if (raw == null || raw === '') return null;
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) ? Math.max(0, n) : null;
}
