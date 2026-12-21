/**
 * @vitest-environment jsdom
 *
 * Character sheet split into a frame part + one part per tab. These tests mimic
 * HandlebarsApplicationMixin#_replaceHTML (replace prior part element in place,
 * else append) around our lift / slot helpers, and check the template split.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { liftKeptTabParts, slotTabParts } from '../src/sheets/sheet-tab-parts';

const TABS = ['attributes', 'skills', 'powers', 'equipment', 'disadvantages', 'summons', 'rituals', 'minor-magic', 'memories'];
const PART_ID = (t: string) => `tab${t.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('')}`;
const IDS = TABS.map(PART_ID);

function el(html: string): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
}
function shellHtml(stamp: string): string {
  return `<div class="character-sheet-root" data-stamp="${stamp}"><header class="sheet-header"></header><section class="sheet-body">${TABS.map(
    (t) => `<div class="tab ${t}" data-tab="${t}" data-ms-tab-slot="${PART_ID(t)}"></div>`,
  ).join('')}<div class="ms-pending-changes-bar"></div></section></div>`;
}
function tabHtml(t: string, stamp: string): string {
  return `<div class="tab ${t}" data-tab="${t}" data-stamp="${stamp}"><input name="field.${t}"></div>`;
}
/** Foundry's part swap. */
let directChildrenOnly = false;
function foundrySwap(result: Record<string, HTMLElement>, content: HTMLElement): void {
  for (const [id, node] of Object.entries(result)) {
    const prior = directChildrenOnly
      ? content.querySelector(`:scope > [data-application-part="${id}"]`)
      : content.querySelector(`[data-application-part="${id}"]`);
    node.dataset.applicationPart = id;
    if (prior) prior.replaceWith(node);
    else content.appendChild(node);
  }
}
function render(content: HTMLElement, parts: string[], stamp: string): void {
  const result: Record<string, HTMLElement> = {};
  for (const id of parts) {
    if (id === 'shell') result.shell = el(shellHtml(stamp));
    else result[id] = el(tabHtml(TABS[IDS.indexOf(id)], stamp));
  }
  const kept = liftKeptTabParts(content, result, IDS);
  foundrySwap(result, content);
  slotTabParts(content, IDS, kept, result);
}
function tabOrder(content: HTMLElement): string[] {
  return Array.from(content.querySelectorAll('.sheet-body > .tab')).map((t) => (t as HTMLElement).dataset.tab!);
}

describe('tab parts are placed exactly where the single template had them', () => {
  it('first render: every tab sits in the scroll body, in order, no slots left', () => {
    const content = document.createElement('div');
    render(content, ['shell', ...IDS], 'r1');
    expect(content.children.length).toBe(1);
    expect(tabOrder(content)).toEqual(TABS);
    expect(content.querySelectorAll('[data-ms-tab-slot]').length).toBe(0);
    expect(content.querySelector('.sheet-body > .ms-pending-changes-bar')).not.toBeNull();
  });

  it('frame + visible tab re-render keeps the other tabs (same nodes, listeners intact)', () => {
    const content = document.createElement('div');
    render(content, ['shell', ...IDS], 'r1');
    const skillsBefore = content.querySelector('.tab.skills') as HTMLElement;
    let clicks = 0;
    skillsBefore.addEventListener('click', () => clicks++);
    render(content, ['shell', 'tabPowers'], 'r2');
    expect((content.querySelector('.character-sheet-root') as HTMLElement).dataset.stamp).toBe('r2');
    expect((content.querySelector('.tab.powers') as HTMLElement).dataset.stamp).toBe('r2');
    const skillsAfter = content.querySelector('.tab.skills') as HTMLElement;
    expect(skillsAfter).toBe(skillsBefore);
    expect(skillsAfter.dataset.stamp).toBe('r1');
    skillsAfter.click();
    expect(clicks).toBe(1);
    expect(tabOrder(content)).toEqual(TABS);
    expect(content.querySelectorAll('[data-application-part]').length).toBe(1 + TABS.length);
    expect(content.querySelectorAll('[data-ms-tab-slot]').length).toBe(0);
  });

  it('a tab-only render replaces that tab in place', () => {
    const content = document.createElement('div');
    render(content, ['shell', ...IDS], 'r1');
    render(content, ['tabEquipment'], 'r3');
    expect((content.querySelector('.tab.equipment') as HTMLElement).dataset.stamp).toBe('r3');
    expect((content.querySelector('.character-sheet-root') as HTMLElement).dataset.stamp).toBe('r1');
    expect(tabOrder(content)).toEqual(TABS);
  });

  it('many partial renders in a row never duplicate or lose a tab', () => {
    const content = document.createElement('div');
    render(content, ['shell', ...IDS], 'r0');
    IDS.forEach((id, i) => render(content, ['shell', id], `p${i}`));
    expect(tabOrder(content)).toEqual(TABS);
    expect(content.querySelectorAll('[data-application-part]').length).toBe(1 + TABS.length);
    IDS.forEach((id, i) => {
      expect((content.querySelector(`[data-application-part="${id}"]`) as HTMLElement).dataset.stamp).toBe(`p${i}`);
    });
  });
});

