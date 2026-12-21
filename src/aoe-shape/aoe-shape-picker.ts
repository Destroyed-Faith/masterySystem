/**
 * AoE Shape placement (Foundry adapter for src/utils/aoe-shape.ts).
 *
 * The shape (Circle, Line, Block, Ring, Free) is chosen on the character sheet
 * per Power (see aoe-shape-editor.ts). At use the AoE is only placed and aimed
 * in that shape; the existing AoE pipeline then resolves the covered creatures.
 */

import type { RadialCombatOption } from '../radial-menu/types.js';
import {
  AOE_SHAPE_KINDS,
  AOE_SHAPE_LABEL_DE,
  AOE_SHAPE_PROBLEM_TEXT_DE,
  aoeShapeMaxSteps,
  axialHexLattice,
  buildAoeShapeKeys,
  normalizeAoeShapeWidth,
  validateAoeShape,
  type AoeLattice,
  type AoeLatticeCell,
  type AoePoint,
  type AoeShapeContext,
  type AoeShapeKind,
  type AoeShapeSpec,
  type AoeShapeValidation,
} from '../utils/aoe-shape.js';
import { clearHexHighlight, highlightGridOffsets } from '../utils/hex-highlighting.js';
import { eventWorldPoint, resolveOverlayContainer, snapWorldCenter } from '../utils/grid-snap.js';
import { isWithinMasteryPowerRange } from '../utils/grid-range.js';
import { tokenIsExcludedAsTarget } from '../combat/defeated-token.js';

const SCOPE = 'mastery-system';
const SETTING_ENABLED = 'aoeShapePicker';
const LOCK_FLAG = 'aoeShapeLocks';
const POWER_FLAG = 'aoeShape';
const HIGHLIGHT_LAYER = 'mastery-aoe-shape';

type IJ = { i: number; j: number };

/** Shape stored with a Power on the sheet (free pattern in axial "q,r", aim = east). */
export interface StoredAoeShape {
  kind: AoeShapeKind;
  width?: number;
  innerSteps?: number;
  freeAxial?: string[];
  /** Artifact rows: who fixed it (the GM's choice can only be changed by the GM). */
  setBy?: 'gm' | 'player';
}

export interface AoeShapePickResult {
  anchor: AoePoint;
  keys: string[];
  offsets: IJ[];
  /** Tokens (other than the caster) with any occupied cell inside the area. */
  tokenIds: string[];
  spec: AoeShapeSpec;
}

export interface AoeShapePickParams {
  casterToken: any;
  option: RadialCombatOption;
  /** Printed (boosted) radius in map steps. */
  radiusSteps: number;
  /** Placement range in stat metres; 0 = Self / Melee AoE anchored on the caster. */
  rangeMeters: number;
  color?: number;
}

/* -------------------------------------------- */
/*  Settings                                    */
/* -------------------------------------------- */

export function registerAoeShapeSettings(): void {
  const g = globalThis as any;
  if (!g.game?.settings?.register) return;
  try {
    g.game.settings.register(SCOPE, SETTING_ENABLED, {
      name: 'AoE-Formen',
      hint:
        'Radius-AoEs nutzen die im Charakterbogen bei der Power gespeicherte Form (Kreis, Linie, Block, Ring, Frei). Aus: immer Kreis wie bisher.',
      scope: 'client',
      config: true,
      type: Boolean,
      default: true,
    });
  } catch (err) {
    console.warn('Mastery System | AoE shape settings register failed', err);
  }
}

function gridIsUsable(): boolean {
  const grid: any = (globalThis as any).canvas?.grid;
  return !!grid && grid.type !== (globalThis as any).CONST?.GRID_TYPES?.GRIDLESS && typeof grid.getAdjacentOffsets === 'function';
}

/** Picker applies: setting on and a hex/square grid on the scene. */
export function aoeShapePickerEnabled(): boolean {
  let on = true;
  try {
    on = (globalThis as any).game?.settings?.get?.(SCOPE, SETTING_ENABLED) !== false;
  } catch {
    on = true;
  }
  return on && gridIsUsable();
}

/* -------------------------------------------- */
/*  Grid helpers                                */
/* -------------------------------------------- */

