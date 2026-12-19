// Webshop-backend (Cloudflare Worker) — basis van het SP Reclamebureau Shop-pakket, eerste klant Atelier Putteman
// Eigen producten (vast of gepersonaliseerd), Mollie-betalingen, klantaccounts en facturen.
//
// Routes
//   GET  /api/health
//   GET  /api/products                 actieve producten + instellingen
//   POST /api/quote                    {items, shipping} -> server-prijzen en totalen
//   POST /api/upload                   multipart "file" (foto/logo voor personalisatie)
//   GET  /api/files/:key?sig=          geüpload klantbestand (ondertekende link)
//   GET  /api/pimg/:key                productfoto (publiek)
//   POST /api/checkout                 winkelmand + klant -> Mollie-betaallink
//   POST /api/mollie/webhook           Mollie meldt betaalstatus
//   GET  /api/order/:id?t=             status voor de bedankpagina
//   GET  /api/order/:id/invoice?t=     factuur / bestelbevestiging (HTML)
//   /api/auth/*, /api/account*         klantaccounts
//   GET  /admin                        beheerpagina (bestellingen + producten)
//   /api/admin/*?key=ADMIN_KEY         beheer-API

import { getCatalog, saveCatalog, publicCatalog, priceLine, allPriceRequest } from './catalog.js';
import { orderTotals, shippingOptions, round2, vatRate, isExempt } from './pricing.js';
import { getDiscounts, saveDiscounts, resolveDiscount, countUse } from './discounts.js';
import * as mollie from './mollie.js';
import { notifyPaid, notifyStatus, notifyNewTransfer, notifyNewPickup, notifyNewRequest, notifyPayLink } from './mail.js';
import { adminPage } from './admin.js';
import * as accounts from './accounts.js';
import { invoiceHtml } from './invoice.js';
import { putFile, hasFile, getFile, maxUpload } from './storage.js';

const ALLOWED_TYPES = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// ---------- helpers ----------

function cors(env, req) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0] || '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

const json = (data, status, headers) => new Response(JSON.stringify(data), {
  status: status || 200,
  headers: { 'Content-Type': 'application/json; charset=utf-8', ...(headers || {}) },
});

