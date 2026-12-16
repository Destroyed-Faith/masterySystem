/**
 * Echo Artifact Tree Builder (pure)
 *
 * Turns an `EchoArtifactDefinition` (see `src/utils/echo-artifacts.ts`) into a
 * full Artifact Builder *tree*: one Folder + ten linked `artifact` node items
 * (Level 1 .. Level 10), exactly the shape the Node Editor / Artifact Builder
 * produce. Nodes are linked through the stable custom `nodeId` flags
 * (`parentIds` / `childIds`), NOT document `_id`, so a generated tree survives
 * compendium import and duplication intact.
 *
 * This module is **pure**: no Foundry globals, no `game`, no DOM, no random.
 * Node ids are deterministic (`<key>-l<level>`) so repeated builds — at runtime
 * seeding and at pack-compile time (plain Node) — produce identical, stable
 * trees. That is exactly what lets the world library and the shipped pack stay
 * in sync with zero drift.
 */
import { ECHO_ARTIFACTS, buildEchoStoneFunction, buildEchoProgressionPicks, } from '../utils/echo-artifacts.js';
import { GENERAL_ARTIFACTS } from '../utils/general-artifacts.js';
import { specialRefsFromBaseValueRows } from '../utils/weapon-specials.js';
import { artifactArmorBonusForLevel, artifactArmorEvadeForLevel, feetEvadeForLevel, minorArmorForLevel, weaponDamageForLevel, spellFocusForLevel, } from '../utils/artifact-base-derive.js';
import { getArmorDefinitionForType } from '../utils/equipment.js';
import { effectiveArtifactThrownRange } from '../utils/artifact-rules.js';
import { resolveFullLevelProgression, visibleAbilityRows, } from '../utils/artifact-visible-abilities.js';
import { getMinorMovementBaselineB, getPaperdollSlotsForArtifact, } from '../utils/artifact-rules.js';
import { getEchoArtifactAltIcon, getEchoArtifactIcon } from '../utils/item-icons.js';
import { getTemplate } from '../utils/powers/templates/index.js';
/**
 * Content version of the generated trees. Bump this whenever the generator's
 * output (base values, powers, slot/profile, etc.) changes so the world seeder
 * can detect stale library copies and refresh them in place.
 */
