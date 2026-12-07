// Renders the app to static HTML after `vite build`, so crawlers and link previews get the
// full page without running JavaScript. The client then hydrates it (src/main.tsx).
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.env.OUT_DIR || 'dist');
const ssr = path.join(root, '.ssr');

const {render, structuredData} = await import(pathToFileURL(path.join(ssr, 'entry-server.js')).href);

const file = path.join(out, 'index.html');
const template = await fs.readFile(file, 'utf8');
const json = JSON.stringify(structuredData()).replace(/</g, '\\u003c');

for (const marker of ['<div id="root"></div>', '<!--structured-data-->']) {
  if (!template.includes(marker)) throw new Error(`prerender: ${marker} not found in index.html`);
}
const html = template
  // email_off: stop Cloudflare's email obfuscation rewriting the markup React hydrates.
  .replace('<div id="root"></div>', `<!--email_off--><div id="root">${render()}</div><!--email_on-->`)
  .replace('<!--structured-data-->', `<script type="application/ld+json">${json}</script>`);

await fs.writeFile(file, html);
await fs.rm(ssr, {recursive: true, force: true});
console.log(`prerendered ${path.relative(root, file)} (${(html.length / 1024).toFixed(0)} kB)`);
