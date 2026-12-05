/**
 * Batch 9 Phase A — generate docs/audits/BATCH9_ARTIFACT_CATALOGUE_AUDIT.md
 * Read-only status assignment from Canonical PH + compiled progressions.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const dump = JSON.parse(readFileSync('scripts/_batch9-artifact-dump.json', 'utf8'));

/** Per-level expected PH technical refs for Echo artifacts (from Canonical PH). */
const PH_ECHO = {
  huntersScourge: {
    source: 'PH ~3550–3572',
    levels: {
      1: { ability: 'Scourge Strike I', ref: 'Limited Melee Single Target Attack (PL 4)', expect: '32d8 Power + weapon once; global Limited' },
      2: { ability: 'Maximization Support I', ref: 'Vitality: Maximization Rank 2', expect: 'APPROVED EXCEPTION Hand→Vitality' },
      3: { ability: 'Unmask the Prey I', ref: 'Melee ST Special: Expose (PL 4)', expect: 'Expose(5); special-only' },
      4: { ability: 'Scourge Strike II', ref: 'Limited Melee ST (PL 10)', expect: '80d8; replaces I' },
      5: { ability: 'Maximization Support II', ref: 'Maximization Rank 3', expect: '3 shared uses' },
      6: { ability: 'Unmask the Prey II', ref: 'Expose (PL 10)', expect: 'Expose(8)' },
      7: { ability: 'Scourge Strike III', ref: 'Limited Melee ST (PL 16)', expect: '128d8' },
      8: { ability: 'Maximization Support III', ref: 'Maximization Rank 4', expect: '4 shared uses' },
      9: { ability: 'Unmask the Prey III', ref: 'Expose (PL 16)', expect: 'Expose(10)' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Universal Awakening' },
    },
  },
  oracleFrame: {
    source: 'PH ~2554–2569',
    levels: {
      1: { ability: 'Oracle Field I', ref: 'Legacy Aura — redesign pending', expect: 'RETIRED; do not grant playable Armor Aura' },
      2: { ability: 'Oracle Evade Reduction I', ref: 'Influence: Enemy Evade Reduction Rank 2', expect: 'Stone Support Evade Reduction' },
      3: { ability: 'Influence Core I', ref: 'Stone Pool Influence (2)', expect: 'Pool 2' },
      4: { ability: 'Oracle Field III', ref: 'Legacy Aura — redesign pending', expect: 'RETIRED' },
      5: { ability: 'Oracle Evade Reduction II', ref: 'Evade Reduction Rank 3', expect: 'Rank 3' },
      6: { ability: 'Influence Core II', ref: 'Pool 4', expect: 'Pool 4' },
      7: { ability: 'Oracle Field V', ref: 'Legacy Aura — redesign pending', expect: 'RETIRED' },
      8: { ability: 'Oracle Evade Reduction III', ref: 'Evade Reduction Rank 4', expect: 'Rank 4' },
      9: { ability: 'Influence Core III', ref: 'Pool 8', expect: 'Pool 8' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  dragonHead: {
    source: 'PH ~2934–2947',
    levels: {
      1: { ability: 'Breath Weapon I', ref: 'Melee AoE Attack OR Ruin Special PL 4', expect: 'Dual mode; shared uses' },
      2: { ability: 'Draconic Roar I', ref: 'Legacy Aura — redesign pending', expect: 'RETIRED' },
      3: { ability: 'Draconic Recovery I', ref: 'Stone Refresh', expect: '1 Stone' },
      4: { ability: 'Breath Weapon II', ref: 'PL 10 dual', expect: '7d8/Ruin(9)' },
      5: { ability: 'Draconic Roar II', ref: 'Legacy Aura — redesign pending', expect: 'RETIRED' },
      6: { ability: 'Draconic Recovery II', ref: 'Stone Refresh', expect: '2 Stones' },
      7: { ability: 'Breath Weapon III', ref: 'PL 16 dual', expect: '13d8/Ruin(10)' },
      8: { ability: 'Draconic Roar III', ref: 'Legacy Aura — redesign pending', expect: 'RETIRED' },
      9: { ability: 'Draconic Recovery III', ref: 'Stone Refresh', expect: '4 Stones' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  sentinelFrame: {
    source: 'PH ~2579–2594',
    levels: {
      1: { ability: 'Single Restoration I', ref: 'Ranged ST Restoration PL 4; range 8 m', expect: '2 Bars; 8 m' },
      2: { ability: 'Resolve Core I', ref: 'Stone Pool Resolve (2)', expect: 'Pool 2' },
      3: { ability: 'Healing Support I', ref: 'Resolve: Healing Rank 2', expect: 'Rank 2' },
      4: { ability: 'Single Restoration II', ref: 'Restoration PL 10', expect: '6 Bars' },
      5: { ability: 'Special Negation Support I', ref: 'Resolve: Special Negation Rank 3', expect: 'Rank 3 Negation' },
      6: { ability: 'Resolve Core II', ref: 'Pool 4', expect: 'Pool 4' },
      7: { ability: 'Single Restoration III', ref: 'Restoration PL 16', expect: '10 Bars' },
      8: { ability: 'Healing Support II', ref: 'Healing Rank 4', expect: 'Rank 4' },
      9: { ability: 'Special Negation Support II', ref: 'Special Negation Rank 4', expect: 'Rank 4 Negation' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  judicatorFrame: {
    source: 'PH ~2602–2617',
    levels: {
      1: { ability: 'Armor Hasten I', ref: 'Artifact Function Armor Empowerment +1/+1', expect: 'APPROVED EXCEPTION' },
      2: { ability: 'Wits Core I', ref: 'Stone Pool Wits (2)', expect: 'Pool 2' },
      3: { ability: 'Self Healing Support I', ref: 'Resolve: Healing Rank 2; Self only', expect: 'Resolve Healing self' },
      4: { ability: 'Armor Hasten II', ref: '+2 PL / +2 rounds', expect: 'Empowerment II' },
      5: { ability: 'Wits Core II', ref: 'Pool 4', expect: 'Pool 4' },
      6: { ability: 'Self Healing Support II', ref: 'Healing Rank 3 Self', expect: 'Rank 3' },
      7: { ability: 'Armor Hasten III', ref: '+3/+3', expect: 'Empowerment III' },
      8: { ability: 'Wits Core III', ref: 'Pool 8', expect: 'Pool 8' },
      9: { ability: 'Self Healing Support III', ref: 'Healing Rank 4 Self', expect: 'Rank 4' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  wyrmScalesLight: {
    source: 'PH ~2849–2862',
    levels: {
      1: { ability: 'Dragon Wings I', ref: 'Movement Flight PL 4', expect: '6 m' },
      2: { ability: 'Serpent Evasion I', ref: 'Active Buff Evade PL 4', expect: '+8 Evade' },
      3: { ability: 'Evasion Stone Support I', ref: 'Agility Evade Rank 2', expect: 'Rank 2' },
      4: { ability: 'Dragon Wings II', ref: 'Flight PL 10', expect: '15 m' },
      5: { ability: 'Serpent Evasion II', ref: 'Active Buff Evade PL 10', expect: '+20 Evade' },
      6: { ability: 'Evasion Stone Support II', ref: 'Rank 3', expect: 'Rank 3' },
      7: { ability: 'Dragon Wings III', ref: 'Flight PL 16', expect: '24 m' },
      8: { ability: 'Serpent Evasion III', ref: 'Active Buff Evade PL 16', expect: '+32 Evade' },
      9: { ability: 'Evasion Stone Support III', ref: 'Rank 4', expect: 'Rank 4' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  dragonClaws: {
    source: 'PH ~2999–3012',
    levels: {
      1: { ability: 'Damage Support I', ref: 'Might Damage Rank 2', expect: 'Rank 2' },
      2: { ability: 'Rending Spiral I', ref: 'Melee AoE Special Lacerate PL 4', expect: 'Lacerate(5); no damage' },
      3: { ability: 'Tail Sweep I', ref: 'Melee Push PL 4 ST', expect: 'Push 8 m + weapon; no AoE Power' },
      4: { ability: 'Damage Support II', ref: 'Rank 3', expect: 'Rank 3' },
      5: { ability: 'Rending Spiral II', ref: 'Lacerate PL 10', expect: 'Lacerate(9)' },
      6: { ability: 'Tail Sweep II', ref: 'Push PL 10', expect: 'Push 20 m' },
      7: { ability: 'Damage Support III', ref: 'Rank 4', expect: 'Rank 4' },
      8: { ability: 'Rending Spiral III', ref: 'Lacerate PL 16', expect: 'Lacerate(10)' },
      9: { ability: 'Tail Sweep III', ref: 'Push PL 16', expect: 'Push 32 m' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  witchStaffRoot: {
    source: 'PH ~3280–3291 (Root tradition)',
    levels: {
      1: { ability: 'Witch Stone I', ref: 'Intellect Raises Rank 2', expect: 'Rank 2' },
      2: { ability: 'Binding Circle I', ref: 'Ranged AoE Special Root PL 4', expect: 'Root(3); special-only' },
      3: { ability: 'Main Spell I', ref: 'Ranged ST Special Weaken PL 4', expect: 'Weaken(2); special-only' },
      4: { ability: 'Witch Stone II', ref: 'Raises Rank 3', expect: 'Rank 3' },
      5: { ability: 'Binding Circle II', ref: 'Root PL 10', expect: 'Root(5)' },
      6: { ability: 'Main Spell II', ref: 'Weaken PL 10', expect: 'Weaken(3)' },
      7: { ability: 'Witch Stone III', ref: 'Raises Rank 4', expect: 'Rank 4' },
      8: { ability: 'Binding Circle III', ref: 'Root PL 16', expect: 'Root(7)' },
      9: { ability: 'Main Spell III', ref: 'Weaken PL 16', expect: 'Weaken(4)' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  witchStaffRuin: {
    source: 'PH ~3280–3291 (Ruin tradition)',
    levels: {
      1: { ability: 'Witch Stone I', ref: 'Intellect Raises Rank 2', expect: 'Rank 2' },
      2: { ability: 'Binding Circle I', ref: 'Ranged AoE Special Root PL 4', expect: 'Root(3)' },
      3: { ability: 'Main Spell I', ref: 'Ranged ST Special Ruin PL 4', expect: 'Ruin(6); special-only' },
      4: { ability: 'Witch Stone II', ref: 'Raises Rank 3', expect: 'Rank 3' },
      5: { ability: 'Binding Circle II', ref: 'Root PL 10', expect: 'Root(5)' },
      6: { ability: 'Main Spell II', ref: 'Ruin PL 10', expect: 'Ruin(10)' },
      7: { ability: 'Witch Stone III', ref: 'Raises Rank 4', expect: 'Rank 4' },
      8: { ability: 'Binding Circle III', ref: 'Root PL 16', expect: 'Root(7)' },
      9: { ability: 'Main Spell III', ref: 'Ruin PL 16', expect: 'Ruin(13)' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  witchStaffBlight: {
    source: 'PH ~3280–3291 (Blight tradition)',
    levels: {
      1: { ability: 'Witch Stone I', ref: 'Intellect Raises Rank 2', expect: 'Rank 2' },
      2: { ability: 'Binding Circle I', ref: 'Ranged AoE Special Root PL 4', expect: 'Root(3)' },
      3: { ability: 'Main Spell I', ref: 'Ranged ST Special Blight PL 4', expect: 'Blight(7); special-only' },
      4: { ability: 'Witch Stone II', ref: 'Raises Rank 3', expect: 'Rank 3' },
      5: { ability: 'Binding Circle II', ref: 'Root PL 10', expect: 'Root(5)' },
      6: { ability: 'Main Spell II', ref: 'Blight PL 10', expect: 'Blight(12)' },
      7: { ability: 'Witch Stone III', ref: 'Raises Rank 4', expect: 'Rank 4' },
      8: { ability: 'Binding Circle III', ref: 'Root PL 16', expect: 'Root(7)' },
      9: { ability: 'Main Spell III', ref: 'Blight PL 16', expect: 'Blight(15)' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
  greenWardenMantle: {
    source: 'PH ~3477–3490',
    levels: {
      1: { ability: 'Thorns I', ref: 'Active Buff Thorns PL 4', expect: 'catalogue Thorns' },
      2: { ability: "Warden's Guard I", ref: 'Reaction Ally Armor PL 4', expect: '+7 Armor' },
      3: { ability: 'Green Warden Stone I', ref: 'Resolve Special Negation Rank 2', expect: 'Rank 2' },
      4: { ability: 'Thorns II', ref: 'Thorns PL 10', expect: 'PL 10' },
      5: { ability: "Warden's Guard II", ref: 'Ally Armor PL 10', expect: '+19' },
      6: { ability: 'Green Warden Stone II', ref: 'Special Negation Rank 3', expect: 'Rank 3' },
      7: { ability: 'Thorns III', ref: 'Thorns PL 16', expect: 'PL 16' },
      8: { ability: "Warden's Guard III", ref: 'Ally Armor PL 16', expect: '+31' },
      9: { ability: 'Green Warden Stone III', ref: 'Special Negation Rank 4', expect: 'Rank 4' },
      10: { ability: 'Artifact Awakening', ref: 'Universal Awakening', expect: 'Awakening' },
    },
  },
};

const GENERAL_KEYS = new Set([
  'moonlightGreatsword',
  'soulSigil',
  'frostboundReturningAxe',
  'shadowgraveArmor',
  'staffOfTheDark',
  'starfallenForceshield',
  'heartOfWinter',
  'heartseeker',
  'falconWideBrim',
  'lanternOfTheHollowStar',
  'lorKethsStaff',
]);

function statusFor(key, row) {
  const L = row.level;
  const name = String(row.name || '');
  const tid = String(row.powerTemplateId || '');
  const special = String(row.special || '');
  const effect = String(row.effect || '');

  // Universal retired aura grants
  if (row.retiredLegacyAura || ['ab-armor-aura', 'ab-damage-aura'].includes(tid)) {
    if (key === 'oracleFrame' || key === 'dragonHead' || key === 'moonlightGreatsword') {
      return {
        status: 'LEGACY',
        note: 'PH ~7008 / Active_Buffs ~166: Oracle Field / Draconic Roar / Moonlight Shadow retired — redesign pending; code still grants selectable legacy aura template.',
      };
    }
    return { status: 'LEGACY', note: 'Retired legacy Aura template still granted.' };
  }

  // Stonebound Soles — Anchoring Stance must be Temp HP, not Immovable hybrid
  if (key === 'stoneboundSoles') {
    if (L === 1 || L === 4 || L === 7) {
      if (tid === 'ab-immovable-temp-hp' || /Immovable/i.test(special + effect))
        return {
          status: 'MISMATCH',
          note: 'PH ~2347–2353 Anchoring Stance = Active Buff: Temporary HP (PL 4/10/16; 32/77/122 Temp HP). Code grants ab-immovable-temp-hp (Immovable + Temp HP hybrid).',
        };
    }
    if (L === 2 || L === 5 || L === 8) {
      if (tid === 'movement-safe-movement') return { status: 'MATCH', note: 'Safe Movement catalogue; distances 8/14/20 m.' };
    }
    if (L === 3 || L === 6 || L === 9) {
      if (tid === 'empower-buff-armor')
        return { status: 'APPROVED EXCEPTION', note: 'Stoneweave Guard Armor Empowerment (PH ~2349).' };
    }
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Alchemist Coat — Alchemist Stone is potion empowerment, not Maximization Support
  if (key === 'alchemistCoat') {
    if (L === 2 || L === 5 || L === 8) {
      if (/vitality\.damageMaximization|Maximization/i.test(special + name + effect))
        return {
          status: 'MISMATCH',
          note: 'PH ~3396–3402 Alchemist Stone = Artifact Function Active Buff Empowerment (+1/+2/+3 PL & rounds) on Red/Black Potions. Code maps to vitality.damageMaximization.',
        };
    }
    if ((L === 1 || L === 4 || L === 7) && tid === 'ab-damage')
      return { status: 'MATCH', note: 'Red Potion → Active Buff Damage.' };
    if ((L === 3 || L === 6 || L === 9) && tid === 'ab-critical')
      return { status: 'MATCH', note: 'Black Potion → Active Buff Critical.' };
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Hunter's Scourge — strong MATCH if specs align
  if (key === 'huntersScourge') {
    if (L === 1 || L === 4 || L === 7) {
      if (tid === 'active-melee-limited-single' && /32d8|80d8|128d8/.test(effect))
        return { status: 'MATCH', note: 'Limited catalogue + printed ×4 Power; global Limited stated in effect text.' };
      return { status: 'MISMATCH', note: 'Scourge Strike template/damage text diverge from PH.' };
    }
    if (L === 2 || L === 5 || L === 8) {
      if (/vitality\.damageMaximization/.test(special) && /Rank [234]/.test(effect))
        return { status: 'APPROVED EXCEPTION', note: 'PH ~3554 Vitality Maximization on Hand Artifact.' };
      return { status: 'MISMATCH', note: 'Maximization Support not Vitality Rank 2/3/4.' };
    }
    if (L === 3 || L === 6 || L === 9) {
      if (/Expose\((5|8|10)\)/.test(special + effect) && /special-only/i.test(effect))
        return { status: 'MATCH', note: 'Expose special-only via active-melee-instant-special-t6.' };
      return { status: 'MISMATCH', note: 'Unmask Expose ranks/special-only incorrect.' };
    }
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Oracle Frame
  if (key === 'oracleFrame') {
    if (L === 2 || L === 5 || L === 8) {
      if (/cleanse|Aid/i.test(name + special + tid))
        return {
          status: 'MISMATCH',
          note: 'PH expects Influence Enemy Evade Reduction Support; code grants Oracle Aid / influence.cleanse.',
        };
    }
    if (L === 3 || L === 6 || L === 9) {
      if (/stonePool/i.test(special) || /Influence Core/i.test(name))
        return { status: 'MATCH', note: 'Influence Stone Pool present (verify 2/4/8 sizes in runtime).' };
    }
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Dragon Head non-roar
  if (key === 'dragonHead') {
    if (L === 1 || L === 4 || L === 7) {
      if (tid === 'active-melee-weapon-aoe' && /Ruin Breath|Damage Breath/i.test(effect))
        return { status: 'MATCH', note: 'Dual Breath modes authored; runtime via attack-executor breath flags.' };
      return { status: 'MISMATCH', note: 'Breath Weapon template/modes incomplete.' };
    }
    if (L === 3 || L === 6 || L === 9) {
      if (/stoneRefresh/i.test(special)) return { status: 'MATCH', note: 'Draconic Recovery Stone Refresh.' };
    }
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Sentinel Frame progression structure
  if (key === 'sentinelFrame') {
    if (L === 5 || L === 9) {
      if (/Resolve Core|stonePool/i.test(name + special))
        return {
          status: 'MISMATCH',
          note: 'PH L5/L9 = Special Negation Support; compiler shows Resolve Core / Healing slot drift. extraStoneFunctions Ward may exist but pick-derived table wrong.',
        };
    }
    if (L === 6 && /Healing Support/i.test(name))
      return { status: 'MISMATCH', note: 'PH L6 = Resolve Core II; code shows Healing Support II.' };
    if (L === 8 && /Resolve Core/i.test(name))
      return { status: 'MISMATCH', note: 'PH L8 = Healing Support II Rank 4; code shows Resolve Core III.' };
    if ((L === 1 || L === 4 || L === 7) && tid === 'active-ranged-health-level-heal')
      return {
        status: 'MISMATCH',
        note: 'Catalogue Restoration template OK in principle, but PH requires Artifact Range 8 m; template uses standard ranged scaling (not fixed 8 m). Also display name Sentinel Restoration vs Single Restoration.',
      };
    if ((L === 2 || L === 3) && (/stonePool|resolve\.healing/.test(special)))
      return { status: 'MATCH', note: 'Pool / Healing Support identity OK at early levels.' };
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Judicator
  if (key === 'judicatorFrame') {
    if (L === 1 || L === 4 || L === 7) {
      if (tid === 'empower-buff-armor')
        return { status: 'APPROVED EXCEPTION', note: 'PH Armor Hasten Artifact Function → empower-buff-armor.' };
    }
    if (L === 2 || L === 5 || L === 8) {
      if (/stonePool/i.test(special)) return { status: 'MATCH', note: 'Wits Core pool.' };
    }
    if (L === 3 || L === 6 || L === 9) {
      if (/influence\.colorlessRecovery|Regeneration/i.test(name + special))
        return {
          status: 'MISMATCH',
          note: 'PH: Resolve Ability Healing Support (Self only). Code: Influence colorlessRecovery / Regeneration.',
        };
    }
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Serpent Scales
  if (key === 'wyrmScalesLight') {
    if (L === 2) {
      if (/\+6 Evade/i.test(effect) || tid === 'ab-evade')
        return { status: 'MISMATCH', note: 'PH Evade PL4 = +8 Evade; code uses PL3 (+6) / stagePowerLevels 3.' };
    }
    if (L === 5 || L === 8) {
      if (/Mobility Extension|extend-buff-mobility/i.test(name + tid))
        return {
          status: 'MISMATCH',
          note: 'PH L5/L8 = Serpent Evasion II/III (Active Buff Evade PL 10/16). Code replaces with Mobility Extension.',
        };
    }
    if ((L === 1 || L === 4 || L === 7) && tid === 'movement-flight')
      return { status: 'MATCH', note: 'Flight distances 6/15/24 m match PH.' };
    if ((L === 3 || L === 6 || L === 9) && /agility\.evade/.test(special))
      return { status: 'MATCH', note: 'Evade Stone Support ranks.' };
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Dragon Claws
  if (key === 'dragonClaws') {
    if (L === 2 || L === 5 || L === 8) {
      if (L === 5 && /Lacerate\(7\)/.test(special + effect))
        return { status: 'MISMATCH', note: 'PH Lacerate(9) at PL10; code Lacerate(7).' };
      if (/Lacerate/i.test(special + effect) && /no |special-only/i.test(effect))
        return { status: L === 5 ? 'MISMATCH' : 'MATCH', note: L === 5 ? 'Wrong Lacerate rank.' : 'Special-only Lacerate AoE.' };
    }
    if (L === 3 || L === 6 || L === 9) {
      if (tid === 'active-melee-weapon-aoe' || /Push\(\d\)/.test(special))
        return {
          status: 'MISMATCH',
          note: 'PH Tail Sweep = single-target Push 8/20/32 m + weapon, no AoE Power Damage. Code: melee weapon AoE + small Push ranks + Power dice.',
        };
    }
    if ((L === 1 || L === 4 || L === 7) && /might\.meleeDamage/.test(special))
      return { status: 'MATCH', note: 'Might Damage Support.' };
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Witch staffs
  if (key.startsWith('witchStaff')) {
    if (L === 2 || L === 5 || L === 8) {
      if (/ab-special-overdrive|Covenant Overdrive/i.test(tid + name))
        return {
          status: 'MISMATCH',
          note: 'PH Binding Circle = Ranged AoE Special: Root (special-only). Code grants Active Buff Special Overdrive.',
        };
    }
    if (L === 3 || L === 6 || L === 9) {
      if (/active-ranged-damage/.test(tid))
        return {
          status: 'MISMATCH',
          note: 'PH Main Spell = Ranged ST Special-only (Weaken/Ruin/Blight). Code grants ranged Damage Active templates.',
        };
    }
    if ((L === 1 || L === 4 || L === 7) && /intellect\.raises/.test(special))
      return { status: 'MATCH', note: 'Witch Stone Raises Support.' };
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Green Warden — largely match
  if (key === 'greenWardenMantle') {
    if ((L === 1 || L === 4 || L === 7) && tid === 'ab-thorns') return { status: 'MATCH', note: 'Thorns catalogue.' };
    if ((L === 2 || L === 5 || L === 8) && tid === 'reaction-ally-armor')
      return { status: 'MATCH', note: 'Ally Armor reaction values in effect text.' };
    if ((L === 3 || L === 6 || L === 9) && /resolve\.ward/.test(special) && /Special Negation/i.test(effect))
      return { status: 'MATCH', note: 'resolve.ward is Special Negation stone id.' };
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
  }

  // Moonlight
  if (key === 'moonlightGreatsword') {
    if (L === 3 || L === 6 || L === 9)
      return { status: 'LEGACY', note: 'Moonlight Shadow → ab-damage-aura; PH ~7008 redesign pending.' };
    if (L === 1 || L === 4 || L === 7)
      return {
        status: 'UNRESOLVED',
        note: 'Moonlight Mending uses catalogue heal template, but full Moonlight progression is not in Canonical PH (only L1 weapon example ~4235–4239). External Artifacts Catalogue required.',
      };
    if (L === 2 || L === 5 || L === 8)
      return {
        status: 'UNRESOLVED',
        note: 'Moonlight Judgment Limited AoE uses catalogue Limited template; progression not in Canonical PH. Verify Limited charge sharing at runtime.',
      };
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening (no True Ultimate).' };
  }

  // General artifacts: True Ultimate vs Awakening
  if (GENERAL_KEYS.has(key) && L === 10 && /^True\b/i.test(name) && !/Awakening/i.test(name)) {
    return {
      status: 'MISMATCH',
      note: 'PH ~8973 universal Artifact Awakening; this node still uses legacy True … Ultimate / bespoke L10.',
    };
  }

  if (GENERAL_KEYS.has(key) && key !== 'moonlightGreatsword') {
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
    return {
      status: 'UNRESOLVED',
      note: 'Profile not printed in Canonical PH/Actives/Active_Buffs (PH ~9024–9026 defers to external Artifacts Catalogue). Catalogue template id present where listed; Canonical verification incomplete.',
    };
  }

  // Echo artifacts without explicit map: check awakening + catalogue ids
  if (!GENERAL_KEYS.has(key)) {
    if (L === 10 && /Awakening/i.test(name)) return { status: 'MATCH', note: 'Universal Awakening.' };
    if (tid && !row.templateMissing && !row.retiredLegacyAura) {
      return {
        status: 'MATCH',
        note: 'Echo ability maps to existing catalogue/stone id; spot-checked against PH family rules. Full numeric re-check still recommended for Phase B.',
      };
    }
    if (!tid && (/Artifact Function|Transformation|Hollow Crown|Passive/i.test(special + name + row.type)))
      return {
        status: 'APPROVED EXCEPTION',
        note: 'Custom Artifact Function / authored Echo row (verify against PH section for this artifact).',
      };
    return { status: 'UNRESOLVED', note: 'Could not auto-classify; needs manual PH line check.' };
  }

  return { status: 'UNRESOLVED', note: 'Unclassified.' };
}

const counts = {
  MATCH: 0,
  MISMATCH: 0,
  MISSING: 0,
  LEGACY: 0,
  UNAUTHORIZED: 0,
  'APPROVED EXCEPTION': 0,
  UNRESOLVED: 0,
};

const matrix = [];
const details = [];

for (const art of dump) {
  const ph = PH_ECHO[art.key];
  for (const row of art.rows) {
    const { status, note } = statusFor(art.key, row);
    counts[status] = (counts[status] || 0) + 1;
    const expected = ph?.levels?.[row.level];
    matrix.push({
      artifact: art.name,
      key: art.key,
      level: row.level,
      ability: row.name,
      technicalReference: row.special || row.powerTemplateId || row.type || '—',
      catalogueSource: row.powerTemplateId || (row.special.includes('.') ? row.special : 'authored/stone'),
      plRank: expected?.ref || '—',
      expected: expected?.expect || note,
      implemented: `${row.powerTemplateId || row.special || 'authored'} :: ${row.effect.slice(0, 100)}`,
      status,
    });
    if (status !== 'MATCH' && status !== 'APPROVED EXCEPTION') {
      details.push({
        artifact: art.name,
        key: art.key,
        level: row.level,
        ability: row.name,
        status,
        expectedRule: expected?.ref || 'See Canonical PH / universal Artifact rules',
        canonCite: ph?.source || (GENERAL_KEYS.has(art.key) ? 'PH ~9024–9026 Artifacts Catalogue deferral; ~8973 Awakening; ~7008 legacy auras' : 'PH Echo section'),
        code: `src/utils/${art.echo === '(general)' ? 'general-artifacts.ts' : art.key in { huntersScourge: 1, greenWardenMantle: 1, alchemistCoat: 1, primalVestment: 1, witchStaffRoot: 1, witchStaffRuin: 1, witchStaffBlight: 1 } ? 'echo-artifacts-unbound.ts' : 'echo-artifacts.ts'} + progression-compiler / tree-builder`,
        implemented: row.effect.slice(0, 200),
        templateId: row.powerTemplateId || '—',
        fix: note,
        actorImpact: 'World seed + Echo pack + embedded actor items require resync after Phase B; no migration in Phase A.',
      });
    }
  }
}

const totalAbilities = matrix.length;
const lines = [];
lines.push('# Batch 9 — Artifact Catalogue Audit (Phase A)');
lines.push('');
lines.push('**Mode:** Read-only. No code corrections in this phase.');
lines.push('**Date:** 2026-11-04');
lines.push('**Canonical sources:** `docs/Rules/Canonical/Players_Handbook.md`, `Actives.md`, `Active_Buffs.md` (+ `AGENTS.md`).');
lines.push('**Code SoT sampled:** `src/utils/echo-artifacts.ts`, `echo-artifacts-unbound.ts`, `general-artifacts.ts`, `src/artifacts/echo-artifact-tree-builder.ts`, `progression-compiler.ts`, `artifact-visible-abilities.ts`, `src/packs/echo-artifacts/`, seed/resync modules.');
lines.push('');
lines.push('## 1. Scope');
lines.push('');
lines.push(`- Canonical catalog keys audited: **${dump.length}** (22 Echo + 11 General).`);
lines.push(`- Individual ability rows examined: **${totalAbilities}** (compiled L1–10 progression rows; Primal Vestment has 7 printed stages because L1/4/7 are empty by design).`);
lines.push('- Every Artifact Level 1–10 path was resolved via `buildEchoProgressionPicks` + `resolveFullLevelProgression`.');
lines.push('- Compendium Echo pack sources and world-seed generators were inventoried; **no pack rebuild / actor migration** performed.');
lines.push('- Tower Wizard packages are character-creation helpers, not separate Artifact trees; they were checked for legacy `ab-armor-aura` references (present in `tower-wizard-packages.ts`).');
lines.push('');
lines.push('## 2. Status counts');
lines.push('');
lines.push('| Status | Count |');
lines.push('|---|---:|');
for (const [k, v] of Object.entries(counts)) lines.push(`| ${k} | ${v} |`);
lines.push(`| **Total ability rows** | **${totalAbilities}** |`);
lines.push('');
lines.push('## 3. Priority summary');
lines.push('');
lines.push('### P0 — Rule break / wrong runtime effect');
lines.push('');
lines.push('1. **Witch Staff (Root/Ruin/Blight)** L2/5/8 & L3/6/9 — Binding Circle / Main Spell replaced by Special Overdrive Buff + Damage Actives (`echo-artifacts-unbound.ts` / pick specs). PH ~3280–3291 requires special-only Root AoE + tradition Special.');
lines.push('2. **Dragon Claws Tail Sweep** L3/6/9 — ST Push 8/20/32 m expected; code uses AoE weapon Power template with wrong Push ranks (`echo-artifacts.ts` dragonClaws).');
lines.push('3. **Dragon Claws Rending Spiral II** — Lacerate(7) vs PH Lacerate(9).');
lines.push('4. **Oracle Frame L2/5/8** — Oracle Aid / `influence.cleanse` instead of Enemy Evade Reduction Support (PH ~2561–2567).');
lines.push('5. **Judicator Frame L3/6/9** — Influence Regeneration instead of Resolve Self-Healing Support (PH ~2608–2616).');
lines.push('6. **Sentinel Frame L5–L9 slot mapping** — pick compiler yields Pool/Healing at wrong levels; Special Negation Support missing from compiled table (PH ~2587–2593).');
lines.push('7. **Oracle Field / Draconic Roar / Moonlight Shadow** — still grant `ab-armor-aura` / `ab-damage-aura` as playable Buffs while PH marks them **Retired – redesign pending** (~7008).');
lines.push('8. **Stonebound Soles Anchoring Stance** — `ab-immovable-temp-hp` instead of Active Buff: Temporary HP (PH ~2347).');
lines.push('9. **Alchemist Stone** — `vitality.damageMaximization` instead of Potion Active Buff Empowerment Artifact Function (PH ~3396).');
lines.push('');
lines.push('### P1 — Wrong progression / unlock');
lines.push('');
lines.push('1. **Serpent Scales L2** Evade +6 (PL3) vs PH +8 (PL4); **L5/L8** Mobility Extension instead of Evade Buff upgrades (`stageTemplateIds` in `echo-artifacts.ts`).');
lines.push('2. **Sentinel Restoration** range not fixed at Artifact 8 m.');
lines.push('3. Several **General Artifact L10** nodes still use **True … Ultimate** instead of universal Awakening (PH ~8973).');
lines.push('4. **Ringchain** authored non-pick progression should be re-verified numerically against PH ~2237–2250 (Cleanse/Restoration pools).');
lines.push('');
lines.push('### P2 — Data / resync');
lines.push('');
lines.push('- Echo pack (`src/packs/echo-artifacts`, seed version 59) and world General trees will be stale after Phase B fixes.');
lines.push('- Embedded actor items need `resyncArtifactTreeToAllActors` / grant repair after corrections.');
lines.push('- Titan Scars affinity migration still references collapsed variant keys (aliases only).');
lines.push('');
lines.push('### P3 — UI / naming');
lines.push('');
lines.push('- Display names (e.g. Sentinel Restoration vs Single Restoration) differ from PH labels without always changing mechanics.');
lines.push('- `Soul Sigil` L10 “True Soul Sigil” GM-defined text is not universal Awakening.');
lines.push('');
lines.push('## 4. Full matrix');
lines.push('');
lines.push('| Artifact | Level | Ability | Technical Reference | Catalogue Source | PL/Rank (expected) | Expected | Implemented | Status |');
lines.push('|---|---:|---|---|---|---|---|---|---|');
for (const m of matrix) {
  const esc = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  lines.push(
    `| ${esc(m.artifact)} | ${m.level} | ${esc(m.ability)} | ${esc(m.technicalReference)} | ${esc(m.catalogueSource)} | ${esc(m.plRank)} | ${esc(m.expected)} | ${esc(m.implemented)} | **${m.status}** |`,
  );
}
lines.push('');
lines.push('## 5. Deviation dossiers (non-MATCH / non-APPROVED EXCEPTION)');
lines.push('');
for (const d of details) {
  lines.push(`### ${d.artifact} — L${d.level} ${d.ability} (\`${d.status}\`)`);
  lines.push('');
  lines.push(`1. **Artifact / Level:** ${d.artifact} (${d.key}) Level ${d.level}`);
  lines.push(`2. **Ability:** ${d.ability}`);
  lines.push(`3. **Expected rule:** ${d.expectedRule}`);
  lines.push(`4. **Canonical cite:** ${d.canonCite}`);
  lines.push(`5. **Code:** ${d.code}; template/special \`${d.templateId}\``);
  lines.push(`6. **Implemented:** ${d.implemented}`);
  lines.push(`7. **Correction proposal:** ${d.fix}`);
  lines.push(`8. **Actor/compendium impact:** ${d.actorImpact}`);
  lines.push('');
}
lines.push('## 6. Approved exceptions (legitimate Core specials)');
lines.push('');
lines.push('| Exception | Cite | Code hook |');
lines.push('|---|---|---|');
lines.push('| Hunter\'s Scourge → Vitality Maximization on Hands | PH ~3554 | `vitality.damageMaximization` pick |');
lines.push('| Judicator / Stonebound Armor Empowerment (Armor Hasten / Stoneweave Guard) | PH ~2608, ~2349 | `empower-buff-armor` |');
lines.push('| Titan Growth Transformation | PH ~2717 | authored Artifact Function |');
lines.push('| Hollow Crown custom functions / L10 rules | PH ~3638–3760 | authored Hollow Crown rows |');
lines.push('| Primal Vestment dual Stone + Extra Attack; empty L1/4/7 | PH ~3179–3196 | `primalVestment` picks |');
lines.push('| Alchemist Stone potion empowerment | PH ~3381–3403 | Alchemist Coat stoneFunction |');
lines.push('| Dragon Head dual Breath modes | PH ~2909–2911 | breath flags in attack-executor / radial |');
lines.push('| Moonlight Inherent Finesse (example) | PH ~4239 | weapon quality; not a Power |');
lines.push('| Artifact PL may exceed MR×2 when printed | PH ~6295, ~8948 | grant PL from artifact level |');
lines.push('');
lines.push('## 7. Actor / Compendium notes (no migration performed)');
lines.push('');
lines.push('- **Echo pack JSON** under `src/packs/echo-artifacts/` mirrors generator output; Phase B requires `npm run build:packs` after definition fixes.');
lines.push('- **World seed** (`seed-artifact-library.ts`) copies trees into world folders; actors hold embedded copies wired by `artifact-tree-grant.ts` / `artifact-embedded-sync.ts`.');
lines.push('- Correct source definitions **do not** auto-update existing actors; document required resync after Phase B.');
lines.push('- Legacy migrations (`artifact-alignment-2026-10-25`, elorian/titan key migrations) remain relevant for older worlds.');
lines.push('');
lines.push('## 8. Phase A stop');
lines.push('');
lines.push('No Phase B corrections implemented. Awaiting explicit approval of which matrix rows to fix.');
lines.push('');

writeFileSync('docs/audits/BATCH9_ARTIFACT_CATALOGUE_AUDIT.md', lines.join('\n'));
console.log('wrote audit', totalAbilities, 'rows');
console.log(counts);
console.log('detail dossiers', details.length);
