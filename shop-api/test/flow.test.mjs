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
  SHIPPING_EUR: '6.95', FREE_SHIPPING_FROM: '60', PICKUP_LABEL: 'Afhalen in Wieze', PICKUP2_LABEL: 'Afhalen in Dendermonde', VAT_EXEMPT: '1',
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
assert.deepEqual(r.data.products.map((p) => p.slug).slice(0, 3), ['t-shirt-eigen-tekst', 'hoodie-naam-logo', 'mok-met-foto']);
assert.equal(r.data.products.length, 51);
assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://www.atelier-putteman.be');
assert.deepEqual(r.data.settings.shipping.map((s) => s.id), ['ship', 'pickup', 'pickup2']);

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
r = await call('POST', '/api/quote', { items: [{ ...shirt, fields: {} }] });
assert.equal(r.status, 400); assert.match(r.data.error, /tekst of afbeelding/);
r = await call('POST', '/api/quote', { items: [{ slug: 'mok-met-foto', qty: 1, fields: { text: 'Hoi' } }] });
assert.match(r.data.error, /Jouw foto/);
r = await call('POST', '/api/quote', { items: [{ ...shirt, variants: { Maat: 'XXL' } }] });
assert.match(r.data.error, /kleur/);
r = await call('POST', '/api/quote', { items: [{ ...shirt, fields: { front: 'x'.repeat(41) } }] });
assert.match(r.data.error, /maximaal 40/);
r = await call('POST', '/api/quote', { items: [shirt, { slug: 'mok-met-foto', qty: 1, fields: { photo: logo } }] });
{
  const tq = await call('POST', '/api/quote', { items: [{ slug: 'mok-met-foto', qty: 1, design: { sides: { front: { tpl: 'kerst', text: { value: 'Familie Peeters', font: 'Playfair Display', color: '#ffffff', size: 0.075, x: 0.3, y: 0.68 }, image: { key: logo.key, name: 'x.png', x: 0.75, y: 0.5, scale: 0.4 } } } } }] });
  assert.equal(tq.status, 200, JSON.stringify(tq.data));
  assert.match(tq.data.lines[0].summary, /ontwerp "Kerst"/);
  const bad = await call('POST', '/api/quote', { items: [{ slug: 'mok-met-foto', qty: 1, design: { sides: { front: { tpl: 'hack', image: { key: logo.key, name: 'x.png', x: 0.5, y: 0.5, scale: 0.4 } } } } }] });
  assert.doesNotMatch(bad.data.lines[0].summary, /ontwerp/);
}
assert.equal(r.status, 200, JSON.stringify(r.data));
// shirt: 19.95 + 2 (XXL) + 3 (logo) = 24.95 x2 = 49.90 ; mok 12 -> 61.90 >= 60 -> gratis verzending
assert.equal(r.data.lines[0].unit_incl, 24.95);
assert.equal(r.data.totals.total_incl, 61.9);
assert.equal(r.data.totals.shipping_incl, 0);
assert.equal(r.data.totals.vat, 0);
r = await call('POST', '/api/quote', { items: [{ slug: 'mok-met-foto', qty: 1, fields: { photo: logo, text: 'Loïc' } }] });
assert.equal(r.data.totals.total_incl, 18.95); // 12 + 6.95

// 3b. live ontwerp: velden volgen uit het ontwerp, browser kan prijs niet ontlopen
const pf = new FormData(); pf.append('file', new File([new Uint8Array([137, 80, 78, 71])], 'ontwerp.png', { type: 'image/png' }));
const proof = (await call('POST', '/api/upload', pf)).data;
const designed = { slug: 't-shirt-eigen-tekst', qty: 1, variants: { Maat: 'M', Kleur: 'Zwart' }, fields: { front: 'genegeerd' }, proof: { key: proof.key },
  design: { sides: { front: { text: { value: '  Team   Wieze ', font: 'Pacifico', color: '#FFA239', size: 0.2, x: 0.5, y: 0.3, cm: [18.44, 4.1] }, image: { key: logo.key, name: 'logo.png', x: 0.5, y: 0.7, scale: 0.4, cm: [12, 9.6] } },
    back: { text: { value: 'Carlos 7', font: 'Comic Sans', color: 'rood', size: 9, x: -1, y: 2 } } } } };
