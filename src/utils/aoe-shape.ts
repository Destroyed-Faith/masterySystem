/**
 * AoE Shape rule (pure geometry, no Foundry globals).
 *
 * Rulebook "AoE Shape": a Radius AoE covers as many map cells as its printed
 * circle. The user may arrange that budget as a Circle (default), a Line or a
 * Block, a Ring around the anchor, or a freely painted area. Every cell must
 * be connected, the area must start at its anchor, and no cell may lie farther
 * than 4 × the printed radius from the anchor.
 *
 * The Foundry adapter builds an {@link AoeLattice} (all cells within the
 * maximum distance of the anchor, with BFS step counts and pixel centres);
 * everything here works on that lattice only, so it is testable without a canvas.
 */

export type AoeShapeKind = 'circle' | 'line' | 'block' | 'ring' | 'free';

export const AOE_SHAPE_KINDS: readonly AoeShapeKind[] = ['circle', 'line', 'block', 'ring', 'free'];

/** No cell may lie farther than this multiple of the printed radius from the anchor. */
export const AOE_SHAPE_REACH_MULTIPLIER = 4;

export interface AoePoint {
  x: number;
  y: number;
}

export interface AoeLatticeCell extends AoePoint {
  key: string;
  /** Adjacency steps from the anchor cell (anchor = 0). */
  steps: number;
}

export interface AoeLattice {
  anchorKey: string;
  anchor: AoePoint;
  /** Every cell within {@link aoeShapeMaxSteps} of the anchor. */
  cells: Map<string, AoeLatticeCell>;
  /** Adjacent cell keys (may include keys outside the lattice; they are ignored). */
  neighbors: (key: string) => string[];
  /** Pixel distance between the centres of two adjacent cells. */
  cellSize: number;
  /** Pixel distance between two parallel rows of cells (hex ≈ 0.866 × cellSize). */
  laneSpacing: number;
  /** Hex map (6 neighbours) — free patterns rotate in 60° steps, squares in 90°. */
  hex?: boolean;
  /** Angle (radians) of the neighbour direction closest to east: pointy hex 0, flat hex ±30°. */
  orientation?: number;
}

export interface AoeShapeSpec {
  kind: AoeShapeKind;
  /** Line / Block: number of parallel rows (odd, ≥ 1). */
  width?: number;
  /** Ring: distance of the innermost ring from the anchor (≥ 1). */
  innerSteps?: number;
  /** Free: painted cell keys (already on this lattice). */
  freeKeys?: string[];
  /**
   * Free: pattern designed on the sheet, axial hex coordinates "q,r" relative to
   * the anchor with the aim pointing east. Placed by rotating it to the aim.
   */
  freeAxial?: string[];
}

export interface AoeShapeContext {
  lattice: AoeLattice;
  /** Printed radius in map steps. */
  radiusSteps: number;
  /** Melee / Self AoE: the anchor is the caster's own cell. */
  selfAnchored: boolean;
  /** Aim for Line, Block and partial Rings (any length; null → east). */
  direction?: AoePoint | null;
}

export type AoeShapeProblem = 'empty' | 'over-budget' | 'too-far' | 'disconnected' | 'not-anchored';

export interface AoeShapeValidation {
  ok: boolean;
  count: number;
  budget: number;
  problems: AoeShapeProblem[];
}

export function aoeShapeMaxSteps(radiusSteps: number): number {
  const r = Math.max(0, Math.floor(Number(radiusSteps) || 0));
  return r * AOE_SHAPE_REACH_MULTIPLIER;
}

/** Number of cells the printed circle covers (anchor cell included). */
export function aoeShapeBudget(lattice: AoeLattice, radiusSteps: number): number {
  const r = Math.max(0, Math.floor(Number(radiusSteps) || 0));
  let n = 0;
  for (const cell of lattice.cells.values()) if (cell.steps <= r) n++;
  return n;
}

/** Hex-map budget formula (1 + 3R(R+1)) — reference value for rules text and tests. */
export function hexCircleCellCount(radiusSteps: number): number {
  const r = Math.max(0, Math.floor(Number(radiusSteps) || 0));
  return 1 + 3 * r * (r + 1);
}

export function isAoeShapeKind(value: unknown): value is AoeShapeKind {
  return typeof value === 'string' && (AOE_SHAPE_KINDS as readonly string[]).includes(value);
}

