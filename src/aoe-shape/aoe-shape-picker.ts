/**
 * AoE Shape picker (Foundry adapter for src/utils/aoe-shape.ts).
 *
 * Lets the user arrange a Radius AoE's cell budget as Circle, Line, Block,
 * Ring or a freely painted area before the existing AoE pipeline acquires
 * targets. The picker only decides WHICH cells are covered; rolls, Dive for
 * Cover, damage and Specials stay in the existing AoE resolution.
 */

import type { RadialCombatOption } from '../radial-menu/types.js';
import {
  AOE_SHAPE_KINDS,
  AOE_SHAPE_LABEL_DE,
  AOE_SHAPE_PROBLEM_TEXT_DE,
  aoeShapeBudget,
  aoeShapeMaxSteps,
  buildAoeShapeKeys,
  defaultBlockWidth,
  defaultRingInnerSteps,
  normalizeAoeShapeWidth,
  validateAoeShape,
  type AoeLattice,
  type AoeLatticeCell,
  type AoePoint,
  type AoeShapeContext,
  type AoeShapeKind,
  type AoeShapeSpec,
} from '../utils/aoe-shape.js';
import { clearHexHighlight, highlightGridOffsets } from '../utils/hex-highlighting.js';
import { eventWorldPoint, resolveOverlayContainer, snapWorldCenter } from '../utils/grid-snap.js';
import { isWithinMasteryPowerRange } from '../utils/grid-range.js';
import { tokenIsExcludedAsTarget } from '../combat/defeated-token.js';

const SCOPE = 'mastery-system';
const SETTING_ENABLED = 'aoeShapePicker';
const SETTING_LAST = 'aoeShapeLastUsed';
const LOCK_FLAG = 'aoeShapeLocks';
const HIGHLIGHT_LAYER = 'mastery-aoe-shape';

type IJ = { i: number; j: number };

