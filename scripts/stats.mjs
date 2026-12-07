// Monthly summary of the first-party event log written by server.js (GET /e).
// usage: npm run stats            -> current month
//        npm run stats -- 2026-11 -> a given month
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.env.LOG_DIR || path.join(root, 'logs');
const month = process.argv[2] || new Date().toISOString().slice(0, 7);
const file = path.join(dir, `events-${month}.jsonl`);
if (!fs.existsSync(file)) {
  console.log(`No events for ${month} (${file})`);
  process.exit(0);
}
const events = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => {
  try { return JSON.parse(l); } catch { return null; }
}).filter(Boolean);

const count = (list, key) => list.reduce((m, e) => m.set(key(e), (m.get(key(e)) || 0) + 1), new Map());
const show = (title, map) => {
  console.log(`\n${title}`);
  [...map].sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`  ${String(v).padStart(6)}  ${k}`));
};
const views = events.filter((e) => e.n === 'view');
const starts = events.filter((e) => e.n === 'check_start');
const done = events.filter((e) => e.n === 'check_done');
const ctas = events.filter((e) => e.n === 'cta');
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '-');

console.log(`Month ${month}: ${views.length} page views`);
show('Views by source (s=ig is the Instagram link /roshd)', count(views, (e) => e.s || '-'));
show('Views by device (m = phone, d = desktop)', count(views, (e) => e.d || '-'));
console.log(`\nGrowth check: ${starts.length} started (${pct(starts.length, views.length)} of views), ${done.length} finished (${pct(done.length, starts.length)} of starts)`);
show('Growth check finished, by source', count(done, (e) => e.s || '-'));
show('Contact clicks by channel (wa, sms, tel, tg, copy, check)', count(ctas, (e) => e.c || '-'));
show('Contact clicks by channel and place', count(ctas, (e) => `${e.c}:${e.p}`));
show('Contact clicks by source', count(ctas, (e) => e.s || '-'));
