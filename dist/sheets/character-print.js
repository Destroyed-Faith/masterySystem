/**
 * Character Print / Export
 *
 * Builds a flat, print-friendly context from a `character` actor and renders the
 * standard **Table Character Sheet** (`templates/actor/character-print.hbs`):
 *   1. Portrait Character Sheet (attributes, core combat, HP, skills)
 *   2. Landscape Stone Dashboard (physical cube zones + initiative)
 *   3. Landscape Powers & Combat (precomputed attack/damage, specials tray)
 * Optional Equipment / Summons modules print only when `includeModules` is set.
 * Quick Play remains a separate one-page layout (`layout: 'compact'`).
 *
 * Power blocks show each power as a "tile" (Plättchen): a phase label
 * (Movement / Active / Reaction) plus an empty check-box meaning
 * "may be used once per round".
 */
import { calculateBaseEvade, isHealthBarScarred } from '../utils/calculations.js';
import { buildStoneProgressionSlots, chunkLifetimeSlots, deriveLifetimeXp, permanentColorlessCount, readAssignments, usesV099Stones, } from '../progression/v099-rules.js';
import { buildArtifactBaseValueBreakdown } from '../utils/artifact-base-values.js';
import { resolvePowerCategoryFromItem } from '../utils/power-catalog.js';
import { getArtifactStoneFunctionStatus } from '../utils/artifact-stone-functions.js';
import { isArtifactMechanicallyActive } from '../utils/artifact-actor-rules.js';
import { visibleAbilityRows } from '../utils/artifact-visible-abilities.js';
import { formatEffectReference } from '../utils/special-effects.js';
import { STONE_POWERS_BY_ATTRIBUTE, effectiveStoneSupportPrefillTier, isPremiumStonePower, stonePowerRankCost, } from '../stones/stone-powers.js';
import { orderPowersRampFirst } from '../stones/stone-payment-rules.js';
import { getMinorExpressionDefinition, tierBodyForExpression } from '../utils/minor-expressions.js';
import { colorlessStoneInitiativeCost } from '../stones/colorless-stones.js';
import { getTemplate } from '../utils/powers/index.js';
import { passiveDamageNegationReserveForLevel, passiveParryPoolForLevel, } from '../utils/powers/templates/passives.js';
import { resolvePowerMechanics } from '../utils/power-mechanics.js';
import { getEcho } from '../utils/echos/index.js';
import { parseInventorySize, fitsInGrid, rectsOverlap, findFirstFit, } from '../utils/inventory-grid.js';
import { normalizeSlotKey } from '../utils/equip-slots.js';
import { isEchoArtifactInventoryHidden } from '../utils/echo-artifact-equip.js';
import { isLegacyUnarmedItem } from '../utils/unarmed-fallback.js';
import { listWeaponSetIndexes, peekWeaponSets } from '../utils/weapon-sets.js';
import { parseMaxRangeM, DEFAULT_WEAPON_RANGE_M } from '../utils/range-bands.js';
import { formatArtifactWeaponRangeDisplay, resolveArtifactWeaponKind, spellFocusDiceFromSystem, } from '../utils/artifact-rules.js';
import { deriveArtifactWeaponDamage } from '../utils/artifact-base-derive.js';
import { calculateDisadvantagePoints, getDisadvantageDefinition } from '../system/disadvantages.js';
import { getPowerDefinitionRank } from '../utils/power-definition-rank.js';
import { buildPrintCombatPreview, buildPrintCombatPreviewForArtifactRow, buildArtifactRowSpellPrintMeta, buildSpellPrintMeta } from './character-print-combat.js';
import { resolvePerceptionRank, UNIVERSAL_PERCEPTION_RANK, } from '../rules/skill-check.js';
import { buildCombatSensesDisplayContext } from '../combat/combat-sense-collection.js';
import { basicCombatMrTimesTwo, buildBasicReactionItems, } from '../combat/basic-combat.js';
import { buildConsumablePrintEntries, buildConsumablePrintSlots } from '../utils/consumable-slots.js';
import { DF_2026_RULES_SCHEMA_VERSION, ECHO_IMPRINT_MIN_ATTRIBUTE, SPECIALIZATION_MAX_RANK, echoImprintTierFromAttribute, findEchoImprint, isCharacterPerceptionSpec, readSpecializations, skillAdvantageLabel, skillCritDailyAllowance, } from '../rules/index.js';
import { getLanguage, normalizeKnownLanguages } from '../utils/languages.js';
import { LOAD_ZONE_LABEL, loadZoneFromRects, MOVEMENT_PENALTY_BY_ZONE } from '../utils/encumbrance.js';
/**
 * Short table-sheet blurb for a Stone Power (Quick Play style).
 * Linear tiers → "+N per Tier"; irregular → values listed at the end.
 */
export function summarizeStonePowerPrint(power) {
    const id = String(power?.id ?? '');
    // A few powers read better with a fixed one-liner.
    if (id === 'agility.crit') {
        return 'One attack per Rank can have Crit(1). Decide before each Attack Roll.';
    }
    if (id === 'vitality.removeScar') {
        return 'Recover 1 Scarred Health Bar. Burns 1 Vitality Stone.';
    }
    if (id === 'resolve.ward') {
        return 'Incoming hostile Specials are reduced by this value until the start of your next turn.';
    }
    if (id === 'influence.regeneration') {
        return 'Choose a player: Regeneration(8/16/32/64) and +1/2/4/8 m Movement until the end of this round.';
    }
    const tiers = Array.isArray(power?.tiers) ? power.tiers : [];
    const values = tiers
        .map((t) => Number(t?.value))
        .filter((n) => Number.isFinite(n));
    let base = String(power?.description || tiers[0]?.description || '').trim();
    base = base.replace(/\s*\([^)]*\)/g, ' ');
    base = base.replace(/\s*\+?\d+(?:\s*\/\s*\+?\d+)+\s*/g, ' ');
    base = base.split(/(?<=\.)\s+/)[0] || base;
    base = base.replace(/\s+/g, ' ').trim().replace(/[.]+$/, '');
    if (!base)
        base = String(power?.name || 'Stone Power');
    if (!values.length)
        return `${base}.`;
    const allSame = values.every((v) => v === values[0]);
    if (allSame)
        return `${base}.`;
    let linearDelta = null;
    if (values.length >= 2) {
        const d0 = values[1] - values[0];
        if (d0 !== 0 && values.every((v, i) => i === 0 || v - values[i - 1] === d0)) {
            linearDelta = d0;
        }
    }
    if (linearDelta != null) {
        return `${base} +${linearDelta} per Rank.`.replace(/\s+/g, ' ').trim();
    }
    return `${base} (${values.join('/')}).`.replace(/\s+/g, ' ').trim();
}
/**
 * Print write-in lanes: Normal Abilities show T1–T4 (costs 1/2/4/8);
 * Premium shows T1–T4 (incremental 2/4/6/8 → cumulative 2/6/12/20).
 * Support-prefilled tiers print filled.
 */
function stonePowerPaymentTiersForPrint(powerId, supportTier) {
    const prefill = effectiveStoneSupportPrefillTier(powerId, supportTier);
    const layouts = ['t1', 't2', 't3', 't4'];
    return layouts.map((layout, i) => {
        const tier = i + 1;
        const count = stonePowerRankCost(powerId, tier);
        return {
            label: `T${tier}`,
            tier,
            layout,
            count,
            boxes: Array.from({ length: count }, () => ({ filled: prefill > 0 && tier === prefill })),
        };
    });
}
/** Wits: Phasing first; then Premium → mid; remaining Once-per-combat last. */
function orderStonePowersForPrintAttr(attrKey, list) {
    const preferredIds = attrKey === 'wits' ? new Set(['wits.phasing']) : new Set();
    const preferred = [];
    const rest = [];
    for (const p of list) {
        if (preferredIds.has(String(p?.id ?? '')))
            preferred.push(p);
        else
            rest.push(p);
    }
    return [
        ...preferred,
        ...orderPowersRampFirst(rest, (p) => isPremiumStonePower(String(p.id)), (p) => !!p?.oncePerCombat),
    ];
}
/** Human-readable label per Stone Function kind (technical summary). */
const STONE_FN_KIND_LABEL = {
    stonePool: 'Stone Pool',
    stoneBattery: 'Stone Battery',
    stoneRefresh: 'Stone Refresh',
    stonePowerSupport: 'Power Support',
};
/** Stone Power groups in print order (General first, then attribute pools). */
const STONE_GROUPS = [
    { key: 'generic', label: 'General' },
    { key: 'might', label: 'Might' },
    { key: 'agility', label: 'Agility' },
    { key: 'vitality', label: 'Vitality' },
    { key: 'intellect', label: 'Intellect' },
    { key: 'resolve', label: 'Resolve' },
    { key: 'influence', label: 'Influence' },
    { key: 'wits', label: 'Wits' },
];
const PRINT_TEMPLATE = 'systems/mastery-system/templates/actor/character-print.hbs';
const PRINT_TEMPLATE_COMPACT = 'systems/mastery-system/templates/actor/character-print-compact.hbs';
const PRINT_CSS = 'systems/mastery-system/styles/character-print.css';
const ATTR_ORDER = [
    'might',
    'agility',
    'vitality',
    'intellect',
    'resolve',
    'influence',
    'wits'
];
/** Health wound-track pool columns printed beside the full Attribute value (0%). */
const HEALTH_POOL_TIERS = [
    { label: '10%', fraction: 0.1 },
    { label: '20%', fraction: 0.2 },
    { label: '40%', fraction: 0.4 },
    { label: '50%', fraction: 0.5 },
];
/** Lifetime XP stone track on the table sheet: Start×2, then every 20 XP through 400. */
const PRINT_LIFETIME_TRACK_XP = 400;
function poolAtHealthFraction(pool, fraction) {
    if (pool <= 0)
        return 0;
    // −40% matches the engine's flat penalty (pool − floor(pool×f)); other tiers
    // use the remaining-pool display the player expects (16 → 14, 12, …).
    if (fraction === 0.4) {
        return Math.max(1, pool - Math.floor(pool * fraction));
    }
    return Math.max(1, Math.floor(pool * (1 - fraction)));
}
function cap(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
function num(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}
/** Pips printed per Specialization (Rank 1–8). */
const PRINT_SPEC_PIPS = Array.from({ length: SPECIALIZATION_MAX_RANK }, (_, i) => i + 1);
/** Write-in lines padded under the Profession list (starting characters have four + Perception). */
const PRINT_SPEC_MIN_ROWS = 4;
/** DF 2026 Specializations grouped by Field, with Rank pips and Raise allowance. */
function buildPrintSpecializations(system) {
    const specs = [...readSpecializations(system)];
    // Everyone receives Perception Rank 2 for free (not always stored as a Spec row).
    const hasPerception = specs.some((s) => String(s.name || '').trim().toLowerCase() === 'perception');
    if (!hasPerception) {
        const rank = Math.max(UNIVERSAL_PERCEPTION_RANK, resolvePerceptionRank(system));
        specs.push({
            id: 'perception-gifted',
            name: 'Perception',
            field: 'perception',
            scope: 'Notice, search, and read the scene',
            rank,
        });
    }
    const mapSpec = (s, gifted = false) => {
        const adv = skillAdvantageLabel(s.rank);
        const crit = skillCritDailyAllowance(s.rank);
        return {
            name: s.name,
            scope: s.scope,
            rank: s.rank,
            raises: crit > 0 ? `${adv} · Crit ${crit}/day` : adv,
            pips: PRINT_SPEC_PIPS.map((n) => ({ filled: n <= s.rank })),
            gifted,
        };
    };
    // Perception is elevated above Spec groups (same R·paid / pips row as Specs).
    const paid = specs
        .filter((s) => !isCharacterPerceptionSpec(s))
        .sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name))
        .map((s) => ({
        ...mapSpec(s),
        scope: [s.origin, s.scope].filter((part) => String(part || '').trim()).join(' — ') || s.scope,
    }));
    const groups = paid.length
        ? [{ key: 'professions', label: 'Professions', specs: paid }]
        : [];
    const perceptionSpec = specs.find((s) => isCharacterPerceptionSpec(s));
    const perceptionSpecialization = perceptionSpec
        ? mapSpec(perceptionSpec, perceptionSpec.id === 'perception-gifted')
        : null;
    const usesDf2026 = String(system?.progression?.rulesSchemaVersion ?? '') === DF_2026_RULES_SCHEMA_VERSION;
    return {
        specializationGroups: groups,
        perceptionSpecialization,
        specializationCount: specs.length,
        specializationBlankRows: Array.from({ length: usesDf2026 ? Math.max(0, PRINT_SPEC_MIN_ROWS - specs.length) : 0 }, (_, i) => i + 1),
        hasSpecializations: specs.length > 0,
    };
}
/** DF 2026 Echo Imprints with the effect text for the character's current Attribute tier. */
function buildPrintEchoImprints(system) {
    const mr = Math.max(1, num(system?.mastery?.rank, 1));
    const ids = Array.isArray(system?.echoImprints) ? system.echoImprints : [];
    const seen = new Set();
    const rows = ids
        .map((rawId) => String(rawId ?? '').trim())
        .filter((id) => id && !seen.has(id) && (seen.add(id), true))
        .map((id) => {
        const def = findEchoImprint(id);
        if (!def)
            return null;
        const attrVal = num(system?.attributes?.[def.attribute]?.value, 0);
        const tier = echoImprintTierFromAttribute(attrVal);
        return {
            name: def.name,
            attribute: cap(def.attribute),
            attributeValue: attrVal,
            tier,
            effect: def.tiers[tier],
            echoMemory: def.echoMemory,
            locked: attrVal < ECHO_IMPRINT_MIN_ATTRIBUTE,
        };
    })
        .filter((r) => !!r);
    const usesDf2026 = String(system?.progression?.rulesSchemaVersion ?? '') === DF_2026_RULES_SCHEMA_VERSION;
    return {
        echoImprints: rows,
        hasEchoImprints: rows.length > 0,
        showEchoImprints: rows.length > 0 || usesDf2026,
        echoImprintSlots: mr,
        echoImprintBlankRows: Array.from({ length: Math.max(0, mr - rows.length) }, (_, i) => i + 1),
    };
}
function powerPhaseLabel(category) {
    switch (category) {
        case 'movement':
            return 'Movement';
        case 'active':
            return 'Active';
        case 'activeBuff':
            return 'Active Buff';
        case 'reaction':
            return 'Reaction';
        case 'passive':
            return 'Passive';
        default:
            return '';
    }
}
/** Sort order for the Martial/Spell/Form list: Active, Active Buff, Reaction, … */
function powerSortRank(label) {
    const c = String(label || '').toLowerCase();
    if (c.includes('buff'))
        return 1;
    if (c.includes('reaction'))
        return 2;
    if (c.includes('movement'))
        return 3;
    if (c.includes('ultimate'))
        return 4;
    return 0; // active / everything else first
}
function phaseCssClass(phase) {
    const p = String(phase || '').toLowerCase();
    if (p.includes('buff'))
        return 'Buff';
    if (p.includes('reaction'))
        return 'Reaction';
    if (p.includes('movement'))
        return 'Movement';
    if (p.includes('passive'))
        return 'Passive';
    return 'Active';
}
function stripHtml(value) {
    const s = String(value ?? '');
    if (!s)
        return '';
    return s
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        // Strip inline Markdown emphasis markers (effect text is authored with
        // **bold** / *italic*); the print layout is plain text.
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
}
/**
 * Player-facing power name: drop the internal "— Tier N" tag and, for damage
 * actives with a chosen Special, render it as "Base — Special(X)" where X is
 * the Special's value resolved from the power's level table / catalog.
 */