describe('same results when Foundry only replaces direct children of the window', () => {
  it('partial renders still replace nested tabs in place, without duplicates', () => {
    directChildrenOnly = true;
    try {
      const content = document.createElement('div');
      render(content, ['shell', ...IDS], 'r1');
      render(content, ['tabEquipment'], 'r2');
      render(content, ['shell', 'tabPowers'], 'r3');
      expect(content.children.length).toBe(1);
      expect(tabOrder(content)).toEqual(TABS);
      expect(content.querySelectorAll('[data-application-part]').length).toBe(1 + TABS.length);
      expect((content.querySelector('.tab.equipment') as HTMLElement).dataset.stamp).toBe('r2');
      expect((content.querySelector('.tab.powers') as HTMLElement).dataset.stamp).toBe('r3');
    } finally {
      directChildrenOnly = false;
    }
  });
});

describe('template split', () => {
  const dir = path.resolve(__dirname, '../templates/actor/character-sheet');
  const balance = (s: string) => (s.match(/<div\b/g) ?? []).length - (s.match(/<\/div>/g) ?? []).length;

  it('each tab template is one balanced <div class="tab …" data-tab="…"> element', () => {
    for (const t of TABS) {
      const src = fs.readFileSync(path.join(dir, `tab-${t}.hbs`), 'utf8');
      expect(src.trimStart().startsWith(`<div class="tab ${t}" data-group="primary" data-tab="${t}">`)).toBe(true);
      expect(balance(src)).toBe(0);
      expect(src.trimEnd().endsWith('</div>')).toBe(true);
    }
  });

  it('the frame has one slot per tab part and is balanced', () => {
    const src = fs.readFileSync(path.join(dir, 'shell.hbs'), 'utf8');
    for (const id of IDS) expect(src).toContain(`data-ms-tab-slot="${id}"`);
    expect(balance(src)).toBe(0);
    expect(src.trimStart().startsWith('<div class="character-sheet-root')).toBe(true);
  });

  it('the sheet class registers every template and preloads them', () => {
    const sheet = fs.readFileSync(path.resolve(__dirname, '../src/sheets/character-sheet.ts'), 'utf8');
    const mod = fs.readFileSync(path.resolve(__dirname, '../src/module.ts'), 'utf8');
    for (const f of ['shell', ...TABS.map((t) => `tab-${t}`)]) {
      const p = `systems/mastery-system/templates/actor/character-sheet/${f}.hbs`;
      expect(sheet).toContain(p);
      expect(mod).toContain(p);
      expect(fs.existsSync(path.join(dir, `${f}.hbs`))).toBe(true);
    }
    for (const id of IDS) expect(sheet).toContain(`${id}: {`);
  });
});
