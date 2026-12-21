/**
 * Colorless Stone ledger + Round-End Recovery helpers.
 *
 * Pool states are Ready, Exhausted and Sealed only. Stones bound to an Artifact or
 * Summon have left the pool (`stonePools.colorless.bound`) and get no ledger row.
 * Exhausted permanent and Initiative Colorless Stones cost 2 Recovery points
 * each and may return without designation. Sealed and Inspired stones
 * never recover this way. Absorption/granted/Inspired stones vanish when spent.
 * Influence: Inspire lives in `inspire.ts`.
 */

import { getActionEconomyActor } from '../combat/action-economy.js';
import { readPreparationPhase } from './preparation-phase.js';
import {
  dropItemColorlessStones,
  getExhaustedInitiativeColorlessStones,
  getInitiativeColorlessStones,
  getInspiredColorlessStones,
  getItemColorlessStones,
  getPermanentColorlessStones,
  restoreInitiativeColorlessStones,
} from './colorless-stones.js';

const LEDGER_FLAG = 'colorlessStoneLedger';
const ABSORPTION_READY = 'absorptionReadyStones';
/** Legacy Colorless Recovery flags — cleared on combat end. */
const LEGACY_RECOVERY_FLAG = 'colorlessRecovery';
const LEGACY_DRAFT_FLAG = 'colorlessRecoveryDraft';

export type ColorlessStoneSource =
  | 'permanent'
  | 'initiative'
  | 'absorption'
  | 'granted'
  | 'inspired';
export type ColorlessStoneState = 'ready' | 'exhausted' | 'sealed';

export interface ColorlessStoneRow {
  id: string;
  source: ColorlessStoneSource;
  state: ColorlessStoneState;
  temporary: boolean;
}

interface Ledger {
  next: number;
  stones: ColorlessStoneRow[];
}

/**
 * Preparation is still open for Stone Ability activation (Inspire, etc.).
 * Kept under the historical name for existing call sites.
 */
export function colorlessRecoveryPreparationOpen(
  actor: any,
  combat: { id?: string; round?: number; started?: boolean } | null,
): boolean {
  if (!combat?.id) return false;
  const raw = actor?.getFlag?.('mastery-system', 'preparationPhase');
  if (!raw || typeof raw !== 'object') return combat.started !== true;
  if (String((raw as { combatId?: string }).combatId || '') !== String(combat.id)) return false;
  if (Math.floor(Number((raw as { round?: number }).round) || 0) !== Math.floor(Number(combat.round) || 0)) {
    return false;
  }
  return readPreparationPhase(raw, String(combat.id), Number(combat.round) || 0).assignment !== 'confirmed';
}

/** Deep equality for plain flag data (key order does not matter). */
function sameLedgerData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => sameLedgerData(v, b[i]));
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => sameLedgerData((a as any)[k], (b as any)[k]));
}

function readLedger(actor: any): Ledger {
  const raw = actor?.getFlag?.('mastery-system', LEDGER_FLAG);
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as Ledger).stones)) {
    return { next: 1, stones: [] };
  }
  return {
    next: Math.max(1, Math.floor(Number((raw as Ledger).next) || 1)),
    stones: (raw as Ledger).stones
      .filter((row) => row && row.id && row.source)
      .map((row) => ({
        id: String(row.id),
        source: row.source,
        state: row.state === 'sealed' || row.state === 'exhausted' ? row.state : 'ready',
        temporary: row.source !== 'permanent',
      })),
  };
}

function poolNumbers(actor: any): { max: number; ready: number; sealed: number; bound: number } {
  const pool = actor?.system?.stonePools?.colorless ?? {};
  const max = Math.max(0, Math.floor(Number(pool.max) || 0));
  const ready = Math.max(0, Math.floor(Number(pool.current) || 0));
  const sealed = Math.max(0, Math.floor(Number(pool.sealed) || 0));
  const bound = Math.max(0, Math.floor(Number(pool.bound) || 0));
  return { max, ready: Math.min(ready, max), sealed: Math.min(sealed, max), bound: Math.min(bound, max) };
}

