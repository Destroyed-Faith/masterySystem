/**
 * Player-sheet status list: combat specials plus leftover Temp HP.
 */

import { getEffectById } from '../utils/special-effects.js';
import {
  raiseStatusEffectAt,
  readActorStatusEffects,
  reduceStatusEffectAt,
  STATUS_STACK_MAX,
  statusEntryId,
} from '../system/active-specials.js';
import { writeActorStatusList } from '../system/assign-status.js';
import { formatTempHPSources } from '../combat/passive-triggers.js';
import {
  invisibilityTokenEffectEnabled,
  isInvisibleStatusId,
} from '../combat/invisibility-presentation.js';
import { isHeavySpecial } from '../combat/heavy-specials.js';

export type CharacterStatusKind = 'special' | 'tempHP';

export interface CharacterStatusRow {
  kind: CharacterStatusKind;
  index: number;
  id: string;
  name: string;
  value: number | null;
  hasValue: boolean;
  heavy: boolean;
  canReduce: boolean;
  canIncrease: boolean;
  /** Invisible row: switch for the token icon and ghost opacity. */
  showInvisTokenToggle: boolean;
  invisTokenEffectOn: boolean;
}

export function buildCharacterStatusRows(actor: Actor | null | undefined): CharacterStatusRow[] {
  const rows: CharacterStatusRow[] = [];
  const list = readActorStatusEffects(actor);
  for (let index = 0; index < list.length; index++) {
    const entry = list[index];
    const id = statusEntryId(entry) || String(entry?.id || '').trim();
    const rawName = String(entry?.name || '').trim();
    const catalog = id ? getEffectById(id) : undefined;
    const name = catalog?.name || rawName || id || `Status ${index + 1}`;
    const valueNum = Math.floor(Number(entry?.value));
    const storedValue =
      entry?.value !== undefined &&
      entry?.value !== null &&
      entry?.value !== ('' as any) &&
      Number.isFinite(valueNum);
    const hasValue = storedValue || catalog?.hasValue === true;
    const value = storedValue ? valueNum : hasValue ? 1 : null;
    rows.push({
      kind: 'special',
      index,
      id,
      name,
      value,
      hasValue,
      heavy: isHeavySpecial(id || name),
      canReduce: hasValue && (value ?? 0) > 0,
      canIncrease: hasValue && (value ?? 0) > 0 && (value ?? 0) < STATUS_STACK_MAX,
      showInvisTokenToggle: isInvisibleStatusId(id),
      invisTokenEffectOn: isInvisibleStatusId(id) && invisibilityTokenEffectEnabled(actor),
    });
  }

  const tempHP = Math.max(0, Math.floor(Number((actor as any)?.system?.health?.tempHP ?? 0) || 0));
  if (tempHP > 0) {
    const tempHPSourcesLine = formatTempHPSources(actor);
    rows.push({
      kind: 'tempHP',
      index: -1,
      id: 'tempHP',
      name: tempHPSourcesLine ? `Temp HP (${tempHPSourcesLine})` : 'Temp HP',
      value: tempHP,
      hasValue: true,
      heavy: false,
      // ± adjusts the total; the actor's _preUpdate turns that into pool changes
      // (a raise goes to the manual pool, a reduction drains in damage order).
      canReduce: true,
      canIncrease: true,
      showInvisTokenToggle: false,
      invisTokenEffectOn: false,
    });
  }
  return rows;
}

export async function removeCharacterStatusRow(actor: Actor, row: CharacterStatusRow): Promise<void> {
  if (row.kind === 'tempHP') {
    await (actor as any).update({ 'system.health.tempHP': 0 });
    return;
  }
  const list = readActorStatusEffects(actor);
  if (row.index < 0 || row.index >= list.length) return;
  await writeActorStatusList(actor, list.filter((_, i) => i !== row.index));
}

/** Temp HP total ± steps (never below 0). */
async function adjustTempHPTotal(actor: Actor, delta: number): Promise<void> {
  const current = Math.max(0, Math.floor(Number((actor as any)?.system?.health?.tempHP ?? 0) || 0));
  const next = Math.max(0, current + Math.trunc(delta));
  if (next === current) return;
  await (actor as any).update({ 'system.health.tempHP': next });
}

export async function reduceCharacterStatusRow(actor: Actor, row: CharacterStatusRow, steps: number): Promise<void> {
  if (row.kind === 'tempHP') {
    await adjustTempHPTotal(actor, -Math.max(1, Math.floor(steps) || 1));
    return;
  }
  if (row.kind !== 'special') return;
  const list = readActorStatusEffects(actor);
  if (row.index < 0 || row.index >= list.length) return;
  await writeActorStatusList(actor, reduceStatusEffectAt(list, row.index, steps));
}

export async function raiseCharacterStatusRow(actor: Actor, row: CharacterStatusRow, steps: number): Promise<void> {
  if (row.kind === 'tempHP') {
    await adjustTempHPTotal(actor, Math.max(1, Math.floor(steps) || 1));
    return;
  }
  if (row.kind !== 'special' || !row.canIncrease) return;
  const list = readActorStatusEffects(actor);
  if (row.index < 0 || row.index >= list.length) return;
  const entry = list[row.index];
  const raw = Math.floor(Number(entry?.value));
  const stored =
    entry?.value !== undefined &&
    entry?.value !== null &&
    entry?.value !== ('' as any) &&
    Number.isFinite(raw) &&
    raw > 0;
  const base = stored
    ? list
    : list.map((item, index) => (index === row.index ? { ...item, value: row.value ?? 1 } : item));
  await writeActorStatusList(actor, raiseStatusEffectAt(base, row.index, steps));
}
