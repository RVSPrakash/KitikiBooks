/* Reading Room product renders: each accessory gets its own small 3D model, rendered once (one shared renderer) to an image
   for its card. Swap in product photos later by giving an item an `img` in bookroom-data.js. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/addons/RoundedBoxGeometry.js';
import { makeRenderer, envMap, canvasTex } from './three-kit.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const brass = () => M(0xd4a03a, { roughness: 0.22, metalness: 0.95 });
const teak = () => M(0x7b4b2a, { roughness: 0.5 });
const ikatTex = (bg = '#b83227') => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); const cols = ['#e8a317', '#0f4537', '#fbf4e4'];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { g.save(); g.translate(c * 43 + 21, r * 43 + 21); g.rotate(Math.PI / 4); g.fillStyle = cols[(r + c) % 3]; g.fillRect(-9, -9, 18, 18); g.restore(); }
});
const woolTex = () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#3b3129'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.07})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = '#e8a317'; g.fillRect(0, h * 0.45, w, 7); g.fillStyle = '#b83227'; g.fillRect(0, h * 0.45 + 9, w, 4); });

function gopuram(x) { const g = new THREE.Group(); const b = brass(); for (let k = 0; k < 5; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.9 - k * 0.15, 0.28, 0.45 - k * 0.04), b); t.position.set(x, 0.14 + k * 0.28, 0); g.add(t); } const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), b); k.position.set(x, 1.55, 0); g.add(k); return g; }
function elephant(x, flip) {
  const g = new THREE.Group(), red = M(0xc4622d, { roughness: 0.25 }), gold = M(0xe8a317, { roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), red); body.scale.set(1.25, 0.95, 0.8); body.position.y = 0.62; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), red); head.position.set(0.48 * flip, 0.82, 0); g.add(head);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.55, 12), red); trunk.position.set(0.66 * flip, 0.55, 0); trunk.rotation.z = 0.25 * flip; g.add(trunk);
  [-0.3, 0.3].forEach(lx => [-0.18, 0.18].forEach(lz => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.32, 12), red); l.position.set(lx, 0.16, lz); g.add(l); }));
  const blanket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24, 1, false, 0, Math.PI), gold); blanket.rotation.set(Math.PI / 2, 0, 0); blanket.position.set(0, 0.96, 0); g.add(blanket);
  g.position.x = x; return g;
}

/** item id → model builder (y-up, roughly 2 units wide, sitting on y=0). */
const kanchiTex = (body, border) => canvasTex(256, 360, (g, w, h) => {      // silk-saree cover: plain body, temple-tooth (korvai) border, zari lines
  g.fillStyle = body; g.fillRect(0, 0, w, h);
  g.fillStyle = border; g.fillRect(0, h - 90, w, 90); g.fillRect(0, 0, 26, h);
  g.fillStyle = '#e8b64a'; g.fillRect(0, h - 94, w, 6); g.fillRect(0, h - 22, w, 4); g.fillRect(26, 0, 4, h);
  for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, h - 88); g.lineTo(x + 12, h - 112); g.lineTo(x + 24, h - 88); g.fill(); }   // temple teeth
  for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(60 + (i % 4) * 50, 70 + Math.floor(i / 4) * 70, 5, 0, Math.PI * 2); g.fill(); }        // zari buttas
});
const BUILD = {
  'br-tearoff-calendar': () => {
    const g = new THREE.Group();
    const page = canvasTex(256, 300, (c, w, h) => {
      c.fillStyle = '#fbf4e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#b83227'; c.fillRect(0, 0, w, 58);
      c.fillStyle = '#fff'; c.font = 'bold 30px "Baloo Tammudu 2", sans-serif'; c.textAlign = 'center'; c.fillText('జనవరి · 2027', w / 2, 40);
      c.fillStyle = '#0f4537'; c.font = 'bold 118px "Baloo Tammudu 2", sans-serif'; c.fillText('౧', w / 2, 178);
      c.fillStyle = '#7b4b2a'; c.font = '20px "Baloo Tammudu 2", sans-serif'; c.fillText('ఉప్పు కప్పురంబు…', w / 2, 236); c.fillText('— వేమన', w / 2, 264);
    });
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.36), [M(0xf1e6cf), M(0xf1e6cf), M(0xb83227), M(0xf1e6cf), M(0xffffff, { map: page, roughness: 0.85 }), M(0xf1e6cf)]);
    block.position.y = 0.95; g.add(block);
    const stand = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.16, 0.6, 2, 0.04), teak()); stand.position.y = 0.08; g.add(stand);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.7, 0.05), teak()); back.position.set(0, 0.95, -0.22); g.add(back);
    const torn = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), M(0xfbf4e4, { side: THREE.DoubleSide, roughness: 0.9 })); torn.scale.setScalar(0.55); torn.position.set(0.95, 0.2, 0.32); torn.rotation.set(-1.35, 0, 0.5);   // yesterday's page, torn off on the stand g.add(torn);
    return g;
  },
  'br-kanchi-books': () => {
    const g = new THREE.Group();
    [['#5b2a4c', '#b83227'], ['#1f6b57', '#e8a317'], ['#b83227', '#0f4537']].forEach(([body, border], i) => {
      const cover = M(0xffffff, { map: kanchiTex(body, border), roughness: 0.45, metalness: 0.15 });
      const nb = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.4, 0.14, 2, 0.02), [M(0xf6ecd6), M(0x3b2a1a), M(0xf6ecd6), M(0xf6ecd6), cover, cover]);
      nb.position.set(-0.55 + i * 0.55, 0.7, -i * 0.18); nb.rotation.set(0, 0.25 - i * 0.2, (i - 1) * 0.08); g.add(nb);
    });
    return g;
  },
  'br-gopuram-bookends': () => { const g = new THREE.Group(); g.add(gopuram(-0.95), gopuram(0.95)); ['#1f6b57', '#b83227', '#e8a317', '#2f3a6b'].forEach((c, i) => { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1 - i * 0.06, 0.8), M(c)); bk.position.set(-0.36 + i * 0.24, 0.55 - i * 0.03, 0); g.add(bk); }); return g; },
  'br-kondapalli-elephants': () => { const g = new THREE.Group(); g.add(elephant(-0.85, 1), elephant(0.85, -1)); return g; },
  'br-kalamkari-bookmark': () => {
    const t = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#f3e1c2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7b4b2a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); for (let i = 0; i < 5; i++) { g.fillStyle = ['#b83227', '#1f6b57', '#e8a317'][i % 3]; g.beginPath(); g.arc(w / 2, 70 + i * 90, 26, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3b2a1a'; g.beginPath(); g.arc(w / 2, 70 + i * 90, 9, 0, Math.PI * 2); g.fill(); } });
    const g = new THREE.Group(); const m = new THREE.Mesh(new RoundedBoxGeometry(0.55, 2.0, 0.03, 2, 0.02), M(0xffffff, { map: t, roughness: 0.85 })); m.position.y = 1.1; m.rotation.z = 0.12; g.add(m);
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 12), M(0xb83227)); tassel.position.set(0.12, 2.25, 0); tassel.rotation.z = Math.PI; g.add(tassel); return g;
  },
  'br-chilaka-bookmark': () => {
    const g = new THREE.Group(), b = brass();
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 0.03), b); stick.position.y = 0.8; g.add(stick);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), M(0x55b947, { roughness: 0.4 })); body.scale.set(0.8, 1.2, 0.5); body.position.set(0, 1.85, 0); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 14), M(0x55b947, { roughness: 0.4 })); head.position.set(-0.05, 2.25, 0); g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 12), M(0xc8322a)); beak.position.set(-0.24, 2.2, 0); beak.rotation.z = Math.PI / 2 + 0.4; g.add(beak); return g;
  },
  'br-lantern-lamp': () => {
    const g = new THREE.Group(), iron = M(0x2b2420, { roughness: 0.4, metalness: 0.8 });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.0, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xffa040, emissiveIntensity: 1.8, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); glass.position.y = 0.75; g.add(glass);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.18, 6), iron); base.position.y = 0.09; g.add(base);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.38, 6), iron); cap.position.y = 1.44; g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24), iron); ring.position.y = 1.78; g.add(ring);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6), iron); bar.position.set(Math.cos(a) * 0.5, 0.75, Math.sin(a) * 0.5); g.add(bar); }
    g.userData.glow = true; return g;
  },
  'br-clip-light': () => {
    const g = new THREE.Group(), body = M(0xffc75a, { roughness: 0.35 });
    const clip = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.3, 0.5, 2, 0.08), body); clip.position.y = 0.15; g.add(clip);
    const neck = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32, Math.PI * 0.8), body); neck.position.set(0.3, 0.3, 0); neck.rotation.z = Math.PI * 0.1; g.add(neck);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.16, 24), body); head.position.set(0.95, 0.95, 0); head.rotation.z = -0.6; g.add(head);
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: 0xfff1c0 })); led.position.set(1.0, 0.88, 0); led.rotation.set(Math.PI / 2, 0.6, 0); g.add(led); return g;
  },
  'br-pustaka-peetham': () => {
    const g = new THREE.Group(), w = teak();
    [-1, 1].forEach(s => { const leaf = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.07, 1.0, 2, 0.02), w); leaf.position.set(0, 0.42, s * 0.3); leaf.rotation.x = s * 0.95; g.add(leaf); });
    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.8), M(0xf6ecd6)); pages.position.set(0, 0.72, 0.25); pages.rotation.x = -0.62; g.add(pages);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.9), M(0xb83227)); ribbon.position.set(0.15, 0.76, 0.3); ribbon.rotation.x = -0.4; g.add(ribbon); return g;
  },
  'br-kitiki-shelf': () => {
    const g = new THREE.Group(), w = M(0x1f6b57, { roughness: 0.45 });
    const shape = new THREE.Shape(); shape.moveTo(-0.8, 0); shape.lineTo(0.8, 0); shape.lineTo(0.8, 1.2); shape.absarc(0, 1.2, 0.8, 0, Math.PI, false); shape.lineTo(-0.8, 0);
    const hole = new THREE.Path(); hole.moveTo(-0.65, 0.12); hole.lineTo(0.65, 0.12); hole.lineTo(0.65, 1.2); hole.absarc(0, 1.2, 0.65, 0, Math.PI, false); hole.lineTo(-0.65, 0.12); shape.holes.push(hole);
    const f = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false, curveSegments: 32 }), w); f.position.z = -0.2; g.add(f);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.33), teak()); board.position.set(0, 0.75, -0.02); g.add(board);
    ['#b83227', '#e8a317', '#2f3a6b', '#7b4b2a', '#1f6b57'].forEach((c, i) => { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5 + (i % 2) * 0.08, 0.26), M(c)); bk.position.set(-0.5 + i * 0.2, 0.39, -0.02); g.add(bk); });
    return g;
  },
  'br-ikat-sleeve': () => { const g = new THREE.Group(); const s = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.6, 0.18, 3, 0.06), M(0xffffff, { map: ikatTex(), roughness: 0.9 })); s.position.y = 0.8; s.rotation.y = -0.35; g.add(s); const strap = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 8, 24, Math.PI), M(0x7b4b2a)); strap.position.set(0, 1.6, 0); strap.rotation.y = -0.35; g.add(strap); return g; },
  'br-gongadi-cushion': () => { const g = new THREE.Group(), t = woolTex(); const c = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.45, 1.4, 4, 0.18), M(0xffffff, { map: t, roughness: 1 })); c.position.y = 0.23; g.add(c); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.2, 8, 16), M(0xffffff, { map: t, roughness: 1 })); b.rotation.z = Math.PI / 2; b.position.set(0, 0.68, -0.45); g.add(b); return g; },
  'br-etikoppaka-set': () => {
    const g = new THREE.Group();
    [[0xd0473a, -0.7], [0xe8a317, 0], [0x2f8a3a, 0.7]].forEach(([c, x], i) => { const m = M(c, { roughness: 0.12 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), m); b.position.set(x, 0.32, 0); const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), m); h.position.set(x, 0.78, 0); const hat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 16), M(0x0f4537, { roughness: 0.15 })); hat.position.set(x, 1.08, 0); g.add(b, h, hat); if (i === 1) g.scale.setScalar(1); });
    return g;
  },
  'br-verse-print': () => {
    const t = canvasTex(400, 520, (g, w, h) => { g.fillStyle = '#fbf4e4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8a317'; g.lineWidth = 8; g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = '#0f4537'; g.textAlign = 'center'; g.font = 'bold 44px "Baloo Tammudu 2", sans-serif'; ['దేశమంటే', 'మట్టి కాదోయ్,', 'దేశమంటే', 'మనుషులోయ్'].forEach((l, i) => g.fillText(l, w / 2, 150 + i * 62)); g.font = '26px "Baloo Tammudu 2", sans-serif'; g.fillStyle = '#7b4b2a'; g.fillText('— గురజాడ', w / 2, 440); });
    const g = new THREE.Group(); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.7, 0.08), teak()); fr.position.y = 0.95; const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.5), M(0xffffff, { map: t, roughness: 0.9 })); pic.position.set(0, 0.95, 0.045); g.add(fr, pic); g.rotation.y = -0.25; return g;
  },
};

