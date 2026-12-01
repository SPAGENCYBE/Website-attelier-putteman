// End-to-end test met nagebootste KV, Mollie en Resend.  Uitvoeren: npm test
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const kv = new Map(), inv = new Map();
const mkKV = (m) => ({
  get: async (k) => { const v = m.get(k); return v === undefined ? null : (v && v.v !== undefined ? new TextDecoder().decode(v.v) : v); },
  getWithMetadata: async (k) => m.has(k) ? { value: new Response(m.get(k).v ?? m.get(k)).body, metadata: m.get(k).m ?? null } : { value: null, metadata: null },
  put: async (k, v, o) => void m.set(k, v instanceof ArrayBuffer ? { v, m: o && o.metadata } : v),
  list: async ({ prefix }) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name })) }),
  delete: async (k) => void m.delete(k),
});
const env = {
  ORDERS: mkKV(kv), INVOICES: mkKV(inv), SHOP_NAME: 'Atelier Putteman', SITE_URL: 'https://www.atelier-putteman.be', WORKER_URL: 'https://api.test',
  ALLOWED_ORIGINS: 'https://www.atelier-putteman.be', MOLLIE_API_KEY: 'live_x', SIGNING_SECRET: 's', ADMIN_KEY: 'adm',
  SHIPPING_EUR: '6.95', FREE_SHIPPING_FROM: '60', PICKUP_LABEL: 'Afhalen in Wieze', VAT_EXEMPT: '1',
  SELLER_VAT: 'BE 1045.487.873', SELLER_NAME: 'Atelier Putteman', RESEND_API_KEY: 're_x', OWNER_EMAIL: 'info@atelier-putteman.be',
};
inv.set('invoice:counter:1045487873:2026', '7'); // SP heeft al 7 facturen gemaakt

let payment = null; const mails = [];
globalThis.fetch = async (url, init = {}) => {
  const u = String(url), body = init.body && typeof init.body === 'string' ? JSON.parse(init.body) : null;
  if (u === 'https://api.mollie.com/v2/payments') { payment = { id: 'tr_1', status: 'open', amount: body.amount, metadata: body.metadata, _links: { checkout: { href: 'https://mollie.test/pay' } } }; return Response.json(payment, { status: 201 }); }
  if (u === 'https://api.mollie.com/v2/payments/tr_1') return Response.json(payment);
  if (u === 'https://api.resend.com/emails') { mails.push(body); return Response.json({ id: 'm' }); }
  throw new Error('onverwachte fetch ' + u);
};
const call = async (method, path, body, headers = {}) => {
  const init = { method, headers: { Origin: 'https://www.atelier-putteman.be', ...headers } };
  if (body instanceof FormData) init.body = body;
  else if (body) { init.body = JSON.stringify(body); init.headers['Content-Type'] = 'application/json'; }
  const r = await worker.fetch(new Request('https://api.test' + path, init), env);
  const t = await r.text();
  try { return { status: r.status, data: JSON.parse(t), headers: r.headers }; } catch { return { status: r.status, text: t, headers: r.headers }; }
};

// 1. catalogus
let r = await call('GET', '/api/products');
assert.equal(r.status, 200);
assert.ok(r.data.products.length >= 5);
assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://www.atelier-putteman.be');
assert.deepEqual(r.data.settings.shipping.map((s) => s.id), ['ship', 'pickup']);

// 2. foto opladen
const fd = new FormData();
fd.append('file', new File([new Uint8Array([137, 80, 78, 71])], 'logo.png', { type: 'image/png' }));
r = await call('POST', '/api/upload', fd);
assert.equal(r.status, 200, JSON.stringify(r.data));
const logo = { key: r.data.key, name: r.data.name };
const f = await call('GET', new URL(r.data.preview).pathname + new URL(r.data.preview).search);
assert.equal(f.status, 200);
assert.equal((await call('GET', `/api/files/${logo.key}?sig=fout`)).status, 403);

// 3. offerte: validatie
const shirt = { slug: 't-shirt-eigen-tekst', qty: 2, variants: { Maat: 'XXL', Kleur: 'Zwart' }, fields: { front: 'Team Wieze', logo } };
r = await call('POST', '/api/quote', { items: [{ ...shirt, fields: { logo } }] });
assert.equal(r.status, 400); assert.match(r.data.error, /Tekst voorkant/);
r = await call('POST', '/api/quote', { items: [{ ...shirt, variants: { Maat: 'XXL' } }] });
assert.match(r.data.error, /kleur/);
r = await call('POST', '/api/quote', { items: [{ ...shirt, fields: { front: 'x'.repeat(41) } }] });
assert.match(r.data.error, /maximaal 40/);
r = await call('POST', '/api/quote', { items: [shirt, { slug: 'mok-met-foto', qty: 1, fields: { photo: logo } }] });
assert.equal(r.status, 200, JSON.stringify(r.data));
// shirt: 19.95 + 2 (XXL) + 3 (logo) = 24.95 x2 = 49.90 ; mok 14.95 -> 64.85 >= 60 -> gratis verzending
assert.equal(r.data.lines[0].unit_incl, 24.95);
assert.equal(r.data.totals.total_incl, 64.85);
assert.equal(r.data.totals.shipping_incl, 0);
assert.equal(r.data.totals.vat, 0);
r = await call('POST', '/api/quote', { items: [{ slug: 'draagtas-met-naam', qty: 1, variants: { Kleur: 'Zwart' }, fields: { text: 'Loïc' } }] });
assert.equal(r.data.totals.total_incl, 23.9); // 16.95 + 6.95

