// Maakt admin.html: de echte beheerpagina, maar werkend zonder backend (testversie).
// Gebruik: node tools/demo-admin.mjs <uitvoermap>
// Wijzigingen worden in de browser bewaard (localStorage "ap-admin-demo") en de testwebshop leest ze mee.
import { adminPage } from '../shop-api/src/admin.js';
import { cleanDiscounts } from '../shop-api/src/discounts.js';
import { readFileSync, writeFileSync } from 'node:fs';

const out = process.argv[2] || '.';
const cfg = JSON.parse(readFileSync(new URL('../shop.config.json', import.meta.url), 'utf8'));
const html = adminPage({ SHOP_NAME: cfg.name, SITE_URL: '.', THEME_ACCENT: (cfg.colors || {}).accent });

// validatie zoals op de server, als losse functies in de pagina
const fnSrc = (f) => f.toString();
const shim = `<script src="assets/js/demo-catalog.js"></script>
<script>
(() => {
  const KEY = 'ap-admin-demo';
  const SEED_ORDER = { id: 'AP261202-TEST', token: 'x', status: 'paid', status_label: 'Betaald', created_at: new Date().toISOString(), total_incl: 24.95,
    name: 'Voorbeeld Klant', email: 'klant@voorbeeld.be', phone: '0470 00 00 00', pickup: true, address: '', reference: '',
    lines: [{ amount: 1, title: 'T-shirt met eigen tekst', variants: [{ name: 'Maat', value: 'L' }, { name: 'Kleur', value: 'Zwart' }],
      personalization: [{ type: 'text', label: 'Tekst voorkant', value: 'Team Wieze' }], proof: 'assets/img/shop/tshirt-mockup.jpg',
      design: { sides: { front: { text: { font: 'Bebas Neue', color: '#ffffff', cm: [24.5, 6.1] } } } } }] };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const state = load() || { catalog: { categories: window.AP_DEMO_CATALOG.categories, products: window.AP_DEMO_CATALOG.products.map(({ sold_out, ...p }) => p) },
    discounts: [{ code: 'WELKOM10', type: 'percent', value: 10, min: 0, until: '', max_uses: 0, uses: 0, active: true, free_shipping: false, note: 'voorbeeldcode' }], orders: [SEED_ORDER] };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { alert('De browser kan niet meer bewaren (foto\\'s te groot?). In de echte versie gaat dit wel.'); } };
  const s = ${fnSrc((v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : ''))};
  const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });
  ${readFileSync(new URL('../shop-api/src/discounts.js', import.meta.url), 'utf8').match(/export function cleanDiscounts[\s\S]*?\n}\n/)[0].replace('export ', '')}
  const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const normCode = (c) => s(String(c || ''), 30).toUpperCase().replace(/\\s+/g, '');
  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, o = {}) => {
    const p = String(url);
    if (!p.startsWith('/api/admin/')) return realFetch(url, o);
    const m = (o.method || 'GET').toUpperCase();
    try {
      if (p === '/api/admin/orders') return json({ orders: state.orders });
      if (p === '/api/admin/status') { const b = JSON.parse(o.body); const or = state.orders.find((x) => x.id === b.order); if (or) { or.status = b.status; or.status_label = ({ in_production: 'In productie', ready_pickup: 'Klaar om af te halen', shipped: 'Verzonden', completed: 'Afgerond', paid: 'Betaald' })[b.status] || b.status; save(); } return json({ ok: true, status: b.status }); }
      if (p === '/api/admin/catalog' && m === 'GET') return json({ price_mode: 'request', ...state.catalog });
      if (p === '/api/admin/catalog' && m === 'PUT') { const c = JSON.parse(o.body); for (const pr of c.products) if (!(Number(pr.price) > 0)) throw new Error(pr.title + ': prijs moet groter zijn dan 0'); c.categories = [...new Set(c.products.map((x) => x.category).filter(Boolean))]; state.catalog = c; save(); return json({ ok: true, catalog: c }); }
      if (p === '/api/admin/discounts' && m === 'GET') return json({ discounts: state.discounts });
      if (p === '/api/admin/discounts' && m === 'PUT') { state.discounts = cleanDiscounts(JSON.parse(o.body).discounts); save(); return json({ ok: true, discounts: state.discounts }); }
      if (p === '/api/admin/image') {
        const f = o.body.get('file');
        const url = await new Promise((res) => { const im = new Image(); im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.8)); }; im.src = URL.createObjectURL(f); });
        return json({ url });
      }
    } catch (e) { return json({ error: e.message }, 400); }
    return json({ error: 'Niet gevonden' }, 404);
  };
  sessionStorage.setItem('ap-admin', 'demo');
  window.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('div');
    b.style.cssText = 'background:#ffa239;color:#2f3026;font:700 14px Inter,system-ui,sans-serif;padding:9px 16px;text-align:center';
    b.innerHTML = 'Testversie van de beheerpagina — wat je hier aanpast blijft in deze browser en zie je meteen in de <a href="index.html" style="color:inherit">testwebshop</a>. <a href="#" id="demoReset" style="color:inherit;margin-left:10px">Alles terugzetten</a>';
    document.body.prepend(b);
    document.getElementById('demoReset').onclick = (e) => { e.preventDefault(); if (confirm('Alle testwijzigingen wissen?')) { localStorage.removeItem(KEY); location.reload(); } };
  });
})();
</script>`;
const page = html.replace('</head>', shim + '\n</head>').replace(/\/api\/order\/'\+esc\(o\.id\)\+'\/invoice\?t='\+esc\(o\.token\)\+'/g, '#');
writeFileSync(`${out}/admin.html`, page);
console.log(`admin.html gemaakt in ${out}`);
