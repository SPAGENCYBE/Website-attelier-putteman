// Atelier Putteman — 3D-weergave van de ontwerper (three.js)
// Kledij en tassen: "opgeblazen" vorm op basis van het silhouet (voor- en achterkant met eigen ontwerp).
// Mok: cilinder met oor, ontwerp rondom. Pet: bolle kap met klep.
import {
  Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, Mesh, Group, BufferGeometry,
  Float32BufferAttribute, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, CylinderGeometry, TorusGeometry,
  SphereGeometry, CircleGeometry, Shape, ExtrudeGeometry, Raycaster, Vector2, BackSide, DoubleSide, Color,
  ACESFilmicToneMapping, OrbitControls,
} from './vendor/three.min.js';

const U = 100; // 100 ontwerp-eenheden = 1 3D-eenheid; het ontwerpvlak is 500 x 500 met (250, 250) in het midden

// ---------- afstandsveld (EDT, Felzenszwalb) ----------
function edt1d(f, n) {
  const d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; }
  return d;
}
function edt(grid, w, h) { // grid: 0 = bron, 1e20 = elders; geeft afstanden (pixels)
  const out = new Float32Array(w * h), col = new Float32Array(h);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) col[y] = grid[y * w + x]; const d = edt1d(col, h); for (let y = 0; y < h; y++) out[y * w + x] = d[y]; }
  const row = new Float32Array(w);
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) row[x] = out[y * w + x]; const d = edt1d(row, w); for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]); }
  return out;
}
/** Getekend afstandsveld in ontwerp-eenheden: negatief binnen, positief buiten. */
function signedField(mask, N) {
  const inside = new Float32Array(N * N), outside = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { const m = mask[i]; inside[i] = m ? 1e20 : 0; outside[i] = m ? 0 : 1e20; }
  const dIn = edt(inside, N, N), dOut = edt(outside, N, N), k = 500 / N, sdf = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) sdf[i] = (mask[i] ? -(dIn[i] - 0.5) : dOut[i] - 0.5) * k;
  return (x, y) => { // bilineair, x/y in ontwerp-eenheden
    const fx = Math.min(N - 1.001, Math.max(0, x / k - 0.5)), fy = Math.min(N - 1.001, Math.max(0, y / k - 0.5));
    const x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, i = y0 * N + x0;
    return (sdf[i] * (1 - tx) + sdf[i + 1] * tx) * (1 - ty) + (sdf[i + N] * (1 - tx) + sdf[i + N + 1] * tx) * ty;
  };
}