function prettyPowerName(item, rank) {
    const sys = item?.system ?? {};
    const raw = String(item?.name ?? '').trim();
    const key = sys?.chosenSpecial?.key ? String(sys.chosenSpecial.key) : '';
    if (!key) {
        return raw.replace(/\s*[—-]\s*Tier\s*\d+.*$/i, '').trim() || raw;
    }
    const base = raw.split(/\s*[—-]\s*Tier\b/i)[0].trim() || raw;
    const levels = (sys?.levels ?? {});
    const findRank = (rw) => {
        const sp = Array.isArray(rw?.specials)
            ? rw.specials.find((s) => String(s?.key) === key)
            : null;
        return sp && typeof sp.rank === 'number' ? sp.rank : undefined;
    };
    let value = findRank(levels[String(rank)]);
    for (let i = rank; value === undefined && i >= 1; i--)
        value = findRank(levels[String(i)]);
    if (value === undefined) {
        for (const k of Object.keys(levels)) {
            const v = findRank(levels[k]);
            if (v !== undefined) {
                value = v;
                break;
            }
        }
    }
    const special = formatEffectReference({ specialId: key, value });
    return `${base} — ${special}`;
}
/**
 * Effect text for a power's CURRENT rank.
 *
 * Power items only refresh `system.level`/`system.rank` on level-up — the flat
 * `system.effect` string stays frozen at the rank the item was created with.
 * Read the live row from the per-level table so the printed effect (and its
 * damage dice) always reflects the power's current Stufe.
 */
function powerEffectForRank(sys, level) {
    const tid = String(sys?.templateId ?? '').trim();
    if (tid) {
        const tmpl = getTemplate(tid);
        const catalogLevels = tmpl?.levels;
        if (catalogLevels && typeof catalogLevels === 'object') {
            const ckey = String(getPowerDefinitionRank(level, catalogLevels));
            const catalogText = catalogLevels[ckey]?.effect?.text;
            if (typeof catalogText === 'string' && catalogText.trim())
                return catalogText;
        }
    }
    const levels = sys?.levels;
    if (levels && typeof levels === 'object' && !Array.isArray(levels)) {
        const key = String(getPowerDefinitionRank(level, levels));
        const text = levels[key]?.effect?.text;
        if (typeof text === 'string' && text.trim())
            return text;
    }
    return String(sys?.effect || sys?.description || '');
}
/** Pad an array of card entries with empty placeholders up to `min` slots. */
function padCards(cards, min) {
    const out = [...cards];
    while (out.length < min)
        out.push({ empty: true });
    return out;
}
function resolvePlayerName(actor) {
    try {
        const users = game?.users;
        if (!users?.filter)
            return '';
        const owners = users.filter((u) => !u.isGM && actor?.testUserPermission?.(u, 'OWNER'));
        return owners?.[0]?.name || '';
    }
    catch {
        return '';
    }
}
function resolveEchoName(actor, system) {
    const bioEcho = String(system?.bio?.echo ?? '').trim();
    if (bioEcho)
        return bioEcho;
    const key = String(system?.echo?.key ?? '').trim();
    return key;
}
/** Inventory grid dimensions on the printed sheet (mirrors the live sheet). */
const PRINT_GRID_COLS = 24;
const PRINT_GRID_ROWS = 9;
/**
 * Resolve an item image path to an absolute URL the standalone print window can
 * load (the window is a blank `about:` document, so root-relative paths break).
 */
function absImg(img) {
    const s = String(img ?? '').trim();
    if (!s)
        return '';
    if (/^(https?:|data:)/i.test(s))
        return s;
    const r = routed(s);
    if (/^https?:/i.test(r))
        return r;
    return `${window.location.origin}/${String(r).replace(/^\//, '')}`;
}
/** Read the `mastery-system.equipment` flag from an embedded item. */
function equipmentFlag(item) {
    return (item?.getFlag?.('mastery-system', 'equipment') ||
        item?.flags?.['mastery-system']?.equipment ||
        {});
}
/**
 * Build the printable equipment layout: the equipped paperdoll slots plus the
 * carry inventory laid out on a 24×9 token grid. Mirrors the live sheet's
 * `#prepareEquipmentUi` placement (saved grid flag first, then auto-pack) so the
 * printed grid matches what the player sees in Foundry.
 */
function buildPrintEquipment(allItems) {
    const cols = PRINT_GRID_COLS;
    const rows = PRINT_GRID_ROWS;
    const equipmentItems = allItems.filter((i) => ['weapon', 'armor', 'shield', 'gear', 'artifact'].includes(String(i?.type)) &&
        !isLegacyUnarmedItem(i));
    const tile = (item) => {
        const ammoContainer = item?.system?.ammoContainer === true;
        const current = Math.max(0, Math.floor(Number(item?.system?.currentAmmunition) || 0));
        const capacity = Math.max(0, Math.floor(Number(item?.system?.capacity) || 0));
        const i18n = globalThis.game?.i18n;
        const ammoLabel = ammoContainer
            ? (i18n?.format?.('MASTERY.ammunition.display', { current, max: capacity })
                || `Ammunition: ${current}/${capacity}`)
            : '';
        return {
            name: String(item?.name ?? ''),
            img: absImg(item?.img),
            qty: num(item?.system?.quantity, 1),
            isGear: String(item?.type) === 'gear' && !ammoContainer,
            isAmmo: item?.system?.ammunition === true,
            ammoLabel,
        };
    };
    // Split into paperdoll slots vs. carried inventory (same rules as live sheet).
    const slotMap = {};
    const carry = [];
    for (const item of equipmentItems) {
        const flags = equipmentFlag(item);
        const slot = normalizeSlotKey(flags?.slot);
        if (!slot && item?.system?.equipped === true) {
            if (item.type === 'weapon') {
                if (!slotMap['mainhand'])
                    slotMap['mainhand'] = item;
                continue;
            }
            if (item.type === 'shield') {
                if (!slotMap['offhand'])
                    slotMap['offhand'] = item;
                continue;
            }
            if (item.type === 'armor') {
                if (!slotMap['body'])
                    slotMap['body'] = item;
                continue;
            }
        }
        if (slot) {
            if (!slotMap[slot])
                slotMap[slot] = item;
        }
        else if (flags?.weaponSetPrepared === true) {
            continue;
        }
        else if (isEchoArtifactInventoryHidden(item)) {
            continue;
        }
        else if (flags?.consumableSlot != null && Number.isFinite(Number(flags.consumableSlot))) {
            continue;
        }
        else {
            carry.push(item);
        }
    }
    // Empty 24×9 cell matrix.
    const cells = [];
    for (let row = 1; row <= rows; row++) {
        for (let col = 1; col <= cols; col++) {
            cells.push({ row, col, item: null, occupied: false, spanW: 1, spanH: 1 });
        }
    }
    const cellIndex = (col, row) => (row - 1) * cols + (col - 1);
    const rects = [];
    const place = (item, x, y, w, h) => {
        rects.push({ x, y, w, h });
        const top = cells[cellIndex(x, y)];
        if (top) {
            top.item = tile(item);
            top.spanW = w;
            top.spanH = h;
        }
        for (let dy = 0; dy < h; dy++) {
            for (let dx = 0; dx < w; dx++) {
                if (dx === 0 && dy === 0)
                    continue;
                const c = cells[cellIndex(x + dx, y + dy)];
                if (c)
                    c.occupied = true;
            }
        }
    };
    // Pass 1: honour saved positions; Pass 2: auto-pack the rest.
    const unplaced = [];
    for (const item of carry) {
        const size = parseInventorySize(item?.system?.inventorySize);
        const w = Math.min(cols, size.w);
        const h = Math.min(rows, size.h);
        const grid = equipmentFlag(item)?.grid;
        if (grid?.x && grid?.y && fitsInGrid(grid.x, grid.y, w, h, cols, rows)) {
            const candidate = { x: grid.x, y: grid.y, w, h };
            if (!rects.some((r) => rectsOverlap(r, candidate))) {
                place(item, grid.x, grid.y, w, h);
                continue;
            }
        }
        unplaced.push(item);
    }
    for (const item of unplaced) {
        const size = parseInventorySize(item?.system?.inventorySize);
        const w = Math.min(cols, size.w);
        const h = Math.min(rows, size.h);
        const pos = findFirstFit(rects, w, h, cols, rows);
        if (!pos)
            continue;
        place(item, pos.x, pos.y, w, h);
    }
    const slotDefs = [
        { key: 'mainhand', label: 'Main Hand' },
        { key: 'offhand', label: 'Off Hand' },
        { key: 'body', label: 'Body' },
        { key: 'head', label: 'Head' },
        { key: 'feet', label: 'Feet' },
        { key: 'amulet', label: 'Amulet' },
        { key: 'ring', label: 'Ring' },
    ];
    const slots = slotDefs.map((d) => {
        const item = slotMap[d.key] || null;
        return { key: d.key, label: d.label, item: item ? tile(item) : null };
    });
    const loadZone = loadZoneFromRects(rects);
    const penalty = MOVEMENT_PENALTY_BY_ZONE[loadZone];
    const loadZoneLabel = loadZone === 'normal' ? 'Normal' : LOAD_ZONE_LABEL[loadZone];
    const loadZoneNote = penalty < 0 ? `Movement ${penalty} m` : 'Movement unmodified';
    return {
        cols,
        rows,
        cells,
        slots,
        hasItems: carry.length > 0 || Object.keys(slotMap).length > 0,
        loadZone,
        loadZoneLabel,
        loadZoneNote,
    };
}
/**
 * Build the flat data object consumed by `character-print.hbs`.
 */
