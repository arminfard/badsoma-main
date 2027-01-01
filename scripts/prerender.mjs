// Renders the page to HTML at build time, so it reads and links correctly before (or without)
// JavaScript.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'vite';
import { today } from '../shared/content.ts';

const outDir = new URL('../node_modules/.prerender/', import.meta.url);
const page = new URL('../dist/index.html', import.meta.url);

await build({
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  define: { __BUILD_DATE__: JSON.stringify(today()) },
  build: { ssr: 'src/prerender.tsx', outDir: outDir.pathname, emptyOutDir: true },
});
const { render } = await import(new URL('prerender.js', outDir).href);

const html = await readFile(page, 'utf8');
if (!html.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> marker');
await writeFile(page, html.replace('<!--app-->', () => render()));
await rm(outDir, { recursive: true });
console.log('prerendered dist/index.html');
