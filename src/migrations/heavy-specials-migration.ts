/**
 * Heavy Specials migration (GM, once per world).
 *
 * Old stored Ruin values are multiplied by 2 and Lacerate by 5.
 * Power items that resync from the catalog are left alone; the catalog
 * already stores the printed heavy values. Status stacks, NPC attacks,
 * summon Lacerate, artifact weapon specials, and printed item text are
 * updated here. The world setting makes a second run a no-op.
 */

import {
  multiplyLegacyHeavyLabels,
  multiplyLegacyHeavyValue,
  normalizeHeavySpecialId,
} from '../combat/heavy-specials.js';

const SETTING_NAMESPACE = 'mastery-system';
const SETTING_KEY = 'heavySpecialsMigration';

export function registerHeavySpecialsMigrationSetting(): void {
  try {
    (game as any).settings.register(SETTING_NAMESPACE, SETTING_KEY, {
      name: 'Heavy Specials migration',
      hint: 'Internal: true after Ruin and Lacerate stored values were multiplied once.',
      scope: 'world',
      config: false,
      type: Boolean,
      default: false,
    });
  } catch (err) {
    console.warn('Mastery System | Heavy Specials migration: settings.register failed', err);
  }
}

function itemsOf(actor: any): any[] {
  const items = actor?.items;
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (typeof items.values === 'function') return Array.from(items.values());
  return [];
}

function migrateStatusList(list: unknown): { next: any[]; changed: boolean } {
  if (!Array.isArray(list)) return { next: [], changed: false };
  let changed = false;
  const next = list.map((entry) => {
    if (!entry || typeof entry !== 'object') return entry;
    const id = String((entry as any).id || (entry as any).name || '');
    const key = normalizeHeavySpecialId(id);
    if (key !== 'ruin' && key !== 'lacerate') return entry;
    const before = Math.max(0, Math.floor(Number((entry as any).value) || 0));
    if (before <= 0) return entry;
    changed = true;
    return { ...(entry as any), value: multiplyLegacyHeavyValue(key, before) };
  });
  return { next, changed };
}

function migrateSpecialRows(rows: unknown): { next: any[]; changed: boolean } {
  if (!Array.isArray(rows)) return { next: [], changed: false };
  let changed = false;
  const next = rows.map((row) => {
    if (!row || typeof row !== 'object') return row;
    const key = normalizeHeavySpecialId((row as any).special || (row as any).key || (row as any).id);
    if (key !== 'ruin' && key !== 'lacerate') return row;
    const field = (row as any).specialValue != null ? 'specialValue' : (row as any).rank != null ? 'rank' : 'value';
    const before = Math.max(0, Math.floor(Number((row as any)[field]) || 0));
    if (before <= 0) return row;
    changed = true;
    return { ...(row as any), [field]: multiplyLegacyHeavyValue(key, before) };
  });
  return { next, changed };
}

function migrateText(value: unknown): { next: unknown; changed: boolean } {
  if (typeof value !== 'string' || !/\b(Ruin|Lacerate)\(\d+\)/i.test(value)) {
    return { next: value, changed: false };
  }
  const next = multiplyLegacyHeavyLabels(value);
  return { next, changed: next !== value };
}