r = await call('POST', '/api/quote', { items: [designed] });
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.equal(r.data.lines[0].unit_incl, 19.95 + 5 + 3); // achterkant + logo
assert.match(r.data.lines[0].summary, /"Team Wieze"/);
assert.match(r.data.lines[0].summary, /Voorkant: afbeelding 12 × 9,6 cm/);
assert.match(r.data.lines[0].summary, /Voorkant: tekst 18,4 × 4,1 cm/);
// rug met tekst én afbeelding: toeslag voor de achterkant maar één keer
{
  const twee = { ...designed, design: { sides: { back: { text: { value: 'CARLOS', font: 'Inter', color: '#ffffff', size: 0.2, x: 0.5, y: 0.2 }, image: { key: logo.key, name: 'logo.png', x: 0.5, y: 0.6, scale: 0.5 } } } } };
  const q2 = await call('POST', '/api/quote', { items: [twee] });
  assert.equal(q2.status, 200, JSON.stringify(q2.data));
  assert.equal(q2.data.lines[0].unit_incl, 24.95); // 19,95 + 5 (achterkant, één keer)
  assert.match(q2.data.lines[0].summary, /Logo of foto achterkant: bestand logo.png/);
}
r = await call('POST', '/api/quote', { items: [{ ...designed, design: { sides: {} } }] });
assert.match(r.data.error, /tekst of afbeelding/);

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
{ // ontwerp-bestelling apart
  const o2 = await call('POST', '/api/quote', { items: [designed] }); assert.equal(o2.status, 200);
}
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

// 6b. ontwerp opgeslagen bij bestelling
payment = null;
r = await call('POST', '/api/checkout', { items: [designed], customer, address, accept_terms: true });
const o3 = JSON.parse(kv.get(`order:${r.data.order_id}`));
assert.equal(o3.lines[0].design.sides.front.text.font, 'Pacifico');
assert.equal(o3.lines[0].design.sides.front.text.color, '#ffa239');
assert.equal(o3.lines[0].design.sides.back.text.font, 'Inter');
assert.equal(o3.lines[0].design.sides.back.text.size, 0.5);
assert.ok(o3.lines[0].proof.url.includes(proof.key));
const fr = await call('GET', new URL(o3.lines[0].proof.url).pathname + new URL(o3.lines[0].proof.url).search);
assert.equal(fr.headers.get('Access-Control-Allow-Origin'), 'https://www.atelier-putteman.be');

// 7. beheer
assert.equal((await call('GET', '/api/admin/orders')).status, 403);
const A = { Authorization: 'Admin adm' };
r = await call('GET', '/api/admin/orders', null, A);
assert.ok(r.data.orders.some((o) => o.id === id));
assert.ok(r.data.orders.find((o) => o.lines[0].proof).lines[0].design);
assert.ok(r.data.orders[0].lines[0].personalization.find((x) => x.type === 'image').url);
r = await call('POST', '/api/admin/status', { order: id, status: 'ready_pickup' }, A);
assert.equal(r.data.status, 'ready_pickup');
assert.match(mails.at(-1).subject, /klaar/);

// 8. producten beheren: voorraad
r = await call('GET', '/api/admin/catalog', null, A);
const cat = r.data; cat.products.find((p) => p.slug === 'mok-met-foto').stock = 1;
cat.products.push({ slug: 'vaste-tas', title: 'Canvas tas', price: 9.5, category: 'Cadeaus', stock: 3, variants: [], fields: [] });
r = await call('PUT', '/api/admin/catalog', cat, A);
assert.equal(r.status, 200, JSON.stringify(r.data));
r = await call('POST', '/api/quote', { items: [{ slug: 'mok-met-foto', qty: 2, fields: { photo: logo } }] });
assert.match(r.data.error, /nog 1 op voorraad/);
r = await call('POST', '/api/quote', { items: [{ slug: 'vaste-tas', qty: 3 }] });
assert.equal(r.data.totals.total_incl, 35.45);
r = await call('PUT', '/api/admin/catalog', { products: [{ slug: 'x', title: 'X', price: 0 }] }, A);
assert.equal(r.status, 400);

