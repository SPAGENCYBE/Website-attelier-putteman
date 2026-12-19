/* Atelier Putteman — webshop (gedeeld door alle shoppagina's) */
(() => {
  const API = ((document.querySelector('meta[name="ap-shop-api"]') || {}).content || '').replace(/\/$/, '');
  // Prijs op aanvraag: voor de hele shop (instelling in /admin) of per product. Klanten sturen dan een
  // aanvraag; de prijs bevestigen we per mail met een betaallink. De meta-tag is enkel de startwaarde.
  let NP_ALL = ((document.querySelector('meta[name="ap-price-request"]') || {}).content || '1') === '1', NP_CART = false;
  const npClass = () => document.documentElement.classList.toggle('no-prices', NP_ALL || NP_CART);
  const setNoPrices = (b) => { NP_CART = !!b; if (!b) NP_ALL = false; npClass(); };
  const reqP = (p) => NP_ALL || !!(p && p.price_request);
  npClass();
  const CART_KEY = 'ap-cart';
  const TOKEN_KEY = 'ap-token';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const eur = (n) => '€ ' + Number(n || 0).toFixed(2).replace('.', ',');
  const img = (u) => (!u ? '' : /^\/api\//.test(u) ? API + u : u);

  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privémodus */ } },
  };
  const cart = () => store.get(CART_KEY, []);
  const setCart = (c) => { store.set(CART_KEY, c); renderBadge(true); };
  const token = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };

  // ---------- testmodus: zolang de backend niet bereikbaar is, werkt de shop in de browser ----------
  let DEMO = /[?&]demo=1/.test(location.search);
  const DEMO_MSG = 'Dit is een testversie: online betalen en bestellen staan nog uit.';
  function demoBanner() {
    if (document.getElementById('apDemo')) return;
    const b = document.createElement('div'); b.id = 'apDemo'; b.className = 'demo-banner';
    b.innerHTML = 'Testversie van de webshop — ontwerpen en winkelmand werken, bestellen staat nog uit. · <a href="admin.html" style="color:inherit;text-decoration:underline">Beheerpagina bekijken</a>';
    document.body.prepend(b);
  }
  // testversie: wat je in de test-beheerpagina (admin.html) aanpast, staat in deze browser bewaard
  function demoState() { try { return JSON.parse(localStorage.getItem('ap-admin-demo') || 'null'); } catch { return null; } }
  function demoCatalog() {
    const base = window.AP_DEMO_CATALOG, st = demoState();
    if (!st || !st.catalog) return { ...base, price_request_all: NP_ALL };
    const products = st.catalog.products.filter((p) => p.active).map((p) => ({ ...p, sold_out: p.stock !== null && p.stock <= 0 }));
    return { categories: [...new Set(products.map((p) => p.category).filter(Boolean))], products, settings: base.settings, price_request_all: st.catalog.price_mode ? st.catalog.price_mode === 'request' : NP_ALL };
  }
  function demoApi(path, opts) {
    const cat = demoCatalog();
    if (path === '/api/products') return JSON.parse(JSON.stringify(cat));
    if (path === '/api/upload') {
      const file = opts.body.get('file');
      if (!/^(image\/(jpeg|png)|application\/pdf)$/.test(file.type)) throw new Error('Alleen JPG, PNG of PDF');
      return { key: 'demo/' + Math.random().toString(36).slice(2), name: file.name, size: file.size, preview: file.type === 'application/pdf' ? null : URL.createObjectURL(file) };
    }
    if (path === '/api/quote') {
      const items = JSON.parse(opts.body).items, lines = [];
      for (const it of items) {
        const p = cat.products.find((x) => x.slug === it.slug); if (!p) throw new Error('Een product in je winkelmand bestaat niet meer');
        let unit = p.price;
        for (const v of p.variants) { const val = v.values.find((x) => x.label === (it.variants || {})[v.name]); if (!val) throw new Error(`${p.title}: kies een ${v.name.toLowerCase()}`); unit += val.extra; }
        const hasF = (id) => { const x = id && (it.fields || {})[id]; return !!(x && (typeof x === 'string' ? x.trim() : x.key)); };
        for (const f of p.fields) if (hasF(f.id)) unit += f.extra;
        if (p.designer) for (const sd of p.designer.sides) if (sd.extra && (hasF(sd.text_field) || hasF(sd.image_field))) unit += sd.extra;
        unit = Math.round(unit * 100) / 100;
        lines.push({ slug: p.slug, title: p.title, amount: it.qty, unit_incl: unit, incl: Math.round(unit * it.qty * 100) / 100, summary: '' });
      }
      const r2 = (n) => Math.round(n * 100) / 100, bd = JSON.parse(opts.body);
      const priceReq = cat.price_request_all || lines.some((l) => { const p = cat.products.find((x) => x.slug === l.slug); return !!(p && p.price_request); });
      const sub = r2(lines.reduce((a, l) => a + l.incl, 0)), shipId = bd.shipping, code = String(bd.discount_code || '').trim().toUpperCase();
      // testversie: één voorbeeldcode, de echte codes beheer je op de beheerpagina
      let disc = 0, derr = null, dcode = null;
      const st = demoState(), list = st && st.discounts ? st.discounts : [{ code: 'WELKOM10', type: 'percent', value: 10, active: true }];
      const dd = list.find((x) => x.active && x.code === code), today = new Date().toISOString().slice(0, 10);
      let dlabel = null, freeShip = false;
      if (code && !dd) derr = 'Deze kortingscode bestaat niet';
      else if (dd && dd.until && today > dd.until) derr = 'Deze kortingscode is verlopen';
      else if (dd && dd.min && sub < dd.min) derr = `Deze code geldt vanaf ${eur(dd.min)}`;
      else if (dd) {
        disc = dd.type === 'fixed' ? Math.min(dd.value, sub) : r2((sub * dd.value) / 100); dcode = dd.code; freeShip = !!dd.free_shipping;
        dlabel = `Korting ${dd.code} (${[dd.value ? (dd.type === 'fixed' ? eur(dd.value) : String(dd.value).replace('.', ',') + '%') : '', freeShip ? 'gratis verzending' : ''].filter(Boolean).join(' + ')})`;
      }
      const opts2 = cat.settings.shipping.map((o) => ({ ...o, incl: o.id === 'ship' && (freeShip || sub - disc >= cat.settings.free_shipping_from) ? 0 : o.incl }));
      const ship = opts2.find((o) => o.id === shipId) || opts2[0];
      return { lines, price_request: priceReq, discount_error: derr, shipping_options: opts2, totals: { vat_exempt: true, vat: 0, subtotal_incl: sub, discount_incl: disc, discount_code: dcode, discount_label: dlabel, shipping_id: ship.id, shipping_label: ship.label, shipping_incl: ship.incl, total_incl: r2(sub - disc + ship.incl) } };
    }
    throw Object.assign(new Error(DEMO_MSG), { status: 503 });
  }

  async function api(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    if (opts.json !== undefined) { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(opts.json); }
    if (DEMO) { demoBanner(); return demoApi(path, opts); }
    if (token()) headers.Authorization = 'Bearer ' + token();
    const r = await fetch(API + path, { method: opts.method || (opts.body ? 'POST' : 'GET'), headers, body: opts.body });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Er ging iets mis. Probeer het opnieuw.'); e.status = r.status; throw e; }
    return j;
  }

  let CATALOG = null;
  // Boxershorts: tot de backend het sjabloon 'boxer' kent, staat het in de beheerpagina als 'pet'
  // bij producten met 'boxer' of 'onderbroek' in de slug. Hier zetten we het om naar het boxer-sjabloon.
  function boxerFix(c) {
    for (const p of (c && c.products) || []) if (p.designer && p.designer.template === 'pet' && /boxer|onderbroek/i.test(p.slug)) p.designer.template = 'boxer';
    return c;
  }
  async function catalog() {
    if (!CATALOG) CATALOG = api('/api/products').catch((e) => {
      // backend (nog) niet bereikbaar: overschakelen op de testmodus
      if (!DEMO && window.AP_DEMO_CATALOG && (!e.status || e.status >= 500)) { DEMO = true; return api('/api/products'); }
      CATALOG = null; throw e;
    }).then(boxerFix).then((c) => { if (c && typeof c.price_request_all === 'boolean') { NP_ALL = c.price_request_all; npClass(); } return c; });
    return CATALOG;
  }

  function toast(msg) {
    let t = $('#apToast');
    if (!t) { t = document.createElement('div'); t.id = 'apToast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function renderBadge(bump) {
    const n = cart().reduce((s, l) => s + (l.qty || 0), 0);
    document.querySelectorAll('.cart-count').forEach((b) => {
      b.textContent = n; b.hidden = !n;
      if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    });
  }

  /* ---------- overlay-beheer ---------- */
  let overlay;
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.addEventListener('click', closeAll);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
    return overlay;
  }
  let lastFocus = null;
  let activeDz = null; // ontwerper (met 3D) die opgeruimd moet worden
  function openSheet(el) {
    ensureOverlay().classList.add('open');
    lastFocus = document.activeElement;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const f = el.querySelector('.x-btn'); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeAll() {
    if (activeDz) { activeDz.dispose(); activeDz = null; }
    document.querySelectorAll('.sheet.open').forEach((s) => s.classList.remove('open'));
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
    try { if (new URLSearchParams(location.search).has('p')) history.replaceState(null, '', location.pathname + location.hash); } catch { /* ingesloten weergave */ }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- productvenster ---------- */
  let sheet;
  function productSheet() {
    if (sheet) return sheet;
    sheet = document.createElement('div');
    sheet.className = 'sheet product-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Product');
    document.body.appendChild(sheet);
    return sheet;
  }

  async function openProduct(slug, preset) {
    const cat = await catalog();
    if (activeDz) { activeDz.dispose(); activeDz = null; }
    const p = cat.products.find((x) => x.slug === slug);
    if (!p) { toast('Dit product is niet (meer) beschikbaar.'); return; }
    const st = {
      qty: (preset && preset.qty) || 1,
      variants: { ...((preset && preset.variants) || {}) },
      fields: { ...((preset && preset.fields) || {}) },
      img: 0,
      editId: preset && preset.id,
      design: preset && preset.design ? JSON.parse(JSON.stringify(preset.design)) : null,
    };
    const D = p.designer && window.APDesigner ? p.designer : null;
    const mapped = new Set(D ? D.sides.flatMap((x) => [x.text_field, x.image_field]).filter(Boolean) : []);
    if (D && D.color_variant && !st.variants[D.color_variant]) { const v = p.variants.find((x) => x.name === D.color_variant); if (v && v.values[0]) st.variants[D.color_variant] = v.values[0].label; }
    for (const v of p.variants) if (!v.values.some((x) => x.label === st.variants[v.name]) && v.values.length === 1) st.variants[v.name] = v.values[0].label;
    const el = productSheet();
    const HP = reqP(p);
    el.classList.toggle('price-req', HP);
    const plus = (n) => (n && !HP ? `<small>+${eur(n).replace('€ ', '€')}</small>` : '');

    el.innerHTML = `<button class="x-btn" aria-label="Sluiten">×</button>
      <div class="pd">
        <div class="pd-gallery">
          ${D ? `<div class="pd-mode"><button type="button" class="chip on" data-mode="design">Ontwerp zelf</button><button type="button" class="chip" data-mode="photos">Foto's</button></div><div class="dz" id="dz"></div>` : ''}
          <div class="pd-photos" ${D ? 'hidden' : ''}>
          <div class="pd-main"><img alt="${esc(p.title)}" src="${esc(img(p.images[0]))}"></div>
          ${p.images.length > 1 ? `<div class="pd-thumbs">${p.images.map((u, i) => `<button data-img="${i}" class="${i ? '' : 'on'}" aria-label="Foto ${i + 1}"><img src="${esc(img(u))}" alt=""></button>`).join('')}</div>` : ''}
          </div>
        </div>
        <div class="pd-info">
          <div class="eyebrow" style="margin:0">${esc(p.category)}</div>
          <h2>${esc(p.title)}</h2>
          <p class="pd-desc">${esc(p.description || p.short)}</p>
          <div class="pd-meta">${p.lead_time ? `<span>Klaar in ${esc(p.lead_time)}</span>` : ''}<span>Met de hand afgewerkt</span>${p.stock !== null && p.stock > 0 && p.stock < 6 ? `<span>Nog ${p.stock} op voorraad</span>` : ''}</div>
          ${p.variants.map((v) => `<div class="opt-group" data-v="${esc(v.name)}"><div class="opt-label">${esc(v.name)}<small class="v-chosen"></small></div>
            <div class="opt-row" role="radiogroup" aria-label="${esc(v.name)}">${v.values.map((x) => `<button type="button" role="radio" class="opt" data-val="${esc(x.label)}">${esc(x.label)}${plus(x.extra)}</button>`).join('')}</div></div>`).join('')}
          ${p.fields.filter((f) => !mapped.has(f.id)).map((f) => `<div class="field" data-f="${esc(f.id)}"><div class="opt-label"><span>${esc(f.label)}${f.required ? ' *' : ''} ${f.extra && !HP ? `<small>(+${eur(f.extra)})</small>` : ''}</span>${f.type !== 'image' ? `<small class="cnt"></small>` : '<small>optioneel</small>'.replace('optioneel', f.required ? '' : 'optioneel')}</div>
            ${f.type === 'image'
              ? `<label class="drop"><span class="thumb">＋</span><span class="t"><b>Kies een bestand</b><small>JPG, PNG of PDF${f.help ? ' · ' + esc(f.help) : ''}</small></span><input type="file" accept="image/jpeg,image/png,application/pdf"></label>`
              : f.type === 'textarea'
                ? `<textarea rows="3" maxlength="${f.max}" placeholder="${esc(f.help || '')}"></textarea>`
                : `<input type="text" maxlength="${f.max}" placeholder="${esc(f.help || 'Typ hier je tekst')}" autocomplete="off">`}
            ${f.help && f.type !== 'image' ? '' : ''}</div>`).join('')}
          <div class="live-price" aria-live="polite"></div>${HP ? '<div class="req-price">Prijs op aanvraag<small>Je betaalt pas na onze bevestiging</small></div>' : ''}
          <div class="err-msg" aria-live="assertive"></div>
          <div class="buy">
            <div class="qty"><button type="button" data-q="-1" aria-label="Minder">−</button><input type="number" min="1" max="${p.max_qty}" value="${st.qty}" aria-label="Aantal"><button type="button" data-q="1" aria-label="Meer">+</button></div>
            <button class="btn add" type="button" ${p.sold_out ? 'disabled' : ''}>${p.sold_out ? 'Uitverkocht' : st.editId ? 'Wijziging bewaren' : 'In winkelmand'}</button>
          </div>
          ${p.fields.length || p.designer ? `<p class="muted small">Twijfel je over je ontwerp? Wij controleren elke personalisatie voor we starten en nemen contact op als er iets niet klopt.</p>` : ""}
        </div>
      </div>`;

    const unit = () => {
      let u = p.price;
      for (const v of p.variants) { const x = v.values.find((y) => y.label === st.variants[v.name]); if (x) u += x.extra; }
      const has = (id) => { const val = id && st.fields[id]; return !!(val && (typeof val === 'string' ? val.trim() : val.key)); };
      for (const f of p.fields) if (has(f.id)) u += f.extra;
      if (p.designer) for (const sd of p.designer.sides) if (sd.extra && (has(sd.text_field) || has(sd.image_field))) u += sd.extra;
      return Math.round(u * 100) / 100;
    };
    const refresh = () => {
      el.querySelectorAll('.opt-group').forEach((g) => {
        const name = g.dataset.v;
        g.querySelectorAll('.opt').forEach((b) => { const on = b.dataset.val === st.variants[name]; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
        g.querySelector('.v-chosen').textContent = st.variants[name] || '';
      });
      const u = unit();
      el.querySelector('.err-msg').textContent = '';
      el.querySelector('.live-price').innerHTML = `${eur(u * st.qty)}${st.qty > 1 ? `<small>${st.qty} × ${eur(u)}</small>` : ''}`;
    };
    // ontwerper
    let dz = null;
    const syncDesign = () => {
      if (!D) return;
      for (const sd of D.sides) {
        const x = st.design.sides[sd.id] || {};
        if (sd.text_field) { if (x.text && x.text.value && x.text.value.trim()) st.fields[sd.text_field] = x.text.value; else delete st.fields[sd.text_field]; }
        if (sd.image_field) { if (x.image) st.fields[sd.image_field] = { key: x.image.key, name: x.image.name, preview: x.image.preview }; else delete st.fields[sd.image_field]; }
      }
    };
    // tekstvelden
    p.fields.filter((f) => !mapped.has(f.id)).forEach((f) => {
      const box = el.querySelector(`.field[data-f="${CSS.escape(f.id)}"]`);
      if (f.type === 'image') {
        const input = box.querySelector('input'), drop = box.querySelector('.drop');
        const show = (v) => {
          drop.querySelector('.thumb').style.backgroundImage = v && v.preview ? `url("${v.preview}")` : '';
          drop.querySelector('.thumb').textContent = v ? (v.preview ? '' : '✓') : '＋';
          drop.querySelector('.t').innerHTML = v ? `<b>${esc(v.name)}</b><small><button type="button" class="link-btn rm">Verwijderen</button></small>` : `<b>Kies een bestand</b><small>JPG, PNG of PDF${f.help ? ' · ' + esc(f.help) : ''}</small>`;
          const rm = drop.querySelector('.rm');
          if (rm) rm.onclick = (e) => { e.preventDefault(); delete st.fields[f.id]; input.value = ''; show(null); refresh(); };
        };
        const upload = async (file) => {
          if (!file) return;
          const max = (cat.settings.max_upload_mb || 25) * 1024 * 1024;
          if (file.size > max) { toast(`Dit bestand is te groot (max. ${cat.settings.max_upload_mb} MB).`); return; }
          drop.querySelector('.t').innerHTML = '<b>Bezig met opladen…</b>';
          const fd = new FormData(); fd.append('file', file);
          try {
            const r = await api('/api/upload', { method: 'POST', body: fd });
            st.fields[f.id] = { key: r.key, name: r.name, preview: r.preview };
            box.classList.remove('bad'); show(st.fields[f.id]); refresh();
          } catch (e) { show(st.fields[f.id] || null); toast(e.message); }
        };
        input.onchange = () => upload(input.files[0]);
        drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('over'));
        drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); upload(e.dataTransfer.files[0]); });
        show(st.fields[f.id] || null);
      } else {
        const input = box.querySelector('input,textarea'), cnt = box.querySelector('.cnt');
        input.value = st.fields[f.id] || '';
        const upd = () => { st.fields[f.id] = input.value; cnt.textContent = `${input.value.length}/${f.max}`; box.classList.remove('bad'); refresh(); };
        input.oninput = upd; upd();
      }
    });
    el.querySelectorAll('.opt-group').forEach((g) => g.addEventListener('click', (e) => {
      const b = e.target.closest('.opt'); if (!b) return;
      st.variants[g.dataset.v] = b.dataset.val; g.classList.remove('bad'); refresh();
      if (dz) dz.refresh();
    }));
    const q = el.querySelector('.qty input');
    const setQ = (n) => { st.qty = Math.min(p.max_qty, Math.max(1, Math.floor(n) || 1)); q.value = st.qty; refresh(); };
    el.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => setQ(st.qty + Number(b.dataset.q))));
    q.onchange = () => setQ(q.value);
    el.querySelectorAll('[data-img]').forEach((b) => (b.onclick = () => {
      el.querySelector('.pd-main img').src = img(p.images[+b.dataset.img]);
      el.querySelectorAll('[data-img]').forEach((x) => x.classList.toggle('on', x === b));
    }));
    el.querySelector('.x-btn').onclick = closeAll;
    el.querySelector('.add').onclick = async () => {
      const errs = [];
      el.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
      for (const v of p.variants) if (!st.variants[v.name]) { errs.push(`Kies een ${v.name.toLowerCase()}`); el.querySelector(`.opt-group[data-v="${CSS.escape(v.name)}"]`).classList.add('bad'); }
      for (const f of p.fields) {
        const val = st.fields[f.id];
        const has = val && (typeof val === 'string' ? val.trim() : val.key);
        if (f.required && !has) { errs.push(f.type === 'image' ? `Laad "${f.label}" op` : `Vul "${f.label}" in`); const box = el.querySelector(`.field[data-f="${CSS.escape(f.id)}"]`); if (box) box.classList.add('bad'); }
      }
      if (D && D.require_any && dz && dz.isEmpty()) errs.push('Voeg een tekst of afbeelding toe aan je ontwerp');
      const msg = el.querySelector('.err-msg');
      if (errs.length) { msg.textContent = errs.join(' · '); return; }
      msg.textContent = '';
      const addBtn = el.querySelector('.add');
      let proof = null;
      if (D) {
        addBtn.disabled = true; addBtn.textContent = 'Ontwerp bewaren…';
        try {
          const blob = await window.APDesigner.proof(p, st);
          const fd = new FormData(); fd.append('file', new File([blob], 'ontwerp.png', { type: 'image/png' }));
          const r = await api('/api/upload', { method: 'POST', body: fd });
          proof = { key: r.key, preview: r.preview };
        } catch (e) { console.error(e); /* bestellen kan ook zonder proefbeeld */ }
        addBtn.disabled = false;
      }
      const fields = {};
      for (const f of p.fields) {
        const val = st.fields[f.id];
        if (f.type === 'image') { if (val && val.key) fields[f.id] = { key: val.key, name: val.name, preview: val.preview }; }
        else if (val && val.trim()) fields[f.id] = val.trim();
      }
      const line = { id: st.editId || Math.random().toString(36).slice(2, 10), slug: p.slug, qty: st.qty, variants: { ...st.variants }, fields, title: p.title, image: (proof && proof.preview) || p.images[0] || '', unit_incl: unit() };
      if (D) { line.design = JSON.parse(JSON.stringify(st.design)); line.template = D.template; line.sideLabels = Object.fromEntries(D.sides.map((x) => [x.id, x.label])); if (proof) line.proof = proof; }
      const c = cart();
      const i = c.findIndex((x) => x.id === line.id);
      if (i >= 0) c[i] = line; else c.push(line);
      setCart(c);
      closeAll();
      if (st.editId) openCart(); else toast(`${p.title} zit in je winkelmand`);
    };
    if (D) {
      dz = window.APDesigner.mount(el.querySelector('#dz'), {
        product: p, st, maxMb: cat.settings.max_upload_mb, toast,
        upload: (file) => { const fd = new FormData(); fd.append('file', file); return api('/api/upload', { method: 'POST', body: fd }); },
        onChange: () => { syncDesign(); refresh(); },
      });
      activeDz = dz;
      syncDesign();
      el.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => {
        el.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b));
        el.querySelector('#dz').hidden = b.dataset.mode !== 'design'; el.querySelector('.pd-photos').hidden = b.dataset.mode === 'design';
      }));
    }
    refresh();
    openSheet(el);
    if (!preset) try { history.replaceState(null, '', `${location.pathname}?p=${encodeURIComponent(slug)}${location.hash}`); } catch { /* ingesloten weergave */ }
  }

  /* ---------- winkelmand ---------- */
  let drawer;
  function cartDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement('aside');
    drawer.className = 'sheet cart-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Winkelmand');
    document.body.appendChild(drawer);
    return drawer;
  }
  const lineSizes = (l) => {
    const Dz = window.APDesigner; if (!l.design || !l.template || !Dz) return [];
    return Object.entries(l.design.sides || {}).flatMap(([id, sd]) => {
      const z = Dz.sizesCm(l.template, id, sd), lbl = (l.sideLabels && l.sideLabels[id]) || id, out = [];
      if (z.image) out.push(`${lbl}: afbeelding ${Dz.fmtCm(z.image[0])} × ${Dz.fmtCm(z.image[1])} cm`);
      if (z.text) out.push(`${lbl}: tekst ${Dz.fmtCm(z.text[0])} × ${Dz.fmtCm(z.text[1])} cm`);
      return out;
    });
  };
  const lineSummary = (l) => [
    ...Object.entries(l.variants || {}).map(([k, v]) => `${k}: ${v}`),
    ...Object.entries(l.fields || {}).map(([k, v]) => (typeof v === 'string' ? `“${v}”` : `📎 ${v.name}`)),
    ...lineSizes(l),
  ].join(' · ');

  async function openCart() {
    const el = cartDrawer();
    const draw = (quote) => {
      const c = cart();
      const settings = (CATALOG_RESOLVED && CATALOG_RESOLVED.settings) || {};
      const prodOf = (slug) => CATALOG_RESOLVED && CATALOG_RESOLVED.products.find((x) => x.slug === slug);
      const HIDE_PRICES = quote && typeof quote.price_request === 'boolean' ? quote.price_request : NP_ALL || c.some((l) => reqP(prodOf(l.slug)));
      const sub = quote ? quote.totals.total_incl - quote.totals.shipping_incl : c.reduce((s, l) => s + l.unit_incl * l.qty, 0);
      const free = settings.free_shipping_from;
      el.innerHTML = `<button class="x-btn" aria-label="Sluiten">×</button>
        <div class="cart-head"><h2>Winkelmand</h2><p class="muted small">${c.length ? `${c.reduce((s, l) => s + l.qty, 0)} artikel(en)` : ''}</p></div>
        <div class="cart-items">${c.length ? c.map((l) => `<div class="c-item" data-id="${esc(l.id)}">
            <img src="${esc(img(l.image))}" alt=""${l.proof ? ' class="proof"' : ''}>
            <div><h4>${esc(l.title)}</h4><div class="s">${esc(lineSummary(l))}</div>
              <div style="margin-top:6px"><button class="link-btn edit">Aanpassen</button> &nbsp; <button class="link-btn del">Verwijderen</button></div></div>
            <div class="r">${reqP(prodOf(l.slug)) ? '<small class="muted">op aanvraag</small>' : `<strong>${eur(l.unit_incl * l.qty)}</strong>`}
              <div class="qty"><button data-d="-1" aria-label="Minder">−</button><input value="${l.qty}" aria-label="Aantal" inputmode="numeric"><button data-d="1" aria-label="Meer">+</button></div></div>
          </div>`).join('') : '<p class="empty" style="padding:40px 0">Je winkelmand is nog leeg.<br><br><a class="btn secondary" href="index.html#producten">Naar de webshop</a></p>'}</div>
        ${c.length ? `<div class="cart-foot">
          ${free && !HIDE_PRICES ? `<div class="ship-bar">${sub >= free ? '✓ Je bestelling wordt gratis verzonden' : `Nog ${eur(free - sub)} tot gratis verzending`}<div class="track"><i style="width:${Math.min(100, (sub / free) * 100)}%"></i></div></div>` : ''}
          ${HIDE_PRICES ? `<p class="muted small">${NP_ALL || c.every((l) => reqP(prodOf(l.slug))) ? '' : 'Er zit een artikel met prijs op aanvraag in je mand, daarom wordt dit een aanvraag. '}We bekijken je aanvraag en mailen je de prijs. Je betaalt pas na onze bevestiging.</p>` : `<div class="sum-row"><span>Subtotaal</span><strong>${eur(sub)}</strong></div>`}
          ${quote && quote.error ? `<div class="err-msg">${esc(quote.error)}</div>` : ''}
          <a class="btn pay-btn" href="afrekenen.html">${HIDE_PRICES ? 'Aanvraag versturen' : 'Afrekenen'}</a>
          <p class="muted small" style="text-align:center">Verzendkosten en afhalen kies je bij het afrekenen.</p>
        </div>` : ''}`;
      el.querySelector('.x-btn').onclick = closeAll;
      el.querySelectorAll('.c-item').forEach((row) => {
        const id = row.dataset.id;
        const upd = (fn) => { const c2 = cart(); const l = c2.find((x) => x.id === id); if (!l) return; fn(l, c2); setCart(c2.filter((x) => x.qty > 0)); refreshCart(); };
        row.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => upd((l) => { l.qty = Math.max(1, l.qty + Number(b.dataset.d)); })));
        row.querySelector('input').onchange = (e) => upd((l) => { l.qty = Math.max(1, Math.floor(Number(e.target.value)) || 1); });
        row.querySelector('.del').onclick = () => upd((l) => { l.qty = 0; });
        row.querySelector('.edit').onclick = () => { const l = cart().find((x) => x.id === id); closeAll(); openProduct(l.slug, l); };
      });
    };
    let CATALOG_RESOLVED = null;
    try { CATALOG_RESOLVED = await catalog(); } catch { /* offline */ }
    const refreshCart = async () => {
      draw(null);
      const c = cart();
      if (!c.length) return;
      try {
        const q = await api('/api/quote', { json: { items: c.map(toItem) } });
        // prijzen van de server overnemen
        const c2 = cart();
        q.lines.forEach((ql, i) => { if (c2[i]) c2[i].unit_incl = ql.unit_incl; });
        store.set(CART_KEY, c2);
        draw(q);
      } catch (e) { draw({ error: e.message, totals: { total_incl: 0, shipping_incl: 0 } }); }
    };
    openSheet(el);
    refreshCart();
  }

  const toItem = (l) => ({
    slug: l.slug, qty: l.qty, variants: l.variants,
    fields: Object.fromEntries(Object.entries(l.fields || {}).map(([k, v]) => [k, typeof v === 'string' ? v : { key: v.key, name: v.name }])),
    ...(l.design && window.APDesigner ? { design: window.APDesigner.clean(l.design, l.template) } : {}),
    ...(l.proof ? { proof: { key: l.proof.key } } : {}),
  });

  /* ---------- productkaarten ---------- */
  function cardHtml(p) {
    const from = p.variants.some((v) => v.values.some((x) => x.extra)) || p.fields.some((f) => f.extra && f.required);
    return `<button class="p-card${p.sold_out ? ' sold' : ''}" data-slug="${esc(p.slug)}" aria-label="${esc(p.title)}${reqP(p) ? '' : ', ' + eur(p.price)}">
      <div class="ph"><img loading="lazy" src="${esc(img(p.images[0]))}" alt=""></div>
      ${p.sold_out ? '<span class="tag">Uitverkocht</span>' : p.designer ? '<span class="tag">✦ Ontwerp zelf</span>' : p.fields.length ? '<span class="tag">Personaliseerbaar</span>' : ''}
      <div class="body"><span class="cat">${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.short)}</p>
        <div class="foot"><span class="price">${reqP(p) ? '<small>Prijs op aanvraag</small>' : `${from ? '<small>vanaf</small>' : ''}${eur(p.price)}`}</span><span class="go">${p.designer ? 'Ontwerp →' : p.fields.length ? 'Personaliseer →' : 'Bekijk →'}</span></div></div></button>`;
  }

  /* ---------- opstart ---------- */
  document.addEventListener('click', (e) => {
    const card = e.target.closest('.p-card[data-slug]');
    if (card) { e.preventDefault(); openProduct(card.dataset.slug); return; }
    if (e.target.closest('[data-open-cart]')) { e.preventDefault(); openCart(); }
  });
  window.addEventListener('storage', (e) => { if (e.key === CART_KEY) renderBadge(); });
  renderBadge();
  const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();

  window.APShop = { get hidePrices() { return NP_ALL || NP_CART; }, setNoPrices, reqP, get demo() { return DEMO; }, API, api, catalog, cart, setCart, toItem, openProduct, openCart, cardHtml, esc, eur, img, toast, token, lineSummary, store, TOKEN_KEY, CART_KEY };
})();
