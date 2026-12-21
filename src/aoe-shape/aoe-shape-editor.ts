/**
 * AoE Shape editor on the character sheet (Powers tab).
 *
 * Every Power with a Radius AoE gets an "AoE" button. The editor shows the
 * Power's cell budget on a small hex map (caster / placed point in the middle,
 * aim pointing right) and stores the chosen shape with the Power. At use the
 * AoE only gets placed and aimed in that shape (aoe-shape-picker.ts).
 *
 * Artifact Powers store the shape on the artifact item per row; the GM's
 * choice can only be changed by the GM.
 */

import type { RadialCombatOption } from '../radial-menu/types.js';
import {
  AOE_SHAPE_KINDS,
  AOE_SHAPE_LABEL_DE,
  AOE_SHAPE_PROBLEM_TEXT_DE,
  aoeShapeBudget,
  aoeShapeMaxSteps,
  axialHexLattice,
  buildAoeShapeKeys,
  defaultBlockWidth,
  defaultRingInnerSteps,
  normalizeAoeShapeWidth,
  validateAoeShape,
  type AoeShapeContext,
  type AoeShapeKind,
} from '../utils/aoe-shape.js';
import {
  aoeShapeOptionKey,
  normalizeStoredAoeShape,
  storedToSpec,
  type StoredAoeShape,
} from './aoe-shape-picker.js';
import { masteryPowerMaxSteps } from '../utils/grid-range.js';
import { getPowerDefinitionRank } from '../utils/power-definition-rank.js';

const SCOPE = 'mastery-system';

export interface PowerAoeInfo {
  radiusM: number;
  selfAnchored: boolean;
}

export interface PowerAoeShapeBadge {
  label: string;
  title: string;
}

export interface ArtifactAoeShapeRow {
  itemId: string;
  optionKey: string;
  name: string;
  label: string;
  title: string;
  radiusM: number;
  selfAnchored: boolean;
  canEdit: boolean;
}

/* -------------------------------------------- */
/*  Which Powers have a Radius AoE              */
/* -------------------------------------------- */

function levelRowFor(item: any, templates: any[]): any {
  const sys = item?.system ?? {};
  const def =
    (sys.templateId && templates.find((t: any) => t?.templateId === sys.templateId)) ||
    templates.find((t: any) => t?.templateName === item?.name || t?.name === item?.name) ||
    null;
  const levels = def?.levels ?? sys.levels;
  if (!levels) return null;
  const rankInput =
    sys.rank != null && sys.rank !== '' && Number.isFinite(Number(sys.rank)) ? Number(sys.rank) : sys.level || 1;
  const rank = getPowerDefinitionRank(rankInput, levels);
  return Array.isArray(levels) ? levels.find((l: any) => l?.level === rank) : levels[String(rank)];
}

/**
 * Printed Radius AoE of a Power item at its current Level (null = no Radius AoE).
 * Active Buffs (Auras) and Cones keep their printed shape and are skipped.
 */
export function powerItemRadiusAoeInfo(
  item: any,
  templates: any[],
  parse: { radius: (a: any) => number | undefined; shape: (a: any) => string },
): PowerAoeInfo | null {
  if (item?.type !== 'power') return null;
  const sys = item.system ?? {};
  const powerType = String(sys.powerType || sys.category || '').toLowerCase();
  if (!['active', 'utility'].includes(powerType)) return null;
  const row = levelRowFor(item, templates);
  const aoe = row?.aoe ?? sys.aoe;
  if (!aoe) return null;
  if (typeof aoe === 'object' && String(aoe.shape || '').toLowerCase() === 'aura') return null;
  if (parse.shape(aoe) !== 'radius') return null;
  const radiusM = Number(parse.radius(aoe)) || 0;
  if (!(radiusM > 0)) return null;
  const range = row?.range ?? sys.range;
  const rangeText =
    typeof range === 'string'
      ? range.toLowerCase()
      : range && typeof range === 'object'
        ? String(range.kind === 'distance' ? `${range.m ?? ''}m` : range.kind || '').toLowerCase()
        : '';
  const typeText = String(row?.type || '').toLowerCase();
  const center = typeof aoe === 'object' ? String(aoe.center || '').toLowerCase() : '';
  const meters = parseFloat(rangeText) || 0;
  const selfAnchored =
    center === 'self' ||
    !rangeText ||
    /self|touch|melee/.test(rangeText) ||
    meters <= 0 ||
    (typeText.includes('melee') && !typeText.includes('ranged'));
  return { radiusM, selfAnchored };
}

