import { readFileSync, writeFileSync } from 'node:fs';

const path = 'd:/Dev/VTT/Mastery System/src/utils/powers/templates/activeBuffs.ts';
let s = readFileSync(path, 'utf8');
const snippet = readFileSync(
  'd:/Dev/VTT/Mastery System/scripts/_special-aura-templates.snippet.ts',
  'utf8',
).trimEnd();

const marker = '/** Canonical Special Aura progressions';
const fnStart = s.indexOf(marker);
if (fnStart < 0) throw new Error('function marker missing');
s = `${s.slice(0, fnStart)}${snippet}\n`;

s = s.replace(
  '    // --- Special Auras (Batch 8 / Z05) — Canonical Active_Buffs.md 2026-11-04 ---\n    // Exact playtest PL / radius / Special tables. Owner immune; all other creatures affected.',
  '    // --- Special Auras (Batch 8 / 8.1 / Z05) — Canonical Active_Buffs.md (14 Powers) ---\n    // Exact printed PL / radius / Special tables. Owner immune; all other creatures affected.',
);

writeFileSync(path, s);
console.log('activeBuffs.ts updated');
