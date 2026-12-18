// E-mails via Resend (https://resend.com). Zonder RESEND_API_KEY wordt er niets verstuurd;
// Mollie stuurt de klant dan nog altijd een betaalbevestiging en jij ziet alles in /admin.

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const eur = (n) => '€ ' + Number(n || 0).toFixed(2).replace('.', ',');
const shop = (env) => env.SHOP_NAME || 'Atelier Putteman';

async function send(env, to, subject, html) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM || 'Atelier Putteman <shop@atelier-putteman.be>',
      reply_to: env.OWNER_EMAIL || 'info@atelier-putteman.be',
      to, subject,
      html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#2b2c22;max-width:620px">${html}</div>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

export const mailEnabled = (env) => !!env.RESEND_API_KEY;

export async function sendMail(env, to, subject, html) {
  if (!mailEnabled(env)) throw new Error('E-mail is niet ingesteld');
  await send(env, to, subject, html);
}

function table(order, withFiles) {
  const rows = order.lines.map((l) => {
    const pers = (l.personalization || []).map((x) => x.type === 'image'
      ? `${esc(x.label)}: ${withFiles && x.url ? `<a href="${esc(x.url)}">${esc(x.name || 'bestand')}</a>` : esc(x.name || 'bestand')}`
      : `${esc(x.label)}: <b>${esc(x.value)}</b>`).join('<br>');
    const vars = (l.variants || []).map((v) => `${esc(v.name)}: ${esc(v.value)}`).join(' · ');
    const proof = l.proof && l.proof.url ? `<br><img src="${esc(l.proof.url)}" width="180" alt="Ontwerp" style="border-radius:8px;margin-top:6px;background:#f3efe6">` : '';
    const cmS = (a) => (a ? ` — ${esc(a.join(' × ').replace(/\./g, ','))} cm` : '');
    const fonts = Object.entries(l.design ? l.design.sides : {}).flatMap(([k, d]) => [
      ...(d.text ? [`${esc(k)}: tekst, lettertype ${esc(d.text.font)}, kleur ${esc(d.text.color)}${cmS(d.text.cm)}`] : []),
      ...(d.image ? [`${esc(k)}: afbeelding${cmS(d.image.cm)}`] : []),
    ]).join('<br>');
    return `<tr><td style="border-bottom:1px solid #eee">${l.amount} × <b>${esc(l.title)}</b><br><small>${vars}${vars && pers ? '<br>' : ''}${pers}${withFiles && fonts ? '<br>' + fonts : ''}</small>${proof}</td><td align="right" style="border-bottom:1px solid #eee">${eur(l.incl)}</td></tr>`;
  }).join('');
  const t = order.totals;
  return `<table width="100%" cellpadding="6" style="border-collapse:collapse">${rows}
    ${t.discount_incl ? `<tr><td>${esc(t.discount_label || 'Korting')}</td><td align="right">- ${eur(t.discount_incl)}</td></tr>` : ''}
    <tr><td>${esc(t.shipping_label)}</td><td align="right">${eur(t.shipping_incl)}</td></tr>
    <tr><td><b>Totaal</b></td><td align="right"><b>${eur(t.total_incl)}</b></td></tr></table>`;
}

const addr = (a) => `${esc(a.street)} ${esc(a.house_number)}${a.addition ? ' bus ' + esc(a.addition) : ''}, ${esc(a.postal_code)} ${esc(a.city)}`;

