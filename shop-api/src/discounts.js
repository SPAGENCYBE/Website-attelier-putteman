// Kortingscodes. Opgeslagen in KV onder "discounts" en beheerd via de beheerpagina.
// code = { code, type: 'percent'|'fixed', value, min (minimum bestelbedrag), until (yyyy-mm-dd of ''),
//          max_uses (0 = onbeperkt), uses, active, free_shipping }

const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const s = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const normCode = (c) => s(String(c || ''), 30).toUpperCase().replace(/\s+/g, '');

export function cleanDiscounts(list) {
  if (!Array.isArray(list)) throw new Error('Ongeldige lijst met kortingscodes');
  const seen = new Set();
  return list.slice(0, 200).map((d, i) => {
    const code = normCode(d.code);
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new Error(`Kortingscode ${i + 1}: gebruik 3 tot 30 letters of cijfers`);
    if (seen.has(code)) throw new Error(`Kortingscode "${code}" komt twee keer voor`);
    seen.add(code);
    const type = d.type === 'fixed' ? 'fixed' : 'percent';
    const value = r2(Math.max(0, Number(String(d.value).replace(',', '.')) || 0));
    if (type === 'percent' && value > 100) throw new Error(`${code}: percentage mag niet hoger zijn dan 100`);
    if (!value && !d.free_shipping) throw new Error(`${code}: vul een korting in of kies gratis verzending`);
    const until = /^\d{4}-\d{2}-\d{2}$/.test(s(d.until, 10)) ? s(d.until, 10) : '';
    return {
      code, type, value, until,
      min: r2(Math.max(0, Number(String(d.min ?? 0).replace(',', '.')) || 0)),
      max_uses: Math.max(0, Math.floor(Number(d.max_uses) || 0)),
      uses: Math.max(0, Math.floor(Number(d.uses) || 0)),
      active: d.active !== false,
      free_shipping: !!d.free_shipping,
      note: s(d.note, 80),
    };
  });
}

export async function getDiscounts(env) {
  const raw = await env.ORDERS.get('discounts');
  return raw ? JSON.parse(raw) : [];
}

export async function saveDiscounts(env, list) {
  const clean = cleanDiscounts(list);
  // gebruikstellers nooit overschrijven met oudere waarden uit de beheerpagina
  const old = await getDiscounts(env);
  for (const d of clean) { const o = old.find((x) => x.code === d.code); if (o) d.uses = Math.max(d.uses, o.uses); }
  await env.ORDERS.put('discounts', JSON.stringify(clean));
  return clean;
}

/**
 * Zoekt en controleert een code voor een subtotaal (incl.). Geeft {discount} of {error}.
 * today: 'yyyy-mm-dd' (Brusselse datum) voor de vervaldatum.
 */
export async function resolveDiscount(env, codeIn, subtotalIncl, today) {
  const code = normCode(codeIn);
  if (!code) return {};
  const d = (await getDiscounts(env)).find((x) => x.code === code);
  if (!d || !d.active) return { error: 'Deze kortingscode bestaat niet' };
  if (d.until && today > d.until) return { error: 'Deze kortingscode is verlopen' };
  if (d.max_uses && d.uses >= d.max_uses) return { error: 'Deze kortingscode is al opgebruikt' };
  if (d.min && subtotalIncl < d.min) return { error: `Deze code geldt vanaf € ${d.min.toFixed(2).replace('.', ',')}` };
  const amount = d.type === 'percent' ? r2((subtotalIncl * d.value) / 100) : Math.min(d.value, subtotalIncl);
  return { discount: { code: d.code, amount: r2(amount), free_shipping: d.free_shipping, label: label(d) } };
}

export function label(d) {
  const parts = [];
  if (d.value) parts.push(d.type === 'percent' ? `${String(d.value).replace('.', ',')}%` : `€ ${d.value.toFixed(2).replace('.', ',')}`);
  if (d.free_shipping) parts.push('gratis verzending');
  return `Korting ${d.code} (${parts.join(' + ')})`;
}

/** Na betaling: gebruik tellen. */
export async function countUse(env, code) {
  if (!code) return;
  const list = await getDiscounts(env);
  const d = list.find((x) => x.code === code);
  if (!d) return;
  d.uses += 1;
  await env.ORDERS.put('discounts', JSON.stringify(list));
}
