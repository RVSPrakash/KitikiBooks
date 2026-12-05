/* Shared 3D helpers: renderer setup, textures, book meshes, visibility-gated render loops. */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/three/addons/RoomEnvironment.js';

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isSmall = matchMedia('(max-width: 720px)').matches;
export const manager = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(manager);
const cache = new Map();

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export function makeRenderer(canvas, { alpha = false, shadows = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: !isSmall, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, isSmall ? 1.5 : 1.75));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  if (shadows && !isSmall) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
  return r;
}

export function envMap(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return t;
}

export function tex(url, { repeat } = {}) {
  if (cache.has(url)) return cache.get(url);
  // Opened straight from disk (file://), Chrome won't let WebGL read local image files, so assets/inline-textures.js
  // (loaded only in that case) supplies them as data: URLs. Over http(s) the normal files are used.
  const src = (window.KITIKI_INLINE && window.KITIKI_INLINE[url]) || url;
  const t = loader.load(src);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  cache.set(url, t);
  return t;
}

/** Canvas-drawn texture (paper grain, ikat, verse print…). */
export function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}

export function coverUrl(b) {
  if (b.cover && /^https?:/.test(b.cover)) return b.cover;
  return `assets/covers/${b.slug}.jpg`;
}

const pagesMat = new THREE.MeshStandardMaterial({ color: 0xf6ecd6, roughness: 0.9 });
const pagesTex = canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#f6ecd6'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,100,70,.18)';
  for (let x = 2; x < w; x += 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
});
const pagesLined = new THREE.MeshStandardMaterial({ map: pagesTex, roughness: 0.95 });

/** A hardback-ish book: cover image on the front, spine colour, page edges. Size in world units. */
export function bookMesh(b, { w = 0.5, h = 0.75, d = 0.09, spine = 0x0f4537 } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  const front = new THREE.MeshStandardMaterial({ map: tex(coverUrl(b)), roughness: 0.55, metalness: 0.0 });
  const back = new THREE.MeshStandardMaterial({ color: spine, roughness: 0.7 });
  const spineM = new THREE.MeshStandardMaterial({ color: spine, roughness: 0.6 });
  // box face order: +x, -x, +y, -y, +z, -z  (spine on -x, pages on +x/+y/-y)
  const m = new THREE.Mesh(g, [pagesLined, spineM, pagesMat, pagesMat, front, back]);
  m.castShadow = true; m.receiveShadow = true;
  m.userData.book = b;
  return m;
}

/** Runs `frame(t, dt)` only while `el` is on screen (and the tab is visible). */
export function loopWhileVisible(el, frame, { margin = '120px' } = {}) {
  let on = false, raf = 0, last = performance.now();
  const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(now / 1000, dt); if (on) raf = requestAnimationFrame(tick); };
  const start = () => { if (!on) { on = true; last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()), { rootMargin: margin }).observe(el);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : el.getBoundingClientRect().bottom > 0 && start()));
  return { start, stop, renderOnce: () => frame(performance.now() / 1000, 0) };
}

export function fit(renderer, camera, canvas) {
  const w = canvas.clientWidth || canvas.parentElement.clientWidth, h = canvas.clientHeight || canvas.parentElement.clientHeight;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
