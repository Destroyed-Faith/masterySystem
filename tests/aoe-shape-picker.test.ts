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

function body(): HTMLElement {
  return document.querySelector('.mastery-aoe-shape-panel') as HTMLElement;
}
function clickPanel(selector: string) {
  (body().querySelector(selector) as HTMLElement).click();
}

describe('AoE shape picker flow', () => {
  it('Self AoE circle: one click confirms and covers the printed circle', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: { id: 'p1', name: 'Burst' } as any, radiusSteps: 3, rangeMeters: 0 });
    expect(body().textContent).toContain('37 / 37');
    fire('pointerdown', { x: 0, y: 0 });
    const r = (await p) as AoeShapePickResult;
    expect(r.keys.length).toBe(37);
    expect(r.tokenIds.sort()).toEqual(['e1', 'e3']);
  });

  it('Self AoE line: aims with the mouse and reaches 4 × radius', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: { id: 'p2', name: 'Beam' } as any, radiusSteps: 2, rangeMeters: 0 });
    clickPanel('[data-kind="line"]');
    fire('pointermove', { x: 900, y: 0 });
    fire('pointerdown', { x: 900, y: 0 });
    const r = (await p) as AoeShapePickResult;
    expect(r.spec.kind).toBe('line');
    expect(r.keys.length).toBe(8); // reach 4 × 2, budget 19
    expect(r.tokenIds.sort()).toEqual(['e1', 'e2']);
    // The choice is remembered for this power.
    expect(Object.values(settings.aoeShapeLastUsed ?? {})[0]).toMatchObject({ kind: 'line', width: 1 });
  });

  it('Ranged AoE: the placed point must be in range; circle places on first click', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: { id: 'p3', name: 'Blast' } as any, radiusSteps: 1, rangeMeters: 4 });
    fire('pointermove', { x: 1000, y: 0 }); // 10 steps away: out of range
    fire('pointerdown', { x: 1000, y: 0 });
    fire('pointermove', center({ i: 0, j: 3 }));
    fire('pointerdown', center({ i: 0, j: 3 }));
    const r = (await p) as AoeShapePickResult;
    expect(r.keys.length).toBe(7);
    expect(r.tokenIds).toEqual(['e1']);
  });

  it('Free painting: invalid gaps block confirmation, Enter confirms a valid area', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: { id: 'p4', name: 'Paint' } as any, radiusSteps: 1, rangeMeters: 0 });
    clickPanel('[data-kind="free"]');
    clickPanel('[data-act="free-clear"]');
    fire('pointerdown', center({ i: 0, j: 1 }));
    fire('pointerup', center({ i: 0, j: 1 }));
    fire('pointerdown', center({ i: 0, j: 3 }));
    fire('pointerup', center({ i: 0, j: 3 }));
    expect(body().textContent).toContain('zusammenhängen');
    expect((body().querySelector('[data-act="confirm"]') as HTMLButtonElement).disabled).toBe(true);
    fire('pointerdown', center({ i: 0, j: 2 }));
    fire('pointerup', center({ i: 0, j: 2 }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    const r = (await p) as AoeShapePickResult;
    expect(r.keys.sort()).toEqual(['0,1', '0,2', '0,3']);
    expect(r.tokenIds).toEqual(['e1']);
  });

  it('Escape cancels and cleans up', async () => {
    const p = runAoeShapePicker({ casterToken: tokens[0], option: { id: 'p5', name: 'X' } as any, radiusSteps: 2, rangeMeters: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(await p).toBeNull();
    expect(body()).toBeNull();
    expect((handlers.pointerdown ?? []).length).toBe(0);
  });

  it('Artifact lock set by the GM forces the shape for players', async () => {
    const item: any = {
      type: 'artifact',
      isOwner: true,
      flags: {},
      update: async (data: any) => {
        for (const [k, v] of Object.entries(data)) {
          const key = k.split('.').pop()!;
          item.flags['mastery-system'] ??= { aoeShapeLocks: {} };
          item.flags['mastery-system'].aoeShapeLocks ??= {};
          if (key.startsWith('-=')) delete item.flags['mastery-system'].aoeShapeLocks[key.slice(2)];
          else item.flags['mastery-system'].aoeShapeLocks[key] = v;
        }
      },
    };
    const option = { id: 'art-1', name: 'Moonlight', item } as any;
    const p = runAoeShapePicker({ casterToken: tokens[0], option, radiusSteps: 2, rangeMeters: 0 });
    clickPanel('[data-kind="line"]');
    const lockBox = body().querySelector('[data-act="lock"]') as HTMLInputElement;
    lockBox.click();
    expect((body().querySelector('[data-act="lock"]') as HTMLInputElement).checked).toBe(true);
    fire('pointermove', { x: 900, y: 0 });
    fire('pointerdown', { x: 900, y: 0 });
    await p;
    await new Promise((r) => setTimeout(r, 0));
    expect(item.flags['mastery-system'].aoeShapeLocks['art-1']).toMatchObject({ kind: 'line', setBy: 'gm' });

    (globalThis as any).game.user.isGM = false;
    const p2 = runAoeShapePicker({ casterToken: tokens[0], option, radiusSteps: 2, rangeMeters: 0 });
    expect((body().querySelector('[data-kind="circle"]') as HTMLButtonElement).disabled).toBe(true);
    fire('pointermove', { x: 900, y: 0 });
    fire('pointerdown', { x: 900, y: 0 });
    const r2 = (await p2) as AoeShapePickResult;
    expect(r2.spec.kind).toBe('line');
  });
});
