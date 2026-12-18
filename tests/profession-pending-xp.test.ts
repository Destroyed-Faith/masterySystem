import { describe, expect, it } from 'vitest';
import {
  calculateProfessionPendingNetCost,
  getProfessionPaidFloor,
  professionRankChangeCost,
} from '../src/progression/progression-hub-actions';
import { memoryTitleFromText } from '../src/rules/memories';

const starting = (rank: number, xpInvested?: number) => ({
  id: 'smith',
  name: 'Blacksmith',
  scope: 'Forge work',
  rank,
  startingSlot: true,
  ...(xpInvested === undefined ? {} : { xpInvested }),
});

describe('Profession pending XP', () => {
  it('uses the 4 / 4 / 6 / 8 / 10 / 12 / 14 / 16 ladder for raises', () => {
    expect(professionRankChangeCost(starting(2), 2, 4)).toBe(14);
    expect(professionRankChangeCost(starting(4), 4, 6)).toBe(22);
  });

  it('refunds only XP-paid Ranks, never the free starting Rank 2', () => {
    const spec = starting(4, 14);
    expect(getProfessionPaidFloor(spec)).toBe(2);
    expect(professionRankChangeCost(spec, 4, 3)).toBe(-8);
    expect(professionRankChangeCost(spec, 4, 1)).toBe(-14);
    expect(getProfessionPaidFloor(starting(2, 0))).toBe(2);
  });

  it('sums signed pending changes per Profession', () => {
    const actor = {
      system: {
        specializations: [
          starting(4, 14),
          { id: 'alch', name: 'Alchemist', scope: 'Potions', rank: 1, xpInvested: 4 },
        ],
      },
    };
    expect(calculateProfessionPendingNetCost(actor, { smith: -1, alch: 2 })).toBe(-8 + 4 + 6);
  });
});

describe('memoryTitleFromText', () => {
  it('uses the first non-empty line, shortened', () => {
    expect(memoryTitleFromText('\n  The burning house\nWe lost everything.')).toBe('The burning house');
    expect(memoryTitleFromText('')).toBe('Untitled Memory');
    expect(memoryTitleFromText('x'.repeat(80)).length).toBe(48);
  });
});
