/**
 * @vitest-environment jsdom
 *
 * ApplicationV2 keeps the app root (`this.element`) across renders and only swaps
 * the part contents. A delegated jQuery handler bound on that root in
 * `activateListeners` therefore piles up: after N renders one click runs it N times.
 * Every root-delegated `.on(event, selector, …)` must use a namespace that is
 * `.off()`-ed first (directly before, or earlier in the same method).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import jQueryFactory from 'jquery';

const ROOT = path.resolve(__dirname, '..');
const SHEETS = ['src/sheets/character-sheet.ts', 'src/sheets/npc-sheet.ts', 'src/sheets/summon-sheet.ts'];

describe('sheet listener idempotency', () => {
  // With a global window the jquery module exports jQuery itself, otherwise a factory.
  const mod = jQueryFactory as any;
  const $ = (mod?.fn?.jquery ? mod : mod(window)) as JQueryStatic;

  function bindLikeOldCode(root: HTMLElement, onClick: () => void) {
    $(root).on('click', '[data-action="x"]', onClick);
  }
  function bindLikeNewCode(root: HTMLElement, onClick: () => void) {
    $(root).off('click.msTest').on('click.msTest', '[data-action="x"]', onClick);
  }
  function renderParts(root: HTMLElement) {
    // HandlebarsApplicationMixin replaces the part content, not the root.
    root.innerHTML = '<div class="part"><button data-action="x">x</button></div>';
  }

  it('reproduces the pile-up of un-namespaced delegated handlers', () => {
    const root = document.createElement('div');
    let calls = 0;
    for (let i = 0; i < 3; i++) {
      renderParts(root);
      bindLikeOldCode(root, () => calls++);
    }
    root.querySelector('button')!.click();
    expect(calls).toBe(3);
  });

  it('namespaced off/on keeps exactly one handler across renders', () => {
    const root = document.createElement('div');
    let calls = 0;
    for (let i = 0; i < 3; i++) {
      renderParts(root);
      bindLikeNewCode(root, () => calls++);
    }
    root.querySelector('button')!.click();
    expect(calls).toBe(1);
  });

  for (const rel of SHEETS) {
    it(`${rel}: every delegated handler on the root is namespaced and cleared`, () => {
      const file = path.join(ROOT, rel);
      if (!fs.existsSync(file)) return;
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      const offenders: string[] = [];
      const delegated = /\b(html|\$html|\$root)\.on\(\s*['"]([a-z]+)(\.[A-Za-z]+)?['"]\s*,\s*['"`]/;
      lines.forEach((line, i) => {
        const m = delegated.exec(line);
        if (!m) return;
        const [, , event, ns] = m;
        if (!ns) {
          offenders.push(`${rel}:${i + 1} ${line.trim()}`);
          return;
        }
        // The same namespace must be cleared on this line or within the 120 lines before it.
        const window = lines.slice(Math.max(0, i - 120), i + 1).join('\n');
        const cleared =
          window.includes(`.off('${event}${ns}'`) || window.includes(`.off("${event}${ns}"`);
        if (!cleared) offenders.push(`${rel}:${i + 1} ${line.trim()}`);
      });
      expect(offenders).toEqual([]);
    });
  }
});