/** Bumped 2026-11-04 Batch 9I: Moonlight Shadow → Sundered Aura; Special Aura ×1 tables. */
export const ECHO_ARTIFACT_SEED_VERSION = 63;
const ARTIFACT_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ALL_POWER_LEVEL_KEYS = [
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16',
];
// ---------------------------------------------------------------------------
// Per-level Base Value tables (exact, per the Player's Guide / Artefacts.md)
// ---------------------------------------------------------------------------
/** Two-handed weapon damage — 4d8 base + 1d8 per level (5d8 L1 … 14d8 L10). */
function twoHandedEchoDamageForLevel(level) {
    return weaponDamageForLevel(level, 'twoHandedWeapon');
}
/** Dragon Claws printed damage table — 4d8 L1 … 16d8 L10 (PG "Claw / Tail Base"). */
const DRAGON_CLAWS_DAMAGE_TABLE = [4, 5, 6, 8, 9, 10, 12, 14, 15, 16];
function dragonClawsDamageForLevel(level) {
    return `${DRAGON_CLAWS_DAMAGE_TABLE[clampLevel(level) - 1]}d8`;
}
/** Dragon Claws Penetration — (2) L4–6, (4) L7–9, (6) L10. */
const DRAGON_CLAWS_PENETRATION_TABLE = [0, 0, 0, 2, 2, 2, 4, 4, 4, 6];
function dragonClawsPenetrationForLevel(level) {
    return DRAGON_CLAWS_PENETRATION_TABLE[clampLevel(level) - 1];
}
/** Dragon Claws Precision — (1) L7–9, (2) L10. */
const DRAGON_CLAWS_PRECISION_TABLE = [0, 0, 0, 0, 0, 0, 1, 1, 1, 2];
function dragonClawsPrecisionForLevel(level) {
    return DRAGON_CLAWS_PRECISION_TABLE[clampLevel(level) - 1];
}
/** Stonebound Soles Tunneling — +1 m L4-5, +2 m L6-7, +3 m L8-9, +4 m L10. */
function tunnelingMetersForLevel(level) {
    const l = clampLevel(level);
    if (l < 4)
        return 0;
    if (l >= 10)
        return 4;
    return Math.ceil((l - 2) / 2);
}
/** Value-based Weapon Special rank by Artifact level breakpoints (L1/L4/L7/L10). */
function weaponSpecialRankForLevel(table, level) {
    const l = clampLevel(level);
    if (l >= 10)
        return table[3];
    if (l >= 7)
        return table[2];
    if (l >= 4)
        return table[1];
    return table[0];
}
function clampLevel(level) {
    return Math.max(1, Math.min(10, Math.floor(Number(level) || 1)));
}
/** Scent of Blood tier — Detect L4, Locate L7, Identify L10. */
// --- General-artifact per-level tables (Artifact Examples, Player's Guide) ---
/** One-handed weapon damage — 3d8 at Level 1, then +1d8 per level (3d8 … 12d8). */
function oneHandedGeneralDamageForLevel(level) {
    return weaponDamageForLevel(level, 'oneHandedWeapon');
}
/** Staff of the Dark Spell Focus Bonus — one-handed: 1:1 weapon damage (+3d8 L1 … +12d8 L10). */
function staffSpellFocusBonusForLevel(level) {
    return spellFocusForLevel(level, 'oneHandedWeapon');
}
/** Staff of the Dark Hex rank — Hex(2) L4-5, Hex(3) L6-7, Hex(4) L8-9, Hex(5) L10. */
function hexRankForLevel(level) {
    const l = clampLevel(level);
    if (l >= 10)
        return 5;
    if (l >= 8)
        return 4;
    if (l >= 6)
        return 3;
    return 2;
}
/** Starfallen Forceshield Shield Value — Medium Shield +4, +1 Armor per Artifact Level. */
function starfallenShieldValueForLevel(level) {
    return clampLevel(level) + 4;
}
/** Heart of Winter Shield Armor — +5 (L1) … +14 (L10); includes Medium Shield +4. */
function heartOfWinterShieldArmorForLevel(level) {
    return clampLevel(level) + 4;
}
/** Heartseeker artifact Precision bonus — 0 (L1–3), 2/3/4 from L4/L7/L10 (stacks on crossbow Precision(4)). */
function heartseekerPrecisionBonusForLevel(level) {
    return weaponSpecialRankForLevel([0, 2, 3, 4], level);
}
/** Falcon Wide Brim Evade — +1 (L1–2), +2 (L3–4), … +5 (L9–10). */
function falconWideBrimEvadeForLevel(level) {
    return Math.ceil(clampLevel(level) / 2);
}
/** Predator Sense label unlocks at L4. */
function falconPredatorSenseForLevel(level) {
    return clampLevel(level) >= 4 ? 'Predator Sense' : '';
}
/** Frostbound Returning Axe — Handaxe innate Thrown 16 m; Slow from BV B at L4+. */
const FROSTBOUND_HANDAXE_THROWN_M = 16;
const FROSTBOUND_SLOW_BY_LEVEL = [2, 2, 2, 4, 4, 4, 6]; // L4 … L10
function frostboundThrownMetersForLevel(level) {
    return effectiveArtifactThrownRange(FROSTBOUND_HANDAXE_THROWN_M, level);
}
function frostboundSlowForLevel(level) {
    const l = clampLevel(level);
    if (l < 4)
        return 0;
    return FROSTBOUND_SLOW_BY_LEVEL[l - 4] ?? 0;
}
/** Lor-Keth's Staff Base — 4d8 L1 … 12d8 L9, 14d8 L10 (Artifacts.md "Staff Base"). */
function lorKethStaffDamageForLevel(level) {
    return unboundGuideDamageForLevel(level);
}
/** Unbound weapon / bite / staff / scourge — 4d8 L1 … 12d8 L9, 14d8 L10. */
function unboundGuideDamageForLevel(level) {
    const l = clampLevel(level);
    return `${l >= 10 ? 14 : l + 3}d8`;
}
/** Witch Tradition Special — 2 at L4–5, 3 at L6–7, 4 at L8–9, 5 at L10. */
function witchTraditionSpecialForLevel(level) {
    const l = clampLevel(level);
    if (l >= 10)
        return 5;
    if (l >= 8)
        return 4;
    if (l >= 6)
        return 3;
    return 2;
}
/** Hunter's Scourge extra Reach beyond the Whip's +1 m. */
function huntersScourgeExtraReachForLevel(level) {
    const l = clampLevel(level);
    if (l < 4)
        return '';
    if (l >= 10)
        return '+4 m';
    if (l >= 8)
        return '+3 m';
    if (l >= 6)
        return '+2 m';
    return '+1 m';
}
const BODY_ARMOR_CLASS_NOTE = {
    light: 'Light Armor Artifact: one slot-A Base Value — Armor or Evade (+1/level). No Initiative or Physical Skill penalty.',
    medium: 'Medium Armor Artifact: slot-A Base Value is always Armor (+1/level). Keeps −2 Evade, −4 Initiative and −1d8 Physical Skills.',
    heavy: 'Heavy Armor Artifact: slot-A Base Value is always Armor (+1/level). Keeps −4 Evade, −8 Initiative and −2d8 Physical Skills.',
    veil: 'Veil Artifact: one slot-A Base Value — Armor or Evade (+1/level). 0 Armor / +4 Evade chassis, no penalties.',
};
const BODY_ARMOR_LABEL = {
    light: 'Light Armor',
    medium: 'Medium Armor',
    heavy: 'Heavy Armor',
    veil: 'Veil',
};
/** Canonical Body Armor Base Value — exactly one of Armor or Evade on slot A. */
function bodyArmorBaseValueSpecs(weight, path, opts) {
    if (path === 'armor') {
        return [
            {
                slot: 'a',
                type: 'bodyArmor',
                label: opts?.armorLabel || BODY_ARMOR_LABEL[weight],
                armorWeightClass: weight,
                unlock: 1,
                valueAt: (l) => artifactArmorBonusForLevel(weight, l),
                note: BODY_ARMOR_CLASS_NOTE[weight],
            },
        ];
    }
    return [
        {
            slot: 'a',
            type: 'evade',
            label: opts?.evadeLabel || 'Evade',
            armorWeightClass: weight,
            unlock: 1,
            valueAt: (l) => artifactArmorEvadeForLevel(weight, l),
            note: BODY_ARMOR_CLASS_NOTE[weight],
        },
    ];
}
/**
 * Per-echo-artifact Base Value tables. The numbers are the system's canonical
 * baselines (see `artifact-base-derive.ts` / Artefacts.md). Echo body armor
 * stores the artifact bonus only; mundane Light/Medium/Heavy base is added at runtime.
 * Every Artifact Body Armor also stores Final Evade as a second slot-A Base Value.
 */
