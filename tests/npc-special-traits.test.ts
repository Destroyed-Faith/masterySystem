import { describe, expect, it } from 'vitest';
import {
  applyNpcTraitToIncomingSpecial,
  formatNpcSpecialTraitsLine,
  parseNpcSpecialTraitsText,
  readNpcSpecialTraits,
} from '../src/rules/npc-special-traits.js';

describe('NPC Special traits', () => {
  it('parses Resistance, Immunity, Recovery lines', () => {
    const traits = parseNpcSpecialTraitsText(
      'Resistance: Slow(2)\nImmunity: Blight\nRecovery: Lacerate(2)',
    );
    expect(traits).toEqual([
      { type: 'resistance', special: 'Slow', value: 2 },
      { type: 'immunity', special: 'Blight' },
      { type: 'recovery', special: 'Lacerate', value: 2 },
    ]);
    expect(formatNpcSpecialTraitsLine(traits)).toBe(
      'Resistance: Slow(2) · Immunity: Blight · Recovery: Lacerate(2)',
    );
  });

  it('Resistance reduces Slow(3) to Slow(1); Immunity blocks Blight', () => {
    const actor = {
      type: 'npc',
      system: {
        npcSpecialTraits: [
          { type: 'resistance', special: 'Slow', value: 2 },
          { type: 'immunity', special: 'Blight' },
        ],
      },
    };
    expect(readNpcSpecialTraits(actor.system)).toHaveLength(2);
    const slow = applyNpcTraitToIncomingSpecial({
      actor,
      specialName: 'Slow',
      value: 3,
    });
    expect(slow.value).toBe(1);
    expect(slow.resistanceApplied).toBe(2);

    const blight = applyNpcTraitToIncomingSpecial({
      actor,
      specialName: 'Blight',
      value: 4,
    });
    expect(blight.blockedByImmunity).toBe(true);
    expect(blight.value).toBeNull();
  });

  it('does not apply traits to player characters', () => {
    const actor = {
      type: 'character',
      system: {
        npcSpecialTraits: [{ type: 'immunity', special: 'Slow' }],
      },
    };
    const result = applyNpcTraitToIncomingSpecial({
      actor,
      specialName: 'Slow',
      value: 3,
    });
    expect(result.value).toBe(3);
    expect(result.blockedByImmunity).toBe(false);
  });
});
