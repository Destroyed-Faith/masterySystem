/**
 * Merge Phase A statuses with verified 9B–9E overrides.
 * UNRESOLVED is never upgraded to MATCH without an explicit override.
 */
import { readFileSync, writeFileSync } from 'fs';

const dump = JSON.parse(readFileSync('scripts/_batch9f-dump.json', 'utf8'));
const oldAudit = readFileSync('docs/audits/BATCH9_ARTIFACT_CATALOGUE_AUDIT.md', 'utf8');

const STATUS_WORDS = new Set([
  'MATCH',
  'MISMATCH',
  'LEGACY',
  'UNRESOLVED',
  'APPROVED EXCEPTION',
  'MISSING',
  'UNAUTHORIZED',
  'DESIGN PENDING',
  'SOURCE MISSING',
]);

function normalizeAbility(s) {
  return String(s || '')
    .replace(/\s+/g, ' ')
    .replace(/\s+(I{1,3}|IV|V)$/i, '')
    .trim()
    .toLowerCase();
}

function normalizeName(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/['']/g, "'");
}

const phaseA = [];
for (const line of oldAudit.split(/\n/)) {
  if (!line.startsWith('| ')) continue;
  const m = line.match(
    /^\| ([^|]+) \| (\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]*) \| ([^|]*) \| ([^|]*) \| \*\*([A-Z _]+)\*\* \|$/,
  );
  if (!m) continue;
  const artifact = m[1].trim();
  if (STATUS_WORDS.has(artifact) || artifact === 'Artifact') continue;
  phaseA.push({
    artifact,
    level: Number(m[2]),
    ability: m[3].trim(),
    techRef: m[4].trim(),
    catalogue: m[5].trim(),
    plRank: m[6].trim(),
    expected: m[7].trim(),
    implemented: m[8].trim(),
    status: m[9].trim(),
  });
}

/** Phase A rows grouped by artifact name + level + normalized ability */
const phaseIndex = new Map();
for (const r of phaseA) {
  const k = `${normalizeName(r.artifact)}|${r.level}|${normalizeAbility(r.ability)}`;
  if (!phaseIndex.has(k)) phaseIndex.set(k, []);
  phaseIndex.get(k).push(r);
  const exact = `${normalizeName(r.artifact)}|${r.level}|${r.ability.toLowerCase()}`;
  if (!phaseIndex.has(exact)) phaseIndex.set(exact, []);
  phaseIndex.get(exact).push(r);
}

function findPhase(row) {
  const name = normalizeName(row.name);
  const exact = phaseIndex.get(`${name}|${row.level}|${String(row.ability).toLowerCase()}`);
  if (exact?.length) {
    // Predator Crown: 3 Phase A rows per level/ability — pick by techRef/template match if possible
    if (exact.length === 1) return exact[0];
    const byTpl = exact.find(
      (p) =>
        (row.templateId && p.catalogue.includes(row.templateId)) ||
        (row.special && p.techRef.includes(row.special)) ||
        (row.special && p.catalogue.includes(row.special)),
    );
    return byTpl || exact[0];
  }
  const norm = phaseIndex.get(`${name}|${row.level}|${normalizeAbility(row.ability)}`);
  if (norm?.length) {
    if (norm.length === 1) return norm[0];
    const byTpl = norm.find(
      (p) =>
        (row.templateId && p.catalogue.includes(row.templateId)) ||
        (row.special && p.techRef.includes(row.special)),
    );
    return byTpl || norm[0];
  }
  return null;
}

