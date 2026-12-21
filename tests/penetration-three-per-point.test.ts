/**
 * Regelwerk 2026-12-21: Penetration(X) ignores 3 Armor per point. A Weapon Special
 * Raise turns it on at printed rank + MR first (Penetration(4) at MR 2 → 6 → 18 Armor).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PENETRATION_ARMOR_PER_POINT, penetrationArmorIgnored } from '../src/utils/weapon-specials.js';
import { getEffectById } from '../src/utils/special-effects.js';

describe('Penetration ignores 3 Armor per point', () => {
  it('multiplies the Penetration total by 3', () => {
    expect(PENETRATION_ARMOR_PER_POINT).toBe(3);
    expect(penetrationArmorIgnored(0)).toBe(0);
    expect(penetrationArmorIgnored(4)).toBe(12);
    expect(penetrationArmorIgnored(4 + 2)).toBe(18); // Weapon Special Raise at MR 2
    expect(penetrationArmorIgnored(-3)).toBe(0);
  });

  it('special reference and rulebook say 3 Armor per point', () => {
    expect(String(getEffectById('penetration')?.description)).toMatch(/3 Armor per point/);
    const rules = readFileSync(join(__dirname, '..', 'Destroyed_Faith_Regelwerk_Homebrewery.txt'), 'utf8');
    expect(rules).toMatch(/3 × Weapon Penetration/);
    expect(rules).toMatch(/Penetration\(6\), which ignores \*\*18 Armor\*\*/);
  });
});
