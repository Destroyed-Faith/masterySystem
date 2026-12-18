/**
 * Active Power Delivery (Core: "Delivery: Martial, Spell or Trap").
 *
 * The Delivery belongs to the Power: chosen when learned, never changed by the
 * player afterwards. Spell is legal only for Ranged Actives, Trap only for Melee
 * Actives, Martial for every Active. The same Power with another Delivery is a
 * separate Power (separate purchase).
 */

import type { PowerDelivery } from '../types/item.js';

export type { PowerDelivery };

export const POWER_DELIVERIES: readonly PowerDelivery[] = ['martial', 'spell', 'trap'];

export const POWER_DELIVERY_LABELS: Record<PowerDelivery, string> = {
  martial: 'Martial',
  spell: 'Spell',
  trap: 'Trap',
};

export const POWER_DELIVERY_ICONS: Record<PowerDelivery, string> = {
  martial: 'fa-hand-fist',
  spell: 'fa-wand-sparkles',
  trap: 'fa-bomb',
};

export function isPowerDelivery(value: unknown): value is PowerDelivery {
  return value === 'martial' || value === 'spell' || value === 'trap';
}

/** Mind Illusion / Mind Probe / Mental Control are always Spells. */
export function isMentalActiveTemplateId(templateId: unknown): boolean {
  return /^active-(mental|mind)-/.test(String(templateId || '').trim());
}

/** Deliveries a catalogue Active may be learned with. Empty for non-Actives. */
export function allowedDeliveriesForTemplate(templateId: unknown): PowerDelivery[] {
  const id = String(templateId || '').trim();
  if (!id.startsWith('active-')) return [];
  if (isMentalActiveTemplateId(id)) return ['spell'];
  if (id.startsWith('active-ranged-')) return ['martial', 'spell'];
  if (id.startsWith('active-melee-')) return ['martial', 'trap'];
  return ['martial'];
}

function powerSystemOf(item: any): any {
  return item?.system ?? {};
}

function isActivePowerItem(item: any): boolean {
  if (item?.type && item.type !== 'power') return false;
  const sys = powerSystemOf(item);
  const cat = String(sys.category || sys.powerType || '').toLowerCase();
  return cat === 'active';
}

/** Granted by an Echo / Artifact rather than learned: never asks for a Delivery. */
export function isGrantedPowerItem(item: any): boolean {
  const sys = powerSystemOf(item);
  return sys.echoBound === true || sys.fromArtifact === true || sys.artifactGranted === true;
}

/** Explicitly stored Delivery (no inference). */
export function storedPowerDelivery(item: any): PowerDelivery | null {
  const raw = powerSystemOf(item).delivery;
  return isPowerDelivery(raw) ? raw : null;
}

/**
 * Delivery of an Active power item, inferring legacy data where unambiguous:
 * stored field → `isSpell` → the only legal option → legacy items without a
 * template stay Martial. `null` = the player still has to choose.
 */
export function resolvePowerDelivery(item: any): PowerDelivery | null {
  if (!isActivePowerItem(item)) return null;
  const stored = storedPowerDelivery(item);
  if (stored) return stored;
  const sys = powerSystemOf(item);
  if (sys.isSpell === true) return 'spell';
  const allowed = allowedDeliveriesForTemplate(sys.templateId);
  if (!sys.templateId || allowed.length === 0) return 'martial';
  if (allowed.length === 1) return allowed[0]!;
  return null;
}

/** Player-learned Active on a character that has no Delivery yet. */
export function powerNeedsDeliveryChoice(item: any, actor?: any): boolean {
  if (!isActivePowerItem(item)) return false;
  const owner = actor ?? item?.parent ?? item?.actor ?? null;
  if (owner && owner.type !== 'character') return false;
  if (isGrantedPowerItem(item)) return false;
  return resolvePowerDelivery(item) === null;
}

/**
 * Delivery used at the table. NPC / granted Actives without a choice fall back
 * to Martial; a character's pending Active returns `null` (not usable yet).
 */