/** Stored shape (relative free pattern so it can move with the anchor). */
export interface StoredAoeShape {
  kind: AoeShapeKind;
  width?: number;
  innerSteps?: number;
  freeRel?: string[];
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
      name: 'AoE-Formwahl',
      hint:
        'Zeigt bei jeder Radius-AoE die Formwahl (Kreis, Linie, Block, Ring, Frei). Aus: Kreis wie bisher, Melee-AoE löst sofort aus.',
      scope: 'client',
      config: true,
      type: Boolean,
      default: true,
    });
    g.game.settings.register(SCOPE, SETTING_LAST, {
      name: 'AoE shape memory',
      scope: 'client',
      config: false,
      type: Object,
      default: {},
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
  return {
    anchorKey: keyOf(start),
    anchor: startCenter,
    cells,
    neighbors: (key) => adjacent(parseKey(key)).map(keyOf),
    cellSize,
    laneSpacing: hex ? cellSize * 0.866 : cellSize,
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

/* Relative free patterns: cube deltas on hex grids, offset deltas on squares. */
function toRel(anchorKey: string, keys: string[]): string[] {
  const g = grid();
  const a = parseKey(anchorKey);
  if (g?.isHexagonal && typeof g.offsetToCube === 'function') {
    const ac = g.offsetToCube(a);
    return keys.map((k) => {
      const c = g.offsetToCube(parseKey(k));
      return `${c.q - ac.q},${c.r - ac.r}`;
    });
  }
  return keys.map((k) => {
    const o = parseKey(k);
    return `${o.i - a.i},${o.j - a.j}`;
  });
}
function fromRel(anchorKey: string, rel: string[]): string[] {
  const g = grid();
  const a = parseKey(anchorKey);
  if (g?.isHexagonal && typeof g.cubeToOffset === 'function' && typeof g.offsetToCube === 'function') {
    const ac = g.offsetToCube(a);
    return rel.map((r) => {
      const [dq, dr] = r.split(',').map(Number);
      const q = ac.q + dq;
      const rr = ac.r + dr;
      return keyOf(readOffset(g.cubeToOffset({ q, r: rr, s: -q - rr })) ?? { i: NaN, j: NaN });
    });
  }
  return rel.map((r) => {
    const [di, dj] = r.split(',').map(Number);
    return keyOf({ i: a.i + di, j: a.j + dj });
  });
}

/* -------------------------------------------- */
/*  Memory and Artifact locks                   */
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

export function readAoeShapeLock(option: RadialCombatOption): StoredAoeShape | null {
  if (!isArtifactAoeOption(option)) return null;
  const raw = option.item?.getFlag?.(SCOPE, LOCK_FLAG) ?? option.item?.flags?.[SCOPE]?.[LOCK_FLAG];
  const lock = raw?.[aoeShapeOptionKey(option)];
  return lock && typeof lock === 'object' && AOE_SHAPE_KINDS.includes(lock.kind) ? (lock as StoredAoeShape) : null;
}

/** GM always; the owning player unless the GM set the lock. */
export function canEditAoeShapeLock(option: RadialCombatOption, lock: StoredAoeShape | null): boolean {
  const user = (globalThis as any).game?.user;
  if (user?.isGM) return true;
  if (!option.item?.isOwner) return false;
  return lock?.setBy !== 'gm';
}

async function writeAoeShapeLock(option: RadialCombatOption, shape: StoredAoeShape | null): Promise<void> {
  const item = option.item;
  if (!item?.update) return;
  const key = aoeShapeOptionKey(option);
  try {
    if (shape) await item.update({ [`flags.${SCOPE}.${LOCK_FLAG}.${key}`]: shape });
    else await item.update({ [`flags.${SCOPE}.${LOCK_FLAG}.-=${key}`]: null });
  } catch (err) {
    console.warn('Mastery System | AoE shape lock write failed', err);
    (globalThis as any).ui?.notifications?.warn?.('Form konnte nicht am Artefakt gespeichert werden.');
  }
}

function memoryKey(casterToken: any, option: RadialCombatOption): string {
  return `${String(casterToken?.actor?.id || 'actor')}|${aoeShapeOptionKey(option)}`;
}
function readLastUsed(casterToken: any, option: RadialCombatOption): StoredAoeShape | null {
  try {
    const all = (globalThis as any).game?.settings?.get?.(SCOPE, SETTING_LAST) ?? {};
    const v = all?.[memoryKey(casterToken, option)];
    return v && AOE_SHAPE_KINDS.includes(v.kind) ? v : null;
  } catch {
    return null;
  }
}
async function writeLastUsed(casterToken: any, option: RadialCombatOption, shape: StoredAoeShape): Promise<void> {
  try {
    const g = (globalThis as any).game;
    const all = { ...(g?.settings?.get?.(SCOPE, SETTING_LAST) ?? {}) };
    all[memoryKey(casterToken, option)] = shape;
    await g?.settings?.set?.(SCOPE, SETTING_LAST, all);
  } catch {
    /* memory only */
  }
}

/* -------------------------------------------- */
/*  Picker session                              */
/* -------------------------------------------- */

let activeCancel: (() => void) | null = null;

export function isAoeShapePickerActive(): boolean {
  return activeCancel !== null;
}

export function cancelAoeShapePicker(): void {
  activeCancel?.();
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function runAoeShapePicker(params: AoeShapePickParams): Promise<AoeShapePickResult | null> {
  cancelAoeShapePicker();
  const { casterToken, option } = params;
  const radiusSteps = Math.max(0, Math.floor(params.radiusSteps) || 0);
  const maxSteps = aoeShapeMaxSteps(radiusSteps);
  const selfAnchored = !(params.rangeMeters > 0);
  const color = params.color ?? 0xff8833;
  const canvasRef: any = (globalThis as any).canvas;

  const lock = readAoeShapeLock(option);
  const lockEditable = canEditAoeShapeLock(option, lock);
  const artifact = isArtifactAoeOption(option);
  const start: StoredAoeShape = lock ?? readLastUsed(casterToken, option) ?? { kind: 'circle' };

  let spec: AoeShapeSpec = { kind: start.kind, width: start.width, innerSteps: start.innerSteps };
  let freeRel: string[] | null = start.kind === 'free' && Array.isArray(start.freeRel) ? [...start.freeRel] : null;
  let lockOn = !!lock;
  let anchorPoint: AoePoint | null = selfAnchored ? snapWorldCenter(casterToken.center.x, casterToken.center.y) : null;
  let anchorLocked = selfAnchored;
  let lattice: AoeLattice | null = anchorPoint ? buildFoundryAoeLattice(anchorPoint, maxSteps) : null;
  let direction: AoePoint = { x: 1, y: 0 };
  let keys: string[] = [];
  let painting: 'add' | 'remove' | null = null;
  let inRange = selfAnchored;

  const rangeLine = new (globalThis as any).PIXI.Graphics();
  resolveOverlayContainer()?.addChild?.(rangeLine);

  // Body of the shape window; filled by renderPanel once the window exists.
  let body: HTMLElement | null = null;
  let onPanelClick: ((ev: MouseEvent) => void) | null = null;
  let closeWindow: () => void = () => undefined;
  let windowClosedByPicker = false;

  const ctx = (): AoeShapeContext | null =>
    lattice ? { lattice, radiusSteps, selfAnchored, direction } : null;

  const recompute = (): void => {
    const c = ctx();
    if (!c) {
      keys = [];
      return;
    }
    if (spec.kind === 'free') {
      if (freeRel === null) freeRel = toRel(c.lattice.anchorKey, buildAoeShapeKeys({ kind: 'circle' }, c));
      spec = { kind: 'free', freeKeys: fromRel(c.lattice.anchorKey, freeRel) };
    }
    keys = buildAoeShapeKeys(spec, c);
  };

  const validation = () => {
    const c = ctx();
    return c ? validateAoeShape(keys, c, spec.kind) : null;
  };

  const paint = (): void => {
    const v = validation();
    const ok = !!v?.ok && inRange;
    highlightGridOffsets(keys.map(parseKey), HIGHLIGHT_LAYER, ok ? color : 0xff3333, ok ? 0.38 : 0.3);
    renderPanel();
  };

  const widthBounds = () => ({ min: 1, max: Math.max(1, maxSteps * 2 + 1) });

  function renderPanel(): void {
    const v = validation();
    const budget = v?.budget ?? (lattice ? aoeShapeBudget(lattice, radiusSteps) : 0);
    const locked = lockOn && !lockEditable;
    const kindButtons = AOE_SHAPE_KINDS.map(
      (k) =>
        `<button type="button" data-kind="${k}" ${locked ? 'disabled' : ''} style="flex:1;padding:2px 4px;${
          spec.kind === k ? 'background:#c9a35a;color:#111;font-weight:600;' : ''
        }">${AOE_SHAPE_LABEL_DE[k]}</button>`,
    ).join('');
    let params = '';
    if (spec.kind === 'line' || spec.kind === 'block') {
      const w = spec.width ?? (spec.kind === 'block' ? defaultBlockWidth(budget) : 1);
      params = `<div style="margin-top:6px">Breite: <button type="button" data-act="w-" ${locked ? 'disabled' : ''}>−</button>
        <strong>${w}</strong> <button type="button" data-act="w+" ${locked ? 'disabled' : ''}>+</button> Felder</div>`;
    } else if (spec.kind === 'ring') {
      const inner = spec.innerSteps ?? defaultRingInnerSteps(radiusSteps);
      params = `<div style="margin-top:6px">Innerer Abstand: <button type="button" data-act="r-" ${locked ? 'disabled' : ''}>−</button>
        <strong>${inner}</strong> <button type="button" data-act="r+" ${locked ? 'disabled' : ''}>+</button> Felder</div>`;
    } else if (spec.kind === 'free') {
      params = `<div style="margin-top:6px;display:flex;gap:4px">
        <button type="button" data-act="free-circle" ${locked ? 'disabled' : ''}>Kreis übernehmen</button>
        <button type="button" data-act="free-clear" ${locked ? 'disabled' : ''}>Leeren</button></div>`;
    }
    const hint = !anchorLocked
      ? 'Ausgangspunkt in Reichweite anklicken.'
      : spec.kind === 'free'
        ? 'Linksklick/Ziehen setzt Felder, Rechtsklick entfernt. Enter bestätigt, Esc bricht ab.'
        : spec.kind === 'circle'
          ? 'Klick oder Enter bestätigt, Esc/Rechtsklick bricht ab.'
          : 'Maus richtet die Form aus. Klick oder Enter bestätigt, Esc/Rechtsklick bricht ab.';
    const problems = v && !v.ok ? v.problems.map((p) => AOE_SHAPE_PROBLEM_TEXT_DE[p]).join(' ') : '';
    const affected = lattice ? tokenIdsInAoeCells(keys, casterToken?.id).length : 0;
    const lockRow = artifact
      ? `<label style="display:block;margin-top:6px;${lockEditable ? '' : 'opacity:0.75'}">
          <input type="checkbox" data-act="lock" ${lockOn ? 'checked' : ''} ${lockEditable ? '' : 'disabled'}>
          Form für dieses Artefakt festlegen${lock?.setBy === 'gm' ? ' (Spielleiter)' : ''}</label>`
      : '';
    const canConfirm = anchorLocked && !!v?.ok;
    if (!body) return;
    body.innerHTML = `
      <div style="display:flex;gap:3px">${kindButtons}</div>
      ${params}
      <div style="margin-top:6px">Felder: <strong>${v?.count ?? 0} / ${budget}</strong> · max. ${maxSteps} Felder vom Ausgangspunkt · betroffen: ${affected}</div>
      ${problems ? `<div style="color:#ff8080;margin-top:4px">${escapeHtml(problems)}</div>` : ''}
      <div style="opacity:0.8;margin-top:4px">${hint}</div>
      ${lockRow}
      <div style="display:flex;gap:6px;margin-top:8px">
        <button type="button" data-act="confirm" ${canConfirm ? '' : 'disabled'} style="flex:1">Bestätigen</button>
        <button type="button" data-act="cancel" style="flex:1">Abbrechen</button>
      </div>`;
  }

  return new Promise<AoeShapePickResult | null>((resolve) => {
    let done = false;

    const cleanup = (): void => {
      canvasRef?.stage?.off?.('pointermove', onMove);
      canvasRef?.stage?.off?.('pointerdown', onDown);
      canvasRef?.stage?.off?.('pointerup', onUp);
      window.removeEventListener('keydown', onKey, true);
      clearHexHighlight(HIGHLIGHT_LAYER);
      try {
        rangeLine.parent?.removeChild?.(rangeLine);
        rangeLine.destroy?.();
      } catch {
        /* ignore */
      }
      windowClosedByPicker = true;
      closeWindow();
      activeCancel = null;
    };

    const finish = (result: AoeShapePickResult | null): void => {
      if (done) return;
      done = true;
      cleanup();
      resolve(result);
    };

    const confirm = (): void => {
      const v = validation();
      if (!lattice || !anchorLocked || !v?.ok || !anchorPoint) {
        (globalThis as any).ui?.notifications?.warn?.(
          v && !v.ok ? v.problems.map((p) => AOE_SHAPE_PROBLEM_TEXT_DE[p]).join(' ') : 'Form ist noch nicht gültig.',
        );
        return;
      }
      const stored: StoredAoeShape = { kind: spec.kind };
      if (spec.width !== undefined) stored.width = spec.width;
      if (spec.innerSteps !== undefined) stored.innerSteps = spec.innerSteps;
      if (spec.kind === 'free') stored.freeRel = toRel(lattice.anchorKey, keys);
      void writeLastUsed(casterToken, option, stored);
      if (artifact && lockEditable) {
        const user = (globalThis as any).game?.user;
        if (lockOn) void writeAoeShapeLock(option, { ...stored, setBy: user?.isGM ? 'gm' : 'player' });
        else if (lock) void writeAoeShapeLock(option, null);
      }
      finish({
        anchor: { x: lattice.anchor.x, y: lattice.anchor.y },
        keys: [...keys],
        offsets: keys.map(parseKey),
        tokenIds: tokenIdsInAoeCells(keys, casterToken?.id),
        spec: { ...spec },
      });
    };

    activeCancel = () => finish(null);

    function attachBody(el: HTMLElement | null): void {
      if (!el || body === el) return;
      body = el;
      body.addEventListener('click', (ev) => onPanelClick?.(ev as MouseEvent));
      renderPanel();
    }

    /** Framed, draggable Foundry window (like the AoE target panel); plain box as fallback. */
    function openShapeWindow(): void {
      const api = (globalThis as any).foundry?.applications?.api;
      const title = `${String(option.name || 'AoE')} — Form`;
      if (api?.ApplicationV2) {
        class AoeShapeWindow extends api.ApplicationV2 {
          static DEFAULT_OPTIONS = {
            id: 'mastery-aoe-shape-window',
            classes: ['mastery-system', 'mastery-aoe-shape-window'],
            position: { width: 380, height: 'auto', top: 80 },
            window: { title, frame: true, positioned: true, resizable: false, minimizable: false },
          };
          async _renderHTML(): Promise<string> {
            return '<div class="mastery-aoe-shape-body" style="font-size:13px"></div>';
          }
          _replaceHTML(result: string, content: HTMLElement): void {
            content.innerHTML = result;
          }
          async _onRender(context: any, opts: any): Promise<void> {
            await super._onRender?.(context, opts);
            const root = (this as any).element as HTMLElement | null;
            attachBody(root?.querySelector?.('.mastery-aoe-shape-body') as HTMLElement | null);
          }
          async _onClose(opts: any): Promise<void> {
            await super._onClose?.(opts);
            if (!windowClosedByPicker) finish(null);
          }
        }
        const app = new AoeShapeWindow();
        closeWindow = () => void app.close();
        void app.render({ force: true });
        return;
      }
      const box = document.createElement('div');
      box.className = 'mastery-aoe-shape-panel';
      box.style.cssText =
        'position:fixed;top:80px;left:50%;transform:translateX(-50%);z-index:100;width:360px;' +
        'background:rgba(20,18,16,0.94);color:#eee;border:1px solid #c9a35a;border-radius:6px;padding:8px 10px;font-size:13px;';
      document.body.appendChild(box);
      closeWindow = () => box.remove();
      attachBody(box);
    }

    const cellAt = (world: AoePoint): string | null => {
      const o = readOffset(grid()?.getOffset?.(world));
      return o ? keyOf(o) : null;
    };

    const applyPaint = (key: string | null): void => {
      if (!key || !lattice || !painting) return;
      const cur = new Set(keys);
      if (painting === 'add') cur.add(key);
      else cur.delete(key);
      freeRel = toRel(lattice.anchorKey, Array.from(cur));
      recompute();
      paint();
    };

    function onMove(ev: any): void {
      try {
        const world = eventWorldPoint(ev);
        if (!anchorLocked) {
          const snapped = snapWorldCenter(world.x, world.y);
          inRange = isWithinMasteryPowerRange(casterToken.center, snapped, params.rangeMeters);
          rangeLine.clear();
          rangeLine.lineStyle(2, inRange ? color : 0xff4444, 0.8);
          rangeLine.moveTo(casterToken.center.x, casterToken.center.y);
          rangeLine.lineTo(snapped.x, snapped.y);
          const k = cellAt(snapped);
          if (!lattice || lattice.anchorKey !== k) {
            anchorPoint = snapped;
            lattice = buildFoundryAoeLattice(snapped, maxSteps);
          }
          direction = { x: snapped.x - casterToken.center.x, y: snapped.y - casterToken.center.y };
          recompute();
          paint();
          return;
        }
        if (spec.kind === 'free') {
          if (painting) applyPaint(cellAt(world));
          return;
        }
        if (spec.kind === 'circle' || !lattice) return;
        direction = { x: world.x - lattice.anchor.x, y: world.y - lattice.anchor.y };
        recompute();
        paint();
      } catch (err) {
        console.error('Mastery System | AoE shape move failed', err);
      }
    }

    function onDown(ev: any): void {
      try {
        const button = Number(ev?.button ?? ev?.data?.button ?? 0);
        const world = eventWorldPoint(ev);
        if (button === 2 || button === 1) {
          if (spec.kind === 'free' && anchorLocked && button === 2) {
            painting = 'remove';
            applyPaint(cellAt(world));
            painting = null;
            return;
          }
          finish(null);
          return;
        }
        if (button !== 0) return;
        if (!anchorLocked) {
          if (!inRange || !lattice) {
            (globalThis as any).ui?.notifications?.warn?.('Ausgangspunkt liegt außerhalb der Reichweite.');
            return;
          }
          anchorLocked = true;
          rangeLine.clear();
          recompute();
          paint();
          if (spec.kind === 'circle') confirm();
          return;
        }
        if (spec.kind === 'free') {
          const k = cellAt(world);
          if (!k) return;
          painting = keys.includes(k) ? 'remove' : 'add';
          applyPaint(k);
          return;
        }
        confirm();
      } catch (err) {
        console.error('Mastery System | AoE shape click failed', err);
      }
    }

    function onUp(): void {
      painting = null;
    }

    function onKey(ev: KeyboardEvent): void {
      const t = ev.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        finish(null);
      } else if (ev.key === 'Enter') {
        ev.stopPropagation();
        ev.preventDefault();
        confirm();
      }
    }

    onPanelClick = (ev: MouseEvent) => {
      const el = (ev.target as HTMLElement)?.closest?.('[data-kind],[data-act]') as HTMLElement | null;
      if (!el) return;
      const kind = el.dataset.kind as AoeShapeKind | undefined;
      const act = el.dataset.act;
      if (kind) {
        const budget = lattice ? aoeShapeBudget(lattice, radiusSteps) : 0;
        if (kind === 'free') {
          freeRel = lattice ? toRel(lattice.anchorKey, keys) : null;
          spec = { kind: 'free' };
        } else if (kind === 'line') spec = { kind, width: 1 };
        else if (kind === 'block') spec = { kind, width: defaultBlockWidth(budget) };
        else if (kind === 'ring') spec = { kind, innerSteps: defaultRingInnerSteps(radiusSteps) };
        else spec = { kind: 'circle' };
        recompute();
        paint();
        return;
      }
      const { min, max } = widthBounds();
      if (act === 'w-' || act === 'w+') {
        const budget = lattice ? aoeShapeBudget(lattice, radiusSteps) : 0;
        const cur = spec.width ?? (spec.kind === 'block' ? defaultBlockWidth(budget) : 1);
        spec = { ...spec, width: Math.min(max, Math.max(min, normalizeAoeShapeWidth(cur + (act === 'w+' ? 2 : -2)))) };
        if (act === 'w-' && cur <= 1) spec.width = 1;
      } else if (act === 'r-' || act === 'r+') {
        const cur = spec.innerSteps ?? defaultRingInnerSteps(radiusSteps);
        spec = { ...spec, innerSteps: Math.min(Math.max(1, maxSteps), Math.max(1, cur + (act === 'r+' ? 1 : -1))) };
      } else if (act === 'free-circle') {
        const c = ctx();
        freeRel = c ? toRel(c.lattice.anchorKey, buildAoeShapeKeys({ kind: 'circle' }, c)) : null;
      } else if (act === 'free-clear') {
        freeRel = [];
      } else if (act === 'lock') {
        lockOn = (el as HTMLInputElement).checked;
      } else if (act === 'confirm') {
        confirm();
        return;
      } else if (act === 'cancel') {
        finish(null);
        return;
      } else return;
      recompute();
      paint();
    };

    openShapeWindow();

    canvasRef?.stage?.on?.('pointermove', onMove);
    canvasRef?.stage?.on?.('pointerdown', onDown);
    canvasRef?.stage?.on?.('pointerup', onUp);
    window.addEventListener('keydown', onKey, true);

    if (selfAnchored && !lattice) {
      (globalThis as any).ui?.notifications?.warn?.('AoE-Form: Raster nicht verfügbar.');
      finish(null);
      return;
    }
    recompute();
    paint();
  });
}
