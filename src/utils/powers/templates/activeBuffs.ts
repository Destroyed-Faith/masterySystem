/**
 * Active Buff Power Templates
 *
 * Source: docs/Rules/Canonical/ActiveBuffs.md + Offensive Expansion 2026-10-24 (25 Buffs), Levels 1..16.
 * Duration: Mastery Rank complete Rounds (Round-End expiry) unless noted.
 * Active Buff PP curve = 40 / 70 / 100 / 130 PP, then +30 per level (cap L16 = 490 PP).
 */

import type { PowerTemplate } from './_shared.js';
import { buildLevels, activeBuffRow } from './_shared.js';
import { activeBuffSpecialIncrease } from '../pool-special-ranks.js';

// Level-scaled value tables derived from the L1..L16 calculations in the md.
// Active Buff: Armor playtest calibration (2026-10-25): +2 Armor / PL (15 PP per Armor)
// → L1..L16 = +2…+32 (replaces former 7.5 PP / Armor → +5…+65).
// Active Buff Evade: 15 PP / +1 → L1..L16 = +2…+32.
const AB_ARMOR = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];
const AB_EVADE = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];
/** Evade half of Evade+THP Active Buff (L1 = 0). Temp refresh curve unchanged. */
const AB_EVADE_THP_EV = [0, 1, 2, 2, 3, 4, 4, 5, 5, 6, 7, 8, 8, 9, 9, 10];
const AB_EVADE_THP_TEMP = [8, 12, 17, 22, 28, 32, 38, 42, 48, 52, 58, 62, 68, 72, 78, 82];
/** Armor+Evade: armor unchanged; evade is +1..+16 (was +4…+49). */
const AB_ARMOR_EVADE_ARMOR = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33];
const AB_ARMOR_EVADE_EVADE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const AB_TEMP = [10, 17, 25, 32, 40, 47, 55, 62, 70, 77, 85, 92, 100, 107, 115, 122];
// Active Buff: Healing heals FLAT HP at the start of each turn (4 PP / 1 HP).
/** R-05: Healing Active Buffs are retired; rows keep this explanatory text and carry no mechanics. */
const R05_RETIRED_HEALING_BUFF_TEXT =
    '**Retired (R-05):** ordinary HP healing buffs were removed. Use Scarred Bar Restoration or Passive: Regeneration. Not available at any Power Level.';
// Active Buff: Damage — balance correction 2026-10-25: +1d8 per PL at 30 PP / +1d8
// → +1d8 (L1) … +16d8 (L16). No +5 PP overspend exception. Distinct from Damage Aura.
const AB_DAMAGE = [
  '1d8', '2d8', '3d8', '4d8', '5d8', '6d8', '7d8', '8d8',
  '9d8', '10d8', '11d8', '12d8', '13d8', '14d8', '15d8', '16d8',
];
// Active Buff: Penetration — same curve as Armor (Penetration(5) … Penetration(65)).
const AB_PENETRATION = [5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49, 53, 57, 61, 65];
/** Active Buff: Spell Resistance (+2 per level). */
const AB_SPELL_RESISTANCE = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];
/** Active Buff: Self Cleanse (+1 per level; Start of Turn). */
const AB_CLEANSE_MAINTENANCE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
/** Protective Auras (v0.9.9.6): Armor / Evade / Spell Resistance Aura share one curve. */
const PROTECTIVE_AURA_VALUE = [1, 3, 5, 7, 9, 11, 13, 15, 15, 17, 19, 21, 23, 25, 27, 29];
const PROTECTIVE_AURA_RADIUS = [2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3];

function protectiveAura(
    templateId: string,
    templateName: string,
    stat: 'armor' | 'evade' | 'spellResistance',
    label: string,
    fluff: string,
): PowerTemplate {
    return {
        templateId,
        templateName,
        name: `Active Buff: ${templateName}`,
        subfamily: 'protective-aura',
        category: 'activeBuff',
        tags: [],
        fluff,
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const value = PROTECTIVE_AURA_VALUE[lvl - 1]!;
            const radiusM = PROTECTIVE_AURA_RADIUS[lvl - 1]!;
            return activeBuffRow({
                aoe: { shape: 'aura', radiusM, targetFilter: 'allies', center: 'self' },
                duration: DURATION_MR_ROUNDS,
                effectText: `You and every ally inside the Aura (**Radius ${radiusM} m**) gain **+${value} ${label}**.`,
                mechanics: {
                    protectiveAura: { stat, value, radiusM },
                    duration: 'masteryRankRounds',
                },
            });
        }),
    };
}

// --- Active Buff Aura tables (banded radius L1–7=2m, L8–14=3m, L15–16=4m) ---
const AURA_BAND_RADIUS = [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4];
const AURA_DAMAGE = ['1d8', '1d8', '2d8', '3d8', '4d8', '4d8', '5d8', '5d8', '6d8', '7d8', '8d8', '9d8', '10d8', '10d8', '10d8', '11d8'];
// --- Growth Form tables ---
const GF_ARMOR = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];
const GF_EVADE_PEN = [1, 1, 2, 4, 4, 5, 5, 6, 6, 7, 7, 10, 10, 11, 11, 12];
const GF_INIT_PEN = [0, 0, 0, 4, 4, 4, 4, 8, 8, 8, 8, 12, 12, 12, 12, 16];
const GF_PHYS_PEN = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2];

/** Summon Damage / Armor Aura — radius bands (Players Guide Summons). */
const SUMMON_AURA_RADIUS = [8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 40];
const SUMMON_DMG_AURA = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8];
// Summon Armor Aura: +1 Armor / PL; radii unchanged (8…40 m).
const SUMMON_ARMOR_AURA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

/** Active Buff: Parry Recovery — 1 Parry per Power Level per Round. */
const REINFORCED_PARRY = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

/** Active Buff: Absorption Stone Increase — extra Temporary Colorless Stones on first harvest/Round. */
const INTENSIFIED_ABSORPTION = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4];

