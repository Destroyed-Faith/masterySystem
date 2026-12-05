/**
 * Batch 9J — READ-ONLY artifact matrix dump.
 * Produces scripts/_batch9j-matrix.json (327 rows) joined with the 9F merged
 * statuses, enriched with PL / template level data / stone support / tree node /
 * pack item presence. Does not modify any source, pack, or rule file.
 */
import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { ECHO_ARTIFACTS, buildEchoProgressionPicks } from '../src/utils/echo-artifacts.ts';
import { GENERAL_ARTIFACTS } from '../src/utils/general-artifacts.ts';
import { resolveFullLevelProgression } from '../src/utils/artifact-visible-abilities.ts';
import { getTemplate } from '../src/utils/powers/index.ts';
import { renderRange, renderAoe, renderDuration, renderSpecials } from '../src/utils/power-rendering.ts';
import { STONE_POWERS } from '../src/stones/stone-powers.ts';
import {
  buildEchoArtifactTree,
  ECHO_ARTIFACT_SEED_VERSION,
} from '../src/artifacts/echo-artifact-tree-builder.ts';
import {
  SPECIAL_AURA_TEMPLATE_IDS,
  RETIRED_LEGACY_AURA_TEMPLATE_IDS,
} from '../src/combat/special-aura-runtime.ts';

const merged9f = JSON.parse(readFileSync('scripts/_batch9f-merged.json', 'utf8'));
const byRowKey = new Map();
for (const r of merged9f.merged) byRowKey.set(`${r.key}|${r.level}|${r.ability}`, r);
const byKeyLevel = new Map();
for (const r of merged9f.merged) byKeyLevel.set(`${r.key}|${r.level}`, r);

// Pack items (Echo only)
const packDir = 'src/packs/echo-artifacts';
const packByNode = new Map();
for (const f of readdirSync(packDir)) {
  const j = JSON.parse(readFileSync(`${packDir}/${f}`, 'utf8'));
  const nid = j?.flags?.['mastery-system']?.nodeId;
  if (nid) packByNode.set(nid, j);
}

const all = { ...ECHO_ARTIFACTS, ...GENERAL_ARTIFACTS };
const keys = Object.keys(all).sort();
const rows = [];
const trees = {};

const clean = (s) => {
  if (!s) return '';
  const t = String(s).trim();
  return t === '—' || t === 'N/A' ? '' : t;
};

function mechanicsSummary(m) {
  if (!m) return '';
  const out = [];
  for (const [k, v] of Object.entries(m)) {
    if (v == null) continue;
    out.push(`${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`);
  }
  return out.join('; ').slice(0, 300);
}

