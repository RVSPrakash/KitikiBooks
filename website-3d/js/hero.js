/* HERO: a carved Telugu window in a lime-washed wall. Scroll opens the green shutters and flies the camera through,
   books from the shelf float in the room, marigold petals drift, and Chilaka the parrot sits on the sill. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/addons/RoundedBoxGeometry.js';
import { makeRenderer, envMap, tex, canvasTex, bookMesh, fit, damp, clamp, ease, reduceMotion, isSmall } from './three-kit.js';

const W = 2.4, H = 3.3, R = W / 2;          // window opening (arched top)
const FRAME = 0.26, DEPTH = 0.34;

function archShape(w, h, r, inset = 0) {
  const s = new THREE.Shape(), x = w / 2 - inset, y0 = -h / 2 + inset, yr = h / 2 - r;
  s.moveTo(-x, y0); s.lineTo(x, y0); s.lineTo(x, yr); s.absarc(0, yr, r - inset, 0, Math.PI, false); s.lineTo(-x, y0);
  return s;
}

/** Half-arch shutter (left or right), hinged at its outer edge. */
function shutterShape(side) {
  const s = new THREE.Shape(), w = R, yb = -H / 2, yr = H / 2 - R;
  if (side < 0) { s.moveTo(0, yb); s.lineTo(w, yb); s.lineTo(w, yr + R); s.absarc(w, yr, R, Math.PI / 2, Math.PI, false); s.lineTo(0, yb); }
  else { s.moveTo(0, yb); s.lineTo(-w, yb); s.lineTo(-w, yr + R); s.absarc(-w, yr, R, Math.PI / 2, 0, true); s.lineTo(0, yb); }
  return s;
}