export function buildCharacterPrintContext(actor, options = {}) {
    const system = actor?.system ?? {};
    const masteryRank = num(system?.mastery?.rank, 2);
    // Basic Reactions default on. There is no Basic Attack (Actives v0.9.9.6).
    const includeStandardManeuvers = options.includeStandardManeuvers !== false;
    const showBasicAttack = false;
    const includeModules = options.includeModules === true;
    // ── Abilities ─────────────────────────────────────────────────────────
    const abilities = ATTR_ORDER.map((key) => {
        const value = num(system?.attributes?.[key]?.value, 0);
        const stoneCapacity = num(system?.stonePools?.[key]?.max, Math.floor(value / 8));
        const stoneAvailable = Math.max(0, stoneCapacity);
        return {
            key,
            label: cap(key).toUpperCase(),
            value,
            stoneCapacity,
            stoneAvailable,
            blocked: false,
            blockedBy: '',
            slots: Array.from({ length: stoneAvailable }, (_, i) => i + 1),
            poolTiers: HEALTH_POOL_TIERS.map((t) => ({
                label: t.label,
                pool: poolAtHealthFraction(value, t.fraction),
            })),
        };
    });
    // ── Stone Powers (per-attribute capacity overview) ────────────────────
    const stonePools = ATTR_ORDER.map((key) => {
        const max = num(system?.stonePools?.[key]?.max, Math.floor(num(system?.attributes?.[key]?.value, 0) / 8));
        return { key, label: cap(key).toUpperCase(), max, available: Math.max(0, max) };
    });
    const attrVal = (k) => num(system?.attributes?.[k]?.value, 0);
    // ── Combat / defenses ─────────────────────────────────────────────────
    const combat = system?.combat ?? {};
    const defense = {
        evadeBase: masteryRank * 4,
        evadeTotal: num(combat?.evadeTotal, masteryRank * 4),
        armorTotal: num(combat?.armorTotal),
        initiative: num(combat?.initiative),
        initiativeEquipment: num(combat?.initiativeEquipmentTotal),
        armorName: String(combat?.armorName ?? ''),
        armorValue: num(combat?.armor),
        shieldName: String(combat?.shieldName ?? ''),
        shieldValue: num(combat?.shield),
        // Full soak breakdown (Mastery Rank, equipped armor, artifact armor, …)
        // so the printed sheet shows how Total Armor is reached. Drop rows that
        // contribute nothing (not equipped / zero) to keep it readable.
        armorBreakdown: Array.isArray(combat?.armorBreakdownRows)
            ? combat.armorBreakdownRows
                .filter((r) => r && r.value != null && num(r.value) !== 0)
                .map((r) => ({
                label: String(r?.label ?? ''),
                detail: String(r?.detail ?? ''),
                display: String(r?.display ?? r?.value ?? '')
            }))
            : [],
        evadeBreakdown: Array.isArray(combat?.evadeBreakdownRows)
            ? combat.evadeBreakdownRows
                .filter((r) => r && r.value != null && num(r.value) !== 0)
                .map((r) => ({
                label: String(r?.label ?? ''),
                detail: String(r?.detail ?? ''),
                display: String(r?.display ?? r?.value ?? '')
            }))
            : []
    };
    // ── Health ────────────────────────────────────────────────────────────
    // Five bars (Healthy → Broken) with Scarred marks. Incapacitated is a
    // status when all five bars are Scarred — not a sixth printable bar.
    const healthPenaltyLabel = (penalty) => {
        switch (penalty) {
            case 0: return 'No penalty';
            case -1: return '−10% pool';
            case -2: return '−20% pool';
            case -4: return '−40% pool';
            case -5: return '−50% pool';
            default: return penalty ? `${penalty} dice` : 'No penalty';
        }
    };
    const isIncapacitatedBar = (b) => {
        const name = String(b?.name ?? '').trim().toLowerCase();
        return name === 'incapacitated' || num(b?.penalty) === -6;
    };
    const rawHealthBars = Array.isArray(system?.health?.bars) ? system.health.bars : [];
    const healthBars = rawHealthBars
        .filter((b) => !isIncapacitatedBar(b))
        .map((b) => {
        const max = num(b?.max);
        const current = num(b?.current);
        return {
            name: String(b?.name ?? ''),
            max,
            current,
            scarred: isHealthBarScarred(b),
            penalty: num(b?.penalty),
            penaltyLabel: healthPenaltyLabel(num(b?.penalty)),
        };
    });
    const incapacitated = healthBars.length > 0 && healthBars.every((b) => b.scarred);
    const tempHP = num(system?.health?.tempHP);
    // ── Stress (mirrors Health: named levels with box tracks) ────────────
    // Each stress bar (Healthy / Stressed / Not Well / Breaking) holds
    // Resolve + Intellect boxes and carries no dice penalty. A terminal
    // "Breakdown" level — analogous to Health's Incapacitated — adds a single
    // box that marks mental collapse.
    const stressBars = Array.isArray(system?.stress?.bars)
        ? system.stress.bars.map((b) => {
            const max = num(b?.max);
            const current = num(b?.current);
            return {
                name: String(b?.name ?? ''),
                max,
                current,
                penaltyLabel: 'No penalty',
            };
        })
        : [];
    const stressBreakdown = { name: 'Breakdown', max: 1 };
    const stress = {
        current: num(system?.stress?.current),
        maximum: num(system?.stress?.maximum)
    };
    // ── Artifact Weapons ──────────────────────────────────────────────────
    // Plain weapons are intentionally omitted; artifact weapons show directly
    // what they do (damage, range, innate abilities, specials).
    const allItems = actor?.items ? Array.from(actor.items.values?.() ?? actor.items) : [];
    const artifactItems = allItems.filter((i) => i?.type === 'artifact');
    function attachBattlePreview(entry, powerItem, slot, artifactRow) {
        let preview = powerItem ? buildPrintCombatPreview(actor, powerItem, allItems, slot) : null;
        if (!preview && artifactRow) {
            preview = buildPrintCombatPreviewForArtifactRow(actor, artifactRow, allItems, slot);
        }
        if (!preview)
            return;
        entry.battleCompact = true;
        if (preview.attackKind)
            entry.attackKind = preview.attackKind;
        if (preview.showAttack && preview.attackLabel)
            entry.attackRoll = preview.attackLabel;
        if (preview.showDamage && preview.damage) {
            entry.rollKind = preview.rollKind ?? 'damage';
            entry.damageRoll = preview.damage;
        }
        if (preview.footnote)
            entry.battleFootnote = preview.footnote;
    }
    function formatWeaponProfile(prof, baseProfile) {
        const kind = resolveArtifactWeaponKind(prof, baseProfile);
        const type = kind === 'ranged' ? 'Ranged' : 'Melee';
        const damage = String(prof?.damage ?? '').trim();
        const innate = Array.isArray(prof?.innateAbilities)
            ? prof.innateAbilities.map((a) => String(a)).filter(Boolean)
            : [];
        const specials = Array.isArray(prof?.specials)
            ? prof.specials
                .map((s) => typeof s === 'string'
                ? s
                : formatEffectReference({ specialId: String(s?.specialId ?? ''), value: s?.value }))
                .filter(Boolean)
            : [];
        const rangeDisplay = formatArtifactWeaponRangeDisplay(prof, baseProfile);
        return {
            type,
            damage,
            range: rangeDisplay.label,
            tags: dedupePrintTags([...innate, ...specials]).join(', '),
        };
    }
    const artifactWeapons = artifactItems
        .filter((a) => {
        const sys = a?.system ?? {};
        if (sys.artifactWeapon)
            return true;
        const artifactLevel = Math.max(1, Math.min(10, num(sys.currentLevel) || num(sys.level) || 1));
        return deriveArtifactWeaponDamage(sys.baseProfile, artifactLevel) != null;
    })
        .map((a) => {
        const prof = formatWeaponProfile(a.system.artifactWeapon, a.system?.baseProfile);
        // Artifact Delivery Unification: show Weapon Damage and/or Spell Focus as
        // authored. Focus-only Artifacts list Focus as their delivery contribution;
        // hybrids keep both labels (combat still applies only one per Delivery).
        const focusDice = spellFocusDiceFromSystem(a.system);
        const artifactLevel = Math.max(1, Math.min(10, num(a.system?.currentLevel) || num(a.system?.level) || 1));
        const derivedDamage = deriveArtifactWeaponDamage(a.system?.baseProfile, artifactLevel);
        const wd = derivedDamage ?? prof.damage;
        let damage = wd;
        if (focusDice > 0 && wd) {
            damage = `${wd} · Spell Focus +${focusDice}d8`;
        }
        else if (focusDice > 0) {
            damage = `Spell Focus +${focusDice}d8`;
        }
        return {
            name: String(a?.name ?? ''),
            type: prof.type,
            damage,
            range: prof.range,
            tags: prof.tags,
        };
    });
    // ── Powers (split into active tiles and passive tiles) ────────────────
    const powerItems = allItems.filter((i) => i?.type === 'power');
    const activePowers = [];
    const passivePowers = [];
    for (const p of powerItems) {
        const sys = p?.system ?? {};
        const category = resolvePowerCategoryFromItem(p);
        const rank = num(sys?.level ?? sys?.rank, 1);
        const phase = powerPhaseLabel(category);
        const spellMeta = buildSpellPrintMeta(sys);
        const entry = {
            name: prettyPowerName(p, rank),
            effect: stripHtml(powerEffectForRank(sys, rank)),
            phase,
            phaseClass: phaseCssClass(phase),
            stones: num(sys?.cost?.stones),
            rank,
            sortKey: powerSortRank(category || phase),
            powerItemId: p.id,
            ...spellMeta,
        };
        if (category === 'passive')
            passivePowers.push(entry);
        else
            activePowers.push(entry);
    }
    // Artifact-granted active powers — merged into the Martial/Spell/Form list and
    // flagged as coming from the artifact. Stone-function rows (Support / Stone
    // Pool / Battery / Refresh) belong to the Stone Powers page and passives stay
    // out of the active list.
    for (const a of artifactItems) {
        if (!isArtifactMechanicallyActive(actor, a))
            continue;
        const sys = a?.system ?? {};
        const level = Math.max(1, Math.min(10, num(sys?.currentLevel) || num(sys?.level) || 1));
        const rows = visibleAbilityRows(Array.isArray(sys?.levelProgression) ? sys.levelProgression : [], level);
        for (const row of rows) {
            const type = String(row?.type ?? '').trim();
            const t = type.toLowerCase();
            if (t === 'passive' || /stone|support/.test(t))
                continue;
            const name = String(row?.name ?? '').replace(/\s*[—-]\s*Tier\s*\d+\s*[—-]\s*/i, ' — ').trim();
            const phase = type || 'Active';
            const spellMeta = buildArtifactRowSpellPrintMeta(row);
            activePowers.push({
                name,
                effect: stripHtml(row?.effect),
                phase,
                phaseClass: phaseCssClass(phase),
                stones: 0,
                rank: 1,
                fromArtifact: true,
                source: String(a?.name ?? ''),
                sortKey: powerSortRank(type),
                artifactRow: row,
                hideRank: true,
                ...spellMeta,
            });
        }
    }
    activePowers.sort((a, b) => a.sortKey - b.sortKey);
    const martialPowers = padCards(activePowers, 6);
    const passivePowerCards = padCards(passivePowers, 6);
    // ── Battle Cheat (rotation planner) ───────────────────────────────────
    // Split the active power list into the four combat "slots" so the dedicated
    // landscape page can lay them out as a plannable rotation:
    //   Movement → Active(s) → Active Buffs → Reactions.
    const classifyBattleSlot = (phase) => {
        const c = String(phase || '').toLowerCase();
        if (c.includes('movement'))
            return 'movement';
        if (c.includes('buff'))
            return 'activeBuff';
        if (c.includes('reaction'))
            return 'reaction';
        return 'active';
    };
    const speedMeters = num(combat?.speed);
    const battleMovement = [
        // Every character always has the standard Movement action — seed it so the
        // rotation always begins with a checkable movement step.
        {
            name: 'Move',
            effect: speedMeters ? `Standard movement — ${speedMeters} m.` : 'Standard movement action.',
            phase: 'Movement',
            baseline: true,
        },
        {
            name: globalThis.game?.i18n?.localize?.('MASTERY.weaponSets.actionName') || 'Weapon Swap',
            effect: globalThis.game?.i18n?.localize?.('MASTERY.weaponSets.actionDescription') ||
                'Switch to the other prepared Weapon Set. Costs a Movement Action in combat.',
            phase: 'Movement',
            baseline: true,
        },
    ];
    const battleActive = [];
    const battleBuffs = [];
    const battleReactions = [];
    // Basic Reaction (Dive for Cover only — PG v0.9.9.6).
    if (includeStandardManeuvers) {
        const mr2 = basicCombatMrTimesTwo(actor);
        for (const r of buildBasicReactionItems(actor)) {
            const key = String(r.basicReaction || '');
            if (key && key !== 'dive-for-cover')
                continue;
            const entry = {
                name: r.name,
                effect: String(r.system?.description || ''),
                phase: 'Reaction',
                baseline: true,
                hideRank: true,
                battleCompact: true,
                battleFootnote: 'Basic Reaction — leave an AoE completely to avoid the hit.',
                damageRoll: `Move ${mr2} m`,
                rollLabel: 'Effect',
            };
            battleReactions.push(entry);
        }
    }
    const powerItemById = new Map(powerItems.map((p) => [p.id, p]));
    for (const p of activePowers) {
        const slot = classifyBattleSlot(p.phase);
        const powerItem = p.powerItemId ? powerItemById.get(p.powerItemId) ?? null : null;
        const artifactRow = p.artifactRow ?? null;
        switch (slot) {
            case 'movement':
                battleMovement.push(p);
                break;
            case 'activeBuff':
                attachBattlePreview(p, powerItem, 'activeBuff', artifactRow);
                battleBuffs.push({
                    ...p,
                    roundBoxes: Array.from({ length: Math.max(1, masteryRank) }, (_, i) => i + 1),
                });
                break;
            case 'reaction':
                attachBattlePreview(p, powerItem, 'reaction', artifactRow);
                battleReactions.push(p);
                break;
            default:
                attachBattlePreview(p, powerItem, 'active', artifactRow);
                battleActive.push(p);
        }
    }
    for (const entry of buildConsumablePrintEntries(actor)) {
        battleActive.push(entry);
    }
    // Standard Active Buff duration = Mastery Rank rounds (tabletop tick boxes).
    const activeBuffRoundBoxes = Array.from({ length: Math.max(1, masteryRank) }, (_, i) => i + 1);
    const battle = {
        movement: battleMovement,
        active: battleActive,
        activeBuffs: battleBuffs,
        reactions: battleReactions,
        passives: passivePowers,
        hasActive: battleActive.length > 0,
        hasBuffs: battleBuffs.length > 0,
        hasReactions: battleReactions.length > 0,
        hasPassives: passivePowers.length > 0,
        includeStandardManeuvers,
        showBasicAttack,
        activeBuffRoundBoxes,
        activeBuffDuration: activeBuffRoundBoxes.length,
    };
    // ── Disadvantages ─────────────────────────────────────────────────────
    // Show more than just the name: a player-specific line (who hunts you, the
    // substance, the oath/limitation title + note) plus the concise mechanical
    // effect from the definition, so a reader understands what the disadvantage
    // actually does at the table.
    const disadvantages = Array.isArray(system?.disadvantages)
        ? system.disadvantages.map((d) => {
            const id = String(d?.id ?? '');
            const def = getDisadvantageDefinition(id);
            const details = (d?.details ?? {});
            const detailParts = [];
            const title = String(details?.sheetTitle ?? '').trim();
            const context = stripHtml(details?.context ?? '').trim();
            const hunter = String(details?.hunter ?? '').trim();
            const substance = String(details?.substance ?? '').trim();
            const vulnerability = String(details?.vulnerability ?? '').trim();
            if (title)
                detailParts.push(title);
            if (hunter)
                detailParts.push(`Hunter: ${hunter}`);
            if (substance)
                detailParts.push(`Substance: ${substance}`);
            if (vulnerability)
                detailParts.push(`Type: ${vulnerability}`);
            if (context)
                detailParts.push(context);
            const detail = detailParts.join(' — ');
            const effect = stripHtml(def?.effect ?? def?.description ?? '').trim();
            const description = [detail, effect].filter(Boolean).join(' · ');
            // Prefer live calculation from id+details so ranks/tiers stay correct;
            // fall back to the stored points field for legacy rows.
            const calculated = id ? calculateDisadvantagePoints(id, details) : 0;
            const points = calculated > 0 ? calculated : Math.max(0, num(d?.points));
            return {
                label: String(d?.label ?? d?.name ?? def?.name ?? ''),
                points,
                detail,
                effect,
                description,
            };
        })
        : [];
    const disadvantagePoints = disadvantages.reduce((sum, d) => sum + num(d.points), 0);
    // ── Minor Expressions (cantrips) — only the ones the character owns ────
    // Printed under Learned Skills (left column) with Disadvantages so Health /
    // Stress can use the full right column. Each shows its current-tier
    // effect text (resolved from the governing attribute value).
    const minorExpressions = (Array.isArray(system?.minorExpressions) ? system.minorExpressions : [])
        .map((rawId) => {
        const def = getMinorExpressionDefinition(String(rawId ?? '').trim());
        if (!def)
            return null;
        const attrVal = num(system?.attributes?.[def.attribute]?.value, 0);
        return {
            name: def.name,
            attribute: cap(def.attribute),
            body: tierBodyForExpression(def, attrVal)
        };
    })
        .filter(Boolean);
    // ── Familiars / Summons ───────────────────────────────────────────────
    // The Summons page is only printed when at least one familiar/summon has
    // actually been bound (bought) — `system.familiars` holds those bindings.
    const familiars = Array.isArray(system?.familiars)
        ? system.familiars
            .map((f) => String(f?.name ?? f?.bio?.name ?? ''))
            .filter(Boolean)
        : [];
    const hasFamiliars = familiars.length > 0;
    // ── Equipment ─────────────────────────────────────────────────────────
    // Equipped paperdoll slots + carry inventory rendered as a 24×9 token grid
    // (mirrors the live sheet), so players can print the grid instead of a list.
    const gearItems = allItems.filter((i) => i?.type === 'gear');
    const gear = gearItems.map((g) => ({
        name: String(g?.name ?? ''),
        quantity: num(g?.system?.quantity, 1)
    }));
    const equipment = buildPrintEquipment(allItems);
    // ── Stone Powers reference (replaces the old "technical summary") ──────
    // Full available catalog (General + per-attribute pools), marked with any
    // artifact support / pool / battery / refresh boosts.
    const stoneStatus = getArtifactStoneFunctionStatus(actor);
    const supportByPowerId = new Map();
    for (const s of stoneStatus.supports ?? []) {
        if (s?.stonePowerId) {
            const powerId = String(s.stonePowerId);
            supportByPowerId.set(powerId, {
                tier: effectiveStoneSupportPrefillTier(powerId, num(s.value)),
                source: String(s.source ?? ''),
            });
        }
    }
    const boostsByAttr = new Map();
    for (const r of stoneStatus.records ?? []) {
        if (r.kind === 'stonePool' || r.kind === 'stoneBattery' || r.kind === 'stoneRefresh') {
            const attr = String(r.attribute ?? '');
            const arr = boostsByAttr.get(attr) ?? [];
            arr.push({ kind: STONE_FN_KIND_LABEL[r.kind] || r.kind, value: num(r.value), source: String(r.source ?? '') });
            boostsByAttr.set(attr, arr);
        }
    }
    // Free stones a pool can actually hold = capacity. Attunement no longer
    // reserves a Stone, so leftover activation flags never shrink the printout.
    const freeStonesForAttr = (attr) => {
        const poolMax = num(system?.stonePools?.[attr]?.max, Math.floor(attrVal(attr) / 8));
        return Math.max(0, poolMax);
    };
    const allStoneGroups = STONE_GROUPS.map(({ key, label }) => {
        const list = STONE_POWERS_BY_ATTRIBUTE[key] ?? [];
        const isGeneral = key === 'generic';
        const freeStones = isGeneral ? 0 : freeStonesForAttr(key);
        return {
            key,
            label,
            isGeneral,
            freeStones,
            slots: Array.from({ length: freeStones }, (_, i) => i + 1),
            boosts: boostsByAttr.get(key) ?? [],
            // Premium left, Once-per-combat right; Wits leads with Phasing.
            powers: orderStonePowersForPrintAttr(key, list).map((p) => {
                const powerId = String(p.id);
                const sup = supportByPowerId.get(powerId);
                const supportTier = sup?.tier ?? 0;
                const paymentTiers = stonePowerPaymentTiersForPrint(powerId, supportTier);
                // Legacy `tiers` shape (technical / older templates) — same payment lanes.
                const tiers = paymentTiers.map((g) => ({
                    label: g.label,
                    boxes: g.boxes,
                }));
                return {
                    name: String(p?.name ?? ''),
                    category: cap(String(p?.category ?? '')),
                    categoryUpper: String(p?.category ?? '').toUpperCase(),
                    summary: summarizeStonePowerPrint(p),
                    effect: summarizeStonePowerPrint(p),
                    oncePerCombat: !!p?.oncePerCombat,
                    premium: isPremiumStonePower(powerId),
                    supported: !!sup,
                    tier: supportTier,
                    source: compactArtifactName(sup?.source ?? ''),
                    supportLabel: sup
                        ? `Support T${supportTier}${sup.source ? ` — ${compactArtifactName(sup.source)}` : ''}`
                        : '',
                    tiers,
                    paymentTiers,
                };
            }),
        };
    });
    // Always print every attribute group (General + 7) — never truncate mid-catalog.
    const stonePowerGroups = allStoneGroups;
    const iniStoneCost = Math.max(4, masteryRank * 4);
    const technical = {
        stonePowerGroups,
        hasStonePowers: stonePowerGroups.length > 0,
        iniStoneCost,
        colorlessBoxes: Array.from({ length: 10 }, (_, i) => i + 1),
    };
    // ── Core Combat (finished values only — page 1) ───────────────────────
    const weaponSetTiles = buildCompactWeaponSetTiles(actor);
    const activeSet = weaponSetTiles.find((t) => t.active) ?? weaponSetTiles[0];
    const weaponDamageOnly = String(activeSet?.meta?.split(' · ')[0] || '').trim() || '—';
    // Attack rolls use the Attribute pool of the attack (Might for melee, Agility
    // for ranged); no Skill is involved. Print the stronger physical pool.
    const attackPool = Math.max(num(system?.attributes?.might?.value), num(system?.attributes?.agility?.value));
    const bestAttack = attackPool > 0 ? `${attackPool}k${masteryRank}` : '';
    const damageNegation = Math.max(0, num(combat?.damageNegationReserve));
    const damageReductionPct = Math.max(0, Math.min(100, num(combat?.damageReductionPct)));
    const parry = Math.max(0, num(combat?.parryPool));
    const coreCombat = {
        attack: bestAttack || '—',
        /** Equipped weapon damage only — no Character Power / Basic Attack MR dice. */
        damage: weaponDamageOnly,
        weaponDamage: weaponDamageOnly,
        evade: num(combat?.evadeTotal, masteryRank * 4),
        armor: num(combat?.armorTotal),
        movement: num(combat?.speed) > 0 ? `${num(combat.speed)} m` : '—',
        /** Always printed (0 when the passive is absent). */
        damageNegation,
        damageReduction: `${damageReductionPct}%`,
        parry,
    };
    // Reroll Points = Disadvantage points. Remaining uses come from
    // faithFractures.current; the printed maximum always mirrors disadvantages
    // (not a stale faithFractures.maximum default of 8).
    const faithCurrent = Math.max(0, num(system?.faithFractures?.current));
    const faithStoredMax = Math.max(0, num(system?.faithFractures?.maximum));
    const rerollMax = disadvantagePoints > 0 ? disadvantagePoints : faithStoredMax;
    const rerollCurrent = Math.max(0, Math.min(faithCurrent, rerollMax));
    const rerollPoints = {
        current: rerollCurrent,
        maximum: rerollMax,
        // Table sheet: empty tick boxes for play. Spent/remaining is the number above.
        boxes: Array.from({ length: rerollMax }, () => ({ state: 'available' })),
    };
    // ── Stone Dashboard (page 2) ──────────────────────────────────────────
    const initMr = num(combat?.initiativeMasteryRank, masteryRank);
    const initD8Mech = num(combat?.initiativeD8FromMechanics);
    const initDiceCount = Math.max(0, (initMr > 0 ? initMr : masteryRank) + initD8Mech);
    const initiativeLabel = initDiceCount > 0 ? `${initDiceCount}d8` : `${masteryRank || 2}d8`;
    const dashboardPools = ATTR_ORDER.map((key) => {
        const value = num(system?.attributes?.[key]?.value, 0);
        const max = Math.max(0, num(system?.stonePools?.[key]?.max, Math.floor(value / 8)));
        return {
            key,
            label: cap(key),
            value,
            max,
            generation: max,
            // Physical ~8 mm cube slots — one per max capacity.
            slots: Array.from({ length: max }, (_, i) => i + 1),
        };
    });
    const totalPoolStones = dashboardPools.reduce((s, p) => s + p.max, 0);
    const exhaustedSlots = Math.max(masteryRank * 2, Math.min(12, Math.max(6, totalPoolStones)));
    const stoneDashboard = {
        regeneration: masteryRank,
        initiative: initiativeLabel,
        iniStoneCost,
        colorlessBoxes: Array.from({ length: 6 }, (_, i) => i + 1),
        pools: dashboardPools,
        exhaustedSlots: Array.from({ length: exhaustedSlots }, (_, i) => i + 1),
        powerGroups: stonePowerGroups,
        hasStonePowers: stonePowerGroups.length > 0,
    };
    const rawImg = String(actor?.img ?? '').trim();
    const portraitSrc = rawImg.replace(/\/Players\/Alaris\.png$/i, '/Players/Alaris/Alaris.png');
    const portrait = absImg(portraitSrc);
    const printSpecs = buildPrintSpecializations(system);
    const languagesPrint = buildPrintLanguages(system);
    const schticksPrint = buildPrintSchticks(system, masteryRank);
    return {
        name: String(actor?.name ?? ''),
        player: resolvePlayerName(actor),
        echo: resolveEchoName(actor, system),
        masteryRank,
        specialRecovery: masteryRank,
        faithFractures: {
            current: rerollCurrent,
            maximum: rerollMax,
        },
        rerollPoints,
        abilities,
        stonePools,
        defense,
        coreCombat,
        stoneDashboard,
        healthBars,
        incapacitated,
        tempHP,
        stressBars,
        stressBreakdown,
        stress,
        artifactWeapons,
        hasArtifactWeapons: artifactWeapons.length > 0,
        martialPowers,
        passivePowerCards,
        battle,
        combatSensesDisplay: buildCombatSensesDisplayContext(actor),
        disadvantages,
        disadvantagePoints,
        // One strike-off square per Disadvantage point (rerolls earned).
        rerollBoxes: Array.from({ length: Math.max(0, disadvantagePoints) }, () => true),
        // Professions / Echo Imprints. Minor Expressions print only when the
        // character has no Echo Imprints yet.
        ...printSpecs,
        singleProfessionGroup: printSpecs.specializationGroups.length === 1,
        ...buildPrintEchoImprints(system),
        ...languagesPrint,
        ...schticksPrint,
        minorExpressions,
        hasMinorExpressions: minorExpressions.length > 0,
        // One strike-off square per Minor Expression use per Safe Haven Rest
        // (Mastery Rank × 2 uses total).
        minorExpressionUseBoxes: Array.from({ length: Math.max(0, masteryRank * 2) }, () => true),
        familiars,
        hasFamiliars,
        // Three core table pages; optional modules do not change the core footer.
        pageTotal: 3,
        includeModules,
        portrait,
        hasPortrait: !!portrait,
        lifetimeProgression: buildPrintLifetimeProgression(system),
        weaponSetTiles,
        hasWeaponSets: weaponSetTiles.length > 0,
        gear,
        equipment,
        consumableSlots: buildConsumablePrintSlots(actor),
        technical,
        blank: false,
    };
}
function buildPrintLifetimeProgression(system) {
    const derived = deriveLifetimeXp(system);
    const lifetimeXp = derived.lifetimeXp;
    const assignments = usesV099Stones(system) ? readAssignments(system) : {};
    const colorless = usesV099Stones(system) ? permanentColorlessCount(system) : 0;
    const slotOrder = Array.isArray(system?.progression?.stoneSlotOrder) ? system.progression.stoneSlotOrder : null;
    const lineSlots = 2 + Math.floor(PRINT_LIFETIME_TRACK_XP / 20);
    const slots = buildStoneProgressionSlots(lifetimeXp ?? 0, assignments, PRINT_LIFETIME_TRACK_XP, colorless, slotOrder, 'full')
        .slice(0, lineSlots)
        .map((slot) => lifetimeXp == null
        ? { ...slot, unlocked: false, assigned: false, attribute: null, abbrev: '' }
        : slot);
    return {
        lifetimeLabel: lifetimeXp == null ? '' : String(lifetimeXp),
        unknown: lifetimeXp == null,
        lineSlots,
        rows: chunkLifetimeSlots(slots, lineSlots),
    };
}
/** Resolve a Foundry-routed URL (respects a configured route prefix). */
function routed(path) {
    try {
        const getRoute = foundry?.utils?.getRoute;
        if (typeof getRoute === 'function')
            return getRoute(path);
    }
    catch {
        /* ignore */
    }
    return `${window.location.origin}/${path.replace(/^\//, '')}`;
}
function actorItemList(actor) {
    if (!actor?.items)
        return [];
    if (typeof actor.items.values === 'function')
        return Array.from(actor.items.values());
    if (Array.isArray(actor.items))
        return actor.items;
    try {
        return Array.from(actor.items);
    }
    catch {
        return [];
    }
}
function itemFlag(item, key) {
    if (typeof item?.getFlag === 'function')
        return item.getFlag('mastery-system', key);
    return item?.flags?.['mastery-system']?.[key];
}
/** Short play text without ellipsis — keep the existing compact mechanical lines. */
function compactPlayText(value) {
    return stripHtml(value);
}
function actorItemById(actor, id) {
    if (!id)
        return null;
    const key = String(id);
    if (typeof actor?.items?.get === 'function') {
        const hit = actor.items.get(key);
        if (hit)
            return hit;
    }
    return actorItemList(actor).find((i) => String(i?.id) === key) ?? null;
}
/** True for printable set weapons (plain weapons + wieldable artifact weapons). */
function isCompactSetWeaponItem(item) {
    if (!item)
        return false;
    if (item.type === 'weapon') {
        return !isLegacyUnarmedItem(item) && item.system?.virtualUnarmed !== true;
    }
    if (item.type !== 'artifact')
        return false;
    if (itemFlag(item, 'artifactActivated') === false)
        return false;
    const sys = item.system ?? {};
    if (sys.artifactWeapon)
        return true;
    if (String(sys.artifactKind ?? '') === 'weapon')
        return true;
    if (String(sys.baseTypeKey ?? '').startsWith('weapon:'))
        return true;
    const level = Math.max(1, Math.min(10, num(sys.currentLevel) || num(sys.level) || 1));
    return deriveArtifactWeaponDamage(sys.baseProfile, level) != null;
}
function splitCompactTags(raw) {
    if (raw == null)
        return [];
    if (Array.isArray(raw)) {
        return raw.flatMap((entry) => splitCompactTags(entry));
    }
    if (typeof raw === 'object') {
        const formatted = formatEffectReference({
            specialId: String(raw.specialId ?? raw.key ?? ''),
            value: raw.value,
        });
        return formatted ? [formatted] : [];
    }
    return String(raw)
        // Do not split on `/` — legacy band strings like `10/16/32m` must stay one token
        // so parseMaxRangeM can take the maximum (32), not leak `16` · `32m` as tags.
        .split(/[,·;|]+/)
        .map((s) => s.trim())
        .filter((s) => s && s !== '—');
}
/** Case-insensitive tag dedupe so innate + specials never print the same profile twice. */
function dedupePrintTags(tags) {
    const seen = new Set();
    const out = [];
    for (const tag of tags) {
        const t = String(tag ?? '').trim();
        if (!t)
            continue;
        const key = t.toLowerCase().replace(/\s+/g, ' ');
        if (seen.has(key))
            continue;
        seen.add(key);
        out.push(t);
    }
    return out;
}
function buildPrintLanguages(system) {
    const echoKey = String(system?.echo?.key || '');
    const knownRaw = system?.languages?.known ?? ['common'];
    const norm = normalizeKnownLanguages(knownRaw, echoKey);
    const languages = norm.cleaned
        .map((key) => getLanguage(key))
        .filter((d) => !!d)
        .map((d) => ({ key: d.key, name: d.name, isCommon: !!d.isCommon }));
    // Always leave at least one blank write-in under Common + additional language.
    const blanks = Math.max(0, 2 - languages.length) + (languages.length ? 1 : 0);
    return {
        languages,
        languageBlankRows: Array.from({ length: blanks }, (_, i) => i + 1),
    };
}
function buildPrintSchticks(system, masteryRank) {
    const mr = Math.max(1, masteryRank || 1);
    const ranks = Array.isArray(system?.schticks?.ranks) ? system.schticks.ranks : [];
    const schticks = [];
    for (let rank = 1; rank <= mr; rank += 1) {
        const row = ranks.find((r) => num(r?.rank) === rank);
        schticks.push({
            rank,
            schtickName: String(row?.schtickName ?? '').trim(),
            manifestation: String(row?.manifestation ?? '').trim(),
        });
    }
    return {
        schticks,
        // Extra write-in only when the sheet is otherwise empty of ranks (blank export).
        schtickBlankRows: [],
    };
}
function extractRangedMetersFromTags(tags) {
    let max = null;
    for (const tag of tags) {
        // Ranged/Thrown labels, or legacy short/mid/long band strings (`10/16/32m`).
        if (!/ranged|thrown|\d+\s*\/\s*\d+/i.test(tag))
            continue;
        const parsed = parseMaxRangeM(tag);
        if (parsed != null && (max == null || parsed > max))
            max = parsed;
    }
    return max;
}
/** Bare `16` / `32m` leftovers after old band strings were split on `/`. */
function isLegacyRangeBandToken(tag) {
    const t = tag.trim();
    return /^\d+\s*m?$/i.test(t) || /^\d+\s*\/\s*\d+(\s*\/\s*\d+)*\s*m?$/i.test(t);
}
function formatCompactWeaponPiece(item) {
    const sys = item?.system ?? {};
    const isArtifact = item?.type === 'artifact';
    const name = String(item?.name ?? '')
        .replace(/\s*-\s*Level.*$/i, '')
        .trim() || '[CHECK]';
    let damage = '';
    let kindLabel = 'Melee';
    let tags = [];
    let specials = [];
    if (isArtifact) {
        const level = Math.max(1, Math.min(10, num(sys.currentLevel) || num(sys.level) || 1));
        const aw = sys.artifactWeapon ?? {};
        const derived = deriveArtifactWeaponDamage(sys.baseProfile, level);
        const focusDice = spellFocusDiceFromSystem(sys);
        const wd = derived || String(aw.damage ?? '').trim() || String(sys.damage ?? '').trim();
        if (focusDice > 0 && wd) {
            damage = `${wd} · Spell Focus +${focusDice}d8`;
        }
        else if (focusDice > 0) {
            damage = `Spell Focus +${focusDice}d8`;
        }
        else {
            damage = wd;
        }
        const range = formatArtifactWeaponRangeDisplay(aw, sys.baseProfile);
        kindLabel = range.kind === 'ranged' ? `Ranged ${range.label}` : 'Melee';
        tags = dedupePrintTags([
            ...splitCompactTags(aw.innateAbilities),
            ...splitCompactTags(sys.freeTrait),
        ]).filter((t) => !/^ranged\b/i.test(t) &&
            !/^thrown\b/i.test(t) &&
            !/^artifact$/i.test(t) &&
            !isLegacyRangeBandToken(t));
        tags.push('Artifact');
        specials = dedupePrintTags(splitCompactTags(aw.specials)).filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase()));
    }
    else {
        damage = String(sys.damage ?? '').trim();
        const innates = dedupePrintTags(splitCompactTags(sys.innateAbilities));
        // Always print the flat maximum (Players Guide). Prefer innate "Ranged (32 m)"
        // / legacy "10/16/32m" over stale seed values like system.range = "10m".
        const rawInnate = Array.isArray(sys.innateAbilities)
            ? sys.innateAbilities.map((a) => String(a)).join(', ')
            : String(sys.innateAbilities ?? '');
        const fromRaw = parseMaxRangeM(rawInnate);
        const fromTags = extractRangedMetersFromTags(innates);
        const fromSys = parseMaxRangeM(String(sys.range ?? ''));
        const rangedMeters = [fromRaw, fromTags, fromSys].reduce((acc, n) => {
            if (n == null || n <= 0)
                return acc;
            return acc == null ? n : Math.max(acc, n);
        }, null);
        if (sys.weaponType === 'ranged' || rangedMeters != null) {
            const meters = rangedMeters != null && rangedMeters > 0 ? rangedMeters : DEFAULT_WEAPON_RANGE_M;
            kindLabel = `Ranged ${meters} m`;
        }
        else {
            kindLabel = 'Melee';
        }
        tags = innates.filter((t) => !/^ranged\b/i.test(t) && !/^thrown\b/i.test(t) && !isLegacyRangeBandToken(t));
        specials = dedupePrintTags(splitCompactTags(sys.specials)).filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase()));
    }
    const metaParts = [damage, kindLabel, ...dedupePrintTags(tags)].filter(Boolean);
    return {
        name,
        meta: metaParts.join(' · '),
        specials: specials.join(' · '),
    };
}
/**
 * Quick Play weapon-set tiles — same side-by-side tile language as Minor
 * Expressions: title + kind in the header, one flowing stats line in the body.
 */