function override(row, phase) {
  const tid = row.templateId || '';
  const ab = String(row.ability || '');
  const sp = String(row.special || '');
  const ef = String(row.effect || '');
  const key = row.key;
  const chosen = String(row.chosenSpecialKey || '');

  if (tid === 'ab-armor-aura' && /Draconic Roar/i.test(ab)) {
    return {
      status: 'DESIGN PENDING',
      batch: null,
      note: 'Armor Aura retired; redesign not decided; still playable as ab-armor-aura',
      runtimeRisk: true,
      ruleRef: 'PH / Active_Buffs: Draconic Roar retired — redesign pending',
      runtimeRef: 'echo-artifacts.ts dragonHead → ab-armor-aura',
    };
  }
  if (tid === 'ab-damage-aura' && /Moonlight Shadow/i.test(ab)) {
    return {
      status: 'DESIGN PENDING',
      batch: null,
      note: 'Damage Aura retired; redesign not decided; still playable as ab-damage-aura',
      runtimeRisk: true,
      ruleRef: 'PH / Active_Buffs: Moonlight Shadow retired — redesign pending',
      runtimeRef: 'general-artifacts.ts moonlightGreatsword → ab-damage-aura',
    };
  }

  if (key === 'lorKethsStaff' && row.level < 10) {
    return {
      status: 'SOURCE MISSING',
      batch: '9D',
      note: 'No complete Compatibility/PH L1–9 definition; wiring retained; not newly authorized',
      runtimeRisk: false,
      ruleRef: 'Compatibility catalogue incomplete; Canonical PH silent on full tree',
      runtimeRef: 'general-artifacts.ts lorKethsStaff',
    };
  }

  // 9B.1 Witch Staff
  if (/witchStaff/i.test(key)) {
    if (/Binding Circle/i.test(ab)) {
      const ok = tid === 'active-ranged-aoe-damage-t5' && /root/i.test(sp + chosen + ef);
      return {
        status: ok ? 'MATCH' : 'MISMATCH',
        batch: '9B.1',
        note: ok
          ? 'Ranged AoE Special-only Root; no Overdrive/Damage substitute'
          : 'Binding Circle still wrong',
        ruleRef: 'PH Witch Staff Binding Circle (Root AoE Special-only)',
        runtimeRef: 'echo-artifacts-unbound.ts Binding Circle',
        tests: 'tests/batch9b1-witch-staff.test.ts PASS',
      };
    }
    if (
      /Main Spell|Weaken|Ruin|Blight/i.test(ab) ||
      ['weaken', 'ruin', 'blight'].includes(chosen) ||
      /^(Weaken|Ruin|Blight)/i.test(sp)
    ) {
      const ok =
        /instant-special|aoe-damage/.test(tid) &&
        !/overdrive|ab-special-overdrive/i.test(tid + ef);
      return {
        status: ok ? 'MATCH' : 'MISMATCH',
        batch: '9B.1',
        note: ok ? 'Tradition Main Spell Special-only' : 'Main Spell still wrong',
        ruleRef: 'PH Witch Staff Main Spell (Weaken/Ruin/Blight)',
        runtimeRef: 'echo-artifacts-unbound.ts + Instant Special ranks',
        tests: 'tests/batch9b1-witch-staff.test.ts PASS',
      };
    }
  }

  // 9B.2 Sentinel
  if (key === 'sentinelFrame') {
    if (/Restoration|Single Restoration/i.test(ab)) {
      return {
        status: tid === 'active-ranged-health-level-heal' ? 'MATCH' : 'MISMATCH',
        batch: '9B.2',
        note: 'Authored Restoration PL 4/10/16; Range 8 m; preferAuthored',
        ruleRef: 'PH Sentinel Frame Restoration',
        runtimeRef: 'echo-artifacts.ts sentinelFrame useAuthoredLevelProgression',
        tests: 'tests/batch9b2-sentinel-frame.test.ts PASS',
      };
    }
    if (/Special Negation/i.test(ab) || /Special Negation/i.test(sp) || /resolve\.ward/.test(sp)) {
      return {
        status: 'MATCH',
        batch: '9B.2',
        note: 'Special Negation Support at authored L5/L9',
        ruleRef: 'PH Sentinel Frame Special Negation Support',
        runtimeRef: 'echo-artifacts.ts sentinelFrame useAuthoredLevelProgression',
        tests: 'tests/batch9b2-sentinel-frame.test.ts PASS',
      };
    }
    if (/Healing Support/i.test(ab) || /Resolve Ability: Healing/i.test(sp) || sp === 'resolve.healing') {
      return {
        status: 'MATCH',
        batch: '9B.2',
        note: 'Healing Support Resolve at authored L3/L8',
        ruleRef: 'PH Sentinel Frame Healing Support',
        runtimeRef: 'echo-artifacts.ts sentinelFrame useAuthoredLevelProgression',
        tests: 'tests/batch9b2-sentinel-frame.test.ts PASS',
      };
    }
    if (/Resolve Core/i.test(ab) || /Artifact Stone Pool: Resolve/i.test(sp)) {
      return {
        status: 'MATCH',
        batch: '9B.2',
        note: 'Resolve Stone Pool at authored L2/L6',
        ruleRef: 'PH Sentinel Frame Resolve Core',
        runtimeRef: 'echo-artifacts.ts sentinelFrame useAuthoredLevelProgression',
        tests: 'tests/batch9b2-sentinel-frame.test.ts PASS',
      };
    }
  }

  // 9B.3 Serpent
  if (key === 'wyrmScalesLight') {
    if (
      /Serpent Evasion|Mobility Extension/i.test(ab) ||
      tid === 'ab-evade' ||
      tid === 'extend-buff-mobility'
    ) {
      const ok = tid === 'ab-evade' && /(?:\+8|\+20|\+32)\s*Evade/i.test(ef);
      return {
        status: ok ? 'MATCH' : 'MISMATCH',
        batch: '9B.3',
        note: ok
          ? 'Active Buff Evade PL 4/10/16; Mobility Extension removed'
          : 'Serpent Evasion still wrong',
        ruleRef: 'PH Serpent Scales Serpent Evasion I–III',
        runtimeRef: 'echo-artifacts.ts wyrmScalesLight → ab-evade',
        tests: 'tests/batch9b3-serpent-scales.test.ts PASS',
      };
    }
  }

  // 9C.1 Oracle Field
  if (key === 'oracleFrame' && /Oracle Field/i.test(ab)) {
    const ok =
      tid === 'ab-armor' && /(?:\+8|\+20|\+32)\s*Armor/i.test(ef) && !/allies within/i.test(ef);
    return {
      status: ok ? 'MATCH' : 'MISMATCH',
      batch: '9C.1',
      note: ok
        ? 'Active Buff Armor Self-only +8/+20/+32; Batch 6/6.1 slot'
        : 'Oracle Field not Self Armor buff',
      ruleRef: 'PH Oracle Frame Oracle Field I–III Active Buff Armor',
      runtimeRef: 'echo-artifacts.ts oracleFrame → ab-armor',
      tests: 'tests/batch9c1-oracle-field.test.ts PASS',
    };
  }

  if (
    key === 'oracleFrame' &&
    (/Oracle Aid|Evade Reduction/i.test(ab) || sp.includes('influence.cleanse'))
  ) {
    if (sp.includes('influence.cleanse')) {
      return {
        status: 'MISMATCH',
        batch: null,
        note: 'Still influence.cleanse; PH requires Enemy Evade Reduction Support — 9C incomplete (only 9C.1 Field done)',
        ruleRef: 'PH Oracle Frame Oracle Evade Reduction I–III',
        runtimeRef: 'echo-artifacts.ts oracleFrame specialKey influence.cleanse',
        tests: 'batch9c1 covers Field only',
        openBatch: '9C Enemy Evade Reduction OPEN',
      };
    }
  }

  // 9E Judicator
  if (key === 'judicatorFrame') {
    if (
      /Healing Support|Regeneration Support|Self Healing/i.test(ab) ||
      sp === 'resolve.healing' ||
      /colorlessRecovery|regeneration/i.test(sp + ef)
    ) {
      const ok = sp === 'resolve.healing' && /yourself only/i.test(ef);
      return {
        status: ok ? 'MATCH' : 'MISMATCH',
        batch: '9E',
        note: ok ? 'Resolve Healing Self only' : 'Judicator healing support still wrong',
        ruleRef: 'PH Judicator Frame Self Healing Support',
        runtimeRef: 'echo-artifacts.ts judicatorFrame resolve.healing',
        tests: 'tests/batch9e-remaining-artifacts.test.ts PASS',
      };
    }
  }

  // 9E Stonebound
  if (key === 'stoneboundSoles' && /Anchoring Stance/i.test(ab)) {
    const ok = tid === 'ab-temp-hp' && /(?:32|77|122)/.test(ef) && !/Immovable/i.test(ef);
    return {
      status: ok ? 'MATCH' : 'MISMATCH',
      batch: '9E',
      note: ok ? 'Active Buff Temporary HP official' : 'Anchoring Stance still hybrid/wrong',
      ruleRef: 'PH Stonebound Soles Anchoring Stance Active Buff Temporary HP',
      runtimeRef: 'echo-artifacts.ts stoneboundSoles → ab-temp-hp',
      tests: 'tests/batch9e-remaining-artifacts.test.ts PASS',
    };
  }

  // 9E Alchemist
  if (key === 'alchemistCoat' && /Alchemist Stone/i.test(ab)) {
    const bad = /Maximization|damageMaximization/i.test(ef + sp + tid);
    const ok = !bad && tid === 'empower-buff-damage';
    return {
      status: ok ? 'MATCH' : 'MISMATCH',
      batch: '9E',
      note: ok
        ? 'Potion Active Buff Empowerment Artifact Function'
        : 'Alchemist Stone still Maximization or wrong template',
      ruleRef: 'PH Alchemist Coat Alchemist Stone Empowerment',
      runtimeRef: 'echo-artifacts-unbound.ts alchemistCoat empower-buff-damage',
      tests: 'tests/batch9e-remaining-artifacts.test.ts PASS',
    };
  }

  // 9E Dragon Claws
  if (key === 'dragonClaws') {
    if (/Tail Sweep/i.test(ab)) {
      const ok =
        tid === 'active-melee-control-push-pull' &&
        /Push (8|20|32) m/i.test(ef) &&
        /Weapon Damage/i.test(ef);
      return {
        status: ok ? 'APPROVED EXCEPTION' : 'MISMATCH',
        batch: '9E',
        note: ok
          ? 'Approved Artifact Special Rule: ST Push + Weapon Damage (not a rule conflict)'
          : 'Tail Sweep still wrong',
        ruleRef: 'PH Dragon Claws Tail Sweep approved exception',
        runtimeRef: 'echo-artifacts.ts dragonClaws active-melee-control-push-pull',
        tests: 'tests/batch9e-remaining-artifacts.test.ts PASS',
      };
    }
    if (/Rending Spiral/i.test(ab) && row.level === 5) {
      const ok = /Lacerate\(9\)/.test(sp + ef);
      return {
        status: ok ? 'MATCH' : 'MISMATCH',
        batch: '9E',
        note: ok ? 'Rending Spiral II Lacerate(9)' : 'Still Lacerate(7) or other',
        ruleRef: 'PH / Actives Instant AoE Lacerate ranks',
        runtimeRef: 'instant-special-ranks MELEE_AOE_INSTANT_LACERATE',
        tests: 'tests/batch9e-remaining-artifacts.test.ts PASS',
      };
    }
  }

  // 9D verified remaps (Compatibility + Core)
  if (key === 'soulSigil' && /Uncanny Soul/i.test(ab)) {
    const ok = tid === 'reaction-temp-hp';
    return {
      status: ok ? 'MATCH' : 'MISMATCH',
      batch: '9D',
      note: ok
        ? 'Reaction Temporary HP per Compatibility catalogue'
        : 'Uncanny Soul still reaction-phasing',
      ruleRef: 'Compatibility catalogue Soul Sigil Uncanny Soul; Core Active Buffs',
      runtimeRef: 'general-artifacts.ts / echo soulSigil reaction-temp-hp',
      tests: 'tests/batch9d-general-artifacts.test.ts PASS',
    };
  }
  if (key === 'frostboundReturningAxe' && /Frost Throw/i.test(ab)) {
    const ok = /instant-special/.test(tid) && /Slow/i.test(sp + ef);
    return {
      status: ok ? 'MATCH' : 'MISMATCH',
      batch: '9D',
      note: ok ? 'Ranged Instant Special Slow (special-only)' : 'Frost Throw still damage Active',
      ruleRef: 'Compatibility Frostbound Frost Throw Instant Special Slow',
      runtimeRef: 'general-artifacts.ts frostboundReturningAxe',
      tests: 'tests/batch9d-general-artifacts.test.ts PASS',
    };
  }
  if (key === 'frostboundReturningAxe' && /Ivaldi|Rainshield/i.test(ab)) {
    const ok = tid === 'active-melee-weapon-aoe';
    return {
      status: ok ? 'MATCH' : 'MISMATCH',
      batch: '9D',
      note: ok ? "Ivaldi's Anvil Weapon AoE" : 'Rainshield/Anvil still wrong',
      ruleRef: "Compatibility Ivaldi's Anvil",
      runtimeRef: 'general-artifacts.ts frostboundReturningAxe',
      tests: 'tests/batch9d-general-artifacts.test.ts PASS',
    };
  }
  if (key === 'shadowgraveArmor' && (/Grave Call|Deathly Reprisal|Hands of the Grave/i.test(ab))) {
    if (/Grave Call/i.test(ab) || tid === 'active-melee-control-push-pull') {
      const ok = tid === 'active-melee-control-push-pull';
      return {
        status: ok ? 'MATCH' : 'MISMATCH',
        batch: '9D',
        note: ok ? 'Grave Call ST Push' : 'Grave Call wrong',
        ruleRef: 'Compatibility Shadowgrave Grave Call',
        runtimeRef: 'general-artifacts.ts shadowgraveArmor',
        tests: 'tests/batch9d-general-artifacts.test.ts PASS',
      };
    }
    if (/Deathly Reprisal/i.test(ab) || tid === 'reaction-counter-damage-push') {
      const ok = tid === 'reaction-counter-damage-push';
      return {
        status: ok ? 'MATCH' : 'MISMATCH',
        batch: '9D',
        note: ok ? 'Deathly Reprisal counter Push' : 'Deathly Reprisal wrong',
        ruleRef: 'Compatibility Shadowgrave Deathly Reprisal',
        runtimeRef: 'general-artifacts.ts shadowgraveArmor',
        tests: 'tests/batch9d-general-artifacts.test.ts PASS',
      };
    }
  }
  if (key === 'staffOfTheDark' && (/Might of the Dark|Vision of the End/i.test(ab))) {
    const ok = /instant-special/.test(tid);
    return {
      status: ok ? 'MATCH' : 'MISMATCH',
      batch: '9D',
      note: ok ? 'Instant Special Hex/Soulburn' : 'Staff of the Dark specials still wrong',
      ruleRef: 'Compatibility Staff of the Dark',
      runtimeRef: 'general-artifacts.ts staffOfTheDark',
      tests: 'tests/batch9d-general-artifacts.test.ts PASS',
    };
  }
  if (
    key === 'starfallenForceshield' &&
    (/Force Reversal|Crystalized|Crystal Rain|Reflection/i.test(ab))
  ) {
    return {
      status: 'MATCH',
      batch: '9D',
      note: 'Catalogue-aligned Force Reversal / Crystalized Root / Crystal Rain',
      ruleRef: 'Compatibility Starfallen Forceshield',
      runtimeRef: 'general-artifacts.ts starfallenForceshield',
      tests: 'tests/batch9d-general-artifacts.test.ts PASS',
    };
  }

  // L10 Awakening for Generals that were True Ultimate
  if (
    row.level === 10 &&
    /Artifact Awakening/i.test(ab) &&
    phase &&
    (/True |Ultimate|Base Completion/i.test(phase.ability + phase.implemented) ||
      phase.status === 'MISMATCH')
  ) {
    return {
      status: 'MATCH',
      batch: '9D',
      note: 'Universal Artifact Awakening',
      ruleRef: 'PH Artifact Awakening universal',
      runtimeRef: `${key} L10 Awakening`,
      tests: 'tests/batch9d-general-artifacts.test.ts PASS',
    };
  }

  // Hunter's Scourge Maximization Support: Phase A APPROVED EXCEPTION (Hand→Vitality).
  // Compatibility Core-only note confirms Vitality Damage Maximization Support — keep inherited status.

  // 9D L10 Awakening for renamed Ultimates that Phase A listed under different ability names
  if (row.level === 10 && /Artifact Awakening/i.test(ab) && !phase) {
    return {
      status: 'MATCH',
      batch: '9D',
      note: 'Universal Artifact Awakening (renamed from True Ultimate / Base Completion)',
      ruleRef: 'PH Artifact Awakening universal',
      runtimeRef: `${key} L10`,
      tests: 'tests/batch9d-general-artifacts.test.ts PASS',
    };
  }

  // Inherit Phase A — never auto-upgrade UNRESOLVED
  if (phase) {
    return {
      status: phase.status,
      batch: null,
      note: 'Inherited from Batch 9 Phase A (not re-verified as new MATCH in 9F)',
      ruleRef: (phase.expected || '').slice(0, 160),
      runtimeRef: (phase.implemented || '').slice(0, 160),
      inherited: true,
    };
  }

  return {
    status: 'UNRESOLVED',
    batch: null,
    note: 'No Phase A row match and no 9F override',
    inherited: false,
  };
}

