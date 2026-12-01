// Prijzen voor eigen producten. Alle bedragen worden ALTIJD op de server berekend.
// Prijzen in de catalogus zijn wat de klant betaalt (incl. btw als je btw aanrekent).
// VAT_EXEMPT="1": bijzondere vrijstellingsregeling kleine ondernemingen (CS Group) -> geen btw.

const VAT = 0.21;
export const isExempt = (env) => String(env.VAT_EXEMPT || '') === '1';
export const vatRate = (env) => (isExempt(env) ? 0 : VAT);

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Verzendopties. Afhalen alleen als PICKUP_LABEL ingevuld is. */
export function shippingOptions(env, subtotalIncl) {
  const ship = num(env.SHIPPING_EUR ?? 6.95);
  const freeFrom = num(env.FREE_SHIPPING_FROM ?? 0);
  const out = [{ id: 'ship', label: 'Verzending (bpost)', incl: freeFrom > 0 && subtotalIncl >= freeFrom ? 0 : ship }];
  if (env.PICKUP_LABEL) out.push({ id: 'pickup', label: env.PICKUP_LABEL, incl: 0 });
  return out;
}

/** Totalen. lines[].incl = regeltotaal incl. eventuele btw. */
export function orderTotals(lines, env, shippingId) {
  const subtotalIncl = round2(lines.reduce((s, l) => s + l.incl, 0));
  const opts = shippingOptions(env, subtotalIncl);
  const ship = opts.find((o) => o.id === shippingId) || opts[0];
  const totalIncl = round2(subtotalIncl + ship.incl);
  const rate = vatRate(env);
  const toExcl = (x) => round2(x / (1 + rate));
  const totalExcl = toExcl(totalIncl);
  return {
    vat_exempt: isExempt(env),
    subtotal_excl: toExcl(subtotalIncl),
    shipping_excl: toExcl(ship.incl),
    shipping_incl: ship.incl,
    shipping_id: ship.id,
    shipping_label: ship.label,
    vat: round2(totalIncl - totalExcl),
    total_incl: totalIncl,
  };
}