function rid(len) {
  const a = new Uint8Array(len);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmac(env, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SIGNING_SECRET || 'dev-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max || 120) : '');

function paymentMode(env) {
  const m = env.PAYMENT_MODE || 'mollie';
  return ['mollie', 'transfer', 'test'].includes(m) ? m : 'mollie';
}

/** Belgische gestructureerde mededeling +++123/4567/89012+++ */
function structuredReference() {
  const a = new Uint32Array(2);
  crypto.getRandomValues(a);
  const base = String((a[0] % 100000) * 100000 + (a[1] % 100000)).padStart(10, '0');
  const check = Number(BigInt(base) % 97n) || 97;
  const s = base + String(check).padStart(2, '0');
  return `+++${s.slice(0, 3)}/${s.slice(3, 7)}/${s.slice(7)}+++`;
}

function thanksBase(env, returnUrl) {
  try {
    const u = new URL(String(returnUrl || ''));
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
    if (allowed.includes(u.origin) && /\/bedankt\.html$/.test(u.pathname)) return u.origin + u.pathname;
  } catch { /* ongeldige url */ }
  return `${env.SITE_URL}/bedankt.html`;
}

function isAdmin(env, req, url) {
  const k = url.searchParams.get('key') || (req.headers.get('Authorization') || '').replace(/^Admin /, '');
  return !!env.ADMIN_KEY && k === env.ADMIN_KEY;
}

async function getOrder(env, id) {
  if (!/^[A-Z0-9-]{6,30}$/.test(String(id || ''))) return null;
  const raw = await env.ORDERS.get(`order:${id}`);
  return raw ? JSON.parse(raw) : null;
}

async function saveOrder(env, order) {
  order.updated_at = new Date().toISOString();
  const isTest = (order.payment && order.payment.method === 'test') || (order.payment_id && String(env.MOLLIE_API_KEY || '').startsWith('test_'));
  if (order.paid_at && !order.invoice_no && env.SELLER_VAT && !isTest) {
    // Doorlopende factuurnummering per jaar en per onderneming (btw-nummer).
    // INVOICES = gedeelde KV met de SP Reclamebureau-webshop, zodat CS Group één doorlopende reeks heeft.
    const store = env.INVOICES || env.ORDERS;
    const year = order.paid_at.slice(0, 4);
    const ckey = `invoice:counter:${String(env.SELLER_VAT).replace(/\D/g, '')}:${year}`;
    const n = Number((await store.get(ckey)) || 0) + 1;
    await store.put(ckey, String(n));
    order.invoice_seller = { name: env.SELLER_NAME, legal: env.SELLER_LEGAL, address: env.SELLER_ADDRESS, vat: env.SELLER_VAT };
    order.invoice_no = `${year}-${String(n).padStart(4, '0')}`;
    order.invoice_date = order.paid_at.slice(0, 10);
  }
  await env.ORDERS.put(`order:${order.id}`, JSON.stringify(order));
}

async function fileUrl(env, key) {
  return `${env.WORKER_URL}/api/files/${key}?sig=${await hmac(env, `file:${key}`)}`;
}

/** Prijst de hele winkelmand op de server. */
async function priceCart(env, items, shippingId, code) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) throw new Error('Je winkelmand is leeg');
  const cat = await getCatalog(env);
  const rate = vatRate(env);
  const lines = [];
  for (const it of items) {
    const l = await priceLine(cat, it, (key) => /^[0-9-]{10}\/[0-9a-f]{24}\.(pdf|jpg|png)$/.test(key) && hasFile(env, key));
    l.excl = round2(l.incl / (1 + rate));
    l.unit_excl = round2(l.unit_incl / (1 + rate));
    lines.push(l);
  }
  // Voorraad over regels heen controleren
  const per = {};
  for (const l of lines) per[l.slug] = (per[l.slug] || 0) + l.amount;
  for (const [slug, q] of Object.entries(per)) {
    const p = cat.products.find((x) => x.slug === slug);
    if (p.stock !== null && q > p.stock) throw new Error(`${p.title}: nog ${p.stock} op voorraad`);
  }
  const sub = round2(lines.reduce((s, l) => s + l.incl, 0));
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Brussels' });
  const dr = await resolveDiscount(env, code, sub, today);
  const price_request = allPriceRequest(env, cat) || lines.some((l) => { const p = cat.products.find((x) => x.slug === l.slug); return !!(p && p.price_request); });
  return { lines, totals: orderTotals(lines, env, shippingId, dr.discount || null), discount_error: dr.error || null, discount: dr.discount || null, price_request };
}

// ---------- route handlers ----------

async function handleUpload(req, env) {
  const form = await req.formData().catch(() => null);
  const file = form && form.get('file');
  if (!file || typeof file === 'string') return json({ error: 'Geen bestand ontvangen' }, 400);
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) return json({ error: 'Alleen JPG, PNG of PDF' }, 400);
  const max = maxUpload(env);
  if (file.size > max) return json({ error: `Bestand is groter dan ${max / 1024 / 1024} MB` }, 400);
  const key = `${new Date().toISOString().slice(0, 10)}/${rid(12)}.${ext}`;
  await putFile(env, key, file, { name: str(file.name, 200) });
  return json({ key, name: str(file.name, 200), size: file.size, preview: ext !== 'pdf' ? await fileUrl(env, key) : null });
}

async function handleFile(env, key, url) {
  if (!/^[0-9-]{10}\/[0-9a-f]{24}\.(pdf|jpg|png)$/.test(key)) return new Response('Not found', { status: 404 });
  if (url.searchParams.get('sig') !== (await hmac(env, `file:${key}`))) return new Response('Forbidden', { status: 403 });
  const obj = await getFile(env, key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, { headers: { 'Content-Type': obj.contentType || 'application/octet-stream', 'Cache-Control': 'private, max-age=3600' } });
}

async function handleProductImage(env, key) {
  if (!/^p\/[0-9a-f]{24}\.(jpg|png|webp)$/.test(key)) return new Response('Not found', { status: 404 });
  const obj = await getFile(env, key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, { headers: { 'Content-Type': obj.contentType || 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } });
}