function fitRows(
  existing: ColorlessStoneRow[],
  source: ColorlessStoneSource,
  total: number,
  ready: number,
  sealed: number,
  mint: () => string,
): ColorlessStoneRow[] {
  const rows = existing.filter((row) => row.source === source).map((row) => ({ ...row }));
  while (rows.length < total) {
    rows.push({
      id: source === 'permanent' ? `permanent:${rows.length}` : mint(),
      source,
      state: 'ready',
      temporary: source !== 'permanent',
    });
  }
  const kept = rows.slice(0, total);
  let sealLeft = sealed;
  for (const row of kept) {
    if (row.state === 'sealed' && sealLeft > 0) sealLeft -= 1;
  }
  for (const row of kept) {
    if (sealLeft <= 0) break;
    if (row.state === 'ready' || row.state === 'exhausted') {
      row.state = 'sealed';
      sealLeft -= 1;
    }
  }
  const free = kept.filter((row) => row.state === 'ready' || row.state === 'exhausted');
  let readyLeft = Math.min(ready, free.length);
  for (const row of free) {
    if (row.state === 'ready' && readyLeft > 0) readyLeft -= 1;
    else if (row.state === 'ready') row.state = 'exhausted';
  }
  for (const row of free) {
    if (readyLeft <= 0) break;
    if (row.state === 'exhausted') {
      row.state = 'ready';
      readyLeft -= 1;
    }
  }
  return kept;
}

export function listColorlessStones(actor: any): ColorlessStoneRow[] {
  return readLedger(actor).stones;
}

export async function syncColorlessStoneLedger(actor: any): Promise<ColorlessStoneRow[]> {
  const ledger = readLedger(actor);
  let seq = ledger.next;
  const mint = () => `${seq++}`;
  const perm = poolNumbers(actor);
  const inPool = Math.max(0, perm.max - perm.bound);
  const permSealed = Math.min(perm.sealed, inPool);
  const permReady = Math.min(perm.ready, inPool - permSealed);
  const initReady = getInitiativeColorlessStones(actor);
  const initExhausted = getExhaustedInitiativeColorlessStones(actor);
  const inspired = getInspiredColorlessStones(actor);
  const absorption = Math.max(0, Math.floor(Number(actor?.getFlag?.('mastery-system', ABSORPTION_READY)) || 0));
  const granted = Math.max(0, getItemColorlessStones(actor) - absorption);
  const stones = [
    ...fitRows(ledger.stones, 'permanent', inPool, permReady, permSealed, mint),
    ...fitRows(ledger.stones, 'initiative', initReady + initExhausted, initReady, 0, () => `initiative:${mint()}`),
    ...fitRows(ledger.stones, 'inspired', inspired, inspired, 0, () => `inspired:${mint()}`),
    ...fitRows(ledger.stones, 'absorption', absorption, absorption, 0, () => `absorption:${mint()}`),
    ...fitRows(ledger.stones, 'granted', granted, granted, 0, () => `granted:${mint()}`),
  ];
  const next = { next: seq, stones };
  // Called from every Stone Powers render: skip the write (server round trip and
  // a re-render on every client) when the stored ledger already matches.
  if (!sameLedgerData(actor?.getFlag?.('mastery-system', LEDGER_FLAG), next)) {
    await actor?.setFlag?.('mastery-system', LEDGER_FLAG, next);
  }
  return stones;
}

/** Sources that can return through Round-End Recovery (2 points each). */
export function isRecoverableColorlessSource(source: string): boolean {
  return source === 'permanent' || source === 'initiative';
}

/**
 * Exhausted Colorless Stones eligible for Round-End Recovery.
 * Skips Sealed, Inspired, and spent Absorption/granted stones.
 */
export function exhaustedRecoverableColorlessIds(actor: any): string[] {
  return readLedger(actor)
    .stones.filter(
      (row) =>
        row.state === 'exhausted' &&
        isRecoverableColorlessSource(row.source) &&
        row.source !== 'inspired' &&
        !String(row.id).startsWith('inspired:'),
    )
    .map((row) => row.id);
}

