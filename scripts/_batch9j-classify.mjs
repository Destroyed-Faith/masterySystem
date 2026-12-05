/**
 * Batch 9J — READ-ONLY final classification of the 327-row matrix.
 * Input : scripts/_batch9j-matrix.json (from _batch9j-dump.mjs)
 * Output: scripts/_batch9j-final.json, scripts/_batch9j-appendix-a.md
 * Rule  : 9F newStatus is inherited unless a 9J manual line-check (below) overrides it.
 *         UNRESOLVED is never promoted without an explicit Canonical reference.
 */
import { readFileSync, writeFileSync } from 'fs';

const { summary: dumpSummary, rows } = JSON.parse(readFileSync('scripts/_batch9j-matrix.json', 'utf8'));

const PH = 'Players_Handbook.md';
const AB = 'Active_Buffs.md';
const AC = 'Actives.md';
const CAT = 'Compatibility catalogue 2026-11-04 (not Canonical; PH 9024–9028 defers to external Artifacts Catalogue)';

function classify(r) {
  const k = r.key, L = r.level, a = r.ability;
  const inh = { status: r.f9.newStatus, ruleRef: r.f9.ruleRef || '', note: `Inherited from 9F (${r.f9.batch || 'Phase A/9F'})`, conflict: false };
  const S = (status, ruleRef, note, extra = {}) => ({ status, ruleRef, note, conflict: false, ...extra });

  // --- 9G / 9I regression targets ---------------------------------------
  if (k === 'oracleFrame' && [2, 5, 8].includes(L))
    return S('MATCH', `${PH} 2561/2564/2567 — Influence Ability: Enemy Evade Reduction (Stone Power Support, Rank ${L === 2 ? 2 : L === 5 ? 3 : 4})`, `9C.2 verified: influence.enemyEvadeReduction pre-fill Rank ${r.stone?.prefillRank}; 9F snapshot predated 9C.2`);
  if (k === 'dragonHead' && [2, 5, 8].includes(L))
    return S('APPROVED EXCEPTION', `${PH} 7008 (approved artifact-only Armor Aura exception); ${AB} 166 (legacy Armor Aura retired)`, `Runtime ab-armor-aura PL${r.powerLevel}: +${r.rowEffect.match(/\+(\d+) Armor/)?.[1]} Armor / ${r.rowAoe}. RULE CONFLICT: PH 2939/2942/2945 Dragon Head table still prints "Retired – redesign pending" (formerly +12/+28/+44); the +4/+10/+16 values are not printed in any Canonical table.`, { conflict: true });
  if (k === 'moonlightGreatsword' && [3, 6, 9].includes(L))
    return S('MATCH', `${PH} 9042–9050 (Moonlight Shadow = Active Buff: Sundered Aura PL 4/10/16); ${AB} Sundered Aura table`, `ab-sundered-aura PL${r.powerLevel} → ${r.rowSpecial}, ${r.rowAoe}; no Safe Haven limit; test batch9i-aura-x1-moonlight-sundered`);
  if (k === 'heartOfWinter' && [3, 6, 9].includes(L))
    return S('MATCH', `${PH} 9030–9040 (Approved clarification 9G.3: Melee AoE Special: Slow PL 4/8/16)`, `active-melee-aoe-damage-t4 PL${r.powerLevel} → ${r.rowSpecial}, ${r.rowAoe}, specialOnly mechanics`);

  // --- Echo Stone Power Support rows printed in Canonical PH --------------
  if (k === 'elorianStride' && [3, 6, 9].includes(L))
    return S('MISMATCH', `${PH} 2448/2451/2454 — "Elorian Focus I/II/III" (Agility Ability: Crit, Rank ${r.stone?.prefillRank})`, `Mechanics match (agility.crit pre-fill Rank ${r.stone?.prefillRank}); row label "Crit Support" differs from printed "Elorian Focus" — label-only mismatch`, { severity: 'label' });
  if (/^predatorCrown/.test(k) && [1, 4, 7].includes(L))
    return S('MATCH', `${PH} 3124/3127/3130 — Predator Stone I/II/III (fixed choice, Rank ${r.stone?.prefillRank})`, `${r.stone?.stonePowerId} pre-fill Rank ${r.stone?.prefillRank}; fixed choice modelled as three keys`);
  if (k === 'primalVestment' && /^Flesh Remembers/.test(a))
    return S('MISMATCH', `${PH} 3188/3191/3194 — Resolve Ability: Healing (Stone Power Support, Rank ${r.stone?.prefillRank}; Self only)`, `Rank matches; printed "Self only" restriction is absent from the picks-derived row text (authored rows in echo-artifacts-unbound.ts carry it but are not used — no useAuthoredLevelProgression). Runtime self-only enforcement NOT VERIFIED.`, { severity: 'text/restriction' });
  if (k === 'primalVestment' && /^Rage Unbound/.test(a))
    return S('MATCH', `${PH} 3179, 3189/3192/3195 — Stone Ability: Extra Attack (Stone Power Support, Rank ${r.stone?.prefillRank}); explicit Body-slot exception`, `generic.extraAttack pre-fill Rank ${r.stone?.prefillRank}; generated label says "Might Ability: Extra Attack" (PH: generic Stone Ability) — wording only`);
  if (k === 'ringchainOfKeptNames' && /^Kept from Sight/.test(a))
    return S('MATCH', `${PH} 2223, 2241/2245/2249 — Influence Ability: Not a Target (Rank ${L === 1 ? 2 : L === 5 ? 3 : 4}); uses per Safe Haven Rest = MR`, `Authored row text identical to PH; MR-per-Rest use limit runtime enforcement NOT VERIFIED`);
  if (k === 'ringchainOfKeptNames' && /^Burden Lifted/.test(a))
    return S('MATCH', `${PH} ${L === 2 ? '2242 (20 m, 6 points, PL 4)' : '2246 (44 m, 10 points, PL 10)'}`, `Authored row: ${r.rowRange}, "${r.rowEffect.slice(0, 70)}…"; descriptive embedded power (no catalogue template mechanics)`);
  if (k === 'ringchainOfKeptNames' && /^Hearth Circle/.test(a))
    return S('MATCH', `${PH} 2231–2233, ${L === 3 ? '2243 (Radius 2 m, 2 Bars, PL 4)' : '2248 (Radius 4 m, 9 Bars, PL 16)'}`, `Authored row: ${r.rowAoe}; shared Recovery Pool per Safe Haven Rest — pool sharing with Remembered Hands NOT VERIFIED in runtime`);
  if (k === 'ringchainOfKeptNames' && /^Remembered Hands/.test(a))
    return S('MATCH', `${PH} ${L === 4 ? '2244 (44 m, 6 Bars, PL 10)' : '2247 (68 m, 10 Bars, PL 16)'}`, `Authored row: ${r.rowRange}; shared Recovery Pool semantics NOT VERIFIED in runtime`);
  if (k === 'titanScars' && /^Titan Might/.test(a))
    return S('MATCH', `${PH} 2718/2721/2724 — Might Ability: Damage (Rank ${r.stone?.prefillRank})`, `might.meleeDamage pre-fill Rank ${r.stone?.prefillRank}`);
  if (k === 'titanScars' && /^Titan Healing/.test(a))
    return S('MATCH', `${PH} 2719/2722/2725 — Vitality Ability: Remove Scar (Rank ${r.stone?.prefillRank})`, L === 9 ? `vitality.removeScar pre-fill Rank 4; PH 2725 adds "may also be used on one willing creature you touch" — permission not printed in generated row` : `vitality.removeScar pre-fill Rank ${r.stone?.prefillRank}`);
  if (k === 'wyrmScalesHeavy' && /^Armor Stone Support/.test(a))
    return S('MATCH', `${PH} 2804/2807/2810 — Might Ability: Armor (Rank ${r.stone?.prefillRank})`, `might.armor pre-fill Rank ${r.stone?.prefillRank}`);

  // --- General artifacts: Canonical silent, catalogue reference -----------
  const catOK = (detail) => S('UNRESOLVED', CAT, `Canonical silent; catalogue-consistent: ${detail}`, { subtype: 'catalogue-consistent' });
  if (k === 'falconWideBrim') {
    if (/^Falcon Initiative/.test(a)) return catOK(`catalogue 2186/2189/2192 Wits Initiative Boost Rank ${r.stone?.prefillRank}; Stone Power itself Canonical (PH Stone Abilities)`);
    if (/^Falcon Step/.test(a)) return catOK(`catalogue 2187/2190/2193 Reaction: Reposition PL ${r.powerLevel} = ${r.rowEffect.match(/\*\*(\d+ m)\*\*/)?.[1]}; Reaction: Reposition has no entry in Canonical Actives`);
    if (/^Falcon Momentum/.test(a)) return catOK(`catalogue 2188/2191/2194 Reaction: Initiative PL ${r.powerLevel} = ${r.rowEffect.match(/\*\*(\+\d+ Initiative)\*\*/)?.[1]}; Reaction: Initiative Gain has no entry in Canonical Actives`);
  }
  if (k === 'frostboundReturningAxe' && /^Stormpower/.test(a)) return catOK(`catalogue 1988/1991/1994 Might Armor Reduction Rank ${r.stone?.prefillRank}`);
  if (k === 'heartOfWinter' && /^Frozen Reserve/.test(a)) return catOK(`catalogue 2049/2052/2055 Temporary HP Rank ${r.stone?.prefillRank}`);
  if (k === 'heartOfWinter' && /^Glacial Intercept/.test(a)) return catOK(`catalogue 2050/2053/2056 Reaction: Ally Armor PL ${r.powerLevel} = ${r.rowEffect.match(/\*\*(\+\d+ Armor)\*\*/)?.[1]}, 4 m (same Reaction as PH 3482 Green Warden)`);
  if (k === 'heartseeker') {
    if (/^Killing Focus/.test(a)) return catOK(`catalogue 2123/2126/2129 Agility Crit Rank ${r.stone?.prefillRank} (Premium)`);
    if (a === 'Divided Execution I') return catOK(`catalogue 2122 Ranged Split Attack PL 4: 2 attacks, +5d8, 20 m; template = ${AC} 2831`);
    if (/^Divided Execution (II|III)/.test(a))
      return S('MISMATCH', `${AC} 2798–2837 Ranged Split Attack: "ATTACK COUNT — All levels → up to 2 attacks" (PL 10 row 2837 = 2 attacks, +13d8); catalogue 2125/2128 also "up to 2"`, `Template active-ranged-weapon-split PL${r.powerLevel} prints "up to ${r.rowEffect.match(/up to \*\*(\d+)/)?.[1]} ranged weapon attacks" (aoe.targets=${r.rowEffect.match(/up to \*\*(\d+)/)?.[1]}; RANGED_SPLIT_PROG actives.ts 1119) — printed attack count deviates from Canonical Actives; dice (+${r.rowEffect.match(/\+(\d+d8)/)?.[1]}) match; runtime attack-executor.ts opens a fixed Strike 1/Strike 2 pair (2 strikes)`, { severity: 'template-text' });
    if (/^Armorbreaker/.test(a))
      return S('MISMATCH', `${AB} 152/154 (no standard Active Buff grants generic Penetration; no "Damage + Penetration" entry); catalogue 2124/2127/2130 = Ranged Single Target Special: Corrode PL 4/10/16 → Corrode(5)/(8)/(11), no damage (${AC} 4413)`, `Code grants ab-damage-penetration PL${r.powerLevel} (+${r.rowEffect.match(/\+(\d+d8)/)?.[1]} damage, ${r.rowEffect.match(/Penetration\(\d+\)/)?.[0]}, MR Rounds) — template not present in Canonical Active_Buffs and conflicts with catalogue`, { severity: 'template+catalogue' });
  }
  if (k === 'lanternOfTheHollowStar') {
    if (/^Stone Battery/.test(a)) return catOK(`catalogue 2405/2408/2411 capacity ${r.stone?.amount}; catalogue 1690–1721 Stone Battery rules`);
    if (/^Resolve Pool/.test(a))
      return S('MISMATCH', `${CAT}: catalogue 2406/2409/2412 L2/5/8 = "Lantern Glow I/II/III" (Artifact Function: Lantern Light 8/16/24 m)`, `Code grants Resolve Stone Pool ${r.stone?.amount} per Safe Haven Rest instead — catalogue conflict; Canonical silent`, { severity: 'catalogue' });
    if (/^Recovery/.test(a))
      return S('MISMATCH', `${CAT}: catalogue 2407/2410/2413 L3/6/9 = "Soul Reserve I/II/III" (1/2/3 Battery-Stone uses per Safe Haven Rest ignoring slot restriction)`, `Code grants Resolve Stone Refresh ${r.stone?.amount} instead — catalogue conflict; Canonical silent`, { severity: 'catalogue' });
  }
  if (k === 'moonlightGreatsword' && /^Moonlight Mending/.test(a)) return catOK(`catalogue 1860/1863/1866 Ranged Single Target Heal PL ${r.powerLevel} = ${r.rowEffect.match(/\*\*(\d+d8 HP)\*\*/)?.[1]}, ${r.rowRange}; template = ${AC} 711`);
  if (k === 'moonlightGreatsword' && /^Moonlight Judgment/.test(a)) return catOK(`catalogue 1861/1864/1867 Limited Ranged AoE Attack PL ${r.powerLevel} (Spell, ×4 printed dice, Focus once, 1 global Limited use); template = ${AC} 7275; test moonlight-judgment-limited`);
  if (k === 'shadowgraveArmor' && /^Shadow Shell/.test(a)) return catOK(`catalogue 2241/2244/2247 Temporary HP Rank ${r.stone?.prefillRank}`);
  if (k === 'soulSigil' && /^Soul Shell/.test(a)) return catOK(`catalogue 1924/1927/1930 Temporary HP Rank ${r.stone?.prefillRank}`);
  if (k === 'soulSigil' && /^Resting Soul/.test(a))
    return S('DESIGN PENDING', `catalogue 1926/1929/1932 = "Active Buff: Healing (PL 4/10/16)" 6d8/15d8/24d8 per Turn; ${AB} has no Healing Active Buff (retired R-05; activeBuffs.ts line 29/232)`, `Code grants Melee Scarred Bar Restoration ${r.rowEffect.match(/\*\*(\d+) Scarred/)?.[1]} Bars self-only once per Safe Haven Rest (9D deliberate non-correction). Catalogue entry conflicts with Core retirement → needs a rule decision`, { conflict: true });
  if (k === 'staffOfTheDark' && /^Life Taken/.test(a)) return catOK(`catalogue 2296/2299/2302 Ranged Single Target Damage Transfer PL ${r.powerLevel} = ${r.rowEffect.match(/\*\*(\d+d8 damage)\*\*/)?.[1]}, ${r.rowRange}, Spell; template = ${AC} 7001`);

  // --- Lor-Keth --------------------------------------------------------------
  if (k === 'lorKethsStaff' && L <= 9)
    return S('SOURCE MISSING', 'No L1–9 table in Canonical PH / Actives / Active_Buffs nor in the 2026-11-04 catalogue (9D / 9G.4)', `newGrantHold=true (fresh world-library seeds skipped); ${/^Giant Shock Strike/.test(a) ? 'runtime risk: active-melee-damage-t5 prints flat +2d8 at PL 4/10/16 (no scaling)' : 'wiring retained for owned actors'}`);

  return inh;
}

