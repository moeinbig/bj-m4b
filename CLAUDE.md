# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Persian-language (RTL) one-page site for Behzad Jamshidi, live at https://behzadjamshidi.ir. Vite + React 19 + TypeScript, plain CSS (no Tailwind), and a three.js particle scene. The page is prerendered to static HTML at build time and hydrated in the browser.

Commits from before the Vite rewrite are an older, unrelated Next.js version of the site.

## Commands

```bash
npm run dev      # Vite dev server on 0.0.0.0:3000 (no prerender; renders client-side)
npm run build    # client build + SSR build + prerender into dist/
npm start        # production server: server.js serves dist/ on 127.0.0.1:3001
npm run lint     # tsc --noEmit (type check only)
```

- **`npm run build` writes `dist/`, which the live site serves.** To test a build without publishing it, set `OUT_DIR`: `OUT_DIR=/tmp/somewhere npm run build`. Then serve it with `PORT=3107 DIST_DIR=/tmp/somewhere node server.js`.
- Build pipeline: `vite build`, then `vite build --ssr src/entry-server.tsx --outDir .ssr`, then `scripts/prerender.mjs`. The prerender script injects `render()` output into `<div id="root"></div>` and `structuredData()` JSON-LD at `<!--structured-data-->` in `index.html`, then deletes `.ssr/`.

## Production / deploy

