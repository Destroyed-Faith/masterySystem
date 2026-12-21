// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cancelAoeShapePicker, runAoeShapePicker, type AoeShapePickResult } from '../src/aoe-shape/aoe-shape-picker';

/** Pointy-top axial hex grid: offset {i: r, j: q}; neighbour centres 100 px apart. */
const S = 100;
const H = (S * Math.sqrt(3)) / 2;
const AX = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];
function center(o: { i: number; j: number }) {
  return { x: S * (o.j + o.i / 2), y: H * o.i };
}
function offsetOf(p: { x: number; y: number }) {
  const r = p.y / H;
  const q = p.x / S - r / 2;
  let rq = Math.round(q);
  let rr = Math.round(r);
  const rs = Math.round(-q - r);
  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const ds = Math.abs(rs - (-q - r));
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return { i: rr, j: rq };
}

type Handler = (ev: any) => void;
let handlers: Record<string, Handler[]>;
let tokens: any[];
let settings: Record<string, any>;

function tok(id: string, o: { i: number; j: number }, extra: any = {}) {
  const c = center(o);
  return {
    id,
    center: c,
    alpha: 1,
    actor: { id: `actor-${id}`, system: {}, items: [] },
    document: { getOccupiedGridSpaceOffsets: () => [o] },
    ...extra,
  };
}

function fire(type: string, at: { x: number; y: number }, button = 0) {
  const ev = { button, getLocalPosition: () => at };
  for (const h of handlers[type] ?? []) h(ev);
}

beforeEach(() => {
  handlers = {};
  settings = {};
  const caster = tok('caster', { i: 0, j: 0 });
  tokens = [caster, tok('e1', { i: 0, j: 3 }), tok('e2', { i: 0, j: 6 }), tok('e3', { i: 3, j: -3 })];
  (globalThis as any).CONST = { GRID_TYPES: { GRIDLESS: 0, HEXODDR: 2 } };
  (globalThis as any).PIXI = {
    Graphics: class {
      parent: any = null;
      clear() {}
      lineStyle() {}
      moveTo() {}
      lineTo() {}
      destroy() {}
    },
  };
  (globalThis as any).game = {
    user: { isGM: true },
    settings: {
      get: (_s: string, k: string) => settings[k] ?? (k === 'aoeShapePicker' ? true : {}),
      set: async (_s: string, k: string, v: any) => {
        settings[k] = v;
      },
    },
    combat: null,
  };
  (globalThis as any).ui = { notifications: { warn() {}, info() {} } };
  (globalThis as any).canvas = {
    grid: {
      type: 2,
      size: S,
      isHexagonal: true,
      getOffset: (p: any) => offsetOf(p),
      getCenterPoint: (p: any) => (p.i !== undefined ? center(p) : center(offsetOf(p))),
      getAdjacentOffsets: (o: any) => AX.map(([dq, dr]) => ({ i: o.i + dr, j: o.j + dq })),
      offsetToCube: (o: any) => ({ q: o.j, r: o.i, s: -o.i - o.j }),
      cubeToOffset: (c: any) => ({ i: c.r, j: c.q }),
      getTopLeftPoint: (o: any) => center(o),
    },
    interface: { grid: { addHighlightLayer() {}, clearHighlightLayer() {}, highlightPosition() {} } },
    stage: {
      on: (t: string, h: Handler) => (handlers[t] ??= []).push(h),
      off: (t: string, h: Handler) => (handlers[t] = (handlers[t] ?? []).filter((x) => x !== h)),
    },
    tokens: { placeables: tokens, get: (id: string) => tokens.find((t) => t.id === id) },
    scene: { id: 's1' },
  };
});

afterEach(() => {
  cancelAoeShapePicker();
  document.body.innerHTML = '';
});

function powerOption(id: string, shape: any) {
  return { id, name: id, item: { type: 'power', flags: shape ? { 'mastery-system': { aoeShape: shape } } : {} } } as any;
}