// 8b. kortingscodes
r = await call('PUT', '/api/admin/discounts', { discounts: [{ code: 'x' }] }, A);
assert.equal(r.status, 400);
r = await call('PUT', '/api/admin/discounts', { discounts: [
  { code: 'welkom10', type: 'percent', value: 10 },
  { code: 'TIENEURO', type: 'fixed', value: 10, min: 25, max_uses: 1 },
  { code: 'OUD', type: 'percent', value: 50, until: '2020-01-01' },
  { code: 'GRATISVERZ', type: 'fixed', value: 0, free_shipping: true },
] }, A);
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.equal(r.data.discounts[0].code, 'WELKOM10');
const tas = { slug: 'vaste-tas', qty: 3 }; // 28.50 + 6.95
r = await call('POST', '/api/quote', { items: [tas], discount_code: 'welkom10' });
assert.equal(r.data.totals.discount_incl, 2.85);
assert.equal(r.data.totals.total_incl, 32.6);
r = await call('POST', '/api/quote', { items: [{ slug: 'vaste-tas', qty: 1 }], discount_code: 'TIENEURO' });
assert.match(r.data.discount_error, /vanaf € 25,00/);
assert.equal(r.data.totals.discount_incl, 0);
r = await call('POST', '/api/quote', { items: [tas], discount_code: 'OUD' });
assert.match(r.data.discount_error, /verlopen/);
r = await call('POST', '/api/quote', { items: [tas], discount_code: 'GRATISVERZ' });
assert.equal(r.data.totals.shipping_incl, 0);
assert.equal(r.data.shipping_options[0].incl, 0);
r = await call('POST', '/api/checkout', { items: [tas], customer, address, accept_terms: true, discount_code: 'BESTAATNIET' });
assert.equal(r.status, 400);
payment = null;
r = await call('POST', '/api/checkout', { items: [tas], customer, address, accept_terms: true, discount_code: 'tieneuro' });
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.equal(payment.amount.value, '25.45'); // 28.50 - 10 + 6.95
{
  const kf = new FormData(); kf.append('id', 'tr_1'); payment.status = 'paid';
  await worker.fetch(new Request('https://api.test/api/mollie/webhook', { method: 'POST', body: kf }), env);
  const ko = JSON.parse(kv.get(`order:${r.data.order_id}`));
  assert.equal(ko.status, 'paid');
  const fi = await call('GET', `/api/order/${ko.id}/invoice?t=${ko.token}`);
  assert.match(fi.text, /Korting TIENEURO/);
  assert.match(mails.at(-1).html + mails.at(-2).html, /Korting TIENEURO/);
}
r = await call('POST', '/api/quote', { items: [shirt], discount_code: 'TIENEURO' });
assert.match(r.data.discount_error, /opgebruikt/);
r = await call('GET', '/api/admin/discounts', null, A);
assert.equal(r.data.discounts.find((d) => d.code === 'TIENEURO').uses, 1);

r = await call('POST', '/api/quote', { items: [shirt], shipping: 'pickup2' });
assert.equal(r.data.totals.shipping_id, 'pickup2');
assert.equal(r.data.totals.shipping_incl, 0);
assert.equal(r.data.shipping_options.length, 3);

// 8c. betalen bij afhaling
r = await call('POST', '/api/checkout', { items: [{ slug: 'mok-skyline-wieze', qty: 1 }], customer, address, accept_terms: true, shipping: 'ship', pay_method: 'at_pickup' });
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.notEqual(JSON.parse(kv.get(`order:${r.data.order_id}`) || '{}').status, 'awaiting_pickup_payment'); // niet bij verzending
r = await call('POST', '/api/checkout', { items: [{ slug: 'mok-skyline-wieze', qty: 1 }], customer, address, accept_terms: true, shipping: 'pickup2', pay_method: 'at_pickup' });
assert.equal(r.status, 200, JSON.stringify(r.data));
const po = JSON.parse(kv.get(`order:${r.data.order_id}`));
assert.equal(po.status, 'awaiting_pickup_payment');
assert.match(mails.at(-2).subject + mails.at(-1).subject, /betalen bij afhaling/);
r = await call('GET', `/api/order/${po.id}?t=${po.token}`);
assert.equal(r.data.pay_at_pickup, true);
r = await call('POST', '/api/admin/status', { order: po.id, status: 'in_production' }, A);
assert.equal(r.status, 200, JSON.stringify(r.data));
r = await call('POST', '/api/admin/status', { order: po.id, status: 'ready_pickup' }, A);
assert.equal(r.status, 200);
r = await call('POST', '/api/admin/status', { order: po.id, status: 'completed' }, A);
assert.equal(r.data.status, 'completed');
const po2 = JSON.parse(kv.get(`order:${po.id}`));
assert.ok(po2.paid_at && po2.invoice_no);

// 9. admin-pagina en account
r = await call('GET', '/admin');
assert.match(r.text, /Beheer \| Atelier Putteman/);
r = await call('POST', '/api/auth/register', { email: 'k@test.be', password: 'geheim123' });
assert.ok(r.data.token, JSON.stringify(r.data));

