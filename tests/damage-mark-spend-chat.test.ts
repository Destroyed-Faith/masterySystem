import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const damageSrc = readFileSync(resolve('src/dice/damage-dialog.ts'), 'utf8');

describe('Mark spend on the damage dialog', () => {
  it('asks for Spend Mark before the Damage Roll and defaults to all', () => {
    expect(damageSrc).toContain('Spend Mark (0–');
    expect(damageSrc).toContain('mark-spend-input');
    expect(damageSrc).toContain('value="${markMax}"');
    expect(damageSrc).toContain('markSpend');
    expect(damageSrc).not.toContain('computeMarkFloorBonus');
  });
});