/**
 * Restore Exhausted Colorless Stones by id for Round-End Recovery.
 * Permanent and Initiative only.
 */
export async function restoreExhaustedColorlessStones(actor: any, ids: string[]): Promise<string[]> {
  const owner = getActionEconomyActor(actor) ?? actor;
  const restored: string[] = [];
  for (const id of ids) {
    if (!id || restored.includes(id)) continue;
    const stones = await syncColorlessStoneLedger(owner);
    const row = stones.find((stone) => stone.id === id);
    if (!row || row.state !== 'exhausted' || !isRecoverableColorlessSource(row.source)) continue;
    if (row.source === 'inspired' || String(row.id).startsWith('inspired:')) continue;
    row.state = 'ready';
    const ledger = readLedger(owner);
    ledger.stones = ledger.stones.map((stone) => (stone.id === row.id ? row : stone));
    if (!ledger.stones.some((stone) => stone.id === row.id)) ledger.stones.push(row);
    await owner.setFlag?.('mastery-system', LEDGER_FLAG, ledger);
    if (row.source === 'initiative') {
      const back = await restoreInitiativeColorlessStones(owner, 1);
      if (back <= 0) {
        row.state = 'exhausted';
        await owner.setFlag?.('mastery-system', LEDGER_FLAG, ledger);
        continue;
      }
    } else if (row.source === 'permanent') {
      const perm = getPermanentColorlessStones(owner);
      const next = perm.current + 1;
      await owner.update?.({ 'system.stonePools.colorless.current': next });
      try {
        const combat = (globalThis as any).game?.combat;
        if (combat?.id) {
          const { setCombatPoolCurrent } = await import('./stone-combat-ledger.js');
          await setCombatPoolCurrent(owner, 'colorless', next, combat);
        }
      } catch {
        /* pool current already raised */
      }
    } else {
      row.state = 'exhausted';
      await owner.setFlag?.('mastery-system', LEDGER_FLAG, ledger);
      continue;
    }
    restored.push(id);
    await syncColorlessStoneLedger(owner);
  }
  return restored;
}

/** Remove a temporary source. */
export async function expireTemporaryColorlessSource(
  actor: any,
  source: 'absorption' | 'granted' | 'initiative' | 'inspired',
): Promise<void> {
  const owner = getActionEconomyActor(actor) ?? actor;
  if (source === 'initiative') {
    const { clearInitiativeColorlessStones } = await import('./colorless-stones.js');
    await clearInitiativeColorlessStones(owner);
  } else if (source === 'inspired') {
    const { clearInspiredColorlessStones } = await import('./colorless-stones.js');
    await clearInspiredColorlessStones(owner);
  } else if (source === 'absorption') {
    const n = Math.max(0, Math.floor(Number(owner?.getFlag?.('mastery-system', ABSORPTION_READY)) || 0));
    if (n > 0) await dropItemColorlessStones(owner, n);
    await owner?.unsetFlag?.('mastery-system', ABSORPTION_READY);
  } else {
    const absorption = Math.max(0, Math.floor(Number(owner?.getFlag?.('mastery-system', ABSORPTION_READY)) || 0));
    const granted = Math.max(0, getItemColorlessStones(owner) - absorption);
    if (granted > 0) await dropItemColorlessStones(owner, granted);
  }
  await syncColorlessStoneLedger(owner);
}

/** Combat end: drop ledger + legacy Colorless Recovery flags. */
export async function clearColorlessRecovery(actor: any): Promise<void> {
  await actor?.unsetFlag?.('mastery-system', LEGACY_RECOVERY_FLAG);
  await actor?.unsetFlag?.('mastery-system', LEGACY_DRAFT_FLAG);
  await actor?.unsetFlag?.('mastery-system', LEDGER_FLAG);
  try {
    const { clearInspireRoundState } = await import('./inspire.js');
    await clearInspireRoundState(actor);
  } catch {
    /* inspire module optional during partial loads */
  }
}
