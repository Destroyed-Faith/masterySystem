/**
 * Shared ordinary Skill Check player dialog (DF 2026-10-24 GM-defined correction).
 *
 * GM defines task, Attribute, Skill and Base TN.
 * The only player gameplay control before the roll is Paid Raises.
 */

import {
  CHALLENGE_PROGRESS_RAISE_THRESHOLD,
  MAX_CHALLENGE_SUCCESSES_PER_CONTRIBUTION,
  SPEC_ATTRIBUTE_KEYS,
  actorAlreadyContributed,
  baseTnPresets,
  clearActiveChallenge,
  ensureCharacterMemories,
  formatMemoriesChatLine,
  getSkillCritUsesRemaining,
  getUnusedMemories,
  isChallengeComplete,
  isSpecAttributeKey,
  memoriesEligibleForCheck,
  planSkillCheckDraft,
  readActiveChallenge,
  resolveSkillForDraft,
  skillAdvantageLabel,
  startActiveChallenge,
  taskLevelFromBaseTn,
  typicalTargetOptions,
  type ActiveChallengeState,
  type SkillCheckDraft,
  type SkillCheckSkillRef,
  type SkillRollSource,
  type SpecAttributeKey,
} from '../rules/index.js';
import { masteryLocalize } from '../utils/mastery-localize.js';

function isGmUser(): boolean {
  return !!(globalThis as any).game?.user?.isGM;
}

function formatActiveChallengeLine(state: ActiveChallengeState | null): string {
  if (!state) return masteryLocalize('MASTERY.df2026.skillCheck.noActiveChallenge', 'No active Challenge.');
  const done = isChallengeComplete(state) ? ' · complete' : '';
  return `Progress ${state.accumulated} / ${state.target} — ${state.objective}${done}`;
}

function expectedChallengeSuccesses(paidRaises: number, memoryFreeRaises = 0): number {
  const paid = Math.max(0, Math.floor(Number(paidRaises) || 0));
  const free = Math.max(0, Math.floor(Number(memoryFreeRaises) || 0));
  if (paid + free >= CHALLENGE_PROGRESS_RAISE_THRESHOLD) {
    return MAX_CHALLENGE_SUCCESSES_PER_CONTRIBUTION;
  }
  return 1;
}

function readSelectedMemoryIds(root: HTMLElement | null): string[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll('input[name="memoryId"]:checked')).map((el) =>
    String((el as HTMLInputElement).value || ''),
  ).filter(Boolean);
}

function attributeKeysForSkill(): readonly string[] {
  // Detection Checks use any fitting Attribute (no Perception Focus restriction).
  return SPEC_ATTRIBUTE_KEYS;
}

export interface SkillCheckDialogResult {
  draft: SkillCheckDraft;
  attributeKey: SpecAttributeKey;
  baseTn: number;
  paidRaises: number;
  skill: SkillCheckSkillRef;
}

