import { describe, expect, it } from 'vitest';
import {
  MS_KEEP_ROTATION,
  disableMovementAutoRotate,
  stripMovementRotation,
} from '../src/combat/token-auto-rotate';

describe('disableMovementAutoRotate', () => {
  it('sets autoRotate false on the movement operation', () => {
    const movement = { autoRotate: true, showRuler: true };
    disableMovementAutoRotate(movement);
    expect(movement.autoRotate).toBe(false);
    expect(movement.showRuler).toBe(true);
  });

  it('ignores nullish movement', () => {
    expect(() => disableMovementAutoRotate(null)).not.toThrow();
    expect(() => disableMovementAutoRotate(undefined)).not.toThrow();
  });
});

describe('stripMovementRotation', () => {
  it('drops rotation that rides along with a move', () => {
    const changes: Record<string, unknown> = { x: 100, y: 200, rotation: 90 };
    expect(stripMovementRotation(changes, {})).toBe(true);
    expect(changes).toEqual({ x: 100, y: 200 });
  });

  it('keeps rotation-only updates (manual rotate)', () => {
    const changes: Record<string, unknown> = { rotation: 45 };
    expect(stripMovementRotation(changes, {})).toBe(false);
    expect(changes.rotation).toBe(45);
  });

  it('keeps rotation when the caller asks for it', () => {
    const changes: Record<string, unknown> = { x: 1, rotation: 180 };
    expect(stripMovementRotation(changes, { [MS_KEEP_ROTATION]: true })).toBe(false);
    expect(changes.rotation).toBe(180);
  });
});
