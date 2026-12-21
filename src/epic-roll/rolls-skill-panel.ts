/**
 * Pure helpers for the unified Rolls dialog Skill panel (DF Skill System).
 * Does not mutate character Specialization data.
 */

import {
  SPEC_ATTRIBUTE_KEYS,
  baseTnPresets,
  findSpecializationById,
  readSpecializations,
  skillAdvantageLabel,
  skillCritDailyAllowance,
  type SkillCheckSkillRef,
} from '../rules/index.js';
import { getSkillCritUsesRemaining } from '../rules/skill-advantage.js';
import { planGroupAmbushStealthPool } from '../combat/group-ambush.js';
import { getEquippedPhysicalSkillPenaltyDice } from '../utils/equipment-modifiers.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { finalizeRolledPool } from '../dice/pool-finalize.js';

export type RollsSkillMode = 'standard' | 'comparative';

export interface RollsAllowedApproach {
  id: string;
  /** Specialization id, or 'perception' / 'untrained'. */
  skillKey: string;
  label: string;
  suggestedAttribute: string;
  baseTn: number;
  note: string;
}

export interface RollsParticipantSkillRow {
  actorId: string;
  skillRef: SkillCheckSkillRef;
  attributeKey: string;
  baseTn: number;
  /** Approach id that populated this row (optional). */
  approachId?: string;
}

export interface RollsVirtualOpponent {
  name: string;
  skillName: string;
  poolDice: number;
  masteryRank: number;
  skillRank: number;
  attributeKey: string;
  allowSkillCrit: boolean;
}

export interface RollsComparativeConfig {
  source: 'npc' | 'virtual';
  npcActorId: string;
  npcSkillKey: string;
  npcAttributeKey: string;
  virtual: RollsVirtualOpponent;
  groupAmbush: boolean;
  ambushParticipantIds: string[];
  stealthSpecialistId: string;
}