export interface SkillCheckDialogOptions {
  actor: any;
  source: SkillRollSource;
  /**
   * When true (default for gm-request), Attribute/Skill/Base TN/task are read-only.
   * Sheet-verbal may record GM-announced values in labeled fields.
   */
  lockGmFields?: boolean;
  /**
   * Limited GM-approved skill alternatives. When set, a compact picker is shown
   * among those options only (never a free catalog).
   */
  allowedSkills?: SkillCheckSkillRef[];
  initialPaidRaises?: number;
  title?: string;
  /**
   * Detection Check: Profession (from `allowedSkills`: the actor's own Professions
   * plus Untrained) and any Attribute. Untrained gets no rerolls and no Raises.
   */
  detectionCheck?: boolean;
  /** Hide TN / Paid Raises — Comparative Skill Check. */
  comparative?: boolean;
  /** NPC situational pool — Attribute optional; pool from entry, not Attribute. */
  npcSituational?: {
    skillId: string;
    skillName: string;
    poolDice: number;
    skillRank: number;
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function rootOf(html: any): HTMLElement | null {
  if (!html) return null;
  if (html instanceof HTMLElement) return html;
  if (html[0] instanceof HTMLElement) return html[0] as HTMLElement;
  return null;
}

function taskLevelHint(baseTn: number): string {
  const level = taskLevelFromBaseTn(baseTn);
  const labels: Record<number, string> = {
    1: 'Trivial',
    2: 'Easy',
    3: 'Moderate',
    4: 'Challenging',
    5: 'Hard',
    6: 'Very Hard',
    7: 'Heroic',
    8: 'Legendary',
  };
  const label = labels[level] ?? `Task Level ${level}`;
  return `${label} · Task Level ${level}`;
}

function skillLabel(system: any, ref: SkillCheckSkillRef): string {
  const r = resolveSkillForDraft(system, ref);
  if (ref.kind === 'untrained') return 'Untrained';
  return `${r.name} · Rank ${r.rank}`;
}

function parseSkillRef(raw: string): SkillCheckSkillRef {
  const v = String(raw || '').trim();
  if (v === 'perception') return { kind: 'perception' };
  if (v === 'untrained' || !v) return { kind: 'untrained' };
  if (v.startsWith('npc-situational:')) {
    return { kind: 'npc-situational', id: v.slice('npc-situational:'.length) };
  }
  if (v.startsWith('specialization:')) {
    return { kind: 'specialization', id: v.slice('specialization:'.length) };
  }
  return { kind: 'specialization', id: v };
}

function skillOptionValue(ref: SkillCheckSkillRef): string {
  if (ref.kind === 'specialization') return `specialization:${ref.id}`;
  if (ref.kind === 'npc-situational') return `npc-situational:${ref.id}`;
  return ref.kind;
}

/**
 * Open the shared Skill Check dialog. Resolves null on cancel.
 */
export async function promptSkillCheckRollDialog(
  opts: SkillCheckDialogOptions,
): Promise<SkillCheckDialogResult | null> {
  const Dialog: any = (globalThis as any).Dialog;
  if (!Dialog) return null;

  const actor = opts.actor;
  const system = actor?.system ?? {};
  const source = opts.source;
  const lockGmFields = opts.lockGmFields ?? source.kind === 'gm-request';
  const isComparative =
    !!opts.comparative || source.mode === 'comparative';
  const npcSit = opts.npcSituational;
  const ctxSkill = npcSit
    ? ({ kind: 'npc-situational', id: npcSit.skillId } as SkillCheckSkillRef)
    : source.skill;
  const ctxAttr = String(source.attributeKey || '');
  const ctxBase = Math.max(0, Math.floor(Number(source.baseTn) || 0));
  const ctxTask = String(source.taskDescription || '');
  const allowed = opts.allowedSkills?.length
    ? opts.allowedSkills
    : source.kind === 'gm-request' && source.allowedSkills?.length
      ? source.allowedSkills
      : null;

  const attrVal = (k: string) =>
    Math.max(0, Math.floor(Number(system?.attributes?.[k]?.value) || 0));

  const sourceTag = npcSit
    ? masteryLocalize('MASTERY.df2026.skillCheck.sourceNpc', 'NPC SITUATIONAL')
    : source.kind === 'gm-request'
      ? masteryLocalize('MASTERY.df2026.skillCheck.sourceGm', 'GM REQUEST · VERIFIED')
      : masteryLocalize(
          'MASTERY.df2026.skillCheck.sourceVerbal',
          'GM-ANNOUNCED (local record)',
        );
  const tnAuthority = isComparative
    ? masteryLocalize('MASTERY.df2026.skillCheck.comparativeTag', 'COMPARATIVE · NO TASK TN')
    : masteryLocalize('MASTERY.df2026.skillCheck.tnLocked', 'SET BY GM');

  const focusAttrs = attributeKeysForSkill();
  const detection = !!opts.detectionCheck;
  const perceptionFocusHint = detection
    ? masteryLocalize(
        'MASTERY.df2026.skillCheck.detectionAttribute',
        'Detection Check: pick the fitting Attribute for how you notice this.',
      )
    : masteryLocalize(
        'MASTERY.df2026.skillCheck.gmAnnouncedAttr',
        'GM-vorgegeben / vom SL genannt — not a player choice.',
      );

  // NPC situational pools already include dice — Attribute is PC-only context.
  const attrBlock = npcSit
    ? ''
    : lockGmFields
      ? `<div class="md-group">
        <label class="md-label">${masteryLocalize('MASTERY.df2026.skillCheck.attribute', 'Attribute')}</label>
        <div class="md-attr-display ms-sc-readonly">${escapeHtml(cap(ctxAttr || '—'))}${
          ctxAttr ? ` (${attrVal(ctxAttr)})` : ''
        }</div>
        <input type="hidden" name="attribute" value="${escapeHtml(ctxAttr)}" />
      </div>`
      : `<div class="md-group">
        <label class="md-label">${masteryLocalize('MASTERY.df2026.skillCheck.attribute', 'Attribute')}</label>
        <select name="attribute" class="md-select ms-sc-attr">
          <option value="">${escapeHtml(
            masteryLocalize(
              'MASTERY.df2026.skillCheck.pickGmAttribute',
              '— record GM Attribute —',
            ),
          )}</option>
          ${focusAttrs
            .map(
              (k) =>
                `<option value="${k}" ${k === ctxAttr ? 'selected' : ''}>${cap(k)} (${attrVal(
                  k,
                )})</option>`,
            )
            .join('')}
        </select>
        <small class="md-sublabel">${perceptionFocusHint}</small>
      </div>`;

  const paidLabel = npcSit
    ? masteryLocalize(
        'MASTERY.df2026.skillCheck.paidRaisesNpc',
        'Paid Raises (optional)',
      )
    : masteryLocalize(
        'MASTERY.df2026.skillCheck.paidRaisesPlayer',
        'Paid Raises (your decision)',
      );
  const paidHint = npcSit
    ? masteryLocalize(
        'MASTERY.df2026.skillCheck.paidRaisesNpcHint',
        'Optional. Each Paid Raise adds +4 to Final TN. No Rank cap. Leave at 0 to roll vs Base TN only. Rank 0 = no Raises.',
      )
    : masteryLocalize(
        'MASTERY.df2026.skillCheck.paidRaisesPlayerHint',
        'Optional. Each Paid Raise adds +4 to Final TN (uncapped). Skill Rank grants Advantage / Crit instead of Free Raises.',
      );

  const mrForNpc = Math.max(1, Math.floor(Number(system?.mastery?.rank) || 1));
  const skillReadOnly = npcSit
    ? `<div class="md-attr-display ms-sc-readonly">${escapeHtml(npcSit.skillName)} · Rank ${
        npcSit.skillRank
      } · Pool ${npcSit.poolDice}k${Math.min(npcSit.poolDice, mrForNpc)}</div>
       <input type="hidden" name="skill" value="${escapeHtml(skillOptionValue(ctxSkill))}" />`
    : lockGmFields && !allowed
      ? `<div class="md-attr-display ms-sc-readonly">${escapeHtml(
          skillLabel(system, ctxSkill),
        )}</div>
         <input type="hidden" name="skill" value="${escapeHtml(skillOptionValue(ctxSkill))}" />`
      : allowed && allowed.length > 1
        ? `<select name="skill" class="md-select ms-sc-skill">
            ${allowed
              .map((s) => {
                const sel = skillOptionValue(s) === skillOptionValue(ctxSkill) ? 'selected' : '';
                return `<option value="${escapeHtml(skillOptionValue(s))}" ${sel}>${escapeHtml(
                  skillLabel(system, s),
                )}</option>`;
              })
              .join('')}
          </select>
          <small class="md-sublabel">${masteryLocalize(
            'MASTERY.df2026.skillCheck.gmApprovedSet',
            'Limited to GM-approved methods for this task.',
          )}</small>`
        : `<div class="md-attr-display ms-sc-readonly">${escapeHtml(
            skillLabel(system, ctxSkill),
          )}</div>
           <input type="hidden" name="skill" value="${escapeHtml(skillOptionValue(ctxSkill))}" />
           <small class="md-sublabel">${masteryLocalize(
             'MASTERY.df2026.skillCheck.sheetSkillContext',
             'Sheet entry context — Skill is fixed; GM defines Attribute and TN.',
           )}</small>`;

  const baseReadOnly = lockGmFields
    ? `<input type="number" name="baseTn" class="md-input ms-sc-base" value="${ctxBase}" disabled />
       <input type="hidden" name="baseTnLocked" value="${ctxBase}" />
       <small class="md-sublabel">${masteryLocalize(
         'MASTERY.df2026.skillCheck.baseTnLockedHint',
         'Base TN is fixed by the GM. Paid Raises only raise your personal Final TN.',
       )}</small>`
    : `<select name="baseTn" class="md-select ms-sc-base" title="${escapeHtml(
         masteryLocalize(
           'MASTERY.df2026.skillCheck.baseTn',
           'Base Target Number (TN)',
         ),
       )}">
         <option value="">${escapeHtml(
           masteryLocalize(
             'MASTERY.df2026.skillCheck.pickGmTn',
             '— record GM Base TN —',
           ),
         )}</option>
         ${baseTnPresets()
           .map((tn) => {
             const level = taskLevelFromBaseTn(tn);
             const short = taskLevelHint(tn).split(' · ')[0] || taskLevelHint(tn);
             return `<option value="${tn}" title="${escapeHtml(taskLevelHint(tn))}" ${
               tn === ctxBase && ctxBase > 0 ? 'selected' : ''
             }>${tn} · ${escapeHtml(short)} (TL${level})</option>`;
           })
           .join('')}
         <option value="custom">Custom…</option>
       </select>
       <input type="number" name="baseTnCustom" class="md-input ms-sc-base-custom" min="0" step="1" value="" style="display:none;margin-top:6px" />
       <small class="md-sublabel">${masteryLocalize(
         'MASTERY.df2026.skillCheck.gmAnnouncedTn',
         'GM-vorgegeben / vom SL genannt — do not invent a favourable TN.',
       )}</small>`;

  const taskField = lockGmFields
    ? `<div class="md-attr-display ms-sc-readonly">${escapeHtml(ctxTask || '—')}</div>
       <input type="hidden" name="task" value="${escapeHtml(ctxTask)}" />`
    : `<input type="text" name="task" class="md-input" value="${escapeHtml(
        ctxTask,
      )}" maxlength="200" placeholder="${escapeHtml(
        masteryLocalize(
          'MASTERY.df2026.skillCheck.taskPlaceholder',
          'Record the task the GM announced…',
        ),
      )}" />
       <small class="md-sublabel">${masteryLocalize(
         'MASTERY.df2026.skillCheck.gmAnnouncedTask',
         'GM-vorgegeben / vom SL genannt.',
       )}</small>`;

  const tnBlock = isComparative
    ? `<div class="md-group">
        <p class="md-sublabel">${masteryLocalize(
          'MASTERY.df2026.skillCheck.comparativeHint',
          'Comparative check: your total is compared directly to the opposing roll. No Task TN. No Paid Raises.',
        )}</p>
        <input type="hidden" name="baseTn" value="0" />
        <input type="hidden" name="baseTnLocked" value="0" />
      </div>`
    : `<div class="md-group">
        <label class="md-label">${masteryLocalize(
          'MASTERY.df2026.skillCheck.baseTn',
          'Base Target Number (TN)',
        )}</label>
        ${baseReadOnly}
      </div>`;

  const paidBlock = isComparative
    ? `<input type="hidden" name="paid" value="0" />`
    : `<div class="md-group ms-sc-paid-group">
        <label class="md-label">${escapeHtml(paidLabel)}</label>
        <select name="paid" class="md-select ms-sc-paid"></select>
        <small class="md-sublabel">${escapeHtml(paidHint)}</small>
        <small class="md-sublabel ms-sc-paid-ladder"></small>
      </div>
      <details class="ms-sc-help">
        <summary>${masteryLocalize(
          'MASTERY.df2026.skillCheck.whatRaisesDo',
          'ⓘ What can Raises do?',
        )}</summary>
        <ul>
          <li><b>Scope:</b> more of the same result</li>
          <li><b>Speed:</b> finish faster</li>
          <li><b>Quality:</b> higher quality</li>
          <li><b>Efficiency:</b> less waste or effort</li>
          <li><b>Insight:</b> one extra fitting clue</li>
          <li><b>Safety:</b> mitigate a foreseeable complication</li>
        </ul>
        <p class="md-sublabel">${masteryLocalize(
          'MASTERY.df2026.skillCheck.effectsAfterSuccess',
          'Concrete effects are assigned on the chat card after success.',
        )}</p>
      </details>`;

  const initialChallenge = !isComparative ? readActiveChallenge() : null;
  const actorIdForChallenge = String(actor?.id ?? '');
  const alreadyContributed =
    !!initialChallenge && actorAlreadyContributed(initialChallenge, actorIdForChallenge);
  const gmControls = isGmUser();
  const targetOpts = typicalTargetOptions()
    .map((o) => `<option value="${o.value}">${escapeHtml(o.label)}</option>`)
    .join('');
  const challengeBlock = isComparative
    ? `<input type="hidden" name="challengeContribution" value="0" />`
    : `<div class="ms-sc-challenge-panel">
        <div class="md-group">
          <label class="md-label">
            <input type="checkbox" name="challengeContribution" class="ms-sc-challenge-check" ${
              alreadyContributed ? 'disabled' : ''
            } />
            ${masteryLocalize(
              'MASTERY.df2026.skillCheck.challengeContribution',
              'Challenge contribution',
            )}
          </label>
          <small class="md-sublabel ms-sc-challenge-progress">${escapeHtml(
            formatActiveChallengeLine(initialChallenge),
          )}</small>
          <small class="md-sublabel ms-sc-challenge-hint" hidden>
            ${masteryLocalize(
              'MASTERY.df2026.skillCheck.challengeHint',
              'Pass = 1 Challenge Success; 4 Paid Raises toward progress = 2 (max). Intellect Free Raises do not count. One roll per character.',
            )}
          </small>
          <small class="md-sublabel ms-sc-challenge-expect" hidden></small>
          ${
            alreadyContributed
              ? `<small class="md-sublabel ms-sc-challenge-blocked">${masteryLocalize(
                  'MASTERY.df2026.skillCheck.challengeAlreadyContributed',
                  'This character already contributed to the active Challenge.',
                )}</small>`
              : ''
          }
        </div>
        ${
          gmControls
            ? `<div class="ms-sc-challenge-gm">
          <div class="ms-sc-challenge-gm-start" ${initialChallenge ? 'hidden' : ''}>
            <label class="md-label">${masteryLocalize(
              'MASTERY.df2026.skillCheck.challengeObjective',
              'Challenge objective (GM)',
            )}</label>
            <input type="text" name="challengeObjective" class="md-input ms-sc-challenge-objective" maxlength="200" placeholder="${escapeHtml(
              masteryLocalize(
                'MASTERY.df2026.skillCheck.challengeObjectivePh',
                'What the group is trying to accomplish…',
              ),
            )}" />
            <label class="md-label">${masteryLocalize(
              'MASTERY.df2026.skillCheck.challengeTarget',
              'Required Successes',
            )}</label>
            <select name="challengeTarget" class="md-select ms-sc-challenge-target">
              ${targetOpts}
              <option value="custom">Custom…</option>
            </select>
            <input type="number" name="challengeTargetCustom" class="md-input ms-sc-challenge-target-custom" min="1" step="1" value="2" style="display:none;margin-top:6px" />
            <button type="button" class="ms-sc-challenge-start">${masteryLocalize(
              'MASTERY.df2026.skillCheck.challengeStart',
              'Start Challenge',
            )}</button>
          </div>
          <div class="ms-sc-challenge-gm-clear" ${initialChallenge ? '' : 'hidden'}>
            <button type="button" class="ms-sc-challenge-clear">${masteryLocalize(
              'MASTERY.df2026.skillCheck.challengeClear',
              'Clear / Complete Challenge',
            )}</button>
          </div>
        </div>`
            : ''
        }
      </div>`;

