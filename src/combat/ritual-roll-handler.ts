/**
 * Core Ritual check (DF 2026): the same check as every other roll. TN at least 12
 * (Task Level × 4), declare a Raise count (max 8, +4 TN each), roll Attribute k MR,
 * on success spend the Raises on the Ritual's Raise table (0–4) and normal Raise
 * effects. Stones are Sealed by declared Raises on the attempt (success or failure).
 */

import { masteryRoll } from '../dice/roll-handler.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import {
  coreRitualTierText,
  isSealPassage,
  ritualTableMax,
  type CoreRitualDefinition,
} from '../rules/core-rituals.js';
import { planRitualRaises, ritualTrainingModifiers } from '../rules/ritual-tn.js';
import {
  consumeSkillCritUse,
  getSkillCritUsesRemaining,
  skillCritDailyAllowance,
} from '../rules/index.js';
import { getEquippedPhysicalSkillPenaltyDice } from '../utils/equipment-modifiers.js';

const ATTRIBUTE_KEYS = new Set([
  'might',
  'agility',
  'vitality',
  'intellect',
  'resolve',
  'influence',
  'wits',
]);

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function availableStones(system: any): { ready: number; exhausted: number; available: number } {
  const ready = Math.max(0, Number(system.stones?.ready) || 0);
  const exhausted = Math.max(0, Number(system.stones?.exhausted) || 0);
  return { ready, exhausted, available: ready + exhausted };
}

async function sealRitualStones(
  actor: Actor,
  cost: number,
  placed?: string[],
): Promise<boolean> {
  const system = (actor as any).system;
  const updates: Record<string, number> = {};
  if (placed && placed.length === cost) {
    const counts: Record<string, number> = {};
    for (const attr of placed) counts[attr] = (counts[attr] || 0) + 1;
    for (const [attr, n] of Object.entries(counts)) {
      const current = Math.max(0, Number(system.stonePools?.[attr]?.current) || 0);
      if (current < n) return false;
      updates[`system.stonePools.${attr}.current`] = current - n;
      // Track the seal on the pool so regen / refills cannot resurrect these
      // stones before a Safe Haven Rest.
      const sealedNow = Math.max(0, Number(system.stonePools?.[attr]?.sealed) || 0);
      updates[`system.stonePools.${attr}.sealed`] = sealedNow + n;
    }
  } else {
    const { ready, exhausted, available } = availableStones(system);
    if (available < cost) return false;
    const fromReady = Math.min(ready, cost);
    const fromExhausted = cost - fromReady;
    updates['system.stones.ready'] = ready - fromReady;
    updates['system.stones.exhausted'] = exhausted - fromExhausted;
  }
  updates['system.stones.sealed'] = Math.max(0, Number(system.stones?.sealed) || 0) + cost;
  await (actor as any).update(updates);
  return true;
}

export async function showRitualRollDialog(actor: Actor, ritualId?: string): Promise<void> {
  const { RitualWorkshopDialog } = await import('../stones/ritual-workshop-dialog.js');
  await RitualWorkshopDialog.show(actor, ritualId);
}

export interface PerformRitualRollOptions {
  /** Pool attribute rolled (any of the seven). */
  attributeKey: string;
  /** Source / task level (Base TN = 4 × max(3, level)). */
  taskLevel: number;
  /** Free-text description of how the Ritual is performed. */
  approach?: string;
  /** Optional relevant Profession — Profession Advantage and optional Profession Crit. No Profession does not impose untrained Disadvantage. */
  specialization?: { id?: string; name: string; field?: string; rank: number } | null;
  /** Spend one Profession Crit use before the roll when a fitting Profession is selected. */
  declareTrainingCrit?: boolean;
  /** Raises declared before rolling (0–8); spent on the Raise table after success. */
  declaredRaises?: number;
  /** Reserve one declared Raise for Speed (4 Fists instead of 1 Tyhran Hour). */
  speed?: boolean;
  /** Seal Passage: open an existing seal (Raise 4 mode) instead of sealing. */
  sealOpen?: boolean;
  /** @deprecated Legacy named tier; summed with `genericRaises` when `declaredRaises` is absent. */
  namedTier?: number;
  /** @deprecated See `namedTier`. */
  genericRaises?: number;
  /** Situational TN modifier from the GM. */
  gmMod?: number;
  placedAttrs?: string[];
  /** Unused Memory ids → Free Raises (trained Profession, out of combat). */
  selectedMemoryIds?: string[];
}

