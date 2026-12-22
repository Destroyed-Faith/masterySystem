/**
 * One-shot rewrite of printed Ruin / Lacerate values to the Heavy Specials scale.
 * Safe to re-run: exits if the Regelwerk already contains the Heavy Specials heading.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function multiplyLabels(text) {
  return text.replace(/\b(Ruin|Lacerate)\((\d+)\)/gi, (_m, name, raw) => {
    const n = Number(raw);
    const next = /^ruin$/i.test(name) ? n * 2 : n * 5;
    return `${name}(${next})`;
  });
}

function rewriteGroupedSpecialCells(text) {
  const ids = [
    'melee-single-target-special-lacerate',
    'ranged-single-target-special-lacerate',
    'melee-aoe-special-lacerate',
    'ranged-aoe-special-lacerate',
  ];
  let out = text;
  for (const id of ids) {
    const start = out.indexOf(`id="${id}"`);
    if (start < 0) continue;
    const nextH = out.indexOf('<h3 id="', start + 10);
    const end = nextH < 0 ? out.length : nextH;
    const block = out.slice(start, end).replace(/\*\*Special\((\d+)\)\*\*/g, (_m, raw) => {
      const n = Number(raw);
      return `**Lacerate(${n * 5}) / Mark(${n}) / Ruin(${n * 2}) / Slow(${n})**`;
    });
    out = out.slice(0, start) + block + out.slice(end);
  }
  return out;
}

function rewriteFile(rel, transform) {
  const file = path.join(ROOT, rel);
  const before = readFileSync(file, 'utf8');
  const after = transform(before);
  if (after !== before) writeFileSync(file, after);
  return after !== before;
}

const regelwerk = path.join(ROOT, 'Destroyed_Faith_Regelwerk_Homebrewery.txt');
if (readFileSync(regelwerk, 'utf8').includes('Heavy Specials: Ruin and Lacerate')) {
  console.log('Heavy Specials rewrite already applied.');
  process.exit(0);
}

const textFiles = [
  'Destroyed_Faith_Regelwerk_Homebrewery.txt',
  'Destroyed_Faith_Power_Compendium_Homebrewery.txt',
  'docs/Rules/Canonical/Actives.md',
  'docs/Rules/Canonical/ActiveBuffs.md',
  'docs/Rules/Canonical/Artifacts.md',
  'docs/Rules/Canonical/Passives.md',
  'src/utils/echo-artifacts.ts',
];

for (const rel of textFiles) {
  rewriteFile(rel, (text) => {
    let next = text;
    if (rel.endsWith('Power_Compendium_Homebrewery.txt')) next = rewriteGroupedSpecialCells(next);
    return multiplyLabels(next);
  });
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (/\.(json|ts|md)$/.test(name)) acc.push(full);
  }
  return acc;
}

for (const file of walk(path.join(ROOT, 'src/packs/echo-artifacts'))) {
  const before = readFileSync(file, 'utf8');
  const after = multiplyLabels(before);
  if (after !== before) writeFileSync(file, after);
}

console.log('Printed Ruin and Lacerate values rewritten.');
