import { describe, expect, it } from 'vitest';
import { getWeapon } from '../src/utils/weapons.js';

describe('mundane weapon catalog (Homebrewery)', () => {
  it('lists Whip as 2d8 with Finesse and Reach', () => {
    const whip = getWeapon('Whip');
    expect(whip).toBeTruthy();
    expect(whip!.weaponDamage).toBe('2d8');
    expect(whip!.hands).toBe(1);
    expect(whip!.innateAbilities).toEqual(['Finesse', 'Reach (+1 m)']);
  });
});
