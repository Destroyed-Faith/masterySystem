import { readFileSync, writeFileSync } from 'fs';

const dump = JSON.parse(readFileSync('scripts/_batch9f-dump.json', 'utf8'));
const oldAudit = readFileSync('docs/audits/BATCH9_ARTIFACT_CATALOGUE_AUDIT.md', 'utf8');

const GENERAL_KEYS = new Set([
  'aetherialStaff',
  'arcaneNecklace',
  'championsBlade',
  'cloakOfShadows',
  'huntersScourge',
  'lorKethsStaff',
  'maskOfTheFaceless',
  'moonlightBlade',
  'starfallenBlade',
  'trueHollow',
  'frostThrow',
]);

const oldRows = [];
for (const line of oldAudit.split(/\n/)) {
  if (!line.startsWith('| ') || line.includes('Artifact | Level')) continue;
  const m = line.match(/^\| ([^|]+) \| (\d+) \| ([^|]+) \|.*\|\ \*\*([A-Z _]+)\*\* \|$/);
  if (!m) continue;
  oldRows.push({
    artifact: m[1].trim(),
    level: Number(m[2]),
    ability: m[3].trim(),
    status: m[4].trim(),
  });
}
const oldCounts = {};
for (const r of oldRows) oldCounts[r.status] = (oldCounts[r.status] || 0) + 1;

function classify(row) {
  const tid = row.templateId || '';
  const ab = String(row.ability || '');
  const sp = String(row.special || '');
  const ef = String(row.effect || '');
  const key = row.key;
  const chosen = String(row.chosen || row.chosenSpecialKey || '');

  if (row.level === 10 && /Artifact Awakening/i.test(ab)) {
    return { status: 'MATCH', batch: 'core/9D', note: 'Universal Artifact Awakening' };
  }

  if (tid === 'ab-armor-aura' || tid === 'ab-damage-aura') {
    if (/Draconic Roar/i.test(ab)) {
      return {
        status: 'DESIGN PENDING',
        batch: null,
        note: 'Armor Aura retired; redesign not decided; still playable',
        runtimeRisk: true,
      };
    }
    if (/Moonlight Shadow/i.test(ab)) {
      return {
        status: 'DESIGN PENDING',
        batch: null,
        note: 'Damage Aura retired; redesign not decided; still playable',
        runtimeRisk: true,
      };
    }
    return {
      status: 'LEGACY',
      batch: null,
      note: 'Retired aura template still granted',
      runtimeRisk: true,
    };
  }

  if (key === 'lorKethsStaff' && row.level < 10) {
    return {
      status: 'SOURCE MISSING',
      batch: '9D',
      note: 'No full catalogue/PH progression; retained wiring not newly authorized',
      runtimeRisk: false,
    };
  }

  if (/witchStaff/i.test(key)) {
    if (/Binding Circle/i.test(ab)) {
      if (tid === 'active-ranged-aoe-damage-t5' && /root/i.test(sp + chosen)) {
        return { status: 'MATCH', batch: '9B.1', note: 'Ranged AoE Special-only Root' };
      }
      return { status: 'MISMATCH', batch: '9B.1', note: 'Binding Circle unexpected' };
    }
    if (
      /Main Spell|Weaken|Ruin|Blight/i.test(ab) ||
      ['weaken', 'ruin', 'blight'].includes(chosen)
    ) {
      if (/instant-special|aoe-damage/.test(tid) || /Weaken|Ruin|Blight/i.test(ab + sp + ef)) {
        return {
          status: 'MATCH',
          batch: '9B.1',
          note: 'Tradition Main Spell Special-only',
        };
      }
    }
  }

  if (key === 'sentinelFrame') {
    if (/Restoration|Single Restoration/i.test(ab)) {
      if (tid === 'active-ranged-health-level-heal') {
        return { status: 'MATCH', batch: '9B.2', note: 'Authored Restoration PL 4/10/16' };
      }
      return { status: 'MISMATCH', batch: '9B.2', note: 'Restoration template wrong' };
    }
    if (/Special Negation/i.test(ab) || /resolve\.ward/.test(sp)) {
      return { status: 'MATCH', batch: '9B.2', note: 'Special Negation Support' };
    }
    if (/Healing Support/i.test(ab) || sp === 'resolve.healing') {
      return { status: 'MATCH', batch: '9B.2', note: 'Healing Support' };
    }
    if (/Resolve Core/i.test(ab)) {
      return { status: 'MATCH', batch: '9B.2', note: 'Resolve Pool' };
    }
  }

  if (key === 'wyrmScalesLight') {
    if (/Serpent Evasion|Mobility Extension|Evade/i.test(ab)) {
      if (tid === 'ab-evade') {
        return { status: 'MATCH', batch: '9B.3', note: 'Active Buff Evade +8/+20/+32' };
      }
      if (/extend-buff-mobility/.test(tid)) {
        return { status: 'MISMATCH', batch: '9B.3', note: 'Mobility Extension still present' };
      }
    }
  }

  if (key === 'oracleFrame') {
    if (/Oracle Field/i.test(ab)) {
      if (tid === 'ab-armor') {
        return {
          status: 'MATCH',
          batch: '9C.1',
          note: 'Active Buff Armor Self-only +8/+20/+32',
        };
      }
      return { status: 'MISMATCH', batch: '9C.1', note: 'Oracle Field not Armor buff' };
    }
    if (/Oracle Aid|Evade Reduction|cleanse/i.test(ab + sp) || sp.includes('influence.cleanse')) {
      if (sp.includes('influence.cleanse') || /cleanse/i.test(sp)) {
        return {
          status: 'MISMATCH',
          batch: null,
          note: 'Still influence.cleanse; Enemy Evade Reduction Support not fixed (9C incomplete)',
        };
      }
    }
    if (/Influence Core/i.test(ab)) {
      return { status: 'MATCH', batch: null, note: 'Influence Stone Pool' };
    }
  }

  if (key === 'judicatorFrame') {
    if (
      /Healing Support|Regeneration Support/i.test(ab) ||
      sp === 'resolve.healing' ||
      /colorlessRecovery|regeneration/i.test(sp + ef)
    ) {
      if (sp === 'resolve.healing' || /yourself only/i.test(ef)) {
        return { status: 'MATCH', batch: '9E', note: 'Resolve Healing Self only' };
      }
      if (/colorlessRecovery|regeneration/i.test(sp + ef)) {
        return { status: 'MISMATCH', batch: '9E', note: 'Still Influence Recovery' };
      }
    }
  }

  if (key === 'stoneboundSoles' && /Anchoring Stance/i.test(ab)) {
    if (tid === 'ab-temp-hp' && /32|77|122/.test(ef) && !/Immovable/i.test(ef)) {
      return { status: 'MATCH', batch: '9E', note: 'Active Buff Temporary HP' };
    }
    if (tid === 'ab-immovable-temp-hp' || /Immovable/i.test(ef)) {
      return { status: 'MISMATCH', batch: '9E', note: 'Hybrid Immovable still present' };
    }
  }

  if (key === 'alchemistCoat' && /Alchemist Stone/i.test(ab)) {
    if (/Maximization|damageMaximization/i.test(ef + sp + tid)) {
      return { status: 'MISMATCH', batch: '9E', note: 'Still Maximization' };
    }
    if (tid === 'empower-buff-damage' || /Empowerment|\+1|\+2|\+3/.test(ef + row.type)) {
      return { status: 'MATCH', batch: '9E', note: 'Potion Active Buff Empowerment' };
    }
  }

  if (key === 'dragonClaws') {
    if (/Tail Sweep/i.test(ab)) {
      if (
        tid === 'active-melee-control-push-pull' &&
        /Push (8|20|32) m/i.test(ef) &&
        /Weapon Damage/i.test(ef)
      ) {
        return {
          status: 'APPROVED EXCEPTION',
          batch: '9E',
          note: 'Approved ST Push + Weapon Damage Artifact Special Rule',
        };
      }
      if (tid === 'active-melee-weapon-aoe') {
        return { status: 'MISMATCH', batch: '9E', note: 'Still weapon AoE Tail Sweep' };
      }
    }
    if (/Rending Spiral/i.test(ab)) {
      if (row.level === 5 && /Lacerate\(9\)/.test(sp + ef)) {
        return { status: 'MATCH', batch: '9E', note: 'Lacerate(9) Instant AoE' };
      }
      if (row.level === 2 && /Lacerate\(5\)/.test(sp + ef)) {
        return { status: 'MATCH', batch: '9E', note: 'Lacerate(5)' };
      }
      if (row.level === 8 && /Lacerate\(10\)/.test(sp + ef)) {
        return { status: 'MATCH', batch: '9E', note: 'Lacerate(10)' };
      }
      if (row.level === 5 && /Lacerate\(7\)/.test(sp)) {
        return { status: 'MISMATCH', batch: '9E', note: 'Still Lacerate(7)' };
      }
    }
  }

  if (GENERAL_KEYS.has(key) && /Moonlight Shadow/i.test(ab)) {
    return {
      status: 'DESIGN PENDING',
      batch: null,
      note: 'Moonlight Shadow redesign pending',
      runtimeRisk: true,
    };
  }

  return {
    status: 'UNRESOLVED',
    batch: null,
    note: 'Not re-verified line-by-line in 9F beyond Batch 9 Phase A; no automatic MATCH upgrade',
  };
}

