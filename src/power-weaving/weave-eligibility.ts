/**
 * Power Weaving eligibility and cost rules.
 * Homebrewery: same Delivery / Range / Area; 2 Stones per Power beyond the first;
 * MR caps 2 / 3 / 4; one damage part; each Special/effect once.
 */

import type {
  WeaveDelivery,
  WeavePartDescriptor,
  WeaveValidationResult,
} from './weave-types.js';

export function maxWeavePartsForMasteryRank(masteryRank: number): number {
  const mr = Math.max(0, Math.floor(Number(masteryRank) || 0));
  if (mr >= 6) return 4;
  if (mr >= 4) return 3;
  if (mr >= 2) return 2;
  return 0;
}

export function weaveStoneCostForPartCount(partCount: number): number {
  const n = Math.max(0, Math.floor(Number(partCount) || 0));
  if (n <= 1) return 0;
  return 2 * (n - 1);
}

function normalizeSpecialKey(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s*\(\d+\)\s*$/, '')
    .replace(/\s+/g, '-')
    .replace(/_/g, '-');
}

function parseSpecialKeyFromEntry(s: unknown): string | null {
  if (typeof s === 'string') {
    const m = s.match(/^([^(]+)/);
    const key = normalizeSpecialKey(m?.[1] || s);
    return key || null;
  }
  if (s && typeof s === 'object') {
    const o = s as any;
    const key = normalizeSpecialKey(String(o.key ?? o.type ?? o.id ?? ''));
    if (!key || key === 'special') return null;
    return key;
  }
  return null;
}

function rangeKeyFromSpec(range: any, rangeStr: string): string {
  if (range && typeof range === 'object') {
    const kind = String(range.kind || '').toLowerCase();
    if (kind === 'melee' || kind === 'touch') return kind === 'touch' ? 'touch' : 'melee';
    if (kind === 'self') return 'self';
    if (kind === 'distance' && typeof range.m === 'number' && range.m > 0) {
      return String(Math.floor(range.m));
    }
  }
  const rs = String(rangeStr || '')
    .trim()
    .toLowerCase();
  if (!rs || rs === 'self') return 'self';
  if (rs === 'touch' || rs === 'melee' || /melee|touch|reach/.test(rs)) {
    return /touch/.test(rs) ? 'touch' : 'melee';
  }
  const m = rs.match(/(\d+(?:\.\d+)?)\s*m/);
  if (m) return String(Math.floor(Number(m[1])));
  return rs || 'unknown';
}

function areaKeyFromSpec(aoe: any, aoeStr: string): string {
  if (aoe && typeof aoe === 'object') {
    const shape = String(aoe.shape || 'none').toLowerCase();
    if (!shape || shape === 'none' || shape === 'single') return 'single';
    const rad = aoe.radiusM ?? aoe.sizeM ?? aoe.m ?? null;
    if (typeof rad === 'number' && rad > 0) return `${shape}:${Math.floor(rad)}`;
    return shape;
  }
  const s = String(aoeStr || '')
    .trim()
    .toLowerCase();
  if (!s || s === 'none' || s === 'single' || s === '—') return 'single';
  const m = s.match(/(radius|cone|line|burst|aura)\s*[:(]?\s*(\d+)/i);
  if (m) return `${m[1].toLowerCase()}:${Math.floor(Number(m[2]))}`;
  return s;
}

function parseD8Count(raw: string): number {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s === '0' || s === '—') return 0;
  const m = s.match(/(\d+)\s*d\s*8/);
  if (m) return Math.max(0, Math.floor(Number(m[1])));
  const n = Number(s);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function levelRowForPower(sys: any): any | null {
  const levels = sys?.levels;
  const rank = Math.max(1, Math.floor(Number(sys?.level ?? sys?.rank ?? 1) || 1));
  if (!levels) return null;
  if (Array.isArray(levels)) {
    return levels.find((l: any) => Number(l?.level) === rank) ?? levels[rank - 1] ?? null;
  }
  return levels[String(rank)] ?? levels[rank] ?? null;
}

/**
 * Build a weave descriptor from an actor-owned power item (sync).
 * Uses item system + embedded level row; template catalog is optional at use time.
 */
export function describeWeavePartFromPowerItem(item: any): WeavePartDescriptor | null {
  if (!item || item.type !== 'power') return null;
  const sys = item.system ?? {};
  const category = String(sys.category || sys.powerType || '').toLowerCase();
  const isActive =
    category === 'active' ||
    category === 'actives' ||
    sys.powerType === 'active' ||
    (!sys.category && !sys.powerType);
  if (!isActive) return null;

  const levelData = levelRowForPower(sys);
  const isSpell =
    sys.isSpell === true ||
    (Array.isArray(sys.tags) && sys.tags.includes('spell'));
  const delivery: WeaveDelivery = isSpell ? 'spell' : 'martial';

  const rangeKey = rangeKeyFromSpec(levelData?.range, String(sys.range || ''));
  const areaKey = areaKeyFromSpec(levelData?.aoe, String(sys.aoe || ''));

  let damageDice = 0;
  if (levelData?.effect?.dice) damageDice = parseD8Count(String(levelData.effect.dice));
  else if (levelData?.roll?.damage) damageDice = parseD8Count(String(levelData.roll.damage));
  else damageDice = parseD8Count(String(sys.roll?.damage ?? '0'));

  const specialOnly =
    levelData?.mechanics?.specialOnly === true ||
    (damageDice <= 0 &&
      /special/i.test(String(sys.templateName || sys.templateId || item.name || '')));

  const specialsRaw: unknown[] = [];
  if (Array.isArray(levelData?.specials)) specialsRaw.push(...levelData.specials);
  else if (Array.isArray(sys.specials)) specialsRaw.push(...sys.specials);
  if (sys.chosenSpecial?.key) {
    specialsRaw.push({
      key: sys.chosenSpecial.key,
      rank: sys.chosenSpecial.rank ?? 1,
    });
  }

  const effectKeys: string[] = [];
  const specials: string[] = [];
  for (const entry of specialsRaw) {
    const key = parseSpecialKeyFromEntry(entry);
    if (!key) continue;
    if (!effectKeys.includes(key)) effectKeys.push(key);
    if (typeof entry === 'string') specials.push(entry);
    else {
      const o = entry as any;
      const rank = Number(o.rank ?? o.value ?? 1);
      const label = key.charAt(0).toUpperCase() + key.slice(1);
      specials.push(rank > 1 ? `${label}(${rank})` : `${label}(${rank})`);
    }
  }

  const hasDamage = !specialOnly && damageDice > 0;
  if (hasDamage) effectKeys.push('damage');

  return {
    itemId: String(item.id || ''),
    name: String(item.name || 'Power'),
    delivery,
    rangeKey,
    areaKey,
    effectKeys,
    hasDamage,
    specialOnly: specialOnly || !hasDamage,
    specials,
    damageDice: hasDamage ? damageDice : 0,
  };
}

export function validateWeaveParts(
  parts: WeavePartDescriptor[],
  masteryRank: number,
): WeaveValidationResult {
  const maxParts = maxWeavePartsForMasteryRank(masteryRank);
  if (maxParts <= 0) {
    return { ok: false, reason: 'Power Weaving requires Mastery Rank 2 or higher.', maxParts: 0 };
  }
  if (!Array.isArray(parts) || parts.length < 2) {
    return {
      ok: false,
      reason: 'A weave needs at least two Actives.',
      parts,
      maxParts,
      stoneCost: 0,
    };
  }
  if (parts.length > maxParts) {
    return {
      ok: false,
      reason: `At Mastery Rank ${masteryRank} a weave may include at most ${maxParts} Powers.`,
      parts,
      maxParts,
      stoneCost: weaveStoneCostForPartCount(parts.length),
    };
  }

  const delivery = parts[0]!.delivery;
  const rangeKey = parts[0]!.rangeKey;
  const areaKey = parts[0]!.areaKey;
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i]!;
    if (p.delivery !== delivery) {
      return {
        ok: false,
        reason: 'All woven Powers must share the same Delivery (Spell or Martial).',
        parts,
        maxParts,
      };
    }
    if (p.rangeKey !== rangeKey) {
      return {
        ok: false,
        reason: 'All woven Powers must share the same Range.',
        parts,
        maxParts,
      };
    }
    if (p.areaKey !== areaKey) {
      return {
        ok: false,
        reason: 'All woven Powers must share the same Area.',
        parts,
        maxParts,
      };
    }
  }

  let damageParts = 0;
  const seenEffects = new Set<string>();
  for (const p of parts) {
    if (p.hasDamage) damageParts += 1;
    for (const key of p.effectKeys) {
      if (seenEffects.has(key)) {
        return {
          ok: false,
          reason: `Each effect may appear only once per weave (duplicate: ${key}).`,
          parts,
          maxParts,
        };
      }
      seenEffects.add(key);
    }
  }
  if (damageParts > 1) {
    return {
      ok: false,
      reason: 'A weave may include only one Damage part.',
      parts,
      maxParts,
    };
  }

  const stoneCost = weaveStoneCostForPartCount(parts.length);
  return { ok: true, parts, stoneCost, maxParts };
}