describe('AoE placement uses the shape stored with the Power', () => {
  it('Self circle (default) resolves at once, no clicks', async () => {
    const r = (await runAoeShapePicker({ casterToken: tokens[0], option: powerOption('p1', null), radiusSteps: 3, rangeMeters: 0 })) as AoeShapePickResult;
    expect(r.keys.length).toBe(37);
    expect(r.tokenIds.sort()).toEqual(['e1', 'e3']);
    expect((handlers.pointerdown ?? []).length).toBe(0);
  });

  it('Self line: aimed with the mouse, reaches 4 × radius', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: powerOption('p2', { kind: 'line', width: 1 }), radiusSteps: 2, rangeMeters: 0 });
    fire('pointermove', { x: 900, y: 0 });
    fire('pointerdown', { x: 900, y: 0 });
    const r = (await p) as AoeShapePickResult;
    expect(r.spec.kind).toBe('line');
    expect(r.keys.length).toBe(8);
    expect(r.tokenIds.sort()).toEqual(['e1', 'e2']);
  });

  it('Ranged: placed on a point in range; out of range is refused', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: powerOption('p3', null), radiusSteps: 1, rangeMeters: 4 });
    fire('pointermove', { x: 1000, y: 0 });
    fire('pointerdown', { x: 1000, y: 0 });
    fire('pointermove', center({ i: 0, j: 3 }));
    fire('pointerdown', center({ i: 0, j: 3 }));
    const r = (await p) as AoeShapePickResult;
    expect(r.keys.length).toBe(7);
    expect(r.tokenIds).toEqual(['e1']);
  });

  it('Free pattern from the sheet turns with the aim (60° steps)', async () => {
    // Designed pointing east: three cells in a row in front of the caster.
    const shape = { kind: 'free', freeAxial: ['1,0', '2,0', '3,0'] };
    const p = runAoeShapePicker({ casterToken: tokens[0], option: powerOption('p4', shape), radiusSteps: 1, rangeMeters: 0 });
    fire('pointermove', { x: 600, y: 0 });
    fire('pointerdown', { x: 600, y: 0 });
    const r = (await p) as AoeShapePickResult;
    expect(r.keys.sort()).toEqual(['0,1', '0,2', '0,3']);
    expect(r.tokenIds).toEqual(['e1']);
    // Aim west → the pattern flips to the other side.
    const p2 = runAoeShapePicker({ casterToken: tokens[0], option: powerOption('p4', shape), radiusSteps: 1, rangeMeters: 0 });
    fire('pointermove', { x: -600, y: 0 });
    fire('pointerdown', { x: -600, y: 0 });
    expect(((await p2) as AoeShapePickResult).keys.sort()).toEqual(['0,-1', '0,-2', '0,-3']);
  });

  it('A stored shape that no longer fits falls back to the circle', async () => {
    const big = { kind: 'free', freeAxial: ['1,0', '2,0', '3,0', '4,0', '5,0', '6,0', '7,0', '8,0'] };
    const r = (await runAoeShapePicker({ casterToken: tokens[0], option: powerOption('p5', big), radiusSteps: 1, rangeMeters: 0 })) as AoeShapePickResult;
    expect(r.spec.kind).toBe('circle');
    expect(r.keys.length).toBe(7);
  });

  it('Escape cancels an aimed shape and cleans up', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: powerOption('p6', { kind: 'block' }), radiusSteps: 2, rangeMeters: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(await p).toBeNull();
    expect((handlers.pointerdown ?? []).length).toBe(0);
  });

  it('Artifact rows read the shape fixed on the artifact item', async () => {
    const item = { type: 'artifact', flags: { 'mastery-system': { aoeShapeLocks: { 'art-1': { kind: 'line', width: 1, setBy: 'gm' } } } } };
    const p = runAoeShapePicker({ casterToken: tokens[0], option: { id: 'art-1', name: 'Moon', item } as any, radiusSteps: 2, rangeMeters: 0 });
    fire('pointermove', { x: 900, y: 0 });
    fire('pointerdown', { x: 900, y: 0 });
    expect(((await p) as AoeShapePickResult).spec.kind).toBe('line');
  });
});