- The pm2 process `bj` runs `/var/www/bj/server.js`. nginx (`/etc/nginx/sites-enabled/behzadjamshidi.ir.conf`) terminates TLS behind Cloudflare and proxies to `localhost:3001`.
- `server.js` reads `dist/` on every request, so a build publishes content immediately. Restart with `pm2 restart bj` only after editing `server.js`.
- **CSP:** `script-src 'self'` plus a SHA-256 hash of the inline `<script>` in `index.html`. `server.js` computes the hash from the built `index.html` and recomputes it whenever that file's mtime changes. No external origins are allowed at all; fonts and images are self-hosted. Any new external resource must be added to the CSP in `server.js`.
- **Cloudflare must not rewrite the HTML.** Its email obfuscation once replaced the email address in the prerendered markup, which breaks hydration. HTML is served with `Cache-Control: no-cache, no-transform`, and the prerender wraps `#root` in `<!--email_off-->…<!--email_on-->`. Keep both.
- GET/HEAD are allowed, plus POST /api/request for the email form. `/` serves the prerendered page; `/roshd` redirects to the growth check (Instagram link) and `/e` logs an event (see Counting visits); unknown page routes return the standalone 404 in `pages/not-found.html`. After deploying a `server.js` change, run `pm2 restart bj`. `/assets/*` is cached immutably and `/fonts/*` for 30 days.
- Headless test helpers that use `eval` (e.g. Playwright's `waitForFunction`) are blocked by the CSP. Poll with `page.evaluate` instead.

## Architecture

**Content lives in `src/data.ts`** (`PERSON`, `HERO`, `CHANNELS`, `CHECK`, `CLIENTS`, `FUNNEL`, `SERVICES`, `TRAINING`, `TRAINING_FORMATS`, `TRAINING_TOPICS`, `REQUEST_TYPES`, `ABOUT`, `CREDENTIALS`, `EXPERIENCES`, `WORK_STEPS`, `FAQ`, `EVALUATION_QUESTIONS`, `RESULT_TIERS`), with types in `src/types.ts`. The JSON-LD in `src/entry-server.tsx` (Person, ProfessionalService, FAQPage) is generated from the same data. `whatsapp(text)` and `sms(text)` build the pre-filled message links; `CHECK.name` is the growth check's one public name (it matches the Instagram DM). `ABOUT.photo` is the portrait (`public/behzad-jamshidi.webp`, 880×1100, 4:5); it fills the About card and is the Person image in JSON-LD. If it is ever emptied, the card falls back to the brand mark and JSON-LD to `brand/logo-512.png`. `TRAINING.photos` is empty until there are class photos; the gallery then appears.

**Contact channels.** `CHANNELS` in `data.ts` (WhatsApp, SMS, phone, Bale `ble.ir/behzadjamm`, Rubika `rubika.ir/behzadjamm`, Telegram, Instagram, LinkedIn, email) feeds `Channels.tsx`: icon + label buttons in Contact, icon-only circles in the footer. Bale and Rubika use generic chat icons (their own logos are not drawn).

**Logos.** `CLIENTS` logos are trimmed to their content; `h` is a per-logo display height that balances visual weight (used in the hero marquee and, ×0.85, in the timeline). `tone: "gray"` (currently unused) keeps a badge logo's own tones instead of the flat monochrome filter. The Zibafaraz file is the gem mark reduced to its line work so the flat filter shows it as an outline.

**Request form (`RequestForm.tsx`, in Contact and in `RequestDialog.tsx`).** Request type (growth consulting, clinic session, private training, team training/public course, project, other), training topic when a training type is chosen, name, business, in-person/online, note. It submits by POST /api/request to bj@kimgroup.ir, requiring either phone or email; WhatsApp, SMS, and copy remain available. The app does not persist submissions; the mail provider processes the message. Any element with `data-req="<type id>"` (e.g. the training cards) preselects the type. The header's «درخواست مشاوره» fires `bj:request`, which opens the form in a `<dialog>` with consultation preselected (without JS it is a plain link to `#request`).

**Brand.** Slogan: «فضای دیجیتالتان را روشن کنید». Section labels (`Eyebrow.tsx`) carry the power symbol as the one repeated graphic motif; icons are inline Lucide paths in `Icon.tsx`. Instagram (@behzad.jam) appears in the header (hidden under 380px), the About card, Contact and the footer. The jb power mark (charcoal #232021, zereshki #8E1B32; on dark, ivory #F3EFEE with #B05F6F). `src/components/BrandMark.tsx` draws it inline (body `currentColor`, power line `var(--power)`) in the header and About card; `public/brand/` holds the bilingual lockup in both colourways (footer), the mark files and a 512 px PNG. `favicon.svg` follows the system theme; `favicon.ico`, `favicon.png` and `apple-touch-icon.png` are rendered from it. `og-bj.jpg` is the share image.

**Counting visits.** `src/track.ts` sends `GET /e?n=…` (view, check_start, check_done, cta with channel:place from `data-track`) on the real domain only. `server.js` appends one JSON line per event to `logs/events-YYYY-MM.jsonl` (no cookies, no IPs, no answers; global cap 600/min). `npm run stats [YYYY-MM]` prints the month. `/roshd` redirects to `/?src=ig#check` for the Instagram DM; the source tag is remembered for the visit and appended to WhatsApp/SMS messages on click.

**Boot sequence.** These pieces coordinate through classes on `<html>` and `window` events:
1. The inline script in `index.html` runs before first paint. It sets `data-theme` (saved choice, else the system setting) and adds `.js`. If the app hasn't added `.ready` after 6 s, it removes `.js` so the page shows anyway. (There is no loader screen any more; text is never hidden while three.js loads.)
2. `App` mounts and adds `.ready` and `.in`. The hero headline, lead and buttons are **not** gated on this (they are the largest paint; hiding them until hydration cost about 2.5 s of LCP on a slow phone). Only the logo marquee and `[data-reveal]` elements fade in.
3. `src/scene/scene.ts` is a lazy chunk (three.js), started once the page is idle. It fires `bj:ready` once its shapes are built and listens for `bj:theme` from the theme toggle. With `saveData` or no WebGL, the stage gets `.static` (a CSS gradient) instead. (Its old loader path, `fromLogo`, is unused.)
- CSS hides elements behind `.js` only (the marquee, `[data-reveal]`), so the prerendered page is fully visible without JavaScript.

**3D scene (`src/scene/scene.ts`).** One `THREE.Points` cloud morphs between shapes stored as rows of a float `DataTexture`: cloud, logo, power, funnel, bars, globe, stairs, question mark. The vertex shader `texelFetch`es the from/to shapes and mixes them. Which shape and camera pose apply depends on the `[data-scene]` section at mid-viewport (`SECTION_SHAPE` and `KF`). Adding or reordering a section means updating those maps. The hero shows the power symbol from the mark (`POWER`) in particles only, like every other shape; the bar's particles take the accent colour. (A glossy three.js mesh version was tried and dropped; there are no lit meshes or environment map any more.) The experience stairs sit in the empty right column under the sticky heading; the training and about sections use the calm cloud so nothing sits behind their cards. The logo shape is sampled from an inline SVG of the mark (its red power line becomes the glowing particles); «؟» is drawn with the Estedad font at runtime. Particle count and frame rate drop on touch and low-memory devices. Appending `?test` to the URL lifts the per-frame time cap so headless screenshots (a few fps under software GL) settle.

**`src/fx.ts`** holds the DOM effects that sit outside React: scroll reveal and timeline fill (the numbers section and its count-up were removed). (The custom cursor, magnetic buttons, card tilt and pinned sideways services scroll were removed; services are a grid of five cards plus the «نمی‌دانید کدام لازم است؟» card: 2 columns from 900px, 3 from 1180px.) Each init returns a cleanup function, because StrictMode mounts twice in dev. Don't hide `[data-reveal]` elements with `clip-path`: Chrome then never reports them as intersecting.

## Conventions

- **RTL Persian throughout.** `<html lang="fa" dir="rtl">`; copy uses Persian digits (`toLocaleString("fa-IR")`). Logo marquees and phone numbers are forced LTR where order matters.
- **Styling** is `src/styles.css`. Theme tokens are defined on `:root[data-theme=dark|light]`. Layout breakpoints are container queries on `.site` (`@container (min-width: 900px)`), not media queries. `cqi` units size the headings.
- **Font:** Estedad variable (OFL, `public/fonts/Estedad.woff2`, preloaded in `index.html`). It isn't subset yet (128 kB).
- **Images:** brand files are in `public/brand/`; `public/og-bj.jpg` (1200×630) is the share image. The old BJ/DNA logo files were removed.
- **Layout:** the full header menu shows from a 1180px container width; below that only the brand, theme toggle and «درخواست مشاوره». Under 600px the header's Instagram icon hides; under 430px only the brand mark shows (no name). Running text (`main p`, timeline bodies, FAQ answers) is justified. Sections use 64px vertical padding on phones, 96px from 900px; no section is forced to full-screen height except the hero.
- **Footer:** brand + icon channels, quick links, services, contact details, and a copyright row (Persian year rendered at build time).
- **Section order:** hero, services, growth check, training, about, experience, work (four steps + sample funnel + FAQ), contact. The old three-step «روش کار» section was merged into the work steps; the header nav and footer quick links follow the same order.
- **Hero buttons:** «رزرو جلسه رایگان» opens the request dialog (same `bj:request` event as the header), then the growth check; a note under them carries the WhatsApp link.
- **Title:** «مشاور ارشد توسعه دیجیتال کسب‌وکار» (PERSON.role) is the on-page title (hero line, About card, footer, JSON-LD jobTitle). The search title (`<title>`, og/twitter, `SITE.title`) uses the phrase people search for: «مشاور کسب‌وکار و دیجیتال مارکتینگ در کرمان». Keep the meta description under ~155 characters.
- **Copy tone:** plain and specific, no slogans or inflated claims. The assessment feedback (`EVALUATION_QUESTIONS[].options[].feedback`) was rewritten in this tone in آبان ۱۴۰۵.
- **Experience entries** may have no logo (`logo: ""`); the date and title then stay in the first column.
- **Budget question (q12)** uses toman ranges set in آبان ۱۴۰۵; review them every ~6 months.
- `public/robots.txt` and `public/sitemap.xml` are copied as-is; bump `<lastmod>` in the sitemap when content changes.