function buildCompactWeaponSetTiles(actor) {
    const state = peekWeaponSets(actor);
    const tiles = [];
    for (const index of listWeaponSetIndexes(state)) {
        const hands = state.sets[index] || { mainhand: null, offhand: null };
        const orderedIds = [];
        for (const id of [hands.mainhand, hands.offhand]) {
            if (!id)
                continue;
            const key = String(id);
            if (!orderedIds.includes(key))
                orderedIds.push(key);
        }
        const weapons = orderedIds
            .map((id) => actorItemById(actor, id))
            .filter((item) => isCompactSetWeaponItem(item));
        if (weapons.length === 0)
            continue;
        const pieces = weapons.map((w) => formatCompactWeaponPiece(w));
        const kinds = new Set(weapons.map((w) => {
            if (w.type === 'artifact') {
                return resolveArtifactWeaponKind(w.system?.artifactWeapon, w.system?.baseProfile);
            }
            return w.system?.weaponType === 'ranged' ? 'ranged' : 'melee';
        }));
        const kindLabel = [
            kinds.has('melee') ? 'Melee' : null,
            kinds.has('ranged') ? 'Ranged' : null,
            state.active === index ? 'Active' : null,
        ]
            .filter(Boolean)
            .join(' · ');
        // One horizontal line per weapon (meta + specials), joined when dual-wield.
        const body = pieces
            .map((p) => [p.meta, p.specials].filter(Boolean).join(' · '))
            .filter(Boolean)
            .join('  ·  ');
        tiles.push({
            index,
            active: state.active === index,
            title: `SET ${index} — ${pieces.map((p) => p.name.toUpperCase()).join(' + ')}`,
            kindLabel,
            body,
            meta: pieces[0]?.meta ?? '',
            specials: pieces[0]?.specials ?? '',
        });
    }
    return tiles;
}
function missingMark(value, fallback) {
    if (value == null)
        return '[CHECK]';
    const s = String(value).trim();
    if (!s)
        return fallback || '[CHECK]';
    return s;
}
function compactArtifactName(name) {
    return String(name ?? '')
        .replace(/\s*-\s*Level.*$/i, '')
        .trim();
}
/** Map an artifact level-progression type onto a Quick Play power phase. */
function compactPhaseForArtifactRow(type) {
    const t = String(type ?? '')
        .trim()
        .toLowerCase();
    if (!t)
        return 'Active';
    if (/stone|support/.test(t) || t === 'ultimate')
        return null;
    if (t.includes('passive'))
        return 'Passive';
    if (t.includes('buff'))
        return 'Active Buff';
    if (t.includes('reaction'))
        return 'Reaction';
    if (t.includes('movement'))
        return null;
    return 'Active';
}
/**
 * Compact source line for Evade / Armor from live breakdown rows.
 * Skips empty / zero / "—" rows; renames MR base rows to "Base N".
 */
