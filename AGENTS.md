# AGENTS.md

Persian (RTL) one-page site at https://behzadjamshidi.ir. Vite + React 19 + TypeScript, plain CSS, three.js particle scene. Prerendered to static HTML and hydrated client-side. `dist/` is what production serves.

## Commands

```
npm install
npm run dev      # Vite dev server on 0.0.0.0:3000, client-side only, no prerender
npm run build    # vite build -> vite build --ssr -> scripts/prerender.mjs (writes dist/)
npm start        # NODE_ENV=production node server.js, serves dist/ on 127.0.0.1:3001
npm run preview  # vite preview
npm run lint     # tsc --noEmit (typecheck only)
npm run stats    # prints current-month event log summary; npm run stats -- 2026-11
npm run clean    # rm -rf dist .ssr
```

- Build order matters: `vite build`, then SSR build into `.ssr`, then `scripts/prerender.mjs` injects rendered HTML into `<div id="root"></div>` and JSON-LD at `<!--structured-data-->`, then deletes `.ssr/`. Run all three via `npm run build`.
- `OUT_DIR=/tmp/out npm run build` writes the test build elsewhere; serve with `PORT=3107 DIST_DIR=/tmp/out node server.js`.
- TypeScript: `allowImportingTsExtensions: true`, `moduleDetection: force`, `noEmit`. `tsconfig` includes only `src` and `vite.config.ts`.

## Deploy / production

- pm2 process `bj` runs `/var/www/bj/server.js`; nginx terminates TLS behind Cloudflare and proxies to localhost:3001. `server.js` reads `dist/` on every request, so a build publishes immediately. Restart (`pm2 restart bj`) only after editing `server.js`.
- `server.js` env: `DIST_DIR`, `PORT`, `HOST`, `LOG_DIR` (defaults `./dist`, `127.0.0.1:3001`, `./logs`).
- GET/HEAD allowed, plus POST /api/request for the email form. `/` serves the prerendered page; `/roshd` redirects to `/?src=ig#check`; `/e?n=…` logs one JSON line to `logs/events-YYYY-MM.jsonl` (600/min global cap, no cookies/IPs); unknown page routes return the standalone 404 in `pages/not-found.html`. `/assets/*` cached 1y immutable, `/fonts/*` 30d, HTML `no-cache, no-transform`.
- **CSP:** `script-src 'self'` plus a SHA-256 hash of the inline `<script>` in built `index.html`, recomputed on mtime change. **No external origins at all** — fonts and images are self-hosted. Any new external resource must be added to the CSP in `server.js`.
- **Cloudflare must not rewrite the HTML** (its email obfuscation once broke hydration). HTML is served `Cache-Control: no-cache, no-transform`; prerender wraps `#root` in `<!--email_off-->…<!--email_on-->`. Keep both.
- Headless helpers using `eval` (e.g. Playwright `waitForFunction`) are blocked by CSP. Poll with `page.evaluate` instead.
- `public/robots.txt` and `public/sitemap.xml` are copied as-is; bump `<lastmod>` in sitemap when content changes.

## Code gotchas

- Content lives in `src/data.ts`; types in `src/types.ts`. JSON-LD (`src/entry-server.tsx`) is generated from the same data.
- Request form posts to /api/request for email; WhatsApp/SMS links and copy remain available. The server does not persist submissions; SMTP providers process email. `data-req="<type id>"` preselects a type; header «درخواست مشاوره» fires `bj:request`.
- `src/scene/scene.ts` is a lazy three.js chunk (~500 KB raw); shapes/camera poses are keyed by `[data-scene]` (`SECTION_SHAPE` / `KF` maps). Adding/reordering a section means updating those maps. `?test` lifts the per-frame cap for headless screenshots.
- `src/fx.ts` holds DOM effects outside React; each init returns a cleanup (StrictMode mounts twice in dev). Don't hide `[data-reveal]` with `clip-path` — Chrome never reports them as intersecting.
- three.js builds textures from canvas/data: URLs — reflected in CSP (`img-src 'self' data: blob:`).

## Conventions

- RTL Persian: `<html lang="fa" dir="rtl">`; Persian digits via `toLocaleString("fa-IR")`; marquees/phone numbers forced LTR where order matters.
- Styling: `src/styles.css`; theme tokens on `:root[data-theme=dark|light]`; container queries on `.site` (`@container (min-width: 900px)`), not media queries; `cqi` units for headings.
- Font: Estedad variable, self-hosted `public/fonts/Estedad.woff2` (128 kB, not subset, preloaded in `index.html`).
- Favicons rendered from `public/favicon.svg` (follows system theme).
- Copy tone: plain and specific, no slogans. Section order: hero, services, growth check, training, about, experience, work, contact.
- `npm run lint`, `node --test tests/mail-form.test.js`, and `node --test scripts/seo-smoke.mjs` (against a running production server) verify the changes.
