/**
 * Hex / Sundered migration (GM, once per world).
 *
 * Stored Hex and Sundered values are halved, rounded up.
 * Template-backed powers are skipped; catalog resync writes the halved ranks.
 * The world setting makes a second run a no-op.
 */

const SETTING_NAMESPACE = 'mastery-system';
const SETTING_KEY = 'hexSunderedHalvedMigration';

export function registerHexSunderedMigrationSetting(): void {
  try {
    (game as any).settings.register(SETTING_NAMESPACE, SETTING_KEY, {
      name: 'Hex and Sundered migration',
      hint: 'Internal: true after Hex and Sundered stored values were halved once.',
      scope: 'world',
      config: false,
      type: Boolean,
      default: false,
    });
  } catch (err) {
    console.warn('Mastery System | Hex/Sundered migration: settings.register failed', err);
  }
}

export function halvedHexSunderedValue(value: number): number {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  if (n <= 0) return 0;
  return Math.ceil(n / 2);
}

function specialKey(idOrName: string | null | undefined): string {
  return String(idOrName || '')
    .trim()
    .toLowerCase()
    .replace(/\(.*$/, '')
    .replace(/[^a-z0-9]+/g, '');
}

function isSplitSpecial(idOrName: string | null | undefined): boolean {
  const key = specialKey(idOrName);
  return key === 'hex' || key === 'sundered';
}

export function halveHexSunderedLabels(text: string): string {
  return String(text || '').replace(/\b(Hex|Sundered)\((\d+)\)/g, (_, name, raw) => {
    return `${name}(${halvedHexSunderedValue(Number(raw))})`;
  });
}

function migrateStatusList(list: unknown): { next: any[]; changed: boolean } {
  if (!Array.isArray(list)) return { next: [], changed: false };
  let changed = false;
  const next = list.map((entry) => {
    if (!entry || typeof entry !== 'object') return entry;
    const id = String((entry as any).id || (entry as any).name || '');
    if (!isSplitSpecial(id)) return entry;
    const before = Math.max(0, Math.floor(Number((entry as any).value) || 0));
    if (before <= 0) return entry;
    changed = true;
    return { ...(entry as any), value: halvedHexSunderedValue(before) };
  });
  return { next, changed };
}

function migrateSpecialRows(rows: unknown): { next: any[]; changed: boolean } {
  if (!Array.isArray(rows)) return { next: [], changed: false };
  let changed = false;
  const next = rows.map((row) => {
    if (!row || typeof row !== 'object') return row;
    const key = specialKey((row as any).special || (row as any).key || (row as any).id || (row as any).name);
    if (key !== 'hex' && key !== 'sundered') return row;
    const field =
      (row as any).specialValue != null ? 'specialValue' : (row as any).rank != null ? 'rank' : 'value';
    const before = Math.max(0, Math.floor(Number((row as any)[field]) || 0));
    if (before <= 0) return row;
    changed = true;
    return { ...(row as any), [field]: halvedHexSunderedValue(before) };
  });
  return { next, changed };
}

function migrateText(value: unknown): { next: unknown; changed: boolean } {
  if (typeof value !== 'string' || !/\b(Hex|Sundered)\(\d+\)/i.test(value)) {
    return { next: value, changed: false };
  }
  const next = halveHexSunderedLabels(value);
  return { next, changed: next !== value };
}

export function hexSunderedItemUpdate(item: any): Record<string, unknown> | null {
  if (!item) return null;
  if (item.type === 'power' && String(item.system?.templateId || '').trim()) return null;

  const update: Record<string, unknown> = {};
  const sys = item.system ?? {};
  const chosen = specialKey(sys.chosenSpecial || sys.selectedSpecial);
  if ((chosen === 'hex' || chosen === 'sundered') && sys.chosenSpecialRank != null) {
    const before = Math.max(0, Math.floor(Number(sys.chosenSpecialRank) || 0));
    if (before > 0) update['system.chosenSpecialRank'] = halvedHexSunderedValue(before);
  }
  if (Array.isArray(sys.specials)) {
    const rows = migrateSpecialRows(sys.specials);
    if (rows.changed) update['system.specials'] = rows.next;
  }
  for (const field of ['description', 'effect', 'special'] as const) {
    const rewritten = migrateText(sys[field]);
    if (rewritten.changed) update[`system.${field}`] = rewritten.next;
  }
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

export function hexSunderedActorUpdate(actor: any): Record<string, unknown> | null {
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

function itemsOf(actor: any): any[] {
  const items = actor?.items;
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (typeof items.values === 'function') return Array.from(items.values());
  return [];
}

export async function runHexSunderedMigration(actors: readonly any[]): Promise<void> {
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
      const update = hexSunderedActorUpdate(actor);
      if (update) {
        await actor.update(update);
        touched += 1;
      }
      for (const item of itemsOf(actor)) {
        const itemUpdate = hexSunderedItemUpdate(item);
        if (!itemUpdate) continue;
        await item.update(itemUpdate);
        touched += 1;
      }
    } catch (err) {
      console.warn('Mastery System | Hex/Sundered migration failed for', actor?.name, err);
    }
  }
  try {
    const worldItems = g.items?.contents ?? g.items ?? [];
    for (const item of worldItems) {
      const update = hexSunderedItemUpdate(item);
      if (!update) continue;
      await item.update(update);
      touched += 1;
    }
  } catch (err) {
    console.warn('Mastery System | Hex/Sundered world-item migration failed', err);
  }

  try {
    await g.settings.set(SETTING_NAMESPACE, SETTING_KEY, true);
  } catch (err) {
    console.warn('Mastery System | Hex/Sundered migration: setting write failed', err);
  }

  try {
    await (globalThis as any).ChatMessage?.create?.({
      content:
        `<div class="mastery-migration-report"><h3>Destroyed Faith — Hex and Sundered</h3>` +
        `<p>Stored Hex and Sundered values were halved, rounded up. Documents updated: <strong>${touched}</strong>.</p></div>`,
      whisper: (globalThis as any).ChatMessage?.getWhisperRecipients?.('GM')?.map((u: any) => u.id),
    });
  } catch (err) {
    console.warn('Mastery System | Hex/Sundered migration chat failed', err);
  }
}
