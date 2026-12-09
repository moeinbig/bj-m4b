import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import {createMailFormRouter} from './mail-form.js';
import {fileURLToPath} from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// DIST_DIR points a test instance at another build; production serves ./dist.
const dist = process.env.DIST_DIR ? path.resolve(process.env.DIST_DIR) : path.join(__dirname, 'dist');

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '127.0.0.1';

const app = express();

// Behind nginx: trust exactly one proxy hop so req.ip reflects X-Forwarded-For.
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.disable('etag');

const indexFile = path.join(dist, 'index.html');
const notFoundFile = path.join(__dirname, 'pages', 'not-found.html');

// index.html carries one small inline script (theme + loader, runs before first paint).
// Allow it by hash, recomputed whenever a new build replaces index.html.
let cspCache = {mtime: 0, value: ''};
function csp() {
  let mtime = 0;
  try {
    mtime = fs.statSync(indexFile).mtimeMs;
  } catch {}
  if (mtime !== cspCache.mtime) {
    let hashes = [];
    try {
      const html = fs.readFileSync(indexFile, 'utf8');
      hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map(
        (m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`
      );
    } catch {}
    cspCache = {
      mtime,
      value: [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "form-action 'self'",
        ["script-src 'self'", ...hashes].join(' '),
        // React sets inline style attributes (CSS custom properties).
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        // three.js builds textures from canvas/data: URLs.
        "img-src 'self' data: blob:",
        "worker-src 'self' blob:",
        "connect-src 'self'",
        "manifest-src 'self'",
      ].join('; '),
    };
  }
  return cspCache.value;
}

app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', csp());
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
});

// SMTP credentials live only in the server environment. Never disable TLS verification.
// Without a password the endpoint reports unavailable, rather than pretending to send.
const mailer = process.env.SMTP_PASSWORD ? nodemailer.createTransport({
  host: 'mail.kimgroup.ir', port: 465, secure: true,
  auth: {user: 'bj@kimgroup.ir', pass: process.env.SMTP_PASSWORD},
  connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
}) : null;
app.use(createMailFormRouter({sendMail: mailer ? (message) => mailer.sendMail(message) : null}));

// Other routes remain GET/HEAD only.
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  res.set('Allow', 'GET, HEAD').status(405).type('text/plain').send('Method Not Allowed');
});

// Hashed build output is safe to cache forever; everything else revalidates.
app.use(
  '/assets',
  express.static(path.join(dist, 'assets'), {
    immutable: true,
    maxAge: '1y',
    fallthrough: false,
    index: false,
  })
);

app.use(
  '/fonts',
  express.static(path.join(dist, 'fonts'), {maxAge: '30d', fallthrough: false, index: false})
);

app.use(
  express.static(dist, {
    maxAge: '1h',
    index: false,
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-transform');
      }
    },
  })
);

app.get('/healthz', (_req, res) => res.type('text/plain').send('ok'));

// Short link for the Instagram DM («رشد»): opens the growth check and tags the visit as coming from Instagram.
app.get('/roshd', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.redirect(302, '/?src=ig#check');
});

// First-party visit/click counter (see src/track.ts). One JSON line per event in logs/events-YYYY-MM.jsonl.
// No cookies, no IP addresses, no assessment answers. Summarise with `npm run stats`.
const logDir = process.env.LOG_DIR || path.join(__dirname, 'logs');
fs.mkdirSync(logDir, {recursive: true});
const field = (v, max = 24) => String(v ?? '').replace(/[^\w:.-]/g, '').slice(0, max);
let budget = {minute: 0, left: 0};
app.get('/e', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  // Global cap of 600 events a minute, so a script can't fill the disk.
  const minute = Math.floor(Date.now() / 60000);
  if (budget.minute !== minute) budget = {minute, left: 600};
  const ev = {t: new Date().toISOString(), n: field(req.query.n), s: field(req.query.s), d: field(req.query.d, 1), c: field(req.query.c), p: field(req.query.p)};
  if (ev.n && budget.left-- > 0) {
    fs.appendFile(path.join(logDir, `events-${ev.t.slice(0, 7)}.jsonl`), JSON.stringify(ev) + '\n', () => {});
  }
  res.status(204).end();
});

// One prerendered page. Unknown routes use a standalone 404, not the homepage.
// no-transform: Cloudflare must not rewrite the prerendered HTML (e.g. email obfuscation),
// or React's hydration no longer matches it.
app.get('/', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.sendFile(indexFile);
});
app.use((_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.status(404).sendFile(notFoundFile);
});

const server = app.listen(PORT, HOST, () => {
  console.log(`bj listening on http://${HOST}:${PORT}`);
});

// Longer than nginx's 75s default keepalive so we don't race it into 502s.
server.keepAliveTimeout = 80_000;
server.headersTimeout = 90_000;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