async function handleQuote(req, env) {
  const body = await req.json().catch(() => null);
  try {
    const { lines, totals, discount_error, discount, price_request } = await priceCart(env, body && body.items, body && body.shipping, body && body.discount_code);
    return json({
      discount_error, price_request,
      lines: lines.map((l) => ({ slug: l.slug, title: l.title, amount: l.amount, unit_incl: l.unit_incl, incl: l.incl, summary: l.summary })),
      totals,
      shipping_options: shippingOptions(env, totals.subtotal_incl - totals.discount_incl, !!(discount && discount.free_shipping)),
    });
  } catch (e) {
    return json({ error: e.message }, 400);
  }
}

async function registerOrder(env, order, d, auth) {
  await env.ORDERS.put(`recent:${d.getTime()}:${order.id}`, order.id, { expirationTtl: 60 * 60 * 24 * 365 * 2 });
  if (auth) await accounts.linkOrder(env, auth.user, order.id);
}

async function handleCheckout(req, env) {
  const auth = await accounts.sessionUser(env, req);
  const body = await req.json().catch(() => null);
  if (!body) return json({ error: 'Ongeldige aanvraag' }, 400);
  const c = body.customer || {};
  const a = body.address || {};
  const customer = { email: str(c.email, 160), phone: str(c.phone, 40), vat_number: str(c.vat_number, 30) };
  const address = {
    company: str(a.company), first_name: str(a.first_name, 60), last_name: str(a.last_name, 60),
    street: str(a.street), house_number: str(a.house_number, 15), addition: str(a.addition, 15),
    postal_code: str(a.postal_code, 12), city: str(a.city, 80),
    country: ['BE', 'NL', 'LU', 'FR', 'DE'].includes(a.country) ? a.country : 'BE',
  };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) return json({ error: 'Ongeldig e-mailadres' }, 400);
  for (const f of ['first_name', 'last_name', 'street', 'house_number', 'postal_code', 'city']) {
    if (!address[f]) return json({ error: 'Vul je volledige naam en adres in' }, 400);
  }
  if (!body.accept_terms) return json({ error: 'Gelieve de algemene voorwaarden te aanvaarden' }, 400);

  let priced;
  try {
    priced = await priceCart(env, body.items, body.shipping, body.discount_code);
    if (priced.discount_error) throw new Error(priced.discount_error);
  } catch (e) {
    return json({ error: e.message }, 400);
  }
  for (const l of priced.lines) {
    for (const x of l.personalization) if (x.type === 'image') x.url = await fileUrl(env, x.key);
    if (l.proof) l.proof.url = await fileUrl(env, l.proof.key);
  }

  const d = new Date();
  const id = `${String(env.ORDER_PREFIX || 'AP').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase() || 'AP'}${d.toISOString().slice(2, 10).replace(/-/g, '')}-${rid(3).toUpperCase()}`;
  const order = {
    id, token: rid(16), status: 'awaiting_payment', created_at: d.toISOString(),
    customer, address, lines: priced.lines, totals: priced.totals,
    remarks: str(body.remarks, 1000), user_email: auth ? auth.user.email : null,
    history: [{ at: d.toISOString(), status: 'awaiting_payment' }],
  };
  if (auth && body.save_details) {
    const u = auth.user;
    for (const k of ['company', 'first_name', 'last_name']) if (!u.profile[k] && address[k]) u.profile[k] = address[k];
    if (!u.profile.phone && customer.phone) u.profile.phone = customer.phone;
    const same = (x) => x.street === address.street && x.house_number === address.house_number && x.postal_code === address.postal_code;
    if (!(u.addresses || []).some(same)) u.addresses = [...(u.addresses || []), { id: rid(4), label: address.company || 'Adres', ...address }].slice(0, 10);
    await accounts.saveUser(env, u);
  }
  const thanksUrl = `${thanksBase(env, body.return_url)}?order=${id}&t=${order.token}`;
  const mode = paymentMode(env);

  // prijs op aanvraag: geen betaling nu, wij bevestigen de prijs en sturen een betaallink
  if (priced.price_request) {
    order.status = 'request';
    order.payment = { method: 'request', pay_at_pickup_wanted: body.pay_method === 'at_pickup' };
    order.history[0].status = order.status;
    await saveOrder(env, order);
    await registerOrder(env, order, d, auth);
    await notifyNewRequest(env, order).catch(() => {});
    return json({ order_id: id, checkout_url: thanksUrl });
  }

  // betalen bij afhaling (cash of Payconiq): enkel bij een afhaaloptie
  if (body.pay_method === 'at_pickup' && /^pickup/.test(order.totals.shipping_id || '') && env.PAY_AT_PICKUP !== '0') {
    order.status = 'awaiting_pickup_payment';
    order.payment = { method: 'at_pickup' };
    order.history[0].status = order.status;
    await saveOrder(env, order);
    await registerOrder(env, order, d, auth);
    await notifyNewPickup(env, order).catch(() => {});
    return json({ order_id: id, checkout_url: thanksUrl });
  }
  let payment = null;
  if (mode === 'mollie') {
    try {
      payment = await mollie.createPayment(env, {
        amount: priced.totals.total_incl,
        description: `${env.SHOP_NAME || 'Atelier Putteman'} bestelling ${id}`,
        redirectUrl: thanksUrl,
        webhookUrl: `${env.WORKER_URL}/api/mollie/webhook`,
        metadata: { orderId: id },
        email: customer.email,
      });
    } catch (e) { console.error('mollie, terugval op overschrijving', e); }
  }
  if (mode === 'transfer' || (mode === 'mollie' && !payment)) {
    order.status = 'awaiting_transfer';
    order.payment = { method: 'transfer', iban: env.BANK_IBAN || '', bic: env.BANK_BIC || '', name: env.BANK_NAME || 'CS Group CommV', reference: structuredReference() };
    order.history[0].status = order.status;
    await saveOrder(env, order);
    await registerOrder(env, order, d, auth);
    await notifyNewTransfer(env, order).catch(() => {});
    return json({ order_id: id, checkout_url: thanksUrl });
  }
  if (mode === 'test') {
    order.payment = { method: 'test' };
    await registerOrder(env, order, d, auth);
    await markPaid(env, order, 'paid (test)');
    return json({ order_id: id, checkout_url: thanksUrl });
  }

  if (!payment) throw new Error('Betaling kon niet gestart worden');
  order.payment_id = payment.id;
  await saveOrder(env, order);
  await registerOrder(env, order, d, auth);
  return json({ order_id: id, checkout_url: payment._links.checkout.href });
}

