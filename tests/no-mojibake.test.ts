/**
 * Guard against double-encoded UTF-8 ("â€”" instead of "—", "Ã¤" instead of "ä").
 * token-action-selector.ts had 34 such lines, visible in chat cards and toasts.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');
const DIRS = ['src', 'templates', 'lang', 'styles'];
const EXT = /\.(ts|hbs|html|json|css)$/;
// Lead byte of a UTF-8 sequence read as cp1252, followed by a continuation byte read the same way.
const MOJIBAKE = /[ÂÃâ][\u0080-\u00bf\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178]/;

function walk(dir: string, out: string[]): void {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (EXT.test(name)) out.push(p);
  }
}

describe('no double-encoded UTF-8 in shipped text', () => {
  it('src / templates / lang / styles are clean', () => {
    const files: string[] = [];
    for (const d of DIRS) {
      const abs = path.join(ROOT, d);
      if (fs.existsSync(abs)) walk(abs, files);
    }
    const hits: string[] = [];
    for (const f of files) {
      const lines = fs.readFileSync(f, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (MOJIBAKE.test(line)) hits.push(`${path.relative(ROOT, f)}:${i + 1}`);
      });
    }
    expect(hits).toEqual([]);
  });
});