// ---------- opgeblazen silhouet ----------
function inflated(maskCanvas, { thick = 30, round = 30, belly = 16 } = {}) {
  const N = maskCanvas.width, data = maskCanvas.getContext('2d').getImageData(0, 0, N, N).data, mask = new Uint8Array(N * N);
  let minX = N, minY = N, maxX = 0, maxY = 0;
  for (let i = 0; i < N * N; i++) if (data[i * 4 + 3] > 100) { mask[i] = 1; const x = i % N, y = (i / N) | 0; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const sdf = signedField(mask, N), k = 500 / N;
  const bx0 = (minX - 3) * k, by0 = (minY - 3) * k, bx1 = (maxX + 4) * k, by1 = (maxY + 4) * k;
  const G = 190, step = Math.max(bx1 - bx0, by1 - by0) / G, nx = Math.ceil((bx1 - bx0) / step) + 1, ny = Math.ceil((by1 - by0) / step) + 1;
  const px = new Float32Array(nx * ny), py = new Float32Array(nx * ny), pz = new Float32Array(nx * ny), inn = new Uint8Array(nx * ny), core = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const id = j * nx + i; let x = bx0 + i * step, y = by0 + j * step; let s = sdf(x, y);
    inn[id] = s < 0 ? 1 : 0; core[id] = s < -step * 0.7 ? 1 : 0;
    if (s > -step * 0.7) { // dicht bij of buiten de rand: exact op de rand leggen (gladde contour)
      for (let it = 0; it < 6; it++) {
        const e = 0.6, gx = (sdf(x + e, y) - sdf(x - e, y)) / (2 * e), gy = (sdf(x, y + e) - sdf(x, y - e)) / (2 * e), gl = Math.hypot(gx, gy) || 1;
        x -= (gx / gl) * s; y -= (gy / gl) * s; s = sdf(x, y);
        if (Math.abs(s) < 0.05) break;
      }
      inn[id] = 1;
    }
    const d = Math.max(0, -sdf(x, y)), r = Math.min(1, d / round);
    const prof = Math.min(thick * Math.sqrt(1 - (1 - r) * (1 - r)), d * 1.3);
    px[id] = x; py[id] = y; pz[id] = prof + (prof > 0 ? belly * (1 - Math.pow((x - 250) / 260, 2)) * Math.min(1, d / round) : 0);
  }
  const orig = (id) => [bx0 + (id % nx) * step, by0 + ((id / nx) | 0) * step];
  const sdfMid = (a, b, c) => { const A = orig(a), B = orig(b), C = orig(c); return sdf((A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3); };
  const make = (sign) => {
    const pos = [], uv = [], idx = [];
    for (let id = 0; id < nx * ny; id++) {
      pos.push((px[id] - 250) / U, (250 - py[id]) / U, (sign * pz[id]) / U);
      uv.push(sign > 0 ? px[id] / 500 : (500 - px[id]) / 500, 1 - py[id] / 500);
    }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      const t1 = (core[a] || core[b] || core[c]) || (inn[a] && inn[b] && inn[c] && sdfMid(a, b, c) < 0);
      const t2 = (core[b] || core[d] || core[c]) || (inn[b] && inn[d] && inn[c] && sdfMid(b, d, c) < 0);
      if (t1) sign > 0 ? idx.push(a, c, b) : idx.push(a, b, c);
      if (t2) sign > 0 ? idx.push(b, c, d) : idx.push(b, d, c);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  return { front: make(1), back: make(-1) };
}

function texture(canvas, renderer) {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

/**
 * opts: template, sides [{id}], canvases: { side: () => canvas }, mask: () => canvas (kleding/tas),
 *       mugMap {r, circ, top, height}, colors: () => [hexA, hexB], onPointer(phase, hit) -> bool
 */
export function create3D(host, opts) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new HemisphereLight(0xfff6e8, 0x4a4636, 1.35));
  const key = new DirectionalLight(0xffffff, 1.9); key.position.set(3.5, 4, 6); scene.add(key);
  const rim = new DirectionalLight(0xffe2b8, 0.8); rim.position.set(-5, 2, -4); scene.add(rim);
  const fill = new DirectionalLight(0xffffff, 0.45); fill.position.set(-4, -1, 5); scene.add(fill);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 7; controls.maxDistance = 16; controls.minPolarAngle = Math.PI * 0.22; controls.maxPolarAngle = Math.PI * 0.72;
  controls.rotateSpeed = 0.7;

  const root = new Group(); scene.add(root);
  const tex = {}, pickables = [];
  let colorMats = [];
  const T = opts.template;

  if (T === 'mok') {
    const { r, top, height } = opts.mugMap; // in ontwerp-eenheden
    const R = r / U, Hh = height / U, y0 = (250 - top) / U - Hh / 2;
    tex.front = texture(opts.canvases.front(), renderer);
    const body = new Mesh(new CylinderGeometry(R, R * 0.97, Hh, 96, 1, true, Math.PI, Math.PI * 2), new MeshStandardMaterial({ map: tex.front, roughness: 0.28, metalness: 0 }));
    body.position.y = y0; body.userData = { side: 'front', kind: 'mug' }; root.add(body); pickables.push(body);
    const inner = new Mesh(new CylinderGeometry(R * 0.93, R * 0.9, Hh * 0.98, 96, 1, true), new MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, side: BackSide }));
    inner.position.y = y0 + Hh * 0.01; root.add(inner);
    const bottom = new Mesh(new CircleGeometry(R * 0.9, 64), new MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.3 }));
    bottom.rotation.x = -Math.PI / 2; bottom.position.y = y0 - Hh / 2 + 0.06; root.add(bottom);
    const lip = new Mesh(new TorusGeometry(R * 0.965, R * 0.035, 12, 96), new MeshStandardMaterial({ roughness: 0.28 }));
    lip.rotation.x = Math.PI / 2; lip.position.y = y0 + Hh / 2; root.add(lip); colorMats.push(lip.material);
    const handle = new Mesh(new TorusGeometry(Hh * 0.27, R * 0.11, 20, 48, Math.PI * 1.15), new MeshStandardMaterial({ roughness: 0.28 }));
    handle.rotation.z = -Math.PI * 0.575; handle.position.set(R * 0.98, y0 + Hh * 0.02, 0); root.add(handle); colorMats.push(handle.material);
    const base = new Mesh(new CircleGeometry(R * 0.97, 64), new MeshStandardMaterial({ roughness: 0.3, side: DoubleSide }));
    base.rotation.x = -Math.PI / 2; base.position.y = y0 - Hh / 2; root.add(base); colorMats.push(base.material);
  } else if (T === 'pet') {
    // kap: halve bol, iets hoger dan breed; ontwerp op de voorkant via frontale projectie
    const R = 1.38, sy = 1.32, baseY = (250 - 300) / U;
    const g = new SphereGeometry(R, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setY(i, y * sy);
      if (z > -0.05) uv.setXY(i, (250 + (x / R) * 138) / 500, 1 - (300 - (y / R) * 192) / 500);
      else uv.setXY(i, 0.01, 0.01);
    }
    g.computeVertexNormals();
    tex.front = texture(opts.canvases.front(), renderer);
    const crown = new Mesh(g, new MeshStandardMaterial({ map: tex.front, roughness: 0.85 }));
    crown.position.y = baseY; crown.userData = { side: 'front', kind: 'cap' }; root.add(crown); pickables.push(crown);
    const brimShape = new Shape();
    const steps = 40;
    for (let i = 0; i <= steps; i++) { const a = Math.PI * (0.06 + 0.88 * i / steps); const p = [Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.75]; i ? brimShape.lineTo(p[0], p[1]) : brimShape.moveTo(p[0], p[1]); }
    for (let i = steps; i >= 0; i--) { const a = Math.PI * (0.06 + 0.88 * i / steps); brimShape.lineTo(Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98); }
    const brim = new Mesh(new ExtrudeGeometry(brimShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 }), new MeshStandardMaterial({ roughness: 0.8 }));
    const tilt = 0.12;
    brim.position.set(0, baseY + 0.03 + R * 0.98 * Math.sin(tilt), 0);
    brim.rotation.set(Math.PI / 2 + tilt, 0, 0);
    root.add(brim); colorMats.push({ mat: brim.material, idx: 1 });
    const btn = new Mesh(new SphereGeometry(0.09, 16, 12), new MeshStandardMaterial({ roughness: 0.8 }));
    btn.position.y = baseY + R * sy; root.add(btn); colorMats.push({ mat: btn.material, idx: 1 });
    const band = new Mesh(new CylinderGeometry(R * 1.005, R * 1.005, 0.12, 96, 1, true), new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide }));
    band.position.y = baseY + 0.05; root.add(band); colorMats.push({ mat: band.material, idx: 1 });
    const inside = new Mesh(new SphereGeometry(R * 0.985, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new MeshStandardMaterial({ roughness: 0.9, side: BackSide }));
    inside.scale.y = sy; inside.position.y = baseY; root.add(inside); colorMats.push({ mat: inside.material, idx: 1, dark: true });
    root.rotation.x = 0.12;
  } else {
    const shape = T === 'draagtas' ? { thick: 16, round: 18, belly: 10 } : { thick: 26, round: 32, belly: 18 };
    const geo = inflated(opts.mask(), shape);
    const sides = opts.sides.map((s) => s.id);
    tex.front = texture(opts.canvases.front(), renderer);
    tex.back = texture(opts.canvases.back(), renderer);
    const mat = (t) => new MeshStandardMaterial({ map: t, roughness: T === 'draagtas' ? 0.95 : 0.9, metalness: 0 });
    const f = new Mesh(geo.front, mat(tex.front)); f.userData = { side: 'front', kind: 'flat' };
    const b = new Mesh(geo.back, mat(tex.back)); b.userData = { side: sides.includes('back') ? 'back' : 'front', kind: 'flatback', mirror: !sides.includes('back') };
    root.add(f, b); pickables.push(f, b);
  }

  const setColors = () => {
    const [a, b] = opts.colors();
    for (const m of colorMats) {
      if (m.mat) { const c = new Color(m.idx ? b || a : a); if (m.dark) c.multiplyScalar(0.7); m.mat.color = c; } else m.color = new Color(a);
    }
  };
  setColors();

  // camera
  const DIST = T === 'mok' ? 11 : T === 'pet' ? 10.5 : 12.5;
  let az = -0.45, animating = null;
  const placeCam = (a, polar = Math.PI * 0.47) => camera.position.set(Math.sin(a) * Math.sin(polar) * DIST, Math.cos(polar) * DIST + (T === 'pet' ? 0.3 : 0), Math.cos(a) * Math.sin(polar) * DIST);
  placeCam(az); controls.target.set(0, T === 'pet' ? 0.2 : 0, 0); controls.update();
  function turnTo(target) {
    const cur = Math.atan2(camera.position.x, camera.position.z);
    let delta = target - cur; while (delta > Math.PI) delta -= 2 * Math.PI; while (delta < -Math.PI) delta += 2 * Math.PI;
    const polar = Math.acos(Math.max(-1, Math.min(1, (camera.position.y - controls.target.y) / camera.position.distanceTo(controls.target))));
    animating = { from: cur, delta, t0: performance.now(), polar };
  }

  // slepen op het model
  const ray = new Raycaster(), ndc = new Vector2();
  let grabbing = false;
  const hitAt = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(pickables, false)[0];
    if (!h || !h.uv) return null;
    const ud = h.object.userData;
    if (ud.kind === 'mug') { const m = opts.mugMap; return { side: 'front', x: 250 + (h.uv.x - 0.5) * m.circ, y: m.top + (1 - h.uv.y) * m.height }; }
    if (ud.kind === 'cap') { if (h.uv.x < 0.02 && h.uv.y < 0.02) return null; return { side: 'front', x: h.uv.x * 500, y: (1 - h.uv.y) * 500 }; }
    if (ud.mirror) return null;
    return { side: ud.side, x: h.uv.x * 500, y: (1 - h.uv.y) * 500 };
  };
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const hit = hitAt(e);
    if (hit && opts.onPointer('down', hit)) { grabbing = true; controls.enabled = false; host.setPointerCapture && host.setPointerCapture(e.pointerId); e.preventDefault(); }
  };
  const onMove = (e) => {
    if (grabbing) { const hit = hitAt(e); if (hit) opts.onPointer('move', hit); }
    else if (e.pointerType === 'mouse') { const hit = hitAt(e); host.style.cursor = hit && opts.onPointer('hover', hit) ? 'grab' : 'auto'; }
  };
  const onUp = () => { if (grabbing) { grabbing = false; controls.enabled = true; opts.onPointer('up'); } };
  host.addEventListener('pointerdown', onDown, true);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp); host.addEventListener('pointercancel', onUp);
  controls.addEventListener('start', () => { animating = null; host.classList.add('turned'); });

  // formaat en render-lus
  const resize = () => { const w = host.clientWidth || 300, h = host.clientHeight || w; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  let alive = true, intro = performance.now();
  const loop = (now) => {
    if (!alive) return;
    if (animating) {
      const t = Math.min(1, (now - animating.t0) / 650), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      placeCam(animating.from + animating.delta * e, animating.polar); if (t >= 1) animating = null;
    } else if (intro && !host.classList.contains('turned')) { // zacht inzwaaien
      const t = Math.min(1, (now - intro) / 1600); placeCam(-0.45 + 0.3 * (1 - Math.pow(1 - t, 3))); if (t >= 1) intro = 0;
    }
    controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  return {
    update() { for (const t of Object.values(tex)) t.needsUpdate = true; setColors(); },
    showSide(id) { turnTo(id === 'back' ? Math.PI : -0.15); },
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); },
    dispose() { alive = false; ro.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