/** Exported for alignment tests / audits — exact per-level Base Value tables. */
export const BASE_VALUE_TABLES = {
    // PG "Stonebound Soles Base": A = Armor (+1 L1 … +5 L9-10), B = Tunneling
    // (+1 m L4-5 … +4 m L10). Tremor Sense is a Sense Slot option, not A/B.
    stoneboundSoles: [
        { slot: 'a', type: 'headArmor', label: 'Armor (Feet)', unlock: 1, valueAt: (l) => minorArmorForLevel(l) },
        {
            slot: 'b',
            type: 'minorFeature',
            label: 'Tunneling',
            unlock: 4,
            valueAt: (l) => `+${tunnelingMetersForLevel(l)} m`,
            note: 'Tunneling is not Burrow — digging, mining, and moving through workable tunnel material.',
        },
        {
            slot: 'c',
            type: 'sense',
            label: 'Tremor Sense',
            unlock: 1,
            valueAt: () => '20 m',
            note: 'Sense Slot option. Does not scale with Artifact Level; works through a shared solid surface.',
        },
    ],
    lyrianStride: [
        { slot: 'a', type: 'evade', label: 'Evade', unlock: 1, valueAt: (l) => feetEvadeForLevel(l) },
        { slot: 'b', type: 'movement', label: 'Movement', unlock: 4, valueAt: (l) => getMinorMovementBaselineB(l) },
    ],
    titanScars: bodyArmorBaseValueSpecs('medium', 'armor', { armorLabel: 'Medium Echo Armor' }),
    ringchainOfKeptNames: [],
    // Heavy Artifact Armor progression (Armor 12→16, Final Evade −4→−2).
    wyrmScalesHeavy: bodyArmorBaseValueSpecs('heavy', 'armor', { armorLabel: 'Heavy Echo Armor' }),
    wyrmScalesLight: bodyArmorBaseValueSpecs('light', 'armor', { armorLabel: 'Light Echo Armor' }),
    // PG "Claw / Tail Base": printed per-level table (4d8 L1 … 16d8 L10;
    // Penetration 2→6 from L4; Precision 1→2 from L7).
    dragonClaws: [
        { slot: 'a', type: 'weaponDamage', label: 'Claw / Tail Damage', unlock: 1, valueAt: (l) => dragonClawsDamageForLevel(l) },
        { slot: 'b', type: 'weaponSpecial', label: 'Penetration', unlock: 4, valueAt: (l) => dragonClawsPenetrationForLevel(l) },
        { slot: 'c', type: 'weaponSpecial', label: 'Precision', unlock: 7, valueAt: (l) => dragonClawsPrecisionForLevel(l) },
    ],
    sentinelFrame: bodyArmorBaseValueSpecs('light', 'armor', { armorLabel: 'Light Echo Armor' }),
    judicatorFrame: bodyArmorBaseValueSpecs('light', 'armor', { armorLabel: 'Light Echo Armor' }),
    oracleFrame: bodyArmorBaseValueSpecs('light', 'armor', { armorLabel: 'Light Echo Armor' }),
    // PG "Bite and Head Armor Base": A = Bite 1d8/level, B = Head Armor (+1 L1
    // … +5 L9-10). Predator Sense is a Sense Slot option, not a Base Value.
    dragonHead: [
        { slot: 'a', type: 'weaponDamage', label: 'Bite Weapon Damage', unlock: 1, valueAt: (l) => weaponDamageForLevel(l) },
        { slot: 'b', type: 'headArmor', label: 'Head Armor', unlock: 1, valueAt: (l) => minorArmorForLevel(l) },
        {
            slot: 'c',
            type: 'sense',
            label: 'Predator Sense',
            unlock: 1,
            valueAt: () => '20 m',
            note: 'Sense Slot option. Does not scale with Artifact Level.',
        },
    ],
    ...Object.fromEntries(['predatorCrownMight', 'predatorCrownWits', 'predatorCrownIntellect'].map((key) => [
        key,
        [
            { slot: 'a', type: 'weaponDamage', label: 'Bite Damage', unlock: 1, valueAt: (l) => unboundGuideDamageForLevel(l) },
            { slot: 'b', type: 'headArmor', label: 'Head Armor', unlock: 1, valueAt: (l) => minorArmorForLevel(l) },
            {
                slot: 'c',
                type: 'sense',
                label: 'Predator Sense',
                unlock: 1,
                valueAt: () => '20 m',
                note: 'Sense Slot option. Does not scale with Artifact Level.',
            },
        ],
    ])),
    ...Object.fromEntries([
        ['witchStaffRoot', 'Slow'],
        ['witchStaffRuin', 'Hex'],
        ['witchStaffBlight', 'Corrode'],
    ].map(([key, special]) => [
        key,
        [
            { slot: 'a', type: 'weaponDamage', label: 'Staff Damage', unlock: 1, valueAt: (l) => unboundGuideDamageForLevel(l) },
            {
                slot: 'b',
                type: 'weaponSpecial',
                label: special,
                unlock: 4,
                valueAt: (l) => witchTraditionSpecialForLevel(l),
                note: `Tradition Special (${special}) applies only on a legal Staff attack or Power.`,
            },
            {
                slot: 'c',
                type: 'spellFocus',
                label: 'Spell Focus',
                unlock: 1,
                valueAt: (l) => spellFocusForLevel(l, 'twoHandedWeapon'),
                note: 'Spell Focus from Level 1. May be used with Intellect.',
            },
        ],
    ])),
    alchemistCoat: bodyArmorBaseValueSpecs('medium', 'armor'),
    greenWardenMantle: bodyArmorBaseValueSpecs('medium', 'armor'),
    huntersScourge: [
        { slot: 'a', type: 'weaponDamage', label: 'Scourge Damage', unlock: 1, valueAt: (l) => unboundGuideDamageForLevel(l) },
        {
            slot: 'b',
            type: 'weaponSpecial',
            label: 'Reach',
            unlock: 4,
            valueAt: (l) => huntersScourgeExtraReachForLevel(l),
            note: 'Keeps Whip Finesse and Reach (+1 m). Extra reach from Level 4.',
        },
    ],
    // --- General artifacts (Artifact Examples) ---
    moonlightGreatsword: [
        {
            slot: 'a',
            type: 'weaponDamage',
            label: 'Shared Artifact Damage',
            unlock: 1,
            valueAt: (l) => twoHandedEchoDamageForLevel(l),
            note: 'Complete Artifact Damage (4d8 base + 1d8/level). Supports legal Martial or Spell Damage Attacks once. No separate Spell Focus. Inherent Finesse is separate.',
        },
        {
            slot: 'b',
            type: 'weaponSpecial',
            label: 'Expose',
            unlock: 7,
            valueAt: (l) => weaponSpecialRankForLevel([0, 0, 4, 5], l),
            note: 'Base B unlocks at Level 7: Expose(4) L7–9; Expose(5) L10.',
        },
    ],
    soulSigil: bodyArmorBaseValueSpecs('veil', 'evade', {
        evadeLabel: 'Evade (Silver Veil)',
    }),
    frostboundReturningAxe: [
        { slot: 'a', type: 'weaponDamage', label: 'Weapon Damage', unlock: 1, valueAt: (l) => oneHandedGeneralDamageForLevel(l) },
        {
            slot: 'b',
            type: 'weaponSpecial',
            label: 'Slow',
            unlock: 4,
            valueAt: (l) => frostboundSlowForLevel(l),
            note: 'Weapon Special Slow — L4–6 Slow(2), L7–9 Slow(4), L10 Slow(6). Thrown + Returning are innate weapon properties.',
        },
    ],
    shadowgraveArmor: bodyArmorBaseValueSpecs('light', 'evade', {
        evadeLabel: 'Hybrid Defense (Evade)',
    }),
    staffOfTheDark: [
        {
            slot: 'a',
            // Must be `spellFocus` — `getActorSpellFocusBonusDice` / damage dialog only
            // sum that type into Spell damage. `minorFeature` was silent (notes only).
            type: 'spellFocus',
            label: 'Spell Focus Bonus',
            unlock: 1,
            valueAt: (l) => staffSpellFocusBonusForLevel(l),
            note: 'Added to damage of Spells cast through the Staff; never to weapon attacks.',
        },
        {
            slot: 'b',
            type: 'weaponSpecial',
            label: 'Hex',
            unlock: 4,
            valueAt: (l) => hexRankForLevel(l),
            note: 'Focus Special — applies only if the Spell can legally carry it.',
        },
    ],
    starfallenForceshield: [
        {
            slot: 'a',
            type: 'shieldValue',
            label: 'Shield Value',
            unlock: 1,
            valueAt: (l) => starfallenShieldValueForLevel(l),
            note: 'Drawback: -2d8 Physical Skill Checks. Stacks with Armor Value as normal Armor resolution.',
        },
    ],
    heartOfWinter: [
        {
            slot: 'a',
            type: 'shieldValue',
            label: 'Shield Armor',
            unlock: 1,
            valueAt: (l) => heartOfWinterShieldArmorForLevel(l),
            note: 'Includes Medium Shield +4. Drawback: -2d8 Physical Skill Checks.',
        },
    ],
    heartseeker: [
        {
            slot: 'a',
            type: 'weaponDamage',
            label: 'Weapon Damage',
            unlock: 1,
            valueAt: (l) => weaponDamageForLevel(l, 'twoHandedWeaponRanged'),
            note: 'Heavy Crossbow 4d8 plus 1d8 for the level: 5d8 at Level 1, then +1d8 per level.',
        },
        {
            slot: 'b',
            type: 'weaponSpecial',
            label: 'Precision',
            unlock: 4,
            valueAt: (l) => heartseekerPrecisionBonusForLevel(l),
            note: 'Added to Heavy Crossbow Precision(4).',
        },
    ],
    falconWideBrim: [
        {
            slot: 'a',
            type: 'evade',
            label: 'Evade',
            unlock: 1,
            valueAt: (l) => falconWideBrimEvadeForLevel(l),
            note: 'Wide brim conceals intent; final +5 Evade at L9–10.',
        },
        {
            slot: 'b',
            type: 'sense',
            label: 'Combat Sense',
            unlock: 4,
            valueAt: (l) => falconPredatorSenseForLevel(l),
            note: 'Predator Sense from L4.',
        },
    ],
    lanternOfTheHollowStar: [],
    lorKethsStaff: [
        { slot: 'a', type: 'weaponDamage', label: 'Staff Damage', unlock: 1, valueAt: (l) => lorKethStaffDamageForLevel(l) },
    ],
};
// ---------------------------------------------------------------------------
// Level Progression row → embedded power mapping
// ---------------------------------------------------------------------------
const EMBEDDED_POWER_CATEGORIES = [
    'active',
    'activeBuff',
    'reaction',
    'movement',
    'passive',
];
/** Embedded-power category: the row's catalogue template decides; the Type column is the fallback. */
function categoryForRow(row) {
    const tplCategory = row.powerTemplateId ? getTemplate(row.powerTemplateId)?.category : undefined;
    if (tplCategory && EMBEDDED_POWER_CATEGORIES.includes(tplCategory)) {
        return tplCategory;
    }
    return categoryForRowType(row.type);
}
/** Map the Player's-Guide "Type" column onto an embedded-power category. */
function categoryForRowType(rowType) {
    const t = String(rowType || '').toLowerCase();
    if (t.includes('reaction'))
        return 'reaction';
    if (t.includes('movement'))
        return 'movement';
    if (t.includes('active buff') || t.includes('buff'))
        return 'activeBuff';
    if (t.startsWith('active') || t.startsWith('artifact active') || t.includes('active,'))
        return 'active';
    // Catalog martial / attack row types (e.g. "Ranged AoE", "Melee", "Ranged
    // Single") are Actives that deliver an attack.
    if (t.includes('aoe') ||
        t.includes('attack') ||
        t === 'melee' ||
        t === 'ranged' ||
        t.startsWith('melee ') ||
        t.startsWith('ranged ')) {
        return 'active';
    }
    // Stone Functions, Support, Base Armor, Passive, Ultimate → passive (descriptive).
    return 'passive';
}
function actionCostForCategory(cat) {
    switch (cat) {
        case 'active':
            return 'attack';
        case 'activeBuff':
            return 'full';
        case 'reaction':
            return 'reaction';
        case 'movement':
            return 'movement';
        case 'passive':
        default:
            return 'none';
    }
}
/** Power Level a power is granted at, by Artifact Stage (Basic 4 / Improved 10 / Greater 16). */
function powerLevelForArtifactLevel(level) {
    const l = clampLevel(level);
    if (l <= 3)
        return '4';
    if (l <= 6)
        return '10';
    return '16';
}
function parseRange(raw) {
    const s = String(raw || '').trim();
    if (!s || s === '-' || s === '—')
        return null;
    const low = s.toLowerCase();
    if (low === 'self')
        return { kind: 'self' };
    if (low.includes('touch'))
        return { kind: 'touch' };
    if (low.includes('melee') || low.includes('reach'))
        return { kind: 'melee' };
    if (low.includes('thrown'))
        return { kind: 'distance', note: 'Thrown Range' };
    const m = s.match(/(\d+)\s*m/);
    if (m)
        return { kind: 'distance', m: Number(m[1]) };
    return { kind: 'self', note: s };
}
function parseAoe(raw) {
    const s = String(raw || '').trim();
    if (!s || s === '-' || s === '—')
        return null;
    const m = s.match(/(\d+)\s*m/);
    const meters = m ? Number(m[1]) : undefined;
    const low = s.toLowerCase();
    if (low.includes('cone'))
        return { shape: 'cone', m: meters, radiusM: meters };
    if (low.includes('line'))
        return { shape: 'line', m: meters, lengthM: meters };
    if (low.includes('aura'))
        return { shape: 'aura', m: meters, radiusM: meters };
    if (low.includes('radius') || meters != null)
        return { shape: 'radius', m: meters, radiusM: meters };
    return { shape: 'radius', note: s };
}
function parseDuration(raw) {
    const s = String(raw || '').trim();
    const low = s.toLowerCase();
    if (!s || low === 'instant')
        return { kind: 'instant' };
    if (low.includes('mastery rank'))
        return { kind: 'masteryRankRounds' };
    if (low.includes('mastery'))
        return { kind: 'masteryRounds' };
    if (low.includes('passive') || low.includes('permanent'))
        return { kind: 'scene' };
    const m = s.match(/(\d+)\s*round/);
    if (m)
        return { kind: 'rounds', rounds: Number(m[1]) };
    if (low.includes('round'))
        return { kind: 'rounds', rounds: 1 };
    if (low.includes('trigger'))
        return { kind: 'untilNextTurn', note: s };
    if (low === 'special')
        return { kind: 'instant', note: 'Special' };
    return { kind: 'instant', note: s };
}
function emptyLevelRow() {
    return { type: '', range: null, aoe: null, duration: { kind: 'instant' }, effect: { text: '' }, specials: [] };
}
/** Build the EmbeddedPowerData for a single Level Progression row of an artifact. */
function buildEmbeddedPower(echoArtifactKey, row) {
    const category = categoryForRow(row);
    const plKey = powerLevelForArtifactLevel(row.level);
    const levels = {};
    for (const k of ALL_POWER_LEVEL_KEYS)
        levels[k] = emptyLevelRow();
    levels[plKey] = {
        type: row.type || '',
        range: parseRange(row.range),
        aoe: parseAoe(row.aoe),
        duration: parseDuration(row.duration),
        effect: { text: row.effect || '' },
        specials: [],
        lvl: row.level,
    };
    const tags = [];
    const lowType = String(row.type || '').toLowerCase();
    if (lowType.includes('spell') || row.isSpell)
        tags.push('spell');
    if (lowType.includes('stone'))
        tags.push('stone-function');
    return {
        id: `${echoArtifactKey}-pw-${row.level}`,
        name: row.name,
        fluff: row.special ? `Special: ${row.special}` : undefined,
        category,
        tags,
        cost: { action: actionCostForCategory(category) },
        levels,
    };
}
// ---------------------------------------------------------------------------
// Tree assembly
// ---------------------------------------------------------------------------
function deriveArtifactKind(baseProfile) {
    switch (baseProfile) {
        case 'oneHandedWeapon':
        case 'oneHandedWeaponRanged':
        case 'twoHandedWeapon':
        case 'twoHandedWeaponRanged':
            return 'weapon';
        case 'shield':
            return 'shield';
        case 'bodyArmor':
        case 'noArmorBody':
        case 'robe':
            return 'armor';
        default:
            return 'gear';
    }
}
function iconForKind(kind) {
    switch (kind) {
        case 'weapon':
            return 'icons/svg/sword.svg';
        case 'shield':
            return 'icons/svg/shield.svg';
        case 'armor':
            return 'icons/svg/statue.svg';
        default:
            return 'icons/svg/upgrade.svg';
    }
}
/** Resolve the exact Base Values present on a node at the given artifact level. */
function baseValuesAtLevel(echoArtifactKey, level) {
    const specs = BASE_VALUE_TABLES[echoArtifactKey] || [];
    const out = [];
    for (const spec of specs) {
        if (level < spec.unlock)
            continue; // slot not unlocked yet at this level
        out.push({
            slot: spec.slot,
            type: spec.type,
            label: spec.label,
            value: spec.valueAt(level),
            note: spec.note,
            isBaseline: true,
            ...(spec.armorWeightClass ? { armorWeightClass: spec.armorWeightClass } : {}),
            ...(spec.evadeModifierAt ? { evadeModifier: spec.evadeModifierAt(level) } : {}),
            ...(spec.initiativeModifierAt ? { initiativeModifier: spec.initiativeModifierAt(level) } : {}),
        });
    }
    return out;
}
/** Weapon profile for weapon-kind echo artifacts at the given level (damage scales). */
function weaponProfileAtLevel(def, level) {
    const table = BASE_VALUE_TABLES[def.key] || [];
    const hasSpellFocus = table.some((b) => b.type === 'spellFocus');
    const dmgBv = table.find((b) => b.type === 'weaponDamage');
    // Pure Spell Focus weapons (no weaponDamage row) deal no weapon damage.
    // Witch Staffs carry both Staff Damage and Spell Focus.
    const damage = dmgBv
        ? String(dmgBv.valueAt(level))
        : hasSpellFocus
            ? '0'
            : weaponDamageForLevel(level, def.baseProfile);
    const isRanged = def.baseProfile === 'oneHandedWeaponRanged' || def.baseProfile === 'twoHandedWeaponRanged';
    const hands = def.baseProfile === 'twoHandedWeapon' || def.baseProfile === 'twoHandedWeaponRanged' ? 2 : 1;
    const base = {
        weaponType: isRanged ? 'ranged' : 'melee',
        damage,
        range: '0m',
        hands,
        innateAbilities: [],
        specials: [],
    };
    if (def.key === 'moonlightGreatsword') {
        // Greatsword inheritance: Precision(2) + inherent Finesse (not an extra Base Value).
        return {
            ...base,
            weaponType: 'melee',
            hands: 2,
            innateAbilities: ['Finesse', 'Precision(2)'],
            specials: [
                { specialId: 'finesse' },
                { specialId: 'precision', value: 2 },
                ...specialRefsFromBaseValueRows(baseValuesAtLevel(def.key, level)),
            ],
            attackAttributes: ['might', 'agility'],
        };
    }
    if (def.key === 'huntersScourge') {
        const reachBv = table.find((b) => b.type === 'weaponSpecial' && b.label === 'Reach');
        const extra = reachBv && level >= reachBv.unlock ? String(reachBv.valueAt(level) || '') : '';
        const reachLabel = extra ? `Reach (+1 m, ${extra})` : 'Reach (+1 m)';
        return {
            ...base,
            weaponType: 'melee',
            hands: 2,
            innateAbilities: ['Finesse', reachLabel],
            specials: [{ specialId: 'finesse' }, { specialId: 'reach', value: 1 }],
        };
    }
    if (def.key === 'heartseeker') {
        const precBv = table.find((b) => b.type === 'weaponSpecial' && b.label === 'Precision');
        const artifactPrec = precBv && level >= precBv.unlock ? Number(precBv.valueAt(level)) || 0 : 0;
        return {
            ...base,
            weaponType: 'ranged',
            range: '32m',
            hands: 2,
            innateAbilities: ['Ranged (32 m)', 'Load'],
            specials: [
                { specialId: 'penetration', value: 4 },
                { specialId: 'precision', value: 4 + artifactPrec },
            ],
        };
    }
    if (def.key === 'frostboundReturningAxe') {
        const thrownM = frostboundThrownMetersForLevel(level);
        const slowVal = frostboundSlowForLevel(level);
        const specials = [];
        if (slowVal > 0)
            specials.push({ specialId: 'slow', value: slowVal });
        return {
            ...base,
            weaponType: 'melee',
            hands: 1,
            innateAbilities: [`Thrown (${thrownM} m)`, 'Returning'],
            specials,
        };
    }
    return {
        ...base,
        specials: specialRefsFromBaseValueRows(baseValuesAtLevel(def.key, level)),
    };
}
/**
 * Natural-weapon profile for a non-weapon-slot artifact that still grants a
 * usable attack (e.g. Dragon Head's Bite). Damage comes from the artifact's
 * `weaponDamage` Base Value table so it scales 1d8…10d8 across levels.
 */
