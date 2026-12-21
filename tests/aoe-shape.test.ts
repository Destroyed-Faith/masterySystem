import { describe, expect, it } from 'vitest';
import {
  aoeShapeBudget,
  aoeShapeMaxSteps,
  buildAoeShapeKeys,
  defaultBlockWidth,
  hexCircleCellCount,
  normalizeAoeShapeSpec,
  validateAoeShape,
  type AoeLattice,
  type AoeLatticeCell,
  type AoeShapeContext,
} from '../src/utils/aoe-shape';

const SIZE = 100;
const DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

/** Axial pointy-top hex lattice around (0,0) out to `maxSteps`. */
function hexLattice(maxSteps: number): AoeLattice {
  const cells = new Map<string, AoeLatticeCell>();
  for (let q = -maxSteps; q <= maxSteps; q++) {
    for (let r = -maxSteps; r <= maxSteps; r++) {
      const s = -q - r;
      const steps = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
      if (steps > maxSteps) continue;
      cells.set(`${q},${r}`, {
        key: `${q},${r}`,
        x: SIZE * (q + r / 2),
        y: SIZE * ((r * Math.sqrt(3)) / 2),
        steps,
      });
    }
  }
  return {
    anchorKey: '0,0',
    anchor: { x: 0, y: 0 },
    cells,
    neighbors: (key) => {
      const [q, r] = key.split(',').map(Number);
      return DIRS.map(([dq, dr]) => `${q + dq},${r + dr}`);
    },
    cellSize: SIZE,
    laneSpacing: SIZE * 0.866,
  };
}

function ctx(radius: number, selfAnchored: boolean, direction = { x: 1, y: 0 }): AoeShapeContext {
  return { lattice: hexLattice(aoeShapeMaxSteps(radius)), radiusSteps: radius, selfAnchored, direction };
}

describe('AoE shape budget', () => {
  it('equals the cells of the printed circle (hex formula)', () => {
    for (const r of [1, 2, 3, 6, 8]) {
      const c = ctx(r, false);
      expect(aoeShapeBudget(c.lattice, r)).toBe(hexCircleCellCount(r));
    }
    expect(hexCircleCellCount(8)).toBe(217);
  });

  it('caps the reach at 4 × radius', () => {
    expect(aoeShapeMaxSteps(3)).toBe(12);
    expect(aoeShapeMaxSteps(8)).toBe(32);
  });
});

describe('AoE shapes stay legal', () => {
  const angles = Array.from({ length: 24 }, (_, i) => (i * Math.PI * 2) / 24);

  it('circle is exactly the printed circle', () => {
    const c = ctx(3, false);
    const keys = buildAoeShapeKeys({ kind: 'circle' }, c);
    expect(keys.length).toBe(37);
    expect(validateAoeShape(keys, c).ok).toBe(true);
  });

  for (const selfAnchored of [false, true]) {
    it(`line width 1 is connected, anchored and within budget in every direction (self=${selfAnchored})`, () => {
      for (const a of angles) {
        const c = ctx(3, selfAnchored, { x: Math.cos(a), y: Math.sin(a) });
        const keys = buildAoeShapeKeys({ kind: 'line', width: 1 }, c);
        const v = validateAoeShape(keys, c);
        expect(v.problems).toEqual([]);
        // A single-file line is limited by reach, not by the budget.
        expect(keys.length).toBeLessThanOrEqual(v.budget);
        expect(keys.length).toBeGreaterThanOrEqual(10);
      }
    });

    it(`wide lines and blocks are legal and use the whole budget (self=${selfAnchored})`, () => {
      for (const a of angles) {
        const c = ctx(4, selfAnchored, { x: Math.cos(a), y: Math.sin(a) });
        for (const spec of [
          { kind: 'line' as const, width: 5 },
          { kind: 'block' as const },
        ]) {
          const keys = buildAoeShapeKeys(spec, c);
          const v = validateAoeShape(keys, c);
          expect(v.problems).toEqual([]);
          expect(keys.length).toBe(v.budget);
        }
        // Width 3 is reach-limited (3 rows × 16 cells), never over budget.
        const narrow = buildAoeShapeKeys({ kind: 'line', width: 3 }, c);
        const nv = validateAoeShape(narrow, c);
        expect(nv.problems).toEqual([]);
        expect(narrow.length).toBeGreaterThanOrEqual(40);
      }
    });

    it(`rings are legal for every inner distance (self=${selfAnchored})`, () => {
      const c0 = ctx(3, selfAnchored);
      for (let inner = 1; inner <= aoeShapeMaxSteps(3); inner++) {
        for (const a of angles.slice(0, 6)) {
          const c = { ...c0, direction: { x: Math.cos(a), y: Math.sin(a) } };
          const keys = buildAoeShapeKeys({ kind: 'ring', innerSteps: inner }, c);
          const v = validateAoeShape(keys, c, 'ring');
          expect(v.count).toBeLessThanOrEqual(v.budget);
          expect(v.problems).toEqual([]);
        }
      }
    });
  }

  it('a ring at distance 1 around the caster is legal', () => {
    const c = ctx(2, true);
    const keys = buildAoeShapeKeys({ kind: 'ring', innerSteps: 1 }, c);
    expect(validateAoeShape(keys, c, 'ring').ok).toBe(true);
    expect(keys).not.toContain('0,0');
  });

  it('line width 1 at radius 8 reaches 32 cells (4 × radius)', () => {
    const c = ctx(8, true);
    const keys = buildAoeShapeKeys({ kind: 'line', width: 1 }, c);
    expect(keys.length).toBe(32);
  });
});