for (const key of keys) {
  const def = all[key];
  const isGeneral = !def.echoKey;
  const picks = buildEchoProgressionPicks(def);
  const preferAuthored = !!def.useAuthoredLevelProgression;
  const prog = resolveFullLevelProgression(def.levelProgression, picks, { preferAuthored });
  const tree = buildEchoArtifactTree(def);
  trees[key] = tree;
  const pickByLevel = new Map(picks.map((p) => [Number(p.level), p]));

  for (const r of prog) {
    const level = Number(r.level);
    const stageIdx = level <= 9 ? Math.floor((level - 1) / 3) : null;
    const slotLevel = level <= 9 ? ((level - 1) % 3) + 1 : null;
    const pick = slotLevel ? pickByLevel.get(slotLevel) : null;
    const templateId = r.powerTemplateId || null;
    let pl = null;
    if (!preferAuthored && pick && pick.kind === 'power' && stageIdx != null) {
      const spl = Array.isArray(pick.stagePowerLevels) && pick.stagePowerLevels.length === 3
        ? pick.stagePowerLevels
        : ['4', '10', '16'];
      pl = Number(spl[stageIdx]);
    }
    const tpl = templateId ? getTemplate(templateId) : undefined;
    const lr = tpl && pl != null ? tpl.levels?.[String(pl)] : undefined;

    // Stone function
    let stone = null;
    if (!preferAuthored && pick && pick.kind === 'stoneFunction' && pick.stoneFunction) {
      const sf = pick.stoneFunction;
      const sp = sf.stonePowerId ? STONE_POWERS[sf.stonePowerId] : undefined;
      stone = {
        kind: sf.kind,
        attribute: sf.attribute || null,
        stonePowerId: sf.stonePowerId || null,
        stonePowerName: sp?.name || null,
        premium: sp?.premium ?? sp?.isPremium ?? null,
        prefillRank: sf.kind === 'stonePowerSupport' ? stageIdx + 2 : null,
        amount:
          sf.kind === 'stonePool'
            ? [2, 4, 8][stageIdx]
            : sf.kind === 'stoneRefresh'
              ? [1, 2, 4][stageIdx]
              : sf.kind === 'stoneBattery'
                ? [10, 20, 40][stageIdx]
                : null,
      };
    }

    // Resource / cost
    const cost = tpl?.cost || null;
    const limitFlag = r.limited === true;

    // Tree node check
    const node = tree.nodes.find((n) => n.level === level);
    const nodeRows = node?.itemData?.system?.levelProgression || [];
    const treeRow = nodeRows.find((x) => x.name === r.name);
    const treeVisibleAtOwnLevel = !!treeRow;
    const treeTemplateOk = treeRow ? (treeRow.powerTemplateId || null) === templateId : null;

    // Pack item check (Echo only)
    const nodeId = `${key}-l${level}`;
    const packItem = packByNode.get(nodeId);
    const packRows = packItem?.system?.levelProgression || [];
    const packRow = packRows.find((x) => x.name === r.name);
    const packSeed = packItem?.flags?.['mastery-system']?.seedVersion ?? null;
    const packStatus = isGeneral
      ? 'N/A (General: world seed only)'
      : !packItem
        ? 'MISSING NODE'
        : !packRow
          ? 'ROW MISSING'
          : (packRow.powerTemplateId || null) !== templateId
            ? `TEMPLATE DIFF (${packRow.powerTemplateId || '-'})`
            : String(packRow.effect || '') !== String(r.effect || '')
              ? 'EFFECT TEXT DIFF'
              : 'MATCH';

    const legacyAura = templateId && RETIRED_LEGACY_AURA_TEMPLATE_IDS.includes(templateId);
    const specialAura = templateId && SPECIAL_AURA_TEMPLATE_IDS.includes(templateId);

    const f9 = byRowKey.get(`${key}|${level}|${r.name}`) || byKeyLevel.get(`${key}|${level}`) || null;

    rows.push({
      key,
      name: def.name,
      echo: def.echoKey || '(general)',
      isGeneral,
      newGrantHold: !!def.newGrantHold,
      preferAuthored,
      level,
      ability: r.name,
      type: r.type,
      templateId,
      templateName: tpl?.templateName || null,
      templateCategory: tpl?.category || null,
      powerLevel: pl,
      chosenSpecialKey: r.chosenSpecialKey || null,
      isSpell: !!r.isSpell,
      limited: limitFlag,
      rowRange: r.range || '',
      rowAoe: r.aoe || '',
      rowDuration: r.duration || '',
      rowSpecial: r.special || '',
      rowEffect: String(r.effect || ''),
      tplRange: lr ? clean(renderRange(lr.range ?? null)) : null,
      tplAoe: lr ? clean(renderAoe(lr.aoe ?? null)) : null,
      tplDuration: lr ? clean(renderDuration(lr.duration)) : null,
      tplSpecials: lr ? clean(renderSpecials(lr.specials || [])) : null,
      tplEffect: lr ? String(lr.effect?.text || '').slice(0, 300) : null,
      tplMechanics: lr ? mechanicsSummary(lr.mechanics) : null,
      effectOverridden: !!(pick?.stageEffectTexts?.[stageIdx ?? -1]),
      cost,
      stone,
      legacyAuraTemplate: !!legacyAura,
      specialAuraTemplate: !!specialAura,
      tree: {
        nodeId,
        visibleAtOwnLevel: treeVisibleAtOwnLevel,
        templateOk: treeTemplateOk,
        seedVersion: ECHO_ARTIFACT_SEED_VERSION,
      },
      pack: { status: packStatus, seedVersion: packSeed },
      f9: f9
        ? {
            matchedBy: byRowKey.has(`${key}|${level}|${r.name}`) ? 'key+level+ability' : 'key+level',
            oldStatus: f9.oldStatus,
            newStatus: f9.newStatus,
            batch: f9.batch,
            note: f9.note,
            ruleRef: f9.ruleRef,
            runtimeRef: f9.runtimeRef,
            tests: f9.tests,
          }
        : null,
    });
  }
}

const summary = {
  keyCount: keys.length,
  rowCount: rows.length,
  seedVersion: ECHO_ARTIFACT_SEED_VERSION,
  packItems: packByNode.size,
  packSeedVersions: [...new Set([...packByNode.values()].map((p) => p.flags['mastery-system'].seedVersion))],
  f9StatusCounts: rows.reduce((a, r) => {
    const s = r.f9?.newStatus || 'NO 9F ROW';
    a[s] = (a[s] || 0) + 1;
    return a;
  }, {}),
  packStatusCounts: rows.reduce((a, r) => {
    a[r.pack.status] = (a[r.pack.status] || 0) + 1;
    return a;
  }, {}),
  treeNotVisible: rows.filter((r) => !r.tree.visibleAtOwnLevel).map((r) => `${r.key} L${r.level} ${r.ability}`),
  legacyAuraRows: rows.filter((r) => r.legacyAuraTemplate).map((r) => `${r.key} L${r.level} ${r.ability} (${r.templateId})`),
  specialAuraRows: rows.filter((r) => r.specialAuraTemplate).map((r) => `${r.key} L${r.level} ${r.ability} (${r.templateId} PL${r.powerLevel})`),
  f9UnmatchedByName: rows.filter((r) => r.f9 && r.f9.matchedBy === 'key+level').map((r) => `${r.key} L${r.level} ${r.ability} (9F name differs)`),
  noF9: rows.filter((r) => !r.f9).map((r) => `${r.key} L${r.level} ${r.ability}`),
};

writeFileSync('scripts/_batch9j-matrix.json', JSON.stringify({ summary, rows }, null, 2));
console.log(JSON.stringify(summary, null, 2));
