/**
 * Regelwerk 2026-12-21: Initiative Boost and Initiative Exchange happen only in
 * the first Round. Later Rounds go straight to Stone assignment and every score
 * returns to the combat maximum (the score left after the first Round's exchange).
 */
import { describe, expect, it } from 'vitest';
import {
  emptyPreparationPhase,
  initiativeExchangeRound,
  preparationStep,
  reconcilePreparationPhase,
} from '../src/stones/preparation-phase.js';
import { convertInitiativeToColorlessPreview } from '../src/stones/colorless-stones.js';

describe('Initiative Exchange only in the first Round', () => {
  it('Round 0/1 allows Boost and Exchange; Round 2+ does not', () => {
    expect(initiativeExchangeRound(0)).toBe(true);
    expect(initiativeExchangeRound(1)).toBe(true);
    expect(initiativeExchangeRound(2)).toBe(false);
    expect(initiativeExchangeRound(5)).toBe(false);
  });

  it('first Round walks Boost → Exchange → assignment', () => {
    const s = reconcilePreparationPhase(emptyPreparationPhase('c1', 1), { laterRound: false });
    expect(preparationStep(s)).toBe('boost');
  });

  it('later Rounds skip Boost and Exchange and open the assignment', () => {
    const s = reconcilePreparationPhase(emptyPreparationPhase('c1', 3), { laterRound: true });
    expect(s.boost).toBe('skipped');
    expect(s.exchange).toBe('done');
    expect(s.exchangeStones).toBe(0);
    expect(preparationStep(s)).toBe('assignment');
  });

  it('a confirmed assignment stays locked in later Rounds', () => {
    const s = reconcilePreparationPhase(emptyPreparationPhase('c1', 3), {
      laterRound: true,
      assignmentConfirmed: true,
    });
    expect(preparationStep(s)).toBe('locked');
  });

  it('the score left after the exchange is the combat maximum (Kael: 24 → 16 at MR 2)', () => {
    const p = convertInitiativeToColorlessPreview(24, 1, 2);
    expect(p.initiativeCost).toBe(8);
    expect(p.remainingInitiative).toBe(16);
  });
});
