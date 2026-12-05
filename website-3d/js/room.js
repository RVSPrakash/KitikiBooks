/* READING ROOM: a warm Telugu reading nook. Each accessory category has a glowing hotspot; drag to look around,
   tap a hotspot (or a category chip) and the camera glides over to it. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/addons/RoundedBoxGeometry.js';
import { makeRenderer, envMap, canvasTex, fit, damp, clamp, reduceMotion, isSmall } from './three-kit.js';

export function createRoom(canvas, { hotspots, hotLayer, labels, onPick }) {
  const renderer = makeRenderer(canvas, { shadows: true });
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  scene.background = new THREE.Color(0xf2e2c0);
  const camera = new THREE.PerspectiveCamera(isSmall ? 58 : 44, 1, 0.05, 40);

  // ---- light: afternoon window + lantern lamp
  scene.add(new THREE.HemisphereLight(0xfff1d0, 0x6a4024, 0.75));
  const win = new THREE.DirectionalLight(0xffd9a0, 2.2); win.position.set(1.5, 4, 3); win.castShadow = true;
  win.shadow.mapSize.set(1024, 1024); Object.assign(win.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2 }); win.shadow.bias = -0.0005; scene.add(win);
  const lampLight = new THREE.PointLight(0xffa94d, 9, 5, 1.8); lampLight.position.set(1.45, 1.72, -0.9); lampLight.castShadow = !isSmall; scene.add(lampLight);

  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const add = (mesh, x, y, z, { cast = true, recv = true } = {}) => { mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = recv; scene.add(mesh); return mesh; };

  // ---- room shell
  const plaster = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f0dfbd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(140,100,60,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, { repeat: [2, 2] });
  const floorTex = canvasTex(512, 512, (g, w, h) => {   // red oxide floor, Andhra-style
    g.fillStyle = '#9a3b26'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${60 + Math.random() * 60},20,10,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 4, 4); }
    g.strokeStyle = 'rgba(40,10,5,.25)'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  }, { repeat: [3, 3] });
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 8), M(0xffffff, { map: floorTex, roughness: 0.35 })), 0, 0, 0, { cast: false }); floor.rotation.x = -Math.PI / 2;
  const back = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 4), M(0xffffff, { map: plaster, roughness: 0.95 })), 0, 2, -2.1, { cast: false });
  const left = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 4), M(0xf3e6c8, { map: plaster, roughness: 0.95 })), -2.4, 2, 0, { cast: false }); left.rotation.y = Math.PI / 2;
  const skirting = add(new THREE.Mesh(new THREE.BoxGeometry(8, 0.14, 0.04), M(0x1f6b57)), 0, 0.07, -2.08);

  // ---- small arched window on the back wall (glowing sky)
  const winGroup = new THREE.Group(); winGroup.position.set(0.95, 2.05, -2.07); scene.add(winGroup);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshBasicMaterial({ color: 0xffd38a, toneMapped: false })); winGroup.add(sky);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffe1a6, toneMapped: false })); arch.position.y = 0.55; winGroup.add(arch);
  [-0.47, 0.47].forEach(x => { const s = new THREE.Mesh(new RoundedBoxGeometry(0.45, 1.5, 0.05, 2, 0.02), M(0x1f6b57, { roughness: 0.5 })); s.position.set(x * 1.5, 0.15, 0.12); s.rotation.y = -x * 1.6; winGroup.add(s); });
  const sillW = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.25), M(0x7b4b2a)); sillW.position.set(0, -0.6, 0.1); sillW.castShadow = true; winGroup.add(sillW);

  // ---- window-frame bookshelf on the left wall, full of books, with brass gopuram bookends
  const teak = M(0x7b4b2a, { roughness: 0.5 });
  const shelf = new THREE.Group(); shelf.position.set(-2.15, 0, -1.2); scene.add(shelf);
  const sideA = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.6, 0.06), teak); sideA.position.set(0, 1.3, -0.75); shelf.add(sideA);
  const sideB = sideA.clone(); sideB.position.z = 0.75; shelf.add(sideB);
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 8, 40, Math.PI), teak); archTop.rotation.y = Math.PI / 2; archTop.position.set(0.15, 2.6, 0); shelf.add(archTop);
  const spineColors = [0x1f6b57, 0xb83227, 0xe8a317, 0x2f3a6b, 0x7b4b2a, 0x5b2a4c, 0x2a7f86, 0xc4622d, 0x0f4537];
  [0.45, 1.15, 1.85].forEach((y, row) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 1.5), teak); board.position.set(0, y, 0); board.castShadow = board.receiveShadow = true; shelf.add(board);
    let z = -0.62;
    while (z < (row === 1 ? 0.25 : 0.62)) {
      const h = 0.38 + Math.random() * 0.2, w = 0.045 + Math.random() * 0.04;
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, w), M(spineColors[Math.floor(Math.random() * spineColors.length)], { roughness: 0.6 }));
      bk.position.set(0.02, y + 0.025 + h / 2, z + w / 2); bk.rotation.x = (Math.random() - 0.5) * 0.04; bk.castShadow = true; shelf.add(bk); z += w + 0.006;
    }
    if (row === 1) { // gopuram bookend: stepped brass tower
      const brass = M(0xd4a03a, { roughness: 0.25, metalness: 0.9 });
      for (let k = 0; k < 4; k++) { const tier = new THREE.Mesh(new THREE.BoxGeometry(0.22 - k * 0.04, 0.09, 0.06), brass); tier.position.set(0.02, y + 0.07 + k * 0.09, 0.3); tier.castShadow = true; shelf.add(tier); }
      const kalasam = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), brass); kalasam.position.set(0.02, y + 0.45, 0.3); shelf.add(kalasam);
    }
  });
  // Etikoppaka toys on top of the shelf
  [[0xd0473a, -0.4], [0xe8a317, -0.2], [0x2f8a3a, 0]].forEach(([c, z], i) => {
    const toy = new THREE.Group(); toy.position.set(0.02, 2.62, z - 0.25);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), M(c, { roughness: 0.15, metalness: 0.05 })); b.position.y = 0.07; toy.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), M(c, { roughness: 0.15 })); h.position.y = 0.17; toy.add(h);
    toy.children.forEach(m => (m.castShadow = true)); shelf.add(toy);
  });

  // ---- lantern floor lamp
  const lamp = new THREE.Group(); lamp.position.set(1.45, 0, -0.9); scene.add(lamp);
  const iron = M(0x2b2420, { roughness: 0.4, metalness: 0.8 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 12), iron); pole.position.y = 0.75; lamp.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 32), iron); base.position.y = 0.025; lamp.add(base);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc56b, emissive: 0xffa040, emissiveIntensity: 1.6, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  cage.position.y = 1.72; lamp.add(cage);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 6), iron); cap.position.y = 1.97; lamp.add(cap);
  lamp.traverse(m => { if (m.isMesh) m.castShadow = true; });

  // ---- ikat rug
  const ikat = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b83227'; g.fillRect(0, 0, w, h);
    const cols = ['#e8a317', '#0f4537', '#fbf4e4'];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = c * 64 + 32, y = r * 64 + 32; g.save(); g.translate(x, y); g.rotate(Math.PI / 4);
      g.fillStyle = cols[(r + c) % 3]; g.globalAlpha = 0.9; const s = 20 + ((r * c) % 3) * 4;
      g.fillRect(-s / 2 + (Math.random() - 0.5) * 3, -s / 2, s, s); g.restore();   // slightly smudged edges, like resist-dyed thread
    }
    g.strokeStyle = '#fbf4e4'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  });
  const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), M(0xffffff, { map: ikat, roughness: 0.95 })), 0.2, 0.006, 0.2, { cast: false }); rug.rotation.x = -Math.PI / 2;

  // ---- Gongadi cushion + bolster (dark Deccani wool)
  const wool = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3b3129'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = '#e8a317'; g.fillRect(0, h * 0.45, w, 10); g.fillStyle = '#b83227'; g.fillRect(0, h * 0.45 + 12, w, 5); });
  const cushion = add(new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.26, 0.9, 4, 0.11), M(0xffffff, { map: wool, roughness: 1 })), 0.55, 0.13, -0.25);
  const bolster = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.75, 8, 16), M(0xffffff, { map: wool, roughness: 1 })), 0.55, 0.42, -0.62); bolster.rotation.z = Math.PI / 2;

  // ---- low table with a pustaka peetham (folding book stand), an open book and a bookmark ribbon
  const table = add(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.06, 0.6, 2, 0.02), teak), -0.35, 0.42, 0.55);
  [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]].forEach(([x, z]) => add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.4, 10), teak), -0.35 + x, 0.2, 0.55 + z));
  const stand = new THREE.Group(); stand.position.set(-0.35, 0.47, 0.55); scene.add(stand);
  [-1, 1].forEach(s => { const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.32), teak); leaf.position.set(0, 0.11, s * 0.08); leaf.rotation.x = s * 0.9; leaf.castShadow = true; stand.add(leaf); });
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.26), M(0xf6ecd6)); pages.position.set(0, 0.2, 0.06); pages.rotation.x = -0.55; pages.castShadow = true; stand.add(pages);
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.002, 0.22), M(0xb83227, { roughness: 0.4 })); ribbon.position.set(0.05, 0.2, 0.17); ribbon.rotation.x = -0.2; stand.add(ribbon);
  // chai
  const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.09, 20), M(0xfbf4e4, { roughness: 0.3 })), -0.05, 0.5, 0.7);

  // ---- ikat book sleeve leaning on the cushion
  const sleeve = add(new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.42, 0.05, 2, 0.015), M(0xffffff, { map: ikat, roughness: 0.9 })), 1.25, 0.21, 0.6); sleeve.rotation.set(-0.25, -0.5, 0.1);

  // ---- framed Telugu verse print above
  const verse = canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#fbf4e4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8a317'; g.lineWidth = 8; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#0f4537'; g.textAlign = 'center'; g.font = 'bold 54px "Baloo Tammudu 2", sans-serif';
    ['మరో ప్రపంచం,', 'మరో ప్రపంచం,', 'పిలిచింది!'].forEach((l, i) => g.fillText(l, w / 2, 230 + i * 80));
    g.font = '30px "Baloo Tammudu 2", sans-serif'; g.fillStyle = '#7b4b2a'; g.fillText('— శ్రీశ్రీ', w / 2, 500);
  });
  add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.04), teak), -0.2, 2.35, -2.06);   // print frame
  const print = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.7), M(0xffffff, { map: verse, roughness: 0.9 })); print.position.set(-0.2, 2.35, -2.035); scene.add(print);
  // plant
  const pot = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20), M(0xc4622d, { roughness: 0.8 })), -1.65, 0.15, 0.85);
  for (let i = 0; i < 9; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M(0x2f8a3a, { roughness: 0.6 })); lf.scale.set(0.5, 1.8, 0.2); const a = (i / 9) * Math.PI * 2; lf.position.set(-1.65 + Math.cos(a) * 0.08, 0.5 + (i % 3) * 0.08, 0.85 + Math.sin(a) * 0.08); lf.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6); lf.castShadow = true; scene.add(lf); }

  // ---- floating dust in the window light
  const dustN = 80, dg = new THREE.BufferGeometry(), dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = 0.5 + Math.random() * 1.2; dp[i * 3 + 1] = 0.5 + Math.random() * 2; dp[i * 3 + 2] = -1.8 + Math.random() * 2; }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xfff1c0, size: 0.018, transparent: true, opacity: 0.7, depthWrite: false })); scene.add(dust);

  // ---- hotspots (HTML buttons projected from 3D)
  const hs = hotspots.map(h => {
    const btn = document.createElement('button'); btn.className = 'hot'; btn.type = 'button'; btn.dataset.cat = h.cat;
    btn.innerHTML = `<span>${labels(h.cat)}</span>`; btn.setAttribute('aria-label', labels(h.cat));
    btn.addEventListener('click', () => onPick?.(h.cat)); hotLayer.appendChild(btn);
    return { ...h, v: new THREE.Vector3(...h.pos), btn };
  });

  // ---- camera: drag to orbit within limits; focus glides to a hotspot
  const look = new THREE.Vector3(-0.1, 1.0, -0.6), lookTarget = look.clone();
  let yaw = 0.35, pitch = 0.28, yawT = yaw, pitchT = pitch, dist = isSmall ? 5.4 : 4.6, distT = dist;
  let dragging = false, lx = 0, ly = 0, idle = 0;
  canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!dragging) return; yawT = clamp(yawT - (e.clientX - lx) * 0.005, -0.25, 1.05); pitchT = clamp(pitchT + (e.clientY - ly) * 0.003, 0.08, 0.6); lx = e.clientX; ly = e.clientY; idle = 0; });
  addEventListener('pointerup', () => (dragging = false));

  function focus(cat) {
    const h = hs.find(x => x.cat === cat); if (!h) return;
    lookTarget.copy(h.v).lerp(new THREE.Vector3(0, 1, -0.6), 0.35);
    yawT = clamp(Math.atan2(h.v.x + 0.6, 2.2) * 0.9 + 0.2, -0.25, 1.05); distT = isSmall ? 4.6 : 3.6; idle = 0;
    hs.forEach(x => x.btn.classList.toggle('on', x.cat === cat));
  }
  function reset() { lookTarget.set(-0.1, 1.0, -0.6); distT = isSmall ? 5.4 : 4.6; hs.forEach(x => x.btn.classList.remove('on')); }
  function relabel() { hs.forEach(h => { h.btn.querySelector('span').textContent = labels(h.cat); h.btn.setAttribute('aria-label', labels(h.cat)); }); }

  const tmp = new THREE.Vector3();
  function frame(t, dt) {
    fit(renderer, camera, canvas);
    idle += dt;
    if (!dragging && idle > 4 && !reduceMotion) yawT = 0.4 + Math.sin(t * 0.15) * 0.35;   // slow idle drift
    yaw = damp(yaw, yawT, 4, dt); pitch = damp(pitch, pitchT, 4, dt); dist = damp(dist, distT, 3, dt);
    look.lerp(lookTarget, 1 - Math.exp(-3 * dt));
    camera.position.set(look.x + Math.sin(yaw) * dist * Math.cos(pitch), look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * dist * Math.cos(pitch));
    camera.lookAt(look);
    lampLight.intensity = 9 + Math.sin(t * 7) * 0.4 + Math.sin(t * 13) * 0.3;   // a little lantern flicker
    const d = dg.attributes.position.array;
    if (!reduceMotion) { for (let i = 0; i < dustN; i++) { d[i * 3 + 1] += Math.sin(t * 0.5 + i) * 0.0008; d[i * 3] += Math.cos(t * 0.3 + i) * 0.0006; } dg.attributes.position.needsUpdate = true; }
    renderer.render(scene, camera);
    // project hotspots
    const r = canvas.getBoundingClientRect();
    hs.forEach(h => {
      tmp.copy(h.v).project(camera);
      const px = (tmp.x * 0.5 + 0.5) * r.width, py = (-tmp.y * 0.5 + 0.5) * r.height;
      // only show a dot that sits fully inside the frame; a half-clipped dot can't be tapped
      const vis = tmp.z < 1 && px > 22 && px < r.width - 22 && py > 22 && py < r.height - 22;
      h.btn.style.left = `${px}px`; h.btn.style.top = `${py}px`;
      h.btn.hidden = !vis;
    });
  }

  return { frame, focus, reset, relabel };
}
