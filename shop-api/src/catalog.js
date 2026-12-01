// Eigen productcatalogus van Atelier Putteman.
// Staat in KV onder "catalog" en wordt beheerd via /admin (tab Producten).
// Bestaat er nog niets, dan start de shop met de voorbeeldproducten hieronder.
//
// Product:
//   slug, title, category, short, description, price (wat de klant betaalt, per stuk)
//   images: ["assets/img/..." of volledige url]
//   active: true/false, stock: null (onbeperkt) of aantal, lead_time: "3 à 5 werkdagen"
//   variants: [{ name: "Maat", values: [{ label: "M", extra: 0 }] }]
//   fields:   [{ id, label, type: "text"|"textarea"|"image", required, max, extra, help }]
//   max_qty: maximum per bestelling

const sizes = (xxl) => ['XS', 'S', 'M', 'L', 'XL'].map((label) => ({ label, extra: 0 })).concat([{ label: 'XXL', extra: xxl }]);
const colors = (list) => list.map((label) => ({ label, extra: 0 }));

export const SEED = {
  categories: ['Textiel', 'Cadeaus'],
  products: [
    {
      slug: 't-shirt-eigen-tekst',
      title: 'T-shirt met eigen tekst',
      category: 'Textiel',
      short: 'Zacht katoenen T-shirt, bedrukt met jouw tekst, naam of logo.',
      description: 'Kies maat en kleur, typ je tekst en wij zorgen voor een strakke bedrukking die wasbestendig is. Wil je liever je eigen logo of foto? Laad het op, wij maken het drukklaar.',
      price: 19.95,
      images: ['assets/img/shop/tshirt.jpg', 'assets/img/shop/textiel.jpg'],
      active: true, stock: null, lead_time: '5 à 7 werkdagen', max_qty: 50,
      variants: [
        { name: 'Maat', values: sizes(2) },
        { name: 'Kleur', values: colors(['Naturel', 'Wit', 'Zwart', 'Olijfgroen']) },
      ],
      fields: [
        { id: 'front', label: 'Tekst voorkant', type: 'text', required: true, max: 40, extra: 0, help: 'Bijvoorbeeld een naam of korte slogan.' },
        { id: 'back', label: 'Tekst achterkant', type: 'text', required: false, max: 40, extra: 5, help: '' },
        { id: 'logo', label: 'Eigen logo of foto', type: 'image', required: false, extra: 3, help: 'PNG of JPG, liefst met transparante achtergrond.' },
      ],
    },
    {
      slug: 'hoodie-naam-logo',
      title: 'Hoodie met naam of logo',
      category: 'Textiel',
      short: 'Warme hoodie met jouw naam, logo of clubembleem.',
      description: 'Ideaal voor teams, verenigingen of als cadeau. Bedrukking op de borst, optioneel ook een tekst op de rug.',
      price: 39.95,
      images: ['assets/img/shop/hoodie.jpg'],
      active: true, stock: null, lead_time: '5 à 7 werkdagen', max_qty: 50,
      variants: [
        { name: 'Maat', values: sizes(3) },
        { name: 'Kleur', values: colors(['Olijfgroen', 'Zwart', 'Navy', 'Grijs']) },
      ],
      fields: [
        { id: 'front', label: 'Tekst op de borst', type: 'text', required: false, max: 30, extra: 0, help: '' },
        { id: 'logo', label: 'Logo of foto', type: 'image', required: false, extra: 0, help: '' },
        { id: 'back', label: 'Tekst op de rug', type: 'text', required: false, max: 30, extra: 6, help: '' },
      ],
    },
    {
      slug: 'mok-met-foto',
      title: 'Mok met foto',
      category: 'Cadeaus',
      short: 'Witte keramische mok met jouw foto en tekst.',
      description: 'Een persoonlijk cadeau dat elke dag gebruikt wordt. Vaatwasserbestendig bedrukt.',
      price: 14.95,
      images: ['assets/img/shop/mok.jpg'],
      active: true, stock: null, lead_time: '3 à 5 werkdagen', max_qty: 50,
      variants: [],
      fields: [
        { id: 'photo', label: 'Jouw foto', type: 'image', required: true, extra: 0, help: 'JPG of PNG, zo scherp mogelijk.' },
        { id: 'text', label: 'Tekst op de mok', type: 'text', required: false, max: 30, extra: 0, help: '' },
      ],
    },
    {
      slug: 'draagtas-met-naam',
      title: 'Katoenen draagtas met naam of logo',
      category: 'Cadeaus',
      short: 'Stevige katoenen tas, bedrukt met een naam, tekst of logo.',
      description: 'Handig voor de winkel, de markt of als relatiegeschenk. Ook leuk als juf- of meesterscadeau.',
      price: 16.95,
      images: ['assets/img/shop/draagtas.jpg'],
      active: true, stock: null, lead_time: '5 à 7 werkdagen', max_qty: 100,
      variants: [{ name: 'Kleur', values: colors(['Naturel', 'Zwart']) }],
      fields: [
        { id: 'text', label: 'Tekst op de tas', type: 'text', required: false, max: 30, extra: 0, help: '' },
        { id: 'logo', label: 'Logo of tekening', type: 'image', required: false, extra: 0, help: 'Vul een tekst in, laad een logo op, of allebei.' },
      ],
    },
    {
      slug: 'pet-met-logo',
      title: 'Pet met geborduurd logo',
      category: 'Textiel',
      short: 'Truckerpet met jouw logo of initialen.',
      description: 'Verstelbare pet, one size. Ideaal voor teams, evenementen of je eigen zaak.',
      price: 22.5,
      images: ['assets/img/shop/pet.jpg'],
      active: true, stock: null, lead_time: '7 à 10 werkdagen', max_qty: 100,
      variants: [{ name: 'Kleur', values: colors(['Beige / groen', 'Zwart', 'Navy']) }],
      fields: [
        { id: 'logo', label: 'Jouw logo', type: 'image', required: false, extra: 0, help: '' },
        { id: 'text', label: 'Of initialen / korte tekst', type: 'text', required: false, max: 12, extra: 0, help: '' },
      ],
    },
  ],
};

