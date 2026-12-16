/**
 * Dropdown option lists for the artifact node editor (weapon catalog + special effects + powers).
 */
import { WEAPONS, WEAPON_PROPERTIES } from './weapons.js';
import { ALL_SPECIAL_EFFECTS, getEffect, getEffectBaseName, getEffectById, parseEffectString } from './special-effects.js';
import { ALL_POWER_TEMPLATES } from './powers/index.js';
function slugFromKey(key) {
    return key.trim().toLowerCase().replace(/\s+/g, '-');
}
function addEffectToMap(map, id, label, hasValue) {
    if (!id)
        return;
    if (!map.has(id)) {
        map.set(id, { id, label, hasValue });
    }
}
function addWeaponTableSpecials(map) {
    for (const w of WEAPONS) {
        const sp = w.special?.trim();
        if (!sp || sp === '—')
            continue;
        for (const part of sp.split(',')) {
            const piece = part.trim();
            if (!piece)
                continue;
            const ref = parseEffectString(piece);
            if (ref) {
                const ef = getEffectById(ref.specialId);
                if (ef) {
                    addEffectToMap(map, ef.id, getEffectBaseName(ef.name), ef.hasValue);
                }
            }
            else {
                const m = piece.match(/^([^(]+)/);
                if (m) {
                    const ef = getEffect(m[1].trim());
                    if (ef) {
                        addEffectToMap(map, ef.id, getEffectBaseName(ef.name), ef.hasValue);
                    }
                }
            }
        }
    }
}
function collectSpecialKeysFromPowerLevel(row, map) {
    if (!row)
        return;
    if (Array.isArray(row.specials)) {
        for (const s of row.specials) {
            const key = s?.key != null ? String(s.key).trim() : '';
            if (!key)
                continue;
            const ef = getEffect(key);
            if (ef) {
                addEffectToMap(map, ef.id, getEffectBaseName(ef.name), ef.hasValue);
            }
            else {
                const id = slugFromKey(key);
                addEffectToMap(map, id, key, true);
            }
        }
    }
    if (typeof row.special === 'string' && row.special.trim()) {
        for (const part of row.special.split(',')) {
            const piece = part.trim();
            if (!piece)
                continue;
            const ref = parseEffectString(piece);
            if (ref) {
                const ef = getEffectById(ref.specialId);
                if (ef) {
                    addEffectToMap(map, ef.id, getEffectBaseName(ef.name), ef.hasValue);
                }
            }
        }
    }
}
function collectFromMasteryPower(power, map) {
    const levels = power?.levels;
    if (!levels)
        return;
    if (typeof levels === 'object' && !Array.isArray(levels)) {
        for (const row of Object.values(levels)) {
            collectSpecialKeysFromPowerLevel(row, map);
        }
    }
    else if (Array.isArray(levels)) {
        for (const row of levels) {
            collectSpecialKeysFromPowerLevel(row, map);
        }
    }
}
/**
 * All special IDs for artifact weapon rows: rulebook effects, weapon table, every mastery power definition.
 */
export function getArtifactSpecialSelectOptions() {
    const map = new Map();
    for (const e of ALL_SPECIAL_EFFECTS) {
        map.set(e.id, { id: e.id, label: getEffectBaseName(e.name), hasValue: e.hasValue });
    }
    addWeaponTableSpecials(map);
    for (const tpl of ALL_POWER_TEMPLATES) {
        collectFromMasteryPower(tpl, map);
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
}
/**
 * Power catalog options for the Level Progression picker, grouped by category
 * (Active, Reaction, Active Buff, Movement, Passive). The `id` is the catalog
 * `templateId`; the label is the human-readable template name.
 */
export function getArtifactPowerCatalogOptions() {
    const byCategory = new Map();
    for (const tpl of ALL_POWER_TEMPLATES) {
        const id = String(tpl.templateId || '').trim();
        if (!id)
            continue;
        const label = String(tpl.templateName || id).trim();
        const category = String(tpl.category || 'Other').trim();
        if (!byCategory.has(category))
            byCategory.set(category, []);
        byCategory.get(category).push({ id, label });
    }
    const groups = [];
    for (const [category, options] of byCategory) {
        options.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
        groups.push({ category, options });
    }
    groups.sort((a, b) => a.category.localeCompare(b.category, undefined, { sensitivity: 'base' }));
    return groups;
}
/**
 * Free Trait: every weapon artifact may pick exactly ONE of these weapon
 * properties for free, on top of the base type's innate abilities. The list is
 * rules-vetted: Spell Focus is excluded (too strong), pure drawbacks (Heavy,
 * Load) and delivery modes (Ranged, Thrown, Set) are not pickable here.
 * Artifact **Thrown (X m)** + **Returning** are authored on `artifactWeapon.innateAbilities`
 * (see `effectiveArtifactThrownRange` in `artifact-rules.ts`), not via Free Trait.
 */
export const ARTIFACT_FREE_TRAIT_OPTIONS = [
    'Finesse',
    'Light',
    'Versatile',
    'Reach (+1 m)',
    'Balanced',
    'Defensive',
];
/** Hard To-Hit attribute on a weapon artifact. Empty / `default` = infer as usual. */
export const ARTIFACT_ATTACK_ATTRIBUTE_KEYS = [
    'might',
    'agility',
    'vitality',
    'intellect',
    'resolve',
    'influence',
    'wits',
];
export const ARTIFACT_ATTACK_ATTRIBUTE_OPTIONS = [
    { key: 'default', label: 'Default' },
    { key: 'might', label: 'Might' },
    { key: 'agility', label: 'Agility' },
    { key: 'vitality', label: 'Vitality' },
    { key: 'intellect', label: 'Intellect' },
    { key: 'resolve', label: 'Resolve' },
    { key: 'influence', label: 'Influence' },
    { key: 'wits', label: 'Wits' },
];
export function normalizeArtifactAttackAttribute(raw) {
    const v = String(raw ?? '').trim().toLowerCase();
    if (!v || v === 'default')
        return null;
    return ARTIFACT_ATTACK_ATTRIBUTE_KEYS.includes(v)
        ? v
        : null;
}
/** Innate lines: catalog table + all keys from WEAPON_PROPERTIES. */
export function getArtifactWeaponInnateOptions() {
    const set = new Set();
    for (const key of Object.keys(WEAPON_PROPERTIES)) {
        set.add(key);
    }
    for (const w of WEAPONS) {
        for (const a of w.innateAbilities || []) {
            const s = String(a).trim();
            if (s)
                set.add(s);
        }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
}
/** Damage dice presets (matches former artifact builder). */
export function getArtifactWeaponDamagePresets() {
    return [
        { value: '1d8', label: '1d8' },
        { value: '2d8', label: '2d8' },
        { value: '3d8', label: '3d8' },
        { value: '4d8', label: '4d8' },
        { value: '6d8', label: '6d8' },
        { value: '8d8', label: '8d8' },
    ];
}
/** Artifact tree node editor: 1d8 … 8d8 only. */
export function getArtifactTreeWeaponDamagePresets() {
    return Array.from({ length: 8 }, (_, i) => {
        const n = i + 1;
        const v = `${n}d8`;
        return { value: v, label: v };
    });
}
/**
 * Accessory slots aligned with the canonical 7-slot character sheet
 * equipment vocabulary (non-weapon/armor/shield).
 */
export const ARTIFACT_GEAR_SLOT_OPTIONS = [
    { value: 'head', label: 'Head' },
    { value: 'amulet', label: 'Amulet' },
    { value: 'ring', label: 'Ring' },
    { value: 'feet', label: 'Feet' },
];
//# sourceMappingURL=artifact-node-options.js.map