export function createHero(canvas, { books, onBook, onChilaka, onProgress }) {
  const renderer = makeRenderer(canvas, { shadows: true });
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  const bgDay = new THREE.Color(0xf3e4c2), bgNight = new THREE.Color(0x120d08);
  scene.background = bgDay.clone();
  scene.fog = new THREE.Fog(scene.background, 9, 22);
  const camera = new THREE.PerspectiveCamera(isSmall ? 52 : 40, 1, 0.05, 60);

  // ---- light
  const hemi = new THREE.HemisphereLight(0xfff3d6, 0x7b4b2a, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.4); sun.position.set(-4, 6, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.0006; scene.add(sun);
  const glow = new THREE.PointLight(0xffb347, 0, 9, 1.6); glow.position.set(0, 0.4, 1.4); scene.add(glow);   // lantern mode
  const through = new THREE.PointLight(0xffd27a, 6, 6, 2); through.position.set(0, 0.6, -0.6); scene.add(through); // sunset through the window

  // ---- lime-washed wall with a hole for the window
  const wallTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#efe0bd'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${120 + Math.random() * 60},${90 + Math.random() * 40},50,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 2 + Math.random() * 6); }
  }, { repeat: [3, 2] });
  const wallShape = new THREE.Shape(); wallShape.moveTo(-14, -8); wallShape.lineTo(14, -8); wallShape.lineTo(14, 8); wallShape.lineTo(-14, 8); wallShape.lineTo(-14, -8);
  wallShape.holes.push(archShape(W + FRAME * 2 - 0.02, H + FRAME * 2 - 0.02, R + FRAME - 0.01));
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape, 48), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 }));
  wall.position.z = -0.02; wall.receiveShadow = true; scene.add(wall);

  // ---- carved teak frame (extruded arch with the opening cut out)
  const teak = new THREE.MeshStandardMaterial({ color: 0x7b4b2a, roughness: 0.55, metalness: 0.05 });
  const frameShape = archShape(W + FRAME * 2, H + FRAME * 2, R + FRAME); frameShape.holes.push(archShape(W, H, R));
  const teakFrame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: DEPTH, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 }), teak);
  teakFrame.position.z = -DEPTH / 2; teakFrame.castShadow = true; teakFrame.receiveShadow = true; scene.add(teakFrame);
  // turmeric inner moulding
  const mShape = archShape(W + 0.08, H + 0.08, R + 0.04); mShape.holes.push(archShape(W, H, R));
  const moulding = new THREE.Mesh(new THREE.ExtrudeGeometry(mShape, { depth: 0.04, bevelEnabled: false, curveSegments: 48 }), new THREE.MeshStandardMaterial({ color: 0xe8a317, roughness: 0.4, metalness: 0.3 }));
  moulding.position.z = DEPTH / 2 + 0.02; scene.add(moulding);
  // sill
  const sill = new THREE.Mesh(new RoundedBoxGeometry(W + FRAME * 2 + 0.6, 0.18, 0.75, 3, 0.04), teak);
  sill.position.set(0, -H / 2 - FRAME - 0.06, 0.2); sill.castShadow = sill.receiveShadow = true; scene.add(sill);
  // iron bars
  const iron = new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: 0.4, metalness: 0.8 });
  [-0.6, 0, 0.6].forEach(x => { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, H + 0.6, 12), iron); bar.position.set(x, 0, -0.08); bar.castShadow = true; scene.add(bar); });

  // ---- the hero painting, seen through the window (unlit so it keeps its colours)
  const art = tex('assets/kitiki-hero.webp');
  const paintH = 4.4, paintW = paintH * (1400 / 1060);
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(paintW, paintH), new THREE.MeshBasicMaterial({ map: art, toneMapped: false }));
  painting.position.set(0, 0.15, -1.4); scene.add(painting);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshBasicMaterial({ color: 0xffd99a, toneMapped: false }));
  sky.position.z = -1.45; scene.add(sky);

  // ---- shutters (Kitiki Green, with recessed panels and brass knobs), hinged at the frame
  const green = new THREE.MeshStandardMaterial({ color: 0x1f6b57, roughness: 0.5, metalness: 0.05 });
  const greenDeep = new THREE.MeshStandardMaterial({ color: 0x0f4537, roughness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a23a, roughness: 0.25, metalness: 0.9 });
  const shutters = [-1, 1].map(side => {
    const hinge = new THREE.Group(); hinge.position.set(side * R, 0, DEPTH / 2 + 0.02); scene.add(hinge);
    const panel = new THREE.Mesh(new THREE.ExtrudeGeometry(shutterShape(side), { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 32 }), green);
    panel.castShadow = true; hinge.add(panel);
    for (let i = 0; i < 3; i++) {   // recessed panels
      const p = new THREE.Mesh(new RoundedBoxGeometry(R * 0.66, 0.62, 0.03, 2, 0.02), greenDeep);
      p.position.set(-side * R * 0.5, -H / 2 + 0.55 + i * 0.78, 0.085); hinge.add(p);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), brass); knob.position.set(-side * (R - 0.14), -0.1, 0.12); hinge.add(knob);
    return { hinge, side };
  });

  // ---- thoranam: mango leaves + marigolds strung above the window
  const leafG = new THREE.SphereGeometry(0.11, 12, 8); leafG.scale(0.55, 1.6, 0.18);
  const leafM = new THREE.MeshStandardMaterial({ color: 0x3fa34d, roughness: 0.6 }), mariM = new THREE.MeshStandardMaterial({ color: 0xf39a1d, roughness: 0.7 });
  const flowerG = new THREE.IcosahedronGeometry(0.075, 1);
  const thoranam = new THREE.Group(); scene.add(thoranam);
  const span = W + FRAME * 2 + 0.8, top = H / 2 + FRAME + 0.35;
  for (let i = 0; i <= 18; i++) {
    const t = i / 18, x = -span / 2 + t * span, y = top - Math.sin(t * Math.PI) * 0.22;
    const m = new THREE.Mesh(i % 2 ? flowerG : leafG, i % 2 ? mariM : leafM);
    m.position.set(x, i % 2 ? y - 0.02 : y - 0.2, 0.32); m.rotation.z = (t - 0.5) * 0.3; m.castShadow = true; thoranam.add(m);
  }

  // ---- floating books (real covers from the shelf)
  const pick = books.filter(b => b.stock > 0).slice(0, isSmall ? 9 : 16);
  const floating = pick.map((b, i) => {
    const m = bookMesh(b, { spine: [0x1f6b57, 0xb83227, 0x7b4b2a, 0x2f3a6b, 0x0f4537][i % 5] });
    const a = (i / pick.length) * Math.PI * 2, ring = i % 2 ? 3.1 : 2.4;
    m.userData.home = new THREE.Vector3(Math.cos(a) * ring * 1.25, Math.sin(a) * ring * 0.62 + 0.2, 0.9 + (i % 3) * 0.45);
    m.userData.phase = Math.random() * Math.PI * 2;
    m.position.copy(m.userData.home); m.rotation.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.4);
    scene.add(m); return m;
  });

  // ---- Chilaka the parrot on the sill
  const chilaka = new THREE.Group(); chilaka.position.set(0.85, -H / 2 - FRAME + 0.06, 0.35); scene.add(chilaka);
  const pg = new THREE.MeshStandardMaterial({ color: 0x55b947, roughness: 0.5 }), pgDark = new THREE.MeshStandardMaterial({ color: 0x2f8a3a, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), pg); body.scale.set(0.85, 1.25, 0.85); body.position.y = 0.22;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), pg); head.position.set(-0.03, 0.47, 0.02);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xc8322a, roughness: 0.35 }));
  beak.rotation.z = Math.PI / 2 + 0.5; beak.position.set(-0.13, 0.44, 0.03);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 })); eye.position.set(-0.07, 0.5, 0.09);
  const wing = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), pgDark); wing.scale.set(0.5, 1.2, 0.35); wing.position.set(0.05, 0.22, 0.09); wing.rotation.z = -0.25;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.55, 12), pgDark); tail.position.set(0.14, -0.05, -0.02); tail.rotation.z = -2.7;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24), new THREE.MeshStandardMaterial({ color: 0x1b1b1b })); ring.rotation.set(0.2, 0.9, 0.6); ring.position.set(-0.01, 0.4, 0.01);
  [body, head, beak, eye, wing, tail, ring].forEach(m => { m.castShadow = true; chilaka.add(m); });
  chilaka.rotation.y = 0.5;
  const headGroup = [head, beak, eye, ring];

  // ---- marigold petals
  const N = isSmall ? 120 : 260;
  const petalGeo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), vel = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 12; pos[i * 3 + 1] = Math.random() * 8 - 3; pos[i * 3 + 2] = Math.random() * 5 - 0.5; vel[i] = 0.15 + Math.random() * 0.35; }
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const petalTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, '#ffd166'); gr.addColorStop(0.6, '#f39a1d'); gr.addColorStop(1, 'rgba(243,154,29,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(32, 32, 30, 18, 0.6, 0, Math.PI * 2); g.fill(); });
  const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({ size: 0.12, map: petalTex, transparent: true, depthWrite: false, sizeAttenuation: true }));
  scene.add(petals);

  // ---- interaction state
  const pointer = new THREE.Vector2(0, 0), target = { x: 0, y: 0 };
  let progress = 0, shown = 0, intro = 0, night = 0, nightTarget = 0;
  const ray = new THREE.Raycaster();
  addEventListener('pointermove', e => { target.x = (e.clientX / innerWidth) * 2 - 1; target.y = -(e.clientY / innerHeight) * 2 + 1; }, { passive: true });
  canvas.addEventListener('click', e => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects([...floating, ...chilaka.children], false)[0];
    if (!hit) return;
    if (chilaka.children.includes(hit.object)) { chilaka.userData.hop = 1; onChilaka?.(); }
    else onBook?.(hit.object.userData.book);
  });
  // hover cursor
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects([...floating, ...chilaka.children], false)[0];
    canvas.style.cursor = hit ? 'pointer' : '';
    floating.forEach(m => (m.userData.hover = hit && hit.object === m));
  });

  function setProgress(p) { progress = clamp(p, 0, 1); }
  function setNight(on) { nightTarget = on ? 1 : 0; }

  function frame(t, dt) {
    fit(renderer, camera, canvas);
    intro = reduceMotion ? 1 : Math.min(1, intro + dt * 0.45);
    shown = reduceMotion ? progress : damp(shown, progress, 5, dt);
    night = damp(night, nightTarget, 3, dt);
    const open = Math.max(ease(intro) * 0.14, ease(clamp(shown / 0.55, 0, 1)));   // shutters ajar on load, open fully by 55% scroll
    shutters.forEach(s => (s.hinge.rotation.y = s.side * open * 1.95));   // swing out towards the viewer
    // camera: gentle parallax, then dolly through the window
    const fly = ease(clamp((shown - 0.35) / 0.65, 0, 1));
    pointer.x = damp(pointer.x, target.x, 3, dt); pointer.y = damp(pointer.y, target.y, 3, dt);
    const baseZ = isSmall ? 10.5 : 8.2;
    // on wide screens the window sits in the right half (the copy card owns the left); centred again as we fly in
    const side = camera.aspect > 1.15 ? -2.1 * (1 - fly) : 0;
    camera.position.set(side + pointer.x * 0.6 * (1 - fly), 0.35 + pointer.y * 0.35 * (1 - fly) - fly * 0.1, baseZ - fly * (baseZ - 2.4));   // stop where the painting fills the view at full detail
    camera.lookAt(side + pointer.x * 0.15 * (1 - fly), 0.2, -1.4);
    // books float, and part like a curtain as we fly in
    floating.forEach((m, i) => {
      const h = m.userData.home, ph = m.userData.phase;
      const spread = 1 + fly * 1.6;
      const tx = h.x * spread, ty = h.y * spread + Math.sin(t * 0.8 + ph) * 0.12, tz = h.z + (m.userData.hover ? 0.4 : 0);
      m.position.x = damp(m.position.x, tx, 3, dt); m.position.y = damp(m.position.y, ty, 3, dt); m.position.z = damp(m.position.z, tz, 4, dt);
      if (!reduceMotion) { m.rotation.y += Math.sin(t * 0.3 + ph) * 0.0015; m.rotation.x = Math.sin(t * 0.5 + ph) * 0.12; }
      m.scale.setScalar(damp(m.scale.x, m.userData.hover ? 1.15 : 1, 6, dt));
    });
    // Chilaka: breathe, look around, hop when tapped
    const hop = chilaka.userData.hop || 0;
    chilaka.position.y = -H / 2 - FRAME + 0.06 + Math.abs(Math.sin(hop * Math.PI)) * 0.35;
    chilaka.userData.hop = Math.max(0, hop - dt * 1.6);
    body.scale.y = 1.25 + Math.sin(t * 2.2) * 0.02;
    headGroup.forEach(m => (m.rotation.y = Math.sin(t * 0.7) * 0.35));
    // petals
    const p = petalGeo.attributes.position.array;
    if (!reduceMotion) for (let i = 0; i < N; i++) {
      p[i * 3 + 1] -= vel[i] * dt; p[i * 3] += Math.sin(t + i) * dt * 0.15;
      if (p[i * 3 + 1] < -3.5) { p[i * 3 + 1] = 5; p[i * 3] = (Math.random() - 0.5) * 12; }
    }
    petalGeo.attributes.position.needsUpdate = true;
    // day ↔ lantern
    scene.background.lerpColors(bgDay, bgNight, night); scene.fog.color.copy(scene.background);
    hemi.intensity = 0.9 - night * 0.75; sun.intensity = 2.4 * (1 - night * 0.9); glow.intensity = night * 22; through.intensity = 6 + night * 4;   // the window glows at night
    wall.material.color.setScalar(1 - night * 0.82);
    renderer.render(scene, camera);
    onProgress?.(open, fly);
  }

  return { frame, setProgress, setNight, renderer };
}