// --- Offensive expansion 2026-10-24 (canonical JSON progressions) ---
/** Personal Armor Reduction — same numeric curve as Armor (7.5 PP/pt floored). */
const AB_ARMOR_REDUCTION = [5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49, 53, 57, 61, 65];
/** Enemy Evade Reduction — PL1..16 = 1..16. */
const AB_ENEMY_EVADE_REDUCTION = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
/** Spell Resistance Piercing — PL1..16 = 1..16. */
const AB_SR_PIERCING = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
/** Armor Reduction Aura — value / radius; L1 unavailable. */
const AB_AR_AURA_VALUE = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 15];
const AB_AR_AURA_RADIUS = [0, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5];
/** Allied Damage Aura — +Nd8 / radius; L1–3 unavailable. */
const AB_ALLIED_DMG_DICE = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4];
const AB_ALLIED_DMG_RADIUS = [0, 0, 0, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4];
/** Area Expansion — extra meters on instant circular AoE; L1–3 unavailable. */
const AB_AREA_EXPANSION_M = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4];

/** Size-stage package per Growth Form level (footprint / reach / stability / prone band). */
function growthStageForLevel(lvl: number): {
  sizeStage: string;
  footprintHexes: number;
  reachBonusM: number;
  pushReductionM: number;
  proneImmunity: 'none' | 'smaller' | 'standard';
} {
  const pushReductionM = lvl >= 4 ? lvl : 0;
  if (lvl >= 16) return { sizeStage: 'True Giant Form', footprintHexes: 7, reachBonusM: 5, pushReductionM, proneImmunity: 'standard' };
  if (lvl >= 12) return { sizeStage: 'Huge Form', footprintHexes: 7, reachBonusM: 4, pushReductionM, proneImmunity: 'standard' };
  if (lvl >= 8) return { sizeStage: 'Massive Form', footprintHexes: 3, reachBonusM: 3, pushReductionM, proneImmunity: 'smaller' };
  if (lvl >= 4) return { sizeStage: 'Large Form', footprintHexes: 3, reachBonusM: 2, pushReductionM, proneImmunity: 'smaller' };
  return { sizeStage: 'Enlarged Frame', footprintHexes: 1, reachBonusM: 0, pushReductionM: 0, proneImmunity: 'none' };
}

const DURATION_MR_ROUNDS = { kind: 'masteryRankRounds' as const };

