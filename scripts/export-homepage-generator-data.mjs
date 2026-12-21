#!/usr/bin/env node
/**
 * Dump the character-creation data catalogs as JSON for the homepage
 * character generator (exports/homepage-character-generator/data/*.json).
 *
 * Reads the compiled .tsc-out/ modules (npm run build:modules) so the exported data is exactly what the
 * Foundry system uses. Run `npm run build` first.
 *
 * Usage: node scripts/export-homepage-generator-data.mjs
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const outDir = join(root, 'exports', 'homepage-character-generator', 'data');
mkdirSync(outDir, { recursive: true });

function write(name, data) {
  const path = join(outDir, name);
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`wrote ${name}`);
}

// --- Creation rules (DF 2026) -----------------------------------------------
const constants = await import('../.tsc-out/utils/constants.js');
const skillRaises = await import('../.tsc-out/rules/skill-raises.js');
const skillCheck = await import('../.tsc-out/rules/skill-check.js');
const rulesIndex = await import('../.tsc-out/rules/index.js');
const v099 = await import('../.tsc-out/progression/v099-rules.js');
const towerValidation = await import('../.tsc-out/creation/tower-wizard/tower-wizard-validation.js');

const startingSpecializationCount =
  constants.CREATION.STARTING_SPECIALIZATION_COUNT ?? skillRaises.STARTING_SPECIALIZATION_COUNT;
const startingSpecializationRank =
  constants.CREATION.STARTING_SPECIALIZATION_RANK ?? skillRaises.STARTING_SPECIALIZATION_RANK;
const startingSpecializationCreationPoints =
  skillRaises.SKILL_CREATION_POINTS ?? startingSpecializationCount * startingSpecializationRank;
const startingAttributeStones =
  towerValidation.TOWER_WIZARD_STARTING_STONES ?? v099.permanentStonesFromLifetimeXp(0);

write('creation-rules.json', {
  rulesVersion: 'df-2026',
  rulesSchemaVersion: rulesIndex.DF_2026_RULES_SCHEMA_VERSION,
  attributeDistribution: constants.CREATION.ATTRIBUTE_DISTRIBUTION,
  attributeAllowedValues: constants.CREATION.ATTRIBUTE_ALLOWED_VALUES,
  maxAttributeAtCreation: constants.CREATION.MAX_ATTRIBUTE_AT_CREATION,
  startingSpecializationCount,
  startingSpecializationRank,
  startingSpecializationCreationPoints,
  /** @deprecated Alias of startingSpecializationCreationPoints — do not drive Skill-ladder UI. */
  skillPoints: startingSpecializationCreationPoints,
  /** @deprecated Legacy fixed-skill creation. */
  maxSkillAtCreation: constants.CREATION.MAX_SKILL_AT_CREATION,
  startingAttributeStones,
  startingPermanentColorless: 0,
  universalPerceptionRank: skillCheck.UNIVERSAL_PERCEPTION_RANK,
  minDisadvantagePoints: constants.CREATION.MIN_DISADVANTAGE_POINTS,
  maxDisadvantagePoints: constants.CREATION.MAX_DISADVANTAGE_POINTS,
  defaultMasteryRank: 2,
});

// --- Profession catalogue (suggestions only) -------------------------------
const professions = await import('../.tsc-out/rules/profession-catalogue.js');
write('profession-catalogue.json', {
  notClosedList: professions.PROFESSION_CATALOGUE_NOT_CLOSED_LIST,
  entries: professions.PROFESSION_CATALOGUE,
});

// --- Legacy field labels (no longer a creation whitelist) ------------------
const specializations = await import('../.tsc-out/rules/specializations.js');
write('specialization-fields.json', {
  fields: specializations.SKILL_FIELDS,
  labels: specializations.SKILL_FIELD_LABELS,
  examples: {},
});

// --- Echo Imprints ----------------------------------------------------------
const echoImprints = await import('../.tsc-out/rules/echo-imprints.js');
write('echo-imprints.json', {
  minAttribute: echoImprints.ECHO_IMPRINT_MIN_ATTRIBUTE,
  tiers: echoImprints.ECHO_IMPRINT_TIERS,
  imprints: echoImprints.ECHO_IMPRINTS,
});

// --- Skills (archive / print only — not Creation UI) ------------------------
const skills = await import('../.tsc-out/utils/skills.js');
write('skills.json', {
  _note: 'Archive / print reference only. DF 2026 Creation uses Specializations, not this skill ladder.',
  categories: skills.SKILL_CATEGORIES,
  skills: skills.SKILLS,
});

// --- Echoes -----------------------------------------------------------------
const echos = await import('../.tsc-out/utils/echos/index.js');
write('echoes.json', {
  order: echos.ECHO_KEY_ORDER,
  cardSlotUnlockRanks: echos.ECHO_CARD_SLOT_UNLOCK_RANKS,
  echoes: echos.ALL_ECHOS,
});

const unbound = await import('../.tsc-out/utils/echos/unbound-identities.js');
write('unbound-identities.json', {
  identities: unbound.UNBOUND_IDENTITIES,
  predatorShapes: unbound.UNBOUND_PREDATOR_SHAPES,
  predatorStones: unbound.UNBOUND_PREDATOR_STONES,
});

// --- Languages --------------------------------------------------------------
const languages = await import('../.tsc-out/utils/languages.js');
write('languages.json', {
  languages: languages.LANGUAGES,
  echoLockedLanguages: languages.ECHO_LOCKED_LANGUAGES,
  commonLanguageKey: languages.COMMON_LANGUAGE_KEY,
  startingPickedLanguages: languages.STARTING_PICKED_LANGUAGES,
});