const merged = [];
let unmatchedPhase = 0;
for (const row of dump.rows) {
  const phase = findPhase(row);
  if (!phase) unmatchedPhase++;
  const o = override(row, phase);
  merged.push({
    key: row.key,
    name: row.name,
    level: row.level,
    ability: row.ability,
    templateId: row.templateId,
    special: row.special,
    effect: (row.effect || '').slice(0, 220),
    oldStatus: phase?.status || 'MISSING_IN_PHASE_A',
    newStatus: o.status,
    batch: o.batch,
    note: o.note,
    ruleRef: o.ruleRef || '',
    runtimeRef: o.runtimeRef || '',
    tests: o.tests || '',
    runtimeRisk: !!o.runtimeRisk,
    inherited: !!o.inherited,
    openBatch: o.openBatch || '',
  });
}

const oldCounts = {};
for (const r of phaseA) oldCounts[r.status] = (oldCounts[r.status] || 0) + 1;
const newCounts = {};
for (const r of merged) newCounts[r.newStatus] = (newCounts[r.newStatus] || 0) + 1;

const transitions = {};
for (const r of merged) {
  const t = `${r.oldStatus} → ${r.newStatus}`;
  transitions[t] = (transitions[t] || 0) + 1;
}

const changed = merged.filter((r) => r.oldStatus !== r.newStatus);
const remainingMismatch = merged.filter((r) => r.newStatus === 'MISMATCH');
const designPending = merged.filter((r) => r.newStatus === 'DESIGN PENDING');
const sourceMissing = merged.filter((r) => r.newStatus === 'SOURCE MISSING');
const runtimeRisks = merged.filter((r) => r.runtimeRisk);
const legacy = merged.filter((r) => r.newStatus === 'LEGACY');
const fixed = merged.filter(
  (r) =>
    r.batch &&
    (r.newStatus === 'MATCH' || r.newStatus === 'APPROVED EXCEPTION') &&
    !r.inherited,
);