export const ACTIVE_BUFF_TEMPLATES: PowerTemplate[] = [
    {
        templateId: 'ab-armor',
        templateName: 'Armor',
        name: 'Active Buff: Armor',
        subfamily: 'defensive-single',
        category: 'activeBuff',
        tags: [],
        fluff: 'You reinforce your body, armor, stance, magic, skin, or guard with a temporary defensive layer.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **+${AB_ARMOR[lvl - 1]} Armor**.`,
                mechanics: { armor: AB_ARMOR[lvl - 1], duration: 'masteryRankRounds' },
            }),
        ),
    },
    {
        templateId: 'ab-evade',
        templateName: 'Evade',
        name: 'Active Buff: Evade',
        subfamily: 'defensive-single',
        category: 'activeBuff',
        tags: [],
        fluff: 'You become harder to target, harder to read, harder to pin down, or harder to strike cleanly.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **+${AB_EVADE[lvl - 1]} Evade**.`,
                mechanics: { evade: AB_EVADE[lvl - 1], duration: 'masteryRankRounds' },
            }),
        ),
    },
    {
        templateId: 'ab-spell-resistance',
        templateName: 'Spell Resistance',
        name: 'Active Buff: Spell Resistance',
        subfamily: 'ward',
        category: 'activeBuff',
        tags: [],
        fluff: 'You raise a temporary ward that makes hostile spell structure harder to force through you.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **+${AB_SPELL_RESISTANCE[lvl - 1]} Spell Resistance** (increases Final Spell TN against you).`,
                mechanics: {
                    spellResistance: AB_SPELL_RESISTANCE[lvl - 1],
                    duration: 'masteryRankRounds',
                },
            }),
        ),
    },
    {
        templateId: 'ab-cleanse-maintenance',
        templateName: 'Self Cleanse',
        name: 'Active Buff: Self Cleanse',
        subfamily: 'ward',
        category: 'activeBuff',
        tags: [],
        fluff: 'You enter a cleansing state that steadily pushes hostile conditions out of you at the start of each Turn.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const amt = AB_CLEANSE_MAINTENANCE[lvl - 1]!;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText:
                    `At the start of your turn, reduce **one** eligible negative ongoing creature effect affecting you by **${amt}**.`,
                mechanics: { cleanseMaintenance: amt, duration: 'masteryRankRounds' },
            });
        }),
    },
    protectiveAura(
        'ab-armor-aura',
        'Armor Aura',
        'armor',
        'Armor',
        'You project a protective field that hardens you and the allies beside you.',
    ),
    protectiveAura(
        'ab-evade-aura',
        'Evade Aura',
        'evade',
        'Evade',
        'You blur movement, call warnings and shift angles so that you and nearby allies are harder to hit.',
    ),
    protectiveAura(
        'ab-spell-resistance-aura',
        'Spell Resistance Aura',
        'spellResistance',
        'Spell Resistance',
        'You weave a warding field that raises the Final Spell TN of hostile Spells against you and nearby allies.',
    ),
    {
        templateId: 'ab-temp-hp',
        templateName: 'Temporary HP',
        name: 'Active Buff: Temporary HP',
        subfamily: 'defensive-single',
        category: 'activeBuff',
        tags: [],
        fluff: 'A protective reserve layers over your life.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText:
                    `During the activation Preparation Phase, gain **${AB_TEMP[lvl - 1]} Temporary HP**. ` +
                    `During each later Preparation Phase while maintained, restore this Buff's Temporary HP up to **${AB_TEMP[lvl - 1]}**.`,
                mechanics: {
                    tempHP: String(AB_TEMP[lvl - 1]),
                    duration: 'masteryRankRounds',
                    preparationTempHP: true,
                },
            }),
        ),
    },
    {
        templateId: 'ab-healing',
        templateName: 'Healing',
        name: 'Active Buff: Healing',
        subfamily: 'recovery',
        category: 'activeBuff',
        tags: [],
        fluff: 'Retired in R-05: ordinary HP healing buffs were removed.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels(() =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: R05_RETIRED_HEALING_BUFF_TEXT,
                mechanics: {},
            }),
        ),
    },
    {
        templateId: 'ab-damage-reduction',
        templateName: 'Damage Reduction',
        name: 'Active Buff: Damage Reduction',
        subfamily: 'damage-reduction',
        category: 'activeBuff',
        tags: [],
        fluff: 'Incoming force glances off. Only works if a Passive already grants DR.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const cap = lvl >= 15 ? 50 : lvl >= 12 ? 40 : lvl >= 8 ? 30 : lvl >= 4 ? 20 : 0;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: cap === 0
                    ? '—'
                    : `If you currently have **Damage Reduction from a Passive**, increase that DR by **+10%** while the buff is active, up to a maximum of **${cap}% total DR**.`,
                // +10% is aggregated only when a sanctioned passive DR line exists
                // (`aggregateMechanics`); mechanics stay on the buff for snapshots / UI.
                // Printed table: L1–3 are "—" (cap 0) — no mechanics before L4.
                mechanics: cap === 0
                    ? { duration: 'masteryRankRounds' }
                    : { damageReductionPct: 10, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-phasing',
        templateName: 'Phasing',
        name: 'Active Buff: Phasing',
        subfamily: 'phasing',
        category: 'activeBuff',
        tags: [],
        fluff: 'Your defensive phasing becomes more available for this short window.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const cap = lvl >= 15 ? 4 : lvl >= 8 ? 3 : lvl >= 4 ? 2 : 0;
            const active = cap > 0;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: !active
                    ? '—'
                    : `If you currently have **Phasing from a Passive**, gain **1** additional Phasing charge for the duration, up to a maximum of **${cap}** total Phasing charges this combat.`,
                mechanics: !active ? { duration: 'masteryRankRounds' } : { phasing: { augment: { addCharges: 1 } }, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-armor-temp-hp',
        templateName: 'Armor + Temporary HP',
        name: 'Active Buff: Armor + Temporary HP',
        subfamily: 'combined',
        category: 'activeBuff',
        tags: [],
        fluff: 'Layered hardening plus a reserve of protective force.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const armor = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17][lvl - 1];
            const temp = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80][lvl - 1];
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **+${armor} Armor** and **${temp} Temporary HP**.`,
                mechanics: { armor, tempHP: String(temp), duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-evade-temp-hp',
        templateName: 'Evade + Temporary HP',
        name: 'Active Buff: Evade + Temporary HP',
        subfamily: 'combined',
        category: 'activeBuff',
        tags: [],
        fluff: 'Avoidance paired with a buffer against the hit that still lands.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const ev = AB_EVADE_THP_EV[lvl - 1]!;
            const temp = AB_EVADE_THP_TEMP[lvl - 1]!;
            const thpText =
                `At the start of each of your turns, if you have less than **${temp} Temporary HP**, restore it up to **${temp} Temporary HP**.`;
            const effectText = ev > 0 ? `Gain **+${ev} Evade**. ${thpText}` : thpText;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText,
                mechanics: {
                    ...(ev > 0 ? { evade: ev } : {}),
                    tempHP: String(temp),
                    duration: 'masteryRankRounds',
                },
            });
        }),
    },
    {
        templateId: 'ab-temp-hp-healing',
        templateName: 'Temporary HP (R-05: healing retired)',
        name: 'Active Buff: Temporary HP (R-05 Retired Combo)',
        subfamily: 'combined',
        category: 'activeBuff',
        tags: [],
        fluff: 'A temporary buffer. The sustained-recovery half was retired in R-05.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const temp = [5, 8, 12, 16, 20, 23, 27, 31, 35, 38, 42, 46, 50, 53, 57, 61][lvl - 1];
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **${temp} Temporary HP**. The turn-start healing half was retired in R-05.`,
                mechanics: { tempHP: String(temp), duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-armor-evade',
        templateName: 'Armor + Evade',
        name: 'Active Buff: Armor + Evade',
        subfamily: 'combined',
        category: 'activeBuff',
        tags: [],
        fluff: 'Hardening and elusiveness in a single stance.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const armor = AB_ARMOR_EVADE_ARMOR[lvl - 1]!;
            const evade = AB_ARMOR_EVADE_EVADE[lvl - 1]!;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **+${armor} Armor** and **+${evade} Evade**.`,
                mechanics: { armor, evade, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-damage',
        templateName: 'Damage',
        name: 'Active Buff: Damage',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff: 'Your strikes carry added cut, burn, force, bite, or weight.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Your attacks deal **+${AB_DAMAGE[lvl - 1]}** damage while the buff is active.`,
                mechanics: { damageRider: { flat: `+${AB_DAMAGE[lvl - 1]}` }, duration: 'masteryRankRounds' },
            }),
        ),
    },
    {
        templateId: 'ab-penetration',
        templateName: 'Penetration',
        name: 'Active Buff: Penetration',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff: 'Your strikes bypass a share of the target’s Armor.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Your attacks gain **Penetration(${AB_PENETRATION[lvl - 1]})** while the buff is active.`,
                mechanics: { duration: 'masteryRankRounds' },
            }),
        ),
    },
    {
        templateId: 'ab-damage-penetration',
        templateName: 'Damage + Penetration',
        name: 'Active Buff: Damage + Penetration',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff: 'Your attacks land harder and find the gaps in armor.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const dmg = `${lvl}d8`;
            const pen = 2 * lvl + 1;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Your attacks deal **+${dmg}** damage and gain **Penetration(${pen})** while the buff is active.`,
                mechanics: { damageRider: { flat: `+${dmg}` }, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-critical',
        templateName: 'Critical',
        name: 'Active Buff: Critical',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff:
            'While maintained, Critical(X) designates X Martial Attack or damaging Spell Casting Pools per combat (4s and 8s explode). Reactivation does not refill the allowance. Independent from Agility Stone Crit and Passive: Critical.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        // Final catalogue: L1–3 unavailable; L4–7 Critical(1); L8–11 Critical(2); L12–14 Critical(3); L15–16 Critical(4).
        // Critical(X) = X designations per combat while maintained; explode faces always 4 and 8.
        levels: buildLevels((lvl) => {
            const criticalTier = lvl >= 15 ? 4 : lvl >= 12 ? 3 : lvl >= 8 ? 2 : lvl >= 4 ? 1 : 0;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: criticalTier === 0
                    ? 'No effect at this PL; unavailable for selection.'
                    : `Gain **Critical(${criticalTier})** (${criticalTier} designated roll${criticalTier === 1 ? '' : 's'} per combat; natural 4s and 8s explode).`,
                mechanics: criticalTier === 0
                    ? { duration: 'masteryRankRounds' }
                    : { critical: criticalTier, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-immovable-temp-hp',
        templateName: 'Immovable + Temporary HP',
        name: 'Active Buff: Immovable + Temporary HP',
        subfamily: 'defensive-control',
        category: 'activeBuff',
        tags: [],
        fluff: 'You root yourself in place: forced movement, knockdown, and grapple slip past you, while a buffer of Temporary HP holds the line.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        // Source: Actives.md ~5238–5414. Immovable is a fixed 80 PP rider
        // (no scaling). Levels 1–2 cannot afford it; from L3 the leftover
        // PP fund Temporary HP. Duration is fixed at 2 Rounds.
        levels: buildLevels((lvl) => {
            const budget = lvl * 30;
            const IMMOVABLE_COST = 80;
            const tempHpFromLeftover = Math.max(0, budget - IMMOVABLE_COST);
            const hasImmovable = budget >= IMMOVABLE_COST;
            const duration = { kind: 'rounds' as const, rounds: 2 };
            if (!hasImmovable) {
                return activeBuffRow({
                    duration,
                    effectText: 'No effect at this Power rank — Immovable costs 80 PP and the budget is too low.',
                    mechanics: { duration: 'untilNextTurn' },
                });
            }
            return activeBuffRow({
                duration,
                effectText: `For **2 Rounds** you become **Immovable** and gain **${tempHpFromLeftover} Temporary HP**. While Immovable you ignore Push, Pull, Prone, forced movement, and grapple-based forced moves.`,
                specials: [{ key: 'immovable', target: 'self' }],
                mechanics: {
                    tempHP: String(tempHpFromLeftover),
                    duration: 'untilNextTurn',
                },
            });
        }),
    },
    {
        templateId: 'ab-special-overdrive',
        templateName: 'Special Overdrive',
        name: 'Active Buff: Special Overdrive',
        subfamily: 'special-overdrive',
        category: 'activeBuff',
        tags: [],
        fluff: 'A chosen Special on your attacks presses harder while the buff is active.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const inc = activeBuffSpecialIncrease(lvl);
            const poolInc = activeBuffSpecialIncrease(lvl, 'challenge');
            const effectText = inc === 0
                ? 'No effect. The first qualifying hit each round increases an already existing chosen Special, and this Power Level has not reached that milestone.'
                : poolInc === inc
                    ? `On the first qualifying hit each round, increase one already existing chosen Special by **+${inc}**. This does nothing if that Special is not already present.`
                    : `On the first qualifying hit each round, increase one already existing chosen Special by **+${inc}**, or **+${poolInc}** for Challenge, Disoriented, Soulburn, or Weaken. This does nothing if that Special is not already present.`;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText,
                mechanics: inc === 0
                    ? { duration: 'masteryRankRounds' }
                    : {
                        modifySpecial: {
                            type: 'chosen',
                            mode: 'increaseExisting',
                            amount: inc,
                            poolAmount: poolInc,
                        },
                        duration: 'masteryRankRounds',
                    },
            });
        }),
    },
    {
        templateId: 'ab-damage-aura',
        templateName: 'Damage Aura',
        name: 'Active Buff: Damage Aura',
        subfamily: 'aura',
        category: 'activeBuff',
        tags: [],
        fluff:
            '**Retired (Batch 8):** Legacy Damage Aura is unavailable for new selection. Kept only for existing owned items / Artifact grants pending Batch 9 redesign.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const r = AURA_BAND_RADIUS[lvl - 1];
            const dice = AURA_DAMAGE[lvl - 1];
            return activeBuffRow({
                aoe: { shape: 'aura', radiusM: r, targetFilter: 'enemies', center: 'self' },
                duration: DURATION_MR_ROUNDS,
                effectText: `At the end of each of your turns, enemies within **${r} m** take **${dice} damage**.`,
                mechanics: { auraPayload: { kind: 'damage', dice, targets: 'enemies', radiusM: r }, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-healing-aura',
        templateName: 'Healing Aura',
        name: 'Active Buff: Healing Aura',
        subfamily: 'aura',
        category: 'activeBuff',
        tags: [],
        fluff: 'Retired in R-05: ordinary HP healing auras were removed.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels(() =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: R05_RETIRED_HEALING_BUFF_TEXT,
                mechanics: {},
            }),
        ),
    },
    // Active Buff Auras never apply or increase Specials (Rules/Canonical/ActiveBuffs.md).
    // Special interaction is Active Buff: Special Overdrive only; Passive Special Aura lives in passives.
    {
        templateId: 'ab-growth-form',
        templateName: 'Growth Form',
        name: 'Active Buff: Growth Form',
        subfamily: 'form',
        category: 'activeBuff',
        tags: [],
        fluff: 'You swell with titanic mass — bigger, stronger, harder to move, but easier to hit.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        // Damage + Armor are paid axes; the size/footprint/reach/stability rider
        // and the Evade/Initiative/Physical-skill drawbacks are the form package.
        // Token resize, reach, forced-movement reduction, and Prone resistance
        // are applied from mechanics.growthForm.
        levels: buildLevels((lvl) => {
            const dmg = `${lvl}d8`;
            const armor = GF_ARMOR[lvl - 1];
            const evadePen = GF_EVADE_PEN[lvl - 1];
            const initPen = GF_INIT_PEN[lvl - 1];
            const physPen = GF_PHYS_PEN[lvl - 1];
            const stage = growthStageForLevel(lvl);
            const drawbacks: string[] = [`**-${evadePen} Evade**`];
            if (initPen > 0) drawbacks.push(`**-${initPen} Initiative**`);
            if (physPen > 0) drawbacks.push(`**-${physPen}d8 Physical Skills** (except Strength and Body)`);
            const reachPart = stage.reachBonusM > 0 ? ` **${stage.sizeStage}** (${stage.footprintHexes} hexes, +${stage.reachBonusM} m Reach).` : ` **${stage.sizeStage}** (${stage.footprintHexes} hex).`;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **+${dmg} Damage** and **+${armor} Armor**.${reachPart} Drawback: ${drawbacks.join(', ')}.`,
                mechanics: {
                    damageRider: { flat: `+${dmg}` },
                    armor,
                    evade: -evadePen,
                    initiativeD8: initPen > 0 ? -initPen : undefined,
                    growthForm: {
                        sizeStage: stage.sizeStage,
                        footprintHexes: stage.footprintHexes,
                        reachBonusM: stage.reachBonusM,
                        pushReductionM: stage.pushReductionM,
                        proneImmunity: stage.proneImmunity,
                        physicalSkillPenaltyD8: physPen,
                    },
                    duration: 'masteryRankRounds',
                },
            });
        }),
    },

    // ─── New catalog lines from Rules/ (2026-07) ─────────────────────────
    {
        templateId: 'ab-summon-damage-aura',
        templateName: 'Summon Damage Aura',
        name: 'Active Buff: Summon Damage Aura',
        subfamily: 'summon-aura',
        category: 'activeBuff',
        tags: [],
        fluff: 'Your summons strike harder while they fight inside your bonded aura.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const dice = SUMMON_DMG_AURA[lvl - 1]!;
            const r = SUMMON_AURA_RADIUS[lvl - 1]!;
            return activeBuffRow({
                type: 'Active Buff',
                aoe: { shape: 'aura', radiusM: r, targetFilter: 'allies', center: 'self', note: 'own summons only' },
                duration: DURATION_MR_ROUNDS,
                effectText: `Own Summons within **${r} m** gain **+${dice}d8 Damage** on their attacks.`,
                mechanics: {
                    duration: 'masteryRankRounds',
                    summonDamageAura: { dice, radiusM: r },
                },
            });
        }),
    },
    {
        templateId: 'ab-summon-armor-aura',
        templateName: 'Summon Armor Aura',
        name: 'Active Buff: Summon Armor Aura',
        subfamily: 'summon-aura',
        category: 'activeBuff',
        tags: [],
        fluff: 'Your summons harden while they fight inside your bonded aura.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const armor = SUMMON_ARMOR_AURA[lvl - 1]!;
            const r = SUMMON_AURA_RADIUS[lvl - 1]!;
            return activeBuffRow({
                type: 'Active Buff',
                aoe: { shape: 'aura', radiusM: r, targetFilter: 'allies', center: 'self', note: 'own summons only' },
                duration: DURATION_MR_ROUNDS,
                effectText: `Own Summons within **${r} m** gain **+${armor} Armor**.`,
                mechanics: {
                    duration: 'masteryRankRounds',
                    summonArmorAura: { armor, radiusM: r },
                },
            });
        }),
    },
    {
        templateId: 'ab-thorns',
        templateName: 'Thorns',
        name: 'Active Buff: Thorns',
        subfamily: 'thorns',
        category: 'activeBuff',
        tags: [],
        fluff: 'For a short fight you answer every final wound with sharp retaliation.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Gain **Thorns ${lvl}d8**. When you take final HP damage, deal that much (capped by the loss) to the source.`,
                mechanics: { duration: 'masteryRankRounds', thornsDice: lvl },
            }),
        ),
    },
    {
        templateId: 'ab-invisibility',
        templateName: 'Invisibility',
        name: 'Active Buff: Invisibility',
        subfamily: 'invisibility',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Temporary Invisibility Bonus for Mastery Rank rounds. Obscures Normal Combat Awareness (and Darkvision). ' +
            'Stacks with Passive: Invisibility (add both bonuses). Detection TN uses (4×MR)+Bonus−(Lost Bars×MR); Stealth stays separate. ' +
            'Attacking does not interrupt Invisibility. Does not obscure Special Combat Senses by itself.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText:
                    `Gain **+${lvl} Invisibility Bonus** (stacks with Passive: Invisibility). ` +
                    `Obscures Normal Combat Awareness (and Darkvision). Direct attackers need Perception or cannot target you this turn. ` +
                    `Attacking does not interrupt Invisibility; observers use normal Perception.`,
                mechanics: {
                    duration: 'masteryRankRounds',
                    invisibilityBonus: lvl,
                },
            }),
        ),
    },
    {
        templateId: 'ab-reinforced-parry',
        templateName: 'Parry Recovery',
        name: 'Active Buff: Parry Recovery',
        subfamily: 'parry',
        category: 'activeBuff',
        tags: [],
        fluff: 'Requires Parry Passive. Spent Parry returns after a Martial or Spell Parry, up to a per-round cap.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const regain = REINFORCED_PARRY[lvl - 1]!;
            return activeBuffRow({
                type: 'Active Buff, Parry',
                duration: DURATION_MR_ROUNDS,
                effectText:
                    `Requires **Parry** Passive. After you spend Parry against a Martial Attack or Spell, regain up to **${regain}** total Parry per Round. You cannot regain more than you spent, and the Pool cannot exceed the amount with which you entered Parry that Turn.`,
                mechanics: { duration: 'masteryRankRounds', parryRecoveryPerRound: regain },
            });
        }),
    },
    {
        templateId: 'ab-intensified-absorption',
        templateName: 'Absorption Stone Increase',
        name: 'Active Buff: Absorption Stone Increase',
        subfamily: 'absorption',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Requires Absorption Passive. On the first eligible Absorption trigger each Round, grant extra Temporary Colorless Stones (within the Passive four-trigger Combat limit).',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const extra = INTENSIFIED_ABSORPTION[lvl - 1]!;
            const noun = extra === 1 ? 'Stone' : 'Stones';
            return activeBuffRow({
                type: 'Active Buff, Absorption',
                duration: DURATION_MR_ROUNDS,
                effectText:
                    `Requires **Absorption** Passive. First eligible Absorption trigger per Round grants **+${extra} Colorless ${noun}**.`,
                mechanics: {
                    duration: 'masteryRankRounds',
                    absorptionStoneIncrease: extra,
                },
            });
        }),
    },
    {
        templateId: 'ab-reinforced-damage-negation',
        templateName: 'Damage Negation Pool',
        name: 'Active Buff: Damage Negation Pool',
        subfamily: 'damage-negation',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Requires slotted Passive: Damage Negation (even at 0 Reserve). Separate Temporary DN pool equal to Buff PL each Round: refresh at Preparation while maintained, unused expires at Round End.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) =>
            activeBuffRow({
                type: 'Active Buff, Damage Negation',
                duration: DURATION_MR_ROUNDS,
                effectText:
                    `Requires slotted **Passive: Damage Negation**. During activation Preparation and each later Preparation while maintained, gain **${lvl} Temporary Damage Negation** for that Round. ` +
                    `Unused points expire at Round End. Spend before the Passive Reserve.`,
                mechanics: {
                    damageNegation: lvl,
                    damageNegationPoolMax: lvl,
                    duration: 'masteryRankRounds',
                },
            }),
        ),
    },

    // ─── Offensive expansion 2026-10-24 ───────────────────────────────────
    {
        templateId: 'ab-armor-reduction',
        templateName: 'Armor Reduction',
        name: 'Active Buff: Armor Reduction',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Your own eligible damaging Martial and Spell Attacks ignore printed Armor. Not Damage Reduction, not Corrode, and not the group Armor Reduction Aura.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const amount = AB_ARMOR_REDUCTION[lvl - 1]!;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Your eligible damaging Martial and Spell Attacks ignore **${amount} Armor** (effective Armor floors at 0).`,
                mechanics: { armorReduction: amount, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-enemy-evade-reduction',
        templateName: 'Enemy Evade Reduction',
        name: 'Active Buff: Enemy Evade Reduction',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Only against your own eligible Martial Attack Rolls: reduce the Evade counted for each target. Does not change the target\'s stored Evade or Spell TNs.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const amount = AB_ENEMY_EVADE_REDUCTION[lvl - 1]!;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Against your eligible Martial Attack Rolls, each target\'s effective Evade is reduced by **${amount}** (floor 0). No effect on Spell TN.`,
                mechanics: { enemyEvadeReduction: amount, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-special-amplification',
        templateName: 'Special Amplification',
        name: 'Active Buff: Special Amplification',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff: 'For a few Rounds, strengthen every numeric Special your attacks deliver. Stacks with Passive: Special Amplification.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const amp = Math.ceil(lvl / 2);
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Your eligible attack-delivered existing **Special(X)** gains **+${amp}** on successful application. Stacks with Passive: Special Amplification.`,
                mechanics: { specialAmplificationBuff: amp, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-mending-surge',
        templateName: 'Mending Surge',
        name: 'Active Buff: Mending Surge',
        subfamily: 'support',
        category: 'activeBuff',
        tags: [],
        fluff: 'For a few Rounds, every Restoration you use can reopen more Scarred Bars, and every Cleanse you apply grows stronger.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const bars = Math.ceil(lvl / 4);
            const cleanse = Math.ceil(lvl / 2);
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText:
                    `Each Restoration use **may** restore up to **+${bars} more Scarred Bar${bars === 1 ? '' : 's'}**. ` +
                    `Only Bars actually restored count against your Restoration Limit. Every Cleanse you apply **+${cleanse}**.`,
                mechanics: { mendingSurgeBars: bars, mendingSurgeCleanse: cleanse, duration: 'masteryRankRounds' },
            });
        }),
    },
    {
        templateId: 'ab-spell-resistance-piercing',
        templateName: 'Spell Resistance Piercing',
        name: 'Active Buff: Spell Resistance Piercing',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Your own Spells ignore a portion of target Spell Resistance. Does not lower Base Spell TN, Paid Raises, or other casters\' TNs.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const amount = AB_SR_PIERCING[lvl - 1]!;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText: `Your Spells ignore **${amount} Spell Resistance** on each target (SR floors at 0). Base Spell TN and Paid Raises are unchanged.`,
                mechanics: { spellResistancePiercing: amount, duration: 'masteryRankRounds' },
            });
        }),
    },
    // Active Buff: Maximization removed (rule change 2026-12-21): Maximization comes only
    // from the Vitality Stone Ability (Premium).
    {
        templateId: 'ab-armor-reduction-aura',
        templateName: 'Armor Reduction Aura',
        name: 'Active Buff: Armor Reduction Aura',
        subfamily: 'offensive-aura',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Hostile creatures inside your aura have reduced effective Armor when you or an ally hits them with an eligible damaging Martial or Spell Attack. No cast roll, no Corrode, no end-of-turn pulse. Same-name auras take the highest reduction.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const reduction = AB_AR_AURA_VALUE[lvl - 1]!;
            const radiusM = AB_AR_AURA_RADIUS[lvl - 1]!;
            return activeBuffRow({
                aoe:
                    reduction > 0
                        ? { shape: 'aura', radiusM, targetFilter: 'enemies', center: 'self' }
                        : { shape: 'none' },
                duration: DURATION_MR_ROUNDS,
                effectText:
                    reduction === 0
                        ? 'No effect at this PL; unavailable for selection.'
                        : `Hostile creatures within **${radiusM} m** have **${reduction}** less effective Armor against eligible damaging Martial/Spell Attacks by you or your allies (highest same-name aura wins).`,
                mechanics:
                    reduction === 0
                        ? { duration: 'masteryRankRounds' }
                        : {
                              armorReductionAura: { reduction, radiusM },
                              duration: 'masteryRankRounds',
                          },
            });
        }),
    },
    {
        templateId: 'ab-allied-damage-aura',
        templateName: 'Allied Damage Aura',
        name: 'Active Buff: Allied Damage Aura',
        subfamily: 'offensive-aura',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Other allied non-Summon creatures standing in your aura add bonus damage dice to their own eligible damaging Martial/Spell Attacks. Never benefits you or any Summon. Distinct from Damage Aura and Summon Damage Aura.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const dice = AB_ALLIED_DMG_DICE[lvl - 1]!;
            const radiusM = AB_ALLIED_DMG_RADIUS[lvl - 1]!;
            return activeBuffRow({
                aoe:
                    dice > 0
                        ? {
                              shape: 'aura',
                              radiusM,
                              targetFilter: 'allies',
                              center: 'self',
                              note: 'other allied non-summons only',
                          }
                        : { shape: 'none' },
                duration: DURATION_MR_ROUNDS,
                effectText:
                    dice === 0
                        ? 'No effect at this PL; unavailable for selection.'
                        : `Other allied non-Summon creatures within **${radiusM} m** gain **+${dice}d8** on their eligible damaging Martial/Spell Attacks (highest same-name aura wins; not you or Summons).`,
                mechanics:
                    dice === 0
                        ? { duration: 'masteryRankRounds' }
                        : {
                              alliedDamageAura: { dice, radiusM },
                              duration: 'masteryRankRounds',
                          },
            });
        }),
    },
    {
        templateId: 'ab-area-expansion',
        templateName: 'Area Expansion',
        name: 'Active Buff: Area Expansion',
        subfamily: 'offensive',
        category: 'activeBuff',
        tags: [],
        fluff:
            'Expands your own eligible instantaneous circular AoE radius. Does not affect lines, cones, walls, auras, persistent zones, or single-target attacks. Anti-stack: take the larger of this bonus or Intellect Stone Range & AoE Boost radius — never sum them.',
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const meters = AB_AREA_EXPANSION_M[lvl - 1]!;
            return activeBuffRow({
                duration: DURATION_MR_ROUNDS,
                effectText:
                    meters === 0
                        ? 'No effect at this PL; unavailable for selection.'
                        : `Your eligible instantaneous circular AoEs gain **+${meters} m** radius (larger of this or Intellect Stone AoE radius bonus; do not stack).`,
                mechanics:
                    meters === 0
                        ? { duration: 'masteryRankRounds' }
                        : { areaExpansionM: meters, duration: 'masteryRankRounds' },
            });
        }),
    },
    // --- Special Auras (Batch 8 / Z05) — Canonical ActiveBuffs.md 2026-11-04 ---
    // Exact playtest PL / radius / Special tables. Owner immune; all other creatures affected.
    ...specialAuraTemplates(),
];

/** Canonical Special Aura progressions (14 Powers). `null` = Unavailable. Source: docs/Rules/Canonical/ActiveBuffs.md */
function specialAuraTemplates(): PowerTemplate[] {
    type Row = { radiusM: number; rank: number } | null;

    const make = (
        templateId: string,
        templateName: string,
        special:
            | 'blight'
            | 'challenge'
            | 'corrode'
            | 'disoriented'
            | 'expose'
            | 'hex'
            | 'lacerate'
            | 'mark'
            | 'root'
            | 'ruin'
            | 'slow'
            | 'soulburn'
            | 'sundered'
            | 'weaken',
        table: Row[],
        titled: string,
    ): PowerTemplate => ({
        templateId,
        templateName,
        name: `Active Buff: ${templateName}`,
        subfamily: 'special-aura',
        category: 'activeBuff',
        tags: [],
        fluff: `A moving, indiscriminate ${titled}(X) field centered on its owner. Automatic Special application; owner immune; allies are not. Free Preparation activation; occupies the single Active Buff slot; no maintenance Actions.`,
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const row = table[lvl - 1];
            if (!row) {
                return activeBuffRow({
                    duration: DURATION_MR_ROUNDS,
                    effectText: `Not enough PP for a legal **${templateName}** at this Power Level.`,
                    mechanics: { specialAuraUnavailable: true, duration: 'masteryRankRounds' },
                });
            }
            return activeBuffRow({
                aoe: {
                    shape: 'aura',
                    radiusM: row.radiusM,
                    targetFilter: 'allCreatures',
                    center: 'self',
                },
                duration: DURATION_MR_ROUNDS,
                effectText: `Apply **${titled}(${row.rank})** automatically to every creature in the Aura (excluding its caster), once per Round.`,
                specials: [{ key: special, rank: row.rank }],
                mechanics: {
                    activeSpecialAura: {
                        special,
                        rank: row.rank,
                        radiusM: row.radiusM,
                    },
                    duration: 'masteryRankRounds',
                },
            });
        }),
    });

    return [
    make('ab-blight-aura', 'Blight Aura', 'blight', [
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 4 },
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 7 },
        { radiusM: 2, rank: 8 },
        { radiusM: 2, rank: 9 },
        { radiusM: 2, rank: 10 },
        { radiusM: 2, rank: 10 },
        { radiusM: 3, rank: 10 },
        { radiusM: 3, rank: 11 },
        { radiusM: 3, rank: 12 },
        { radiusM: 3, rank: 13 },
        { radiusM: 3, rank: 13 },
        { radiusM: 3, rank: 14 },
        { radiusM: 3, rank: 15 },
        { radiusM: 3, rank: 15 },
    ], 'Blight'),
    make('ab-challenge-aura', 'Challenge Aura', 'challenge', [
        null,
        null,
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
    ], 'Challenge'),
    make('ab-corrode-aura', 'Corrode Aura', 'corrode', [
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 4 },
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 6 },
        { radiusM: 2, rank: 6 },
        { radiusM: 2, rank: 7 },
        { radiusM: 3, rank: 7 },
        { radiusM: 3, rank: 7 },
        { radiusM: 3, rank: 8 },
        { radiusM: 3, rank: 8 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 10 },
        { radiusM: 3, rank: 10 },
    ], 'Corrode'),
    make('ab-disoriented-aura', 'Disoriented Aura', 'disoriented', [
        null,
        null,
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 3, rank: 2 },
        { radiusM: 3, rank: 2 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 4 },
    ], 'Disoriented'),
    make('ab-expose-aura', 'Expose Aura', 'expose', [
        null,
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 4 },
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 6 },
        { radiusM: 3, rank: 6 },
        { radiusM: 3, rank: 6 },
        { radiusM: 3, rank: 7 },
        { radiusM: 3, rank: 7 },
        { radiusM: 3, rank: 7 },
        { radiusM: 3, rank: 8 },
        { radiusM: 3, rank: 8 },
        { radiusM: 3, rank: 9 },
    ], 'Expose'),
    make('ab-hex-aura', 'Hex Aura', 'hex', [
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 5 },
        { radiusM: 3, rank: 5 },
        { radiusM: 3, rank: 5 },
        { radiusM: 3, rank: 5 },
    ], 'Hex'),
    make('ab-lacerate-aura', 'Lacerate Aura', 'lacerate', [
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 15 },
        { radiusM: 2, rank: 20 },
        { radiusM: 2, rank: 25 },
        { radiusM: 2, rank: 30 },
        { radiusM: 2, rank: 35 },
        { radiusM: 2, rank: 40 },
        { radiusM: 2, rank: 45 },
        { radiusM: 3, rank: 45 },
        { radiusM: 3, rank: 45 },
        { radiusM: 3, rank: 50 },
        { radiusM: 3, rank: 55 },
        { radiusM: 3, rank: 55 },
        { radiusM: 3, rank: 60 },
        { radiusM: 3, rank: 60 },
        { radiusM: 3, rank: 65 },
    ], 'Lacerate'),
    make('ab-mark-aura', 'Mark Aura', 'mark', [
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 4 },
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 6 },
        { radiusM: 2, rank: 7 },
        { radiusM: 2, rank: 8 },
        { radiusM: 2, rank: 9 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 10 },
        { radiusM: 3, rank: 11 },
        { radiusM: 3, rank: 11 },
        { radiusM: 3, rank: 12 },
        { radiusM: 3, rank: 12 },
        { radiusM: 3, rank: 13 },
    ], 'Mark'),
    make('ab-root-aura', 'Root Aura', 'root', [
        null,
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 4 },
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 6 },
        { radiusM: 2, rank: 6 },
        { radiusM: 2, rank: 7 },
        { radiusM: 3, rank: 7 },
        { radiusM: 3, rank: 7 },
        { radiusM: 3, rank: 8 },
        { radiusM: 3, rank: 8 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 10 },
        { radiusM: 3, rank: 10 },
    ], 'Root'),
    make('ab-ruin-aura', 'Ruin Aura', 'ruin', [
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 6 },
        { radiusM: 2, rank: 8 },
        { radiusM: 2, rank: 10 },
        { radiusM: 2, rank: 12 },
        { radiusM: 2, rank: 14 },
        { radiusM: 2, rank: 16 },
        { radiusM: 2, rank: 18 },
        { radiusM: 2, rank: 18 },
        { radiusM: 2, rank: 20 },
        { radiusM: 2, rank: 22 },
        { radiusM: 2, rank: 22 },
        { radiusM: 2, rank: 24 },
        { radiusM: 2, rank: 24 },
        { radiusM: 2, rank: 26 },
        { radiusM: 2, rank: 26 },
    ], 'Ruin'),
    make('ab-slow-aura', 'Slow Aura', 'slow', [
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 4 },
        { radiusM: 2, rank: 5 },
        { radiusM: 2, rank: 6 },
        { radiusM: 2, rank: 7 },
        { radiusM: 2, rank: 8 },
        { radiusM: 2, rank: 9 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 9 },
        { radiusM: 3, rank: 10 },
        { radiusM: 3, rank: 11 },
        { radiusM: 3, rank: 11 },
        { radiusM: 3, rank: 12 },
        { radiusM: 3, rank: 12 },
        { radiusM: 3, rank: 13 },
    ], 'Slow'),
    make('ab-soulburn-aura', 'Soulburn Aura', 'soulburn', [
        null,
        null,
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 3, rank: 2 },
        { radiusM: 3, rank: 2 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 4 },
    ], 'Soulburn'),
    make('ab-sundered-aura', 'Sundered Aura', 'sundered', [
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 3 },
        { radiusM: 2, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 4 },
        { radiusM: 3, rank: 5 },
        { radiusM: 3, rank: 5 },
        { radiusM: 3, rank: 5 },
        { radiusM: 3, rank: 5 },
    ], 'Sundered'),
    make('ab-weaken-aura', 'Weaken Aura', 'weaken', [
        null,
        null,
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 1 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 2, rank: 2 },
        { radiusM: 3, rank: 2 },
        { radiusM: 3, rank: 2 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 3 },
        { radiusM: 3, rank: 4 },
    ], 'Weaken'),
    ];
}