let shared = null;
function stage() {
  if (shared) return shared;
  const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 300;
  const renderer = makeRenderer(canvas, { alpha: true }); renderer.setPixelRatio(1); renderer.setSize(480, 300, false);
  const scene = new THREE.Scene(); scene.environment = envMap(renderer);
  scene.add(new THREE.HemisphereLight(0xfff3d6, 0x7b4b2a, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd08a, 1.6); rim.position.set(-4, 3, -3); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(32, 480 / 300, 0.1, 50);
  shared = { canvas, renderer, scene, camera }; return shared;
}

const memo = new Map();
/** PNG data-URL of the item's model (null if we have no model for it). */
export function productImage(id) {
  if (memo.has(id)) return memo.get(id);
  const build = BUILD[id]; if (!build) return null;
  const { renderer, scene, camera } = stage();
  const model = build(); model.rotation.y += -0.45; scene.add(model);
  const glow = model.userData.glow ? new THREE.PointLight(0xffa040, 6, 4) : null; if (glow) { glow.position.set(0, 0.8, 0); scene.add(glow); }
  const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const d = Math.max(size.x / camera.aspect, size.y) / (2 * Math.tan((camera.fov * Math.PI) / 360)) * 1.12 + size.z;
  camera.position.set(c.x + d * 0.35, c.y + d * 0.32, c.z + d); camera.lookAt(c);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(model); if (glow) scene.remove(glow);
  model.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); } });
  memo.set(id, url); return url;
}