/** Betaald: voorraad aanpassen, factuurnummer, mails. */
async function markPaid(env, order, label) {
  if (order.paid_at) return;
  order.paid_at = new Date().toISOString();
  order.status = 'paid';
  order.history.push({ at: order.paid_at, status: label || 'paid' });
  const cat = await getCatalog(env);
  let changed = false;
  for (const l of order.lines) {
    const p = cat.products.find((x) => x.slug === l.slug);
    if (p && p.stock !== null) { p.stock = Math.max(0, p.stock - l.amount); changed = true; }
  }
  if (changed) await saveCatalog(env, cat);
  if (order.totals.discount_code) await countUse(env, order.totals.discount_code).catch(() => {});
  await saveOrder(env, order);
  await notifyPaid(env, order).catch((e) => console.error('mail', e));
}

async function handleMollieWebhook(req, env) {
  const form = await req.formData().catch(() => null);
  const paymentId = form && form.get('id');
  if (!paymentId || typeof paymentId !== 'string') return new Response('ok');
  const payment = await mollie.getPayment(env, paymentId); // nooit de webhook-inhoud vertrouwen
  const order = await getOrder(env, payment.metadata && payment.metadata.orderId);
  if (!order || order.payment_id !== payment.id) return new Response('ok');
  if (payment.status === 'paid' && !order.paid_at) {
    if (String(payment.amount.value) !== Number(order.totals.total_incl).toFixed(2)) {
      order.status = 'amount_mismatch';
      order.history.push({ at: new Date().toISOString(), status: 'amount_mismatch' });
      await saveOrder(env, order);
    } else {
      await markPaid(env, order, 'paid');
    }
  } else if (['canceled', 'expired', 'failed'].includes(payment.status) && !order.paid_at) {
    order.status = `payment_${payment.status}`;
    order.history.push({ at: new Date().toISOString(), status: order.status });
    await saveOrder(env, order);
  }
  return new Response('ok');
}