export function formatCompactDefenseSources(rows) {
    if (!Array.isArray(rows) || !rows.length)
        return '';
    const parts = [];
    for (const row of rows) {
        const display = String(row?.display ?? '').trim();
        if (!display || display === '—')
            continue;
        const rawVal = row?.value;
        const n = typeof rawVal === 'number' && Number.isFinite(rawVal)
            ? rawVal
            : Number(String(display).replace(/^[+]*/, ''));
        if (!Number.isFinite(n) || n === 0)
            continue;
        const label = String(row?.label ?? '').trim();
        const isBase = /^(MR×4 base|Mastery Rank|Base)$/i.test(label);
        if (isBase) {
            parts.push(`Base ${Math.abs(n)}`);
            continue;
        }
        const name = compactArtifactName(label) || label;
        parts.push(`${name} ${n > 0 ? `+${n}` : String(n)}`);
    }
    return parts.join(' · ');
}
/** Prefer live combat breakdown rows; otherwise synthesize Base + artifact contribs. */
function buildCompactDefenseSources(kind, combat, actor, masteryRank, passiveExtras = []) {
    const live = kind === 'evade'
        ? formatCompactDefenseSources(combat?.evadeBreakdownRows)
        : formatCompactDefenseSources(combat?.armorBreakdownRows);
    const parts = [];
    if (live)
        parts.push(live);
    else if (kind === 'evade') {
        const base = calculateBaseEvade(masteryRank > 0 ? masteryRank : 0);
        if (base > 0)
            parts.push(`Base ${base}`);
        const bv = buildArtifactBaseValueBreakdown(actor);
        for (const row of bv.rows.evade) {
            if (!row?.value)
                continue;
            const name = compactArtifactName(row.source) || 'Artifact';
            parts.push(`${name} ${row.value > 0 ? `+${row.value}` : String(row.value)}`);
        }
    }
    else {
        if (masteryRank > 0)
            parts.push(`Base ${masteryRank}`);
        const bv = buildArtifactBaseValueBreakdown(actor);
        for (const row of [...bv.rows.armor, ...bv.rows.headArmor, ...bv.rows.minorArmor]) {
            if (!row?.value)
                continue;
            const name = compactArtifactName(row.source) || 'Artifact';
            parts.push(`${name} ${row.value > 0 ? `+${row.value}` : String(row.value)}`);
        }
    }
    for (const row of passiveExtras) {
        if (!row?.value)
            continue;
        parts.push(`${row.label} ${row.value > 0 ? `+${row.value}` : String(row.value)}`);
    }
    return parts.filter(Boolean).join(' · ');
}
/**
 * Always-on Passive Armor / Evade for Quick Play fallback when sheet totals
 * do not yet fold Passives in (`passivesInDefenseTotals`).
 */
