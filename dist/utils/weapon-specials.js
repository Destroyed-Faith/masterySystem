/**
 * Weapon Specials shared by artifacts, raise options, and the damage pipeline.
 *
 * Catalog Specials (Penetration, Precision, …) ride the wielded weapon as a
 * printed rank. They are off until a once-only Raise turns that rank on at
 * printed + MR. Matching Weapon Specials from weapon, power, and artifact
 * sources stack printed ranks (add ranks) before that Raise.
 */
import { resolveArtifactBaseType } from './artifact-base-type-catalog.js';
import { getEffectById, parseEffectString } from './special-effects.js';
/** Sum ranks when the same catalog special appears from multiple sources. */
export function addCatalogSpecialRank(specials, key, rank) {
    const k = String(key || '').trim().toLowerCase();
    const r = Math.floor(Number(rank) || 0);
    if (!k || r <= 0)
        return;
    const existing = specials.find((sp) => sp.key === k);
    if (existing)
        existing.rank += r;
    else
        specials.push({ key: k, rank: r });
}
export function specialKeyFromLabel(label) {
    return String(label || '')
        .trim()
        .toLowerCase()
        .replace(/\(.*$/, '')
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}
function catalogKey(key) {
    const id = specialKeyFromLabel(key);
    if (!id || !getEffectById(id))
        return null;
    return id;
}
/** Parse a weapon special string or `{ specialId, value }` into a raisable catalog Special. */
export function parseWeaponSpecialRaw(raw) {
    if (raw && typeof raw === 'object') {
        const ref = raw;
        const key = catalogKey(String(ref.specialId || ''));
        const rank = Math.floor(Number(ref.value) || 0);
        if (!key || rank <= 0)
            return null;
        return { key, rank };
    }
    const text = String(raw ?? '').trim();
    if (!text || text === '—' || text === '-')
        return null;
    const parsed = parseEffectString(text);
    if (parsed?.specialId) {
        const key = catalogKey(parsed.specialId);
        const rank = Math.floor(Number(parsed.value) || 0);
        if (!key || rank <= 0)
            return null;
        return { key, rank };
    }
    const match = text.match(/^([^(]+)\((\d+)\)$/);
    if (!match)
        return null;
    const key = catalogKey(match[1]);
    const rank = parseInt(match[2], 10);
    if (!key || rank <= 0)
        return null;
    return { key, rank };
}
/**
 * Catalog weapons print their Special column as one line
 * ("Penetration(4), Precision(2)"); each Special must be its own entry.
 */
export function splitWeaponSpecialList(list) {
    if (!Array.isArray(list))
        return [];
    const out = [];
    for (const row of list) {
        if (typeof row === 'string') {
            for (const part of row.split(',')) {
                const t = part.trim();
                if (t && t !== '—' && t !== '-')
                    out.push(t);
            }
        }
        else {
            out.push(row);
        }
    }
    return out;
}
export function weaponSpecialEntries(weapon) {
    const raw = weapon?.system?.specials;
    if (!Array.isArray(raw))
        return [];
    const out = [];
    for (const row of splitWeaponSpecialList(raw)) {
        const entry = parseWeaponSpecialRaw(row);
        if (!entry)
            continue;
        addCatalogSpecialRank(out, entry.key, entry.rank);
    }
    return out;
}
/**
 * Power Specials stay on the hit. Weapon Specials stay off until a Raise.
 */
export function parkWeaponSpecialsForRaises(snapshot, onHitKeys) {
    const keepKeys = new Set([...onHitKeys].map((k) => String(k || '').trim().toLowerCase()).filter(Boolean));
    const keep = snapshot.specials.filter((sp) => keepKeys.has(sp.key));
    const latent = snapshot.specials.filter((sp) => !keepKeys.has(sp.key));
    return {
        onHit: { ...snapshot, specials: keep },
        raiseSource: { ...snapshot, specials: latent },
    };
}
export function mergeWeaponSpecialsIntoSnapshot(snapshot, entries) {
    const specials = snapshot.specials.map((sp) => ({ ...sp }));
    for (const entry of entries) {
        addCatalogSpecialRank(specials, entry.key, entry.rank);
    }
    return { ...snapshot, specials };
}
function numericSpecialRank(value) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0)
        return Math.floor(value);
    const text = String(value ?? '').trim();
    if (!/^\d+$/.test(text))
        return null;
    const n = parseInt(text, 10);
    return n > 0 ? n : null;
}
/** Base Value rows of type `weaponSpecial` with a positive numeric rank. */
export function specialRefsFromBaseValueRows(rows) {
    if (!Array.isArray(rows))
        return [];
    const out = [];
    const seen = new Set();
    for (const row of rows) {
        if (!row || typeof row !== 'object')
            continue;
        const rec = row;
        if (String(rec.type || '') !== 'weaponSpecial')
            continue;
        const key = catalogKey(String(rec.specialId || rec.label || ''));
        const rank = numericSpecialRank(rec.value);
        if (!key || rank == null || seen.has(key))
            continue;
        seen.add(key);
        out.push({ specialId: key, value: rank });
    }
    return out;
}
/**
 * When an artifact weapon blob has no Specials, recover them from its Base
 * Values, then from the chosen mundane base type (`weapon:heavy-crossbow`, …).
 */
export function backfillArtifactWeaponSpecials(sys, existing) {
    const list = Array.isArray(existing) ? existing : [];
    if (list.length > 0)
        return list;
    const fromRows = specialRefsFromBaseValueRows(sys?.baseValues);
    if (fromRows.length)
        return fromRows;
    const prefill = resolveArtifactBaseType(String(sys?.baseTypeKey || ''));
    if (prefill?.kind === 'weapon' && prefill.specials.length)
        return prefill.specials;
    return list;
}
function effectKey(text) {
    return parseWeaponSpecialRaw(text)?.key ?? null;
}
/**
 * On-hit Specials are the ones the resolved power snapshot already lists.
 * A printed weapon Special stays off until a Raise turns that rank on.
 */
export function selectOnHitSpecialEffects(available) {
    const used = [];
    const covered = new Set();
    for (const special of available) {
        if (special.type !== 'power-special' || !special.effect)
            continue;
        const key = effectKey(special.effect);
        if (key && covered.has(key))
            continue;
        used.push(special.effect);
        if (key)
            covered.add(key);
    }
    return used;
}
//# sourceMappingURL=weapon-specials.js.map