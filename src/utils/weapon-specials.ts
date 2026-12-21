/**
 * Weapon Specials shared by artifacts, raise options, and the damage pipeline.
 *
 * Catalog Specials (Penetration, Precision, …) ride the wielded weapon as a
 * printed rank. They are off until a once-only Raise turns that rank on at
 * printed + MR. Matching Weapon Specials from weapon, power, and artifact
 * sources stack printed ranks (add ranks) before that Raise.
 */

import type { PowerSnapshot, PowerSpecialEntry } from '../combat/raise-resolution.js';
import { resolveArtifactBaseType } from './artifact-base-type-catalog.js';
import { getEffectById, parseEffectString } from './special-effects.js';

export interface WeaponSpecialEntry {
  key: string;
  rank: number;
}

/** Sum ranks when the same catalog special appears from multiple sources. */
export function addCatalogSpecialRank(
  specials: Array<{ key: string; rank: number }>,
  key: string,
  rank: number,
): void {
  const k = String(key || '').trim().toLowerCase();
  const r = Math.floor(Number(rank) || 0);
  if (!k || r <= 0) return;
  const existing = specials.find((sp) => sp.key === k);
  if (existing) existing.rank += r;
  else specials.push({ key: k, rank: r });
}

export function specialKeyFromLabel(label: string): string {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/\(.*$/, '')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function catalogKey(key: string): string | null {
  const id = specialKeyFromLabel(key);
  if (!id || !getEffectById(id)) return null;
  return id;
}

/** Parse a weapon special string or `{ specialId, value }` into a raisable catalog Special. */
export function parseWeaponSpecialRaw(raw: unknown): WeaponSpecialEntry | null {
  if (raw && typeof raw === 'object') {
    const ref = raw as { specialId?: string; value?: unknown };
    const key = catalogKey(String(ref.specialId || ''));
    const rank = Math.floor(Number(ref.value) || 0);
    if (!key || rank <= 0) return null;
    return { key, rank };
  }
  const text = String(raw ?? '').trim();
  if (!text || text === '—' || text === '-') return null;
  const parsed = parseEffectString(text);
  if (parsed?.specialId) {
    const key = catalogKey(parsed.specialId);
    const rank = Math.floor(Number(parsed.value) || 0);
    if (!key || rank <= 0) return null;
    return { key, rank };
  }
  const match = text.match(/^([^(]+)\((\d+)\)$/);
  if (!match) return null;
  const key = catalogKey(match[1]);
  const rank = parseInt(match[2], 10);
  if (!key || rank <= 0) return null;
  return { key, rank };
}

/**
 * Catalog weapons print their Special column as one line
 * ("Penetration(4), Precision(2)"); each Special must be its own entry.
 */
export function splitWeaponSpecialList(list: unknown): unknown[] {
  if (!Array.isArray(list)) return [];
  const out: unknown[] = [];
  for (const row of list) {
    if (typeof row === 'string') {
      for (const part of row.split(',')) {
        const t = part.trim();
        if (t && t !== '—' && t !== '-') out.push(t);
      }
    } else {
      out.push(row);
    }
  }
  return out;
}

export function weaponSpecialEntries(weapon: any): WeaponSpecialEntry[] {
  const raw = weapon?.system?.specials;
  if (!Array.isArray(raw)) return [];
  const out: WeaponSpecialEntry[] = [];
  for (const row of splitWeaponSpecialList(raw)) {
    const entry = parseWeaponSpecialRaw(row);
    if (!entry) continue;
    addCatalogSpecialRank(out, entry.key, entry.rank);
  }
  return out;
}

/**
 * Power Specials stay on the hit. Weapon Specials stay off until a Raise.
 */
export function parkWeaponSpecialsForRaises(
  snapshot: PowerSnapshot,
  onHitKeys: Iterable<string>,
): { onHit: PowerSnapshot; raiseSource: PowerSnapshot } {
  const keepKeys = new Set(
    [...onHitKeys].map((k) => String(k || '').trim().toLowerCase()).filter(Boolean),
  );
  const keep = snapshot.specials.filter((sp) => keepKeys.has(sp.key));
  const latent = snapshot.specials.filter((sp) => !keepKeys.has(sp.key));
  return {
    onHit: { ...snapshot, specials: keep },
    raiseSource: { ...snapshot, specials: latent },
  };
}

export function mergeWeaponSpecialsIntoSnapshot(
  snapshot: PowerSnapshot,
  entries: WeaponSpecialEntry[],
): PowerSnapshot {
  const specials: PowerSpecialEntry[] = snapshot.specials.map((sp) => ({ ...sp }));
  for (const entry of entries) {
    addCatalogSpecialRank(specials, entry.key, entry.rank);
  }
  return { ...snapshot, specials };
}

function numericSpecialRank(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.floor(value);
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) return null;
  const n = parseInt(text, 10);
  return n > 0 ? n : null;
}

/** Base Value rows of type `weaponSpecial` with a positive numeric rank. */
export function specialRefsFromBaseValueRows(
  rows: unknown,
): Array<{ specialId: string; value: number }> {
  if (!Array.isArray(rows)) return [];
  const out: Array<{ specialId: string; value: number }> = [];
  const seen = new Set<string>();
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const rec = row as { type?: string; label?: string; specialId?: string; value?: unknown };
    if (String(rec.type || '') !== 'weaponSpecial') continue;
    const key = catalogKey(String(rec.specialId || rec.label || ''));
    const rank = numericSpecialRank(rec.value);
    if (!key || rank == null || seen.has(key)) continue;
    seen.add(key);
    out.push({ specialId: key, value: rank });
  }
  return out;
}

