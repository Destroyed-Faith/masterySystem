import { describe, expect, it } from 'vitest';
import {
  isCharacterPerceptionSpec,
  listDetectionSkillRefs,
  paidSpecializations,
  planSkillCheckDraft,
  specializationIdentityKey,
  type SkillCheckDraft,
  type SpecializationRecord,
} from '../src/rules/index.js';
import { buildDf2026ReviewPlan, buildDf2026ReviewUpdate } from '../src/migrations/df-2026-migration-review-plan.js';

const paidSpecs = (): SpecializationRecord[] =>
  ['Lockpicking', 'Athletics', 'Stealth', 'Persuasion'].map((name, i) => {
    const field = (['finesse', 'physical', 'finesse', 'social'] as const)[i]!;
    return {
      id: specializationIdentityKey(name, field),
      name,
      field,
      scope: `${name} scope.`,
      rank: 2,
    };
  });

function actorSystem(over: Record<string, unknown> = {}) {
  return {
    mastery: { rank: 2 },
    attributes: {
      might: { value: 2 },
      agility: { value: 2 },
      vitality: { value: 2 },
      intellect: { value: 6 },
      resolve: { value: 5 },
      influence: { value: 2 },
      wits: { value: 8 },
    },
    specializations: paidSpecs(),
    progression: { rulesSchemaVersion: '2026.10.23' },
    ...over,
  };
}

function detectionDraft(
  attributeKey: string,
  skill: SkillCheckDraft['skill'] = { kind: 'untrained' },
): SkillCheckDraft {
  return {
    actorId: 'a1',
    paidRaises: 0,
    skill,
    attributeKey,
    baseTn: 8,
    detectionCheck: true,
    taskDescription: 'Notice the ambush',
    source: {
      kind: 'sheet-verbal',
      gmVerified: false,
      taskDescription: 'Notice the ambush',
      attributeKey,
      baseTn: 8,
      skill,
    },
  };
}

describe('Detection Check (retired free Perception)', () => {
  it('lists actor Professions plus Untrained for Detection', () => {
    const refs = listDetectionSkillRefs(actorSystem());
    expect(refs.some((r) => r.kind === 'untrained')).toBe(true);
    expect(refs.filter((r) => r.kind === 'specialization')).toHaveLength(4);
  });

  it('allows any Attribute on an untrained Detection Check', () => {
    const system = actorSystem();
    for (const focus of ['wits', 'intellect', 'resolve', 'might'] as const) {
      const plan = planSkillCheckDraft({ draft: detectionDraft(focus), system });
      expect(plan.ok).toBe(true);
      expect(plan.attributeKey).toBe(focus);
      expect(plan.numDice).toBe(system.attributes[focus].value);
      expect(plan.keepDice).toBe(2);
      expect(plan.rank).toBe(0);
    }
  });

  it('uses Profession Advantage when a Profession is chosen', () => {
    const system = actorSystem();
    const stealth = paidSpecs().find((s) => s.name === 'Stealth')!;
    const plan = planSkillCheckDraft({
      draft: detectionDraft('wits', { kind: 'specialization', id: stealth.id }),
      system,
    });
    expect(plan.ok).toBe(true);
    expect(plan.skillName).toBe('Stealth');
    expect(plan.rank).toBe(2);
    expect(plan.skillAdvantageRerollMax).toBeGreaterThan(0);
  });
});

describe('DF 2026 migration review: Perception does not consume a Spec slot', () => {
  it('exposes paid Specs without requiring Perception', () => {
    const actor = {
      id: 'hero',
      name: 'Hero',
      type: 'character',
      system: actorSystem(),
      getFlag: () => undefined,
    };
    const plan = buildDf2026ReviewPlan(actor);
    expect(plan.currentSpecializations.every((s) => !isCharacterPerceptionSpec(s))).toBe(true);
  });

  it('saves four paid Professions without re-attaching Perception', () => {
    const actor = {
      id: 'hero',
      name: 'Hero',
      type: 'character',
      system: {
        ...actorSystem({ specializations: [] }),
        attributes: actorSystem().attributes,
        mastery: { rank: 2 },
      },
      getFlag: () => undefined,
    };
    const four = paidSpecs();
    const result = buildDf2026ReviewUpdate(actor, {
      specializations: four,
      echoImprints: [],
    });
    expect(result.ok).toBe(true);
    expect(paidSpecializations(result.specializations!)).toHaveLength(4);
    expect(result.specializations!.find((s) => isCharacterPerceptionSpec(s))).toBeUndefined();
  });
});