// 10. prijs op aanvraag + betaallink
{
  const c0 = (await call('GET', '/api/admin/catalog', null, A)).data;
  await call('PUT', '/api/admin/catalog', { ...c0, price_mode: 'request' }, A);
  const m0 = mails.length;
  let x = await call('POST', '/api/checkout', { items: [shirt], shipping: 'ship', customer, address, accept_terms: true, return_url: 'https://www.atelier-putteman.be/bedankt.html' });
  assert.equal(x.status, 200, JSON.stringify(x.data));
  assert.match(x.data.checkout_url, /bedankt\.html\?order=/);
  const rid = x.data.order_id;
  let ro = JSON.parse(kv.get(`order:${rid}`));
  assert.equal(ro.status, 'request');
  assert.equal(mails.length, m0 + 2);
  assert.doesNotMatch(mails[m0].html, /€/); // klant krijgt geen prijzen
  x = await call('GET', `/api/order/${rid}?t=${ro.token}`);
  assert.equal(x.data.request, true);
  x = await call('POST', '/api/admin/quote', { order: rid, lines: [1, 2] }, A);
  assert.match(x.data.error, /elke regel/);
  x = await call('POST', '/api/admin/quote', { order: rid, lines: [30], shipping: 5, note: 'Klaar op vrijdag' }, A);
  assert.equal(x.status, 200, JSON.stringify(x.data));
  assert.equal(x.data.via, 'mollie');
  assert.equal(x.data.total_incl, 35);
  assert.equal(payment.amount.value, '35.00');
  ro = JSON.parse(kv.get(`order:${rid}`));
  assert.equal(ro.status, 'awaiting_payment');
  assert.match(mails[mails.length - 1].html, /mollie\.test\/pay/);
  assert.match(mails[mails.length - 1].html, /Klaar op vrijdag/);
  x = await call('GET', `/api/order/${rid}?t=${ro.token}`);
  assert.equal(x.data.pay_url, 'https://mollie.test/pay');
  payment.status = 'paid';
  const f3 = new FormData(); f3.append('id', payment.id);
  await worker.fetch(new Request('https://api.test/api/mollie/webhook', { method: 'POST', body: f3 }), env);
  ro = JSON.parse(kv.get(`order:${rid}`));
  assert.equal(ro.status, 'paid');
  assert.ok(ro.invoice_no);
  x = await call('POST', '/api/admin/quote', { order: rid, lines: [30], shipping: 5 }, A);
  assert.match(x.data.error, /Al betaald/);
  await call('PUT', '/api/admin/catalog', { ...c0, price_mode: 'visible' }, A);
}

// 11. prijs op aanvraag per product en voor de hele shop (instelling in beheer)
{
  let c = await call('GET', '/api/admin/catalog', null, A);
  assert.equal(c.data.price_mode, 'visible');
  const cat = c.data;
  cat.products.find((x) => x.slug === shirt.slug).price_request = true;
  let x = await call('PUT', '/api/admin/catalog', cat, A);
  assert.equal(x.status, 200, JSON.stringify(x.data));
  x = await call('GET', '/api/products');
  assert.equal(x.data.price_request_all, false);
  assert.equal(x.data.products.find((p) => p.slug === shirt.slug).price_request, true);
  x = await call('POST', '/api/quote', { items: [shirt] });
  assert.equal(x.data.price_request, true);
  const other = { slug: 'mok-skyline-wieze', qty: 1 };
  x = await call('POST', '/api/quote', { items: [other] });
  assert.equal(x.data.price_request, false);
  x = await call('POST', '/api/checkout', { items: [other, shirt], shipping: 'ship', customer, address, accept_terms: true, return_url: 'https://www.atelier-putteman.be/bedankt.html' });
  assert.equal(JSON.parse(kv.get(`order:${x.data.order_id}`)).status, 'request');
  cat.products.find((x) => x.slug === shirt.slug).price_request = false;
  cat.price_mode = 'request';
  x = await call('PUT', '/api/admin/catalog', cat, A);
  x = await call('POST', '/api/quote', { items: [other] });
  assert.equal(x.data.price_request, true);
  assert.equal((await call('GET', '/api/products')).data.price_request_all, true);
  cat.price_mode = 'visible';
  await call('PUT', '/api/admin/catalog', cat, A);
  x = await call('POST', '/api/quote', { items: [other] });
  assert.equal(x.data.price_request, false);
}

// 12. Mollie (nog) niet beschikbaar: terugval op overschrijving
{
  const of = globalThis.fetch;
  globalThis.fetch = async (url, init) => (String(url) === 'https://api.mollie.com/v2/payments' ? Response.json({ detail: 'profile not verified' }, { status: 422 }) : of(url, init));
  const x = await call('POST', '/api/checkout', { items: [{ slug: 'mok-skyline-wieze', qty: 1 }], shipping: 'ship', customer, address, accept_terms: true, return_url: 'https://www.atelier-putteman.be/bedankt.html' });
  assert.equal(x.status, 200, JSON.stringify(x.data));
  assert.match(x.data.checkout_url, /bedankt\.html/);
  assert.equal(JSON.parse(kv.get(`order:${x.data.order_id}`)).status, 'awaiting_transfer');
  globalThis.fetch = of;
}

console.log('Alle tests geslaagd ✓');