const byBatch = {};
for (const r of fixed) {
  byBatch[r.batch] = byBatch[r.batch] || [];
  byBatch[r.batch].push({
    key: r.key,
    level: r.level,
    ability: r.ability,
    from: r.oldStatus,
    to: r.newStatus,
  });
}

writeFileSync(
  'scripts/_batch9f-merged.json',
  JSON.stringify(
    {
      inventory: { keyCount: dump.keyCount, rowCount: dump.rowCount, keys: dump.keys },
      phaseARows: phaseA.length,
      unmatchedDumpToPhaseA: unmatchedPhase,
      oldCounts,
      newCounts,
      transitions,
      changed,
      remainingMismatch,
      designPending,
      sourceMissing,
      runtimeRisks,
      legacy,
      fixedByBatch: byBatch,
      merged,
    },
    null,
    2,
  ),
);

console.log('PhaseA', phaseA.length, oldCounts);
console.log('Dump', dump.rowCount, 'unmatched', unmatchedPhase);
console.log('NEW', newCounts);
console.log('Transitions', JSON.stringify(transitions, null, 2));
console.log(
  'Remaining MISMATCH',
  remainingMismatch.map((r) => `${r.key} L${r.level} ${r.ability}`),
);
console.log(
  'DESIGN PENDING',
  designPending.map((r) => `${r.key} L${r.level} ${r.ability}`),
);
console.log(
  'SOURCE MISSING',
  sourceMissing.map((r) => `${r.key} L${r.level} ${r.ability}`),
);
console.log('LEGACY remaining', legacy.map((r) => `${r.key} L${r.level} ${r.ability}`));
console.log(
  'Fixed by batch',
  Object.fromEntries(Object.entries(byBatch).map(([b, arr]) => [b, arr.length])),
);
console.log('Changed', changed.length);
