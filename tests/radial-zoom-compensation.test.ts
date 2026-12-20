import { describe, expect, it } from 'vitest';
import { radialMenuZoomCompensation } from '../src/radial-menu/types.js';

describe('radialMenuZoomCompensation', () => {
  it('is 1 at default zoom', () => {
    expect(radialMenuZoomCompensation(1)).toBe(1);
  });

  it('enlarges when zoomed out', () => {
    expect(radialMenuZoomCompensation(0.5)).toBeGreaterThan(1);
    expect(radialMenuZoomCompensation(0.25)).toBeGreaterThan(radialMenuZoomCompensation(0.5));
    expect(radialMenuZoomCompensation(0.05)).toBeLessThanOrEqual(2.4);
  });

  it('slightly shrinks when zoomed in', () => {
    expect(radialMenuZoomCompensation(2)).toBeLessThan(1);
    expect(radialMenuZoomCompensation(2)).toBeGreaterThanOrEqual(0.85);
  });
});