export async function notifyPaid(env, order) {
  if (!mailEnabled(env)) return;
  const a = order.address;
  const pickup = /^pickup/.test(order.totals.shipping_id || '');
  await send(env, order.customer.email, `Bedankt voor je bestelling ${order.id}`,
    `<p>Hallo ${esc(a.first_name)},</p>
     <p>We hebben je betaling goed ontvangen. We gaan meteen aan de slag met je bestelling <b>${esc(order.id)}</b>.</p>
     ${table(order, false)}
     <p>${pickup ? `Je koos voor <b>${esc(order.totals.shipping_label)}</b>. We laten je weten wanneer alles klaarligt.` : `We versturen naar: ${addr(a)}. Je krijgt een mail zodra je pakket vertrekt.`}</p>
     <p>Klopt er iets niet aan je personalisatie? Antwoord dan meteen op deze mail.</p>
     <p>Hartelijke groet,<br>${esc(shop(env))}</p>`);
  if (env.OWNER_EMAIL) {
    await send(env, env.OWNER_EMAIL, `Nieuwe bestelling ${order.id} — ${eur(order.totals.total_incl)}`,
      `<p><b>${esc(a.first_name)} ${esc(a.last_name)}</b>${a.company ? ' (' + esc(a.company) + ')' : ''} — ${esc(order.customer.email)} — ${esc(order.customer.phone)}</p>
       <p>${pickup ? '<b>AFHALEN</b>' : 'Verzenden naar: ' + addr(a)}</p>
       ${table(order, true)}
       ${order.remarks ? `<p>Opmerking klant: ${esc(order.remarks)}</p>` : ''}
       <p>Beheer: ${esc(env.WORKER_URL)}/admin</p>`);
  }
}

const STATUS_MAIL = {
  in_production: (o) => ['We werken aan je bestelling', `Je bestelling <b>${esc(o.id)}</b> is in productie. We houden je op de hoogte.`],
  ready_pickup: (o, env) => ['Je bestelling ligt klaar', `Goed nieuws: je bestelling <b>${esc(o.id)}</b> ligt klaar om af te halen. ${esc(env.PICKUP_INFO || 'Laat even weten wanneer je langskomt.')}`],
  shipped: (o) => ['Je pakket is onderweg', `Je bestelling <b>${esc(o.id)}</b> is verzonden.${o.tracking_url ? ` <a href="${esc(o.tracking_url)}">Volg je pakket</a>.` : ''}`],
};

export async function notifyStatus(env, order) {
  const m = STATUS_MAIL[order.status];
  if (!mailEnabled(env) || !m) return;
  const [subject, body] = m(order, env);
  await send(env, order.customer.email, `${subject} (${order.id})`,
    `<p>Hallo ${esc(order.address.first_name)},</p><p>${body}</p><p>Hartelijke groet,<br>${esc(shop(env))}</p>`);
}

export async function notifyNewPickup(env, order) {
  if (!mailEnabled(env)) return;
  const amount = eur(order.totals.total_incl);
  await send(env, order.customer.email, `Je bestelling ${order.id} is ontvangen`,
    `<p>Hallo ${esc(order.address.first_name)},</p><p>Bedankt voor je bestelling <b>${esc(order.id)}</b>. Je koos voor <b>${esc(order.totals.shipping_label)}</b> en betaalt <b>${amount}</b> bij het afhalen, cash of met Payconiq.</p>
     ${table(order, false)}<p>We laten je weten wanneer alles klaarligt, zodat we een moment kunnen afspreken.</p><p>${esc(shop(env))}</p>`);
  if (env.OWNER_EMAIL) {
    await send(env, env.OWNER_EMAIL, `Nieuwe bestelling ${order.id} — betalen bij afhaling (${amount})`,
      `<p>${esc(order.address.first_name)} ${esc(order.address.last_name)} — ${esc(order.customer.email)}${order.customer.phone ? ' — ' + esc(order.customer.phone) : ''}<br>${esc(order.totals.shipping_label)} · betaalt cash of Payconiq bij afhaling</p>${table(order, true)}`);
  }
}

export async function notifyNewTransfer(env, order) {
  if (!mailEnabled(env)) return;
  const p = order.payment;
  const amount = eur(order.totals.total_incl);
  await send(env, order.customer.email, `Je bestelling ${order.id}: betaalgegevens`,
    `<p>Hallo ${esc(order.address.first_name)},</p><p>Bedankt voor je bestelling <b>${esc(order.id)}</b>. Schrijf <b>${amount}</b> over naar:</p>
     <p>Rekening: <b>${esc(p.iban)}</b>${p.bic ? ` (BIC ${esc(p.bic)})` : ''}<br>Op naam van: ${esc(p.name)}<br>Mededeling: <b>${esc(p.reference)}</b></p>
     ${table(order, false)}<p>Zodra je betaling binnen is, gaan we aan de slag.</p><p>${esc(shop(env))}</p>`);
  if (env.OWNER_EMAIL) {
    await send(env, env.OWNER_EMAIL, `Nieuwe bestelling ${order.id} — wacht op overschrijving (${amount})`,
      `<p>${esc(order.address.first_name)} ${esc(order.address.last_name)} — ${esc(order.customer.email)}<br>Mededeling: <b>${esc(p.reference)}</b></p>${table(order, true)}`);
  }
}