function compactAlwaysOnPassiveDefense(items, kind) {
    const rows = [];
    for (const p of items) {
        if (p?.type !== 'power')
            continue;
        if (resolvePowerCategoryFromItem(p) !== 'passive')
            continue;
        const mech = resolvePowerMechanics(p);
        if (!mech)
            continue;
        if (mech.condition || mech.conditionExpr)
            continue;
        const raw = kind === 'evade' ? mech.evade : mech.armor;
        const value = Math.floor(Number(raw) || 0);
        if (!value)
            continue;
        const label = String(p?.name ?? '')
            .replace(/^passive:\s*/i, '')
            .trim() || (kind === 'evade' ? 'Evade' : 'Armor');
        rows.push({ label, value });
    }
    return rows;
}
function compactStoneRows(attrKey, supportByPowerId) {
    const list = STONE_POWERS_BY_ATTRIBUTE[attrKey] ?? [];
    return list.map((power) => {
        const sup = supportByPowerId?.get(String(power.id));
        const supportTier = sup?.tier ?? 0;
        const tiers = stonePowerPaymentTiersForPrint(String(power.id), supportTier).map((g) => ({
            label: g.label,
            tier: g.tier,
            layout: g.layout,
            boxes: g.boxes,
        }));
        return {
            name: power.name,
            firstTier: 1,
            premium: isPremiumStonePower(String(power.id)),
            tiers,
            supported: !!sup,
            supportTier,
            supportSource: sup ? compactArtifactName(sup.source) : '',
        };
    });
}
const HEALTH_TRACK_PENALTY = {
    bruised: '−10%',
    injured: '−20%',
    wounded: '−40%',
    broken: '−50%',
};
function compactTrackBars(bars, names, skipNames = []) {
    const skip = new Set(skipNames.map((n) => n.toLowerCase()));
    return bars
        .filter((b) => !skip.has(String(b?.name ?? '').toLowerCase()))
        .map((b, i) => {
        const max = num(b?.max);
        const current = num(b?.current);
        const name = String(b?.name ?? names[i] ?? `Bar ${i + 1}`);
        const scarred = isHealthBarScarred(b);
        const available = scarred ? 0 : current > 0 ? current : max;
        return {
            name,
            available,
            max,
            scarred,
            penalty: HEALTH_TRACK_PENALTY[name.toLowerCase()] ?? '',
        };
    });
}
/** Same PL curve as Reaction / Active Buff Phasing templates. */
function phasingPublishedMaxCharges(rank) {
    if (rank >= 15)
        return 4;
    if (rank >= 8)
        return 3;
    if (rank >= 4)
        return 2;
    return 0;
}
function readPhasingMechanicsFromPowerItem(p) {
    const sys = p?.system ?? {};
    const rank = num(sys?.level ?? sys?.rank, 1);
    const tid = String(sys?.templateId ?? '').trim();
    const tmpl = tid ? getTemplate(tid) : undefined;
    const catalogRow = tmpl?.levels
        ? tmpl.levels[String(getPowerDefinitionRank(rank, tmpl.levels))]
        : null;
    const bakedRow = sys?.levels?.[String(getPowerDefinitionRank(rank, sys.levels))];
    const ph = catalogRow?.mechanics?.phasing ?? bakedRow?.mechanics?.phasing ?? sys?.mechanics?.phasing;
    return {
        start: num(ph?.combatStart?.charges),
        add: num(ph?.augment?.addCharges),
        reaction: !!ph?.reactionSingleHit,
        rank,
        tid,
    };
}
function readPhasingMechanicsFromArtifactRow(row, artifactLevel) {
    const type = String(row?.type ?? '').toLowerCase();
    const tid = String(row?.powerTemplateId ?? row?.templateId ?? '').trim();
    // Authored rows may only say "Phasing" / "Reaction" without a template id.
    const looksPhasing = !!tid ||
        /phasing|ghost\s*(form|slip|mantle)/i.test(String(row?.name ?? '')) ||
        /phasing/i.test(type);
    if (!looksPhasing)
        return null;
    if (tid) {
        const tmpl = getTemplate(tid);
        const pl = num(row?.level, artifactLevel) || artifactLevel;
        const defRank = tmpl?.levels ? getPowerDefinitionRank(pl, tmpl.levels) : pl;
        const catalogRow = tmpl?.levels
            ? tmpl.levels[String(defRank)]
            : null;
        const ph = catalogRow?.mechanics?.phasing;
        if (ph) {
            return {
                start: num(ph?.combatStart?.charges),
                add: num(ph?.augment?.addCharges),
                reaction: !!ph?.reactionSingleHit,
                rank: num(defRank, pl),
                tid,
            };
        }
        if (/reaction-phasing|phasing/i.test(tid)) {
            return {
                start: 0,
                add: 0,
                reaction: /reaction/i.test(tid) || type.includes('reaction'),
                rank: num(defRank, pl),
                tid,
            };
        }
    }
    if (type.includes('reaction') || /ghost\s*slip|uncanny soul/i.test(String(row?.name ?? ''))) {
        return { start: 0, add: 0, reaction: true, rank: artifactLevel, tid };
    }
    if (type.includes('buff') || /ghost\s*mantle|resting soul/i.test(String(row?.name ?? ''))) {
        return { start: 0, add: 1, reaction: false, rank: artifactLevel, tid };
    }
    if (type.includes('passive') || /ghostform/i.test(String(row?.name ?? ''))) {
        // Fall back to effect text "gain N Phasing charge"
        const m = String(row?.effect ?? '').match(/(\d+)\s*Phasing charge/i);
        const start = m ? Number(m[1]) : 0;
        return { start, add: 0, reaction: false, rank: artifactLevel, tid };
    }
    return null;
}
/**
 * Quick Play Phasing tick boxes = maximum ignore-hit charges available this
 * combat from Passive start charges + Active Buff augments + Reaction Ghost Slip
 * (+ matching Artifact lines). Grows when more sources are present.
 */
