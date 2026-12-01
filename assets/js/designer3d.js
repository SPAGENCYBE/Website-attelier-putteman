// Atelier Putteman — 3D-weergave van de ontwerper (three.js)
// T-shirt en hoodie: vorm op basis van het silhouet, met dikte, plooien, halsopening en stofstructuur.
// Mok: gedraaid profiel met wanddikte, ronde rand, voet en gebogen oor, geglazuurd.
// Belichting: studio-omgeving (RoomEnvironment) + zachte schaduw eronder.
import {
  Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, Mesh, Group, BufferGeometry,
  Float32BufferAttribute, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace,
  CylinderGeometry, Raycaster, Vector2, Vector3, DoubleSide, Color, PlaneGeometry,
  LatheGeometry, TubeGeometry, CatmullRomCurve3, RepeatWrapping, PMREMGenerator, NoColorSpace, NeutralToneMapping,
  OrbitControls, RoomEnvironment,
} from './vendor/three.min.js';

const U = 100; // 100 ontwerp-eenheden = 1 3D-eenheid; ontwerpvlak 500 x 500, midden (250, 250)
const W3 = (x, y, z) => new Vector3((x - 250) / U, (250 - y) / U, z / U);

// ---------- ruis ----------
const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s = 0) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 3) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 7) * 0.15;
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

// ---------- afstandsveld (EDT) ----------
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
function edt(grid, w, h) {
  const out = new Float32Array(w * h), col = new Float32Array(h), row = new Float32Array(w);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) col[y] = grid[y * w + x]; const d = edt1d(col, h); for (let y = 0; y < h; y++) out[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) row[x] = out[y * w + x]; const d = edt1d(row, w); for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]); }
  return out;
}
function signedField(mask, N) {
  const inside = new Float32Array(N * N), outside = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { const m = mask[i]; inside[i] = m ? 1e20 : 0; outside[i] = m ? 0 : 1e20; }
  const dIn = edt(inside, N, N), dOut = edt(outside, N, N), k = 500 / N, sdf = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) sdf[i] = (mask[i] ? -(dIn[i] - 0.5) : dOut[i] - 0.5) * k;
  return (x, y) => {
    const fx = Math.min(N - 1.001, Math.max(0, x / k - 0.5)), fy = Math.min(N - 1.001, Math.max(0, y / k - 0.5));
    const x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, i = y0 * N + x0;
    return (sdf[i] * (1 - tx) + sdf[i + 1] * tx) * (1 - ty) + (sdf[i + N] * (1 - tx) + sdf[i + N + 1] * tx) * ty;
  };
}

// ---------- plooien en details per kledingstuk ----------
function fold(sx, sy, dx, dy, x, y, len, width, freq, amp) {
  const l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, px = x - sx, py = y - sy;
  const along = px * ux + py * uy, across = -px * uy + py * ux;
  if (along < -20 || along > len) return 0;
  return amp * Math.sin(across / freq) * Math.exp(-(across * across) / (2 * width * width)) * Math.sin(Math.PI * Math.min(1, Math.max(0, (along + 20) / (len + 20))));
}
const DETAIL = {
  tshirt(x, y, side) {
    const s = side > 0 ? 1 : 5;
    let f = (fbm(x / 55, y / 55, s) - 0.5) * 7;
    f += 2.4 * Math.sin((x - 250) / 21 + fbm(x / 90, y / 90, s + 2) * 4) * smooth(230, 440, y);
    f += fold(158, 196, 1.4, 1, x, y, 120, 26, 8, 3.2) + fold(342, 196, -1.4, 1, x, y, 120, 26, 8, 3.2);
    f += 1.4 * Math.sin(x / 15 + y / 40) * smooth(418, 450, y);
    if (x < 150 || x > 350) f += 1.6 * Math.sin((y + Math.abs(x - 250) * 0.6) / 9) * smooth(120, 170, y) * (1 - smooth(185, 205, y));
    return f;
  },
  hoodie(x, y, side) {
    const s = side > 0 ? 2 : 9;
    let f = (fbm(x / 60, y / 60, s) - 0.5) * 8;
    f += 2.2 * Math.sin((x - 250) / 24 + fbm(x / 80, y / 80, s + 1) * 4) * smooth(220, 420, y) * (1 - smooth(425, 440, y));
    f += fold(150, 215, 1.2, 1, x, y, 110, 24, 9, 3) + fold(350, 215, -1.2, 1, x, y, 110, 24, 9, 3);
    if (x < 125 || x > 375) f += 2.2 * Math.sin(y / 8.5) * smooth(250, 290, y) * (1 - smooth(330, 360, y));
    if (side > 0 && x > 176 && x < 324 && y > 334 && y < 414) f += 2.5 * smooth(176, 186, x) * (1 - smooth(314, 324, x)) * smooth(334, 344, y) * (1 - smooth(404, 414, y));
    return f;
  },
};
// uitgediepte openingen (hals, kap) op de voorkant
const WELLS = {
  tshirt: [{ cx: 250, cy: 48, rx: 43, ry: 46, depth: 1.25 }],
  hoodie: [{ cx: 250, cy: 80, rx: 42, ry: 29, depth: 1.35 }],
};

