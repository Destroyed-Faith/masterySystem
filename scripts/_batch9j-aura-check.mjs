/**
 * Batch 9J — READ-ONLY Special Aura cross-check (14 auras × 16 PL).
 * 1) Parse Canonical Active_Buffs.md tables independently.
 * 2) Recompute from the printed PP formula (×1.0, radius 2 m PL1–8 / 3 m PL9–16, Ruin 2 m).
 * 3) Compare against scripts/_special-aura-tables.json, runtime templates, and runtime ID lists.
 */
import { readFileSync, writeFileSync } from 'fs';
import { getTemplate } from '../src/utils/powers/index.ts';
import {
  SPECIAL_AURA_TEMPLATE_IDS,
  RETIRED_LEGACY_AURA_TEMPLATE_IDS,
} from '../src/combat/special-aura-runtime.ts';

const md = readFileSync('docs/Rules/Canonical/Active_Buffs.md', 'utf8');
const SPECIALS = [
  'blight', 'challenge', 'corrode', 'disoriented', 'expose', 'hex', 'lacerate',
  'mark', 'root', 'ruin', 'slow', 'soulburn', 'sundered', 'weaken',
];

// --- 1) Parse Canonical tables -------------------------------------------
const canonical = {};
for (const sp of SPECIALS) {
  const hdr = `<h3 id="active-buff-${sp}-aura">`;
  const start = md.indexOf(hdr);
  if (start < 0) { canonical[sp] = { error: 'header missing' }; continue; }
  const next = md.indexOf('<h3 id="active-buff-', start + hdr.length);
  const block = md.slice(start, next < 0 ? undefined : next);
  const rows = {};
  const re = /^\|\s*\*\*(\d+)\*\*\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/gm;
  let m;
  while ((m = re.exec(block))) {
    const pl = Number(m[1]);
    const type = m[2].trim();
    const aoe = m[4].trim();
    const effect = m[6].trim();
    if (/unavailable/i.test(type) || /unavailable/i.test(effect)) {
      rows[pl] = { pl, available: false, radiusM: null, rank: null };
      continue;
    }
    const rad = /Radius\s*(\d+)\s*m/i.exec(aoe);
    const rk = new RegExp(`\\*\\*${sp[0].toUpperCase() + sp.slice(1)}\\((\\d+)\\)\\*\\*`, 'i').exec(effect);
    rows[pl] = {
      pl,
      available: true,
      radiusM: rad ? Number(rad[1]) : null,
      rank: rk ? Number(rk[1]) : null,
      oncePerRound: /once per Round/i.test(effect),
      excludesCaster: /excluding its caster/i.test(effect),
      duration: m[5].trim(),
      range: m[3].trim(),
    };
  }
  const lead = /A moving \*\*[A-Za-z]+\(X\)\*\* field[^\n]*/.exec(block)?.[0] || '';
  canonical[sp] = {
    rows,
    rowCount: Object.keys(rows).length,
    leadOncePerTargetPerRound: /once per target per combat Round/i.test(lead),
    leadCasterImmuneAlliesNot: /caster is immune to their own Aura, but allies and other creatures are not/i.test(lead),
  };
}

// --- 2) Recompute from printed formula -----------------------------------
const T = (n) => (n * (n + 1)) / 2;
function C(sp, n) {
  switch (sp) {
    case 'blight': return 3 * T(n);
    case 'lacerate': case 'mark': case 'ruin': case 'slow': return 4 * T(n);
    case 'corrode': case 'hex': case 'root': case 'sundered': return 6 * T(n);
    case 'expose': return 8 * T(n);
    case 'challenge': return n === 1 ? 6 : 6 * T(2 * n);
    case 'disoriented': case 'soulburn': case 'weaken': return n === 1 ? 8 : 8 * T(2 * n);
    default: throw new Error(sp);
  }
}
const budget = (pl) => 40 + 30 * (pl - 1);
const recomputed = {};
for (const sp of SPECIALS) {
  recomputed[sp] = {};
  for (let pl = 1; pl <= 16; pl++) {
    const radiusM = sp === 'ruin' ? 2 : pl <= 8 ? 2 : 3;
    const radPP = radiusM === 2 ? 20 : 50;
    let best = 0;
    for (let x = 1; x <= 40; x++) {
      if (sp === 'root' && x === 1) continue;
      if (radPP + C(sp, x + 1) <= budget(pl)) best = x;
    }
    recomputed[sp][pl] = best > 0
      ? { pl, available: true, radiusM, rank: best, pp: radPP + C(sp, best + 1), budget: budget(pl) }
      : { pl, available: false, radiusM: null, rank: null, budget: budget(pl) };
  }
}

