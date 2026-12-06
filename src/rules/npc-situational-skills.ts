/**
 * NPC / Summon situational noncombat skill pools (DF Players Guide).
 * Not full PC Specializations — only a few scene pools: Nd8 keep MR.
 */

export const NPC_SITUATIONAL_SKILL_MAX_RANK = 8;

export interface NpcSituationalSkill {
  id: string;
  name: string;
  /** Dice in the pool (N in NkMR). */
  poolDice: number;
  /** 0 = no Raises; 1–8 for Paid/Free allowances. */
  skillRank: number;
  notes?: string;
}

export type NpcPoolPreset = 'capable' | 'specialist';

/** Guide starting ranges for competent opposition (MR 1–3). */
const PRESETS: Record<number, Record<NpcPoolPreset, number>> = {
  1: { capable: 3, specialist: 4 },
  2: { capable: 6, specialist: 8 },
  3: { capable: 10, specialist: 12 },
};

export function suggestNpcPool(masteryRank: number, preset: NpcPoolPreset): number {
  const mr = Math.max(1, Math.floor(Number(masteryRank) || 1));
  if (mr <= 3) return PRESETS[mr]![preset];
  // MR 4+: do not auto-extend +4; use Capable MR3 as a conservative baseline.
  return preset === 'specialist' ? 12 : 10;
}