const keyOf = (o: IJ) => `${o.i},${o.j}`;
function parseKey(key: string): IJ {
  const [i, j] = key.split(',').map(Number);
  return { i, j };
}
function readOffset(raw: any): IJ | null {
  if (!raw) return null;
  if (raw.offset && raw.offset !== raw) return readOffset(raw.offset);
  if (raw.i !== undefined && raw.j !== undefined) return { i: Number(raw.i), j: Number(raw.j) };
  return null;
}
function grid(): any {
  return (globalThis as any).canvas?.grid;
}
function adjacent(o: IJ): IJ[] {
  return ((grid()?.getAdjacentOffsets?.(o) ?? []) as any[]).map(readOffset).filter((n): n is IJ => !!n);
}
function centerOf(o: IJ): AoePoint | null {
  const c = grid()?.getCenterPoint?.(o);
  return c && Number.isFinite(c.x) && Number.isFinite(c.y) ? { x: c.x, y: c.y } : null;
}

/** All cells within `maxSteps` of the anchor cell, with BFS steps and pixel centres. */
export function buildFoundryAoeLattice(anchorPoint: AoePoint, maxSteps: number): AoeLattice | null {
  const g = grid();
  if (!gridIsUsable()) return null;
  const start = readOffset(g.getOffset(anchorPoint));
  if (!start) return null;
  const startCenter = centerOf(start) ?? anchorPoint;
  const cells = new Map<string, AoeLatticeCell>();
  cells.set(keyOf(start), { key: keyOf(start), x: startCenter.x, y: startCenter.y, steps: 0 });
  let frontier: IJ[] = [start];
  for (let step = 1; step <= maxSteps && frontier.length; step++) {
    const next: IJ[] = [];
    for (const o of frontier) {
      for (const n of adjacent(o)) {
        const k = keyOf(n);
        if (cells.has(k)) continue;
        const c = centerOf(n);
        if (!c) continue;
        cells.set(k, { key: k, x: c.x, y: c.y, steps: step });
        next.push(n);
      }
    }
    frontier = next;
  }
  const near = adjacent(start)
    .map(centerOf)
    .filter((c): c is AoePoint => !!c)
    .map((c) => Math.hypot(c.x - startCenter.x, c.y - startCenter.y))
    .filter((d) => d > 0);
  const cellSize = near.length ? Math.min(...near) : Number(g.size) || 100;
  const hex = !!g.isHexagonal;
  // Neighbour direction closest to east (pointy hex 0°, flat hex ±30°, square 0°).
  let orientation = 0;
  let best = Infinity;
  for (const n of adjacent(start)) {
    const c = centerOf(n);
    if (!c) continue;
    const a = Math.atan2(c.y - startCenter.y, c.x - startCenter.x);
    if (Math.abs(a) < best) {
      best = Math.abs(a);
      orientation = a;
    }
  }
  return {
    anchorKey: keyOf(start),
    anchor: startCenter,
    cells,
    neighbors: (key) => adjacent(parseKey(key)).map(keyOf),
    cellSize,
    laneSpacing: hex ? cellSize * 0.866 : cellSize,
    hex,
    orientation,
  };
}

function tokenCellKeys(token: any): string[] {
  try {
    const occ = token?.document?.getOccupiedGridSpaceOffsets?.();
    if (Array.isArray(occ) && occ.length) {
      return occ.map(readOffset).filter((o): o is IJ => !!o).map(keyOf);
    }
  } catch {
    /* fall back to centre */
  }
  const o = readOffset(grid()?.getOffset?.(token?.center));
  return o ? [keyOf(o)] : [];
}

/** Every token (except the caster and excluded ones) with an occupied cell in `keys`. */
export function tokenIdsInAoeCells(keys: Iterable<string>, casterTokenId?: string | null): string[] {
  const set = new Set(keys);
  const out: string[] = [];
  for (const token of (globalThis as any).canvas?.tokens?.placeables ?? []) {
    if (!token?.id || token.id === casterTokenId) continue;
    if (tokenIsExcludedAsTarget(token)) continue;
    if (tokenCellKeys(token).some((k) => set.has(k))) out.push(String(token.id));
  }
  return out;
}

/** Cell key under a canvas point (for zone membership). */
export function aoeCellKeyAt(x: number, y: number): string | null {
  const o = readOffset(grid()?.getOffset?.({ x, y }));
  return o ? keyOf(o) : null;
}

/* -------------------------------------------- */
/*  Shape stored with the Power                 */
/* -------------------------------------------- */

export function aoeShapeOptionKey(option: RadialCombatOption): string {
  return String(option?.id || option?.item?.id || option?.name || 'aoe').replace(/[^A-Za-z0-9_-]/g, '_');
}