describe('free painting validation', () => {
  it('flags over budget, too far, gaps and a missing anchor', () => {
    const c = ctx(1, false); // budget 7, max 4 steps
    expect(validateAoeShape(['0,0', '1,0', '2,0'], c).ok).toBe(true);
    expect(validateAoeShape(['0,0', '2,0'], c).problems).toContain('disconnected');
    expect(validateAoeShape(['1,0', '2,0'], c).problems).toContain('not-anchored');
    expect(validateAoeShape(['0,0', '1,0', '2,0', '3,0', '4,0', '5,0'], c).problems).toContain('too-far');
    const eight = ['0,0', '1,0', '2,0', '3,0', '0,1', '0,2', '0,3', '-1,0'];
    expect(validateAoeShape(eight, c).problems).toContain('over-budget');
    expect(validateAoeShape([], c).problems).toContain('empty');
  });

  it('self-anchored areas must touch the caster', () => {
    const c = ctx(2, true);
    expect(validateAoeShape(['1,0', '2,0'], c).ok).toBe(true);
    expect(validateAoeShape(['2,0', '3,0'], c).problems).toContain('not-anchored');
  });
});

describe('spec normalisation', () => {
  it('defaults to circle and odd widths', () => {
    expect(normalizeAoeShapeSpec(null)).toEqual({ kind: 'circle' });
    expect(normalizeAoeShapeSpec({ kind: 'line', width: 2 }).width).toBe(3);
    expect(normalizeAoeShapeSpec({ kind: 'nonsense' }).kind).toBe('circle');
    expect(defaultBlockWidth(37) % 2).toBe(1);
  });
});

describe('square grids', () => {
  function squareLattice(maxSteps: number): AoeLattice {
    const cells = new Map<string, AoeLatticeCell>();
    for (let i = -maxSteps; i <= maxSteps; i++) {
      for (let j = -maxSteps; j <= maxSteps; j++) {
        cells.set(`${i},${j}`, { key: `${i},${j}`, x: j * SIZE, y: i * SIZE, steps: Math.max(Math.abs(i), Math.abs(j)) });
      }
    }
    return {
      anchorKey: '0,0',
      anchor: { x: 0, y: 0 },
      cells,
      neighbors: (key) => {
        const [i, j] = key.split(',').map(Number);
        const out: string[] = [];
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) if (di || dj) out.push(`${i + di},${j + dj}`);
        return out;
      },
      cellSize: SIZE,
      laneSpacing: SIZE,
    };
  }

  it('lines, blocks and rings stay legal', () => {
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI * 2) / 16;
      const c: AoeShapeContext = {
        lattice: squareLattice(aoeShapeMaxSteps(3)),
        radiusSteps: 3,
        selfAnchored: k % 2 === 0,
        direction: { x: Math.cos(a), y: Math.sin(a) },
      };
      for (const spec of [{ kind: 'line' as const, width: 1 }, { kind: 'block' as const }, { kind: 'ring' as const, innerSteps: 2 }]) {
        const keys = buildAoeShapeKeys(spec, c);
        const v = validateAoeShape(keys, c, spec.kind);
        expect(v.problems).toEqual([]);
      }
    }
  });
});