function compactPhasingBoxes(items) {
    let startCharges = 0;
    let augmentCharges = 0;
    let reactionCharges = 0;
    let publishedCap = 0;
    const apply = (m) => {
        if (m.start > 0)
            startCharges = Math.max(startCharges, m.start);
        if (m.add > 0)
            augmentCharges += m.add;
        if (m.reaction) {
            reactionCharges += 1;
            publishedCap = Math.max(publishedCap, phasingPublishedMaxCharges(m.rank));
        }
        if (m.tid === 'ab-phasing' || (/phasing/i.test(m.tid) && m.add > 0)) {
            publishedCap = Math.max(publishedCap, phasingPublishedMaxCharges(m.rank));
        }
    };
    for (const p of items) {
        if (p?.type === 'power') {
            apply(readPhasingMechanicsFromPowerItem(p));
            continue;
        }
        if (p?.type !== 'artifact')
            continue;
        if (itemFlag(p, 'artifactActivated') === false)
            continue;
        const sys = p?.system ?? {};
        const level = Math.max(1, Math.min(10, num(sys.currentLevel) || num(sys.level) || 1));
        const rows = visibleAbilityRows(Array.isArray(sys.levelProgression) ? sys.levelProgression : [], level);
        for (const row of rows) {
            const m = readPhasingMechanicsFromArtifactRow(row, level);
            if (m)
                apply(m);
        }
    }
    // Pool from every source; never hide a Reaction contribution. When a
    // Reaction/Buff publishes a higher combat cap, use that as the floor for ticks.
    const fromSources = startCharges + augmentCharges + reactionCharges;
    const max = Math.max(fromSources, publishedCap > 0 && reactionCharges > 0 ? publishedCap : 0);
    if (max <= 0)
        return [];
    return Array.from({ length: max }, (_, i) => ({ n: i + 1 }));
}
function powerRank(p) {
    return Math.max(1, Math.min(16, num(p?.system?.level ?? p?.system?.rank, 1)));
}
function compactPoolBoxes(size) {
    const max = Math.max(0, Math.floor(size));
    if (max <= 0)
        return [];
    return Array.from({ length: max }, (_, i) => ({ n: i + 1 }));
}
/**
 * One shared Quick Play strip for Phasing / Damage Negation / Parry.
 * Only one label is shown (priority: Phasing → Damage Negation → Parry).
 */
function compactDefenseSpecial(items) {
    const phasing = compactPhasingBoxes(items);
    if (phasing.length)
        return { label: 'Phasing', boxes: phasing };
    let negation = 0;
    let parry = 0;
    for (const p of items) {
        if (p?.type !== 'power')
            continue;
        const tid = String(p?.system?.templateId ?? '').trim().toLowerCase();
        const name = String(p?.name ?? '').toLowerCase();
        const rank = powerRank(p);
        const isNegation = tid === 'passive-damage-negation' ||
            (resolvePowerCategoryFromItem(p) === 'passive' && /damage\s*negation/i.test(name));
        const isParry = tid === 'passive-parry' ||
            (resolvePowerCategoryFromItem(p) === 'passive' &&
                /\bparry\b/i.test(name) &&
                !/riposte|reflection|reinforced/i.test(name));
        if (isNegation)
            negation = Math.max(negation, passiveDamageNegationReserveForLevel(rank));
        if (isParry)
            parry = Math.max(parry, passiveParryPoolForLevel(rank));
    }
    if (negation > 0)
        return { label: 'Damage Negation', boxes: compactPoolBoxes(negation) };
    if (parry > 0)
        return { label: 'Parry', boxes: compactPoolBoxes(parry) };
    return null;
}
/**
 * Pack Quick Play power phases into balanced columns.
 * Tall Active lists split across columns so Passive / Buff / Reaction are not
 * left with empty vertical space beside them. Phase headers repeat when a
 * group continues in the next column.
 */
export function packCompactPowerColumns(groups, maxCols = 4) {
    const nonempty = groups.filter((g) => g.items.length > 0);
    if (!nonempty.length)
        return [];
    const total = nonempty.reduce((n, g) => n + g.items.length, 0);
    const colCount = Math.min(maxCols, Math.max(1, Math.ceil(total / 2)));
    const target = Math.ceil(total / colCount);
    const columns = [];
    let bucket = [];
    let filled = 0;
    const seal = () => {
        if (bucket.length)
            columns.push({ groups: bucket });
        bucket = [];
        filled = 0;
    };
    const pushItems = (base, items) => {
        if (!items.length)
            return;
        const last = bucket[bucket.length - 1];
        if (last && last.phase === base.phase) {
            last.items.push(...items);
        }
        else {
            bucket.push({ ...base, items: [...items] });
        }
        filled += items.length;
    };
    for (const g of nonempty) {
        let rest = [...g.items];
        while (rest.length) {
            const onLastCol = columns.length >= colCount - 1;
            if (!onLastCol && filled >= target)
                seal();
            const room = onLastCol ? rest.length : Math.max(1, target - filled);
            const take = rest.splice(0, Math.min(room, rest.length));
            pushItems(g, take);
        }
    }
    seal();
    return columns;
}
/**
 * One-page Quick Play context — same actor data as the full sheet.
 */
export function buildCharacterCompactPrintContext(actor) {
    const system = actor?.system ?? {};
    const masteryRank = num(system?.mastery?.rank);
    const combat = system?.combat ?? {};
    const allItems = actorItemList(actor);
    const echoKey = String(system?.echo?.key ?? '').trim();
    const echoDef = getEcho(echoKey);
    const echoName = echoDef?.name || missingMark(system?.bio?.echo || echoKey);
    const healthBars = compactTrackBars(Array.isArray(system?.health?.bars) ? system.health.bars : [], ['Healthy', 'Bruised', 'Injured', 'Wounded', 'Broken'], ['Incapacitated']);
    const stressFallback = ['Healthy', 'Stressed', 'Not Well', 'Breaking'];
    const stressBars = compactTrackBars(Array.isArray(system?.stress?.bars) ? system.stress.bars : [], stressFallback);
    const initMr = num(combat?.initiativeMasteryRank, masteryRank);
    const initD8Mech = num(combat?.initiativeD8FromMechanics);
    const initDiceCount = Math.max(0, (initMr > 0 ? initMr : masteryRank) + initD8Mech);
    const initiative = initDiceCount > 0 ? `${initDiceCount}d8` : '[CHECK]';
    const colorlessCost = colorlessStoneInitiativeCost(initMr > 0 ? initMr : masteryRank || 2);
    const faithCurrent = num(system?.faithFractures?.current);
    const faithMax = num(system?.faithFractures?.maximum, faithCurrent);
    const tempHp = num(system?.health?.tempHP);
    const minorExpressionTiles = (Array.isArray(system?.minorExpressions) ? system.minorExpressions : [])
        .map((rawId) => {
        const def = getMinorExpressionDefinition(String(rawId ?? '').trim());
        if (!def)
            return null;
        const attrVal = num(system?.attributes?.[def.attribute]?.value);
        return {
            name: def.name,
            phase: 'Minor Expression',
            phaseClass: 'Minor',
            attr: cap(def.attribute),
            effect: compactPlayText(tierBodyForExpression(def, attrVal)),
        };
    })
        .filter(Boolean);
    const defenseSpecial = compactDefenseSpecial(allItems);
    const phasingBoxes = defenseSpecial?.label === 'Phasing' ? defenseSpecial.boxes : [];
    const defenseSpecialBoxes = defenseSpecial?.boxes ?? [];
    const defenseSpecialLabel = defenseSpecial?.label ?? '';
    const hasDefenseSpecial = defenseSpecialBoxes.length > 0;
    const stoneStatus = getArtifactStoneFunctionStatus(actor);
    const supportByPowerId = new Map();
    for (const s of stoneStatus.supports ?? []) {
        if (!s?.stonePowerId)
            continue;
        const powerId = String(s.stonePowerId);
        supportByPowerId.set(powerId, {
            tier: effectiveStoneSupportPrefillTier(powerId, num(s.value)),
            source: String(s.source ?? ''),
        });
    }
    const attributeModules = ATTR_ORDER.map((key) => {
        const value = num(system?.attributes?.[key]?.value);
        const max = num(system?.stonePools?.[key]?.max, Math.floor(value / 8));
        const current = num(system?.stonePools?.[key]?.current, max);
        const ready = Math.max(0, Math.min(max, current));
        return {
            key,
            label: cap(key),
            value,
            stoneMax: max,
            stoneReady: ready,
            hasStones: max > 0,
            stones: Array.from({ length: max }, (_, i) => ({ ready: i < ready })),
            powers: compactStoneRows(key, supportByPowerId),
        };
    });
    const generalStones = {
        key: 'generic',
        label: 'General',
        powers: compactStoneRows('generic', supportByPowerId),
    };
    const weaponSetTiles = buildCompactWeaponSetTiles(actor);
    const powerItems = allItems.filter((i) => i?.type === 'power');
    const powers = {
        Active: [],
        'Active Buff': [],
        Reaction: [],
        Passive: [],
    };
    for (const p of powerItems) {
        const sys = p?.system ?? {};
        const category = resolvePowerCategoryFromItem(p);
        const rank = num(sys?.level ?? sys?.rank, 1);
        const phase = powerPhaseLabel(category);
        if (!phase || !powers[phase])
            continue;
        const slot = category === 'activeBuff' ? 'activeBuff' : category === 'reaction' ? 'reaction' : 'active';
        const preview = buildPrintCombatPreview(actor, p, allItems, slot);
        powers[phase].push({
            phase,
            phaseClass: phaseCssClass(phase),
            name: prettyPowerName(p, rank).replace(/^(Passive|Active Buff|Reaction|Active|Movement):\s*/i, ''),
            rank,
            attack: preview?.showAttack && preview.attackLabel ? String(preview.attackLabel) : '',
            damage: preview?.showDamage && preview.damage ? String(preview.damage) : '',
            damageLines: [],
            effect: compactPlayText(powerEffectForRank(sys, rank)),
        });
    }
    // Artifact-granted powers fold into POWERS with a source label — no separate
    // Artifacts inventory block on Quick Play.
    for (const a of allItems.filter((i) => i?.type === 'artifact')) {
        if (itemFlag(a, 'artifactActivated') === false)
            continue;
        const sys = a?.system ?? {};
        const level = Math.max(1, Math.min(10, num(sys.currentLevel) || num(sys.level) || 1));
        const source = compactArtifactName(a?.name) || missingMark(a?.name);
        const rows = visibleAbilityRows(Array.isArray(sys.levelProgression) ? sys.levelProgression : [], level);
        for (const row of rows) {
            const type = String(row?.type ?? '').trim();
            const phase = compactPhaseForArtifactRow(type);
            if (!phase || !powers[phase])
                continue;
            const slot = phase === 'Active Buff' ? 'activeBuff' : phase === 'Reaction' ? 'reaction' : 'active';
            const preview = buildPrintCombatPreviewForArtifactRow(actor, row, allItems, slot);
            powers[phase].push({
                phase,
                phaseClass: phaseCssClass(phase),
                name: String(row?.name ?? '').trim() || '[CHECK]',
                rank: 1,
                hideRank: true,
                source,
                attack: preview?.showAttack && preview.attackLabel ? String(preview.attackLabel) : '',
                damage: preview?.showDamage && preview.damage ? String(preview.damage) : '',
                damageLines: [],
                effect: compactPlayText(row?.effect),
            });
        }
    }
    const powerGroups = ['Active', 'Active Buff', 'Passive', 'Reaction']
        .map((phase) => ({ phase, items: powers[phase] ?? [] }))
        .filter((g) => g.items.length > 0);
    const powerColumns = packCompactPowerColumns(powerGroups);
    const passiveEvadeRows = combat?.passivesInDefenseTotals
        ? []
        : compactAlwaysOnPassiveDefense(allItems, 'evade');
    const passiveArmorRows = combat?.passivesInDefenseTotals
        ? []
        : compactAlwaysOnPassiveDefense(allItems, 'armor');
    const passiveEvadeBonus = passiveEvadeRows.reduce((s, r) => s + r.value, 0);
    const passiveArmorBonus = passiveArmorRows.reduce((s, r) => s + r.value, 0);
    const evadeSources = buildCompactDefenseSources('evade', combat, actor, masteryRank, passiveEvadeRows);
    const armorSources = buildCompactDefenseSources('armor', combat, actor, masteryRank, passiveArmorRows);
    const rawImg = String(actor?.img ?? '').trim();
    const portraitSrc = rawImg.replace(/\/Players\/Alaris\.png$/i, '/Players/Alaris/Alaris.png');
    const portrait = absImg(portraitSrc);
    const evadeBase = combat?.evadeTotal != null ? num(combat.evadeTotal) : null;
    const armorBase = combat?.armorTotal != null ? num(combat.armorTotal) : null;
    return {
        name: missingMark(actor?.name, '[CHECK]'),
        echoName,
        masteryRank: masteryRank > 0 ? masteryRank : '[CHECK]',
        portrait,
        hasPortrait: !!portrait,
        movement: num(combat?.speed) > 0 ? `${num(combat.speed)} m` : '[CHECK]',
        evade: evadeBase != null ? evadeBase + passiveEvadeBonus : '[CHECK]',
        armor: armorBase != null ? armorBase + passiveArmorBonus : '[CHECK]',
        evadeSources,
        armorSources,
        hasEvadeSources: !!evadeSources,
        hasArmorSources: !!armorSources,
        initiative,
        faithFractures: `${faithMax > 0 || faithCurrent > 0 ? faithCurrent : 0} / ${faithMax > 0 ? faithMax : 8}`,
        hasFaithFractures: faithMax > 0 || faithCurrent > 0,
        tempHp,
        colorlessCost: colorlessCost > 0 ? colorlessCost : 8,
        colorlessBoxes: Array.from({ length: 4 }, (_, i) => i + 1),
        defenseSpecialLabel,
        defenseSpecialBoxes,
        hasDefenseSpecial,
        phasingBoxes,
        hasPhasing: hasDefenseSpecial && defenseSpecialLabel === 'Phasing',
        ...buildPrintSpecializations(system),
        ...buildPrintEchoImprints(system),
        minorExpressionTiles,
        hasMinorExpressions: minorExpressionTiles.length > 0,
        healthBars,
        hasHealth: healthBars.length > 0,
        stressBars,
        hasStress: stressBars.length > 0,
        attributeModules,
        generalStones,
        weaponSetTiles,
        hasWeaponSets: weaponSetTiles.length > 0,
        powerGroups,
        powerColumns,
        hasPowerArea: powerGroups.length > 0,
    };
}
/**
 * Render the printable sheet for `actor` and open it in a new window that
 * triggers the browser print dialog (save as PDF).
 */
