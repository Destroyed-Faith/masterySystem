/**
 * Power Weaving eligibility (Stone Ability tiers).
 * Same Delivery / Range / Area; one damage part; each Special/effect once.
 * Max parts come from the paid Power Weaving tier (not Mastery Rank).
 */
import { STANDARD_ATTACK_PART_ID } from './weave-types.js';
export { STANDARD_ATTACK_PART_ID };
function isMultiRollMechanics(mechanics) {
    if (!mechanics || typeof mechanics !== 'object')
        return false;
    if (mechanics.splitAttack === true)
        return true;
    if (mechanics.autofire)
        return true;
    return false;
}
function powerNeedsAttackRoll(sys, levelData, specialOnly) {
    const tid = String(sys?.templateId || '').toLowerCase();
    if (/support|cleanse|heal|restor/i.test(tid) && specialOnly)
        return false;
    const tags = Array.isArray(sys?.tags) ? sys.tags.map((t) => String(t).toLowerCase()) : [];
    if (tags.includes('support') && specialOnly)
        return false;
    // Default: attack / hostile effects need a roll.
    return true;
}
/** @deprecated Use maxWeavePartsForTier — kept for older call sites. */
export function maxWeavePartsForMasteryRank(_masteryRank) {
    return 4;
}
export function weaveStoneCostForPartCount(_partCount) {
    // Weave cost is the Stone Ability (1/3/7/15), not per extra Power.
    return 0;
}
function normalizeSpecialKey(raw) {
    return String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/\s*\(\d+\)\s*$/, '')
        .replace(/\s+/g, '-')
        .replace(/_/g, '-');
}
function parseSpecialKeyFromEntry(s) {
    if (typeof s === 'string') {
        const m = s.match(/^([^(]+)/);
        const key = normalizeSpecialKey(m?.[1] || s);
        return key || null;
    }
    if (s && typeof s === 'object') {
        const o = s;
        const key = normalizeSpecialKey(String(o.key ?? o.type ?? o.id ?? ''));
        if (!key || key === 'special')
            return null;
        return key;
    }
    return null;
}
function rangeKeyFromSpec(range, rangeStr) {
    if (range && typeof range === 'object') {
        const kind = String(range.kind || '').toLowerCase();
        if (kind === 'melee' || kind === 'touch')
            return kind === 'touch' ? 'touch' : 'melee';
        if (kind === 'self')
            return 'self';
        if (kind === 'distance' && typeof range.m === 'number' && range.m > 0) {
            return String(Math.floor(range.m));
        }
    }
    const rs = String(rangeStr || '')
        .trim()
        .toLowerCase();
    if (!rs || rs === 'self')
        return 'self';
    if (rs === 'touch' || rs === 'melee' || /melee|touch|reach/.test(rs)) {
        return /touch/.test(rs) ? 'touch' : 'melee';
    }
    const m = rs.match(/(\d+(?:\.\d+)?)\s*m/);
    if (m)
        return String(Math.floor(Number(m[1])));
    return rs || 'unknown';
}
function areaKeyFromSpec(aoe, aoeStr) {
    if (aoe && typeof aoe === 'object') {
        const shape = String(aoe.shape || 'none').toLowerCase();
        if (!shape || shape === 'none' || shape === 'single')
            return 'single';
        const rad = aoe.radiusM ?? aoe.sizeM ?? aoe.m ?? null;
        if (typeof rad === 'number' && rad > 0)
            return `${shape}:${Math.floor(rad)}`;
        return shape;
    }
    const s = String(aoeStr || '')
        .trim()
        .toLowerCase();
    if (!s || s === 'none' || s === 'single' || s === '—')
        return 'single';
    const m = s.match(/(radius|cone|line|burst|aura)\s*[:(]?\s*(\d+)/i);
    if (m)
        return `${m[1].toLowerCase()}:${Math.floor(Number(m[2]))}`;
    return s;
}
function parseD8Count(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s || s === '0' || s === '—')
        return 0;
    const m = s.match(/(\d+)\s*d\s*8/);
    if (m)
        return Math.max(0, Math.floor(Number(m[1])));
    const n = Number(s);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}
function levelRowForPower(sys) {
    const levels = sys?.levels;
    const rank = Math.max(1, Math.floor(Number(sys?.level ?? sys?.rank ?? 1) || 1));
    if (!levels)
        return null;
    if (Array.isArray(levels)) {
        return levels.find((l) => Number(l?.level) === rank) ?? levels[rank - 1] ?? null;
    }
    return levels[String(rank)] ?? levels[rank] ?? null;
}
/**
 * Synthetic Standard Attack part for the current actor loadout.
 * Martial if an equipped weapon; Spell if only Spell Focus / no weapon.
 * Always Single Target; is the Damage part of the weave.
 */
export function describeStandardAttackPart(actor) {
    const items = actor?.items ? Array.from(actor.items) : [];
    const weapon = items.find((it) => it?.type === 'weapon' &&
        it?.system?.equipped === true &&
        String(it?.system?.weaponType || '') !== 'spellFocus') ?? null;
    const focus = items.find((it) => (it?.type === 'weapon' || it?.type === 'gear') &&
        it?.system?.equipped === true &&
        (/spell\s*focus/i.test(String(it?.name || '')) ||
            String(it?.system?.weaponType || '') === 'spellFocus' ||
            it?.system?.isSpellFocus === true)) ?? null;
    let delivery = 'martial';
    let rangeKey = 'melee';
    if (weapon) {
        const wt = String(weapon.system?.weaponType || '').toLowerCase();
        delivery = 'martial';
        if (wt === 'ranged' || /ranged|thrown/i.test(String(weapon.system?.range || ''))) {
            const m = String(weapon.system?.range || '16 m').match(/(\d+)/);
            rangeKey = m ? String(Math.floor(Number(m[1]))) : '16';
        }
        else {
            rangeKey = 'melee';
        }
    }
    else if (focus) {
        // Spell Focus without a martial weapon → Standard Spell Attack.
        delivery = 'spell';
        rangeKey = '8';
    }
    else {
        // No weapon, no focus → Unarmed Martial Standard Attack (1d8 at 2 m).
        delivery = 'martial';
        rangeKey = 'melee';
    }
    return {
        itemId: STANDARD_ATTACK_PART_ID,
        name: 'Standard Attack',
        kind: 'standardAttack',
        delivery,
        rangeKey,
        areaKey: 'single',
        effectKeys: ['damage'],
        hasDamage: true,
        specialOnly: false,
        specials: [],
        damageDice: 0,
        needsAttackRoll: true,
    };
}
/** Explicit Martial Standard Attack (weapon or Unarmed), ignoring Spell Focus alone. */
export function describeMartialStandardAttackPart(actor) {
    const items = actor?.items ? Array.from(actor.items) : [];
    const weapon = items.find((it) => it?.type === 'weapon' &&
        it?.system?.equipped === true &&
        String(it?.system?.weaponType || '') !== 'spellFocus') ?? null;
    let rangeKey = 'melee';
    if (weapon) {
        const wt = String(weapon.system?.weaponType || '').toLowerCase();
        if (wt === 'ranged' || /ranged|thrown/i.test(String(weapon.system?.range || ''))) {
            const m = String(weapon.system?.range || '16 m').match(/(\d+)/);
            rangeKey = m ? String(Math.floor(Number(m[1]))) : '16';
        }
    }
    return {
        itemId: STANDARD_ATTACK_PART_ID,
        name: 'Standard Attack',
        kind: 'standardAttack',
        delivery: 'martial',
        rangeKey,
        areaKey: 'single',
        effectKeys: ['damage'],
        hasDamage: true,
        specialOnly: false,
        specials: [],
        damageDice: 0,
        needsAttackRoll: true,
    };
}
/** Standard Spell Attack (Base TN 4, Spell Focus Damage) when a focus is usable. */
export function describeSpellStandardAttackPart() {
    return {
        itemId: STANDARD_ATTACK_PART_ID,
        name: 'Standard Spell Attack',
        kind: 'standardAttack',
        delivery: 'spell',
        rangeKey: '8',
        areaKey: 'single',
        effectKeys: ['damage'],
        hasDamage: true,
        specialOnly: false,
        specials: [],
        damageDice: 0,
        needsAttackRoll: true,
    };
}
/** True when the actor has an equipped Spell Focus (or equivalent). */
export function actorHasEquippedSpellFocus(actor) {
    const items = actor?.items ? Array.from(actor.items) : [];
    return items.some((it) => (it?.type === 'weapon' || it?.type === 'gear') &&
        it?.system?.equipped === true &&
        (/spell\s*focus/i.test(String(it?.name || '')) ||
            String(it?.system?.weaponType || '') === 'spellFocus' ||
            it?.system?.isSpellFocus === true));
}
/**
 * Build a weave descriptor from an actor-owned power item (sync).
 */
export function describeWeavePartFromPowerItem(item) {
    if (!item || item.type !== 'power')
        return null;
    const sys = item.system ?? {};
    const category = String(sys.category || sys.powerType || '').toLowerCase();
    const isActive = category === 'active' ||
        category === 'actives' ||
        sys.powerType === 'active' ||
        (!sys.category && !sys.powerType);
    if (!isActive)
        return null;
    const levelData = levelRowForPower(sys);
    const isSpell = sys.isSpell === true ||
        (Array.isArray(sys.tags) && sys.tags.includes('spell'));
    const delivery = isSpell ? 'spell' : 'martial';
    const rangeKey = rangeKeyFromSpec(levelData?.range, String(sys.range || ''));
    const areaKey = areaKeyFromSpec(levelData?.aoe, String(sys.aoe || ''));
    let damageDice = 0;
    if (levelData?.effect?.dice)
        damageDice = parseD8Count(String(levelData.effect.dice));
    else if (levelData?.roll?.damage)
        damageDice = parseD8Count(String(levelData.roll.damage));
    else
        damageDice = parseD8Count(String(sys.roll?.damage ?? '0'));
    const specialOnly = levelData?.mechanics?.specialOnly === true ||
        (damageDice <= 0 &&
            /special/i.test(String(sys.templateName || sys.templateId || item.name || '')));
    const multiRollBlocked = isMultiRollMechanics(levelData?.mechanics) ||
        /split|autofire/i.test(String(sys.templateId || '')) ||
        /split|autofire/i.test(String(sys.templateName || item.name || ''));
    const specialsRaw = [];
    if (Array.isArray(levelData?.specials))
        specialsRaw.push(...levelData.specials);
    else if (Array.isArray(sys.specials))
        specialsRaw.push(...sys.specials);
    if (sys.chosenSpecial?.key) {
        specialsRaw.push({
            key: sys.chosenSpecial.key,
            rank: sys.chosenSpecial.rank ?? 1,
        });
    }
    const effectKeys = [];
    const specials = [];
    for (const entry of specialsRaw) {
        const key = parseSpecialKeyFromEntry(entry);
        if (!key)
            continue;
        if (!effectKeys.includes(key))
            effectKeys.push(key);
        if (typeof entry === 'string')
            specials.push(entry);
        else {
            const o = entry;
            const rank = Number(o.rank ?? o.value ?? 1);
            const label = key.charAt(0).toUpperCase() + key.slice(1);
            specials.push(`${label}(${rank})`);
        }
    }
    const hasDamage = !specialOnly && damageDice > 0;
    if (hasDamage)
        effectKeys.push('damage');
    return {
        itemId: String(item.id || ''),
        name: String(item.name || 'Power'),
        kind: 'power',
        delivery,
        rangeKey,
        areaKey,
        effectKeys,
        hasDamage,
        specialOnly: specialOnly || !hasDamage,
        specials,
        damageDice: hasDamage ? damageDice : 0,
        needsAttackRoll: powerNeedsAttackRoll(sys, levelData, specialOnly || !hasDamage),
        multiRollBlocked: multiRollBlocked || undefined,
    };
}
export function validateWeaveParts(parts, maxParts) {
    const cap = Math.max(0, Math.floor(Number(maxParts) || 0));
    if (cap < 2) {
        return {
            ok: false,
            reason: 'Power Weaving requires the General Stone Ability (Preparation Phase).',
            maxParts: cap,
        };
    }
    if (!Array.isArray(parts) || parts.length < 2) {
        return {
            ok: false,
            reason: 'A weave needs at least two parts (Actives and/or Standard Attack).',
            parts,
            maxParts: cap,
            stoneCost: 0,
        };
    }
    if (parts.length > cap) {
        return {
            ok: false,
            reason: `This Power Weaving tier allows at most ${cap} Powers per attack.`,
            parts,
            maxParts: cap,
            stoneCost: 0,
        };
    }
    for (const p of parts) {
        if (p.multiRollBlocked) {
            return {
                ok: false,
                reason: `“${p.name}” uses Split Attack or Autofire and cannot be woven (one roll only).`,
                parts,
                maxParts: cap,
            };
        }
    }
    const delivery = parts[0].delivery;
    const rangeKey = parts[0].rangeKey;
    const areaKey = parts[0].areaKey;
    for (let i = 1; i < parts.length; i++) {
        const p = parts[i];
        if (p.delivery !== delivery) {
            return {
                ok: false,
                reason: 'All woven Powers must share the same Delivery (Spell or Martial).',
                parts,
                maxParts: cap,
            };
        }
        if (p.rangeKey !== rangeKey) {
            return {
                ok: false,
                reason: 'All woven Powers must share the same Range.',
                parts,
                maxParts: cap,
            };
        }
        if (p.areaKey !== areaKey) {
            return {
                ok: false,
                reason: 'All woven Powers must share the same Area (same targets).',
                parts,
                maxParts: cap,
            };
        }
    }
    let damageParts = 0;
    const seenEffects = new Set();
    for (const p of parts) {
        if (p.hasDamage)
            damageParts += 1;
        for (const key of p.effectKeys) {
            if (seenEffects.has(key)) {
                return {
                    ok: false,
                    reason: `Each effect may appear only once per weave (duplicate: ${key}).`,
                    parts,
                    maxParts: cap,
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
            maxParts: cap,
        };
    }
    return { ok: true, parts, stoneCost: 0, maxParts: cap };
}
export function validateWeavePowerItems(items, maxParts) {
    const parts = [];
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
    return validateWeaveParts(parts, maxParts);
}
/**
 * Resolve preset part ids (power item ids + optional Standard Attack) against an actor.
 * Standard Attack delivery follows peer Power parts (Spell weave → Spell Standard Attack).
 */
export function resolveWeavePartsFromIds(actor, partIds) {
    const parts = [];
    const stdSlots = [];
    for (const raw of partIds) {
        const id = String(raw || '').trim();
        if (!id)
            continue;
        if (id === STANDARD_ATTACK_PART_ID) {
            stdSlots.push(parts.length);
            parts.push(null);
            continue;
        }
        const item = actor?.items?.get?.(id) ??
            Array.from(actor?.items || []).find((i) => String(i.id) === id);
        const d = describeWeavePartFromPowerItem(item);
        if (!d) {
            return { parts: parts.filter(Boolean), error: `Missing or ineligible weave part “${id}”.` };
        }
        parts.push(d);
    }
    for (const idx of stdSlots) {
        const peers = parts.filter((p, i) => !!p && i !== idx);
        const onlySpell = peers.length > 0 && peers.every((p) => p.delivery === 'spell');
        const onlyMartial = peers.length > 0 && peers.every((p) => p.delivery === 'martial');
        if (onlySpell)
            parts[idx] = describeSpellStandardAttackPart();
        else if (onlyMartial)
            parts[idx] = describeMartialStandardAttackPart(actor);
        else
            parts[idx] = describeStandardAttackPart(actor);
    }
    return { parts: parts.filter(Boolean) };
}
export function validateWeavePartIds(actor, partIds, maxParts) {
    const resolved = resolveWeavePartsFromIds(actor, partIds);
    if (resolved.error) {
        return { ok: false, reason: resolved.error, parts: resolved.parts, maxParts };
    }
    return validateWeaveParts(resolved.parts, maxParts);
}
/** Prefer the damage part (incl. Standard Attack) as primary; else first part. */
export function pickPrimaryWeavePart(parts) {
    if (!parts.length)
        return null;
    return (parts.find((p) => p.kind === 'standardAttack') ??
        parts.find((p) => p.hasDamage) ??
        parts[0] ??
        null);
}
/** True when every part is Support-style and none needs an Attack/Casting Roll. */
export function weaveNeedsAttackRoll(parts) {
    if (!parts.length)
        return true;
    return parts.some((p) => p.needsAttackRoll !== false);
}
export function collectWeaveSpecials(parts) {
    const all = [];
    for (const p of parts) {
        for (const s of p.specials) {
            if (!all.includes(s))
                all.push(s);
        }
    }
    const instantSpecials = all.filter((s) => {
        const t = s.trim();
        return /^precision\s*\(/i.test(t) || /^penetration\s*\(/i.test(t);
    });
    const statusSpecials = all.filter((s) => !instantSpecials.includes(s));
    return { statusSpecials, instantSpecials, allSpecials: all };
}
//# sourceMappingURL=weave-eligibility.js.map