export function isArtifactAoeOption(option: RadialCombatOption): boolean {
  return (
    option?.item?.type === 'artifact' ||
    option?.artifactRowLevel != null ||
    !!option?.artifactPowerTemplateId ||
    !!option?.artifactFunctionId
  );
}

export function normalizeStoredAoeShape(raw: unknown): StoredAoeShape | null {
  const src = (raw && typeof raw === 'object' ? raw : null) as Record<string, any> | null;
  if (!src || !AOE_SHAPE_KINDS.includes(src.kind)) return null;
  const out: StoredAoeShape = { kind: src.kind };
  if (src.width !== undefined) out.width = normalizeAoeShapeWidth(src.width);
  if (src.innerSteps !== undefined) out.innerSteps = Math.max(1, Math.floor(Number(src.innerSteps) || 1));
  if (Array.isArray(src.freeAxial)) out.freeAxial = src.freeAxial.map(String);
  if (src.setBy === 'gm' || src.setBy === 'player') out.setBy = src.setBy;
  return out;
}

/** Shape configured on the sheet for this option (Power item flag / Artifact row lock). */
export function readConfiguredAoeShape(option: RadialCombatOption): StoredAoeShape | null {
  const item = option?.item;
  if (!item) return null;
  const flags = item.flags?.[SCOPE] ?? {};
  if (isArtifactAoeOption(option)) {
    return normalizeStoredAoeShape(flags?.[LOCK_FLAG]?.[aoeShapeOptionKey(option)]);
  }
  return normalizeStoredAoeShape(flags?.[POWER_FLAG]);
}

export function storedToSpec(stored: StoredAoeShape | null): AoeShapeSpec {
  if (!stored) return { kind: 'circle' };
  const spec: AoeShapeSpec = { kind: stored.kind };
  if (stored.width !== undefined) spec.width = stored.width;
  if (stored.innerSteps !== undefined) spec.innerSteps = stored.innerSteps;
  if (stored.kind === 'free') spec.freeAxial = [...(stored.freeAxial ?? [])];
  return spec;
}

/** Check a stored shape against a radius on the reference hex lattice. */
export function validateStoredAoeShape(
  stored: StoredAoeShape | null,
  radiusSteps: number,
  selfAnchored: boolean,
): AoeShapeValidation {
  const lattice = axialHexLattice(aoeShapeMaxSteps(radiusSteps));
  const ctx: AoeShapeContext = { lattice, radiusSteps, selfAnchored, direction: { x: 1, y: 0 } };
  const spec = storedToSpec(stored);
  return validateAoeShape(buildAoeShapeKeys(spec, ctx), ctx, spec.kind);
}

/* -------------------------------------------- */
/*  Placement at use (no shape choice here)     */
/* -------------------------------------------- */

let activeCancel: (() => void) | null = null;

export function isAoeShapePickerActive(): boolean {
  return activeCancel !== null;
}

export function cancelAoeShapePicker(): void {
  activeCancel?.();
}

/**
 * Place the AoE in the shape stored with the Power. Self/Melee Circles resolve
 * at once; other Self shapes are aimed with the mouse; Ranged shapes are placed
 * on a point in range (aimed away from the caster).
 */