  const mathBlock = isComparative
    ? `<div class="ms-sc-mathbox">
        <div class="ms-sc-mathrow ms-sc-mathrow-compact">
          <span class="ms-sc-pool"></span>
        </div>
        <div class="ms-sc-subtitle md-sublabel">${masteryLocalize(
          'MASTERY.df2026.skillCheck.comparativeMath',
          'Higher total wins. Ties favor the defender / observer.',
        )}</div>
      </div>`
    : `<div class="ms-sc-mathbox">
        <div class="ms-sc-formula md-sublabel"></div>
        <div class="ms-sc-mathrow">
          <strong>${masteryLocalize('MASTERY.df2026.skillCheck.finalTn', 'Final Target Number')}</strong>
          <big class="ms-sc-final-tn">—</big>
        </div>
        <div class="ms-sc-mathrow ms-sc-mathrow-compact">
          <span class="ms-sc-pool"></span>
          <span class="ms-sc-success-raises"></span>
        </div>
        <div class="ms-sc-subtitle md-sublabel"></div>
      </div>`;

  const unusedMemories = (() => {
    try {
      const ensured = ensureCharacterMemories(system);
      return getUnusedMemories(ensured.memories);
    } catch {
      return [];
    }
  })();
  const memoryRows = unusedMemories
    .map(
      (m) =>
        `<label class="md-label ms-sc-memory-row" style="display:block;margin:2px 0;">
          <input type="checkbox" name="memoryId" value="${escapeHtml(m.id)}" class="ms-sc-memory-check" />
          ${escapeHtml(m.title)}
        </label>`,
    )
    .join('');
  const memoryBlock = `<div class="md-group ms-sc-memories-group" hidden>
        <label class="md-label">${masteryLocalize(
          'MASTERY.df2026.skillCheck.useMemories',
          'Memories nutzen / Use Memories',
        )}</label>
        <div class="ms-sc-memories-list">${memoryRows || `<span class="md-sublabel">${masteryLocalize(
          'MASTERY.df2026.skillCheck.noUnusedMemories',
          'No unused Memories.',
        )}</span>`}</div>
        <small class="md-sublabel">${masteryLocalize(
          'MASTERY.df2026.skillCheck.memoriesHint',
          'Each selected Memory grants 1 Free Raise (no TN bump). Stacking allowed. Marked USED on the roll.',
        )}</small>
        <small class="md-sublabel ms-sc-memories-summary"></small>
      </div>`;

