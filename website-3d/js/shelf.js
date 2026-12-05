/* THE SHELF: books on a slowly turning ring. Drag (or use the arrows / keyboard) to spin; it snaps to the nearest book,
   which steps forward and fills the detail card. Tap the front book to open it. */
import * as THREE from 'three';
import { makeRenderer, envMap, bookMesh, canvasTex, fit, damp, reduceMotion, isSmall } from './three-kit.js';

export function createShelf(canvas, { onFocus, onOpen }) {
  const renderer = makeRenderer(canvas, { alpha: true, shadows: true });
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  const camera = new THREE.PerspectiveCamera(isSmall ? 50 : 34, 1, 0.1, 50);
  camera.position.set(0, 0.55, 7.2);
  camera.lookAt(0, 0.1, 0);

  scene.add(new THREE.HemisphereLight(0xfff3d6, 0x7b4b2a, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc56b, 1.4); rim.position.set(-5, 2, -4); scene.add(rim);

  // polished teak plinth
  const woodTex = canvasTex(512, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a5632'); gr.addColorStop(1, '#5f3a20'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(40,20,8,${Math.random() * 0.25})`; g.beginPath(); g.moveTo(0, Math.random() * h); g.bezierCurveTo(w / 3, Math.random() * h, 2 * w / 3, Math.random() * h, w, Math.random() * h); g.stroke(); }
  }, { repeat: [6, 1] });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.35, 0.16, 96), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.35, metalness: 0.05 }));
  plinth.position.y = -0.62; plinth.receiveShadow = true; scene.add(plinth);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.71; floor.receiveShadow = true; scene.add(floor);

  const ring = new THREE.Group(); scene.add(ring);
  let items = [], step = 1, angle = 0, targetAngle = 0, focused = -1, vel = 0;
  let RADIUS = 2.6, arc = false;   // arc: few books are fanned in front of the reader instead of spread round a full circle

  function setBooks(books) {
    ring.clear();
    items = books.map((b, i) => {
      const m = bookMesh(b, { w: 0.62, h: 0.93, d: 0.11, spine: [0x1f6b57, 0xb83227, 0x7b4b2a, 0x2f3a6b, 0x0f4537, 0xc4622d][i % 6] });
      const holder = new THREE.Group(); holder.add(m); ring.add(holder);
      return { b, m, holder, i };
    });
    arc = items.length < 8;
    RADIUS = arc ? 3.2 : Math.max(2.1, (items.length * 0.8) / (Math.PI * 2));      // ~0.8 units of arc per book, so covers never overlap
    step = arc ? 0.27 : (Math.PI * 2) / Math.max(items.length, 1);
    const s = RADIUS / 2.6; plinth.scale.set(s, 1, s);
    camera.position.set(0, 0.55 + RADIUS * 0.08, RADIUS + (isSmall ? 6.2 : 4.4)); camera.lookAt(0, 0.1, RADIUS * 0.35);
    items.forEach((it, i) => {
      const a = i * step;
      it.holder.position.set(Math.sin(a) * RADIUS, 0, Math.cos(a) * RADIUS);
      it.holder.rotation.y = a;
    });
    angle = targetAngle = arc ? -Math.floor((items.length - 1) / 2) * step : 0;   // an arc opens on its middle book
    focused = frontIndex(); if (items[focused]) onFocus?.(items[focused].b);         // fill the detail card now, not on first frame
  }

  const clampArc = () => { if (arc) targetAngle = Math.max(-(items.length - 1) * step, Math.min(0, targetAngle)); };
  const frontIndex = () => {
    if (!items.length) return -1;
    const k = Math.round(-targetAngle / step);
    return arc ? Math.max(0, Math.min(items.length - 1, k)) : ((k % items.length) + items.length) % items.length;
  };
  const goTo = i => {
    if (arc) { targetAngle = -i * step; return; }
    const cur = -targetAngle / step; let d = i - (((Math.round(cur) % items.length) + items.length) % items.length);
    if (d > items.length / 2) d -= items.length; if (d < -items.length / 2) d += items.length; targetAngle = -(Math.round(cur) + d) * step;
  };
  const next = d => { targetAngle = -(Math.round(-targetAngle / step) + d) * step; clampArc(); };

  // drag with inertia
  let dragging = false, lastX = 0, moved = 0;
  canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; moved = 0; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
    const da = dx * 0.006; targetAngle += da; vel = da; clampArc();
  });
  const up = e => {
    if (!dragging) return; dragging = false;
    if (moved < 6) { // a tap: open whichever book was tapped
      const r = canvas.getBoundingClientRect(), p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(p, camera);
      const hit = ray.intersectObjects(items.map(it => it.m), false)[0];
      if (hit) { const it = items.find(x => x.m === hit.object); if (it.i === frontIndex()) onOpen?.(it.b); else goTo(it.i); }
      return;
    }
    targetAngle += vel * 12;                        // fling
    targetAngle = Math.round(targetAngle / step) * step;  // snap
    clampArc();
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { next(-1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { next(1); e.preventDefault(); }
    if (e.key === 'Enter' && items[frontIndex()]) onOpen?.(items[frontIndex()].b);
  });

  function frame(t, dt) {
    fit(renderer, camera, canvas);
    angle = reduceMotion ? targetAngle : damp(angle, targetAngle, 6, dt);
    ring.rotation.y = angle;
    const fi = frontIndex();
    if (fi !== focused && items[fi]) { focused = fi; onFocus?.(items[fi].b); }
    items.forEach((it, i) => {
      const isFront = i === fi;
      it.m.position.z = damp(it.m.position.z, isFront ? 0.55 : 0, 6, dt);
      it.m.position.y = damp(it.m.position.y, isFront ? 0.12 + Math.sin(t * 1.4) * 0.03 : 0, 6, dt);
      it.m.rotation.y = damp(it.m.rotation.y, isFront ? Math.sin(t * 0.8) * 0.12 : 0, 4, dt);
      const s = damp(it.m.scale.x, isFront ? 1.18 : 0.92, 6, dt); it.m.scale.setScalar(s);
    });
    renderer.render(scene, camera);
  }

  return { frame, setBooks, next, goTo };
}