export function describeStoredAoeShape(stored: StoredAoeShape | null): string {
  const s = stored ?? { kind: 'circle' as AoeShapeKind };
  if (s.kind === 'line' || s.kind === 'block') return `${AOE_SHAPE_LABEL_DE[s.kind]}${s.width ? ` ${s.width} breit` : ''}`;
  if (s.kind === 'ring') return `Ring${s.innerSteps ? ` ab ${s.innerSteps}` : ''}`;
  if (s.kind === 'free') return `Frei (${(s.freeAxial ?? []).length} Felder)`;
  return 'Kreis';
}

/** Sheet context: AoE badge per Power item + Artifact AoE rows. */
export async function buildPowerAoeShapeContext(actor: any): Promise<{
  powerAoeShapeById: Record<string, PowerAoeShapeBadge>;
  artifactAoeShapes: ArtifactAoeShapeRow[];
}> {
  const powerAoeShapeById: Record<string, PowerAoeShapeBadge> = {};
  const artifactAoeShapes: ArtifactAoeShapeRow[] = [];
  if (!actor?.items) return { powerAoeShapeById, artifactAoeShapes };
  let templates: any[] = [];
  let parse: { radius: (a: any) => number | undefined; shape: (a: any) => string } | null = null;
  try {
    templates = (await import('../utils/powers/index.js')).ALL_POWER_TEMPLATES ?? [];
    const opts = await import('../radial-menu/options.js');
    parse = { radius: opts.parseAoERadius as any, shape: opts.parseAoEShape as any };
  } catch (err) {
    console.warn('Mastery System | AoE shape context: power registry unavailable', err);
  }
  if (parse) {
    for (const item of Array.from(actor.items as Iterable<any>)) {
      const info = powerItemRadiusAoeInfo(item, templates, parse);
      if (!info || !item?.id) continue;
      const stored = normalizeStoredAoeShape(item.flags?.[SCOPE]?.aoeShape);
      const budget = 1 + 3 * info.radiusM * (info.radiusM + 1);
      powerAoeShapeById[String(item.id)] = {
        label: describeStoredAoeShape(stored),
        title: `AoE-Form festlegen (Radius ${info.radiusM} m = ${budget} Felder, ${
          info.selfAnchored ? 'um dich' : 'am Zielpunkt'
        })`,
      };
    }
  }
  try {
    const { buildArtifactRadialOptions } = await import('../radial-menu/artifact-options.js');
    const isGM = !!(globalThis as any).game?.user?.isGM;
    const seen = new Set<string>();
    for (const opt of buildArtifactRadialOptions(actor) as RadialCombatOption[]) {
      if (opt.aoeShape !== 'radius' || !(Number(opt.aoeRadiusMeters) > 0) || !opt.item?.id) continue;
      const optionKey = aoeShapeOptionKey(opt);
      const dedupe = `${opt.item.id}|${optionKey}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      const stored = normalizeStoredAoeShape(opt.item.flags?.[SCOPE]?.aoeShapeLocks?.[optionKey]);
      const canEdit = isGM || (!!opt.item.isOwner && stored?.setBy !== 'gm');
      artifactAoeShapes.push({
        itemId: String(opt.item.id),
        optionKey,
        name: String(opt.name || opt.item.name || 'Artefakt-AoE'),
        label: describeStoredAoeShape(stored),
        title: stored?.setBy === 'gm' ? 'Vom Spielleiter festgelegt' : 'AoE-Form festlegen',
        radiusM: Number(opt.aoeRadiusMeters) || 0,
        selfAnchored: !(Number(opt.rangeMeters ?? opt.range) > 0) || opt.burstMeleeAoE === true,
        canEdit,
      });
    }
  } catch (err) {
    console.warn('Mastery System | AoE shape context: artifact rows failed', err);
  }
  return { powerAoeShapeById, artifactAoeShapes };
}

/* -------------------------------------------- */
/*  Editor window                               */
/* -------------------------------------------- */

export interface AoeShapeEditorParams {
  item: any;
  /** Artifact row key; absent = Power item (flag `aoeShape`). */
  optionKey?: string | null;
  name: string;
  radiusM: number;
  selfAnchored: boolean;
}

function hexPoints(cx: number, cy: number, size: number): string {
  // Pointy-top hex; `size` = distance between neighbour centres.
  const r = size / Math.sqrt(3);
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 90);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** Save the shape on the Power item / artifact row. */
export async function saveAoeShape(params: AoeShapeEditorParams, stored: StoredAoeShape): Promise<void> {
  const item = params.item;
  if (!item?.update) return;
  if (params.optionKey) {
    const isGM = !!(globalThis as any).game?.user?.isGM;
    await item.update({
      [`flags.${SCOPE}.aoeShapeLocks.${params.optionKey}`]: { ...stored, setBy: isGM ? 'gm' : 'player' },
    });
  } else {
    await item.update({ [`flags.${SCOPE}.aoeShape`]: stored });
  }
}

let openEditorClose: (() => void) | null = null;

/** Open the editor; resolves with the saved shape, or null when cancelled. */
export function openAoeShapeEditor(params: AoeShapeEditorParams): Promise<StoredAoeShape | null> {
  openEditorClose?.();
  const radiusSteps = masteryPowerMaxSteps(params.radiusM);
  const maxSteps = aoeShapeMaxSteps(radiusSteps);
  const lattice = axialHexLattice(maxSteps, 1);
  const budget = aoeShapeBudget(lattice, radiusSteps);
  const selfAnchored = params.selfAnchored;
  const raw = params.optionKey
    ? params.item?.flags?.[SCOPE]?.aoeShapeLocks?.[params.optionKey]
    : params.item?.flags?.[SCOPE]?.aoeShape;
  let stored: StoredAoeShape = normalizeStoredAoeShape(raw) ?? { kind: 'circle' };
  delete stored.setBy;
  let keys: string[] = [];
  let zoom = 1;
  let painting: 'add' | 'remove' | null = null;
  let body: HTMLElement | null = null;

  const ctx = (): AoeShapeContext => ({ lattice, radiusSteps, selfAnchored, direction: { x: 1, y: 0 } });
  const recompute = (): void => {
    keys = buildAoeShapeKeys(storedToSpec(stored), ctx());
  };
  const validation = () => validateAoeShape(keys, ctx(), stored.kind);

  // Pixel size of one hex: fit the whole 4 × radius map into ~440 px, at least 9 px.
  const fitSize = Math.max(9, Math.min(34, 440 / (2 * maxSteps + 2)));

  function svgHtml(): string {
    const size = fitSize * zoom;
    const extent = (maxSteps + 1) * size;
    const set = new Set(keys);
    const parts: string[] = [];
    for (const cell of lattice.cells.values()) {
      const cx = cell.x * size;
      const cy = cell.y * size;
      const inShape = set.has(cell.key);
      const isAnchor = cell.key === lattice.anchorKey;
      const fill = inShape ? '#c9a35a' : cell.steps <= radiusSteps ? 'rgba(201,163,90,0.14)' : 'rgba(255,255,255,0.04)';
      parts.push(
        `<polygon data-key="${cell.key}" points="${hexPoints(cx, cy, size)}" fill="${fill}" stroke="${
          isAnchor ? '#fff' : 'rgba(255,255,255,0.18)'
        }" stroke-width="${isAnchor ? 2 : 0.6}"/>`,
      );
    }
    const anchorLabel = selfAnchored ? 'Du' : '◎';
    parts.push(
      `<text x="0" y="${(size * 0.18).toFixed(1)}" text-anchor="middle" font-size="${Math.max(7, size * 0.45).toFixed(
        1,
      )}" fill="#fff" pointer-events="none">${anchorLabel}</text>`,
    );
    // Aim arrow (east).
    const ax = extent - size * 0.3;
    parts.push(
      `<path d="M ${(extent - size * 2.2).toFixed(1)} ${(-extent + size).toFixed(1)} L ${ax.toFixed(1)} ${(
        -extent + size
      ).toFixed(1)}" stroke="#fff" stroke-width="2" marker-end="url(#ms-aoe-arrow)" pointer-events="none"/>`,
    );
    return `<svg class="ms-aoe-shape-svg" viewBox="${-extent} ${-extent} ${2 * extent} ${2 * extent}" width="${
      2 * extent
    }" height="${2 * extent}" style="touch-action:none;user-select:none;display:block;margin:auto">
      <defs><marker id="ms-aoe-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#fff"/></marker></defs>
      ${parts.join('')}</svg>`;
  }

  function controlsHtml(): string {
    const v = validation();
    const kindButtons = AOE_SHAPE_KINDS.map(
      (k) =>
        `<button type="button" data-kind="${k}" style="flex:1;padding:2px 4px;${
          stored.kind === k ? 'background:#c9a35a;color:#111;font-weight:600;' : ''
        }">${AOE_SHAPE_LABEL_DE[k]}</button>`,
    ).join('');
    let extra = '';
    if (stored.kind === 'line' || stored.kind === 'block') {
      const w = stored.width ?? (stored.kind === 'block' ? defaultBlockWidth(budget) : 1);
      extra = `Breite: <button type="button" data-act="w-">−</button> <strong>${w}</strong> <button type="button" data-act="w+">+</button> Felder`;
    } else if (stored.kind === 'ring') {
      const inner = stored.innerSteps ?? defaultRingInnerSteps(radiusSteps);
      extra = `Innerer Abstand: <button type="button" data-act="r-">−</button> <strong>${inner}</strong> <button type="button" data-act="r+">+</button> Felder`;
    } else if (stored.kind === 'free') {
      extra = `<button type="button" data-act="free-circle">Kreis übernehmen</button> <button type="button" data-act="free-clear">Leeren</button> <span style="opacity:.8">Klicken/Ziehen setzt oder entfernt Felder.</span>`;
    }
    const problems = v.ok ? '' : v.problems.map((p) => AOE_SHAPE_PROBLEM_TEXT_DE[p]).join(' ');
    return `
      <div style="display:flex;gap:3px">${kindButtons}</div>
      ${extra ? `<div style="margin-top:6px">${extra}</div>` : ''}
      <div style="margin-top:6px">Felder: <strong>${v.count} / ${budget}</strong> · Radius ${radiusSteps} m · max. ${maxSteps} Felder vom ${
        selfAnchored ? 'Anwender' : 'Zielpunkt'
      } · Pfeil = Blickrichtung beim Einsatz</div>
      ${problems ? `<div style="color:#ff8080;margin-top:4px">${problems}</div>` : ''}
      <div style="margin-top:6px">Ansicht: <button type="button" data-act="zoom-">−</button> <button type="button" data-act="zoom+">+</button></div>`;
  }

  function render(): void {
    if (!body) return;
    const v = validation();
    body.innerHTML = `
      <div class="ms-aoe-shape-controls">${controlsHtml()}</div>
      <div class="ms-aoe-shape-map" style="margin-top:6px;max-height:480px;max-width:100%;overflow:auto;background:rgba(0,0,0,0.35);border-radius:4px">${svgHtml()}</div>
      <div style="display:flex;gap:6px;margin-top:8px">
        <button type="button" data-act="save" ${v.ok ? '' : 'disabled'} style="flex:1"><i class="fas fa-save"></i> Speichern</button>
        <button type="button" data-act="cancel" style="flex:1">Abbrechen</button>
      </div>`;
  }

  function refreshFills(): void {
    if (!body) return;
    const set = new Set(keys);
    for (const el of Array.from(body.querySelectorAll<SVGPolygonElement>('polygon[data-key]'))) {
      const key = el.getAttribute('data-key') || '';
      const cell = lattice.cells.get(key);
      el.setAttribute(
        'fill',
        set.has(key) ? '#c9a35a' : cell && cell.steps <= radiusSteps ? 'rgba(201,163,90,0.14)' : 'rgba(255,255,255,0.04)',
      );
    }
    const controls = body.querySelector('.ms-aoe-shape-controls');
    if (controls) controls.innerHTML = controlsHtml();
    const save = body.querySelector<HTMLButtonElement>('[data-act="save"]');
    if (save) save.disabled = !validation().ok;
  }

  return new Promise<StoredAoeShape | null>((resolve) => {
    let done = false;
    let closeWindow: () => void = () => undefined;
    let closedByEditor = false;

    const finish = (r: StoredAoeShape | null): void => {
      if (done) return;
      done = true;
      closedByEditor = true;
      window.removeEventListener('pointerup', stopPaint);
      closeWindow();
      openEditorClose = null;
      resolve(r);
    };
    openEditorClose = () => finish(null);

    function stopPaint(): void {
      painting = null;
    }

    function paintKey(key: string | null): void {
      if (!key || !painting || stored.kind !== 'free') return;
      const cur = new Set(keys);
      if (painting === 'add') cur.add(key);
      else cur.delete(key);
      stored = { kind: 'free', freeAxial: Array.from(cur) };
      recompute();
      refreshFills();
    }

    function onClick(ev: MouseEvent): void {
      const el = (ev.target as HTMLElement)?.closest?.('[data-kind],[data-act]') as HTMLElement | null;
      if (!el) return;
      const kind = el.dataset.kind as AoeShapeKind | undefined;
      const act = el.dataset.act;
      if (kind) {
        if (kind === 'free') stored = { kind: 'free', freeAxial: [...keys] };
        else if (kind === 'line') stored = { kind, width: 1 };
        else if (kind === 'block') stored = { kind, width: defaultBlockWidth(budget) };
        else if (kind === 'ring') stored = { kind, innerSteps: defaultRingInnerSteps(radiusSteps) };
        else stored = { kind: 'circle' };
      } else if (act === 'w-' || act === 'w+') {
        const cur = stored.width ?? (stored.kind === 'block' ? defaultBlockWidth(budget) : 1);
        const next = cur + (act === 'w+' ? 2 : -2);
        stored = { ...stored, width: Math.min(2 * maxSteps + 1, Math.max(1, normalizeAoeShapeWidth(next < 1 ? 1 : next))) };
      } else if (act === 'r-' || act === 'r+') {
        const cur = stored.innerSteps ?? defaultRingInnerSteps(radiusSteps);
        stored = { ...stored, innerSteps: Math.min(Math.max(1, maxSteps), Math.max(1, cur + (act === 'r+' ? 1 : -1))) };
      } else if (act === 'free-circle') {
        stored = { kind: 'free', freeAxial: buildAoeShapeKeys({ kind: 'circle' }, ctx()) };
      } else if (act === 'free-clear') {
        stored = { kind: 'free', freeAxial: [] };
      } else if (act === 'zoom-' || act === 'zoom+') {
        zoom = Math.min(4, Math.max(1, zoom * (act === 'zoom+' ? 1.5 : 1 / 1.5)));
        recompute();
        render();
        return;
      } else if (act === 'save') {
        if (!validation().ok) return;
        const out: StoredAoeShape = { kind: stored.kind };
        if (stored.kind === 'line' || stored.kind === 'block') {
          out.width = stored.width ?? (stored.kind === 'block' ? defaultBlockWidth(budget) : 1);
        }
        if (stored.kind === 'ring') out.innerSteps = stored.innerSteps ?? defaultRingInnerSteps(radiusSteps);
        if (stored.kind === 'free') out.freeAxial = [...keys];
        void saveAoeShape(params, out)
          .then(() => finish(out))
          .catch((err) => {
            console.error('Mastery System | AoE shape save failed', err);
            (globalThis as any).ui?.notifications?.error?.('AoE-Form konnte nicht gespeichert werden.');
          });
        return;
      } else if (act === 'cancel') {
        finish(null);
        return;
      } else return;
      recompute();
      refreshFills();
    }

    function onPointerDown(ev: PointerEvent): void {
      const poly = (ev.target as Element)?.closest?.('polygon[data-key]');
      if (!poly || stored.kind !== 'free') return;
      ev.preventDefault();
      const key = poly.getAttribute('data-key');
      painting = key && keys.includes(key) ? 'remove' : 'add';
      paintKey(key);
    }

    function onPointerOver(ev: PointerEvent): void {
      if (!painting) return;
      const poly = (ev.target as Element)?.closest?.('polygon[data-key]');
      if (poly) paintKey(poly.getAttribute('data-key'));
    }

    function attach(el: HTMLElement | null): void {
      if (!el || body === el) return;
      body = el;
      body.addEventListener('click', onClick);
      body.addEventListener('pointerdown', onPointerDown);
      body.addEventListener('pointerover', onPointerOver);
      window.addEventListener('pointerup', stopPaint);
      render();
    }

    recompute();
    const title = `AoE-Form: ${params.name}`;
    const api = (globalThis as any).foundry?.applications?.api;
    if (api?.ApplicationV2) {
      class AoeShapeEditorWindow extends api.ApplicationV2 {
        static DEFAULT_OPTIONS = {
          id: 'mastery-aoe-shape-editor',
          classes: ['mastery-system', 'mastery-aoe-shape-editor'],
          position: { width: 520, height: 'auto' },
          window: { title, frame: true, positioned: true, resizable: true, minimizable: false },
        };
        async _renderHTML(): Promise<string> {
          return '<div class="ms-aoe-shape-body" style="font-size:13px"></div>';
        }
        _replaceHTML(result: string, content: HTMLElement): void {
          content.innerHTML = result;
        }
        async _onRender(context: any, opts: any): Promise<void> {
          await super._onRender?.(context, opts);
          const root = (this as any).element as HTMLElement | null;
          attach(root?.querySelector?.('.ms-aoe-shape-body') as HTMLElement | null);
        }
        async _onClose(opts: any): Promise<void> {
          await super._onClose?.(opts);
          if (!closedByEditor) finish(null);
        }
      }
      const app = new AoeShapeEditorWindow();
      closeWindow = () => void app.close();
      void app.render({ force: true });
      return;
    }
    const box = document.createElement('div');
    box.className = 'ms-aoe-shape-body';
    document.body.appendChild(box);
    closeWindow = () => box.remove();
    attach(box);
  });
}