  const content = `
    <form class="mastery-dialog-form ms-skill-check-form" data-lock-gm="${lockGmFields ? '1' : '0'}" data-comparative="${isComparative ? '1' : '0'}">
      <div class="ms-sc-source-row">
        <span class="ms-sc-tag">${escapeHtml(sourceTag)}</span>
        <span class="ms-sc-tag ms-sc-tag-gold">${escapeHtml(tnAuthority)}</span>
      </div>
      <div class="ms-sc-missing" hidden></div>
      <div class="md-group">
        <label class="md-label">${masteryLocalize('MASTERY.df2026.skillCheck.task', 'Task')}</label>
        ${taskField}
      </div>
      <div class="md-group">
        <label class="md-label">${
          detection
            ? masteryLocalize(
                'MASTERY.df2026.skillCheck.detectionProfession',
                'Profession (or Untrained)',
              )
            : masteryLocalize('MASTERY.df2026.skillCheck.skill', 'Skill')
        }</label>
        ${skillReadOnly}
      </div>
      ${attrBlock}
      ${tnBlock}
      <div class="ms-sc-advantage-notice">
        <span class="ms-sc-free-icon" aria-hidden="true">✦</span>
        <div>
          <strong class="ms-sc-advantage-label"></strong>
          <small class="ms-sc-crit-hint"></small>
        </div>
      </div>
      <div class="md-group ms-sc-crit-group" hidden>
        <label class="md-label ms-sc-crit-check-label">
          <input type="checkbox" name="declareSkillCrit" class="ms-sc-crit-check" />
          ${masteryLocalize(
            'MASTERY.df2026.skillCheck.skillCrit',
            'Declare Profession Crit (explode on 4 and 8)',
          )}
        </label>
        <small class="md-sublabel ms-sc-crit-remaining"></small>
      </div>
      <div class="md-group">
        <label class="md-label">
          <input type="checkbox" name="physicalAttempt" />
          Physical attempt (armor and shield penalty)
        </label>
      </div>
      <div class="md-group">
        <label class="md-label">
          <input type="checkbox" name="concealmentAttempt" />
          Concealment attempt
        </label>
      </div>
      ${challengeBlock}
      ${paidBlock}
      ${memoryBlock}
      ${mathBlock}
    </form>`;