function makeHeight(sdf, T, opts) {
  const { thick, round, belly } = opts;
  return (x, y, side) => {
    const d = Math.max(0, -sdf(x, y)), r = Math.min(1, d / round);
    let z = Math.min(thick * Math.sqrt(1 - (1 - r) * (1 - r)), d * 1.3);
    if (z <= 0) return 0;
    z += belly * (1 - Math.pow((x - 250) / 260, 2)) * r;
    z += (DETAIL[T] ? DETAIL[T](x, y, side) : 0) * r;
    if (side > 0) for (const w of WELLS[T] || []) {
      const t = 1 - ((x - w.cx) / w.rx) ** 2 - ((y - w.cy) / w.ry) ** 2;
      if (t > 0) z -= z * w.depth * smooth(0, 0.35, t);
    }
    return z;
  };
}

function inflated(maskCanvas, T, opts) {
  const N = maskCanvas.width, data = maskCanvas.getContext('2d').getImageData(0, 0, N, N).data, mask = new Uint8Array(N * N);
  let minX = N, minY = N, maxX = 0, maxY = 0;
  for (let i = 0; i < N * N; i++) if (data[i * 4 + 3] > 100) { mask[i] = 1; const x = i % N, y = (i / N) | 0; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const sdf = signedField(mask, N), k = 500 / N, height = makeHeight(sdf, T, opts);
  const bx0 = (minX - 3) * k, by0 = (minY - 3) * k, bx1 = (maxX + 4) * k, by1 = (maxY + 4) * k;
  const G = 200, step = Math.max(bx1 - bx0, by1 - by0) / G, nx = Math.ceil((bx1 - bx0) / step) + 1, ny = Math.ceil((by1 - by0) / step) + 1;
  const px = new Float32Array(nx * ny), py = new Float32Array(nx * ny), inn = new Uint8Array(nx * ny), core = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const id = j * nx + i; let x = bx0 + i * step, y = by0 + j * step; let s = sdf(x, y);
    inn[id] = s < 0 ? 1 : 0; core[id] = s < -step * 0.7 ? 1 : 0;
    if (s > -step * 0.7) {
      for (let it = 0; it < 6; it++) {
        const e = 0.6, gx = (sdf(x + e, y) - sdf(x - e, y)) / (2 * e), gy = (sdf(x, y + e) - sdf(x, y - e)) / (2 * e), gl = Math.hypot(gx, gy) || 1;
        x -= (gx / gl) * s; y -= (gy / gl) * s; s = sdf(x, y);
        if (Math.abs(s) < 0.05) break;
      }
      inn[id] = 1;
    }
    px[id] = x; py[id] = y;
  }
  const orig = (id) => [bx0 + (id % nx) * step, by0 + ((id / nx) | 0) * step];
  const sdfMid = (a, b, c) => { const A = orig(a), B = orig(b), C = orig(c); return sdf((A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3); };
  const make = (sign) => {
    const pos = [], uv = [], idx = [];
    for (let id = 0; id < nx * ny; id++) {
      pos.push((px[id] - 250) / U, (250 - py[id]) / U, (sign * height(px[id], py[id], sign)) / U);
      uv.push(sign > 0 ? px[id] / 500 : (500 - px[id]) / 500, 1 - py[id] / 500);
    }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if ((core[a] || core[b] || core[c]) || (inn[a] && inn[b] && inn[c] && sdfMid(a, b, c) < 0)) sign > 0 ? idx.push(a, c, b) : idx.push(a, b, c);
      if ((core[b] || core[d] || core[c]) || (inn[b] && inn[d] && inn[c] && sdfMid(b, d, c) < 0)) sign > 0 ? idx.push(b, c, d) : idx.push(b, d, c);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  return { front: make(1), back: make(-1), height, minY: by1 };
}

// ---------- stofstructuur (normal map, tegelbaar) ----------
function knitNormal(kind) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), img = g.createImageData(S, S), h = new Float32Array(S * S);
  const cols = kind === 'fleece' ? 12 : 16, rows = cols * 1.25;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / S) * cols, v = (y / S) * rows, cu = u - Math.floor(u), cv = v - Math.floor(v);
    const leg = Math.abs(cu - 0.5) * 2, lean = cu < 0.5 ? cv + (0.5 - cu) * 0.6 : cv + (cu - 0.5) * 0.6; // V-vormige steek
    let val = (1 - leg) * 0.6 + 0.4 * Math.sin(Math.PI * ((lean % 1 + 1) % 1));
    val += (hash(x, y, 1) - 0.5) * (kind === 'fleece' ? 0.45 : 0.2);
    h[y * S + x] = val;
  }
  const at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 1.6, dy = (at(x, y + 1) - at(x, y - 1)) * 1.6, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255; img.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255; img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = NoColorSpace; t.repeat.set(kind === 'fleece' ? 14 : 18, kind === 'fleece' ? 14 : 18);
  return t;
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 4, 128, 128, 128);
  gr.addColorStop(0, 'rgba(40,34,24,.55)'); gr.addColorStop(0.45, 'rgba(40,34,24,.22)'); gr.addColorStop(1, 'rgba(40,34,24,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

function texture(canvas, renderer) {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

/**
 * opts: template, sides [{id}], canvases: { front(), back() }, mask() (kledij), mugMap {r, circ, top, height},
 *       colors() -> [hex], onPointer(phase, hit) -> bool
 */
export function create3D(host, opts) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 0.92;
  host.appendChild(renderer.domElement);
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new PerspectiveCamera(28, 1, 0.1, 100);
  scene.add(new HemisphereLight(0xfff6e8, 0x5a5443, 0.35));
  const key = new DirectionalLight(0xfff4e4, 1.35); key.position.set(5, 6, 4); scene.add(key);
  const rim = new DirectionalLight(0xffe2b8, 0.6); rim.position.set(-5, 3, -5); scene.add(rim);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 7; controls.maxDistance = 16; controls.minPolarAngle = Math.PI * 0.25; controls.maxPolarAngle = Math.PI * 0.62;
  controls.rotateSpeed = 0.7;

  const root = new Group(); scene.add(root);
  const tex = {}, pickables = [], colorMats = [];
  const T = opts.template;
  let floorY = -2;

  if (T === 'mok') {
    const { r, top, height } = opts.mugMap;
    const R = r / U, yTop = (250 - top) / U, yBot = yTop - height / U, wall = 0.1;
    const glaze = { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.8 };
    tex.front = texture(opts.canvases.front(), renderer);
    const outer = new Mesh(new CylinderGeometry(R, R, yTop - yBot, 128, 1, true, Math.PI, Math.PI * 2), new MeshPhysicalMaterial({ map: tex.front, ...glaze }));
    outer.position.y = (yTop + yBot) / 2; outer.userData = { side: 'front', kind: 'mug' }; root.add(outer); pickables.push(outer);
    // rand, binnenwand en binnenbodem als één gedraaid profiel (de buitenwand is de bedrukte cilinder)
    const prof = [
      [0, yBot + 0.2], [R - wall - 0.08, yBot + 0.2], [R - wall, yBot + 0.3], [R - wall, yTop - 0.02],
      [R - wall + 0.012, yTop + 0.03], [R - wall / 2, yTop + 0.048], [R - 0.012, yTop + 0.03], [R, yTop - 0.005],
    ].map(([x, y]) => new Vector2(Math.max(0.0001, x), y));
    const rimMat = new MeshPhysicalMaterial({ ...glaze, side: DoubleSide });
    root.add(new Mesh(new LatheGeometry(prof, 128), rimMat)); colorMats.push({ mat: rimMat });
    const foot = [[R, yBot + 0.005], [R - 0.02, yBot - 0.04], [R - 0.09, yBot - 0.07], [R - 0.2, yBot - 0.07], [R - 0.24, yBot - 0.03], [0.0001, yBot - 0.02]].map(([x, y]) => new Vector2(x, y));
    const footMat = new MeshPhysicalMaterial({ ...glaze, roughness: 0.35, side: DoubleSide });
    root.add(new Mesh(new LatheGeometry(foot, 128), footMat)); colorMats.push({ mat: footMat });
    const curve = new CatmullRomCurve3([
      new Vector3(R - 0.06, yTop - 0.42, 0), new Vector3(R + 0.32, yTop - 0.38, 0), new Vector3(R + 0.7, yTop - 0.62, 0),
      new Vector3(R + 0.78, (yTop + yBot) / 2 - 0.05, 0), new Vector3(R + 0.6, yBot + 0.78, 0), new Vector3(R + 0.25, yBot + 0.58, 0), new Vector3(R - 0.06, yBot + 0.55, 0),
    ]);
    const handleMat = new MeshPhysicalMaterial({ ...glaze });
    const handle = new Mesh(new TubeGeometry(curve, 80, 0.115, 24, false), handleMat); handle.scale.z = 0.72; handle.rotation.y = Math.PI / 2; root.add(handle); // oor achteraan, in de naad van de afdruk colorMats.push({ mat: handleMat });
    floorY = yBot - 0.07;
  } else {
    const shape = T === 'hoodie' ? { thick: 30, round: 34, belly: 20 } : { thick: 24, round: 30, belly: 16 };
    const geo = inflated(opts.mask(), T, shape);
    const normal = knitNormal(T === 'hoodie' ? 'fleece' : 'jersey');
    tex.front = texture(opts.canvases.front(), renderer);
    tex.back = texture(opts.canvases.back(), renderer);
    const mat = (t) => new MeshStandardMaterial({ map: t, normalMap: normal, normalScale: new Vector2(0.55, 0.55), roughness: T === 'hoodie' ? 0.97 : 0.92, metalness: 0, envMapIntensity: 0.32 });
    const f = new Mesh(geo.front, mat(tex.front)); f.userData = { side: 'front', kind: 'flat' };
    const hasBack = opts.sides.some((s) => s.id === 'back');
    const b = new Mesh(geo.back, mat(tex.back)); b.userData = { side: hasBack ? 'back' : 'front', kind: 'flat', mirror: !hasBack };
    root.add(f, b); pickables.push(f, b);
    const trimMat = new MeshStandardMaterial({ roughness: 0.9, normalMap: normal, normalScale: new Vector2(0.8, 0.8), envMapIntensity: 0.5 });
    colorMats.push({ mat: trimMat, shade: -0.06 });
    const onSurface = (pts, lift) => new CatmullRomCurve3(pts.map(([x, y]) => W3(x, y, geo.height(x, y, 1) + lift)));
    if (T === 'tshirt') { // boord rond de hals
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = (1 - t) ** 2 * 204 + 2 * (1 - t) * t * 250 + t * t * 296, y = (1 - t) ** 2 * 53 + 2 * (1 - t) * t * 98 + t * t * 53; pts.push([x, y]); }
      root.add(new Mesh(new TubeGeometry(onSurface(pts, 1.5), 64, 0.05, 10, false), trimMat));
    }
    if (T === 'hoodie') { // koordjes met metalen uiteinden
      const cordMat = new MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.6 }); colorMats.push({ mat: cordMat, contrast: true });
      const tipMat = new MeshStandardMaterial({ color: 0xb9b2a4, metalness: 0.9, roughness: 0.3 });
      for (const [x0, x1, bend] of [[236, 228, -4], [264, 272, 4]]) {
        const pts = [[x0, 104], [x0 + bend * 0.3, 130], [x1 + bend * 0.2, 158], [x1, 182]];
        const crv = onSurface(pts, 2.5);
        root.add(new Mesh(new TubeGeometry(crv, 40, 0.028, 8, false), cordMat));
        const end = crv.getPoint(1), tip = new Mesh(new CylinderGeometry(0.035, 0.035, 0.16, 12), tipMat);
        tip.position.copy(end).add(new Vector3(0, -0.07, 0)); root.add(tip);
      }
    }
    floorY = (250 - geo.minY) / U - 0.05;
  }

  // zachte schaduw op de "vloer"
  const shadow = new Mesh(new PlaneGeometry(T === 'mok' ? 4 : 6, T === 'mok' ? 4 : 2.2), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = floorY - 0.02; scene.add(shadow);

  const tint = (hex, amt) => { const c = new Color(hex); return amt ? c.offsetHSL(0, 0, amt) : c; };
  const setColors = () => {
    const [a] = opts.colors();
    const light = new Color(a).getHSL({}).l > 0.55;
    for (const m of colorMats) m.mat.color = m.contrast ? new Color(light ? 0x3a3a36 : 0xefe8da) : tint(a, m.shade || 0);
  };
  setColors();

  // camera
  const DIST = T === 'mok' ? 11.5 : 13;
  let animating = null;
  const placeCam = (a, polar = Math.PI * 0.46) => camera.position.set(Math.sin(a) * Math.sin(polar) * DIST, Math.cos(polar) * DIST, Math.cos(a) * Math.sin(polar) * DIST);
  placeCam(-0.45); controls.target.set(0, T === 'mok' ? -0.1 : -0.05, 0); controls.update();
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
    if (ud.mirror) return null;
    return { side: ud.side, x: h.uv.x * 500, y: (1 - h.uv.y) * 500 };
  };
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const hit = hitAt(e);
    if (hit && opts.onPointer('down', hit)) { grabbing = true; controls.enabled = false; e.preventDefault(); }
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

  const resize = () => { const w = host.clientWidth || 300, h = host.clientHeight || w; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  let alive = true, intro = performance.now();
  const loop = (now) => {
    if (!alive) return;
    if (animating) {
      const t = Math.min(1, (now - animating.t0) / 650), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      placeCam(animating.from + animating.delta * e, animating.polar); if (t >= 1) animating = null;
    } else if (intro && !host.classList.contains('turned')) {
      const t = Math.min(1, (now - intro) / 1600); placeCam(-0.45 + 0.3 * (1 - Math.pow(1 - t, 3))); if (t >= 1) intro = 0;
    }
    controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  return {
    update() { for (const t of Object.values(tex)) t.needsUpdate = true; setColors(); },
    showSide(id) { turnTo(id === 'back' ? Math.PI : -0.15); },
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); },
    dispose() { alive = false; ro.disconnect(); controls.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
