// AUTOMATISCH GEMAAKT uit admin-extra.src.js — niet rechtstreeks aanpassen.
export const ADMIN_EXTRA = `/* Bron voor ADMIN_EXTRA in admin-extra.js (wordt in de beheerpagina geplakt).
   Na aanpassen: python3 tools/gen-admin-extra.py */

/* ---------- hulp ---------- */
const slugify = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'product';
function uniqueSlug(base, skip) {
  let s = slugify(base), i = 2;
  while (CAT.products.some((p, j) => j !== skip && p.slug === s)) s = slugify(base).slice(0, 55) + '-' + i++;
  return s;
}
function dupProduct(i) {
  const c = JSON.parse(JSON.stringify(CAT.products[i]));
  c.title = c.title + ' (kopie)'; c.slug = uniqueSlug(c.title); c.active = false;
  CAT.products.splice(i + 1, 0, c);
  return i + 1;
}
async function uploadImages(files) {
  const out = [];
  for (const file of files) {
    if (!/^image\\/(jpeg|png|webp)$/.test(file.type)) { alert(file.name + ': alleen JPG, PNG of WebP'); continue; }
    const fd = new FormData(); fd.append('file', file);
    try { const r = await api('/api/admin/image', { method: 'POST', body: fd }); out.push(r.url); } catch (err) { alert(file.name + ': ' + err.message); }
  }
  return out;
}

/* ---------- Excel / CSV ---------- */
const COLS = [
  ['code', 'Code (leeg = automatisch)'], ['title', 'Titel'], ['price', 'Prijs'], ['category', 'Categorie'],
  ['short', 'Korte omschrijving'], ['description', 'Omschrijving'], ['sizes', 'Maten'], ['colors', 'Kleuren'],
  ['stock', 'Voorraad'], ['lead_time', 'Levertijd'], ['images', 'Foto-links'], ['active', 'Zichtbaar'],
  ['ptext', 'Personalisatie tekst'], ['ptext_max', 'Max. tekens'], ['pimage', 'Personalisatie foto'], ['pextra', 'Meerprijs personalisatie'],
];
const HELP = ['', 'Naam van het product', '19,95', 'Textiel', 'Eén zin', 'Langere tekst', 'S, M, L, XL, XXL|2 (|2 = meerprijs)', 'Wit, Zwart', 'leeg = onbeperkt', '3 à 5 werkdagen', 'https://… (meerdere met spatie)', 'ja / nee', 'bv. Naam op de plank (leeg = geen)', '20', 'bv. Jouw foto (leeg = geen)', '0'];
const numNL = (v) => { const n = Number(String(v ?? '').replace(/\\s|€/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const vals = (cell) => String(cell || '').split(/[,;\\n]/).map((x) => x.trim()).filter(Boolean).map((x) => { const [a, b] = x.split('|'); return { label: a.trim(), extra: numNL(b) || 0 }; });
const yes = (v) => !/^(nee|neen|no|0|false|n)$/i.test(String(v || '').trim());

function csvParse(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split('\\n')[0], sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\\n') { row.push(cell.replace(/\\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
/* .xlsx uitpakken in de browser (zip + xml), geen externe bibliotheek nodig */
async function xlsxParse(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), files = {};
  let eocd = -1;
  for (let i = u8.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Dit is geen geldig Excel-bestand');
  let p = dv.getUint32(eocd + 16, true);
  const n = dv.getUint16(eocd + 10, true);
  for (let k = 0; k < n; k++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
    files[name] = { method, csize, off };
    p += 46 + nlen + elen + clen;
  }
  const read = async (name) => {
    const f = files[name]; if (!f) return null;
    const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true);
    const data = u8.subarray(start, start + f.csize);
    if (f.method === 0) return new TextDecoder().decode(data);
    const ds = new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
    return await ds.text();
  };
  const X = (s) => new DOMParser().parseFromString(s, 'application/xml');
  const ssx = await read('xl/sharedStrings.xml');
  const shared = ssx ? [...X(ssx).getElementsByTagName('si')].map((si) => [...si.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
  const sheetName = Object.keys(files).filter((f) => /^xl\\/worksheets\\/sheet\\d+\\.xml$/.test(f)).sort()[0];
  const sheet = X(await read(sheetName));
  const colNo = (ref) => { let c = 0; for (const ch of ref.replace(/\\d+/g, '')) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
  return [...sheet.getElementsByTagName('row')].map((r) => {
    const out = [];
    for (const c of r.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
      let val = '';
      if (t === 's' && v) val = shared[+v.textContent] ?? '';
      else if (t === 'inlineStr' && is) val = [...is.getElementsByTagName('t')].map((x) => x.textContent).join('');
      else if (v) val = v.textContent;
      out[colNo(c.getAttribute('r') || 'A')] = val;
    }
    return Array.from(out, (x) => x ?? '');
  });
}

function rowsToChanges(rows) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  let h = rows.findIndex((r) => r.some((c) => norm(c) === 'titel'));
  if (h < 0) throw new Error('Kolom "Titel" niet gevonden. Gebruik het voorbeeldbestand.');
  const idx = {};
  rows[h].forEach((c, i) => { const col = COLS.find(([, l]) => norm(l) === norm(c) || norm(l).startsWith(norm(c)) && norm(c).length > 3); if (col && idx[col[0]] === undefined) idx[col[0]] = i; });
  const changes = [], errors = [];
  rows.slice(h + 1).forEach((r, k) => {
    const g = (key) => (idx[key] === undefined ? undefined : String(r[idx[key]] ?? '').trim());
    const title = g('title');
    if (!title || HELP.includes(title)) return;
    const line = h + k + 2, price = numNL(g('price'));
    if (g('price') !== undefined && g('price') !== '' && !(price > 0)) { errors.push('Rij ' + line + ' (' + title + '): ongeldige prijs'); return; }
    const code = g('code') ? slugify(g('code')) : '';
    const ex = CAT.products.findIndex((p) => (code && p.slug === code) || (!code && p.title.toLowerCase() === title.toLowerCase()));
    if (ex < 0 && !(price > 0)) { errors.push('Rij ' + line + ' (' + title + '): prijs ontbreekt'); return; }
    changes.push({ ex, code, title, price, g });
  });
  return { changes, errors };
}

function applyChanges(changes) {
  let added = 0, updated = 0;
  for (const ch of changes) {
    const { g } = ch;
    let p;
    if (ch.ex >= 0) { p = CAT.products[ch.ex]; updated++; }
    else { p = { slug: ch.code || uniqueSlug(ch.title), title: ch.title, category: '', short: '', description: '', price: ch.price, images: [], active: true, stock: null, lead_time: '3 à 5 werkdagen', max_qty: 50, variants: [], fields: [] }; CAT.products.push(p); added++; }
    p.title = ch.title;
    if (ch.price > 0) p.price = Math.round(ch.price * 100) / 100;
    const setIf = (k, v) => { if (v !== undefined && v !== '') p[k] = v; };
    setIf('category', g('category')); setIf('short', g('short')); setIf('description', g('description')); setIf('lead_time', g('lead_time'));
    if (g('stock') !== undefined) { const s = numNL(g('stock')); p.stock = g('stock') === '' || !Number.isFinite(s) ? null : Math.max(0, Math.floor(s)); }
    if (g('active') !== undefined && g('active') !== '') p.active = yes(g('active'));
    if (g('images')) { const urls = g('images').split(/\\s+/).filter((u) => /^https?:\\/\\//.test(u)); if (urls.length) p.images = urls.slice(0, 8); }
    const setVar = (name, cell) => {
      if (cell === undefined) return;
      const list = vals(cell), i = p.variants.findIndex((v) => v.name === name);
      if (!list.length) { if (i >= 0) p.variants.splice(i, 1); return; }
      if (i >= 0) p.variants[i].values = list; else p.variants.push({ name, values: list });
    };
    setVar('Maat', g('sizes')); setVar('Kleur', g('colors'));
    const extra = numNL(g('pextra')) || 0;
    const setField = (id, type, label, max) => {
      if (label === undefined) return;
      const i = p.fields.findIndex((f) => f.id === id);
      if (!label) { if (i >= 0) p.fields.splice(i, 1); return; }
      const f = { id, label, type, required: false, max: max || 40, extra, help: '' };
      if (i >= 0) p.fields[i] = { ...p.fields[i], label, max: f.max, extra }; else p.fields.push(f);
    };
    setField('import_tekst', 'text', g('ptext'), Math.floor(numNL(g('ptext_max'))) || 40);
    setField('import_foto', 'image', g('pimage'));
  }
  return { added, updated };
}

function csvCell(v) { const s = String(v ?? ''); return /[;"\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
function exportCsv(example) {
  const head = COLS.map(([, l]) => l);
  const fmt = (n) => String(n).replace('.', ',');
  const vtxt = (p, n) => ((p.variants.find((v) => v.name === n) || { values: [] }).values.map((x) => x.label + (x.extra ? '|' + fmt(x.extra) : '')).join(', '));
  const rows = example
    ? [HELP, ['', 'Houten naambordje', '24,95', 'Decoratie', 'Met naam naar keuze', '', '', 'Naturel, Wit', '', '5 à 7 werkdagen', '', 'ja', 'Naam op het bordje', '20', '', '0'],
       ['', 'Geurkaars Vanille', '12,50', 'Cadeaus', 'Handgemaakte kaars', '', '', '', '25', '2 à 3 werkdagen', '', 'ja', '', '', '', '']]
    : CAT.products.map((p) => {
      const ft = p.fields.find((f) => f.type !== 'image'), fi = p.fields.find((f) => f.type === 'image');
      return [p.slug, p.title, fmt(p.price), p.category, p.short, p.description, vtxt(p, 'Maat'), vtxt(p, 'Kleur'), p.stock ?? '', p.lead_time, p.images.filter((u) => /^https?:/.test(u)).join(' '), p.active ? 'ja' : 'nee', ft ? ft.label : '', ft ? ft.max : '', fi ? fi.label : '', fmt((ft || fi || { extra: 0 }).extra)];
    });
  download(example ? 'voorbeeld-producten.csv' : 'producten.csv', [head, ...rows].map((r) => r.map(csvCell).join(';')).join('\\r\\n'));
}

async function importFile(file) {
  const msg = $('#pimpmsg');
  msg.textContent = 'Bestand lezen…';
  try {
    const rows = /\\.xlsx$/i.test(file.name) ? await xlsxParse(await file.arrayBuffer()) : csvParse(await file.text());
    const { changes, errors } = rowsToChanges(rows);
    if (!changes.length) throw new Error(errors[0] || 'Geen producten gevonden in dit bestand');
    const nNew = changes.filter((c) => c.ex < 0).length, nUpd = changes.length - nNew;
    const ok = confirm(nNew + ' nieuw(e) product(en) en ' + nUpd + ' bijgewerkt(e).' + (errors.length ? '\\n\\nOvergeslagen:\\n' + errors.slice(0, 8).join('\\n') : '') + '\\n\\nNu opslaan?');
    if (!ok) { msg.textContent = 'Import geannuleerd.'; return; }
    const backup = JSON.stringify(CAT);
    const r = applyChanges(changes);
    try {
      const res = await api('/api/admin/catalog', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(CAT) });
      CAT = res.catalog; renderPlist();
      msg.innerHTML = '<span class="ok">' + r.added + ' toegevoegd, ' + r.updated + ' bijgewerkt ✓</span>' + (r.added ? ' Voeg nu nog foto\\'s toe aan de nieuwe producten.' : '');
    } catch (e) { CAT = JSON.parse(backup); throw e; }
  } catch (e) { msg.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; }
}

/* ---------- kortingscodes ---------- */
let DISC = [];
async function loadDiscounts() { DISC = (await api('/api/admin/discounts')).discounts; renderDiscounts(); }
function renderDiscounts() {
  const today = new Date().toISOString().slice(0, 10);
  $('#dlist').innerHTML = DISC.length ? DISC.map((d, i) => '<div class="card"><div class="grid">'
    + '<div><label>Code</label><input data-d="' + i + '" data-dk="code" value="' + esc(d.code) + '" style="text-transform:uppercase"></div>'
    + '<div><label>Soort</label><select data-d="' + i + '" data-dk="type"><option value="percent"' + (d.type === 'percent' ? ' selected' : '') + '>Percentage (%)</option><option value="fixed"' + (d.type === 'fixed' ? ' selected' : '') + '>Vast bedrag (€)</option></select></div>'
    + '<div><label>Korting</label><input type="number" step="0.01" min="0" data-d="' + i + '" data-dk="value" value="' + d.value + '"></div>'
    + '<div><label>Vanaf bestelbedrag (€)</label><input type="number" step="0.01" min="0" data-d="' + i + '" data-dk="min" value="' + (d.min || '') + '" placeholder="geen"></div>'
    + '<div><label>Geldig tot en met</label><input type="date" data-d="' + i + '" data-dk="until" value="' + esc(d.until || '') + '"></div>'
    + '<div><label>Max. keer te gebruiken</label><input type="number" min="0" data-d="' + i + '" data-dk="max_uses" value="' + (d.max_uses || '') + '" placeholder="onbeperkt"></div>'
    + '<div><label>Gratis verzending</label><select data-d="' + i + '" data-dk="free_shipping"><option value="0">Nee</option><option value="1"' + (d.free_shipping ? ' selected' : '') + '>Ja</option></select></div>'
    + '<div><label>Actief</label><select data-d="' + i + '" data-dk="active"><option value="1">Ja</option><option value="0"' + (d.active ? '' : ' selected') + '>Nee</option></select></div></div>'
    + '<label>Notitie (alleen voor jou)</label><input data-d="' + i + '" data-dk="note" value="' + esc(d.note || '') + '">'
    + '<p class="row"><span class="muted">' + (d.uses || 0) + '× gebruikt' + (d.until && d.until < today ? ' · <b>verlopen</b>' : '') + '</span><button class="del" data-rmd="' + i + '">Verwijderen</button></p></div>').join('')
    : '<p class="muted">Nog geen kortingscodes.</p>';
  document.querySelectorAll('[data-dk]').forEach((el) => (el.oninput = el.onchange = () => {
    const d = DISC[+el.dataset.d], k = el.dataset.dk;
    d[k] = ['active', 'free_shipping'].includes(k) ? el.value === '1' : ['value', 'min', 'max_uses'].includes(k) ? Number(el.value || 0) : k === 'code' ? el.value.toUpperCase().replace(/\\s+/g, '') : el.value;
  }));
  document.querySelectorAll('[data-rmd]').forEach((b) => (b.onclick = () => { if (confirm('Code ' + DISC[+b.dataset.rmd].code + ' verwijderen?')) { DISC.splice(+b.dataset.rmd, 1); renderDiscounts(); } }));
}
function wireDiscounts() {
  $('#dadd').onclick = () => { DISC.unshift({ code: 'KORTING' + (DISC.length + 1), type: 'percent', value: 10, min: 0, until: '', max_uses: 0, uses: 0, active: true, free_shipping: false, note: '' }); renderDiscounts(); };
  $('#dsave').onclick = async () => {
    try { DISC = (await api('/api/admin/discounts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ discounts: DISC }) })).discounts; renderDiscounts(); $('#dmsg').innerHTML = '<span class="ok">Opgeslagen ✓</span>'; }
    catch (e) { $('#dmsg').innerHTML = '<span class="err">' + esc(e.message) + '</span>'; }
  };
}
function wireImport() {
  $('#pimp').onclick = () => $('#pimpfile').click();
  $('#pimpfile').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); };
  $('#pexp').onclick = () => exportCsv(false);
  $('#pvb').onclick = () => exportCsv(true);
}
wireDiscounts(); wireImport();
`;
