import { writeFileSync } from 'fs';
import { ECHO_ARTIFACTS, buildEchoProgressionPicks } from '../src/utils/echo-artifacts.ts';
import { GENERAL_ARTIFACTS } from '../src/utils/general-artifacts.ts';
import { resolveFullLevelProgression } from '../src/utils/artifact-visible-abilities.ts';

const all = { ...ECHO_ARTIFACTS, ...GENERAL_ARTIFACTS };
const keys = Object.keys(all).sort();
const rows = [];

for (const key of keys) {
  const def = all[key];
  const picks = buildEchoProgressionPicks(def);
  const preferAuthored = !!def.useAuthoredLevelProgression;
  const prog = resolveFullLevelProgression(def.levelProgression, picks, { preferAuthored });
  for (const r of prog) {
    rows.push({
      key,
      name: def.name,
      echo: def.echoKey || '(general)',
      preferAuthored,
      level: r.level,
      ability: r.name,
      type: r.type,
      templateId: r.powerTemplateId || null,
      special: r.special || '',
      effect: String(r.effect || '').slice(0, 240),
      aoe: r.aoe || '',
      range: r.range || '',
      chosenSpecialKey: r.chosenSpecialKey || null,
    });
  }
}

writeFileSync(
  'scripts/_batch9f-dump.json',
  JSON.stringify({ keyCount: keys.length, keys, rowCount: rows.length, rows }, null, 2),
);
console.log(keys.length, rows.length);
const sentinel = rows.filter((r) => r.key === 'sentinelFrame');
console.log(
  'sentinel',
  sentinel.map((r) => `L${r.level}:${r.ability}`).join(' | '),
);
