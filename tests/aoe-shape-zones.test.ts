import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createPersistentZone, creatureInsideZone, spellZonesEntered } from '../src/combat/spell-zones';

const base = {
  id: 'z1',
  name: 'Blight Zone',
  creatorId: 'a1',
  specialKey: 'blight',
  specialRank: 3,
  centerX: 0,
  centerY: 0,
  radiusMeters: 2,
};

describe('Persistent Zones with an AoE shape', () => {
  it('keeps the old circle object when no cells are given', () => {
    const z = createPersistentZone(base);
    expect('cells' in z).toBe(false);
    expect('regionId' in z).toBe(false);
  });

  it('uses the covered cells when a cell lookup is available', () => {
    const z = createPersistentZone({ ...base, cells: ['5,5', '5,6'], regionId: 'r1' });
    const keyAt = (x: number, y: number) => `${Math.floor(y / 100)},${Math.floor(x / 100)}`;
    const far = () => 99; // outside the printed circle
    expect(creatureInsideZone(z, 650, 550, far, keyAt)).toBe(true);
    expect(creatureInsideZone(z, 50, 50, () => 0, keyAt)).toBe(false);
    // Without a lookup (other scene) the printed circle still applies.
    expect(creatureInsideZone(z, 50, 50, () => 0)).toBe(true);
    const hits = spellZonesEntered([z], {
      x: 650,
      y: 550,
      roundKey: 'c:1',
      creatureId: 'b',
      distanceMeters: far,
      cellKeyAt: keyAt,
    });
    expect(hits.map((h) => h.zoneId)).toEqual(['z1']);
  });
});

describe('AoE shape picker wiring', () => {
  it('every Radius AoE entry point offers the picker', () => {
    const util = readFileSync('src/utility-targeting.ts', 'utf8');
    expect(util).toMatch(/aoeShapePickerEnabled\(\)[\s\S]{0,120}startShapedUtilityRadiusMode/);
    expect(util).toContain('cells: state.shapeCells ?? null');
    const sel = readFileSync('src/token-action-selector.ts', 'utf8');
    expect(sel).toMatch(/aoeShapePickerEnabled\(\)[\s\S]{0,900}runAoeShapePicker\(/);
    expect(readFileSync('src/module.ts', 'utf8')).toContain('registerAoeShapeSettings();');
  });
});
