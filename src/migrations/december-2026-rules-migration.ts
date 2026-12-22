/**
 * December 2026 rules migration (GM, once per world).
 *
 * - Permanent Colorless Stones become unassigned Attribute Stones.
 * - Light Crossbow / Heavy Crossbow items become Crossbow.
 * - Restoration per-Power pools are cleared; the daily Restoration Limit starts unused.
 * - Owned Maximization Passives / Buffs stay; owners get a replacement warning.
 */

import { isRetiredMaximizationPower } from '../utils/retired-maximization-powers.js';
import { WEAPONS } from '../utils/weapons.js';

const SETTING_NAMESPACE = 'mastery-system';
const SETTING_KEY = 'december2026RulesMigration';

const CROSSBOW = WEAPONS.find((w) => w.name === 'Crossbow');

export function isLegacyCrossbowName(name: string): boolean {
  const n = String(name || '').trim().toLowerCase();
  return n === 'light crossbow' || n === 'heavy crossbow';
}

export function crossbowItemUpdate(item: any): Record<string, unknown> | null {
  if (!item || item.type !== 'weapon') return null;
  if (!isLegacyCrossbowName(item.name) && !isLegacyCrossbowName(item.system?.weaponType)) return null;
  if (!CROSSBOW) return null;
  return {
    name: 'Crossbow',
    'system.weaponDamage': CROSSBOW.weaponDamage,
    'system.hands': CROSSBOW.hands,
    'system.innateAbilities': [...CROSSBOW.innateAbilities],
    'system.special': CROSSBOW.special,
    'system.description': CROSSBOW.description,
    'system.requiresAmmunition': true,
    'system.ammunitionType': 'bolt',
  };
}

function itemsOf(actor: any): any[] {
  const items = actor?.items;
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (typeof items.values === 'function') return Array.from(items.values());
  return [];
}

export function registerDecember2026RulesMigrationSetting(): void {
  try {
    (game as any).settings.register(SETTING_NAMESPACE, SETTING_KEY, {
      name: 'December 2026 rules migration',
      hint: 'Internal: true after the December 2026 actor/item migration ran.',
      scope: 'world',
      config: false,
      type: Boolean,
      default: false,
    });
  } catch (err) {
    console.warn('Mastery System | December 2026 migration: settings.register failed', err);
  }
}

async function migrateActor(actor: any): Promise<{ colorless: number; crossbows: number; maximization: number }> {
  let colorless = 0;
  let crossbows = 0;
  let maximization = 0;
  const oldColorless = Math.max(0, Math.floor(Number(actor?.system?.progression?.permanentColorless) || 0));
  const order = Array.isArray(actor?.system?.progression?.stoneSlotOrder)
    ? actor.system.progression.stoneSlotOrder.map((entry: unknown) => {
        const choice = entry == null ? '' : String(entry);
        return choice === 'colorless' || choice.startsWith('colorless#') ? null : entry;
      })
    : null;
  const slotColorless = Array.isArray(actor?.system?.progression?.stoneSlotOrder)
    ? actor.system.progression.stoneSlotOrder.filter((entry: unknown) => {
        const choice = entry == null ? '' : String(entry);
        return choice === 'colorless' || choice.startsWith('colorless#');
      }).length
    : 0;
  if (oldColorless > 0 || slotColorless > 0) {
    await actor.update({
      'system.progression.permanentColorless': 0,
      'system.stonePools.colorless.max': 0,
      'system.stonePools.colorless.current': 0,
      ...(order ? { 'system.progression.stoneSlotOrder': order } : {}),
    });
    colorless = Math.max(oldColorless, slotColorless);
  }
  if (actor?.getFlag?.('mastery-system', 'healthLevelRecoverySpent') != null) {
    await actor.unsetFlag('mastery-system', 'healthLevelRecoverySpent');
  }
  for (const item of itemsOf(actor)) {
    const update = crossbowItemUpdate(item);
    if (update) {
      await item.update(update);
      crossbows += 1;
    }
    if (isRetiredMaximizationPower(item)) maximization += 1;
  }
  return { colorless, crossbows, maximization };
}

export async function runDecember2026RulesMigration(actors: readonly any[]): Promise<void> {
  const g = (globalThis as any).game;
  if (!g?.user?.isGM) return;
  let done = false;
  try {
    done = g.settings.get(SETTING_NAMESPACE, SETTING_KEY) === true;
  } catch {
    done = false;
  }
  if (done) return;

  let colorless = 0;
  let crossbows = 0;
  const maximizationOwners: string[] = [];
  for (const actor of actors || []) {
    try {
      const result = await migrateActor(actor);
      colorless += result.colorless;
      crossbows += result.crossbows;
      if (result.maximization > 0) maximizationOwners.push(String(actor?.name ?? '?'));
    } catch (err) {
      console.warn('Mastery System | December 2026 migration failed for', actor?.name, err);
    }
  }

  try {
    const worldItems = g.items?.contents ?? g.items ?? [];
    for (const item of worldItems) {
      const update = crossbowItemUpdate(item);
      if (update) {
        await item.update(update);
        crossbows += 1;
      }
    }
  } catch (err) {
    console.warn('Mastery System | December 2026 world-item Crossbow migration failed', err);
  }

  try {
    await g.settings.set(SETTING_NAMESPACE, SETTING_KEY, true);
  } catch (err) {
    console.warn('Mastery System | December 2026 migration: setting write failed', err);
  }

  const lines = [
    `<p>December 2026 rules migration applied.</p>`,
    `<ul>`,
    `<li>Permanent Colorless Stones refunded: <strong>${colorless}</strong> (assign the returned Stones to Attributes).</li>`,
    `<li>Crossbow items updated: <strong>${crossbows}</strong>.</li>`,
    `</ul>`,
  ];
  if (maximizationOwners.length) {
    lines.push(
      `<p><strong>Maximization Powers remain on:</strong> ${maximizationOwners.join(', ')}. ` +
        `Those Powers grant nothing. Delete them and pick a replacement; sheet deletion refunds the XP.</p>`,
    );
  }
  try {
    await (globalThis as any).ChatMessage?.create?.({
      content: `<div class="mastery-migration-report"><h3>Destroyed Faith — December 2026</h3>${lines.join('')}</div>`,
      whisper: (globalThis as any).ChatMessage?.getWhisperRecipients?.('GM')?.map((u: any) => u.id),
    });
  } catch (err) {
    console.warn('Mastery System | December 2026 migration chat failed', err);
  }
}