const final = rows.map((r) => {
  const c = classify(r);
  return { ...r, j9: c };
});

const counts = {};
for (const r of final) counts[r.j9.status] = (counts[r.j9.status] || 0) + 1;
const f9counts = {};
for (const r of final) f9counts[r.f9.newStatus] = (f9counts[r.f9.newStatus] || 0) + 1;
const transitions = {};
for (const r of final) {
  const t = `${r.f9.newStatus} → ${r.j9.status}`;
  if (r.f9.newStatus !== r.j9.status) transitions[t] = (transitions[t] || 0) + 1;
}
const changed = final.filter((r) => r.f9.newStatus !== r.j9.status).map((r) => ({ key: r.key, level: r.level, ability: r.ability, from: r.f9.newStatus, to: r.j9.status, ruleRef: r.j9.ruleRef }));
const bucket = (s) => final.filter((r) => r.j9.status === s).map((r) => ({ key: r.key, level: r.level, ability: r.ability, templateId: r.templateId, pl: r.powerLevel, ruleRef: r.j9.ruleRef, note: r.j9.note, severity: r.j9.severity, subtype: r.j9.subtype, conflict: r.j9.conflict }));

const out = {
  generatedAt: new Date().toISOString(),
  dumpSummary,
  counts9F: f9counts,
  counts9J: counts,
  transitions,
  changed,
  mismatch: bucket('MISMATCH'),
  designPending: bucket('DESIGN PENDING'),
  sourceMissing: bucket('SOURCE MISSING'),
  unresolved: bucket('UNRESOLVED'),
  approvedExceptions: bucket('APPROVED EXCEPTION'),
  conflicts: final.filter((r) => r.j9.conflict).map((r) => `${r.key} L${r.level} ${r.ability}`),
  rows: final,
};
writeFileSync('scripts/_batch9j-final.json', JSON.stringify(out, null, 2));