// --- Disadvantages -----------------------------------------------------------
const disadvantages = await import('../.tsc-out/system/disadvantages.js');
write('disadvantages.json', {
  disadvantages: disadvantages.DISADVANTAGES,
});

// --- Echo Artifacts (echo dialog shows these per echo) -----------------------
const artifacts = await import('../.tsc-out/utils/echo-artifacts.js');
write('echo-artifacts.json', {
  rules: artifacts.ECHO_ARTIFACT_RULES,
  artifacts: artifacts.ECHO_ARTIFACTS,
});

// --- Combat Package Wizard ---------------------------------------------------
// May pull in Foundry-flavored modules; tolerate failure and report it.
try {
  const copy = await import('../.tsc-out/creation/tower-wizard/tower-wizard-copy.js');
  write('tower-wizard-copy.json', copy.TOWER_WIZARD_COPY);

  const packages = await import('../.tsc-out/creation/tower-wizard/tower-wizard-packages.js');
  write('tower-wizard-packages.json', {
    stepOrder: packages.WIZARD_STEP_ORDER,
    hiddenOffenseIds: packages.WIZARD_HIDDEN_OFFENSE_IDS,
    defensePackages: packages.TOWER_WIZARD_DEFENSE_PACKAGES,
    offensePackages: packages.TOWER_WIZARD_OFFENSE_PACKAGES,
    offensiveActiveBuffs: packages.WIZARD_OFFENSIVE_ACTIVE_BUFFS,
  });

  // Guided-flow option catalog: everything the in-game wizard computes from the
  // power catalog, precomputed so the homepage generator shows the exact same
  // steps and cards (passive-1 variants, second-passive groups, buff groups,
  // core attack per delivery, special-focus groups).
  const echoKeys = echos.ECHO_KEY_ORDER;
  const deliveryModes = ['melee', 'ranged', 'spell', 'natural'];

  const stable = (v) => JSON.stringify(v);
  /** default + per-echo variants, storing echo entries only when they differ. */
  const withEchoVariants = (compute) => {
    const fallback = compute(null);
    const byEcho = {};
    for (const echoKey of echoKeys) {
      const forEcho = compute(echoKey);
      if (stable(forEcho) !== stable(fallback)) byEcho[echoKey] = forEcho;
    }
    return Object.keys(byEcho).length > 0 ? { default: fallback, byEcho } : { default: fallback };
  };

  const coreAttacks = {};
  for (const mode of deliveryModes) {
    const resolved = packages.resolveGuidedCoreAttackPick(mode);
    if (!resolved) continue;
    const grant = packages.resolveGrant({
      templateId: resolved.pick.templateId,
      special: resolved.pick.special ?? null,
      rank: 2,
    });
    coreAttacks[mode] = {
      pickId: resolved.pick.pickId,
      templateId: resolved.pick.templateId,
      special: resolved.pick.special ?? null,
      delivery: resolved.delivery,
      coreIsSpell: resolved.coreIsSpell,
      displayName: grant.displayName,
      playerName: packages.playerFacingPowerName(
        { templateId: resolved.pick.templateId, special: resolved.pick.special ?? null, rank: 2 },
        grant,
      ),
    };
  }

  const defense = {};
  for (const pkg of packages.TOWER_WIZARD_DEFENSE_PACKAGES) {
    const variants = packages.getPassive1VariantOptions(pkg.id);
    const secondPassiveGroups = {};
    const previews = {};
    for (const variant of variants) {
      secondPassiveGroups[variant.templateId] = withEchoVariants((echoKey) =>
        packages.getSecondPassiveIntentGroups(pkg.id, variant.templateId, echoKey),
      );
      previews[variant.templateId] = packages.buildDefensePackagePreview({
        defenseId: pkg.id,
        passive1TemplateId: variant.templateId,
        activeBuffMode: 'defensive',
      });
    }
    const reactionGrant = packages.resolveGrant(pkg.grants.reaction);
    const buffGrant = packages.resolveGrant(pkg.grants.activeBuff);
    defense[pkg.id] = {
      passive1Variants: variants,
      defensiveActiveBuffChoiceBody: packages.getDefensiveActiveBuffChoiceBody(pkg.id),
      defaultActiveBuffPreview: packages.getDefaultActiveBuffPreview(pkg.id),
      defaultActiveBuffName: buffGrant.displayName,
      reactionName: reactionGrant.displayName,
      supportActiveBuffGroups: packages.getSupportActiveBuffGroups(pkg.id),
      previews,
      secondPassiveGroups,
    };
  }

  const specialFocusGroups = {};
  for (const mode of deliveryModes) {
    specialFocusGroups[mode] = withEchoVariants((echoKey) =>
      packages.getGuidedSpecialFocusGroups(mode, echoKey),
    );
  }

  write('tower-wizard-guided.json', {
    stepOrder: packages.WIZARD_STEP_ORDER,
    passive2Subtitle: copy.TOWER_WIZARD_COPY.passive2.subtitleForCategory(),
    guidedDeliveryOptions: packages.GUIDED_DELIVERY_OPTIONS,
    coreAttacks,
    defense,
    offensiveActiveBuffGroups: packages.getOffensiveActiveBuffGroups(),
    specialFocusGroups,
  });
} catch (error) {
  console.error('tower-wizard export failed (Foundry dependency?):', error);
  process.exitCode = 1;
}
