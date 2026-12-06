/**
 * Shared execution path for ordinary Skill Checks (sheet + GM request).
 * Authoritative Attribute / Skill / Base TN come from the draft source.
 */

import {
  authoritativeCheckContext,
  buildSkillCheckResolvedSnapshot,
  consumeSkillCritUse,
  findSpecializationById,
  getSkillCritUsesRemaining,
  planSkillCheckDraft,
  readSpecializations,
  skillAdvantageLabel,
  validateAgainstGmAssignment,
  type SkillCheckDraft,
  type SkillCheckResolvedSnapshot,
  type SkillCheckSkillRef,
} from '../rules/index.js';
import { getEquippedPhysicalSkillPenaltyDice } from '../utils/equipment-modifiers.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';

export interface ExecuteSkillCheckOptions {
  actor: any;
  draft: SkillCheckDraft;
  flavorExtra?: string;
  /** Comparative Skill Check — no Task TN, no Paid Raises. */
  comparative?: boolean;
  /**
   * When rolling from a GM request, pass the authoritative assignment so
   * client-forged Skill / Attribute / TN overrides are rejected.
   */
  gmAssignment?: {
    attributeKey: string;
    baseTn: number;
    skill: SkillCheckSkillRef;
    allowedSkills?: SkillCheckSkillRef[];
  };
}

export interface ExecuteSkillCheckResult {
  ok: boolean;
  error?: string;
  snapshot?: SkillCheckResolvedSnapshot;
}

