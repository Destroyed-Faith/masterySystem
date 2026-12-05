/**
 * Batch 9 Phase A — dump resolved L1–10 progressions for audit (read-only).
 */
import { writeFileSync } from 'node:fs';
import { ECHO_ARTIFACTS, buildEchoProgressionPicks } from '../src/utils/echo-artifacts.ts';
import { GENERAL_ARTIFACTS } from '../src/utils/general-artifacts.ts';
import { resolveFullLevelProgression } from '../src/utils/artifact-visible-abilities.ts';
import { getTemplate } from '../src/utils/powers/templates/index.ts';

const RETIRED_SELECTABLE = new Set([
  'ab-armor-aura',
  'ab-damage-aura',
  'ab-healing-aura',
  'ab-summon-damage-aura',
  'ab-summon-armor-aura',
  'ab-armor-reduction-aura',
  'ab-allied-damage-aura',
]);

const SPECIAL_AURAS = new Set([
  'ab-blight-aura',
  'ab-challenge-aura',
  'ab-corrode-aura',
  'ab-disoriented-aura',
  'ab-expose-aura',
  'ab-hex-aura',
  'ab-lacerate-aura',
  'ab-mark-aura',
  'ab-root-aura',
  'ab-ruin-aura',
  'ab-slow-aura',
  'ab-soulburn-aura',
  'ab-sundered-aura',
  'ab-weaken-aura',
]);

const all = { ...ECHO_ARTIFACTS, ...GENERAL_ARTIFACTS };
const summary = [];

for (const [key, def] of Object.entries(all)) {
  const picks = buildEchoProgressionPicks(def);
  const rows = resolveFullLevelProgression(def.levelProgression, picks);
  const pickNotes = Object.entries(def.progressionPickSpecs || {}).map(([n, s]) => {
    const tid = s.templateId || null;
    let templateOk = null;
    if (tid) {
      const t = getTemplate(tid);
      templateOk = !!t;
    }
    return {
      basic: Number(n),
      name: s.name || null,
      templateId: tid,
      templateExists: templateOk,
      retiredLegacyAura: tid ? RETIRED_SELECTABLE.has(tid) : false,
      specialAura: tid ? SPECIAL_AURAS.has(tid) : false,
      special: s.special || null,
      limited: !!s.limited,
      isSpell: !!s.isSpell,
      stone: s.stoneFunction
        ? {
            kind: s.stoneFunction.kind,
            attr: s.stoneFunction.attribute,
            id: s.stoneFunction.stonePowerId || null,
            stages: s.stoneFunction.supportStages || null,
          }
        : null,
      stagePLs: s.stagePowerLevels || null,
      stageNumerals: s.stageNumerals || null,
      hasStageTexts: Array.isArray(s.stageEffectTexts) && s.stageEffectTexts.length > 0,
    };
  });

  summary.push({
    key,
    name: def.name,
    echo: def.echoKey || '(general)',
    slot: def.slot,
    pickNotes,
    topStone: def.stoneFunction
      ? {
          kind: def.stoneFunction.kind,
          attr: def.stoneFunction.attribute,
          id: def.stoneFunction.stonePowerId || null,
          level: def.stoneFunction.level || null,
          name: def.stoneFunction.name || null,
        }
      : null,
    rows: rows.map((r) => ({
      level: r.level,
      name: r.name,
      type: r.type,
      special: r.special || '',
      powerTemplateId: r.powerTemplateId || '',
      aoe: r.aoe || '',
      range: r.range || '',
      duration: r.duration || '',
      effect: String(r.effect || '').slice(0, 240),
      retiredLegacyAura: r.powerTemplateId ? RETIRED_SELECTABLE.has(r.powerTemplateId) : false,
      templateMissing: r.powerTemplateId ? !getTemplate(r.powerTemplateId) : false,
    })),
  });
}

writeFileSync('scripts/_batch9-artifact-dump.json', JSON.stringify(summary, null, 2));
console.log('artifacts', summary.length);
console.log(
  'legacy-aura grants',
  summary.flatMap((a) => a.rows.filter((r) => r.retiredLegacyAura).map((r) => `${a.key}@L${r.level}:${r.name}`)),
);
console.log(
  'missing templates',
  summary.flatMap((a) => a.rows.filter((r) => r.templateMissing).map((r) => `${a.key}@L${r.level}:${r.powerTemplateId}`)),
);
console.log(
  'row counts',
  summary.map((a) => `${a.key}:${a.rows.length}`).join(' '),
);