function naturalWeaponProfileAtLevel(def, level) {
    const nw = def.naturalWeapon;
    const dmgBv = (BASE_VALUE_TABLES[def.key] || []).find((b) => b.type === 'weaponDamage');
    const damage = dmgBv ? String(dmgBv.valueAt(level)) : weaponDamageForLevel(level);
    const weaponType = nw.weaponType || 'melee';
    const hands = Number.isFinite(nw.hands) ? Number(nw.hands) : 0;
    const range = weaponType === 'ranged' && nw.rangeM ? `${nw.rangeM}m` : '0m';
    return {
        weaponType,
        damage,
        range,
        hands,
        isNatural: true,
        innateAbilities: [],
        specials: nw.specials || [],
        ...(nw.name ? { name: nw.name } : {}),
    };
}
/** Shield profile for shield-kind artifacts at the given level (Shield Value scales). */
function shieldProfileAtLevel(def, level) {
    const shieldBv = (BASE_VALUE_TABLES[def.key] || []).find((b) => b.type === 'shieldValue');
    const shieldValue = shieldBv ? Number(shieldBv.valueAt(level)) || 0 : 0;
    return { type: 'medium', shieldValue, evadeBonus: 0, skillPenalty: '-2d8 Physical Skill Checks' };
}
/** Body armor profile for armor-kind artifacts (weight class + level progression). */
function armorProfileAtLevel(def, level) {
    const specs = BASE_VALUE_TABLES[def.key] || [];
    const bodySpec = specs.find((b) => b.type === 'bodyArmor');
    const evadeSpec = specs.find((b) => b.type === 'evade');
    const weight = bodySpec?.armorWeightClass ?? evadeSpec?.armorWeightClass;
    if (!weight)
        return null;
    const armorDef = getArmorDefinitionForType(weight);
    if (!armorDef)
        return null;
    if (bodySpec) {
        return {
            type: weight,
            armorValue: artifactArmorBonusForLevel(weight, level),
            evadeModifier: armorDef.evadeModifier,
            skillPenalty: armorDef.skillPenalty === '—' ? '' : armorDef.skillPenalty,
        };
    }
    if (evadeSpec) {
        return {
            type: weight,
            armorValue: 0,
            evadeModifier: artifactArmorEvadeForLevel(weight, level),
            skillPenalty: armorDef.skillPenalty === '—' ? '' : armorDef.skillPenalty,
        };
    }
    return null;
}
/**
 * Build the full 10-node linear tree for one Echo Artifact.
 *
 * Node naming matches the Artifact Builder convention (`<Name> - Level N-1`).
 * Each node stores only the abilities unlocked at that level (1 / 2 / 3 slots,
 * upgrading in place at L4 and L7) plus embedded powers for those rows. Base
 * Values are resolved to their exact value at each node's level.
 */