  const title =
    opts.title ||
    masteryLocalize('MASTERY.df2026.skillCheck.title', 'Skill Check');

  return new Promise<SkillCheckDialogResult | null>((resolve) => {
    let settled = false;
    const done = (v: SkillCheckDialogResult | null) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };

    const buildSourceFromForm = (root: HTMLElement | null): SkillRollSource => {
      const task = String(
        (root?.querySelector('[name="task"]') as HTMLInputElement | null)?.value ?? ctxTask,
      ).trim();
      const skill = parseSkillRef(
        String(
          (root?.querySelector('[name="skill"]') as HTMLInputElement | HTMLSelectElement | null)
            ?.value ?? skillOptionValue(ctxSkill),
        ),
      );
      let attributeKey = npcSit
        ? ''
        : String(
            (root?.querySelector('[name="attribute"]') as HTMLInputElement | HTMLSelectElement | null)
              ?.value ?? ctxAttr,
          );
      let baseTn = ctxBase;
      if (lockGmFields) {
        attributeKey = ctxAttr;
        baseTn =
          source.kind === 'gm-request'
            ? Math.max(0, Math.floor(Number(source.baseTn) || 0))
            : ctxBase;
      } else {
        const sel = (root?.querySelector('[name="baseTn"]') as HTMLSelectElement | null)?.value;
        if (sel === 'custom') {
          const custom = Number(
            (root?.querySelector('[name="baseTnCustom"]') as HTMLInputElement | null)?.value,
          );
          baseTn = Number.isFinite(custom) ? Math.max(0, Math.floor(custom)) : Number.NaN;
        } else if (sel === '' || sel == null) {
          baseTn = Number.NaN;
        } else {
          baseTn = Math.max(0, Math.floor(Number(sel)));
        }
      }

      if (source.kind === 'gm-request') {
        // Authoritative fields stay on the source — form cannot rewrite them.
        return {
          ...source,
          skill: allowed && allowed.length > 1 ? skill : source.skill,
        };
      }
      return {
        kind: 'sheet-verbal',
        gmVerified: false,
        taskDescription: task,
        attributeKey,
        baseTn: Number.isFinite(baseTn) ? baseTn : Number.NaN as unknown as number,
        skill,
      };
    };

    const readDraft = (root: HTMLElement | null): SkillCheckDraft => {
      const nextSource = buildSourceFromForm(root);
      if (isComparative && (nextSource.kind === 'gm-request' || nextSource.kind === 'sheet-verbal')) {
        nextSource.mode = 'comparative';
        nextSource.baseTn = 0;
      }
      const paid = isComparative
        ? 0
        : Math.max(
            0,
            Math.floor(
              Number((root?.querySelector('[name="paid"]') as HTMLSelectElement | null)?.value) || 0,
            ),
          );
      const skill = npcSit
        ? ({ kind: 'npc-situational', id: npcSit.skillId } as SkillCheckSkillRef)
        : nextSource.skill;
      // Keep source.skill aligned for NPC situational
      if (npcSit && nextSource.kind === 'sheet-verbal') {
        nextSource.skill = skill;
      }
      const declareSkillCrit = !!(
        root?.querySelector('[name="declareSkillCrit"]') as HTMLInputElement | null
      )?.checked;
      const physicalAttempt = !!(
        root?.querySelector('[name="physicalAttempt"]') as HTMLInputElement | null
      )?.checked;
      const concealmentAttempt = !!(
        root?.querySelector('[name="concealmentAttempt"]') as HTMLInputElement | null
      )?.checked;
      const challengeContribution =
        !isComparative &&
        !!(root?.querySelector('[name="challengeContribution"]') as HTMLInputElement | null)
          ?.checked;
      const selectedMemoryIds = readSelectedMemoryIds(root);
      return {
        actorId: String(actor?.id ?? ''),
        paidRaises: paid,
        declareSkillCrit,
        physicalAttempt,
        concealmentAttempt,
        challengeContribution,
        selectedMemoryIds,
        skill,
        attributeKey: nextSource.attributeKey,
        baseTn: isComparative ? 0 : nextSource.baseTn,
        taskDescription: nextSource.taskDescription,
        source: nextSource,
        ...(detection ? { detectionCheck: true } : {}),
        ...(npcSit ? { npcSituational: { ...npcSit } } : {}),
      };
    };

    new Dialog(
      {
        title,
        content,
        buttons: {
          roll: {
            label: `<i class="fas fa-dice-d8"></i> ${masteryLocalize(
              'MASTERY.df2026.skillCheck.roll',
              'Roll',
            )}`,
            callback: (html: any) => {
              const root = rootOf(html);
              const draft = readDraft(root);
              // Re-bind gm-request from immutable source (anti-tamper)
              if (source.kind === 'gm-request') {
                draft.source = {
                  ...source,
                  skill:
                    allowed && allowed.length > 1
                      ? draft.skill
                      : source.skill,
                };
                if (!(allowed && allowed.length > 1)) {
                  draft.skill = source.skill;
                }
                draft.attributeKey = source.attributeKey;
                draft.baseTn = source.baseTn;
                draft.taskDescription = source.taskDescription;
              }
              const plan = planSkillCheckDraft({ system, draft, requireKnownSkill: true });
              if (!plan.ok) {
                (globalThis as any).ui?.notifications?.warn?.(
                  plan.error ?? 'Invalid Skill Check.',
                );
                return done(null);
              }
              draft.paidRaises = plan.paidRaises;
              done({
                draft,
                attributeKey: plan.attributeKey as SpecAttributeKey,
                baseTn: plan.baseTn,
                paidRaises: plan.paidRaises,
                skill: draft.skill,
              });
            },
          },
          cancel: {
            label: masteryLocalize('MASTERY.df2026.skillCheck.cancel', 'Cancel'),
            callback: () => done(null),
          },
        },
        default: 'roll',
        render: (html: any) => {
          const root = rootOf(html);
          if (!root) return;
          const $app = (html as any)?.closest?.('.window-app') ?? root.closest?.('.window-app');
          $app?.classList?.add?.('mastery-system', 'mastery-roll-dialog', 'ms-skill-check-dialog');

          const refresh = () => {
            const draft = readDraft(root);
            const plan = planSkillCheckDraft({ system, draft });
            const missingEl = root.querySelector('.ms-sc-missing') as HTMLElement | null;
            if (missingEl) {
              if (plan.missing?.length) {
                missingEl.hidden = false;
                missingEl.textContent = masteryLocalize(
                  'MASTERY.df2026.skillCheck.missingContext',
                  `Missing GM information: ${plan.missing.join(', ')}. Enter the GM-announced values before rolling.`,
                );
              } else {
                missingEl.hidden = true;
                missingEl.textContent = '';
              }
            }

            const advLabel = root.querySelector('.ms-sc-advantage-label');
            if (advLabel) {
              advLabel.textContent = plan.ok
                ? `Profession Advantage: ${skillAdvantageLabel(plan.rank)}`
                : '';
            }
            const critGroup = root.querySelector('.ms-sc-crit-group') as HTMLElement | null;
            const critHint = root.querySelector('.ms-sc-crit-hint');
            const critRemaining = root.querySelector('.ms-sc-crit-remaining');
            const critCheck = root.querySelector(
              '.ms-sc-crit-check',
            ) as HTMLInputElement | null;
            const critLeft = plan.skillCritTrackId
              ? getSkillCritUsesRemaining(actor, plan.skillCritTrackId, plan.rank)
              : 0;
            if (critGroup) critGroup.hidden = !(plan.ok && plan.skillCritDailyAllowance > 0);
            if (critHint) {
              critHint.textContent =
                plan.ok && plan.skillCritDailyAllowance > 0
                  ? `Profession Crit ${plan.skillCritDailyAllowance}/day · ${critLeft} remaining`
                  : '';
            }
            if (critRemaining) {
              critRemaining.textContent =
                critLeft > 0
                  ? `${critLeft} use${critLeft === 1 ? '' : 's'} remaining today`
                  : plan.skillCritDailyAllowance > 0
                    ? 'No Profession Crit uses remaining today'
                    : '';
            }
            if (critCheck) {
              critCheck.disabled = critLeft <= 0;
              if (critLeft <= 0) critCheck.checked = false;
            }

            const paidGroup = root.querySelector('.ms-sc-paid-group') as HTMLElement | null;
            const paidSel = root.querySelector('.ms-sc-paid') as HTMLSelectElement | null;
            const noPaid = plan.rank === 0;
            if (paidGroup) {
              // Rank 0 (default NPC Perception): hide — GM only needs Base TN.
              paidGroup.hidden = noPaid;
            }
            if (paidSel) {
              const prev = Math.max(0, Math.floor(Number(paidSel.value) || 0));
              paidSel.innerHTML = plan.paidOptions
                .map(
                  (o) =>
                    `<option value="${o.paid}" title="${escapeHtml(o.label)}">${escapeHtml(
                      o.label,
                    )}</option>`,
                )
                .join('');
              const maxOpt = plan.paidOptions.length
                ? plan.paidOptions[plan.paidOptions.length - 1]!.paid
                : 0;
              const next = noPaid ? 0 : Math.min(prev, maxOpt);
              paidSel.value = String(Number.isFinite(next) ? next : 0);
              paidSel.disabled = noPaid;
            }
            const ladder = root.querySelector('.ms-sc-paid-ladder');
            if (ladder) {
              ladder.textContent = noPaid
                ? ''
                : plan.paidOptions.map((o) => `${o.paid} → TN${o.finalTn}`).join(' · ');
            }

            const liveDraft = readDraft(root);
            const livePlan = planSkillCheckDraft({ system, draft: liveDraft });
            const formula = root.querySelector('.ms-sc-formula');
            const finalEl = root.querySelector('.ms-sc-final-tn');
            const poolEl = root.querySelector('.ms-sc-pool');
            const successEl = root.querySelector('.ms-sc-success-raises');
            const subEl = root.querySelector('.ms-sc-subtitle');
            if (formula) {
              formula.textContent = livePlan.ok
                ? `BASE ${livePlan.baseTn} + ${livePlan.paidRaises * 4} (${livePlan.paidRaises} PAID) = FINAL`
                : 'Complete GM context to see Final TN';
            }
            if (finalEl) finalEl.textContent = livePlan.ok ? String(livePlan.finalTn) : '—';
            if (poolEl) {
              const advBit =
                livePlan.skillAdvantageRerollMax > 0
                  ? ` · Adv 1–${livePlan.skillAdvantageRerollMax}`
                  : '';
              poolEl.textContent = livePlan.ok
                ? `Pool · ${livePlan.numDice}k${livePlan.keepDice}${
                    livePlan.rollDisadvantage ? ' (Disadvantage)' : advBit
                  }`
                : 'Pool · —';
            }
            const memoryGroup = root.querySelector('.ms-sc-memories-group') as HTMLElement | null;
            const memorySummary = root.querySelector('.ms-sc-memories-summary') as HTMLElement | null;
            const selectedMemoryIds = readSelectedMemoryIds(root);
            const showMemories =
              livePlan.ok &&
              memoriesEligibleForCheck({ actor, trained: livePlan.trained }) &&
              unusedMemories.length > 0;
            if (memoryGroup) memoryGroup.hidden = !showMemories;
            if (!showMemories) {
              root.querySelectorAll('input[name="memoryId"]').forEach((el) => {
                (el as HTMLInputElement).checked = false;
              });
            }
            const memoryFree = showMemories ? selectedMemoryIds.length : 0;
            if (memorySummary) {
              memorySummary.textContent =
                memoryFree > 0
                  ? formatMemoriesChatLine(
                      unusedMemories
                        .filter((m) => selectedMemoryIds.includes(m.id))
                        .map((m) => ({ title: m.title })),
                    )
                  : '';
            }
            if (successEl) {
              const paidBit =
                livePlan.ok && livePlan.paidRaises > 0
                  ? `${livePlan.paidRaises} Paid`
                  : '';
              const freeBit = memoryFree > 0 ? `${memoryFree} Free (Memories)` : '';
              const bits = [paidBit, freeBit].filter(Boolean).join(' + ');
              successEl.textContent = livePlan.ok
                ? bits
                  ? `On success: ${bits} Raise effect${
                      livePlan.paidRaises + memoryFree === 1 ? '' : 's'
                    }`
                  : 'No Paid Raises declared'
                : '';
            }
            if (subEl) {
              subEl.textContent = livePlan.ok
                ? npcSit
                  ? `${livePlan.skillName} · Rank ${livePlan.rank} · Pool ${livePlan.numDice}k${livePlan.keepDice} · MR ${livePlan.masteryRank}`
                  : `${livePlan.skillName} · Rank ${livePlan.rank} · ${cap(
                      livePlan.attributeKey,
                    )} ${livePlan.attributeValue} · MR ${livePlan.masteryRank}`
                : '';
            }

            const challengeCheck = root.querySelector(
              '.ms-sc-challenge-check',
            ) as HTMLInputElement | null;
            const challengeHint = root.querySelector('.ms-sc-challenge-hint') as HTMLElement | null;
            const challengeExpect = root.querySelector(
              '.ms-sc-challenge-expect',
            ) as HTMLElement | null;
            const challengeProgress = root.querySelector(
              '.ms-sc-challenge-progress',
            ) as HTMLElement | null;
            const activeCh = readActiveChallenge();
            if (challengeProgress) {
              challengeProgress.textContent = formatActiveChallengeLine(activeCh);
            }
            const contribOn = !!challengeCheck?.checked;
            if (challengeHint) challengeHint.hidden = !contribOn;
            if (challengeExpect) {
              if (contribOn && livePlan.ok) {
                challengeExpect.hidden = false;
                const expect = expectedChallengeSuccesses(livePlan.paidRaises, memoryFree);
                const toward = livePlan.paidRaises + memoryFree;
                challengeExpect.textContent = masteryLocalize(
                  'MASTERY.df2026.skillCheck.challengeExpect',
                  `On Final TN success: ${expect} Challenge Success${expect === 1 ? '' : 'es'} (Raises toward progress: ${toward}).`,
                );
              } else {
                challengeExpect.hidden = true;
                challengeExpect.textContent = '';
              }
            }
            const gmStart = root.querySelector('.ms-sc-challenge-gm-start') as HTMLElement | null;
            const gmClear = root.querySelector('.ms-sc-challenge-gm-clear') as HTMLElement | null;
            if (gmStart) gmStart.hidden = !!activeCh;
            if (gmClear) gmClear.hidden = !activeCh;
            const targetCustom = root.querySelector(
              '.ms-sc-challenge-target-custom',
            ) as HTMLElement | null;
            const targetSel = root.querySelector(
              '.ms-sc-challenge-target',
            ) as HTMLSelectElement | null;
            if (targetCustom && targetSel) {
              targetCustom.style.display = targetSel.value === 'custom' ? '' : 'none';
            }

            const rollBtn = root
              .closest('.window-app')
              ?.querySelector('.dialog-button.roll') as HTMLButtonElement | null;
            if (rollBtn) {
              rollBtn.disabled = !livePlan.ok;
              rollBtn.innerHTML = livePlan.ok
                ? `<i class="fas fa-dice-d8"></i> ${masteryLocalize(
                    'MASTERY.df2026.skillCheck.roll',
                    'Roll',
                  )} · ${livePlan.numDice}k${livePlan.keepDice} vs TN ${livePlan.finalTn}`
                : `<i class="fas fa-dice-d8"></i> ${masteryLocalize(
                    'MASTERY.df2026.skillCheck.roll',
                    'Roll',
                  )}`;
            }

            const customInput = root.querySelector('.ms-sc-base-custom') as HTMLElement | null;
            const baseSel = root.querySelector('select.ms-sc-base') as HTMLSelectElement | null;
            if (customInput && baseSel) {
              customInput.style.display = baseSel.value === 'custom' ? '' : 'none';
            }
          };

          root.querySelectorAll('input, select').forEach((el) => {
            el.addEventListener('input', refresh);
            el.addEventListener('change', refresh);
          });

          const startBtn = root.querySelector('.ms-sc-challenge-start') as HTMLButtonElement | null;
          startBtn?.addEventListener('click', async (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const objective = String(
              (root.querySelector('.ms-sc-challenge-objective') as HTMLInputElement | null)?.value ||
                '',
            ).trim();
            const sel = (
              root.querySelector('.ms-sc-challenge-target') as HTMLSelectElement | null
            )?.value;
            let target = 2;
            if (sel === 'custom') {
              target = Math.max(
                1,
                Math.floor(
                  Number(
                    (root.querySelector('.ms-sc-challenge-target-custom') as HTMLInputElement | null)
                      ?.value,
                  ) || 0,
                ),
              );
            } else {
              target = Math.max(1, Math.floor(Number(sel) || 2));
            }
            const res = await startActiveChallenge({ objective, target });
            if (!res.ok) {
              (globalThis as any).ui?.notifications?.warn?.(res.error || 'Could not start Challenge.');
              return;
            }
            (globalThis as any).ui?.notifications?.info?.(
              `Challenge started: ${res.state?.objective} (${res.state?.target} Successes).`,
            );
            refresh();
          });

          const clearBtn = root.querySelector('.ms-sc-challenge-clear') as HTMLButtonElement | null;
          clearBtn?.addEventListener('click', async (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const res = await clearActiveChallenge();
            if (!res.ok) {
              (globalThis as any).ui?.notifications?.warn?.(res.error || 'Could not clear Challenge.');
              return;
            }
            const check = root.querySelector('.ms-sc-challenge-check') as HTMLInputElement | null;
            if (check) check.checked = false;
            (globalThis as any).ui?.notifications?.info?.('Active Challenge cleared.');
            refresh();
          });

          refresh();
        },
        close: () => done(null),
      },
      {
        width: 560,
        height: 'auto',
        classes: ['mastery-system', 'mastery-roll-dialog', 'ms-skill-check-dialog'],
      },
    ).render(true);
  });
}
