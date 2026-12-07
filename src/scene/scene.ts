import * as THREE from 'three';

// Lazy-loaded: imported from App after first paint, never during prerender.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || ((navigator as any).deviceMemory || 8) <= 4;
// `?test` lets headless screenshots (a few fps under software GL) take real time steps.
const MAX_DT = /[?&]test/.test(location.search) ? 1 : 0.05;
const root = document.documentElement;

// One particle cloud morphs between these shapes. Each shape is a row block in a float texture.
const W = 128, ROWS = lowEnd || coarse ? 56 : 96, N = W * ROWS;
const SHAPES = ['cloud', 'logo', 'power', 'funnel', 'bars', 'globe', 'stairs', 'question'];
const SECTION_SHAPE: Record<string, string> = { hero: 'power', approach: 'funnel', numbers: 'bars', services: 'globe', training: 'cloud', about: 'cloud', experience: 'stairs', check: 'question', work: 'power', contact: 'logo' };
// The power symbol from the jb mark, drawn in particles: ring radius R with a gap of `gap` radians at the top, and the bar through it.
// Proportions follow the mark (ring r=40, bar from 50 to 6 units above the ring's centre).
const POWER = { R: 3, tube: 0.36, gap: Math.PI / 3, barR: 0.36, barBot: 0.45, barTop: 3.75 };