export function buildEchoArtifactTree(def) {
    // General (non-Echo) artifacts use the same authoring shape with an empty
    // `echoKey`: they bind as 'bound', never carry the `echoBound` flag, and
    // their authored Level Progression tables are the source of truth (no
    // picks-derived recompilation).
    const isGeneral = !def.echoKey;
    const kind = deriveArtifactKind(def.baseProfile);
    const img = getEchoArtifactIcon(def.key) ?? iconForKind(kind);
    const imgAlt = String(def.imgAlt || getEchoArtifactAltIcon(def.key) || '').trim();
    const paperdollOverride = def.paperdollSlots;
    const paperdoll = paperdollOverride && paperdollOverride.length > 0
        ? paperdollOverride
        : getPaperdollSlotsForArtifact(def.slot, def.baseProfile);
    const picks = buildEchoProgressionPicks(def);
    // General artifacts normally use their authored table verbatim. When a general
    // artifact opts into standard catalog Powers via `progressionPickSpecs` (e.g.
    // the Moonlight Greatsword), derive its 1–9 rows from those picks and keep only
    // the authored L10 Ultimate — so the rows are real Powers, not "authored" text.
    // Echo artifacts may also opt into authored tables when Basic slots interleave
    // unrelated lines (Sentinel Frame).
    const generalUsesPicks = isGeneral && !!def.progressionPickSpecs;
    const preferAuthored = !!def
        .useAuthoredLevelProgression;
    const fullProgression = (isGeneral && !generalUsesPicks) || preferAuthored
        ? [...def.levelProgression]
        : resolveFullLevelProgression(def.levelProgression, picks);
    const nodeId = (level) => `${def.key}-l${level}`;
    const nodes = ARTIFACT_LEVELS.map((level) => {
        const isRoot = level === 1;
        const parentNodeId = isRoot ? null : nodeId(level - 1);
        const childNodeId = level === 10 ? null : nodeId(level + 1);
        const isWeapon = kind === 'weapon';
        const levelProgression = visibleAbilityRows(fullProgression, level);
        const powers = levelProgression.map((row) => buildEmbeddedPower(def.key, row));
        const system = {
            level,
            currentLevel: level,
            equipped: false,
            effects: [],
            artifactKind: kind,
            gearSlot: def.slot === 'head' || def.slot === 'feet' || def.slot === 'amulet' || def.slot === 'ring'
                ? def.slot
                : '',
            slot: def.slot,
            baseProfile: def.baseProfile,
            artifactRank: def.artifactRank ?? 'artifact',
            binding: isGeneral ? 'bound' : 'echo',
            echoKey: def.echoKey,
            baseValues: baseValuesAtLevel(def.key, level),
            levelProgression,
            ...(preferAuthored ? { useAuthoredLevelProgression: true } : {}),
            stoneFunction: def.stoneFunction && level >= def.stoneFunction.level
                ? buildEchoStoneFunction(def)
                : null,
            extraStoneFunctions: def.extraStoneFunctions ?? [],
            progressionPicks: picks,
            lore: def.description,
            description: def.restriction ? `${def.description}\n\n${def.restriction}` : def.description,
            bonuses: { attack: 0, damage: '', defense: 0, specials: [] },
            requirements: { stones: 0, masteryRank: 1 },
            imgAlt,
            powers,
            inventorySize: '1x1',
            ...(isWeapon
                ? { artifactWeapon: weaponProfileAtLevel(def, level) }
                : def.naturalWeapon
                    ? {
                        naturalWeapon: def.naturalWeapon,
                        artifactWeapon: naturalWeaponProfileAtLevel(def, level),
                    }
                    : {}),
            ...(kind === 'shield' ? { artifactShield: shieldProfileAtLevel(def, level) } : {}),
            ...(kind === 'armor' ? { artifactArmor: armorProfileAtLevel(def, level) } : {}),
            ...(paperdoll.length ? { equipSlots: paperdoll } : {}),
        };
        const itemData = {
            name: `${def.name} - Level ${level}-1`,
            type: 'artifact',
            img,
            system,
            flags: {
                'mastery-system': {
                    nodeId: nodeId(level),
                    parentIds: parentNodeId ? [parentNodeId] : [],
                    childIds: childNodeId ? [childNodeId] : [],
                    ...(isRoot ? { isRoot: true } : {}),
                    ...(isGeneral ? {} : { echoBound: def.echoKey }),
                    echoArtifactKey: def.key,
                    seedVersion: ECHO_ARTIFACT_SEED_VERSION,
                },
            },
        };
        return { nodeId: nodeId(level), level, isRoot, parentNodeId, childNodeId, itemData };
    });
    return {
        echoArtifactKey: def.key,
        echoKey: def.echoKey,
        folderName: def.name,
        nodes,
    };
}
/** Build trees for every Echo Artifact in the catalog. */
export function buildAllEchoArtifactTrees() {
    return Object.values(ECHO_ARTIFACTS).map((def) => buildEchoArtifactTree(def));
}
/** Build trees for every General (bound, non-Echo) Artifact in the catalog. */
export function buildAllGeneralArtifactTrees() {
    return Object.values(GENERAL_ARTIFACTS).map((def) => buildEchoArtifactTree(def));
}
//# sourceMappingURL=echo-artifact-tree-builder.js.map