export function characterPrintBodyClass(options = {}) {
    const compact = options.layout === 'compact';
    const blank = !!options.blank && !compact;
    const dark = compact || (!blank && options.theme === 'dark');
    return [
        'mastery-print',
        compact ? 'is-compact' : '',
        dark ? 'is-dark' : 'is-light',
        blank ? 'is-blank' : '',
    ]
        .filter(Boolean)
        .join(' ');
}
/** Empty fillable table sheet (light theme) for hand use. */
export function buildBlankCharacterPrintContext() {
    const attrKeys = ['might', 'agility', 'vitality', 'intellect', 'resolve', 'influence', 'wits'];
    const healthNames = [
        { name: 'Healthy', penalty: 0, penaltyLabel: 'No penalty' },
        { name: 'Bruised', penalty: -1, penaltyLabel: '−10% pool' },
        { name: 'Injured', penalty: -2, penaltyLabel: '−20% pool' },
        { name: 'Wounded', penalty: -4, penaltyLabel: '−40% pool' },
        { name: 'Broken', penalty: -5, penaltyLabel: '−50% pool' },
    ];
    const blankPips = Array.from({ length: SPECIALIZATION_MAX_RANK }, () => ({ filled: false }));
    const blankSpecRows = Array.from({ length: PRINT_SPEC_MIN_ROWS }, (_, i) => i + 1);
    const blankAbilities = attrKeys.map((key) => ({
        key,
        label: key.charAt(0).toUpperCase() + key.slice(1),
        value: '',
        poolTiers: [
            { label: '75%', pool: '' },
            { label: '50%', pool: '' },
            { label: '25%', pool: '' },
        ],
    }));
    const blankPools = attrKeys.map((key) => ({
        key,
        label: key.charAt(0).toUpperCase() + key.slice(1),
        value: '',
        max: 0,
        generation: 0,
        slots: [],
    }));
    const stonePowerGroups = STONE_GROUPS.map(({ key, label }) => ({
        key,
        label,
        isGeneral: key === 'generic',
        freeStones: 0,
        slots: [],
        boosts: [],
        powers: Array.from({ length: 4 }, () => ({
            name: '',
            category: '',
            categoryUpper: '',
            summary: '',
            effect: '',
            oncePerCombat: false,
            premium: false,
            supported: false,
            tier: 0,
            source: '',
            supportLabel: '',
            tiers: [],
            paymentTiers: ['t1', 't2', 't3', 't4'].map((layout, i) => ({
                label: `T${i + 1}`,
                tier: i + 1,
                layout,
                count: layout === 't1' ? 1 : layout === 't2' ? 2 : layout === 't3' ? 4 : 8,
                boxes: Array.from({ length: layout === 't1' ? 1 : layout === 't2' ? 2 : layout === 't3' ? 4 : 8 }, () => ({ filled: false })),
            })),
        })),
    }));
    return {
        name: '',
        player: '',
        echo: '',
        masteryRank: '',
        specialRecovery: '',
        faithFractures: { current: '', maximum: '' },
        rerollPoints: { current: '', maximum: '', boxes: Array.from({ length: 8 }, () => ({ state: 'available' })) },
        abilities: blankAbilities,
        stonePools: blankPools,
        defense: {},
        coreCombat: {
            attack: '',
            damage: '',
            weaponDamage: '',
            evade: '',
            armor: '',
            movement: '',
            damageNegation: '',
            damageReduction: '',
            parry: '',
        },
        stoneDashboard: {
            regeneration: '',
            initiative: '',
            iniStoneCost: '',
            colorlessBoxes: Array.from({ length: 6 }, (_, i) => i + 1),
            pools: blankPools,
            exhaustedSlots: Array.from({ length: 8 }, (_, i) => i + 1),
            powerGroups: stonePowerGroups,
            hasStonePowers: true,
        },
        healthBars: healthNames.map((h) => ({
            name: h.name,
            max: '',
            current: '',
            scarred: false,
            penalty: h.penalty,
            penaltyLabel: h.penaltyLabel,
        })),
        incapacitated: false,
        tempHP: '',
        stressBars: [],
        stressBreakdown: { name: 'Breakdown', max: 1 },
        stress: { current: '', maximum: '' },
        artifactWeapons: [],
        hasArtifactWeapons: false,
        martialPowers: [],
        passivePowerCards: [],
        battle: {
            movement: [
                { name: 'Move', effect: '', phase: 'Movement', baseline: true },
                { name: 'Weapon Swap', effect: '', phase: 'Movement', baseline: true },
            ],
            active: [],
            activeBuffs: [],
            reactions: [
                {
                    name: 'Dive for Cover',
                    effect: '',
                    phase: 'Reaction',
                    baseline: true,
                    hideRank: true,
                    battleCompact: true,
                    battleFootnote: 'Basic Reaction — leave an AoE completely to avoid the hit.',
                    damageRoll: 'Move — m',
                    rollLabel: 'Effect',
                },
            ],
            passives: [],
            hasActive: false,
            hasBuffs: false,
            hasReactions: true,
            hasPassives: false,
            includeStandardManeuvers: true,
            showBasicAttack: false,
            activeBuffRoundBoxes: [1, 2],
            activeBuffDuration: 2,
        },
        combatSensesDisplay: { senses: [], hasSenses: false },
        disadvantages: [],
        disadvantagePoints: 0,
        rerollBoxes: Array.from({ length: 8 }, () => true),
        specializationGroups: [
            {
                key: 'professions',
                label: 'Professions',
                specs: [],
            },
        ],
        singleProfessionGroup: true,
        perceptionSpecialization: {
            name: 'Perception',
            scope: 'Notice, search, and read the scene',
            rank: '',
            raises: '',
            pips: blankPips,
            gifted: true,
        },
        specializationCount: 0,
        specializationBlankRows: blankSpecRows,
        hasSpecializations: false,
        showEchoImprints: false,
        echoImprints: [],
        echoImprintSlots: 0,
        echoImprintBlankRows: Array.from({ length: 3 }, (_, i) => i + 1),
        languages: [{ key: 'common', name: 'Common Tongue', isCommon: true }],
        languageBlankRows: [1, 2],
        schticks: [],
        schtickBlankRows: [1, 2],
        minorExpressions: [],
        hasMinorExpressions: false,
        minorExpressionUseBoxes: [],
        familiars: [],
        hasFamiliars: false,
        pageTotal: 3,
        includeModules: false,
        portrait: '',
        hasPortrait: false,
        lifetimeProgression: {
            lifetimeLabel: '',
            unknown: true,
            lineSlots: 2,
            rows: [Array.from({ length: 10 }, () => ({ assigned: false, abbrev: '', label: '' }))],
        },
        weaponSetTiles: [
            { index: 1, active: true, title: 'SET 1 —', kindLabel: 'Melee', body: '', meta: '', specials: '' },
            { index: 2, active: false, title: 'SET 2 —', kindLabel: 'Ranged', body: '', meta: '', specials: '' },
        ],
        hasWeaponSets: true,
        gear: [],
        equipment: {
            cols: 24,
            rows: 9,
            cells: [],
            slots: [],
            hasItems: false,
            loadZone: 'normal',
            loadZoneLabel: 'Normal',
            loadZoneNote: 'Movement unmodified',
        },
        consumableSlots: [],
        technical: {
            stonePowerGroups,
            hasStonePowers: true,
            iniStoneCost: '',
            colorlessBoxes: Array.from({ length: 10 }, (_, i) => i + 1),
        },
        blank: true,
    };
}
export async function openCharacterPrintSheet(actor, options = {}) {
    if (!actor || actor.type !== 'character') {
        ui?.notifications?.warn('Druck-Export ist nur für Charaktere verfügbar.');
        return;
    }
    const compact = options.layout === 'compact';
    const blank = !!options.blank && !compact;
    let body = '';
    try {
        const context = blank
            ? buildBlankCharacterPrintContext()
            : compact
                ? buildCharacterCompactPrintContext(actor)
                : buildCharacterPrintContext(actor, {
                    includeStandardManeuvers: options.includeStandardManeuvers !== false,
                    showBasicAttack: options.showBasicAttack === true,
                    includeModules: options.includeModules === true,
                });
        const template = compact ? PRINT_TEMPLATE_COMPACT : PRINT_TEMPLATE;
        body = await foundry.applications.handlebars.renderTemplate(template, context);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('Mastery System | Failed to build character print sheet', message, error);
        ui?.notifications?.error('Charakterbogen konnte nicht erstellt werden.');
        return;
    }
    const win = window.open('', '_blank', 'width=900,height=1200');
    if (!win) {
        ui?.notifications?.warn('Druckfenster wurde blockiert. Bitte Pop-ups für Foundry erlauben.');
        return;
    }
    // Cache-bust the stylesheet with the system version so CSS changes (e.g. the
    // landscape Battle Cheat page) are never served stale from the print window.
    const cssVersion = String(game?.system?.version ?? Date.now());
    const cssHref = `${routed(PRINT_CSS)}?v=${encodeURIComponent(cssVersion)}`;
    const title = blank ? 'DF Character Sheet Blank' : String(actor?.name ?? 'Character');
    const bodyClass = characterPrintBodyClass({
        ...options,
        blank,
        theme: blank ? options.theme ?? 'light' : options.theme,
    });
    const suggestedPdf = blank ? 'DF_Character_Sheet_Blank.pdf' : '';
    const doc = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <link rel="stylesheet" href="${cssHref}" />
</head>
<body class="${bodyClass}">
${body}
<script>
  window.addEventListener('load', function () {
    setTimeout(function () {
      window.focus();
      ${suggestedPdf ? `try { document.title = ${JSON.stringify(suggestedPdf.replace(/\.pdf$/i, ''))}; } catch (e) {}` : ''}
      window.print();
    }, 350);
  });
</script>
</body>
</html>`;
    win.document.open();
    win.document.write(doc);
    win.document.close();
}
//# sourceMappingURL=character-print.js.map