// Where the object sits and where the camera looks from, per section.
const KF = {
  desktop: {
    loader:     { x: 0,    y: 0.3,  z: 0,  s: 1.15, rz: 0,    spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    hero:       { x: -3.6, y: -0.2, z: 0,  s: 1.1,  rz: 0,    spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    approach:   { x: -3.7, y: 0.6,  z: 0,  s: 0.95, rz: 0,    spin: 0,   mesh: 0, camY: 4.5, dist: 14 },
    numbers:    { x: 0,    y: -2.6, z: -2, s: 1.05, rz: 0,    spin: 0.35, mesh: 0, camY: 2,  dist: 15 },
    services:   { x: 0,    y: 0.3,  z: -4, s: 1.7,  rz: 0.12, spin: 1,   mesh: 0, camY: 0.8, dist: 15 },
    training:   { x: 0,    y: 0,    z: -2, s: 0.8,  rz: 0,    spin: 0.6, mesh: 0, camY: 0,   dist: 15 },
    about:      { x: 0,    y: 0,    z: -2, s: 0.8,  rz: 0,    spin: 0.6, mesh: 0, camY: 0,   dist: 15 },
    experience: { x: 5.2,  y: -2.2, z: -1, s: 0.6,  rz: 0,    spin: 0.15, mesh: 0, camY: 0,  dist: 15 },
    check:      { x: -4.7, y: 0,    z: -1, s: 0.85, rz: 0,    spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    work:       { x: 4.2,  y: 0.4,  z: -3, s: 0.8,  rz: 0,    spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    contact:    { x: -3.6, y: 0.3,  z: 0,  s: 0.95, rz: 0,    spin: 0,   mesh: 0, camY: 0,   dist: 15 },
  },
  mobile: {
    loader:     { x: 0,   y: 0.6, z: 0,  s: 0.62, rz: 0,   spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    hero:       { x: 0,   y: 2.2, z: -3, s: 0.72, rz: 0,   spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    approach:   { x: 0,   y: 2.6, z: -3, s: 0.7,  rz: 0,   spin: 0,   mesh: 0, camY: 3,   dist: 15 },
    numbers:    { x: 0,   y: -3.4, z: -3, s: 0.62, rz: 0,  spin: 0.35, mesh: 0, camY: 1.5, dist: 15 },
    services:   { x: 0,   y: 2.8, z: -3, s: 0.72, rz: 0.1, spin: 1,   mesh: 0, camY: 0.5, dist: 15 },
    training:   { x: 0,   y: 0,   z: -3, s: 0.6,  rz: 0,   spin: 0.6, mesh: 0, camY: 0,   dist: 15 },
    about:      { x: 0,   y: 0,   z: -3, s: 0.6,  rz: 0,   spin: 0.6, mesh: 0, camY: 0,   dist: 15 },
    experience: { x: 0.4, y: 2.6, z: -3, s: 0.55, rz: 0,   spin: 0.3, mesh: 0, camY: 2,   dist: 15 },
    check:      { x: 0,   y: 3.2, z: -3, s: 0.5,  rz: 0,   spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    work:       { x: 0,   y: 3,   z: -3, s: 0.5,  rz: 0,   spin: 0,   mesh: 0, camY: 0,   dist: 15 },
    contact:    { x: 0,   y: -2.8, z: -2, s: 0.5, rz: 0,   spin: 0,   mesh: 0, camY: 0,   dist: 15 },
  },
};
const KEYS = ['x', 'y', 'z', 's', 'rz', 'spin', 'mesh', 'camY', 'dist'];

// Brand colours: ivory/charcoal body, zereshki power line.
type Theme = { fog: number; a: string; b: string; opacity: number; size: number; blend: THREE.Blending; dust: number; dustOp: number; glow: number; exposure: number };
const THEMES: Record<'dark' | 'light', Theme> = {
  dark:  { fog: 0x151213, a: '#EDE6E5', b: '#C4566D', opacity: 0.85, size: 32, blend: THREE.AdditiveBlending, dust: 0xb05f6f, dustOp: 0.4, glow: 0.4, exposure: 1.0 },
  light: { fog: 0xf5f2f1, a: '#3A3436', b: '#8E1B32', opacity: 0.92, size: 32, blend: THREE.NormalBlending, dust: 0x8e1b32, dustOp: 0.22, glow: 0.22, exposure: 0.95 },
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(1405);
const gauss = () => {
  let u = 0;
  while (!u) u = R();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R());
};

function maskPoints(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 120;
  const fill = [], edge = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      const o = (y * w + x) * 4;
      const pt = [x / w - 0.5, 0.5 - y / h, d[o] > 150 && d[o + 1] < 90 ? 1 : 0];
      (on(x + 1, y) && on(x - 1, y) && on(x, y + 1) && on(x, y - 1) ? fill : edge).push(pt);
    }
  }
  return { fill, edge, size: fill.length + edge.length };
}
// Half the particles trace outlines, half fill the shape.
type Mask = { fill: number[][]; edge: number[][]; size: number };
const pickMask = (m: Mask) => {
  const list = m.edge.length && (R() < 0.5 || !m.fill.length) ? m.edge : m.fill;
  return list[(R() * list.length) | 0];
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

async function buildShapes() {
  const data = new Float32Array(N * SHAPES.length * 4);
  const put = (shape: number, i: number, x: number, y: number, z: number, a: number) => {
    const o = (shape * N + i) * 4;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = a;
  };
  const sphere = (shape: number, i: number, r: number) => {
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    put(shape, i, Math.cos(th) * s * r, u * r, Math.sin(th) * s * r, R() < 0.1 ? 1 : 0.1);
  };

  // 0 cloud: scattered dust the loader gathers from.
  for (let i = 0; i < N; i++) {
    const u = R() * 2 - 1, th = R() * Math.PI * 2, r = 9 + R() * 8, s = Math.sqrt(1 - u * u);
    put(0, i, Math.cos(th) * s * r, u * r * 0.7, Math.sin(th) * s * r - 3, R() < 0.15 ? 1 : 0);
  }

  // 1 logo: sampled from the jb power mark (white body, red power line, so the line can glow on its own).
  const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="31 7 138 185" width="138" height="185"><g transform="translate(-1 4)" fill="none" stroke-linecap="round">'
    + '<circle cx="70" cy="26" r="11" fill="#fff"/><path d="M70 52V150A18 18 0 0 1 52 168" stroke="#fff" stroke-width="16"/>'
    + '<path d="M130 81.36A40 40 0 1 1 90 81.36" stroke="#fff" stroke-width="16"/><path d="M110 66V110" stroke="#f00" stroke-width="14"/></g></svg>';
  const logoImg = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MARK));
  const LW = 180, LH = Math.round(180 * 185 / 138), span = 6.8;
  let logo: Mask = { fill: [], edge: [], size: 0 };
  // Some browsers refuse to read back an SVG drawn to canvas; the shape then falls back to a sphere.
  try { if (logoImg) logo = maskPoints((g) => g.drawImage(logoImg, 0, 0, LW, LH), LW, LH); } catch (e) { /* keep fallback */ }
  for (let i = 0; i < N; i++) {
    if (!logo.size) { sphere(1, i, 3); continue; }
    const p = pickMask(logo);
    const j = span / LH;
    put(1, i, p[0] * span * (LW / LH) + (R() - 0.5) * j, p[1] * span + (R() - 0.5) * j, gauss() * 0.08, p[2] ? 1 : R() < 0.1 ? 0.45 : 0.04);
  }

  // 2 power: the ring and bar of the mark as sand, like the other shapes (grains fill the stroke, a few drift loose).
  {
    const { R: PR, tube, gap, barR, barBot, barTop } = POWER;
    const arc = () => Math.PI / 2 + gap / 2 + R() * (Math.PI * 2 - gap);
    for (let i = 0; i < N; i++) {
      const pick = R();
      if (pick < 0.66) {
        const a = arc(), th = R() * Math.PI * 2, rr = tube * Math.sqrt(R());
        const rad = PR + Math.cos(th) * rr;
        put(2, i, Math.cos(a) * rad, Math.sin(a) * rad, Math.sin(th) * rr, R() < 0.06 ? 0.5 : 0.04);
      } else if (pick < 0.9) {
        const th = R() * Math.PI * 2, rr = barR * Math.sqrt(R());
        put(2, i, Math.cos(th) * rr, barBot + R() * (barTop - barBot), Math.sin(th) * rr, 1);
      } else {
        const a = arc(), rad = PR + gauss() * 0.7;
        put(2, i, Math.cos(a) * rad, Math.sin(a) * rad, gauss() * 0.6, R() < 0.3 ? 0.6 : 0.05);
      }
    }
  }

  // 3 funnel: a sales funnel with customers visibly leaking out of one stage.
  {
    const top = 3.4, bot = -2.6, r0 = 3.3, r1 = 0.35;
    const radius = (t: number) => r0 + (r1 - r0) * Math.pow(t, 0.75);
    for (let i = 0; i < N; i++) {
      const q = R();
      if (q < 0.7) {
        const t = Math.pow(R(), 0.85), y = top - t * (top - bot), r = radius(t), th = R() * Math.PI * 2;
        put(3, i, Math.cos(th) * r + gauss() * 0.03, y, Math.sin(th) * r + gauss() * 0.03, (t * 9) % 1 < 0.12 ? 0.4 : 0.02);
      } else if (q < 0.9) {
        const s = R(), y0 = top - 0.5 * (top - bot), r = radius(0.5) + s * 3.6, th = Math.PI - 0.3 + (R() - 0.5) * 0.9;
        put(3, i, Math.cos(th) * r, y0 - s * s * 5 + gauss() * 0.06, Math.sin(th) * r + gauss() * 0.08, 1);
      } else {
        put(3, i, gauss() * 0.08, bot - R() * 2.2, gauss() * 0.08, 0.6);
      }
    }
  }

  // 4 bars: four columns rising, one per number, on a floor grid.
  {
    const xs = [3.3, 1.1, -1.1, -3.3], hs = [1.6, 2.6, 3.8, 5.4], base = -2.6, bw = 1.25, total = hs.reduce((a, b) => a + b, 0);
    for (let i = 0; i < N; i++) {
      if (R() < 0.86) {
        let pick = R() * total, b = 0;
        while (pick > hs[b]) { pick -= hs[b]; b++; }
        const h = hs[b];
        let px = (R() - 0.5) * bw, py = R() * h, pz = (R() - 0.5) * bw;
        const f = R();
        if (f < 0.2) py = h;
        else if (f < 0.6) pz = R() < 0.5 ? -bw / 2 : bw / 2;
        else px = R() < 0.5 ? -bw / 2 : bw / 2;
        if (R() < 0.18) { px = (px < 0 ? -1 : 1) * bw / 2; pz = (pz < 0 ? -1 : 1) * bw / 2; }
        put(4, i, xs[b] + px, base + py, pz, b === 3 ? 1 : py >= h - 1e-4 ? 0.6 : 0.05);
      } else {
        const alongX = R() < 0.5, line = Math.round((R() * 8 - 4) / 0.8) * 0.8, run = R() * 10 - 5;
        put(4, i, alongX ? run : line, base, alongX ? line * 0.6 : run * 0.6, 0.12);
      }
    }
  }

  // 5 globe: a wired sphere with a tilted orbit ring.
  for (let i = 0; i < N; i++) {
    if (R() < 0.7) {
      let u = R() * 2 - 1, th = R() * Math.PI * 2;
      const snap = R();
      if (snap < 0.22) th = Math.round(th / (Math.PI / 8)) * (Math.PI / 8);
      else if (snap < 0.4) u = Math.round(u * 4) / 4;
      const s = Math.sqrt(1 - u * u), r = 2.5;
      put(5, i, Math.cos(th) * s * r, u * r, Math.sin(th) * s * r, R() < 0.06 ? 1 : 0.08);
    } else {
      const r = 3.5 + R() * 0.7, th = R() * Math.PI * 2;
      let x = Math.cos(th) * r, y = gauss() * 0.04, z = Math.sin(th) * r;
      const a = 0.42, c = Math.cos(a), sn = Math.sin(a);
      [y, z] = [y * c - z * sn, y * sn + z * c];
      const b = 0.25, cb = Math.cos(b), sb = Math.sin(b);
      [x, y] = [x * cb - y * sb, x * sb + y * cb];
      put(5, i, x, y, z, 1);
    }
  }

  // 6 stairs: ten steps, one per role; the three current roles glow.
  {
    const cx = (k: number) => 4.0 - k * 0.9, cy = (k: number) => -3.0 + k * 0.62, sx = 0.8, sy = 0.16, sz = 2.0;
    for (let i = 0; i < N; i++) {
      if (R() < 0.06) { put(6, i, cx(9) + gauss() * 0.35, cy(9) + R() * 2.4, gauss() * 0.35, 1); continue; }
      const k = (R() * 10) | 0, f = R();
      let px = (R() - 0.5) * sx, py = (R() - 0.5) * sy, pz = (R() - 0.5) * sz;
      if (f < 0.55) py = sy / 2;
      else if (f < 0.8) pz = sz / 2;
      else if (f < 0.9) px = (R() < 0.5 ? -1 : 1) * sx / 2;
      else py = -sy / 2;
      put(6, i, cx(k) + px, cy(k) + py, pz, k >= 7 ? 1 : 0.08 + k * 0.03);
    }
  }

  // 7 question mark, drawn with the page font.
  try { await Promise.race([document.fonts.load('900 200px Estedad'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* fall back to system font */ }
  const q = maskPoints((g, w, h) => {
    g.fillStyle = '#fff';
    g.font = '900 230px Estedad, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('؟', w / 2, h * 0.52);
  }, 200, 260);
  for (let i = 0; i < N; i++) {
    if (!q.size) { sphere(7, i, 2.6); continue; }
    const p = pickMask(q);
    put(7, i, p[0] * 6.4 * (200 / 260) + (R() - 0.5) * 0.03, p[1] * 6.4 + (R() - 0.5) * 0.03, gauss() * 0.18, p[1] < -0.26 ? 1 : 0.22);
  }

  const tex = new THREE.DataTexture(data, W, ROWS * SHAPES.length, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const VERT = /* glsl */`
uniform sampler2D uPos;
uniform int uFrom;
uniform int uTo;
uniform float uMix;
uniform float uTime;
uniform float uSize;
uniform float uPR;
uniform vec3 uMouse;
uniform float uMouseOn;
uniform float uVel;
attribute float aIdx;
attribute vec3 aRnd;
varying float vAcc;
void main() {
  int i = int(aIdx);
  vec4 a = texelFetch(uPos, ivec2(i % ${W}, uFrom * ${ROWS} + i / ${W}), 0);
  vec4 b = texelFetch(uPos, ivec2(i % ${W}, uTo * ${ROWS} + i / ${W}), 0);
  float d = clamp((uMix - aRnd.x * 0.35) / 0.65, 0.0, 1.0);
  d = d * d * (3.0 - 2.0 * d);
  vec3 p = mix(a.xyz, b.xyz, d);
  float sw = sin(d * 3.14159265);
  vec3 n = vec3(sin(aRnd.y * 6.2831 + uTime * 0.9), cos(aRnd.z * 6.2831 + uTime * 1.1), sin(aRnd.x * 6.2831 + uTime * 0.7));
  p += n * (0.035 + sw * 0.9);
  p.y += uVel * (aRnd.y - 0.5) * 1.2;
  vAcc = mix(a.w, b.w, d);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vec2 dm = wp.xy - uMouse.xy;
  float md = length(dm);
  wp.xy += (dm / max(md, 0.001)) * smoothstep(1.9, 0.0, md) * 1.2 * uMouseOn;
  vec4 mv = viewMatrix * wp;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPR * (0.55 + aRnd.y * 0.9) / max(0.5, -mv.z);
}`;

const FRAG = /* glsl */`
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uOpacity;
varying float vAcc;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float a = smoothstep(0.5, 0.05, r);
  gl_FragColor = vec4(mix(uColA, uColB, smoothstep(0.2, 0.9, vAcc)), a * uOpacity);
  #include <colorspace_fragment>
}`;

let started = false;

export async function initScene(opts: { fromLogo: boolean }) {
  if (started) return;
  started = true;
  const stage = document.getElementById('stage');
  if (!stage) return;
  const ready = () => dispatchEvent(new CustomEvent('bj:ready'));
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    stage.classList.add('static');
    ready();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x151213, 0.045);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 15);

  const group = new THREE.Group();
  scene.add(group);


  // Glow behind the object.
  const g = document.createElement('canvas');
  g.width = g.height = 128;
  const gc = g.getContext('2d');
  const grad = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(196,86,109,0.8)');
  grad.addColorStop(0.35, 'rgba(142,27,50,0.32)');
  grad.addColorStop(1, 'rgba(142,27,50,0)');
  gc.fillStyle = grad;
  gc.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(g), depthWrite: false, transparent: true }));
  glow.scale.set(11, 14, 1);
  glow.position.z = -3;
  group.add(glow);

  // Background dust.
  const P = 1400;
  const dpos = new Float32Array(P * 3);
  for (let i = 0; i < P; i++) {
    dpos[i * 3] = (R() - 0.5) * 34;
    dpos[i * 3 + 1] = (R() - 0.5) * 22;
    dpos[i * 3 + 2] = -R() * 20 + 4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.045, transparent: true, depthWrite: false });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // Morphing particles.
  const tex = await buildShapes();
  const idx = new Float32Array(N), rnd = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    idx[i] = i;
    rnd[i * 3] = R(); rnd[i * 3 + 1] = R(); rnd[i * 3 + 2] = R();
  }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  pgeo.setAttribute('aIdx', new THREE.BufferAttribute(idx, 1));
  pgeo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3));
  const pmat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPos: { value: tex }, uFrom: { value: 0 }, uTo: { value: 1 }, uMix: { value: 0 },
      uTime: { value: 0 }, uSize: { value: 34 }, uPR: { value: renderer.getPixelRatio() },
      uMouse: { value: new THREE.Vector3(99, 99, 0) }, uMouseOn: { value: 0 }, uVel: { value: 0 },
      uColA: { value: new THREE.Color() }, uColB: { value: new THREE.Color() }, uOpacity: { value: 0.9 },
    },
  });
  const particles = new THREE.Points(pgeo, pmat);
  particles.frustumCulled = false;
  group.add(particles);

  let theme = THEMES.dark;
  function applyTheme() {
    theme = root.dataset.theme === 'light' ? THEMES.light : THEMES.dark;
    scene.fog.color.setHex(theme.fog);
    renderer.toneMappingExposure = theme.exposure;
    pmat.uniforms.uColA.value.set(theme.a);
    pmat.uniforms.uColB.value.set(theme.b);
    pmat.uniforms.uOpacity.value = theme.opacity;
    pmat.uniforms.uSize.value = theme.size;
    pmat.blending = theme.blend;
    dustMat.color.setHex(theme.dust);
    dustMat.opacity = theme.dustOp;
    dustMat.blending = theme.blend;
    glow.material.blending = theme.blend;
    pmat.needsUpdate = dustMat.needsUpdate = glow.material.needsUpdate = true;
  }
  applyTheme();
  addEventListener('bj:theme', applyTheme);

  const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
  let mobile = false;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    mobile = camera.aspect < 0.9;
    camera.fov = mobile ? 50 : 38;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // Scroll position as a continuous section index, e.g. 2.4 = 40% from section 2 to 3.
  function scrollIndex() {
    const mid = window.innerHeight * 0.5;
    let i = 0;
    for (let k = 0; k < sections.length; k++) if (sections[k].getBoundingClientRect().top <= mid) i = k;
    if (i >= sections.length - 1) return sections.length - 1;
    const r = sections[i].getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (mid - r.top) / Math.max(1, r.height)));
    const k = t < 0.55 ? 0 : (t - 0.55) / 0.45;
    return i + k * k * (3 - 2 * k);
  }
  const kfAt = (pos: number) => {
    const set = mobile ? KF.mobile : KF.desktop;
    const i = Math.floor(pos), f = pos - i;
    const a = set[sections[i].dataset.scene], b = set[sections[Math.min(i + 1, sections.length - 1)].dataset.scene];
    const out: Record<string, number> = {};
    for (const key of KEYS) out[key] = a[key] + (b[key] - a[key]) * f;
    return out;
  };
  const shapeAt = (i: number) => SHAPES.indexOf(SECTION_SHAPE[sections[Math.min(i, sections.length - 1)].dataset.scene]);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, last: -1e9, inside: false };
  addEventListener('pointermove', (ev) => {
    const r = stage.getBoundingClientRect();
    pointer.tx = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = -(((ev.clientY - r.top) / r.height) * 2 - 1);
    pointer.last = performance.now();
  }, { passive: true });

  let phase = opts.fromLogo ? 'loading' : 'intro', loadP = 0, introT = 0, sp = 0, spin = 0, vel = 0, lastY = window.scrollY, last = performance.now(), time = 0;
  const cur: Record<string, number> = Object.assign({}, (mobile ? KF.mobile : KF.desktop)[opts.fromLogo ? 'loader' : 'hero']);
  addEventListener('bj:progress', (e) => { loadP = (e as CustomEvent<number>).detail; });
  addEventListener('bj:intro', () => { phase = 'intro'; });

  const ndc = new THREE.Vector3();
  let skip = false;
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) { last = performance.now(); return; }
    // Touch devices render at half rate to save battery.
    if (coarse && (skip = !skip)) return;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, MAX_DT);
    last = now;
    time += dt;

    let target: Record<string, number>, from: number, to: number, mix: number;
    if (phase === 'loading') {
      target = (mobile ? KF.mobile : KF.desktop).loader;
      from = 0; to = 1; mix = loadP;
    } else if (phase === 'intro') {
      introT = Math.min(1, introT + dt / (reduce ? 0.01 : 2.6));
      target = kfAt(0);
      from = opts.fromLogo ? 1 : 0; to = 2; mix = introT;
      if (introT >= 1) { phase = 'live'; sp = scrollIndex(); }
    } else {
      sp += (scrollIndex() - sp) * (reduce ? 1 : 1 - Math.exp(-dt * 3));
      target = kfAt(sp);
      from = shapeAt(Math.floor(sp)); to = shapeAt(Math.floor(sp) + 1); mix = sp - Math.floor(sp);
    }
    const damp = reduce ? 1 : 1 - Math.exp(-dt * (phase === 'intro' ? 1.6 : 3.2));
    for (const key of KEYS) cur[key] += (target[key] - cur[key]) * damp;

    // Spin freely where the shape reads from any side; face the camera for the logo and question mark.
    if (!reduce) spin += dt * 0.32 * cur.spin;
    if (cur.spin < 0.5) spin += (Math.round(spin / (Math.PI * 2)) * Math.PI * 2 - spin) * Math.min(1, dt * 2 * (1 - cur.spin));
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    const sway = reduce ? 0 : Math.sin(time * 0.6) * 0.22 * (1 - cur.spin);
    group.position.set(cur.x, cur.y, cur.z);
    group.scale.setScalar(cur.s);
    group.rotation.set(-pointer.y * 0.12, spin + sway + pointer.x * 0.3, cur.rz);

    camera.position.set(cur.x * 0.12, cur.camY, cur.dist);
    camera.lookAt(cur.x * 0.12, cur.y * 0.3, cur.z);

    // Mouse in world space on the object's plane, so particles part around the cursor.
    ndc.set(pointer.tx, pointer.ty, 0.5).unproject(camera).sub(camera.position).normalize();
    const tHit = (cur.z - camera.position.z) / ndc.z;
    const u = pmat.uniforms;
    u.uMouse.value.copy(camera.position).addScaledVector(ndc, tHit);
    const active = now - pointer.last < 2500 && phase === 'live' ? 1 : 0;
    u.uMouseOn.value += (active - u.uMouseOn.value) * 0.05;

    const y = window.scrollY;
    const v = dt > 0 ? (y - lastY) / dt : 0;
    lastY = y;
    vel += (Math.max(-1, Math.min(1, v / 2500)) - vel) * 0.1;
    u.uVel.value = reduce ? 0 : vel;

    u.uFrom.value = from;
    u.uTo.value = to;
    u.uMix.value = mix;
    u.uTime.value = reduce ? 0 : time;

    glow.material.opacity = theme.glow;
    if (!reduce) dust.rotation.y += dt * 0.012;
    renderer.render(scene, camera);
  }
  frame();
  stage.classList.add('ready');
  ready();
}