const STATUS_NL = {
  request: 'Aanvraag – prijs volgt', awaiting_payment: 'Wacht op betaling', awaiting_transfer: 'Wacht op overschrijving', awaiting_pickup_payment: 'Betalen bij afhaling', paid: 'Betaald',
  in_production: 'In productie', ready_pickup: 'Klaar om af te halen', shipped: 'Verzonden', completed: 'Afgerond',
  amount_mismatch: 'In behandeling', payment_canceled: 'Betaling geannuleerd', payment_expired: 'Betaling verlopen',
  payment_failed: 'Betaling mislukt', cancelled: 'Geannuleerd',
};

const publicLines = (o) => o.lines.map((l) => ({ slug: l.slug, title: l.title, summary: l.summary, amount: l.amount, incl: l.incl, proof: l.proof ? l.proof.url : null }));

async function handleOrderStatus(env, id, url) {
  const order = await getOrder(env, id);
  if (!order || url.searchParams.get('t') !== order.token) return json({ error: 'Niet gevonden' }, 404);
  return json({
    id: order.id, status: order.status, status_label: STATUS_NL[order.status] || order.status,
    payment: order.status === 'awaiting_transfer' ? { ...order.payment, amount: order.totals.total_incl } : undefined,
    pay_at_pickup: !!(order.payment && order.payment.method === 'at_pickup' && !order.paid_at),
    request: order.status === 'request',
    pay_url: !order.paid_at && order.status === 'awaiting_payment' && order.pay_url ? order.pay_url : null,
    tracking_url: order.tracking_url || null, totals: order.totals, lines: publicLines(order),
  });
}

async function accountOrder(o) {
  return {
    id: o.id, token: o.token, created_at: o.created_at, status: o.status,
    status_label: STATUS_NL[o.status] || o.status, tracking_url: o.tracking_url || null,
    totals: o.totals, invoice_no: o.invoice_no || null,
    lines: o.lines.map((l) => ({ slug: l.slug, title: l.title, summary: l.summary, amount: l.amount, incl: l.incl, proof: l.proof ? l.proof.url : null,
      reorder: { slug: l.slug, qty: l.amount, design: l.design || null, proof: l.proof ? { key: l.proof.key, preview: l.proof.url } : null, variants: Object.fromEntries((l.variants || []).map((v) => [v.name, v.value])),
        fields: Object.fromEntries((l.personalization || []).map((x) => [x.id, x.type === 'image' ? { key: x.key, name: x.name } : x.value])) } })),
    payment: o.status === 'awaiting_transfer' ? { ...o.payment, amount: o.totals.total_incl } : null,
    pay_at_pickup: !!(o.payment && o.payment.method === 'at_pickup' && !o.paid_at),
  };
}

async function handleAccount(req, env, p) {
  const body = req.method === 'POST' || req.method === 'PUT' ? await req.json().catch(() => ({})) : {};
  try {
    if (p === '/api/auth/register' && req.method === 'POST') return json(await accounts.register(env, body));
    if (p === '/api/auth/login' && req.method === 'POST') return json(await accounts.login(env, body));
    if (p === '/api/auth/code' && req.method === 'POST') return json(await accounts.requestCode(env, body));
    if (p === '/api/auth/verify' && req.method === 'POST') return json(await accounts.verifyCode(env, body));
    const auth = await accounts.sessionUser(env, req);
    if (p === '/api/auth/logout' && req.method === 'POST') return json(await accounts.logout(env, auth));
    if (!auth) return json({ error: 'Je bent niet (meer) ingelogd' }, 401);
    if (p === '/api/account' && req.method === 'GET') return json({ user: accounts.publicUser(auth.user), mail: !!env.RESEND_API_KEY });
    if (p === '/api/account' && req.method === 'PUT') return json(await accounts.updateAccount(env, auth, body));
    if (p === '/api/account/password' && req.method === 'POST') return json(await accounts.setPassword(env, auth, body));
    if (p === '/api/account/orders' && req.method === 'GET') {
      const out = [];
      for (const id of (auth.user.orders || []).slice(0, 100)) {
        const o = await getOrder(env, id);
        if (o) out.push(await accountOrder(o));
      }
      return json({ orders: out });
    }
    return json({ error: 'Niet gevonden' }, 404);
  } catch (e) {
    if (e instanceof accounts.AuthError) return json({ error: e.message }, e.status);
    throw e;
  }
}