/** Clamp a lane count to an odd number ≥ 1. */
export function normalizeAoeShapeWidth(width: unknown): number {
  let w = Math.max(1, Math.floor(Number(width) || 1));
  if (w % 2 === 0) w += 1;
  return w;
}

/** Odd lane count closest to a square of `budget` cells. */
export function defaultBlockWidth(budget: number): number {
  const side = Math.max(1, Math.round(Math.sqrt(Math.max(1, budget))));
  return normalizeAoeShapeWidth(side % 2 === 0 ? side - 1 : side);
}

export function defaultRingInnerSteps(radiusSteps: number): number {
  return Math.max(1, Math.floor(Number(radiusSteps) || 0));
}

export function normalizeAoeShapeSpec(raw: unknown): AoeShapeSpec {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const kind = isAoeShapeKind(src.kind) ? src.kind : 'circle';
  const spec: AoeShapeSpec = { kind };
  if (src.width !== undefined) spec.width = normalizeAoeShapeWidth(src.width);
  if (src.innerSteps !== undefined) spec.innerSteps = Math.max(1, Math.floor(Number(src.innerSteps) || 1));
  if (Array.isArray(src.freeKeys)) spec.freeKeys = src.freeKeys.map(String);
  if (Array.isArray(src.freeAxial)) spec.freeAxial = src.freeAxial.map(String);
  return spec;
}

function unit(v: AoePoint | null | undefined): AoePoint {
  const x = Number(v?.x) || 0;
  const y = Number(v?.y) || 0;
  const m = Math.hypot(x, y);
  if (!(m > 1e-9)) return { x: 1, y: 0 };
  return { x: x / m, y: y / m };
}

/** Nearest-cell lookup with a coarse bucket hash (fast enough for pointermove). */
function nearestCellFinder(lattice: AoeLattice): (p: AoePoint) => AoeLatticeCell | null {
  const size = lattice.cellSize > 0 ? lattice.cellSize : 1;
  const buckets = new Map<string, AoeLatticeCell[]>();
  for (const cell of lattice.cells.values()) {
    const k = `${Math.floor(cell.x / size)}|${Math.floor(cell.y / size)}`;
    const list = buckets.get(k);
    if (list) list.push(cell);
    else buckets.set(k, [cell]);
  }
  return (p: AoePoint) => {
    const bx = Math.floor(p.x / size);
    const by = Math.floor(p.y / size);
    let best: AoeLatticeCell | null = null;
    let bestD = Infinity;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = buckets.get(`${bx + dx}|${by + dy}`);
        if (!list) continue;
        for (const cell of list) {
          const d = (cell.x - p.x) ** 2 + (cell.y - p.y) ** 2;
          if (d < bestD) {
            bestD = d;
            best = cell;
          }
        }
      }
    }
    if (!best) return null;
    // Outside the lattice (beyond max distance): the nearest cell is far away.
    return Math.sqrt(bestD) <= size * 0.75 ? best : null;
  };
}

function circleKeys(lattice: AoeLattice, radiusSteps: number): string[] {
  const r = Math.max(0, Math.floor(Number(radiusSteps) || 0));
  const out: AoeLatticeCell[] = [];
  for (const cell of lattice.cells.values()) if (cell.steps <= r) out.push(cell);
  out.sort((a, b) => a.steps - b.steps);
  return out.map((c) => c.key);
}

/**
 * Line (rows start at the anchor) or Block (centred on a placed anchor; in
 * front of the caster for Self AoE). Rows are sampled along the aim and filled
 * row by row until the budget is spent or the maximum distance is reached.
 */
