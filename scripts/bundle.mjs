/**
 * Bundle src/module.ts into dist/ with esbuild.
 *
 * Foundry used to load ~470 separate ES modules on startup, along import chains
 * up to 34 levels deep (one network round per level). The bundle ships the
 * startup code as a few files and keeps dynamic `import()` targets as lazy chunks.
 *
 * Type checking stays with `tsc --noEmit` (see the `build` script).
 */
import { build } from 'esbuild';
import { rmSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outdir = join(root, 'dist');

rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });

const result = await build({
  absWorkingDir: root,
  entryPoints: { module: 'src/module.ts' },
  outdir,
  bundle: true,
  splitting: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  chunkNames: 'chunks/[name]-[hash]',
  sourcemap: 'linked',
  // Whitespace/syntax only: identifiers and class names stay readable in errors.
  minifyWhitespace: true,
  minifySyntax: true,
  keepNames: true,
  legalComments: 'none',
  // Foundry-served absolute paths stay runtime imports.
  external: ['systems/*', 'node:*'],
  logLevel: 'warning',
  metafile: true,
});

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) files.push(p);
  }
};
walk(outdir);
const bytes = files.reduce((n, f) => n + statSync(f).size, 0);
console.log(`Bundled ${Object.keys(result.metafile.inputs).length} modules into ${files.length} files (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
