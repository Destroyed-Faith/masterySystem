import { describe, expect, it } from 'vitest';
import { clampMarkSpend, markBonusDice } from '../src/dice/mark-floor';

describe('Mark spend adds dice', () => {
  it('each spent point adds one d8', () => {
    expect(markBonusDice(5)).toBe(5);
    expect(markBonusDice(0)).toBe(0);
    expect(7 + markBonusDice(5)).toBe(12);
    expect(10 + markBonusDice(5)).toBe(15);
  });

  it('clamps the spend to the Mark present before the hit', () => {
    expect(clampMarkSpend(12, 5)).toBe(5);
    expect(clampMarkSpend(12, 20)).toBe(12);
    expect(clampMarkSpend(12, -1)).toBe(0);
    expect(12 - clampMarkSpend(12, 5)).toBe(7);
  });
});
