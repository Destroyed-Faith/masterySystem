/**
 * Per-round turn bookkeeping: each combatant runs turn-start effects once,
 * and completed Turns are tracked for undo / round clear.
 *
 * (Turn Defer was removed — players delay via initiative edit on the carousel.)
 */

export const TURN_STARTED_IDS_FLAG = 'turnStartedCombatantIds';
export const COMPLETED_IDS_FLAG = 'completedCombatantIds';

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

export function readTurnStartedIds(combat: any): string[] {
  return readIdList(combat, TURN_STARTED_IDS_FLAG);
}

export function readCompletedIds(combat: any): string[] {
  return readIdList(combat, COMPLETED_IDS_FLAG);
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
  if (completed.includes(id)) return;
  await writeIdList(combat, COMPLETED_IDS_FLAG, [...completed, id]);
}

/** Whether start-of-turn effects should run for this combatant. */
export function shouldRunTurnStartEffects(combat: any, combatantId: string): boolean {
  const id = String(combatantId || '').trim();
  if (!id) return true;
  if (hasCombatantStartedTurn(combat, id)) return false;
  return true;
}

/** Clear per-round turn bookkeeping when a new Round begins. */
export async function clearDeferStateForNewRound(combat: any): Promise<void> {
  if (!combat?.update) return;
  const keys = [TURN_STARTED_IDS_FLAG, COMPLETED_IDS_FLAG];
  if (keys.every((k) => readIdList(combat, k).length === 0)) return;
  await combat.update(Object.fromEntries(keys.map((k) => [`flags.mastery-system.${k}`, []])));
}