export async function executeSkillCheck(
  opts: ExecuteSkillCheckOptions,
): Promise<ExecuteSkillCheckResult> {
  const actor = opts.actor;
  if (!actor) return { ok: false, error: 'No actor.' };
  const system = actor.system ?? {};
  let draft: SkillCheckDraft = {
    ...opts.draft,
    actorId: String(actor.id ?? opts.draft.actorId),
  };

  // Re-apply authoritative source fields (ignore forged draft mirrors).
  const ctx = authoritativeCheckContext(draft);
  draft = {
    ...draft,
    skill: ctx.skill,
    attributeKey: ctx.attributeKey,
    baseTn: ctx.baseTn,
    taskDescription: ctx.taskDescription,
  };

  if (opts.gmAssignment) {
    const gate = validateAgainstGmAssignment(draft, opts.gmAssignment);
    if (!gate.ok) return { ok: false, error: gate.error };
    // Force assignment onto source + draft
    if (draft.source.kind === 'gm-request') {
      draft.source = {
        ...draft.source,
        attributeKey: opts.gmAssignment.attributeKey,
        baseTn: opts.gmAssignment.baseTn,
        skill: opts.gmAssignment.skill,
        ...(opts.gmAssignment.allowedSkills?.length
          ? { allowedSkills: opts.gmAssignment.allowedSkills }
          : {}),
      };
      draft.skill = opts.gmAssignment.skill;
      draft.attributeKey = opts.gmAssignment.attributeKey;
      draft.baseTn = opts.gmAssignment.baseTn;
    }
  }

  // Refresh NPC situational snapshot from actor at resolve time
  if (draft.skill.kind === 'npc-situational') {
    const { findSituationalSkillById, readSituationalSkills } = await import(
      '../rules/index.js'
    );
    const s = findSituationalSkillById(readSituationalSkills(system), draft.skill.id);
    if (!s) return { ok: false, error: 'Situational skill not found on this NPC.' };
    draft.npcSituational = {
      skillId: s.id,
      skillName: s.name,
      poolDice: s.poolDice,
      skillRank: s.skillRank,
    };
  }

  const isComparative = !!opts.comparative || draft.source.mode === 'comparative';
  if (isComparative) {
    draft = { ...draft, paidRaises: 0, baseTn: 0 };
    if (draft.source.kind === 'gm-request' || draft.source.kind === 'sheet-verbal') {
      draft.source = { ...draft.source, baseTn: 0, mode: 'comparative' };
    }
  }

  const plan = planSkillCheckDraft({ system, draft, requireKnownSkill: true });
  if (!plan.ok) return { ok: false, error: plan.error || 'Invalid Skill Check.' };

  const isNpcSituational = !!draft.npcSituational || draft.skill.kind === 'npc-situational';

  let equipPenalty = 0;
  if (!isNpcSituational && (draft.skill.kind === 'specialization' || draft.physicalAttempt)) {
    const spec = draft.skill.kind === 'specialization'
      ? findSpecializationById(readSpecializations(system), draft.skill.id)
      : null;
    const legacyPhysical = spec?.field === 'physical' || spec?.field === 'finesse';
    if (legacyPhysical || draft.physicalAttempt) {
      equipPenalty = Math.max(0, Number(getEquippedPhysicalSkillPenaltyDice(actor)) || 0);
    }
  }

  const mr = getRulesMasteryRank(actor) || plan.masteryRank;
  const keepDice = Math.max(1, Math.min(plan.numDice, Math.floor(Number(mr) || plan.keepDice)));
  const numDice = Math.max(0, plan.numDice - equipPenalty);
  const attrLabel =
    plan.attributeKey.charAt(0).toUpperCase() + plan.attributeKey.slice(1);
  const npcSkillNorm = plan.skillName.trim().toLowerCase();
  const isDetection =
    !!plan.detectionCheck ||
    (isNpcSituational && (npcSkillNorm === 'detection' || npcSkillNorm === 'perception'));
  const label = isDetection
    ? isNpcSituational
      ? `${plan.skillName} Check`
      : plan.skillName === 'Untrained'
      ? 'Detection Check (Untrained)'
      : `Detection Check · ${plan.skillName}`
    : `${plan.skillName} Check`;
  const verified = plan.gmVerified ? ' · GM-verified request' : ' · GM-announced (local)';

  let skillCritActive = false;
  if (draft.declareSkillCrit && plan.skillCritTrackId) {
    const remaining = getSkillCritUsesRemaining(actor, plan.skillCritTrackId, plan.rank);
    if (remaining <= 0) {
      return { ok: false, error: 'No Profession Crit uses remaining for this Profession today.' };
    }
    const spent = await consumeSkillCritUse(actor, plan.skillCritTrackId, plan.rank);
    if (!spent) {
      return { ok: false, error: 'Failed to spend Profession Crit use.' };
    }
    skillCritActive = true;
  }

  // Memories → Free Raises (trained Profession Checks outside combat only).
  const {
    clearAllMemoryUsed: _unusedClear,
    ensureCharacterMemories,
    formatMemoriesChatLine,
    getUnusedMemories,
    markMemoriesUsed,
    memoriesEligibleForCheck,
    readMemories,
  } = await import('../rules/memories.js');
  void _unusedClear;
  const memoryEligible = memoriesEligibleForCheck({ actor, trained: plan.trained });
  const requestedMemoryIds = Array.isArray(draft.selectedMemoryIds)
    ? draft.selectedMemoryIds.map(String).filter(Boolean)
    : [];
  let selectedMemories: Array<{ id: string; title: string }> = [];
  let memoryFreeRaises = 0;
  if (memoryEligible && requestedMemoryIds.length) {
    const unused = new Map(
      getUnusedMemories(ensureCharacterMemories(system).memories).map((m) => [m.id, m]),
    );
    selectedMemories = requestedMemoryIds
      .map((id) => unused.get(id))
      .filter((m): m is NonNullable<typeof m> => !!m)
      .map((m) => ({ id: m.id, title: m.title }));
    memoryFreeRaises = selectedMemories.length;
  }

  const advLabel = skillAdvantageLabel(plan.rank);
  let flavor = '';
  if (isComparative) {
    flavor = `${plan.taskDescription ? `${plan.taskDescription} · ` : ''}Comparative · ${plan.skillName} (Rank ${plan.rank}) · ${
      isNpcSituational
        ? `Pool ${numDice}k${keepDice}`
        : `${attrLabel} ${plan.attributeValue}d8 keep ${keepDice}`
    } · ${advLabel}${verified}. No Task TN · No Paid Raises.`;
  } else if (isNpcSituational) {
    flavor = `${plan.taskDescription ? `${plan.taskDescription} · ` : ''}NPC ${plan.skillName} (Rank ${plan.rank}) · Pool ${numDice}k${keepDice} · Base TN ${plan.baseTn} · Paid ${plan.paidRaises} (+${plan.paidRaises * 4}) · Final TN ${plan.finalTn} · ${advLabel}${verified}.`;
  } else {
    flavor = `${plan.taskDescription ? `${plan.taskDescription} · ` : ''}${plan.skillName} (Rank ${plan.rank}) · ${attrLabel} ${plan.attributeValue}d8 keep ${keepDice} · Base TN ${plan.baseTn} · Paid ${plan.paidRaises} (+${plan.paidRaises * 4}) · Final TN ${plan.finalTn} · ${advLabel}${verified}.`;
    if (!plan.trained) {
      flavor = `${plan.taskDescription ? `${plan.taskDescription} · ` : ''}${
        isDetection ? 'Untrained Detection' : 'Untrained'
      } · ${attrLabel} ${plan.attributeValue}d8 keep ${keepDice} · no Advantage, no Raises · Base TN ${plan.baseTn} · Final TN ${plan.finalTn}${verified}.`;
    }
  }
  if (skillCritActive) {
    flavor += ' Profession Crit: explode on 4 and 8.';
  }
  if (equipPenalty > 0) {
    flavor += ` Equipped armor/shield physical penalty: −${equipPenalty}d8.`;
  }
  const challengeContribution = !isComparative && !!draft.challengeContribution;
  if (challengeContribution) {
    flavor += ' Challenge contribution.';
  }
  const memoryLine = formatMemoriesChatLine(selectedMemories);
  if (memoryLine) flavor += ` ${memoryLine}.`;
  if (opts.flavorExtra) flavor += ` ${opts.flavorExtra}`;

  // Mark selected Memories used on the roll (success or fail).
  if (selectedMemories.length) {
    const next = markMemoriesUsed(readMemories(system), selectedMemories.map((m) => m.id));
    await actor.update({ 'system.memories': next });
  }

  const normalizedName = plan.skillName.trim().toLowerCase();
  const { masteryRoll } = await import('../dice/roll-handler.js');

  const result = await masteryRoll({
    numDice,
    keepDice,
    skill: 0,
    tn: isComparative ? 0 : plan.baseTn,
    normalTn: isComparative ? 0 : plan.baseTn,
    raiseTn: isComparative ? 0 : plan.finalTn,
    declaredRaiseSlots: isComparative ? 0 : plan.paidRaises,
    stoneBonusRaises: 0,
    freeRaisesAvailableAtSuccess: memoryFreeRaises,
    raiseModel: 'skill',
    rollDisadvantage: plan.rollDisadvantage,
    skillAdvantageRerollMax: plan.rollDisadvantage ? 0 : plan.skillAdvantageRerollMax,
    attackExplodeDiceOn78: skillCritActive,
    label: isComparative ? `${plan.skillName} (Comparative)` : label,
    flavor,
    actorId: String(actor.id),
    ...(draft.concealmentAttempt ? { skillKey: 'stealth' } : {}),
    ...(isDetection ? { skillKey: 'detection' } : {}),
    isSkillRoll: true,
    baseModifier: 0,
    rollKind: 'skill',
    ...(isNpcSituational ? {} : { poolAttribute: plan.attributeKey }),
    applyPoolPenalties: !isNpcSituational,
    autoFailIntent: 'skill',
    checkContext: {
      skillKey: isDetection ? 'detection' : normalizedName || undefined,
      ...(isDetection || normalizedName === 'perception' || normalizedName === 'detection'
        ? { tags: ['sight'] }
        : {}),
    },
    skillCheckMeta: {
      source: draft.source,
      skillRankAtRoll: plan.rank,
      paidRaisesDeclared: isComparative ? 0 : plan.paidRaises,
      freeRaisesAvailableAtSuccess: memoryFreeRaises,
      skillName: plan.skillName,
      attributeKey: plan.attributeKey,
      taskDescription: plan.taskDescription,
      gmVerified: plan.gmVerified,
      comparative: isComparative,
      challengeContribution,
      challengeFreeRaisesTowardProgress: challengeContribution ? memoryFreeRaises : 0,
      challengeFreeRaiseSource: challengeContribution && memoryFreeRaises > 0 ? 'memory' : undefined,
      baseTn: isComparative ? 0 : plan.baseTn,
    },
  } as any);

  const rollTotal = Number(result?.total) || 0;
  const success = isComparative ? true : !!result?.success;
  const snapshot = buildSkillCheckResolvedSnapshot({
    plan: { ...plan, keepDice, numDice, freeRaisesOnSuccess: memoryFreeRaises },
    actorId: String(actor.id),
    source: draft.source,
    rollTotal,
    success,
    memoryFreeRaises,
  });

  return { ok: true, snapshot };
}