export function validateWeavePowerItems(
  items: any[],
  masteryRank: number,
): WeaveValidationResult {
  const parts: WeavePartDescriptor[] = [];
  for (const item of items) {
    const d = describeWeavePartFromPowerItem(item);
    if (!d) {
      return {
        ok: false,
        reason: `“${item?.name || 'Power'}” is not an eligible Active for weaving.`,
      };
    }
    parts.push(d);
  }
  return validateWeaveParts(parts, masteryRank);
}

/** Prefer the damage part as primary attack identity; else first part. */
export function pickPrimaryWeavePart(
  parts: WeavePartDescriptor[],
): WeavePartDescriptor | null {
  if (!parts.length) return null;
  return parts.find((p) => p.hasDamage) ?? parts[0] ?? null;
}

export function collectWeaveSpecials(parts: WeavePartDescriptor[]): {
  statusSpecials: string[];
  instantSpecials: string[];
  allSpecials: string[];
} {
  const all: string[] = [];
  for (const p of parts) {
    for (const s of p.specials) {
      if (!all.includes(s)) all.push(s);
    }
  }
  const instantSpecials = all.filter((s) => {
    const t = s.trim();
    return /^precision\s*\(/i.test(t) || /^penetration\s*\(/i.test(t);
  });
  const statusSpecials = all.filter((s) => !instantSpecials.includes(s));
  return { statusSpecials, instantSpecials, allSpecials: all };
}