function rectangleKeys(
  ctx: AoeShapeContext,
  width: number,
  centered: boolean,
  budget: number,
  maxSteps: number,
): string[] {
  const { lattice, selfAnchored } = ctx;
  const dir = unit(ctx.direction ?? null);
  const perp = { x: -dir.y, y: dir.x };
  const lanesHalf = (normalizeAoeShapeWidth(width) - 1) / 2;
  const lanes: number[] = [0];
  for (let j = 1; j <= lanesHalf; j++) lanes.push(j, -j);
  const nearest = nearestCellFinder(lattice);
  const step = Math.max(1e-6, lattice.cellSize * 0.25);
  const tMax = (maxSteps + 1.5) * lattice.cellSize;
  const ts: number[] = [];
  if (centered) {
    ts.push(0);
    for (let t = step; t <= tMax; t += step) ts.push(t, -t);
  } else {
    for (let t = 0; t <= tMax; t += step) ts.push(t);
  }
  const chosen: string[] = [];
  const seen = new Set<string>();
  if (selfAnchored) seen.add(lattice.anchorKey); // the caster's own cell is never part of a Line/Block
  for (const t of ts) {
    for (const lane of lanes) {
      const p = {
        x: lattice.anchor.x + dir.x * t + perp.x * lane * lattice.laneSpacing,
        y: lattice.anchor.y + dir.y * t + perp.y * lane * lattice.laneSpacing,
      };
      const cell = nearest(p);
      if (!cell || seen.has(cell.key)) continue;
      seen.add(cell.key);
      if (cell.steps > maxSteps) continue;
      chosen.push(cell.key);
      if (chosen.length >= budget) return chosen;
    }
  }
  return chosen;
}

/** Complete rings outward from `innerSteps`; the last ring is cut to an arc facing the aim. */
function ringKeys(ctx: AoeShapeContext, innerSteps: number, budget: number, maxSteps: number): string[] {
  const { lattice } = ctx;
  const dir = unit(ctx.direction ?? null);
  const inner = Math.min(Math.max(1, Math.floor(innerSteps) || 1), Math.max(1, maxSteps));
  const byRing = new Map<number, AoeLatticeCell[]>();
  for (const cell of lattice.cells.values()) {
    if (cell.steps < inner || cell.steps > maxSteps) continue;
    const list = byRing.get(cell.steps);
    if (list) list.push(cell);
    else byRing.set(cell.steps, [cell]);
  }
  const chosen: string[] = [];
  for (let d = inner; d <= maxSteps && chosen.length < budget; d++) {
    const ring = byRing.get(d) ?? [];
    if (!ring.length) continue;
    const left = budget - chosen.length;
    if (ring.length <= left) {
      for (const c of ring) chosen.push(c.key);
      continue;
    }
    const scored = ring
      .map((c) => {
        const v = unit({ x: c.x - lattice.anchor.x, y: c.y - lattice.anchor.y });
        return { c, score: -(v.x * dir.x + v.y * dir.y) };
      })
      .sort((a, b) => a.score - b.score);
    for (let i = 0; i < left; i++) chosen.push(scored[i].c.key);
    break;
  }
  return chosen;
}

/** Cell keys covered by `spec` at the lattice anchor (never more than the budget, except Free). */
export function buildAoeShapeKeys(spec: AoeShapeSpec, ctx: AoeShapeContext): string[] {
  const budget = aoeShapeBudget(ctx.lattice, ctx.radiusSteps);
  const maxSteps = aoeShapeMaxSteps(ctx.radiusSteps);
  switch (spec.kind) {
    case 'line':
      return rectangleKeys(ctx, spec.width ?? 1, false, budget, maxSteps);
    case 'block':
      return rectangleKeys(ctx, spec.width ?? defaultBlockWidth(budget), !ctx.selfAnchored, budget, maxSteps);
    case 'ring':
      return ringKeys(ctx, spec.innerSteps ?? defaultRingInnerSteps(ctx.radiusSteps), budget, maxSteps);
    case 'free': {
      if (spec.freeAxial) return placeFreeAxial(spec.freeAxial, ctx);
      const out: string[] = [];
      const seen = new Set<string>();
      for (const key of spec.freeKeys ?? []) {
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(key);
      }
      return out;
    }
    case 'circle':
    default:
      return circleKeys(ctx.lattice, ctx.radiusSteps);
  }
}

/** Pointy-top axial (q, r) → centre offset in units of the neighbour distance. */
export function axialToUnitPoint(q: number, r: number): AoePoint {
  return { x: q + r / 2, y: (r * Math.sqrt(3)) / 2 };
}

export function axialDistance(q: number, r: number): number {
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(-q - r));
}

const AXIAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

/**
 * Reference hex lattice for the sheet editor: axial keys "q,r", pointy-top,
 * anchor "0,0", aim pointing east.
 */
