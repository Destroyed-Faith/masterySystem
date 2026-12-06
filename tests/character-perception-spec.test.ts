import { describe, expect, it } from 'vitest';
import {
  CHARACTER_PERCEPTION_SPEC_ID,
  ensureCharacterHasPerceptionSpec,
  isCharacterPerceptionSpec,
  specializationIdentityKey,
  stripCharacterPerceptionSpec,
  validateSpecializationList,
  type SpecializationRecord,
} from '../src/rules/index.js';

const paidSpecs = (): SpecializationRecord[] =>
  ['Lockpicking', 'Athletics', 'Persuasion', 'Alchemy'].map((name, i) => {
    const field = (['finesse', 'physical', 'social', 'science-craft'] as const)[i]!;
    return {
      id: specializationIdentityKey(name, field),
      name,
      field,
      scope: `${name} scope.`,
      rank: 2,
    };
  });

describe('Character Perception Spec retired (Detection Check)', () => {
  it('does not seed Perception when missing', () => {
    const first = ensureCharacterHasPerceptionSpec({ specializations: paidSpecs() });
    expect(first.changed).toBe(false);
    expect(first.specializations).toHaveLength(4);
    expect(first.specializations.find((s) => isCharacterPerceptionSpec(s))).toBeUndefined();
  });

  it('stripCharacterPerceptionSpec removes legacy Perception rows', () => {
    const specs = [
      ...paidSpecs(),
      {
        id: CHARACTER_PERCEPTION_SPEC_ID,
        name: 'Perception',
        field: 'perception' as const,
        scope: 'Notice, search, and read the scene',
        rank: 4,
        xpInvested: 14,
      },
    ];
    const out = stripCharacterPerceptionSpec({ specializations: specs });
    expect(out.changed).toBe(true);
    expect(out.specializations).toHaveLength(4);
    expect(out.specializations.find((s) => isCharacterPerceptionSpec(s))).toBeUndefined();
  });

  it('starting budget is exactly four Professions (no Perception slot)', () => {
    const four = paidSpecs();
    expect(validateSpecializationList(four, { requireStartingBudget: true }).ok).toBe(true);

    const withPerception = [
      ...four,
      {
        id: CHARACTER_PERCEPTION_SPEC_ID,
        name: 'Perception',
        field: 'perception' as const,
        scope: 'Notice, search, and read the scene',
        rank: 2,
      },
    ];
    // Perception is ignored by paidSpecializations, so four paid Specs still pass.
    expect(validateSpecializationList(withPerception, { requireStartingBudget: true }).ok).toBe(
      true,
    );
  });
});