// ---- Appendix A markdown ----------------------------------------------------
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const short = (s, n) => { const t = esc(s); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const lines = [];
lines.push('| # | Artifact | L | Ability | Power ID / Stone | PL | Effect value | Range / Radius | Resource | Runtime impl | Tree | Pack | 9F | 9J | Rule evidence |');
lines.push('|---:|---|---:|---|---|---:|---|---|---|---|---|---|---|---|---|');
let i = 0;
for (const r of final) {
  i++;
  const pid = r.templateId
    ? r.templateId
    : r.stone
      ? `${r.stone.kind}:${r.stone.stonePowerId || r.stone.attribute}${r.stone.prefillRank ? ` R${r.stone.prefillRank}` : r.stone.amount != null ? ` ×${r.stone.amount}` : ''}`
      : 'authored';
  const eff = r.rowSpecial ? `${r.rowSpecial} — ${short(r.rowEffect, 70)}` : short(r.rowEffect, 90);
  const rr = [r.rowRange, r.rowAoe].filter(Boolean).join(' / ') || '—';
  const resource = [
    r.limited ? 'Limited (1 global/Safe Haven)' : '',
    /Safe Haven Rest/i.test(r.rowEffect) && !r.limited ? 'per Safe Haven Rest' : '',
    r.cost?.action ? `action:${r.cost.action}` : '',
    /MR Rounds|Mastery Rank Rounds/i.test(r.rowDuration || '') ? 'MR Rounds' : '',
  ].filter(Boolean).join('; ') || '—';
  const impl = r.templateId
    ? `${r.templateCategory || 'template'}${r.tplMechanics ? ' (mechanics)' : ''}${r.effectOverridden ? ' +text override' : ''}`
    : r.stone
      ? 'stoneFunction'
      : 'authored row (descriptive)';
  const tree = r.tree.visibleAtOwnLevel ? `ok v${r.tree.seedVersion}` : 'NOT VISIBLE';
  const pack = r.pack.status === 'MATCH' ? `ok v${r.pack.seedVersion}` : r.isGeneral ? 'n/a (seed)' : r.pack.status;
  const st = r.j9.status + (r.j9.conflict ? ' ⚠' : '') + (r.j9.subtype ? ` (${r.j9.subtype})` : '') + (r.j9.severity ? ` [${r.j9.severity}]` : '');
  lines.push(`| ${i} | ${esc(r.name)} | ${r.level} | ${esc(r.ability)} | \`${esc(pid)}\` | ${r.powerLevel ?? '—'} | ${eff} | ${esc(rr)} | ${esc(resource)} | ${esc(impl)} | ${tree} | ${pack} | ${r.f9.newStatus} | **${st}** | ${short(r.j9.ruleRef, 110)} |`);
}
writeFileSync('scripts/_batch9j-appendix-a.md', lines.join('\n') + '\n');

console.log(JSON.stringify({ counts9F: f9counts, counts9J: counts, transitions, conflicts: out.conflicts }, null, 2));
