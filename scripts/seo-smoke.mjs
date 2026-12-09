import assert from 'node:assert/strict';
import {test} from 'node:test';

// Run against the production Express server with a fresh local build, not Vite preview.
const origin = `http://127.0.0.1:${Number(process.env.PORT || 3107)}`;
const site = 'https://behzadjamshidi.ir/';
const request = (path, options) => fetch(new URL(path, origin), {redirect: 'manual', ...options});

test('homepage is prerendered with canonical, structured data and service anchors', async () => {
  const res = await request('/?src=ig');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control'), /no-transform/);
  const html = await res.text();
  assert.ok(html.includes(`<link rel="canonical" href="${site}"`));
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /<h2 id="services-title"[^>]*>خدمات مشاوره و آموزش<\/h2>/);
  for (const id of ['services', 'service-growth', 'service-brand', 'service-tech', 'service-clinic', 'service-training', 'check', 'request']) {
    assert.ok(html.includes(`id="${id}"`), `missing anchor #${id}`);
  }
  const jsonLd = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
  assert.ok(jsonLd);
  assert.ok(JSON.parse(jsonLd[1])['@graph'].some((item) => item['@type'] === 'ProfilePage' && item.url === site));
});

test('unknown page GET and HEAD send 404, not homepage metadata or UI', async () => {
  for (const path of ['/seo-smoke/not-found?src=test', '/pages/not-found.html']) {
    const res = await request(path);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('location'), null);
    assert.match(res.headers.get('content-type'), /^text\/html/);
    assert.match(res.headers.get('cache-control'), /no-transform/);
    assert.ok(res.headers.get('content-security-policy'));
    const html = await res.text();
    assert.match(html, /<html lang="fa" dir="rtl">/);
    assert.match(html, /<title>صفحه پیدا نشد \| بهزاد جمشیدی<\/title>/);
    assert.match(html, /<h1\b[^>]*>صفحه پیدا نشد<\/h1>/);
    assert.match(html, /href="\/"/);
    assert.match(html, /href="\/#services"/);
    assert.doesNotMatch(html, /rel="canonical"|application\/ld\+json|id="root"|<script\b/);
    const head = await request(path, {method: 'HEAD'});
    assert.equal(head.status, 404);
    assert.equal(head.headers.get('content-length'), res.headers.get('content-length'));
    assert.equal(await head.text(), '');
  }
});

test('static assets, robots, and sitemap remain accessible', async () => {
  const css = await request('/not-found.css');
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /^text\/css/);
  await css.text();
  const font = await request('/fonts/Estedad.woff2', {method: 'HEAD'});
  assert.equal(font.status, 200);
  const robots = await request('/robots.txt');
  assert.equal(robots.status, 200);
  assert.ok((await robots.text()).includes(`Sitemap: ${site}sitemap.xml`));
  const sitemap = await request('/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.deepEqual([...((await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g))].map((match) => match[1]), [site]);
  assert.equal((await request('/assets/seo-smoke-missing.js', {method: 'HEAD'})).status, 404);
});

test('health, Instagram redirect, event endpoint and method restriction still work', async () => {
  const health = await request('/healthz');
  assert.equal(health.status, 200);
  assert.equal(await health.text(), 'ok');
  const roshd = await request('/roshd');
  assert.equal(roshd.status, 302);
  assert.equal(roshd.headers.get('location'), '/?src=ig#check');
  await roshd.text();
  assert.equal((await request('/e')).status, 204);
  const post = await request('/', {method: 'POST'});
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  await post.text();
});
