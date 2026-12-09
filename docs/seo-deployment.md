# SEO changes: local review only

## HTTPS redirect belongs at the edge

The documented request path is Cloudflare → nginx (TLS termination) → Express on
`127.0.0.1:3001`. The nginx vhost and Cloudflare settings are not in this
repository. Do not add a blanket redirect based on Express `req.secure`: the
Express connection is plain HTTP, and its view of the original scheme depends on
proxy configuration that is not available here. A redirect there could loop.

After reviewing the actual edge settings, configure a **single permanent redirect**
for `http://behzadjamshidi.ir/*` at Cloudflare (or at the nginx HTTP vhost if it
receives original public HTTP requests, but not both). Target the fixed origin
`https://behzadjamshidi.ir`, preserve the original path and query string, and do not
match requests already on HTTPS. At Cloudflare, use a [Single Redirect with a wildcard pattern](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/settings/#wildcard-url-redirect):

- Request URL: `http://behzadjamshidi.ir/*`
- Target URL: `https://behzadjamshidi.ir/${1}`
- Status: `301`; **Preserve query string** enabled.

Check rule order, origin TLS mode and any existing redirects before enabling it.
If nginx intercepts upstream 404 responses, leave interception off for this site
or ensure the public response still returns the intended 404 page with status 404.

## Review locally

Use two terminals in a **local checkout**, not in `/var/www/bj`:

```sh
npm ci
npm run lint
OUT_DIR=/tmp/bj-seo-dist npm run build
PORT=3107 DIST_DIR=/tmp/bj-seo-dist LOG_DIR=/tmp/bj-seo-logs npm start
```

```sh
node --test scripts/seo-smoke.mjs
```

The 404 HTML deliberately lives outside the public build tree so it is not
accessible as a standalone `200` page. A production deployment must ship
`pages/not-found.html` beside `server.js` (in the repository's `pages/` directory)
as well as the rebuilt `dist/` containing the stylesheet. The documented pm2
process must reload the changed server code when a deployment is authorized.
Do not use Vite preview to check Express routing.

## Verify after an authorized deployment

- `http://behzadjamshidi.ir/` → `301` directly to `https://behzadjamshidi.ir/`;
  HTTPS home → `200`, with its existing canonical and structured data.
- `http://behzadjamshidi.ir/roshd?src=ig` → `301` to the same path and query on
  HTTPS; HTTPS `/roshd` keeps its existing `302` to `/?src=ig#check`.
- HTTP test path with a query → `301` preserving the path and query; its HTTPS
  target → `404` with the distinct Persian error page, not homepage markup.
- Verify `robots.txt` and `sitemap.xml` still return `200` over HTTPS. The sitemap
  remains home-only; do not add fragment links or the error page. Review `lastmod`
  at publication if page content has materially changed.

Standalone service pages would need substantive, verified content per service,
real prerendered routes with self-canonicals, crawlable internal links and sitemap
entries. Keep existing homepage anchors working. This patch does not add URLs or
invent service details, results, or portfolio examples.