export function newSituationalSkillId(): string {
  try {
    return (globalThis as any).foundry?.utils?.randomID?.() ?? `nss-${Date.now()}`;
  } catch {
    return `nss-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

function normalizeName(name: string): string {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function readSituationalSkills(system: any): NpcSituationalSkill[] {
  const raw = system?.situationalSkills;
  const list: any[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw)
      : [];
  const out: NpcSituationalSkill[] = [];
  for (const s of list) {
    if (!s || !String(s.name ?? '').trim()) continue;
    const name = String(s.name).trim();
    out.push({
      id: String(s.id || newSituationalSkillId()),
      name,
      poolDice: Math.max(0, Math.floor(Number(s.poolDice) || 0)),
      skillRank: Math.max(
        0,
        Math.min(NPC_SITUATIONAL_SKILL_MAX_RANK, Math.floor(Number(s.skillRank) || 0)),
      ),
      ...(s.notes != null && String(s.notes).trim()
        ? { notes: String(s.notes).trim() }
        : {}),
    });
  }
  return out;
}

export function findSituationalSkillById(
  skills: NpcSituationalSkill[],
  id: string | null | undefined,
): NpcSituationalSkill | null {
  if (!id) return null;
  return skills.find((s) => s.id === id) ?? null;
}

export function findSituationalSkillByName(
  skills: NpcSituationalSkill[],
  name: string,
): NpcSituationalSkill | null {
  const norm = normalizeName(name);
  if (!norm) return null;
  return skills.find((s) => normalizeName(s.name) === norm) ?? null;
}

export function upsertSituationalSkill(
  skills: NpcSituationalSkill[],
  record: NpcSituationalSkill,
  replaceId?: string,
): NpcSituationalSkill[] {
  const next = [...skills];
  const id = replaceId || record.id;
  const idx = next.findIndex((s) => s.id === id);
  const cleaned: NpcSituationalSkill = {
    id: record.id || id || newSituationalSkillId(),
    name: String(record.name || '').trim(),
    poolDice: Math.max(0, Math.floor(Number(record.poolDice) || 0)),
    skillRank: Math.max(
      0,
      Math.min(NPC_SITUATIONAL_SKILL_MAX_RANK, Math.floor(Number(record.skillRank) || 0)),
    ),
    ...(record.notes ? { notes: String(record.notes).trim() } : {}),
  };
  if (idx >= 0) next[idx] = cleaned;
  else next.push(cleaned);
  return next;
}

export function removeSituationalSkill(
  skills: NpcSituationalSkill[],
  id: string,
): NpcSituationalSkill[] {
  return skills.filter((s) => s.id !== id);
}

export function poolPreviewLabel(poolDice: number, masteryRank: number): string {
  const n = Math.max(0, Math.floor(Number(poolDice) || 0));
  const k = Math.max(1, Math.floor(Number(masteryRank) || 1));
  const keep = Math.min(n, k);
  return `${n}k${keep}`;
}

/** Display name of the required NPC / Summon noticing pool. */
export const NPC_DETECTION_SKILL_NAME = 'Detection';

/**
 * Stable id of the required NPC Detection entry. Kept as `nss-perception` so
 * existing actors, statblocks and flags keep resolving after the rename.
 */
export const NPC_DETECTION_SKILL_ID = 'nss-perception';
/** @deprecated Use {@link NPC_DETECTION_SKILL_ID} (same stable id). */
export const NPC_PERCEPTION_SKILL_ID = NPC_DETECTION_SKILL_ID;

/** True for the required Detection row (stable id, or name Detection / legacy Perception). */
export function isNpcDetectionSkill(skill: Pick<NpcSituationalSkill, 'id' | 'name'>): boolean {
  const norm = normalizeName(skill.name);
  return (
    String(skill.id || '') === NPC_DETECTION_SKILL_ID ||
    norm === 'detection' ||
    norm === 'perception'
  );
}
/** @deprecated Legacy name; also matches Detection. */
export const isNpcPerceptionSkill = isNpcDetectionSkill;

/** Find the Detection row (accepts legacy Perception name / id). */
export function findNpcDetectionSkill(skills: NpcSituationalSkill[]): NpcSituationalSkill | null {
  return (
    skills.find((s) => String(s.id || '') === NPC_DETECTION_SKILL_ID) ??
    skills.find((s) => normalizeName(s.name) === 'detection') ??
    skills.find((s) => normalizeName(s.name) === 'perception') ??
    null
  );
}

/**
 * Every NPC/Summon must have Detection. If missing, append a Capable-pool Detection.
 * A legacy "Perception" row is relabelled "Detection" (pool, Rank and id are kept).
 * `added` is true when the returned list differs from the stored one.
 */
export function ensureNpcHasDetection(
  system: any,
  masteryRank?: number,
): { skills: NpcSituationalSkill[]; added: boolean } {
  const skills = readSituationalSkills(system);
  const found = findNpcDetectionSkill(skills);
  if (found) {
    if (found.name === NPC_DETECTION_SKILL_NAME) return { skills, added: false };
    return {
      skills: skills.map((s) =>
        s === found ? { ...s, name: NPC_DETECTION_SKILL_NAME } : s,
      ),
      added: true,
    };
  }
  const mr = Math.max(
    1,
    Math.floor(
      Number(masteryRank ?? system?.mastery?.rank) || 2,
    ),
  );
  const next = upsertSituationalSkill(skills, {
    id: NPC_DETECTION_SKILL_ID,
    name: NPC_DETECTION_SKILL_NAME,
    poolDice: suggestNpcPool(mr, 'capable'),
    skillRank: 0,
  });
  return { skills: next, added: true };
}
/** @deprecated Use {@link ensureNpcHasDetection}. */
export const ensureNpcHasPerception = ensureNpcHasDetection;

/**
 * Resolve an NPC Detection pool for combat gates.
 * Uses the situational Detection row (seeded on every NPC).
 * Returns pool dice + skill rank, or null when none can be resolved.
 */
export function resolveNpcDetectionSituational(system: any): {
  poolDice: number;
  skillRank: number;
  name: string;
} | null {
  const { skills } = ensureNpcHasDetection(system);
  const found = findNpcDetectionSkill(skills);
  if (!found) return null;
  return { poolDice: found.poolDice, skillRank: found.skillRank, name: found.name };
}
/** @deprecated Use {@link resolveNpcDetectionSituational}. */
export const resolveNpcPerceptionSituational = resolveNpcDetectionSituational;