/** Nieuwe aanvraag (prijs op aanvraag): klant krijgt een ontvangstbevestiging zonder prijzen. */
export async function notifyNewRequest(env, order) {
  if (!mailEnabled(env)) return;
  const pickup = /^pickup/.test(order.totals.shipping_id || '');
  const rows = order.lines.map((l) => `<li><b>${l.amount} × ${esc(l.title)}</b>${l.summary ? `<br><small>${esc(l.summary)}</small>` : ''}</li>`).join('');
  await send(env, order.customer.email, `We hebben je aanvraag ${order.id} goed ontvangen`,
    `<p>Hallo ${esc(order.address.first_name)},</p><p>Bedankt voor je aanvraag <b>${esc(order.id)}</b>. We bekijken alles en mailen je zo snel mogelijk de prijs, samen met een link om veilig online te betalen.</p>
     <ul>${rows}</ul><p>${pickup ? `Je koos voor <b>${esc(order.totals.shipping_label)}</b>.` : `Verzenden naar: ${addr(order.address)}`}</p>
     <p>Je betaalt pas na onze bevestiging.</p><p>${esc(shop(env))}</p>`);
  if (env.OWNER_EMAIL) {
    await send(env, env.OWNER_EMAIL, `Nieuwe aanvraag ${order.id} — prijs bevestigen in /admin`,
      `<p>${esc(order.address.first_name)} ${esc(order.address.last_name)} — ${esc(order.customer.email)}${order.customer.phone ? ' — ' + esc(order.customer.phone) : ''}</p>
       <p>Ga naar <a href="${esc(env.WORKER_URL)}/admin">de beheerpagina</a>, vul de prijs in en klik op <b>Prijs bevestigen + betaallink sturen</b>.</p>${table(order, true)}`);
  }
}

/** Prijs bevestigd: klant krijgt de prijs en de betaallink (of overschrijvingsgegevens). */
export async function notifyPayLink(env, order, note) {
  if (!mailEnabled(env)) return;
  const pickup = /^pickup/.test(order.totals.shipping_id || '');
  const amount = eur(order.totals.total_incl);
  const p = order.payment || {};
  const how = order.pay_url
    ? `<p style="margin:22px 0"><a href="${esc(order.pay_url)}" style="background:#ffa239;color:#1f2016;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:bold">Betaal ${amount} online</a></p><p><small>Bancontact, Payconiq, kredietkaart of je bank-app. Werkt de knop niet? Kopieer deze link: ${esc(order.pay_url)}</small></p>`
    : `<p>Schrijf <b>${amount}</b> over naar <b>${esc(p.iban)}</b>${p.bic ? ` (BIC ${esc(p.bic)})` : ''}, op naam van ${esc(p.name)}, met mededeling <b>${esc(p.reference)}</b>.</p>`;
  await send(env, order.customer.email, `Je bestelling ${order.id}: prijs ${amount}`,
    `<p>Hallo ${esc(order.address.first_name)},</p><p>We hebben je aanvraag <b>${esc(order.id)}</b> bekeken. Dit is de prijs:</p>${table(order, false)}
     ${note ? `<p>${esc(note).replace(/\n/g, '<br>')}</p>` : ''}${how}
     ${pickup ? '<p>Liever cash of met Payconiq betalen bij het afhalen? Antwoord dan gewoon op deze mail.</p>' : ''}
     <p>Zodra je betaling binnen is, gaan we aan de slag.</p><p>${esc(shop(env))}</p>`);
}