export function runAoeShapePicker(params: AoeShapePickParams): Promise<AoeShapePickResult | null> {
  cancelAoeShapePicker();
  const { casterToken, option } = params;
  const radiusSteps = Math.max(0, Math.floor(params.radiusSteps) || 0);
  const maxSteps = aoeShapeMaxSteps(radiusSteps);
  const selfAnchored = !(params.rangeMeters > 0);
  const color = params.color ?? 0xff8833;
  const canvasRef: any = (globalThis as any).canvas;
  const notify = (globalThis as any).ui?.notifications;

  let stored = readConfiguredAoeShape(option);
  if (stored && stored.kind !== 'circle') {
    const v = validateStoredAoeShape(stored, radiusSteps, selfAnchored);
    if (!v.ok) {
      notify?.warn?.(
        `${String(option.name || 'AoE')}: gespeicherte Form passt nicht (${v.problems
          .map((p) => AOE_SHAPE_PROBLEM_TEXT_DE[p])
          .join(' ')}) – Kreis wird verwendet.`,
      );
      stored = null;
    }
  }
  const spec = storedToSpec(stored);

  let lattice: AoeLattice | null = null;
  let direction: AoePoint = { x: 1, y: 0 };
  let keys: string[] = [];
  let inRange = selfAnchored;

  const ctx = (): AoeShapeContext | null => (lattice ? { lattice, radiusSteps, selfAnchored, direction } : null);
  const recompute = (): void => {
    const c = ctx();
    keys = c ? buildAoeShapeKeys(spec, c) : [];
  };
  const result = (): AoeShapePickResult | null =>
    lattice
      ? {
          anchor: { x: lattice.anchor.x, y: lattice.anchor.y },
          keys: [...keys],
          offsets: keys.map(parseKey),
          tokenIds: tokenIdsInAoeCells(keys, casterToken?.id),
          spec: { ...spec },
        }
      : null;

  if (selfAnchored) {
    const anchor = snapWorldCenter(casterToken.center.x, casterToken.center.y);
    lattice = buildFoundryAoeLattice(anchor, maxSteps);
    if (!lattice) return Promise.resolve(null);
    if (spec.kind === 'circle') {
      recompute();
      return Promise.resolve(result());
    }
  }

  const rangeLine = new (globalThis as any).PIXI.Graphics();
  resolveOverlayContainer()?.addChild?.(rangeLine);

  const paint = (): void => {
    const ok = inRange && keys.length > 0;
    highlightGridOffsets(keys.map(parseKey), HIGHLIGHT_LAYER, ok ? color : 0xff3333, ok ? 0.38 : 0.3);
  };

  notify?.info?.(
    selfAnchored
      ? `${String(option.name || 'AoE')} (${AOE_SHAPE_LABEL_DE[spec.kind]}): mit der Maus ausrichten, Klick bestätigt, Rechtsklick/Esc bricht ab.`
      : `${String(option.name || 'AoE')} (${AOE_SHAPE_LABEL_DE[spec.kind]}): Punkt in Reichweite anklicken, Rechtsklick/Esc bricht ab.`,
  );

  return new Promise<AoeShapePickResult | null>((resolve) => {
    let done = false;

    const finish = (r: AoeShapePickResult | null): void => {
      if (done) return;
      done = true;
      canvasRef?.stage?.off?.('pointermove', onMove);
      canvasRef?.stage?.off?.('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
      clearHexHighlight(HIGHLIGHT_LAYER);
      try {
        rangeLine.parent?.removeChild?.(rangeLine);
        rangeLine.destroy?.();
      } catch {
        /* ignore */
      }
      activeCancel = null;
      resolve(r);
    };
    activeCancel = () => finish(null);

    function onMove(ev: any): void {
      try {
        const world = eventWorldPoint(ev);
        if (selfAnchored) {
          if (!lattice) return;
          direction = { x: world.x - lattice.anchor.x, y: world.y - lattice.anchor.y };
        } else {
          const snapped = snapWorldCenter(world.x, world.y);
          inRange = isWithinMasteryPowerRange(casterToken.center, snapped, params.rangeMeters);
          rangeLine.clear();
          rangeLine.lineStyle(2, inRange ? color : 0xff4444, 0.8);
          rangeLine.moveTo(casterToken.center.x, casterToken.center.y);
          rangeLine.lineTo(snapped.x, snapped.y);
          const k = readOffset(grid()?.getOffset?.(snapped));
          if (!lattice || !k || lattice.anchorKey !== keyOf(k)) lattice = buildFoundryAoeLattice(snapped, maxSteps);
          direction = { x: snapped.x - casterToken.center.x, y: snapped.y - casterToken.center.y };
        }
        recompute();
        paint();
      } catch (err) {
        console.error('Mastery System | AoE shape move failed', err);
      }
    }

    function onDown(ev: any): void {
      const button = Number(ev?.button ?? ev?.data?.button ?? 0);
      if (button === 2 || button === 1) {
        finish(null);
        return;
      }
      if (button !== 0) return;
      if (!lattice || !keys.length) return;
      if (!inRange) {
        notify?.warn?.('Ausgangspunkt liegt außerhalb der Reichweite.');
        return;
      }
      finish(result());
    }

    function onKey(ev: KeyboardEvent): void {
      const t = ev.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        finish(null);
      }
    }

    canvasRef?.stage?.on?.('pointermove', onMove);
    canvasRef?.stage?.on?.('pointerdown', onDown);
    window.addEventListener('keydown', onKey, true);
    if (selfAnchored) {
      recompute();
      paint();
    }
  });
}