export function axialHexLattice(maxSteps: number, size = 1): AoeLattice {
  const m = Math.max(0, Math.floor(maxSteps));
  const cells = new Map<string, AoeLatticeCell>();
  for (let q = -m; q <= m; q++) {
    for (let r = -m; r <= m; r++) {
      const steps = axialDistance(q, r);
      if (steps > m) continue;
      const p = axialToUnitPoint(q, r);
      cells.set(`${q},${r}`, { key: `${q},${r}`, x: p.x * size, y: p.y * size, steps });
    }
  }
  return {
    anchorKey: '0,0',
    anchor: { x: 0, y: 0 },
    cells,
    neighbors: (key) => {
      const [q, r] = key.split(',').map(Number);
      return AXIAL_DIRS.map(([dq, dr]) => `${q + dq},${r + dr}`);
    },
    cellSize: size,
    laneSpacing: size * 0.866,
    hex: true,
    orientation: 0,
  };
}

/** Place a sheet-designed free pattern on the lattice, turned towards the aim. */
function placeFreeAxial(axial: readonly string[], ctx: AoeShapeContext): string[] {
  const { lattice } = ctx;
  const base = Number(lattice.orientation) || 0;
  const step = lattice.hex === false ? Math.PI / 2 : Math.PI / 3;
  const d = ctx.direction;
  const aim = d && Math.hypot(d.x, d.y) > 1e-9 ? Math.atan2(d.y, d.x) : base;
  const rot = base + Math.round((aim - base) / step) * step;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const nearest = nearestCellFinder(lattice);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const a of axial) {
    const [q, r] = String(a).split(',').map(Number);
    if (!Number.isFinite(q) || !Number.isFinite(r)) continue;
    const u = axialToUnitPoint(q, r);
    const p = {
      x: lattice.anchor.x + (u.x * cos - u.y * sin) * lattice.cellSize,
      y: lattice.anchor.y + (u.x * sin + u.y * cos) * lattice.cellSize,
    };
    const cell = nearest(p);
    // Off the lattice (beyond 4 × radius): keep a marker so validation reports it.
    const key = cell ? cell.key : `off:${a}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function connected(keys: readonly string[], lattice: AoeLattice): boolean {
  if (keys.length <= 1) return true;
  const set = new Set(keys);
  const seen = new Set<string>([keys[0]]);
  const queue = [keys[0]];
  while (queue.length) {
    const k = queue.shift()!;
    for (const n of lattice.neighbors(k)) {
      if (!set.has(n) || seen.has(n)) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  return seen.size === set.size;
}

/** Check a finished area against the AoE Shape rule. */
export function validateAoeShape(
  keys: readonly string[],
  ctx: AoeShapeContext,
  kind: AoeShapeKind = 'free',
): AoeShapeValidation {
  const { lattice } = ctx;
  const budget = aoeShapeBudget(lattice, ctx.radiusSteps);
  const maxSteps = aoeShapeMaxSteps(ctx.radiusSteps);
  const unique = Array.from(new Set(keys));
  const problems: AoeShapeProblem[] = [];
  if (!unique.length) problems.push('empty');
  if (unique.length > budget) problems.push('over-budget');
  if (unique.some((k) => {
    const cell = lattice.cells.get(k);
    return !cell || cell.steps > maxSteps;
  })) problems.push('too-far');
  if (unique.length && !connected(unique, lattice)) problems.push('disconnected');
  // A Ring is centred on its anchor instead of containing it.
  if (unique.length && kind !== 'ring') {
    const anchored = ctx.selfAnchored
      ? unique.some((k) => (lattice.cells.get(k)?.steps ?? Infinity) <= 1)
      : unique.includes(lattice.anchorKey);
    if (!anchored) problems.push('not-anchored');
  }
  return { ok: problems.length === 0, count: unique.length, budget, problems };
}

export const AOE_SHAPE_PROBLEM_TEXT_DE: Record<AoeShapeProblem, string> = {
  empty: 'Keine Felder gewählt.',
  'over-budget': 'Mehr Felder als der Kreis der Power hat.',
  'too-far': 'Ein Feld liegt weiter als 4 × Radius vom Ausgangspunkt entfernt.',
  disconnected: 'Die Felder müssen zusammenhängen.',
  'not-anchored': 'Die Fläche muss am Ausgangspunkt beginnen.',
};

export const AOE_SHAPE_LABEL_DE: Record<AoeShapeKind, string> = {
  circle: 'Kreis',
  line: 'Linie',
  block: 'Block',
  ring: 'Ring',
  free: 'Frei',
};