export async function performRitualRoll(
  actor: Actor,
  ritual: CoreRitualDefinition,
  opts: PerformRitualRollOptions,
): Promise<boolean> {
  const system = (actor as any).system;
  const masteryRank = getRulesMasteryRank(actor);

  if (!ATTRIBUTE_KEYS.has(opts.attributeKey)) {
    ui.notifications?.error('Choose an Attribute for the Ritual.');
    return false;
  }

  const specRank = Math.max(0, Math.floor(Number(opts.specialization?.rank) || 0));
  const sealOpen = isSealPassage(ritual) && !!opts.sealOpen;
  const planInput = {
    taskLevel: opts.taskLevel,
    declaredRaises: opts.declaredRaises,
    namedTier: opts.namedTier,
    genericRaises: opts.genericRaises,
    speed: !!opts.speed,
    openMode: sealOpen,
    tableMax: ritualTableMax(ritual, sealOpen),
    specializationRank: specRank,
  };
  const plannedMemoryRaises = Array.isArray(opts.selectedMemoryIds) ? opts.selectedMemoryIds.length : 0;
  let plan = planRitualRaises({ ...planInput, memoryFreeRaises: plannedMemoryRaises });
  if (!plan.ok) {
    ui.notifications?.warn(plan.error ?? 'Invalid Ritual Raises.');
    return false;
  }

  const gmMod = Math.floor(Number(opts.gmMod) || 0);
  const baseTn = plan.baseTn + gmMod;
  const finalTn = plan.finalTn + gmMod;
  const cost = plan.sealedStones;

  const placed = Array.isArray(opts.placedAttrs) ? opts.placedAttrs.filter(Boolean) : [];
  if (placed.length && placed.length !== cost) {
    ui.notifications?.warn(`Place exactly ${cost} stone(s) for ${ritual.name} before rolling.`);
    return false;
  }
  if (!placed.length) {
    const { available } = availableStones(system);
    if (available < cost) {
      ui.notifications?.warn(`Need ${cost} available stone(s) for ${ritual.name} (have ${available}).`);
      return false;
    }
  }

  const sealed = await sealRitualStones(actor, cost, placed.length ? placed : undefined);
  if (!sealed) {
    ui.notifications?.warn(`Need ${cost} available stone(s) for ${ritual.name}.`);
    return false;
  }

  let numDice = Number(system.attributes?.[opts.attributeKey]?.value) || 0;
  const specField = String(opts.specialization?.field ?? '');
  if (specField === 'physical' || specField === 'finesse') {
    const pen = getEquippedPhysicalSkillPenaltyDice(actor);
    if (pen > 0) numDice = Math.max(1, numDice - pen);
  }

  const approach = String(opts.approach ?? '').trim();
  const specId = String(opts.specialization?.id || '').trim();
  let trainingCrit = false;
  if (opts.declareTrainingCrit && specRank > 0 && specId && skillCritDailyAllowance(specRank) > 0) {
    const remaining = getSkillCritUsesRemaining(actor, specId, specRank);
    if (remaining <= 0) {
      ui.notifications?.warn('No Profession Crit uses remaining for this Profession today.');
      return false;
    }
    const spent = await consumeSkillCritUse(actor, specId, specRank);
    if (!spent) {
      ui.notifications?.warn('Failed to spend Profession Crit use.');
      return false;
    }
    trainingCrit = true;
  }
  const specLabel = opts.specialization?.name
    ? ` Profession: ${opts.specialization.name} (Rank ${specRank}).`
    : ' No fitting Profession — no untrained Disadvantage.';

  const {
    ensureCharacterMemories,
    formatMemoriesChatLine,
    getUnusedMemories,
    markMemoriesUsed,
    memoriesEligibleForCheck,
    readMemories,
  } = await import('../rules/memories.js');
  const memoryEligible = memoriesEligibleForCheck({
    actor,
    trained: specRank > 0,
  });
  const requestedMemoryIds = Array.isArray(opts.selectedMemoryIds)
    ? opts.selectedMemoryIds.map(String).filter(Boolean)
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
  if (memoryFreeRaises !== plannedMemoryRaises) {
    plan = planRitualRaises({ ...planInput, memoryFreeRaises });
  }
  const memoryLine = formatMemoriesChatLine(selectedMemories);

  const result = await masteryRoll({
    numDice,
    keepDice: masteryRank,
    skill: 0,
    tn: finalTn,
    normalTn: baseTn,
    declaredRaiseSlots: plan.paidRaises,
    freeRaisesAvailableAtSuccess: memoryFreeRaises,
    label: `Ritual: ${ritual.name}`,
    flavor:
      `Base TN ${baseTn}, ${plan.totalRaises} Raise(s) → Final TN ${finalTn}` +
      `${gmMod ? ` · situational ${gmMod >= 0 ? '+' : ''}${gmMod}` : ''}.${specLabel}` +
      `${approach ? ` Approach: ${approach}.` : ''}` +
      (trainingCrit ? ' Profession Crit: explode on 4 and 8.' : '') +
      (memoryLine ? ` ${memoryLine}.` : ''),
    actorId: (actor as any).id,
    isSkillRoll: true,
    rollKind: 'skill',
    raiseModel: 'power',
    autoFailIntent: 'skill',
    poolAttribute: opts.attributeKey,
    rollDisadvantage: ritualTrainingModifiers(specRank).rollDisadvantage,
    skillAdvantageRerollMax: ritualTrainingModifiers(specRank).skillAdvantageRerollMax,
    attackExplodeDiceOn78: trainingCrit,
  } as any);

  const success = Math.floor(Number(result.total) || 0) >= finalTn;
  // Profession-Check Memories: mark used only on success (failed Rituals gain no Free Raises).
  if (success && selectedMemories.length) {
    const next = markMemoriesUsed(readMemories(system), selectedMemories.map((m) => m.id));
    await (actor as any).update({ 'system.memories': next });
  }
  const sealOpenMode = sealOpen && plan.tableStep >= 4;
  const effects = success
    ? sealOpenMode
      ? [coreRitualTierText(ritual, 4)]
      : Array.from({ length: plan.tableStep + 1 }, (_, i) => coreRitualTierText(ritual, i))
    : [];
  const heading = success
    ? `${ritual.name} — Success (Raise ${plan.tableStep}${sealOpenMode ? ', opening mode' : ''})`
    : `${ritual.name} — Failure`;

  const extraLines = success
    ? [
        plan.speedRaises ? 'Speed: 1 Raise — performed in 4 Fists.' : '',
        plan.genericRaises > 0
          ? `${plan.genericRaises} Raise(s) left for normal Raise effects (Scope, Quality, Efficiency, Insight, Safety).`
          : '',
      ].filter(Boolean)
    : [];
  const effectHtml =
    (effects.length
      ? `<ol class="ritual-raise-effects" start="${sealOpenMode ? 4 : 0}">${effects
          .map((t, i) => `<li><strong>Raise ${sealOpenMode ? 4 : i}:</strong> ${escapeHtml(t)}</li>`)
          .join('')}</ol>`
      : '') + extraLines.map((l) => `<p>${escapeHtml(l)}</p>`).join('');

  // PG "Word of Recall" Special Cost Rule: while the mark exists the Stones
  // stay Sealed even across Safe Haven Rests. Track the mark on the actor.
  let wordOfRecallHtml = '';
  if (ritual.id === 'word-of-recall' && success) {
    try {
      const { setWordOfRecallMark } = await import('../stones/word-of-recall-mark.js');
      const attrCounts: Record<string, number> = {};
      for (const attr of placed) attrCounts[attr] = (attrCounts[attr] || 0) + 1;
      await setWordOfRecallMark(actor, {
        attrCounts,
        generic: placed.length ? 0 : cost,
        raise: plan.tableStep,
      });
      wordOfRecallHtml =
        `<p><em>The mark is bound — these Stones stay Sealed while it exists.</em></p>` +
        `<button type="button" data-action="word-of-recall-release" data-actor-id="${(actor as any).id}">` +
        `Use / Dismiss Mark</button>`;
    } catch (err) {
      console.warn('Mastery System | Word of Recall mark tracking failed', err);
    }
  }

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `
      <div class="ritual-roll-outcome">
        <h4>${escapeHtml(heading)}</h4>
        ${approach ? `<p><em>Approach: ${escapeHtml(approach)}</em></p>` : ''}
        <p>Base TN ${baseTn} · ${plan.declaredRaises} declared Raise(s)${memoryFreeRaises ? ` + ${memoryFreeRaises} Memory Free Raise(s)` : ''}${sealOpen ? ' · opening declared' : ''} · Final TN ${finalTn} · roll ${result.total}</p>
        ${memoryLine ? `<p><em>${escapeHtml(memoryLine)}</em></p>` : ''}
        ${effectHtml}
        <p><em>${cost} stone(s) Sealed until Safe Haven Rest${ritual.id === 'word-of-recall' ? ' (or until the mark is used or dismissed, then a Safe Haven Rest)' : ''}.</em></p>
        ${wordOfRecallHtml}
        ${!success ? '<p><em>The Ritual does not produce its intended effect. The GM may apply a fitting consequence.</em></p>' : ''}
      </div>
    `,
  } as any);
  return true;
}