/**
 * When an artifact weapon blob has no Specials, recover them from its Base
 * Values, then from the chosen mundane base type (`weapon:heavy-crossbow`, …).
 */
export function backfillArtifactWeaponSpecials(sys: any, existing: unknown): unknown[] {
  const list = Array.isArray(existing) ? existing : [];
  if (list.length > 0) return list;
  const fromRows = specialRefsFromBaseValueRows(sys?.baseValues);
  if (fromRows.length) return fromRows;
  const prefill = resolveArtifactBaseType(String(sys?.baseTypeKey || ''));
  if (prefill?.kind === 'weapon' && prefill.specials.length) return prefill.specials;
  return list;
}

function effectKey(text: string): string | null {
  return parseWeaponSpecialRaw(text)?.key ?? null;
}

/**
 * On-hit Specials are the ones the resolved power snapshot already lists.
 * A printed weapon Special stays off until a Raise turns that rank on.
 */
export function selectOnHitSpecialEffects(
  available: Array<{ type?: string; effect?: string }>,
): string[] {
  const used: string[] = [];
  const covered = new Set<string>();
  for (const special of available) {
    if (special.type !== 'power-special' || !special.effect) continue;
    const key = effectKey(special.effect);
    if (key && covered.has(key)) continue;
    used.push(special.effect);
    if (key) covered.add(key);
  }
  return used;
}

/**
 * Penetration(X) ignores 3 Armor per point (Regelwerk 2026-12-21). The system's own
 * price list values 1d8 at about 2.5 Armor (Passive: Damage +2d8 = Armor Reduction 5).
 * A Weapon Special Raise turns Penetration on at printed rank + MR; that total is
 * then multiplied here. Example: Penetration(4) at MR 2 → 6 points → 18 Armor.
 */
export const PENETRATION_ARMOR_PER_POINT = 3;

/** Armor ignored by a Penetration(X) total for one hit. */
export function penetrationArmorIgnored(points: number): number {
  return Math.max(0, Math.floor(Number(points) || 0)) * PENETRATION_ARMOR_PER_POINT;
}