const SLUG = /^[a-z0-9-]{2,60}$/;
const n2 = (v) => Math.round(Math.max(0, Number(v) || 0) * 100) / 100;
const s = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Valideert en schoont een catalogus op (input van de beheerpagina). Gooit bij fouten. */
export function cleanCatalog(input) {
  if (!input || !Array.isArray(input.products)) throw new Error('Ongeldige catalogus');
  const slugs = new Set();
  const products = input.products.slice(0, 300).map((p, i) => {
    const slug = s(p.slug, 60).toLowerCase();
    if (!SLUG.test(slug)) throw new Error(`Product ${i + 1}: ongeldige korte naam (alleen a-z, 0-9 en -)`);
    if (slugs.has(slug)) throw new Error(`Korte naam "${slug}" komt twee keer voor`);
    slugs.add(slug);
    const title = s(p.title, 120);
    if (!title) throw new Error(`Product ${slug}: titel ontbreekt`);
    const price = n2(p.price);
    if (price <= 0) throw new Error(`Product ${slug}: prijs moet groter zijn dan 0`);
    const fieldIds = new Set();
    return {
      slug, title, price,
      category: s(p.category, 40),
      short: s(p.short, 200),
      description: s(p.description, 3000),
      images: (Array.isArray(p.images) ? p.images : []).map((x) => s(x, 400)).filter((x) => /^(https:\/\/|assets\/|\/api\/pimg\/)/.test(x) || /^https?:\/\//.test(x)).slice(0, 8),
      active: p.active !== false,
      stock: p.stock === null || p.stock === '' || p.stock === undefined ? null : Math.max(0, Math.floor(Number(p.stock) || 0)),
      lead_time: s(p.lead_time, 60),
      max_qty: Math.min(999, Math.max(1, Math.floor(Number(p.max_qty) || 50))),
      variants: (Array.isArray(p.variants) ? p.variants : []).slice(0, 4).map((v) => ({
        name: s(v.name, 40) || 'Keuze',
        values: (Array.isArray(v.values) ? v.values : []).slice(0, 30).map((x) => ({ label: s(x.label, 40), extra: n2(x.extra) })).filter((x) => x.label),
      })).filter((v) => v.values.length),
      fields: (Array.isArray(p.fields) ? p.fields : []).slice(0, 8).map((f, j) => {
        let id = s(f.id, 30).toLowerCase().replace(/[^a-z0-9_]/g, '') || `veld${j + 1}`;
        while (fieldIds.has(id)) id += 'x';
        fieldIds.add(id);
        return {
          id,
          label: s(f.label, 60) || 'Personalisatie',
          type: ['text', 'textarea', 'image'].includes(f.type) ? f.type : 'text',
          required: !!f.required,
          max: Math.min(500, Math.max(1, Math.floor(Number(f.max) || 40))),
          extra: n2(f.extra),
          help: s(f.help, 160),
        };
      }),
    };
  });
  const categories = [...new Set([...(Array.isArray(input.categories) ? input.categories.map((c) => s(c, 40)).filter(Boolean) : []), ...products.map((p) => p.category).filter(Boolean)])];
  return { categories, products };
}

export async function getCatalog(env) {
  const raw = await env.ORDERS.get('catalog');
  return raw ? JSON.parse(raw) : cleanCatalog(SEED);
}

export async function saveCatalog(env, input) {
  const cat = cleanCatalog(input);
  await env.ORDERS.put('catalog', JSON.stringify(cat));
  return cat;
}

/** Publieke versie: alleen actieve producten. */
export async function publicCatalog(env) {
  const cat = await getCatalog(env);
  const products = cat.products.filter((p) => p.active).map((p) => ({ ...p, sold_out: p.stock !== null && p.stock <= 0 }));
  return { categories: cat.categories.filter((c) => products.some((p) => p.category === c)), products };
}

/**
 * Prijst één winkelmandregel. Gooit Error met een leesbare boodschap bij fouten.
 * item = { slug, qty, variants: {Maat: "M"}, fields: {front: "Tekst", logo: {key, name}} }
 * hasFile(key) -> bool  (controle of een geüpload bestand bestaat)
 */
export async function priceLine(cat, item, hasFile) {
  const p = cat.products.find((x) => x.slug === (item && item.slug) && x.active);
  if (!p) throw new Error('Een product in je winkelmand bestaat niet meer');
  const qty = Math.floor(Number(item.qty));
  if (!(qty >= 1 && qty <= p.max_qty)) throw new Error(`${p.title}: kies een aantal tussen 1 en ${p.max_qty}`);
  if (p.stock !== null && qty > p.stock) throw new Error(p.stock > 0 ? `${p.title}: nog ${p.stock} op voorraad` : `${p.title} is uitverkocht`);
  let unit = p.price;
  const chosen = [];
  for (const v of p.variants) {
    const label = item.variants && item.variants[v.name];
    const val = v.values.find((x) => x.label === label);
    if (!val) throw new Error(`${p.title}: kies een ${v.name.toLowerCase()}`);
    unit += val.extra;
    chosen.push({ name: v.name, value: val.label });
  }
  const pers = [];
  for (const f of p.fields) {
    const raw = item.fields ? item.fields[f.id] : undefined;
    if (f.type === 'image') {
      const key = raw && typeof raw.key === 'string' ? raw.key : '';
      if (!key) {
        if (f.required) throw new Error(`${p.title}: laad "${f.label}" op`);
        continue;
      }
      if (!(await hasFile(key))) throw new Error(`${p.title}: het bestand voor "${f.label}" is niet meer gevonden. Laad het opnieuw op.`);
      pers.push({ id: f.id, label: f.label, type: 'image', key, name: s(raw.name, 200) });
    } else {
      const text = typeof raw === 'string' ? raw.trim().replace(/\s+/g, f.type === 'textarea' ? ' ' : ' ') : '';
      if (!text) {
        if (f.required) throw new Error(`${p.title}: vul "${f.label}" in`);
        continue;
      }
      if (text.length > f.max) throw new Error(`${p.title}: "${f.label}" mag maximaal ${f.max} tekens hebben`);
      pers.push({ id: f.id, label: f.label, type: f.type, value: text });
    }
    unit += f.extra;
  }
  unit = Math.round(unit * 100) / 100;
  return {
    slug: p.slug,
    title: p.title,
    amount: qty,
    unit_incl: unit,
    incl: Math.round(unit * qty * 100) / 100,
    variants: chosen,
    personalization: pers,
    summary: [...chosen.map((c) => `${c.name}: ${c.value}`), ...pers.map((x) => (x.type === 'image' ? `${x.label}: bestand ${x.name}` : `${x.label}: "${x.value}"`))].join(' · ').slice(0, 500),
    lead_time: p.lead_time,
  };
}
