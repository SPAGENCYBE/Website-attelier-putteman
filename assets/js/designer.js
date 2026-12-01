/* Atelier Putteman — live ontwerper
 * Tekent het artikel in de gekozen kleur (SVG), met tekst en afbeelding die de klant
 * zelf plaatst, verschuift en schaalt. Maakt bij het bestellen een proefbeeld (PNG). */
(() => {
  const SCRIPT_URL = (document.currentScript && document.currentScript.src) || location.href;
  const FONTS = [
    { id: 'Inter', label: 'Modern', weight: 800 },
    { id: 'Playfair Display', label: 'Klassiek', weight: 700 },
    { id: 'Bebas Neue', label: 'Sport', weight: 400 },
    { id: 'Pacifico', label: 'Speels', weight: 400 },
    { id: 'Caveat', label: 'Handschrift', weight: 700 },
  ];
  const INK = ['#ffffff', '#111111', '#ffa239', '#c9a66b', '#c62828', '#1f3a8a', '#2e7d32', '#e91e63'];
  const W = 500, H = 500;

  // ---------- kleurhulp ----------
  const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgb2hex = (r) => '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const shade = (h, a) => rgb2hex(hex2rgb(h).map((v) => (a < 0 ? v * (1 + a) : v + (255 - v) * a)));
  const light = (h) => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55; };

  // ---------- sjablonen ----------
  // Elk sjabloon: kanten met drukzone [x, y, b, h] en een functie die de SVG van het artikel tekent.
  const defs = (c) => `<defs>
    <linearGradient id="apdShade" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".26"/><stop offset=".22" stop-color="#000" stop-opacity="0"/>
      <stop offset=".5" stop-color="#fff" stop-opacity="${light(c) ? '.10' : '.07'}"/><stop offset=".78" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>
    <linearGradient id="apdTop" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
    <filter id="apdDrop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#000" flood-opacity=".35"/></filter>
  </defs>`;
  const seam = (c) => shade(c, light(c) ? -0.22 : 0.18);
  const body = (d, c) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#apdShade)"/><path d="${d}" fill="url(#apdTop)"/>`;

  const TSHIRT = 'M150 70 L205 52 Q250 72 295 52 L350 70 L440 132 L404 204 L365 184 L367 452 Q250 470 133 452 L135 184 L96 204 L60 132 Z';
  const HOODIE = 'M140 92 Q195 66 250 98 Q305 66 360 92 L428 152 L446 402 L398 412 L380 228 L374 456 Q250 472 126 456 L120 228 L102 412 L54 402 L72 152 Z';

  const TEMPLATES = {
    tshirt: {
      sides: { front: [182, 118, 136, 178], back: [172, 104, 156, 230] },
      // fotorealistische mockup: zone = drukzone als fractie van de foto [x, y, b, h] (zelfde verhouding als hierboven)
      photo: {
        front: { src: '../img/mockup/tshirt-voor.webp', zone: [0.336, 0.157, 0.3406, 0.41] },
        back: { src: '../img/mockup/tshirt-achter.webp', zone: [0.326, 0.114, 0.362, 0.484] },
      },
      draw(side, [c]) {
        const s = seam(c);
        return `${defs(c)}<g filter="url(#apdDrop)">${body(TSHIRT, c)}</g>
          <path d="M150 70 L135 184 M350 70 L365 184" stroke="${s}" stroke-width="2" fill="none" opacity=".6"/>
          <path d="M72 120 L96 204 M428 120 L404 204" stroke="${s}" stroke-width="5" fill="none" opacity=".35"/>
          ${side === 'front'
            ? `<path d="M205 52 Q250 100 295 52" stroke="${s}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M212 56 Q250 88 288 56 Z" fill="${shade(c, -0.3)}"/>`
            : `<path d="M205 52 Q250 70 295 52" stroke="${s}" stroke-width="9" fill="none" stroke-linecap="round"/>`}
          <path d="M140 445 Q250 462 360 445" stroke="${s}" stroke-width="3" fill="none" opacity=".5"/>
          <path d="M175 330 Q190 390 170 440 M330 300 Q318 360 336 430" stroke="#000" stroke-opacity=".06" stroke-width="10" fill="none"/>`;
      },
    },
    hoodie: {
      sides: { front: [190, 198, 120, 126], back: [168, 168, 164, 200] },
      draw(side, [c]) {
        const s = seam(c), dk = shade(c, -0.28);
        const hoodFront = `<path d="M184 82 Q182 18 250 14 Q318 18 316 82 Q290 118 250 120 Q210 118 184 82 Z" fill="${shade(c, -0.08)}"/>
          <ellipse cx="250" cy="80" rx="44" ry="30" fill="${dk}"/>
          <path d="M236 108 L230 182 M264 108 L270 182" stroke="${shade(c, light(c) ? -0.4 : 0.55)}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="230" cy="186" r="4" fill="${shade(c, light(c) ? -0.4 : 0.55)}"/><circle cx="270" cy="186" r="4" fill="${shade(c, light(c) ? -0.4 : 0.55)}"/>
          <path d="M172 330 L328 330 L350 416 L150 416 Z" fill="none" stroke="${s}" stroke-width="3" opacity=".7"/>`;
        const hoodBack = `<path d="M178 84 Q250 44 322 84 L312 150 Q250 178 188 150 Z" fill="${shade(c, -0.06)}" stroke="${s}" stroke-width="2"/>
          <path d="M250 64 L250 166" stroke="${s}" stroke-width="2" opacity=".7"/>`;
        return `${defs(c)}<g filter="url(#apdDrop)">${body(HOODIE, c)}</g>
          <path d="M140 92 L120 228 M360 92 L380 228" stroke="${s}" stroke-width="2" fill="none" opacity=".55"/>
          <path d="M128 432 Q250 450 372 432 L374 456 Q250 472 126 456 Z" fill="${shade(c, -0.12)}"/>
          <path d="M54 386 L100 396 M446 386 L400 396" stroke="${s}" stroke-width="12" opacity=".45"/>
          ${side === 'front' ? hoodFront : hoodBack}`;
      },
    },
    mok: {
      sides: { front: [158, 150, 176, 220] },
      draw(side, [c]) {
        const s = shade(c, -0.18);
        return `${defs(c)}<g filter="url(#apdDrop)">
          <path d="M352 170 C452 166 452 352 352 346" stroke="${c}" stroke-width="30" fill="none"/>
          <path d="M352 170 C452 166 452 352 352 346" stroke="url(#apdShade)" stroke-width="30" fill="none"/>
          <path d="M128 112 L372 112 L366 408 Q250 432 134 408 Z" fill="${c}"/>
          <path d="M128 112 L372 112 L366 408 Q250 432 134 408 Z" fill="url(#apdShade)"/></g>
          <ellipse cx="250" cy="112" rx="122" ry="24" fill="${s}"/>
          <ellipse cx="250" cy="116" rx="110" ry="17" fill="${shade(c, -0.32)}"/>
          <path d="M134 408 Q250 432 366 408" stroke="${s}" stroke-width="3" fill="none"/>`;
      },
    },
    draagtas: {
      sides: { front: [146, 218, 208, 208] },
      draw(side, [c]) {
        const s = seam(c);
        return `${defs(c)}
          <path d="M190 166 Q190 58 250 58 Q310 58 310 166" stroke="${shade(c, -0.25)}" stroke-width="13" fill="none"/>
          <path d="M172 168 Q172 34 250 34 Q328 34 328 168" stroke="${c}" stroke-width="15" fill="none"/>
          <g filter="url(#apdDrop)">${body('M106 160 L394 160 L410 472 L90 472 Z', c)}</g>
          <path d="M106 160 L394 160 L396 190 L104 190 Z" fill="${shade(c, -0.08)}"/>
          <path d="M104 192 L396 192" stroke="${s}" stroke-width="2" stroke-dasharray="6 5" opacity=".7"/>
          <rect x="164" y="160" width="16" height="34" fill="${c}"/><rect x="320" y="160" width="16" height="34" fill="${c}"/>`;
      },
    },
    pet: {
      sides: { front: [178, 150, 144, 112] },
      draw(side, [a, b]) {
        b = b || a;
        const s = seam(a);
        return `${defs(a)}<g filter="url(#apdDrop)">
          <path d="M112 300 Q100 118 250 108 Q400 118 388 300 Z" fill="${b}"/>
          <path d="M112 300 Q100 118 250 108 Q400 118 388 300 Z" fill="url(#apdShade)"/>
          <path d="M166 296 Q150 150 250 110 Q350 150 334 296 Z" fill="${a}"/>
          <path d="M166 296 Q150 150 250 110 Q350 150 334 296 Z" fill="url(#apdTop)"/>
          <path d="M84 300 Q250 252 416 300 Q430 352 250 354 Q70 352 84 300 Z" fill="${b}"/>
          <path d="M84 300 Q250 252 416 300 Q430 352 250 354 Q70 352 84 300 Z" fill="url(#apdShade)"/></g>
          <path d="M96 306 Q250 262 404 306" stroke="${shade(b, light(b) ? -0.2 : 0.2)}" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
          <path d="M250 112 Q246 200 250 290" stroke="${s}" stroke-width="2" fill="none" opacity=".6"/>
          <circle cx="250" cy="110" r="9" fill="${b}"/>
          ${light(b) ? '' : '<path d="M120 290 Q115 190 170 135 M380 290 Q385 190 330 135" stroke="#fff" stroke-opacity=".08" stroke-width="2" fill="none"/>'}`;
      },
    },
  };

  const baseSvg = (template, side, colors) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${TEMPLATES[template].draw(side, colors)}</svg>`;

  /** Vlakke versie (zonder schaduw en kunstmatige belichting) als textuur voor 3D. */
  const flatSvg = (template, side, colors) =>
    baseSvg(template, side, colors).replace(/ filter="url\(#apdDrop\)"/g, '').replace(/<path[^>]*url\(#apd(Shade|Top)\)[^>]*\/>/g, '');

  // ---------- helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fontLoaded = {};
  const loadFont = (f) => {
    const w = (FONTS.find((x) => x.id === f) || FONTS[0]).weight;
    if (!fontLoaded[f]) fontLoaded[f] = document.fonts ? document.fonts.load(`${w} 40px "${f}"`).catch(() => {}) : Promise.resolve();
    return fontLoaded[f];
  };
  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

  // geladen afbeeldingen (logo's en sjablonen), zodat tekenen synchroon kan
  const IMG = new Map();
  function cachedImg(url, onReady) {
    const e = IMG.get(url);
    if (e && e.img) return e.img;
    if (!e) {
      const entry = { img: null, waits: [] }; IMG.set(url, entry);
      loadImg(url).then((i) => { entry.img = i; entry.waits.forEach((f) => f()); entry.waits = []; }).catch(() => {});
    }
    if (onReady) IMG.get(url).waits.push(onReady);
    return null;
  }
  const svgUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  /** Tekent tekst en afbeelding van één kant in de drukzone (coördinaten in ontwerp-eenheden). */
  function drawDesign(g, [x0, y0, w, h], s, onReady) {
    if (!s) return;
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    if (s.image) {
      const iw = s.image.scale * w, ih = iw / (s.image.ar || 1), cx = x0 + s.image.x * w, cy = y0 + s.image.y * h;
      const im = s.image.preview && cachedImg(s.image.preview, onReady);
      if (im) g.drawImage(im, cx - iw / 2, cy - ih / 2, iw, ih);
      else { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(cx - iw / 2, cy - ih / 2, iw, ih); g.fillStyle = '#393a2e'; g.font = '600 11px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((s.image.name || 'bestand').slice(0, 20), cx, cy); }
    }
    if (s.text && s.text.value) {
      const f = FONTS.find((x) => x.id === s.text.font) || FONTS[0];
      g.font = `${f.weight} ${s.text.size * w}px "${f.id}"`;
      g.fillStyle = s.text.color; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.text.value, x0 + s.text.x * w, y0 + s.text.y * h);
    }
    g.restore();
  }

  const MUG = { r: 122, circ: 2 * Math.PI * 122, top: 112, height: 296 };
  const WEBGL = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; } })();

  /**
   * Monteert de ontwerper.
   * ctx = { product, st (gedeelde staat: variants, design, side), upload(file) -> {key,name,preview}, onChange(), maxMb }
   */
  function mount(root, ctx) {
    const p = ctx.product, d = p.designer, st = ctx.st;
    st.design = st.design || { sides: {} };
    st.side = st.side && d.sides.some((x) => x.id === st.side) ? st.side : d.sides[0].id;
    let sel = 'text';
    const colors = () => {
      const lbl = d.color_variant ? st.variants[d.color_variant] : null;
      const spec = (lbl && d.colors[lbl]) || Object.values(d.colors)[0] || '#f7f6f2';
      return spec.split('|');
    };
    const sideCfg = () => d.sides.find((x) => x.id === st.side);
    const zone = () => TEMPLATES[d.template].sides[st.side] || TEMPLATES[d.template].sides.front;
    const cur = () => (st.design.sides[st.side] = st.design.sides[st.side] || {});
    const autoInk = () => (light(colors()[0]) ? '#111111' : '#ffffff');
    const field = (id) => p.fields.find((f) => f.id === id);

    root.innerHTML = `<div class="dz-stage"><div class="dz-3d" hidden></div><svg class="dz-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Voorbeeld van je ontwerp"></svg>
        ${d.sides.length > 1 ? `<div class="dz-sides">${d.sides.map((x) => `<button type="button" data-side="${esc(x.id)}">${esc(x.label)}</button>`).join('')}</div>` : ''}
        <canvas class="dz-photo" hidden></canvas>
        <div class="dz-view" ${TEMPLATES[d.template].photo ? '' : 'hidden'}>${TEMPLATES[d.template].photo ? '<button type="button" data-view="photo" class="on">Foto</button>' : ''}${WEBGL ? `<button type="button" data-view="3d"${TEMPLATES[d.template].photo ? '' : ' class="on"'}>3D</button>` : ''}<button type="button" data-view="2d">Vlak</button></div>
        <div class="dz-loading" hidden>3D laden…</div>
        <div class="dz-hint">Sleep je tekst of afbeelding om ze te verplaatsen</div></div>
      <div class="dz-panel"></div>`;
    const svg = root.querySelector('.dz-svg'), panel = root.querySelector('.dz-panel'), host3d = root.querySelector('.dz-3d'), photoCv = root.querySelector('.dz-photo');
    const PH = TEMPLATES[d.template].photo || null;
    let view3d = null, mode = '2d', paintQueued = false;

    function drawStage() {
      const [x0, y0, w, h] = zone();
      const s = cur();
      let inner = TEMPLATES[d.template].draw(st.side in TEMPLATES[d.template].sides ? st.side : 'front', colors());
      inner += `<clipPath id="apdZone"><rect x="${x0}" y="${y0}" width="${w}" height="${h}"/></clipPath>
        <rect class="dz-zone" x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4"/>
        <g clip-path="url(#apdZone)">`;
      if (s.image) {
        const iw = s.image.scale * w, ih = iw / (s.image.ar || 1);
        const cx = x0 + s.image.x * w, cy = y0 + s.image.y * h;
        inner += s.image.preview
          ? `<image class="dz-el${sel === 'image' ? ' on' : ''}" data-el="image" href="${esc(s.image.preview)}" x="${cx - iw / 2}" y="${cy - ih / 2}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid meet"/>`
          : `<g class="dz-el${sel === 'image' ? ' on' : ''}" data-el="image"><rect x="${cx - iw / 2}" y="${cy - ih / 2}" width="${iw}" height="${ih}" fill="#fff" fill-opacity=".85" stroke="#ffa239" stroke-dasharray="4 3"/><text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" font-family="Inter" font-size="${Math.max(9, iw / 9)}" fill="#393a2e">${esc((s.image.name || 'bestand').slice(0, 18))}</text></g>`;
      }
      if (s.text && s.text.value) {
        const f = FONTS.find((x) => x.id === s.text.font) || FONTS[0];
        inner += `<text class="dz-el${sel === 'text' ? ' on' : ''}" data-el="text" x="${x0 + s.text.x * w}" y="${y0 + s.text.y * h}" text-anchor="middle" dominant-baseline="central"
          font-family="&quot;${esc(f.id)}&quot;, sans-serif" font-weight="${f.weight}" font-size="${s.text.size * w}" fill="${esc(s.text.color)}">${esc(s.text.value)}</text>`;
      }
      inner += '</g>';
      svg.innerHTML = inner;
      // tekst die breder is dan de drukzone automatisch verkleinen
      const t = svg.querySelector('text[data-el="text"]');
      if (t && s.text) {
        const bw = t.getBBox().width;
        if (bw > w * 0.98 && bw > 0) { s.text.size = Math.max(0.04, (s.text.size * w * 0.96) / bw); t.setAttribute('font-size', s.text.size * w); syncSize(); }
      }
      root.querySelectorAll('[data-side]').forEach((b) => b.classList.toggle('on', b.dataset.side === st.side));
      queuePaint();
      queuePhoto();
    }

    // ---------- fotorealistische weergave ----------
    const photo = {}; // per kant: { img, w, h, gx, gy, gw, gh, k, hi }
    let photoQueued = false, photoLoading = null;
    const photoSide = () => (PH && PH[st.side] ? st.side : 'front');
    function loadPhotos() {
      if (photoLoading) return photoLoading;
      photoLoading = Promise.all(Object.entries(PH).map(async ([id, cfg]) => {
        const img = await loadImg(new URL(cfg.src, SCRIPT_URL).href), w = img.naturalWidth, h = img.naturalHeight;
        // verplaatsingsveld uit de belichting (verzachte helderheid -> helling), zodat de bedrukking de plooien volgt
        const gw = Math.round(w / 4), gh = Math.round(h / 4), sc = document.createElement('canvas'); sc.width = gw; sc.height = gh;
        const sg = sc.getContext('2d'); sg.filter = 'blur(2px)'; sg.drawImage(img, 0, 0, gw, gh);
        const sd = sg.getImageData(0, 0, gw, gh).data, L = new Float32Array(gw * gh);
        for (let i = 0; i < gw * gh; i++) L[i] = (sd[i * 4] * 0.3 + sd[i * 4 + 1] * 0.59 + sd[i * 4 + 2] * 0.11) / 255;
        const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh); let mx = 1e-6;
        for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; gx[i] = (L[i + 1] - L[i - 1]) / 2; gy[i] = (L[i + gw] - L[i - gw]) / 2; mx = Math.max(mx, Math.abs(gx[i]), Math.abs(gy[i])); }
        // glanslichten apart, om donkere kleuren niet vlak te laten ogen
        const fc = document.createElement('canvas'); fc.width = w; fc.height = h; const fg = fc.getContext('2d'); fg.drawImage(img, 0, 0);
        const fd = fg.getImageData(0, 0, w, h), a = fd.data;
        for (let i = 0; i < a.length; i += 4) { const l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255, v = Math.max(0, (l - 0.86) / 0.14); a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = Math.round(a[i + 3] * v); }
        fg.putImageData(fd, 0, 0);
        photo[id] = { img, w, h, gx, gy, gw, gh, k: 7 / mx, hi: fc, zone: cfg.zone };
      }));
      return photoLoading;
    }
    const zoneMap = (P, id) => { const [fx, fy, fw, fh] = P.zone, [x0, y0, w] = sideZone(id); const s = (fw * P.w) / w; return { s, ox: fx * P.w - x0 * s, oy: fy * P.h - y0 * s }; };
    const work = { color: document.createElement('canvas'), design: document.createElement('canvas') };
    function paintPhoto() {
      photoQueued = false;
      if (mode !== 'photo') return;
      const id = photoSide(), P = photo[id]; if (!P) return;
      const { w, h } = P, cv = photoCv;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      for (const c of Object.values(work)) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const col = colors()[0], g = cv.getContext('2d');
      // 1. kleur in de vorm van het shirt
      const cg = work.color.getContext('2d'); cg.globalCompositeOperation = 'source-over'; cg.clearRect(0, 0, w, h);
      cg.fillStyle = col; cg.fillRect(0, 0, w, h); cg.globalCompositeOperation = 'destination-in'; cg.drawImage(P.img, 0, 0);
      // 2. ontwerp in de drukzone, dan vervormen volgens de plooien
      const dg = work.design.getContext('2d'); dg.setTransform(1, 0, 0, 1, 0, 0); dg.clearRect(0, 0, w, h);
      const m = zoneMap(P, id); dg.setTransform(m.s, 0, 0, m.s, m.ox, m.oy);
      drawDesign(dg, sideZone(id), st.design.sides[id], () => queuePhoto());
      dg.setTransform(1, 0, 0, 1, 0, 0);
      const [fx, fy, fw, fh] = P.zone, M = 10, bx = Math.max(0, Math.floor(fx * w) - M), by = Math.max(0, Math.floor(fy * h) - M);
      const bw = Math.min(w - bx, Math.ceil(fw * w) + 2 * M), bh = Math.min(h - by, Math.ceil(fh * h) + 2 * M);
      if (bw > 0 && bh > 0 && st.design.sides[id]) {
        const src = dg.getImageData(bx, by, bw, bh), out = dg.createImageData(bw, bh), sa = src.data, oa = out.data;
        for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
          const gxp = Math.min(P.gw - 1, ((bx + x) / 4) | 0), gyp = Math.min(P.gh - 1, ((by + y) / 4) | 0), gi = gyp * P.gw + gxp;
          const sx = Math.min(bw - 1, Math.max(0, Math.round(x - P.gx[gi] * P.k))), sy = Math.min(bh - 1, Math.max(0, Math.round(y - P.gy[gi] * P.k)));
          const si = (sy * bw + sx) * 4, oi = (y * bw + x) * 4;
          oa[oi] = sa[si]; oa[oi + 1] = sa[si + 1]; oa[oi + 2] = sa[si + 2]; oa[oi + 3] = sa[si + 3];
        }
        dg.putImageData(out, bx, by);
      }
      // 3. samenstellen: kleur + ontwerp, belichting van de foto erover (vermenigvuldigen), glanslichten
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
      g.drawImage(work.color, 0, 0);
      g.globalCompositeOperation = 'source-atop'; g.drawImage(work.design, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.drawImage(P.img, 0, 0);
      const dark = !light(col);
      if (dark) { g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.22; g.drawImage(P.hi, 0, 0); g.globalAlpha = 1; }
      g.globalCompositeOperation = 'source-over';
    }
    function queuePhoto() { if (mode === 'photo' && !photoQueued) { photoQueued = true; requestAnimationFrame(paintPhoto); } }
    // slepen op de foto
    const photoPt = (e) => {
      const id = photoSide(), P = photo[id]; if (!P) return null;
      const r = photoCv.getBoundingClientRect(), sc = Math.min(r.width / P.w, r.height / P.h);
      const px = (e.clientX - r.left - (r.width - P.w * sc) / 2) / sc, py = (e.clientY - r.top - (r.height - P.h * sc) / 2) / sc;
      const m = zoneMap(P, id); return { side: id, x: (px - m.ox) / m.s, y: (py - m.oy) / m.s };
    };
    let photoDrag = false;
    photoCv.addEventListener('pointerdown', (e) => { const h = photoPt(e); if (h && onPointer('down', h)) { photoDrag = true; photoCv.setPointerCapture(e.pointerId); e.preventDefault(); } });
    photoCv.addEventListener('pointermove', (e) => {
      const h = photoPt(e); if (!h) return;
      if (photoDrag) onPointer('move', h); else if (e.pointerType === 'mouse') photoCv.style.cursor = onPointer('hover', h) ? 'grab' : 'auto';
    });
    const photoUp = () => { if (photoDrag) { photoDrag = false; onPointer('up'); } };
    photoCv.addEventListener('pointerup', photoUp); photoCv.addEventListener('pointercancel', photoUp);

    // ---------- 3D ----------
    const canv = {};
    const sideZone = (id) => TEMPLATES[d.template].sides[id] || TEMPLATES[d.template].sides.front;
    function paint() {
      paintQueued = false;
      if (!view3d) return;
      const cols = colors(), again = () => queuePaint();
      for (const id of Object.keys(canv)) {
        const c = canv[id], g = c.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = d.template === 'pet' ? (cols[1] || cols[0]) : cols[0]; g.fillRect(0, 0, c.width, c.height);
        const sd = st.design.sides[id === 'plain' ? '__' : id];
        if (d.template === 'mok') {
          const k = c.width / MUG.circ;
          g.setTransform(k, 0, 0, c.height / MUG.height, c.width * 0.5 - 250 * k, -MUG.top * (c.height / MUG.height));
          drawDesign(g, sideZone('front'), sd, again);
        } else {
          const tside = id === 'back' && TEMPLATES[d.template].sides.back ? 'back' : 'front';
          const base = cachedImg(svgUrl(flatSvg(d.template, tside, cols)), again);
          const k = c.width / W; g.setTransform(k, 0, 0, k, 0, 0);
          if (base) g.drawImage(base, 0, 0, W, H);
          if (id !== 'plain') drawDesign(g, sideZone(tside), sd, again);
        }
      }
      view3d.update();
    }
    function queuePaint() { if (view3d && !paintQueued) { paintQueued = true; requestAnimationFrame(paint); } }

    let grab = null;
    function hitElement(hit) {
      const sd = st.design.sides[hit.side]; if (!sd) return null;
      const [x0, y0, w, h] = sideZone(hit.side), order = sel === 'image' ? ['image', 'text'] : ['text', 'image'];
      for (const k of order) {
        const o = sd[k]; if (!o) continue;
        const cx = x0 + o.x * w, cy = y0 + o.y * h; let bw, bh;
        if (k === 'text') {
          const f = FONTS.find((x) => x.id === o.font) || FONTS[0], m = document.createElement('canvas').getContext('2d');
          m.font = `${f.weight} ${o.size * w}px "${f.id}"`; bw = m.measureText(o.value).width + 8; bh = o.size * w * 1.1;
        } else { bw = o.scale * w; bh = bw / (o.ar || 1); }
        if (Math.abs(hit.x - cx) <= bw / 2 && Math.abs(hit.y - cy) <= bh / 2) return { k, o, dx: hit.x - cx, dy: hit.y - cy, zone: [x0, y0, w, h], hw: Math.min(0.5, bw / 2 / w), hh: Math.min(0.5, bh / 2 / h) };
      }
      return null;
    }
    function onPointer(phase, hit) {
      if (phase === 'hover') return !!hitElement(hit);
      if (phase === 'down') {
        const g = hitElement(hit); if (!g) return false;
        grab = g; sel = g.k;
        if (hit.side !== st.side) { st.side = hit.side; drawPanel(); }
        drawStage(); return true;
      }
      if (phase === 'move' && grab) {
        const [x0, y0, w, h] = grab.zone;
        grab.o.x = Math.min(1 - grab.hw, Math.max(grab.hw, (hit.x - grab.dx - x0) / w));
        grab.o.y = Math.min(1 - grab.hh, Math.max(grab.hh, (hit.y - grab.dy - y0) / h));
        drawStage(); return true;
      }
      if (phase === 'up') { grab = null; ctx.onChange(); }
      return false;
    }
    function setMode(m) {
      mode = m;
      if (m === '3d' && !view3d) { start3D(); return; }
      if (m === 'photo') loadPhotos().then(() => queuePhoto()).catch((e) => { console.error('foto', e); setMode(WEBGL ? '3d' : '2d'); });
      host3d.hidden = m !== '3d'; photoCv.hidden = m !== 'photo'; svg.style.display = m === '2d' ? '' : 'none';
      root.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === m));
      root.querySelector('.dz-hint').textContent = m === '3d' ? 'Sleep om te draaien · sleep je tekst of logo om het te verplaatsen' : 'Sleep je tekst of afbeelding om ze te verplaatsen';
      if (m === '3d') queuePaint();
      if (m === 'photo') queuePhoto();
    }
    async function start3D() {
      if (!WEBGL) return;
      const load = root.querySelector('.dz-loading'); load.hidden = false;
      try {
        const mod = await import(new URL('designer3d.js', SCRIPT_URL).href);
        const cols = colors(), mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
        if (d.template === 'mok') canv.front = mkCanvas(2048, Math.round(2048 * MUG.height / MUG.circ));
        else { canv.front = mkCanvas(1024, 1024); if (d.template !== 'pet') canv[d.sides.some((x) => x.id === 'back') ? 'back' : 'plain'] = mkCanvas(1024, 1024); }
        let mask = null;
        if (!['mok', 'pet'].includes(d.template)) {
          const N = 384, m = mkCanvas(N, N), g = m.getContext('2d');
          for (const sd of Object.keys(TEMPLATES[d.template].sides)) g.drawImage(await loadImg(svgUrl(flatSvg(d.template, sd, cols))), 0, 0, N, N);
          mask = m;
        }
        // sjablonen klaarzetten
        await Promise.all(['front', 'back'].filter((x) => TEMPLATES[d.template].sides[x]).map((x) => new Promise((r) => { if (cachedImg(svgUrl(flatSvg(d.template, x, cols)), r)) r(); })));
        if (!root.isConnected) return;
        view3d = mod.create3D(host3d, {
          template: d.template, sides: d.sides, mask: () => mask, mugMap: MUG, colors,
          canvases: { front: () => canv.front, back: () => canv.back || canv.plain || canv.front },
          onPointer,
        });
        root.querySelector('.dz-view').hidden = false;
        paint(); setMode('3d');
      } catch (e) { console.error('3D niet beschikbaar', e); }
      load.hidden = true;
    }
    function syncSize() {
      const r = panel.querySelector('#dzSize'); if (r && cur().text) r.value = Math.round(cur().text.size * 100);
    }

    function drawPanel() {
      const sc = sideCfg(), s = cur();
      const tf = sc.text_field && field(sc.text_field), imf = sc.image_field && field(sc.image_field);
      const extra = (f) => (f && f.extra ? ` <small>(+€ ${f.extra.toFixed(2).replace('.', ',')})</small>` : '');
      panel.innerHTML = `
        ${tf ? `<div class="dz-block"><div class="opt-label"><span>Tekst${d.sides.length > 1 ? ' — ' + esc(sc.label.toLowerCase()) : ''}${extra(tf)}</span><small class="cnt">${(s.text && s.text.value || '').length}/${tf.max}</small></div>
          <input type="text" id="dzText" maxlength="${tf.max}" placeholder="${esc(tf.help || 'Typ hier je tekst')}" value="${esc(s.text ? s.text.value : '')}" autocomplete="off">
          <div class="dz-fonts">${FONTS.map((f) => `<button type="button" class="opt dz-font" data-font="${esc(f.id)}" style="font-family:'${esc(f.id)}';font-weight:${f.weight}">${esc(f.label)}</button>`).join('')}</div>
          <div class="dz-row"><div class="dz-inks">${INK.map((c) => `<button type="button" class="dz-ink" data-ink="${c}" style="background:${c}" aria-label="Tekstkleur ${c}"></button>`).join('')}</div>
            <label class="dz-range">Grootte <input type="range" id="dzSize" min="4" max="50" value="${Math.round((s.text ? s.text.size : 0.16) * 100)}"></label></div></div>` : ''}
        ${imf ? `<div class="dz-block"><div class="opt-label"><span>${esc(imf.label)}${imf.required ? ' *' : ''}${extra(imf)}</span>${s.image ? '<button type="button" class="link-btn" id="dzImgRm">Verwijderen</button>' : ''}</div>
          ${s.image ? `<label class="dz-range">Grootte <input type="range" id="dzScale" min="10" max="100" value="${Math.round(s.image.scale * 100)}"></label>` : ''}
          <label class="drop"><span class="thumb" ${s.image && s.image.preview ? `style="background-image:url('${esc(s.image.preview)}')"` : ''}>${s.image ? (s.image.preview ? '' : '✓') : '＋'}</span>
            <span class="t"><b>${s.image ? esc(s.image.name) : 'Afbeelding opladen'}</b><small>JPG of PNG (PDF kan ook, dan zie je geen voorbeeld)</small></span>
            <input type="file" id="dzFile" accept="image/jpeg,image/png,application/pdf"></label></div>` : ''}
        <div class="dz-tools"><button type="button" class="link-btn" id="dzCenter">Centreren</button></div>`;
      // tekst
      const ti = panel.querySelector('#dzText');
      if (ti) {
        ti.oninput = () => {
          const v = ti.value;
          if (!v.trim()) { delete s.text; }
          else { s.text = s.text || { font: 'Inter', color: autoInk(), auto: true, size: 0.16, x: 0.5, y: s.image ? 0.2 : 0.35 }; s.text.value = v; }
          sel = 'text';
          panel.querySelector('.cnt').textContent = `${v.length}/${tf.max}`;
          markOpts(); drawStage(); ctx.onChange();
        };
        panel.querySelectorAll('.dz-font').forEach((b) => (b.onclick = () => {
          if (!s.text) { ti.focus(); return; }
          s.text.font = b.dataset.font; loadFont(b.dataset.font).then(() => { drawStage(); ctx.onChange(); }); markOpts(); drawStage();
        }));
        panel.querySelectorAll('.dz-ink').forEach((b) => (b.onclick = () => { if (!s.text) { ti.focus(); return; } s.text.color = b.dataset.ink; s.text.auto = false; markOpts(); drawStage(); ctx.onChange(); }));
        panel.querySelector('#dzSize').oninput = (e) => { if (s.text) { s.text.size = e.target.value / 100; sel = 'text'; drawStage(); ctx.onChange(); } };
      }
      // afbeelding
      const fi = panel.querySelector('#dzFile');
      if (fi) {
        const take = async (file) => {
          if (!file) return;
          if (file.size > (ctx.maxMb || 25) * 1024 * 1024) { ctx.toast(`Dit bestand is te groot (max. ${ctx.maxMb} MB).`); return; }
          panel.querySelector('.drop .t').innerHTML = '<b>Bezig met opladen…</b>';
          try {
            const r = await ctx.upload(file);
            let ar = 1;
            if (r.preview) { try { const im = await loadImg(r.preview); ar = im.naturalWidth / im.naturalHeight || 1; } catch { /* geen voorbeeld */ } }
            s.image = { key: r.key, name: r.name, preview: r.preview, ar, scale: 0.6, x: 0.5, y: s.text ? 0.62 : 0.5 };
            if (s.text && s.text.y > 0.4 && s.text.y < 0.6) s.text.y = 0.18;
            sel = 'image'; drawPanel(); drawStage(); ctx.onChange();
          } catch (e) { ctx.toast(e.message); drawPanel(); }
        };
        fi.onchange = () => take(fi.files[0]);
        const drop = panel.querySelector('.drop');
        drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('over'));
        drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); });
        const rm = panel.querySelector('#dzImgRm');
        if (rm) rm.onclick = () => { delete s.image; drawPanel(); drawStage(); ctx.onChange(); };
        const sc2 = panel.querySelector('#dzScale');
        if (sc2) sc2.oninput = (e) => { s.image.scale = e.target.value / 100; sel = 'image'; drawStage(); ctx.onChange(); };
      }
      panel.querySelector('#dzCenter').onclick = () => { const el = s[sel] || s.text || s.image; if (el) { el.x = 0.5; drawStage(); ctx.onChange(); } };
      markOpts();
    }
    function markOpts() {
      const s = cur();
      panel.querySelectorAll('.dz-font').forEach((b) => b.classList.toggle('on', !!s.text && s.text.font === b.dataset.font));
      panel.querySelectorAll('.dz-ink').forEach((b) => b.classList.toggle('on', !!s.text && s.text.color === b.dataset.ink));
    }

    // slepen
    let drag = null;
    const pt = (e) => { const r = svg.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    svg.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('[data-el]'); if (!el) return;
      sel = el.dataset.el; const o = cur()[sel]; if (!o) return;
      const [x0, y0, w, h] = zone();
      const [px, py] = pt(e);
      drag = { o, dx: px - (x0 + o.x * w), dy: py - (y0 + o.y * h), x0, y0, w, h };
      svg.setPointerCapture(e.pointerId); e.preventDefault(); drawStage();
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const [px, py] = pt(e);
      drag.o.x = Math.min(1, Math.max(0, (px - drag.dx - drag.x0) / drag.w));
      drag.o.y = Math.min(1, Math.max(0, (py - drag.dy - drag.y0) / drag.h));
      drawStage();
    });
    const end = () => { if (drag) { drag = null; ctx.onChange(); } };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);

    root.querySelectorAll('[data-side]').forEach((b) => (b.onclick = () => { st.side = b.dataset.side; sel = 'text'; drawPanel(); drawStage(); if (view3d) view3d.showSide(st.side); }));
    root.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => setMode(b.dataset.view)));

    Promise.all(FONTS.map((f) => loadFont(f.id))).then(drawStage);
    drawPanel(); drawStage();
    if (PH) setMode('photo'); else start3D();
    return {
      refresh() { // kleur van het artikel gewijzigd
        for (const sd of Object.values(st.design.sides)) if (sd.text && sd.text.auto) sd.text.color = autoInk();
        drawStage(); markOpts();
      },
      dispose() { if (view3d) view3d.dispose(); view3d = null; },
      isEmpty: () => !Object.values(st.design.sides).some((x) => (x.text && x.text.value.trim()) || x.image),
    };
  }

  /** Proefbeeld van alle ontworpen kanten naast elkaar (PNG-blob). */
  async function proof(product, st) {
    const d = product.designer;
    const lbl = d.color_variant ? st.variants[d.color_variant] : null;
    const colors = ((lbl && d.colors[lbl]) || Object.values(d.colors)[0] || '#f7f6f2').split('|');
    const used = d.sides.filter((x) => { const s = st.design.sides[x.id]; return s && ((s.text && s.text.value.trim()) || s.image); });
    const sides = used.length ? used : [d.sides[0]];
    const S = 2, cw = W * S;
    const c = document.createElement('canvas');
    c.width = cw * sides.length; c.height = (H + 40) * S;
    const g = c.getContext('2d');
    g.fillStyle = '#f3efe6'; g.fillRect(0, 0, c.width, c.height);
    await Promise.all(FONTS.map((f) => loadFont(f.id)));
    for (let i = 0; i < sides.length; i++) {
      const sd = sides[i], s = st.design.sides[sd.id] || {};
      const tside = sd.id in TEMPLATES[d.template].sides ? sd.id : 'front';
      const [x0, y0, w, h] = TEMPLATES[d.template].sides[tside];
      const url = URL.createObjectURL(new Blob([baseSvg(d.template, tside, colors)], { type: 'image/svg+xml' }));
      try { g.drawImage(await loadImg(url), i * cw, 0, cw, H * S); } finally { URL.revokeObjectURL(url); }
      if (s.image && s.image.preview) { try { const im = await loadImg(s.image.preview); IMG.set(s.image.preview, { img: im, waits: [] }); } catch { /* geen voorbeeld */ } }
      g.save();
      g.translate(i * cw, 0); g.scale(S, S);
      drawDesign(g, [x0, y0, w, h], s);
      g.restore();
      g.fillStyle = '#393a2e'; g.font = `700 ${15 * S}px Inter`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(`${product.title} — ${sd.label}${lbl ? ' — ' + lbl : ''}`, i * cw + cw / 2, (H + 26) * S);
    }
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }

  /** Ontwerp zonder voorbeeld-urls, zoals de server het verwacht. */
  const clean = (design) => ({
    sides: Object.fromEntries(Object.entries((design && design.sides) || {}).map(([k, s]) => [k, {
      ...(s.text && s.text.value && s.text.value.trim() ? { text: { value: s.text.value, font: s.text.font, color: s.text.color, size: s.text.size, x: s.text.x, y: s.text.y } } : {}),
      ...(s.image ? { image: { key: s.image.key, name: s.image.name, x: s.image.x, y: s.image.y, scale: s.image.scale } } : {}),
    }]).filter(([, s]) => s.text || s.image)),
  });

  window.APDesigner = { mount, proof, clean, TEMPLATES: Object.keys(TEMPLATES) };
})();