/** Pure item patch used by tests and the world migration. */
export function heavySpecialItemUpdate(item: any): Record<string, unknown> | null {
  if (!item) return null;
  // Template-backed powers are rewritten from the catalog on load.
  if (item.type === 'power' && String(item.system?.templateId || '').trim()) return null;

  const update: Record<string, unknown> = {};
  const sys = item.system ?? {};

  const chosen = normalizeHeavySpecialId(sys.chosenSpecial || sys.selectedSpecial);
  if ((chosen === 'ruin' || chosen === 'lacerate') && sys.chosenSpecialRank != null) {
    const before = Math.max(0, Math.floor(Number(sys.chosenSpecialRank) || 0));
    if (before > 0) update['system.chosenSpecialRank'] = multiplyLegacyHeavyValue(chosen, before);
  }

  if (Array.isArray(sys.specials)) {
    const rows = migrateSpecialRows(sys.specials);
    if (rows.changed) update['system.specials'] = rows.next;
  }

  for (const field of ['description', 'effect', 'special'] as const) {
    const rewritten = migrateText(sys[field] ?? (field === 'description' ? item.system?.description : undefined));
    if (rewritten.changed) update[`system.${field}`] = rewritten.next;
  }
  const nameText = migrateText(item.name);
  if (nameText.changed) update.name = nameText.next;

  const weaponSpecials = sys.weaponProfile?.specials ?? sys.artifactWeapon?.specials;
  if (Array.isArray(weaponSpecials)) {
    const rows = migrateSpecialRows(weaponSpecials);
    if (rows.changed) {
      if (sys.weaponProfile?.specials) update['system.weaponProfile.specials'] = rows.next;
      else update['system.artifactWeapon.specials'] = rows.next;
    }
  }

  return Object.keys(update).length ? update : null;
}

export function heavySpecialActorUpdate(actor: any): Record<string, unknown> | null {
  if (!actor) return null;
  const update: Record<string, unknown> = {};
  const statuses = migrateStatusList(actor.system?.statusEffects);
  if (statuses.changed) update['system.statusEffects'] = statuses.next;

  const baseSpecials = migrateSpecialRows(actor.system?.npcBaseAttack?.specials);
  if (baseSpecials.changed) update['system.npcBaseAttack.specials'] = baseSpecials.next;

  const attacks = actor.system?.attackValues;
  if (Array.isArray(attacks)) {
    let changed = false;
    const next = attacks.map((row: any) => {
      const specials = migrateSpecialRows(row?.specials);
      if (!specials.changed) return row;
      changed = true;
      return { ...row, specials: specials.next };
    });
    if (changed) update['system.attackValues'] = next;
  }

  return Object.keys(update).length ? update : null;
}

async function migrateActor(actor: any): Promise<number> {
  let changed = 0;
  const update = heavySpecialActorUpdate(actor);
  if (update) {
    await actor.update(update);
    changed += 1;
  }
  for (const item of itemsOf(actor)) {
    const itemUpdate = heavySpecialItemUpdate(item);
    if (!itemUpdate) continue;
    await item.update(itemUpdate);
    changed += 1;
  }
  return changed;
}

export async function runHeavySpecialsMigration(actors: readonly any[]): Promise<void> {
  const g = (globalThis as any).game;
  if (!g?.user?.isGM) return;
  let done = false;
  try {
    done = g.settings.get(SETTING_NAMESPACE, SETTING_KEY) === true;
  } catch {
    done = false;
  }
  if (done) return;

  let touched = 0;
  for (const actor of actors || []) {
    try {
      touched += await migrateActor(actor);
    } catch (err) {
      console.warn('Mastery System | Heavy Specials migration failed for', actor?.name, err);
    }
  }
  try {
    const worldItems = g.items?.contents ?? g.items ?? [];
    for (const item of worldItems) {
      const update = heavySpecialItemUpdate(item);
      if (!update) continue;
      await item.update(update);
      touched += 1;
    }
  } catch (err) {
    console.warn('Mastery System | Heavy Specials world-item migration failed', err);
  }

  try {
    await g.settings.set(SETTING_NAMESPACE, SETTING_KEY, true);
  } catch (err) {
    console.warn('Mastery System | Heavy Specials migration: setting write failed', err);
  }

  try {
    await (globalThis as any).ChatMessage?.create?.({
      content:
        `<div class="mastery-migration-report"><h3>Destroyed Faith — Heavy Specials</h3>` +
        `<p>Stored Ruin values were multiplied by 2 and Lacerate values by 5. Documents updated: <strong>${touched}</strong>.</p></div>`,
      whisper: (globalThis as any).ChatMessage?.getWhisperRecipients?.('GM')?.map((u: any) => u.id),
    });
  } catch (err) {
    console.warn('Mastery System | Heavy Specials migration chat failed', err);
  }
}
