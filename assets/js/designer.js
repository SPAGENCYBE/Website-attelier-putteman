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
      sides: { front: [150, 100, 200, 328.7], back: [150, 80, 200, 344.1] }, // het hele lijf van het shirt
      cm: { front: [42, 69], back: [42, 72.3] }, // maximale drukzone in cm (breedte x hoogte)
      // fotorealistische mockup: zone = drukzone als fractie van de foto [x, y, b, h] (zelfde verhouding als hierboven)
      photo: {
        front: { src: '../img/mockup/tshirt-voor.webp', zone: [0.2333, 0.1214, 0.5443, 0.8214] },
        back: { src: '../img/mockup/tshirt-achter.webp', zone: [0.2362, 0.095, 0.5433, 0.8479] },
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
      sides: { front: [180, 150, 140, 182], back: [168, 168, 164, 200] },
      cm: { front: [28, 36.4], back: [30, 36.6] }, // maximale drukzone in cm (breedte x hoogte)
      photo: {
        front: { src: '../img/mockup/hoodie-voor.webp', zone: [0.238, 0.184, 0.494, 0.469] },
        back: { src: '../img/mockup/hoodie-achter.webp', zone: [0.2989, 0.3429, 0.4059, 0.3829] },
      },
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
      // rondom-afdruk: één strook (verhouding 2:1) rond de mok, het oor zit in de naad
      sides: { front: [25, 140, 450, 225] },
      cm: { front: [19, 9.5] }, // rondom-afdruk in cm
      draw(side, [c]) {
        const s = shade(c, light(c) ? -0.16 : 0.2);
        return `${defs(c)}<g filter="url(#apdDrop)"><rect x="15" y="128" width="470" height="249" rx="16" fill="${c}"/></g>
          <path d="M15 252 H8 M485 252 H492" stroke="${s}" stroke-width="3"/>
          <text x="250" y="400" text-anchor="middle" font-family="Inter" font-size="13" font-weight="700" fill="#393a2e" opacity=".6">uitgerolde mok — het oor zit aan de linker- en rechterrand</text>
          <path d="M175 128 V377 M325 128 V377" stroke="${s}" stroke-width="1" stroke-dasharray="3 6" opacity=".5"/>`;
      },
      photo: {
        front: { mug: true, light: '../img/mockup/mok-licht.webp', mask: '../img/mockup/mok-masker.png', drop: '../img/mockup/mok-schaduw.webp', ...{"size":[1140,447],"views":[{"win":[0.0,0.5226116449971735],"mesh":[[129.45,39.0],[140.27,73.27],[389.67,69.21],[403.2,39.0],[129.0,151.18],[135.49,168.23],[397.05,173.39],[403.67,152.51],[129.44,276.49],[147.32,289.83],[382.13,291.77],[403.22,272.94],[132.3,365.51],[136.67,408.33],[394.18,405.18],[402.44,366.41]]},{"win":[0.23883550028264555,0.5226116449971735],"mesh":[[430.78,39.0],[441.61,73.27],[691.02,69.21],[705.33,41.5],[430.33,151.18],[436.83,168.23],[698.4,173.39],[705.01,152.51],[430.78,276.49],[448.65,289.83],[683.47,291.77],[704.57,272.94],[433.63,365.51],[438.0,408.33],[695.53,405.18],[703.79,366.41]]},{"win":[0.47738835500282645,0.5226116449971735],"mesh":[[727.34,37.2],[738.16,71.53],[987.47,69.01],[1000.92,43.22],[726.89,149.34],[733.38,166.43],[994.85,173.19],[1001.46,152.36],[727.33,274.63],[745.2,288.07],[979.93,291.46],[1001.01,268.05],[728.25,360.69],[732.99,409.16],[991.98,404.9],[999.88,364.75]]}]} },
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
    boxer: {
      // boxershort: bedrukking op de tailleband (zoals onze Reuzendrager-boxers); tweede kleur = band in 2D
      sides: { front: [157.8, 99.8, 184.4, 18.44] },
      text: { font: 'Bebas Neue', size: 0.155 },
      fixedHeight: true, fonts: ['Bebas Neue'], ink: '#ffffff', // enkel lettertype Sport, enkel witte tekst // tekst en logo altijd precies zo hoog als de drukzone (2 cm); grootte niet aanpasbaar // band = 35 mm hoog, bedrukking max. 20 mm
      cm: { front: [20, 2.0] }, // maximale drukzone op de band in cm (breedte x hoogte)
      photo: { front: { src: '../img/mockup/boxer-voor.webp', zone: [0.3362, 0.1828, 0.3224, 0.0368] } },
      draw(side, [c, band]) {
        band = band || c;
        const s = seam(c), BOX = 'M112 124 L388 124 L398 290 L410 400 L282 412 Q266 336 250 310 Q234 336 218 412 L90 400 L102 290 Z';
        return `${defs(c)}<g filter="url(#apdDrop)">${body(BOX, c)}</g>
          <path d="M90 400 L218 412 M282 412 L410 400" stroke="${s}" stroke-width="7" opacity=".55"/>
          <path d="M206 128 Q200 236 236 300 Q250 316 264 300 Q300 236 294 128" stroke="${s}" stroke-width="2.5" fill="none" opacity=".7"/>
          <rect x="106" y="92" width="288" height="34" rx="5" fill="${band}"/>
          <rect x="106" y="92" width="288" height="34" rx="5" fill="url(#apdShade)"/>
          <path d="M108 125 H392" stroke="${s}" stroke-width="2" opacity=".7"/>`;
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

  /* ---------- kant-en-klare templates voor de mok ----------
     Coördinaten zijn fracties van de drukzone (19 × 9,5 cm). De klant past naam en foto aan. */
  const heartPath = (g, cx, cy, r) => {
    g.moveTo(cx, cy + r * 0.9);
    g.bezierCurveTo(cx - r * 1.6, cy - r * 0.1, cx - r * 0.9, cy - r * 1.25, cx, cy - r * 0.45);
    g.bezierCurveTo(cx + r * 0.9, cy - r * 1.25, cx + r * 1.6, cy - r * 0.1, cx, cy + r * 0.9);
  };
  const shapePath = (g, shape, cx, cy, sw, sh) => {
    g.beginPath();
    if (shape === 'circle') g.ellipse(cx, cy, sw / 2, sh / 2, 0, 0, Math.PI * 2);
    else if (shape === 'heart') heartPath(g, cx, cy + sh * 0.06, sw / 2);
    else if (shape === 'hex') { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(cx + (sw / 2) * Math.cos(a), cy + (sh / 2) * Math.sin(a)); } g.closePath(); }
    else g.rect(cx - sw / 2, cy - sh / 2, sw, sh);
  };
  const F = (w, fam, px) => `${w} ${px}px "${fam}"`;
  const seeded = (n) => { let x = n; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); };
  const MUG_TPL = [
    { id: 'beste', name: 'De beste … ter wereld', fonts: ['Pacifico', 'Bebas Neue'],
      text: { value: 'PAPA', font: 'Bebas Neue', color: '#1f3a8a', size: 0.17, x: 0.3, y: 0.52 },
      photo: { shape: 'circle', x: 0.75, y: 0.5, w: 0.34 },
      bg(g, x0, y0, w, h) {
        g.fillStyle = '#fffaf0'; g.fillRect(x0, y0, w, h);
        g.fillStyle = '#f2e6cc'; g.fillRect(x0, y0 + h * 0.9, w, h * 0.1);
        g.font = F(400, 'Pacifico', h * 0.13); g.fillStyle = '#c9a66b'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('De beste', x0 + w * 0.3, y0 + h * 0.22); g.fillText('ter wereld', x0 + w * 0.3, y0 + h * 0.8);
        g.fillStyle = '#c62828'; [[0.09, 0.5], [0.51, 0.5]].forEach(([fx, fy]) => { g.beginPath(); heartPath(g, x0 + w * fx, y0 + h * fy, h * 0.035); g.fill(); });
      } },
    { id: 'familie', name: 'Family', fonts: ['Caveat'],
      text: { value: 'Familie Janssens', font: 'Caveat', color: '#111111', size: 0.075, x: 0.3, y: 0.8 },
      photo: { shape: 'hex', x: 0.68, y: 0.5, w: 0.4 },
      bg(g, x0, y0, w, h) {
        const gr = g.createLinearGradient(x0, y0, x0 + w, y0 + h); gr.addColorStop(0, '#f4fbf8'); gr.addColorStop(1, '#dcefe8');
        g.fillStyle = gr; g.fillRect(x0, y0, w, h);
        g.font = F(700, 'Caveat', h * 0.36); g.fillStyle = '#111111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Family', x0 + w * 0.3, y0 + h * 0.46);
        g.strokeStyle = '#111111'; g.lineWidth = h * 0.012; g.lineCap = 'round';
        [[0.12, 0.17, 0.05], [0.93, 0.2, 0.04], [0.92, 0.82, 0.035], [0.47, 0.14, 0.03]].forEach(([fx, fy, r]) => { g.beginPath(); heartPath(g, x0 + w * fx, y0 + h * fy, h * r * 2); g.stroke(); });
      } },
    { id: 'polaroid', name: 'Polaroid', fonts: ['Caveat'],
      text: { value: 'Onze mooiste dag', font: 'Caveat', color: '#333333', size: 0.06, x: 0.5, y: 0.83 },
      photo: { shape: 'rect', x: 0.5, y: 0.43, w: 0.28, hr: 1 },
      bg(g, x0, y0, w, h) {
        g.fillStyle = '#ffffff'; g.fillRect(x0, y0, w, h);
        const fw = w * 0.32, fh = h * 0.86, fx = x0 + w / 2 - fw / 2, fy = y0 + h * 0.05;
        g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = h * 0.04; g.shadowOffsetY = h * 0.01; g.fillStyle = '#fdfdfb'; g.fillRect(fx, fy, fw, fh); g.restore();
        g.strokeStyle = '#e8e4dc'; g.lineWidth = 1; g.strokeRect(fx, fy, fw, fh);
        g.fillStyle = 'rgba(255,214,120,.75)'; g.save(); g.translate(x0 + w / 2, fy); g.rotate(-0.06); g.fillRect(-w * 0.05, -h * 0.03, w * 0.1, h * 0.07); g.restore();
        const r = seeded(7); g.fillStyle = '#c9a66b';
        for (let i = 0; i < 26; i++) { const side = i % 2 ? 0.08 + r() * 0.22 : 0.7 + r() * 0.22; g.beginPath(); g.arc(x0 + w * side, y0 + h * (0.1 + r() * 0.8), h * (0.006 + r() * 0.012), 0, Math.PI * 2); g.fill(); }
      } },
    { id: 'verjaardag', name: 'Verjaardag', fonts: ['Pacifico', 'Bebas Neue'],
      text: { value: 'Emma', font: 'Pacifico', color: '#e91e63', size: 0.12, x: 0.31, y: 0.6 },
      photo: { shape: 'circle', x: 0.76, y: 0.5, w: 0.34 },
      bg(g, x0, y0, w, h) {
        g.fillStyle = '#fffdf7'; g.fillRect(x0, y0, w, h);
        const r = seeded(3), cols = ['#ffa239', '#e91e63', '#1f3a8a', '#2e7d32', '#c9a66b'];
        for (let i = 0; i < 70; i++) { g.fillStyle = cols[i % cols.length]; g.save(); g.translate(x0 + r() * w, y0 + r() * h); g.rotate(r() * 3); g.fillRect(0, 0, h * 0.025, h * 0.01); g.restore(); }
        g.font = F(400, 'Bebas Neue', h * 0.2); g.fillStyle = '#393a2e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAPPY BIRTHDAY', x0 + w * 0.31, y0 + h * 0.27);
        [['#e91e63', 0.07], ['#ffa239', 0.55]].forEach(([c, fx]) => { const bx = x0 + w * fx, by = y0 + h * 0.3; g.fillStyle = c; g.beginPath(); g.ellipse(bx, by, h * 0.06, h * 0.08, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by + h * 0.08); g.quadraticCurveTo(bx + h * 0.03, by + h * 0.2, bx, by + h * 0.32); g.stroke(); });
      } },
    { id: 'liefde', name: 'Liefde', fonts: ['Pacifico', 'Playfair Display'],
      text: { value: 'Jan & Lies', font: 'Playfair Display', color: '#c62828', size: 0.09, x: 0.3, y: 0.66 },
      photo: { shape: 'heart', x: 0.74, y: 0.5, w: 0.36 },
      bg(g, x0, y0, w, h) {
        g.fillStyle = '#fff6f6'; g.fillRect(x0, y0, w, h);
        const r = seeded(11); g.fillStyle = 'rgba(198,40,40,.13)';
        for (let i = 0; i < 28; i++) { g.beginPath(); heartPath(g, x0 + r() * w, y0 + r() * h, h * (0.02 + r() * 0.03)); g.fill(); }
        g.font = F(400, 'Pacifico', h * 0.17); g.fillStyle = '#c62828'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('I love you', x0 + w * 0.3, y0 + h * 0.35);
      } },
    { id: 'kerst', name: 'Kerst', fonts: ['Pacifico', 'Playfair Display'],
      text: { value: 'Familie Peeters', font: 'Playfair Display', color: '#ffffff', size: 0.075, x: 0.3, y: 0.68 },
      photo: { shape: 'circle', x: 0.75, y: 0.5, w: 0.34 },
      bg(g, x0, y0, w, h) {
        g.fillStyle = '#17402e'; g.fillRect(x0, y0, w, h);
        const r = seeded(5); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1;
        for (let i = 0; i < 40; i++) { const cx = x0 + r() * w, cy = y0 + r() * h, rr = h * (0.008 + r() * 0.018); for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; g.beginPath(); g.moveTo(cx - rr * Math.cos(a), cy - rr * Math.sin(a)); g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); g.stroke(); } }
        g.font = F(400, 'Pacifico', h * 0.13); g.fillStyle = '#e8c77a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Vrolijk kerstfeest', x0 + w * 0.3, y0 + h * 0.36);
      } },
  ];
  const tplOf = (id) => MUG_TPL.find((t) => t.id === id);
  const slotBox = (t, x0, y0, w, h) => { const sw = t.photo.w * w, sh = sw * (t.photo.hr || 1); return [x0 + t.photo.x * w, y0 + t.photo.y * h, sw, sh]; };

  function drawDesign(g, [x0, y0, w, h], s, onReady, final) {
    if (!s) return;
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    const T = s.tpl && tplOf(s.tpl);
    if (T) {
      T.bg(g, x0, y0, w, h);
      const [cx, cy, sw, sh] = slotBox(T, x0, y0, w, h);
      g.save(); shapePath(g, T.photo.shape, cx, cy, sw, sh);
      if (!s.image && !final) { g.fillStyle = 'rgba(57,58,46,.12)'; g.fill(); g.fillStyle = '#6b6c5f'; g.font = `600 ${h * 0.06}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Jouw foto', cx, cy); }
      g.clip();
    }
    if (s.image) {
      const iw = s.image.scale * w, ih = iw / (s.image.ar || 1), cx = x0 + s.image.x * w, cy = y0 + s.image.y * h;
      const im = s.image.preview && cachedImg(s.image.preview, onReady);
      if (im) g.drawImage(im, cx - iw / 2, cy - ih / 2, iw, ih);
      else { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(cx - iw / 2, cy - ih / 2, iw, ih); g.fillStyle = '#393a2e'; g.font = '600 11px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((s.image.name || 'bestand').slice(0, 20), cx, cy); }
    }
    if (T) {
      g.restore();
      const [cx, cy, sw, sh] = slotBox(T, x0, y0, w, h);
      shapePath(g, T.photo.shape, cx, cy, sw, sh); g.lineWidth = h * 0.018; g.strokeStyle = T.id === 'kerst' ? '#e8c77a' : '#ffffff'; g.stroke();
    }
    if (s.text && s.text.value) {
      const f = FONTS.find((x) => x.id === s.text.font) || FONTS[0];
      g.font = `${f.weight} ${s.text.size * w}px "${f.id}"`;
      g.fillStyle = s.text.color; g.textAlign = 'center'; g.textBaseline = 'middle';
      let ty = y0 + s.text.y * h;
      if (s.text.vc) { g.textBaseline = 'alphabetic'; const m = g.measureText(s.text.value); ty += ((m.actualBoundingBoxAscent || 0) - (m.actualBoundingBoxDescent || 0)) / 2; } // glyphs precies centreren
      const sx = s.text.vc && s.text.sx && s.text.sx < 1 ? s.text.sx : 1;
      g.save(); g.translate(x0 + s.text.x * w, ty); g.scale(sx, 1); g.fillText(s.text.value, 0, 0); g.restore();
    }
    g.restore();
  }

  /** Echte afmetingen (cm) van tekst en afbeelding op een kant. */
  const fmtCm = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
  function sizesCm(template, sideId, sd) {
    const T = TEMPLATES[template], z = T.sides[sideId] || T.sides.front, cm = (T.cm && (T.cm[sideId] || T.cm.front)) || null;
    if (!cm || !sd) return {};
    const k = cm[0] / z[2], out = {}; // cm per ontwerp-eenheid
    if (sd.image) { const w = sd.image.scale * z[2] * k; out.image = [w, w / (sd.image.ar || 1)]; }
    if (sd.text && sd.text.value && sd.text.value.trim()) {
      const f = FONTS.find((x) => x.id === sd.text.font) || FONTS[0], m = (sizesCm.c = sizesCm.c || document.createElement('canvas').getContext('2d'));
      m.font = `${f.weight} 100px "${f.id}"`; // meten op 100px (kleine maten worden afgerond) en dan schalen
      const px = sd.text.size * z[2], mt = m.measureText(sd.text.value), hh = ((mt.actualBoundingBoxAscent || 72) + (mt.actualBoundingBoxDescent || 0)) * (px / 100);
      out.text = [mt.width * (px / 100) * (sd.text.vc && sd.text.sx ? Math.min(1, sd.text.sx) : 1) * k, hh * k];
    }
    return out;
  }
  const MUG = { r: 82, circ: 515, top: 140, height: 225 }; // 3D: zone (450 breed) beslaat 87% van de omtrek, naad achteraan bij het oor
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
    const autoInk = () => TEMPLATES[d.template].ink || (light(colors()[0]) ? '#111111' : '#ffffff');
    const field = (id) => p.fields.find((f) => f.id === id);

    root.innerHTML = `<div class="dz-stage"><svg class="dz-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Voorbeeld van je ontwerp"></svg>
        ${d.sides.length > 1 ? `<div class="dz-sides">${d.sides.map((x) => `<button type="button" data-side="${esc(x.id)}">${esc(x.label)}</button>`).join('')}</div>` : ''}
        <canvas class="dz-photo" hidden></canvas>
        <div class="dz-size" aria-live="polite"></div>
        <div class="dz-hint">Sleep je tekst of afbeelding om ze te verplaatsen</div></div>
      <div class="dz-panel"></div>`;
    const svg = root.querySelector('.dz-svg'), panel = root.querySelector('.dz-panel'), photoCv = root.querySelector('.dz-photo');
    const PH = TEMPLATES[d.template].photo || null, FIXH = !!TEMPLATES[d.template].fixedHeight;
    let view3d = null, mode = '2d', paintQueued = false;

    function drawStage() {
      const [x0, y0, w, h] = zone();
      const s = cur(), FIX = !!TEMPLATES[d.template].fixedHeight;
      let fixBase = null;
      if (FIX && s.image) { s.image.scale = Math.min(1, (h * (s.image.ar || 1)) / w); s.image.y = 0.5; }
      if (TEMPLATES[d.template].ink && s.text) s.text.color = TEMPLATES[d.template].ink;
      if (FIX && s.text && s.text.value && s.text.value.trim()) {
        // tekst altijd exact de hoogte van de drukzone; alleen te lange tekst wordt smaller gemaakt
        const f = FONTS.find((x) => x.id === s.text.font) || FONTS[0], mc = (drawStage.mc = drawStage.mc || document.createElement('canvas').getContext('2d'));
        mc.font = `${f.weight} 100px "${f.id}"`;
        const fl = (drawStage.fl = drawStage.fl || {});
        if (document.fonts && !fl[f.id]) fl[f.id] = document.fonts.load(mc.font).then(() => { drawStage(); queuePhoto(); }).catch(() => {});
        const mt = mc.measureText(s.text.value), gh = (mt.actualBoundingBoxAscent || 72) + (mt.actualBoundingBoxDescent || 0);
        const px = (100 * h) / gh, tw = (mt.width * px) / 100;
        // te lange tekst blijft 2 cm hoog, maar wordt smaller gezet (letters horizontaal samengedrukt)
        s.text.size = px / w; s.text.y = 0.5; s.text.vc = true; s.text.sx = tw > w * 0.98 ? (w * 0.98) / tw : 1; s.text.x = 0.5;
        fixBase = y0 + h / 2 + (((mt.actualBoundingBoxAscent || 72) - (mt.actualBoundingBoxDescent || 0)) / 2) * (px / 100);
      }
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
        inner += `<text class="dz-el${sel === 'text' ? ' on' : ''}" data-el="text" x="${x0 + s.text.x * w}" y="${fixBase != null ? fixBase : y0 + s.text.y * h}" text-anchor="middle" dominant-baseline="${fixBase != null ? 'alphabetic' : 'central'}"
          font-family="&quot;${esc(f.id)}&quot;, sans-serif" font-weight="${f.weight}" font-size="${s.text.size * w}"${s.text.sx && s.text.sx < 1 && fixBase != null ? ` textLength="${w * 0.98}" lengthAdjust="spacingAndGlyphs"` : ''} fill="${esc(s.text.color)}">${esc(s.text.value)}</text>`;
      }
      inner += '</g>';
      svg.innerHTML = inner;
      // tekst die breder is dan de drukzone automatisch verkleinen
      const t = svg.querySelector('text[data-el="text"]');
      if (s.text && s.text.value && !FIX) {
        const f = FONTS.find((x) => x.id === s.text.font) || FONTS[0], mc = (drawStage.mc = drawStage.mc || document.createElement('canvas').getContext('2d'));
        mc.font = `${f.weight} ${s.text.size * w}px "${f.id}"`;
        const bw = mc.measureText(s.text.value).width, bh = s.text.size * w;
        let k = 1;
        if (bw > w * 0.96) k = Math.min(k, (w * 0.94) / bw);
        const hc = f.id === 'Bebas Neue' ? 1.35 : 1; // Bebas: hoofdletters vullen maar ± 70% van de lettergrootte
        if (bh > h * 0.9 * hc) k = Math.min(k, (h * 0.85 * hc) / bh);
        if (k < 1) { s.text.size = Math.max(0.03, s.text.size * k); if (t) t.setAttribute('font-size', s.text.size * w); syncSize(); }
      }
      root.querySelectorAll('[data-side]').forEach((b) => b.classList.toggle('on', b.dataset.side === st.side));
      showSizes();
      queuePaint();
      queuePhoto();
    }
    function showSizes() {
      const T = TEMPLATES[d.template], cm = T.cm && (T.cm[st.side] || T.cm.front), sz = sizesCm(d.template, st.side, cur());
      const badge = root.querySelector('.dz-size'), sc = sideCfg();
      const line = (lbl, v) => `<span><b>${lbl}</b> ${fmtCm(v[0])} × ${fmtCm(v[1])} cm</span>`;
      const parts = [];
      if (sz.image) parts.push(line('Afbeelding', sz.image));
      if (sz.text) parts.push(line('Tekst', sz.text));
      if (cm) parts.push(`<span class="muted">Max. drukzone ${fmtCm(cm[0])} × ${fmtCm(cm[1])} cm</span>`);
      badge.innerHTML = parts.join('');
      fillDims();
      const pi = panel.querySelector('.dz-cm'); if (pi) pi.innerHTML = cm ? `${esc(sc.label)}: maximale drukzone <b>${fmtCm(cm[0])} × ${fmtCm(cm[1])} cm</b>. Typ de breedte of hoogte zelf in, de verhouding blijft behouden.` : '';
    }

    // ---------- fotorealistische weergave ----------
    const photo = {}; // per kant: { img, w, h, gx, gy, gw, gh, k, hi }
    let photoQueued = false, photoLoading = null;
    const photoSide = () => (PH && PH[st.side] ? st.side : 'front');
    function loadPhotos() {
      if (photoLoading) return photoLoading;
      photoLoading = Promise.all(Object.entries(PH).map(async ([id, cfg]) => {
        if (cfg.mug) { photo[id] = await loadMug(cfg); return; }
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
    // ---- mok: drie aanzichten, per pixel samengesteld (kleur, ontwerp, schaduw = lineair doordrukken, glans = bleken)
    async function loadMug(cfg) {
      const abs = (u) => new URL(u, SCRIPT_URL).href;
      const [li, mi, dr] = await Promise.all([loadImg(abs(cfg.light)), loadImg(abs(cfg.mask)), loadImg(abs(cfg.drop))]);
      const [w, h] = cfg.size, read = (im) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
      const L = read(li), M = read(mi), n = w * h;
      const S = new Float32Array(n), Hh = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), Hd = new Float32Array(n);
      for (let i = 0; i < n; i++) { S[i] = L[i * 4] / 255; Hh[i] = L[i * 4 + 1] / 255; A[i] = L[i * 4 + 2] / 255; B[i] = M[i * 4] / 255; Hd[i] = M[i * 4 + 1] / 255; }
      // opzoektabel: welk punt van de strook valt op welke pixel (Bézier-raster per aanzicht)
      const lu = new Float32Array(n).fill(-1), lv = new Float32Array(n);
      const bern = (t) => [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const N = 24;
      for (const vw of cfg.views) {
        const P = vw.mesh, grid = [];
        for (let gi = 0; gi <= N; gi++) for (let gj = 0; gj <= N; gj++) {
          const v = gi / N, u = gj / N, bv = bern(v), bu = bern(u); let x = 0, y = 0;
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = bv[i] * bu[j]; x += P[i * 4 + j][0] * k; y += P[i * 4 + j][1] * k; }
          grid.push([x, y, vw.win[0] + u * vw.win[1], v]);
        }
        const tri = (a, b, c) => {
          const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
          const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
          const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (!d) return;
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const px = x + 0.5, py = y + 0.5;
            const l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / d, l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / d, l3 = 1 - l1 - l2;
            if (l1 < -0.002 || l2 < -0.002 || l3 < -0.002) continue;
            const i = y * w + x; lu[i] = l1 * a[2] + l2 * b[2] + l3 * c[2]; lv[i] = l1 * a[3] + l2 * b[3] + l3 * c[3];
          }
        };
        for (let gi = 0; gi < N; gi++) for (let gj = 0; gj < N; gj++) {
          const p00 = grid[gi * (N + 1) + gj], p01 = grid[gi * (N + 1) + gj + 1], p10 = grid[(gi + 1) * (N + 1) + gj], p11 = grid[(gi + 1) * (N + 1) + gj + 1];
          tri(p00, p01, p11); tri(p00, p11, p10);
        }
      }
      for (let i = 0; i < n; i++) if (B[i] < 0.5) lu[i] = -1; // ontwerp alleen op de mok zelf
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      return { mug: true, w, h, S, Hh, A, B, Hd, lu, lv, drop: dr, out, img: out };
    }
    const strip = document.createElement('canvas');
    function paintMug(P, id) {
      const { w, h } = P, cv = photoCv; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const [x0, y0, zw, zh] = sideZone(id), SW = 1200, SH = Math.round(SW * zh / zw);
      if (strip.width !== SW || strip.height !== SH) { strip.width = SW; strip.height = SH; }
      const sg = strip.getContext('2d'); sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, SW, SH);
      const k = SW / zw; sg.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      drawDesign(sg, [x0, y0, zw, zh], st.design.sides[id], () => queuePhoto());
      sg.setTransform(1, 0, 0, 1, 0, 0);
      const sd = sg.getImageData(0, 0, SW, SH).data;
      const [cr, cgc, cb] = hex2rgb(colors()[0]).map((v) => v / 255);
      const og = P.out.getContext('2d'), img = og.createImageData(w, h), o = img.data;
      const { S, Hh, A, B, Hd, lu, lv } = P;
      for (let i = 0, n = w * h; i < n; i++) {
        const a = Math.max(B[i], Hd[i]); if (a <= 0) continue;
        const sa = A[i], s1 = (S[i] - 1) * sa, hh = Hh[i] * sa;
        let r = cr + s1, g = cgc + s1, b = cb + s1; r = r < 0 ? 0 : r; g = g < 0 ? 0 : g; b = b < 0 ? 0 : b;
        r = 1 - (1 - r) * (1 - hh); g = 1 - (1 - g) * (1 - hh); b = 1 - (1 - b) * (1 - hh);
        if (lu[i] >= 0) {
          const sx = Math.min(SW - 1, (lu[i] * SW) | 0), sy = Math.min(SH - 1, (lv[i] * SH) | 0), si = (sy * SW + sx) * 4, da = sd[si + 3] / 255;
          if (da > 0) { r += (sd[si] / 255 - r) * da; g += (sd[si + 1] / 255 - g) * da; b += (sd[si + 2] / 255 - b) * da; }
        }
        r += s1; g += s1; b += s1; r = r < 0 ? 0 : r; g = g < 0 ? 0 : g; b = b < 0 ? 0 : b;
        const h2 = hh * 0.41; r = 1 - (1 - r) * (1 - h2); g = 1 - (1 - g) * (1 - h2); b = 1 - (1 - b) * (1 - h2);
        const j = i * 4; o[j] = r * 255; o[j + 1] = g * 255; o[j + 2] = b * 255; o[j + 3] = a * 255;
      }
      og.putImageData(img, 0, 0);
      const g = cv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
      g.drawImage(P.drop, 0, 0, w, h); g.drawImage(P.out, 0, 0);
    }
    const zoneMap = (P, id) => { const [fx, fy, fw, fh] = P.zone, [x0, y0, w] = sideZone(id); const s = (fw * P.w) / w; return { s, ox: fx * P.w - x0 * s, oy: fy * P.h - y0 * s }; };
    const work = { color: document.createElement('canvas'), design: document.createElement('canvas') };
    function paintPhoto() {
      photoQueued = false;
      if (mode !== 'photo') return;
      const id = photoSide(), P = photo[id]; if (!P) return;
      if (P.mug) { paintMug(P, id); return; }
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
      if (P.mug) {
        const ix = Math.round(px), iy = Math.round(py); if (ix < 0 || iy < 0 || ix >= P.w || iy >= P.h) return null;
        const i = iy * P.w + ix; if (P.lu[i] < 0) return null;
        const [x0, y0, zw, zh] = sideZone(id); return { side: id, x: x0 + P.lu[i] * zw, y: y0 + P.lv[i] * zh };
      }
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
      if (m === 'photo') loadPhotos().then(() => queuePhoto()).catch((e) => { console.error('foto', e); setMode('2d'); });
      photoCv.hidden = m !== 'photo'; svg.style.display = m === '2d' ? '' : 'none';
      root.querySelector('.dz-stage').classList.toggle('wide', m === 'photo' && d.template === 'mok');
      if (m === 'photo') queuePhoto();
    }
    function syncSize() {
      const r = panel.querySelector('#dzSize'); if (r && cur().text) r.value = Math.round(cur().text.size * 100);
      const r2 = panel.querySelector('#dzScale'); if (r2 && cur().image) r2.value = Math.round(cur().image.scale * 100);
    }

    // afmetingen zelf typen (cm)
    function dimsHtml(el, show) {
      const T = TEMPLATES[d.template]; if (!T.cm || T.fixedHeight) return '';
      return `<div class="dz-dims" data-dims="${el}"${show ? '' : ' hidden'}><span>Afmeting</span>
        <label>B <input type="number" inputmode="decimal" step="0.1" min="0.5" data-dim="w" aria-label="Breedte in cm"></label><i>×</i>
        <label>H <input type="number" inputmode="decimal" step="0.1" min="0.5" data-dim="h" aria-label="Hoogte in cm"></label><span>cm</span></div>`;
    }
    function fillDims() {
      const sz = sizesCm(d.template, st.side, cur());
      panel.querySelectorAll('.dz-dims').forEach((box) => {
        const v = sz[box.dataset.dims]; box.hidden = !v;
        if (!v) return;
        box.querySelectorAll('input').forEach((inp) => {
          if (document.activeElement === inp) return;
          inp.value = (Math.round(v[inp.dataset.dim === 'w' ? 0 : 1] * 10) / 10).toString();
        });
      });
    }
    function applyDim(el, dim, val) {
      const s = cur(), o = s[el], T = TEMPLATES[d.template], cm = T.cm && (T.cm[st.side] || T.cm.front);
      if (!o || !cm || !(val > 0)) return;
      const now = sizesCm(d.template, st.side, s)[el]; if (!now) return;
      const want = dim === 'w' ? Math.min(val, cm[0]) : Math.min(val, cm[1]);
      const curV = dim === 'w' ? now[0] : now[1]; if (!(curV > 0)) return;
      let f = want / curV;
      // de andere zijde mag de drukzone ook niet overschrijden
      const other = dim === 'w' ? now[1] * f : now[0] * f, lim = dim === 'w' ? cm[1] : cm[0];
      if (other > lim) f *= lim / other;
      if (el === 'image') o.scale = Math.max(0.1, Math.min(1, o.scale * f));
      else o.size = Math.max(0.03, Math.min(0.5, o.size * f));
      sel = el; syncSize(); drawStage(); ctx.onChange();
    }
    function fitToSlot(sd) {
      const T = tplOf(sd.tpl); if (!T || !sd.image) return;
      const [, , zw] = zone(), sw = T.photo.w * zw, sh = sw * (T.photo.hr || 1), ar = sd.image.ar || 1;
      sd.image.x = T.photo.x; sd.image.y = T.photo.y;
      sd.image.scale = Math.min(1, Math.max(0.1, (Math.max(sw, sh * ar) / zw) * 1.02));
    }
    function drawPanel() {
      const sc = sideCfg(), s = cur();
      const tf = sc.text_field && field(sc.text_field), imf = sc.image_field && field(sc.image_field);
      const extra = (f) => (f && f.extra ? ` <small>(+€ ${f.extra.toFixed(2).replace('.', ',')})</small>` : '');
      const sideExtra = sc.extra ? `<div class="dz-extra">${esc(sc.label)} bedrukken: + € ${sc.extra.toFixed(2).replace('.', ',')} (één keer, tekst en afbeelding samen)</div>` : '';
      const tplHtml = d.template === 'mok' ? `<div class="dz-block"><div class="opt-label"><span>Kies een ontwerp</span><small>of ontwerp zelf</small></div>
          <div class="dz-tpls"><button type="button" class="dz-tpl${s.tpl ? '' : ' on'}" data-tpl=""><span class="dz-tpl-free">Zelf<br>ontwerpen</span></button>${MUG_TPL.map((t) => `<button type="button" class="dz-tpl${s.tpl === t.id ? ' on' : ''}" data-tpl="${t.id}" title="${esc(t.name)}"><canvas width="240" height="120"></canvas><small>${esc(t.name)}</small></button>`).join('')}</div></div>` : '';
      panel.innerHTML = `${sideExtra}${tplHtml}
        ${tf ? `<div class="dz-block"><div class="opt-label"><span>Tekst${d.sides.length > 1 ? ' — ' + esc(sc.label.toLowerCase()) : ''}${extra(tf)}</span><small class="cnt">${(s.text && s.text.value || '').length}/${tf.max}</small></div>
          <input type="text" id="dzText" maxlength="${tf.max}" placeholder="${esc(tf.help || 'Typ hier je tekst')}" value="${esc(s.text ? s.text.value : '')}" autocomplete="off">
          <div class="dz-fonts"${(TEMPLATES[d.template].fonts || []).length === 1 ? ' hidden' : ''}>${FONTS.filter((f) => !TEMPLATES[d.template].fonts || TEMPLATES[d.template].fonts.includes(f.id)).map((f) => `<button type="button" class="opt dz-font" data-font="${esc(f.id)}" style="font-family:'${esc(f.id)}';font-weight:${f.weight}">${esc(f.label)}</button>`).join('')}</div>
          <div class="dz-row"><div class="dz-inks"${TEMPLATES[d.template].ink ? ' hidden' : ''}>${INK.map((c) => `<button type="button" class="dz-ink" data-ink="${c}" style="background:${c}" aria-label="Tekstkleur ${c}"></button>`).join('')}</div>
            ${FIXH ? `<small class="muted">Wordt altijd ${(TEMPLATES[d.template].cm.front[1] * 10).toFixed(0)} mm hoog gedrukt</small>` : ''}<label class="dz-range"${FIXH ? ' hidden' : ''}>Grootte <input type="range" id="dzSize" min="3" max="50" value="${Math.round((s.text ? s.text.size : 0.16) * 100)}"></label></div>
          ${dimsHtml('text', !!(s.text && s.text.value))}</div>` : ''}
        ${imf ? `<div class="dz-block"><div class="opt-label"><span>${esc(imf.label)}${imf.required ? ' *' : ''}${extra(imf)}</span>${s.image ? '<button type="button" class="link-btn" id="dzImgRm">Verwijderen</button>' : ''}</div>
          ${s.image ? `<label class="dz-range"${FIXH ? ' hidden' : ''}>Grootte <input type="range" id="dzScale" min="10" max="100" value="${Math.round(s.image.scale * 100)}"></label>${dimsHtml('image', true)}` : ''}
          <label class="drop"><span class="thumb" ${s.image && s.image.preview ? `style="background-image:url('${esc(s.image.preview)}')"` : ''}>${s.image ? (s.image.preview ? '' : '✓') : '＋'}</span>
            <span class="t"><b>${s.image ? esc(s.image.name) : 'Afbeelding opladen'}</b><small>JPG of PNG (PDF kan ook, dan zie je geen voorbeeld)</small></span>
            <input type="file" id="dzFile" accept="image/jpeg,image/png,application/pdf"></label></div>` : ''}
        <div class="dz-tools"${FIXH ? ' hidden' : ''}><span class="dz-cm"></span><button type="button" class="link-btn" id="dzCenter">Centreren</button></div>`;
      // templates
      panel.querySelectorAll('.dz-tpl').forEach((b) => {
        const cv = b.querySelector('canvas'), t = tplOf(b.dataset.tpl);
        if (cv && t) {
          const paintThumb = () => { const g = cv.getContext('2d'); g.clearRect(0, 0, 240, 120); drawDesign(g, [0, 0, 240, 120], { tpl: t.id, text: { ...t.text } }, null, false); };
          paintThumb(); Promise.all([...t.fonts, t.text.font].map(loadFont)).then(paintThumb);
        }
        b.onclick = () => {
          if (!b.dataset.tpl) { delete s.tpl; drawPanel(); drawStage(); ctx.onChange(); return; }
          const tt = tplOf(b.dataset.tpl);
          s.tpl = tt.id;
          const keep = s.text && s.text.value && !MUG_TPL.some((x) => x.text.value === s.text.value) ? s.text.value : tt.text.value;
          s.text = { ...tt.text, value: keep, auto: false };
          if (s.image) fitToSlot(s);
          sel = s.image ? 'image' : 'text';
          Promise.all([...tt.fonts, tt.text.font].map(loadFont)).then(() => { drawStage(); ctx.onChange(); });
          drawPanel(); drawStage(); ctx.onChange();
        };
      });
      // tekst
      const ti = panel.querySelector('#dzText');
      if (ti) {
        ti.oninput = () => {
          const v = ti.value;
          if (!v.trim()) { delete s.text; }
          else { const [, , zw0, zh0] = zone(); const TT = TEMPLATES[d.template].text; s.text = s.text || { font: (TT && TT.font) || 'Inter', color: autoInk(), auto: true, size: TT ? TT.size : zh0 < zw0 * 0.25 ? 0.6 * (zh0 / zw0) : 0.16 * Math.min(1, (zh0 / zw0) * 1.25), x: 0.5, y: s.image ? 0.2 : (zh0 < zw0 ? 0.5 : 0.35) }; s.text.value = v; }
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
            if (s.tpl && tplOf(s.tpl)) fitToSlot(s);
            else if (s.text && s.text.y > 0.4 && s.text.y < 0.6) s.text.y = 0.18;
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
      panel.querySelectorAll('.dz-dims input').forEach((inp) => {
        const el = inp.closest('.dz-dims').dataset.dims, go = () => applyDim(el, inp.dataset.dim, parseFloat(String(inp.value).replace(',', '.')));
        inp.addEventListener('input', go);
        inp.addEventListener('change', () => { inp.blur(); fillDims(); });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); fillDims(); } });
      });
      fillDims();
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

    Promise.all(FONTS.map((f) => loadFont(f.id))).then(drawStage);
    drawPanel(); drawStage();
    setMode(PH ? 'photo' : '2d');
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
    const used = d.sides.filter((x) => { const s = st.design.sides[x.id]; return s && ((s.text && s.text.value.trim()) || s.image || s.tpl); });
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
      drawDesign(g, [x0, y0, w, h], s, null, true);
      g.restore();
      g.fillStyle = '#393a2e'; g.font = `700 ${15 * S}px Inter`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(`${product.title} — ${sd.label}${lbl ? ' — ' + lbl : ''}`, i * cw + cw / 2, (H + 26) * S);
    }
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }

  /** Ontwerp zonder voorbeeld-urls, zoals de server het verwacht. */
  const r1 = (v) => Math.round(v * 10) / 10;
  const clean = (design, template) => ({
    sides: Object.fromEntries(Object.entries((design && design.sides) || {}).map(([k, s]) => {
      const cm = template ? sizesCm(template, k, s) : {};
      return [k, {
        ...(s.text && s.text.value && s.text.value.trim() ? { text: { value: s.text.value, font: s.text.font, color: s.text.color, size: s.text.size, x: s.text.x, y: s.text.y, ...(cm.text ? { cm: cm.text.map(r1) } : {}) } } : {}),
        ...(s.image ? { image: { key: s.image.key, name: s.image.name, x: s.image.x, y: s.image.y, scale: s.image.scale, ...(cm.image ? { cm: cm.image.map(r1) } : {}) } } : {}),
        ...(s.tpl && tplOf(s.tpl) ? { tpl: s.tpl } : {}),
      }];
    }).filter(([, s]) => s.text || s.image)),
  });

  window.APDesigner = { mount, proof, clean, sizesCm, fmtCm, TEMPLATES: Object.keys(TEMPLATES), templateOf: (p) => p && p.designer && p.designer.template };
})();