async function handleInvoice(env, id, url) {
  const order = await getOrder(env, id);
  if (!order || url.searchParams.get('t') !== order.token) return new Response('Niet gevonden', { status: 404 });
  return new Response(invoiceHtml(order, env), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// ---------- beheer ----------

async function adminOrders(env) {
  const list = await env.ORDERS.list({ prefix: 'recent:', limit: 1000 });
  const ids = list.keys.map((k) => k.name.split(':')[2]).reverse().slice(0, 100);
  const orders = [];
  for (const id of ids) {
    const o = await getOrder(env, id);
    if (!o) continue;
    orders.push({
      id: o.id, token: o.token, created_at: o.created_at, status: o.status, status_label: STATUS_NL[o.status] || o.status,
      email: o.customer.email, phone: o.customer.phone,
      name: `${o.address.first_name} ${o.address.last_name}${o.address.company ? ' (' + o.address.company + ')' : ''}`,
      address: `${o.address.street} ${o.address.house_number}${o.address.addition ? ' bus ' + o.address.addition : ''}, ${o.address.postal_code} ${o.address.city}`,
      pay_at_pickup: !!(o.payment && o.payment.method === 'at_pickup'), paid: !!o.paid_at,
      shipping: o.totals.shipping_label, pickup: /^pickup/.test(o.totals.shipping_id || ''),
      reference: o.payment && o.payment.reference ? o.payment.reference : null,
      remarks: o.remarks || '', tracking_url: o.tracking_url || null, invoice_no: o.invoice_no || null,
      lines: await Promise.all(o.lines.map(async (l) => ({
        title: l.title, amount: l.amount, incl: l.incl, variants: l.variants, design: l.design || null,
        proof: l.proof ? await fileUrl(env, l.proof.key) : null,
        personalization: await Promise.all((l.personalization || []).map(async (x) => (x.type === 'image' ? { ...x, url: await fileUrl(env, x.key) } : x))),
      }))),
      total_incl: o.totals.total_incl, shipping_incl: o.totals.shipping_incl, discount_incl: o.totals.discount_incl || 0,
      pay_url: !o.paid_at && o.pay_url ? o.pay_url : null, request: o.status === 'request',
    });
  }
  return json({ orders });
}

/** Prijs bevestigen voor een aanvraag (of opnieuw een betaallink sturen): regelprijzen + verzending aanpassen,
 *  Mollie-betaallink maken en de klant mailen. Lukt Mollie niet, dan krijgt de klant de overschrijvingsgegevens. */
async function adminQuote(req, env) {
  const b = await req.json().catch(() => ({}));
  const order = await getOrder(env, b.order);
  if (!order) return json({ error: 'Bestelling niet gevonden' }, 404);
  if (order.paid_at) return json({ error: 'Al betaald' }, 400);
  if (!['request', 'awaiting_payment', 'awaiting_transfer', 'payment_canceled', 'payment_expired', 'payment_failed'].includes(order.status)) return json({ error: 'Voor deze bestelling kan geen betaallink meer gemaakt worden' }, 400);
  const prices = Array.isArray(b.lines) ? b.lines : [];
  if (prices.length !== order.lines.length) return json({ error: 'Geef een prijs voor elke regel' }, 400);
  const rate = vatRate(env);
  for (let i = 0; i < order.lines.length; i++) {
    const v = round2(Number(prices[i]));
    if (!Number.isFinite(v) || v < 0 || v > 100000) return json({ error: `Ongeldige prijs op regel ${i + 1}` }, 400);
    const l = order.lines[i];
    l.incl = v; l.unit_incl = round2(v / l.amount); l.excl = round2(v / (1 + rate)); l.unit_excl = round2(l.unit_incl / (1 + rate));
  }
  const ship = round2(Number(b.shipping));
  const t = order.totals;
  const disc = t.discount_incl ? { code: t.discount_code, amount: t.discount_incl, label: t.discount_label } : null;
  const nt = orderTotals(order.lines, env, t.shipping_id, disc);
  if (Number.isFinite(ship) && ship >= 0 && ship !== nt.shipping_incl) {
    const diff = round2(ship - nt.shipping_incl);
    nt.shipping_incl = ship; nt.shipping_excl = round2(ship / (1 + rate));
    nt.total_incl = round2(nt.total_incl + diff);
    nt.vat = round2(nt.total_incl - nt.total_incl / (1 + rate));
  }
  if (!(nt.total_incl > 0)) return json({ error: 'Het totaal moet groter zijn dan € 0' }, 400);
  order.totals = nt;
  const now = new Date().toISOString();
  const thanksUrl = `${thanksBase(env, '')}?order=${order.id}&t=${order.token}`;
  let via = 'mollie';
  try {
    const payment = await mollie.createPayment(env, {
      amount: nt.total_incl,
      description: `${env.SHOP_NAME || 'Atelier Putteman'} bestelling ${order.id}`,
      redirectUrl: thanksUrl,
      webhookUrl: `${env.WORKER_URL}/api/mollie/webhook`,
      metadata: { orderId: order.id },
      email: order.customer.email,
    });
    order.payment_id = payment.id;
    order.pay_url = payment._links.checkout.href;
    order.payment = { ...(order.payment || {}), method: 'mollie' };
    order.status = 'awaiting_payment';
  } catch (e) {
    console.error('mollie', e);
    via = 'transfer';
    order.payment = { method: 'transfer', iban: env.BANK_IBAN || '', bic: env.BANK_BIC || '', name: env.BANK_NAME || 'CS Group CommV', reference: (order.payment && order.payment.reference) || structuredReference() };
    order.pay_url = null;
    order.status = 'awaiting_transfer';
  }
  order.quoted_at = now;
  order.history.push({ at: now, status: order.status + ' (prijs bevestigd)' });
  await saveOrder(env, order);
  if (b.notify !== false) await notifyPayLink(env, order, String(b.note || '').slice(0, 1000)).catch((e) => console.error('mail', e));
  return json({ ok: true, status: order.status, via, total_incl: nt.total_incl, pay_url: order.pay_url || null });
}

const ADMIN_STATUSES = ['paid', 'in_production', 'ready_pickup', 'shipped', 'completed', 'cancelled'];

async function adminSetStatus(req, env) {
  const b = await req.json().catch(() => ({}));
  const order = await getOrder(env, b.order);
  if (!order) return json({ error: 'Bestelling niet gevonden' }, 404);
  const atPickup = !!(order.payment && order.payment.method === 'at_pickup');
  if (b.status === 'paid') {
    if (order.paid_at) return json({ error: 'Al betaald' }, 400);
    await markPaid(env, order, atPickup ? 'paid (bij afhaling)' : 'paid (overschrijving bevestigd)');
    return json({ ok: true, status: order.status });
  }
  if (!ADMIN_STATUSES.includes(b.status)) return json({ error: 'Onbekende status' }, 400);
  // afgehaald + betaald (cash/Payconiq) in één klik
  if (atPickup && !order.paid_at && b.status === 'completed') {
    const keep = order.status;
    await markPaid(env, order, 'paid (bij afhaling)');
    if (keep === 'ready_pickup' || keep === 'in_production') { order.status = 'completed'; order.history.push({ at: new Date().toISOString(), status: 'completed' }); await saveOrder(env, order); }
    return json({ ok: true, status: order.status });
  }
  if (!order.paid_at && b.status !== 'cancelled' && !(atPickup && ['in_production', 'ready_pickup'].includes(b.status))) return json({ error: 'Deze bestelling is nog niet betaald' }, 400);
  order.status = b.status;
  if (typeof b.tracking_url === 'string' && /^https:\/\//.test(b.tracking_url)) order.tracking_url = b.tracking_url.slice(0, 400);
  order.history.push({ at: new Date().toISOString(), status: b.status });
  await saveOrder(env, order);
  if (b.notify !== false) await notifyStatus(env, order).catch((e) => console.error('mail', e));
  return json({ ok: true, status: order.status });
}

async function adminImage(req, env) {
  const form = await req.formData().catch(() => null);
  const file = form && form.get('file');
  if (!file || typeof file === 'string') return json({ error: 'Geen bestand' }, 400);
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return json({ error: 'Alleen JPG, PNG of WEBP' }, 400);
  if (file.size > 8 * 1024 * 1024) return json({ error: 'Foto is groter dan 8 MB' }, 400);
  const key = `p/${rid(12)}.${ext}`;
  if (env.FILES) await putFile(env, key, file, { name: str(file.name, 200) });
  else await env.ORDERS.put(`file:${key}`, await file.arrayBuffer(), { metadata: { contentType: file.type } }); // productfoto's niet laten verlopen
  return json({ url: `${env.WORKER_URL}/api/pimg/${key}` });
}

async function handleAdmin(req, env, url, p) {
  if (!isAdmin(env, req, url)) return json({ error: 'Geen toegang' }, 403);
  if (p === '/api/admin/orders' && req.method === 'GET') return adminOrders(env);
  if (p === '/api/admin/status' && req.method === 'POST') return adminSetStatus(req, env);
  if (p === '/api/admin/quote' && req.method === 'POST') return adminQuote(req, env);
  if (p === '/api/admin/catalog' && req.method === 'GET') { const c = await getCatalog(env); return json({ ...c, price_mode: allPriceRequest(env, c) ? 'request' : 'visible' }); }
  if (p === '/api/admin/catalog' && req.method === 'PUT') {
    try { return json({ ok: true, catalog: await saveCatalog(env, await req.json()) }); } catch (e) { return json({ error: e.message }, 400); }
  }
  if (p === '/api/admin/image' && req.method === 'POST') return adminImage(req, env);
  if (p === '/api/admin/discounts' && req.method === 'GET') return json({ discounts: await getDiscounts(env) });
  if (p === '/api/admin/discounts' && req.method === 'PUT') {
    try { const b = await req.json(); return json({ ok: true, discounts: await saveDiscounts(env, b && b.discounts) }); } catch (e) { return json({ error: e.message }, 400); }
  }
  return json({ error: 'Niet gevonden' }, 404);
}

// ---------- router ----------

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const p = url.pathname;
    try {
      if (p === '/admin') return new Response(adminPage(env), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
      if (p.startsWith('/api/files/')) { const r = await handleFile(env, p.slice('/api/files/'.length), url); for (const [k, v] of Object.entries(h)) r.headers.set(k, v); return r; }
      if (p.startsWith('/api/pimg/')) return await handleProductImage(env, p.slice('/api/pimg/'.length));
      if (/^\/api\/order\/[^/]+\/invoice$/.test(p)) return await handleInvoice(env, p.split('/')[3], url);
      let res;
      if (p === '/api/health') res = json({ ok: true, payment: paymentMode(env), mollie: String(env.MOLLIE_API_KEY || '').slice(0, 5) || null, mail: !!env.RESEND_API_KEY });
      else if (p === '/api/products' && req.method === 'GET') {
        res = json({ ...(await publicCatalog(env)), settings: {
          shipping: shippingOptions(env, 0), free_shipping_from: Number(env.FREE_SHIPPING_FROM || 0) || null,
          vat_exempt: isExempt(env), payment: paymentMode(env), max_upload_mb: maxUpload(env) / 1024 / 1024,
        } });
        res.headers.set('Cache-Control', 'public, max-age=60');
      }
      else if (p === '/api/quote' && req.method === 'POST') res = await handleQuote(req, env);
      else if (p === '/api/upload' && req.method === 'POST') res = await handleUpload(req, env);
      else if (p === '/api/checkout' && req.method === 'POST') res = await handleCheckout(req, env);
      else if (p === '/api/mollie/webhook' && req.method === 'POST') res = await handleMollieWebhook(req, env);
      else if (/^\/api\/order\/[^/]+$/.test(p) && req.method === 'GET') res = await handleOrderStatus(env, p.split('/')[3], url);
      else if (p.startsWith('/api/auth/') || p.startsWith('/api/account')) res = await handleAccount(req, env, p);
      else if (p.startsWith('/api/admin/')) res = await handleAdmin(req, env, url, p);
      else res = json({ error: 'Niet gevonden' }, 404);
      for (const [k, v] of Object.entries(h)) res.headers.set(k, v);
      return res;
    } catch (e) {
      console.error(e && e.stack ? e.stack : e);
      return json({ error: 'Er ging iets mis. Probeer het opnieuw.' }, 502, h);
    }
  },
};