// 4. afrekenen + Mollie
const customer = { email: 'klant@test.be', phone: '0470' };
const address = { first_name: 'An', last_name: 'Peeters', street: 'Kerkstraat', house_number: '1', postal_code: '9280', city: 'Wieze', country: 'BE' };
r = await call('POST', '/api/checkout', { items: [shirt], customer, address, accept_terms: false });
assert.match(r.data.error, /voorwaarden/);
r = await call('POST', '/api/checkout', { items: [shirt], shipping: 'pickup', customer, address, accept_terms: true, return_url: 'https://www.atelier-putteman.be/bedankt.html' });
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.equal(r.data.checkout_url, 'https://mollie.test/pay');
assert.equal(payment.amount.value, '49.90');
const id = r.data.order_id;
assert.match(id, /^AP\d{6}-[0-9A-F]{6}$/);

// 5. webhook "betaald"
payment.status = 'paid';
const wf = new FormData(); wf.append('id', 'tr_1');
await worker.fetch(new Request('https://api.test/api/mollie/webhook', { method: 'POST', body: wf }), env);
const order = JSON.parse(kv.get(`order:${id}`));
assert.equal(order.status, 'paid');
assert.equal(order.invoice_no, '2026-0008'); // doorlopend met SP
assert.equal(inv.get('invoice:counter:1045487873:2026'), '8');
assert.equal(order.totals.shipping_id, 'pickup');
assert.equal(mails.length, 2);
assert.match(mails[1].html, /Team Wieze/);
assert.match(mails[1].html, /AFHALEN/);
// tweede webhook doet niets
await worker.fetch(new Request('https://api.test/api/mollie/webhook', { method: 'POST', body: wf }), env);
assert.equal(mails.length, 2);

// 6. status voor bedankpagina + factuur
r = await call('GET', `/api/order/${id}?t=${order.token}`);
assert.equal(r.data.status, 'paid');
assert.equal((await call('GET', `/api/order/${id}?t=x`)).status, 404);
r = await call('GET', `/api/order/${id}/invoice?t=${order.token}`);
assert.match(r.text, /Factuur 2026-0008/);
assert.match(r.text, /Atelier <span>Putteman/);
assert.match(r.text, /Afhalen in Wieze/);
assert.doesNotMatch(r.text, /SP Reclamebureau/);

// 7. beheer
assert.equal((await call('GET', '/api/admin/orders')).status, 403);
const A = { Authorization: 'Admin adm' };
r = await call('GET', '/api/admin/orders', null, A);
assert.equal(r.data.orders[0].id, id);
assert.ok(r.data.orders[0].lines[0].personalization.find((x) => x.type === 'image').url);
r = await call('POST', '/api/admin/status', { order: id, status: 'ready_pickup' }, A);
assert.equal(r.data.status, 'ready_pickup');
assert.match(mails.at(-1).subject, /klaar/);

// 8. producten beheren: voorraad
r = await call('GET', '/api/admin/catalog', null, A);
const cat = r.data; cat.products.find((p) => p.slug === 'draagtas-met-naam').stock = 1;
cat.products.push({ slug: 'vaste-tas', title: 'Canvas tas', price: 9.5, category: 'Cadeaus', stock: 3, variants: [], fields: [] });
r = await call('PUT', '/api/admin/catalog', cat, A);
assert.equal(r.status, 200, JSON.stringify(r.data));
r = await call('POST', '/api/quote', { items: [{ slug: 'draagtas-met-naam', qty: 2, variants: { Kleur: 'Zwart' }, fields: { text: 'A' } }] });
assert.match(r.data.error, /nog 1 op voorraad/);
r = await call('POST', '/api/quote', { items: [{ slug: 'vaste-tas', qty: 3 }] });
assert.equal(r.data.totals.total_incl, 35.45);
r = await call('PUT', '/api/admin/catalog', { products: [{ slug: 'x', title: 'X', price: 0 }] }, A);
assert.equal(r.status, 400);

// 9. admin-pagina en account
r = await call('GET', '/admin');
assert.match(r.text, /Beheer \| Atelier Putteman/);
r = await call('POST', '/api/auth/register', { email: 'k@test.be', password: 'geheim123' });
assert.ok(r.data.token, JSON.stringify(r.data));

console.log('Alle tests geslaagd ✓');