export function effectivePowerDelivery(item: any, actor?: any): PowerDelivery | null {
  if (!isActivePowerItem(item)) return null;
  const resolved = resolvePowerDelivery(item);
  if (resolved) return resolved;
  return powerNeedsDeliveryChoice(item, actor) ? null : 'martial';
}

/** Identity of a learned Power without its Delivery (template + chosen Special). */
export function powerBaseKey(input: {
  templateId?: unknown;
  chosenSpecial?: { key?: unknown } | null;
}): string {
  const tid = String(input?.templateId || '').trim();
  if (!tid) return '';
  const special = String(input?.chosenSpecial?.key || '').trim();
  return special ? `${tid}::${special}` : tid;
}

export interface OwnedDeliverySummary {
  /** Deliveries already fixed on owned copies of this Power. */
  owned: Set<PowerDelivery>;
  /** Copies that still need a Delivery choice. */
  pending: number;
  /** All owned copies (fixed + pending). */
  total: number;
}

/** Which Deliveries of one Power (by base key) an actor already owns. */
export function summarizeOwnedDeliveries(
  powers: Iterable<any>,
  baseKey: string,
  opts: { excludeItemId?: string } = {},
): OwnedDeliverySummary {
  const owned = new Set<PowerDelivery>();
  let pending = 0;
  let total = 0;
  if (!baseKey) return { owned, pending, total };
  for (const p of powers) {
    if (!p || (p.type && p.type !== 'power')) continue;
    if (opts.excludeItemId && String(p.id) === opts.excludeItemId) continue;
    if (powerBaseKey(powerSystemOf(p)) !== baseKey) continue;
    total += 1;
    const d = resolvePowerDelivery(p);
    if (d) owned.add(d);
    else pending += 1;
  }
  return { owned, pending, total };
}

/** Deliveries still learnable for this Power (owned ones removed). */
export function learnableDeliveries(
  templateId: unknown,
  summary: OwnedDeliverySummary,
): PowerDelivery[] {
  const allowed = allowedDeliveriesForTemplate(templateId);
  if (!allowed.length) return [];
  if (summary.total >= allowed.length) return [];
  return allowed.filter((d) => !summary.owned.has(d));
}

/** Options for a pending item's choice dialog (siblings' Deliveries removed). */
export function deliveryChoicesForItem(item: any, powers: Iterable<any>): PowerDelivery[] {
  const sys = powerSystemOf(item);
  const summary = summarizeOwnedDeliveries(powers, powerBaseKey(sys), {
    excludeItemId: item?.id ? String(item.id) : undefined,
  });
  const allowed = allowedDeliveriesForTemplate(sys.templateId);
  const free = allowed.filter((d) => !summary.owned.has(d));
  return free.length ? free : allowed;
}

/** Item update that fixes a Delivery (keeps `isSpell` in sync for Spell rules). */
export function deliveryUpdateData(
  delivery: PowerDelivery,
  opts: { castingAttribute?: string } = {},
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    'system.delivery': delivery,
    'system.isSpell': delivery === 'spell',
  };
  if (delivery === 'spell') {
    data['system.castingAttribute'] = opts.castingAttribute || 'intellect';
    data['system.spellResolution'] = 'spellAttack';
  }
  return data;
}

/** Delivery a freshly built catalogue item stores ('' = ask the player). */
export function initialDeliveryForNewPower(
  templateId: unknown,
  opts: { delivery?: PowerDelivery | null; isSpell?: boolean },
): PowerDelivery | '' {
  const allowed = allowedDeliveriesForTemplate(templateId);
  if (!allowed.length) return '';
  if (opts.delivery && allowed.includes(opts.delivery)) return opts.delivery;
  if (opts.isSpell && allowed.includes('spell')) return 'spell';
  if (allowed.length === 1) return allowed[0]!;
  if (allowed.includes('trap')) return '';
  return 'martial';
}