export function newApproachId(): string {
  return `ap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function emptyApproach(partial?: Partial<RollsAllowedApproach>): RollsAllowedApproach {
  return {
    id: newApproachId(),
    skillKey: 'perception',
    label: 'Perception',
    suggestedAttribute: 'wits',
    baseTn: 12,
    note: '',
    ...partial,
  };
}

export function defaultVirtualOpponent(): RollsVirtualOpponent {
  return {
    name: 'Opposition',
    skillName: 'Perception',
    poolDice: 8,
    masteryRank: 2,
    skillRank: 2,
    attributeKey: 'wits',
    allowSkillCrit: false,
  };
}

export function defaultComparativeConfig(): RollsComparativeConfig {
  return {
    source: 'virtual',
    npcActorId: '',
    npcSkillKey: 'perception',
    npcAttributeKey: 'wits',
    virtual: defaultVirtualOpponent(),
    groupAmbush: false,
    ambushParticipantIds: [],
    stealthSpecialistId: '',
  };
}

export function skillRefFromKey(key: string): SkillCheckSkillRef {
  const v = String(key || '').trim();
  if (v === 'perception') return { kind: 'perception' };
  if (v === 'untrained' || !v) return { kind: 'untrained' };
  return { kind: 'specialization', id: v };
}

export function skillKeyFromRef(ref: SkillCheckSkillRef): string {
  if (ref.kind === 'perception') return 'perception';
  if (ref.kind === 'untrained') return 'untrained';
  return ref.id;
}

/**
 * Specializations actually stored on the character only (no synthetic Perception/Untrained).
 * Used by the player proposal dialog.
 */
export function listActorSpecializationOptions(actor: any): Array<{
  key: string;
  label: string;
  rank: number;
}> {
  const specs = readSpecializations(actor?.system);
  return specs.map((s) => ({
    key: s.id,
    label: `${s.name} · Rank ${s.rank}`,
    rank: s.rank,
  }));
}

/** Includes synthetic Perception / Untrained — GM modify / legacy helpers. */
export function listActorSkillOptions(actor: any): Array<{
  key: string;
  label: string;
  rank: number;
}> {
  const specs = listActorSpecializationOptions(actor);
  const hasPerception = specs.some((s) => {
    const name = String(s.label || '')
      .split('·')[0]
      ?.trim();
    return /^perception$/i.test(name || '');
  });
  const out: Array<{ key: string; label: string; rank: number }> = [
    ...(hasPerception ? [] : [{ key: 'perception', label: 'Perception', rank: 2 }]),
    { key: 'untrained', label: 'Untrained', rank: 0 },
    ...specs,
  ];
  return out;
}

export function resolveSkillRank(actor: any, ref: SkillCheckSkillRef): number {
  if (ref.kind === 'untrained') return 0;
  if (ref.kind === 'perception') {
    const specs = readSpecializations(actor?.system);
    const found = specs.find((s) => /^perception$/i.test(s.name));
    return found ? found.rank : 2;
  }
  const s = findSpecializationById(readSpecializations(actor?.system), ref.id);
  return s ? s.rank : 0;
}

/**
 * What the Skill / Attribute roll will actually roll: the Attribute, minus the
 * physical armor / shield penalty when it applies, through the same pool
 * finalization as the roll (Weaken, Fear, Health, Mastery Rank floor …).
 */
export function attributePoolPreview(
  actor: any,
  attributeKey: string,
  opts: { physicalPenaltyDice?: number } = {},
): {
  attributeValue: number;
  masteryRank: number;
  poolLabel: string;
  /** Final dice rolled. */
  poolDice: number;
  /** Why the pool differs from the Attribute ('' when it does not). */
  poolDetail: string;
} {
  const attr = String(attributeKey || 'wits').toLowerCase();
  const attributeValue = Math.max(
    0,
    Math.floor(Number(actor?.system?.attributes?.[attr]?.value) || 0),
  );
  const masteryRank = Math.max(1, Math.floor(Number(getRulesMasteryRank(actor)) || 1));
  const penalty = Math.max(0, Math.floor(Number(opts.physicalPenaltyDice) || 0));
  let poolDice = Math.max(0, attributeValue - penalty);
  const notes: string[] = [];
  if (penalty > 0) notes.push(`Armor/shield −${penalty}`);
  try {
    const finalized = finalizeRolledPool(actor, poolDice, masteryRank, {
      rollKind: 'skill',
      poolAttribute: attr,
      applyPoolPenalties: true,
      checkContext: {},
      autoFailIntent: 'skill',
    });
    poolDice = finalized.numDice;
    notes.push(...finalized.notes);
  } catch {
    /* preview only */
  }
  const keep = Math.max(0, Math.min(poolDice, masteryRank));
  return {
    attributeValue,
    masteryRank,
    poolDice,
    poolLabel: `${poolDice}k${keep}`,
    poolDetail: poolDice !== attributeValue || notes.length ? notes.join(' · ') : '',
  };
}

export function participantSkillPreview(
  actor: any,
  row: RollsParticipantSkillRow,
  opts: { physicalAttempt?: boolean } = {},
): {
  skillLabel: string;
  rank: number;
  advantageLabel: string;
  critRemaining: number;
  critAllowance: number;
  poolLabel: string;
  poolDetail: string;
  attributeValue: number;
  masteryRank: number;
} {
  const rank = resolveSkillRank(actor, row.skillRef);
  // Same rule as executeSkillCheck: physical / finesse Specializations and
  // physical attempts take the equipped armor / shield penalty.
  let physicalPenaltyDice = 0;
  const spec =
    row.skillRef.kind === 'specialization'
      ? findSpecializationById(readSpecializations(actor?.system), row.skillRef.id)
      : null;
  const legacyPhysical = spec?.field === 'physical' || spec?.field === 'finesse';
  if (legacyPhysical || opts.physicalAttempt) {
    physicalPenaltyDice = Math.max(0, Math.floor(Number(getEquippedPhysicalSkillPenaltyDice(actor)) || 0));
  }
  const pool = attributePoolPreview(actor, row.attributeKey, { physicalPenaltyDice });
  const critAllowance = skillCritDailyAllowance(rank);
  const trackId =
    row.skillRef.kind === 'specialization'
      ? row.skillRef.id
      : row.skillRef.kind === 'perception'
        ? 'perception:perception'
        : '';
  return {
    skillLabel:
      row.skillRef.kind === 'untrained'
        ? 'Untrained'
        : row.skillRef.kind === 'perception'
          ? 'Perception'
          : findSpecializationById(readSpecializations(actor?.system), row.skillRef.id)?.name ||
            row.skillRef.id,
    rank,
    advantageLabel: skillAdvantageLabel(rank),
    critRemaining: trackId ? getSkillCritUsesRemaining(actor, trackId, rank) : 0,
    critAllowance,
    poolLabel: pool.poolLabel,
    poolDetail: pool.poolDetail,
    attributeValue: pool.attributeValue,
    masteryRank: pool.masteryRank,
  };
}

export function applyApproachToRow(
  approach: RollsAllowedApproach,
  actorId: string,
): RollsParticipantSkillRow {
  return {
    actorId,
    skillRef: skillRefFromKey(approach.skillKey),
    attributeKey: approach.suggestedAttribute || 'wits',
    baseTn: Math.max(0, Math.floor(Number(approach.baseTn) || 0)),
    approachId: approach.id,
  };
}

export function taskLevelTnPresets(): Array<{ level: number; tn: number; label: string }> {
  const labels = [
    'Trivial',
    'Easy',
    'Moderate',
    'Challenging',
    'Hard',
    'Very Hard',
    'Heroic',
    'Legendary',
  ];
  return baseTnPresets().map((tn, i) => ({
    level: i + 1,
    tn,
    label: `${labels[i] ?? `TL${i + 1}`} · TN ${tn}`,
  }));
}

export const ROLLS_ATTRIBUTES = [...SPEC_ATTRIBUTE_KEYS];

export function equipmentPenaltyBreakdown(participants: any[]): {
  total: number;
  rows: Array<{ actorId: string; name: string; penalty: number }>;
} {
  const rows: Array<{ actorId: string; name: string; penalty: number }> = [];
  let total = 0;
  for (const actor of participants) {
    if (!actor) continue;
    const penalty = Math.max(0, Math.floor(Number(getEquippedPhysicalSkillPenaltyDice(actor)) || 0));
    rows.push({
      actorId: String(actor.id ?? ''),
      name: String(actor.name ?? 'Unknown'),
      penalty,
    });
    total += penalty;
  }
  return { total, rows };
}

export function groupAmbushPoolPreview(
  specialist: any,
  participants: any[],
  attributeKey: string,
  professionId?: string | null,
) {
  const plan = planGroupAmbushStealthPool({
    specialist,
    participants,
    attributeKey,
    professionId,
  });
  return {
    ok: plan.ok,
    error: plan.error,
    basePool: plan.basePool,
    combinedPenalty: plan.combinedPenalty,
    finalPool: plan.finalPool,
    keepDice: plan.keepDice,
    participantPenalties: plan.participantPenalties,
    skillAdvantageRerollMax: plan.skillAdvantageRerollMax,
    skillRank: plan.skillRank,
    skillName: plan.skillName,
    attributeKey: plan.attributeKey,
    masteryRank: plan.masteryRank,
  };
}

/**
 * Concealment is a chosen Profession, not a skill named Stealth.
 * Pass the specialist's Profession id; omit / empty = untrained.
 * Unused by live Group Ambush paths (they call `planGroupAmbushStealthPool` directly)
 * but kept correct for callers that still resolve a SkillCheckSkillRef.
 */
export function resolveStealthRef(
  _actor: any,
  professionId?: string | null,
): SkillCheckSkillRef {
  const id = String(professionId || '').trim();
  if (!id) return { kind: 'untrained' };
  return { kind: 'specialization', id };
}