// --- 3) JSON tables + templates + runtime --------------------------------
const json = JSON.parse(readFileSync('scripts/_special-aura-tables.json', 'utf8'));
const results = [];
const issues = [];
for (const sp of SPECIALS) {
  const tplId = `ab-${sp}-aura`;
  const tpl = getTemplate(tplId);
  const jrows = new Map((json[sp]?.rows || []).map((r) => [Number(r.pl), r]));
  for (let pl = 1; pl <= 16; pl++) {
    const c = canonical[sp]?.rows?.[pl];
    const r = recomputed[sp][pl];
    const j = jrows.get(pl);
    const lv = tpl?.levels?.[String(pl)];
    const mech = lv?.mechanics || {};
    const tAura = mech.activeSpecialAura || null;
    const tUnavail = mech.specialAuraUnavailable === true;
    const tAvail = !!tAura && !tUnavail;
    const tRank = tAura ? Number(tAura.rank) : null;
    const tRadius = tAura ? Number(tAura.radiusM) : null;
    const tSpecial = tAura ? String(tAura.special) : null;
    const tDamage = JSON.stringify(mech).includes('damageRider') || /\d+d8/.test(String(lv?.effect?.text || ''));
    const tDur = mech.duration || null;
    const jAvail = !!j && j.rank != null && j.rank > 0 && !j.unavailable;
    const row = {
      special: sp,
      pl,
      canonical: c ? { available: c.available, rank: c.rank, radiusM: c.radiusM } : null,
      recomputed: { available: r.available, rank: r.rank, radiusM: r.radiusM, pp: r.pp ?? null, budget: r.budget },
      json: j ? { available: jAvail, rank: j.rank ?? null, radiusM: j.radiusM ?? null } : null,
      template: { id: tplId, exists: !!tpl, available: tAvail, rank: tRank, radiusM: tRadius, special: tSpecial, duration: tDur, hasDamageDice: tDamage },
    };
    const probs = [];
    if (!c) probs.push('canonical row missing');
    else {
      if (c.available !== r.available || (c.available && (c.rank !== r.rank || c.radiusM !== r.radiusM))) probs.push('canonical≠recomputed');
      if (!j) probs.push('json row missing');
      else if (c.available !== jAvail || (c.available && (c.rank !== Number(j.rank) || c.radiusM !== Number(j.radiusM)))) probs.push('canonical≠json');
      if (!tpl) probs.push('template missing');
      else if (c.available !== tAvail || (c.available && (c.rank !== tRank || c.radiusM !== tRadius || tSpecial !== sp))) probs.push('canonical≠template');
      if (c.available && c.radiusM > 3) probs.push('radius>3m');
      if (sp === 'ruin' && c.available && c.radiusM !== 2) probs.push('ruin radius≠2');
      if (tAvail && tDur !== 'masteryRankRounds') probs.push('template duration≠MR');
      if (tDamage) probs.push('template has damage dice');
      if (c.available && !c.oncePerRound) probs.push('canonical row lacks once-per-Round');
    }
    row.status = probs.length ? 'MISMATCH' : 'MATCH';
    row.problems = probs;
    if (probs.length) issues.push(`${sp} PL${pl}: ${probs.join(', ')}`);
    results.push(row);
  }
}

const runtime = {
  specialAuraTemplateIds: [...SPECIAL_AURA_TEMPLATE_IDS],
  retiredLegacyAuraTemplateIds: [...RETIRED_LEGACY_AURA_TEMPLATE_IDS],
  allFourteenRegistered: SPECIALS.every((sp) => SPECIAL_AURA_TEMPLATE_IDS.includes(`ab-${sp}-aura`)),
  extraRegistered: SPECIAL_AURA_TEMPLATE_IDS.filter((id) => !SPECIALS.some((sp) => id === `ab-${sp}-aura`)),
};
const leadChecks = Object.fromEntries(SPECIALS.map((sp) => [sp, {
  rowCount: canonical[sp].rowCount,
  oncePerTargetPerRound: canonical[sp].leadOncePerTargetPerRound,
  casterImmuneAlliesNot: canonical[sp].leadCasterImmuneAlliesNot,
}]));

const summary = {
  rows: results.length,
  match: results.filter((r) => r.status === 'MATCH').length,
  mismatch: results.filter((r) => r.status === 'MISMATCH').length,
  issues,
  runtime,
  leadChecks,
  controlPoints: {
    sunderedPL4: results.find((r) => r.special === 'sundered' && r.pl === 4).canonical,
    sunderedPL10: results.find((r) => r.special === 'sundered' && r.pl === 10).canonical,
    sunderedPL16: results.find((r) => r.special === 'sundered' && r.pl === 16).canonical,
    ruinPL4: results.find((r) => r.special === 'ruin' && r.pl === 4).canonical,
    ruinPL10: results.find((r) => r.special === 'ruin' && r.pl === 10).canonical,
    ruinPL16: results.find((r) => r.special === 'ruin' && r.pl === 16).canonical,
  },
};
writeFileSync('scripts/_batch9j-aura-check.json', JSON.stringify({ summary, results }, null, 2));
console.log(JSON.stringify(summary, null, 2));