const classified = dump.rows.map((r) => ({ ...r, ...classify(r) }));
const counts = {};
for (const r of classified) counts[r.status] = (counts[r.status] || 0) + 1;

const mismatches = classified.filter((r) => r.status === 'MISMATCH');
const design = classified.filter(
  (r) => r.status === 'DESIGN PENDING' || r.status === 'SOURCE MISSING',
);
const legacyRisk = classified.filter((r) => r.runtimeRisk);
const fixedByBatch = {};
for (const r of classified) {
  if (!r.batch) continue;
  if (!fixedByBatch[r.batch]) fixedByBatch[r.batch] = { MATCH: 0, 'APPROVED EXCEPTION': 0, other: 0 };
  if (r.status === 'MATCH' || r.status === 'APPROVED EXCEPTION') {
    fixedByBatch[r.batch][r.status] = (fixedByBatch[r.batch][r.status] || 0) + 1;
  } else {
    fixedByBatch[r.batch].other += 1;
  }
}

writeFileSync(
  'scripts/_batch9f-classified.json',
  JSON.stringify(
    {
      oldParsed: oldRows.length,
      oldCounts,
      counts,
      fixedByBatch,
      mismatches,
      design,
      legacyRisk,
      classified,
    },
    null,
    2,
  ),
);

console.log('OLD parsed', oldRows.length, oldCounts);
console.log('NEW', counts);
console.log(
  'MISMATCH',
  mismatches.map((m) => `${m.key} L${m.level} ${m.ability} :: ${m.note}`),
);
console.log(
  'DESIGN/SOURCE',
  design.map((m) => `${m.key} L${m.level} ${m.ability} :: ${m.status}`),
);
console.log(
  'LEGACY RISK',
  legacyRisk.map((m) => `${m.key} L${m.level} ${m.ability}`),
);
console.log('fixedByBatch', fixedByBatch);
