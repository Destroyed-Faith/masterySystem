// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ALL_POWER_TEMPLATES } from '../src/utils/powers/index';
import { parseAoERadius, parseAoEShape } from '../src/radial-menu/options';
import { openAoeShapeEditor, powerItemRadiusAoeInfo, describeStoredAoeShape } from '../src/aoe-shape/aoe-shape-editor';

const parse = { radius: parseAoERadius as any, shape: parseAoEShape as any };
const power = (templateId: string, level: number) => ({
  type: 'power',
  name: templateId,
  system: { templateId, level, powerType: 'active' },
});

describe('Which Powers get the AoE button', () => {
  it('Melee AoE Specials are Self AoEs with their printed radius', () => {
    const info = powerItemRadiusAoeInfo(power('active-melee-aoe-damage-t3', 3), ALL_POWER_TEMPLATES as any[], parse);
    expect(info?.selfAnchored).toBe(true);
    expect(info!.radiusM).toBeGreaterThan(0);
  });

  it('Ranged AoE Specials are placed AoEs', () => {
    const info = powerItemRadiusAoeInfo(power('active-ranged-aoe-damage-t3', 3), ALL_POWER_TEMPLATES as any[], parse);
    expect(info?.selfAnchored).toBe(false);
    expect(info!.radiusM).toBeGreaterThan(0);
  });

  it('single-target Actives get no AoE button', () => {
    expect(powerItemRadiusAoeInfo(power('active-melee-weapon-single', 3), ALL_POWER_TEMPLATES as any[], parse)).toBeNull();
  });

  it('labels', () => {
    expect(describeStoredAoeShape(null)).toBe('Circle');
    expect(describeStoredAoeShape({ kind: 'line', width: 3 })).toBe('Line (width 3)');
  });
});

describe('AoE shape editor', () => {
  let updates: any[];
  let item: any;
  beforeEach(() => {
    updates = [];
    item = {
      flags: {},
      update: async (d: any) => {
        updates.push(d);
      },
    };
    (globalThis as any).game = { user: { isGM: false } };
    (globalThis as any).ui = { notifications: { warn() {}, info() {}, error() {} } };
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });
  const body = () => document.querySelector('.ms-aoe-shape-body') as HTMLElement;
  const click = (sel: string) => (body().querySelector(sel) as HTMLElement).click();

  it('shows the budget and saves a Line on the Power', async () => {
    const p = openAoeShapeEditor({ item, name: 'Beam', radiusM: 2, selfAnchored: true });
    expect(body().textContent).toContain('19 / 19');
    expect(body().querySelectorAll('polygon[data-key]').length).toBe(1 + 3 * 8 * 9); // 4 × radius map
    click('[data-kind="line"]');
    click('[data-act="w+"]');
    click('[data-act="save"]');
    expect(await p).toEqual({ kind: 'line', width: 3 });
    expect(updates[0]).toEqual({ 'flags.mastery-system.aoeShape': { kind: 'line', width: 3 } });
  });

  it('free painting: gaps block saving, a connected shape saves its cells', async () => {
    const p = openAoeShapeEditor({ item, name: 'Paint', radiusM: 1, selfAnchored: true });
    click('[data-kind="free"]');
    click('[data-act="free-clear"]');
    const paint = (key: string) => {
      const poly = body().querySelector(`polygon[data-key="${key}"]`)!;
      poly.dispatchEvent(new (window as any).PointerEvent('pointerdown', { bubbles: true }));
      window.dispatchEvent(new (window as any).PointerEvent('pointerup'));
    };
    paint('1,0');
    paint('3,0');
    expect((body().querySelector('[data-act="save"]') as HTMLButtonElement).disabled).toBe(true);
    expect(body().textContent).toContain('must be connected');
    paint('2,0');
    click('[data-act="save"]');
    const out = await p;
    expect(out?.kind).toBe('free');
    expect(out?.freeAxial?.sort()).toEqual(['1,0', '2,0', '3,0']);
  });

  it('artifact rows store the shape per row with who set it', async () => {
    (globalThis as any).game.user.isGM = true;
    const p = openAoeShapeEditor({ item, optionKey: 'moon-1', name: 'Moon', radiusM: 2, selfAnchored: false });
    click('[data-kind="ring"]');
    click('[data-act="save"]');
    await p;
    expect(updates[0]).toEqual({
      'flags.mastery-system.aoeShapeLocks.moon-1': { kind: 'ring', innerSteps: 2, setBy: 'gm' },
    });
  });

  it('cancel stores nothing', async () => {
    const p = openAoeShapeEditor({ item, name: 'X', radiusM: 2, selfAnchored: true });
    click('[data-kind="block"]');
    click('[data-act="cancel"]');
    expect(await p).toBeNull();
    expect(updates).toEqual([]);
  });
});
