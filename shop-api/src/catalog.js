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
  categories: ['Textiel', 'Cadeaus', 'Kerst – verlicht', 'Kerst – sfeerlichtjes', 'Dendermonde & regio', 'Wanddecoratie'],
  products: [
    {
      slug: 't-shirt-eigen-tekst',
      title: 'T-shirt met eigen tekst',
      category: 'Textiel',
      short: 'Zacht katoenen T-shirt, bedrukt met jouw tekst, naam of logo.',
      description: 'Kies maat en kleur, typ je tekst en wij zorgen voor een strakke bedrukking die wasbestendig is. Wil je liever je eigen logo of foto? Laad het op, wij maken het drukklaar.',
      price: 19.95,
      images: ['assets/img/shop/tshirt-mockup.jpg', 'assets/img/shop/tshirt.jpg', 'assets/img/shop/textiel.jpg'],
      active: true, stock: null, lead_time: '5 à 7 werkdagen', max_qty: 50,
      variants: [
        { name: 'Maat', values: sizes(2) },
        { name: 'Kleur', values: colors(['Naturel', 'Wit', 'Zwart', 'Olijfgroen']) },
      ],
      designer: {
        template: 'tshirt', color_variant: 'Kleur', require_any: true,
        colors: { Naturel: '#e8e0cc', Wit: '#f7f6f2', Zwart: '#1d1d1b', Olijfgroen: '#4e513f' },
        sides: [
          { id: 'front', label: 'Voorkant', text_field: 'front', image_field: 'logo' },
          { id: 'back', label: 'Achterkant', text_field: 'back', image_field: 'back_logo', extra: 5 },
        ],
      },
      fields: [
        { id: 'front', label: 'Tekst voorkant', type: 'text', required: false, max: 40, extra: 0, help: 'Bijvoorbeeld een naam of korte slogan.' },
        { id: 'back', label: 'Tekst achterkant', type: 'text', required: false, max: 40, extra: 0, help: '' },
        { id: 'back_logo', label: 'Logo of foto achterkant', type: 'image', required: false, extra: 0, help: '' },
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
      images: ['assets/img/shop/hoodie-mockup.jpg', 'assets/img/shop/hoodie.jpg'],
      active: true, stock: null, lead_time: '5 à 7 werkdagen', max_qty: 50,
      variants: [
        { name: 'Maat', values: sizes(3) },
        { name: 'Kleur', values: colors(['Olijfgroen', 'Zwart', 'Navy', 'Grijs']) },
      ],
      designer: {
        template: 'hoodie', color_variant: 'Kleur', require_any: true,
        colors: { Olijfgroen: '#3f4433', Zwart: '#1d1d1b', Navy: '#1f2a44', Grijs: '#8c8f93' },
        sides: [
          { id: 'front', label: 'Borst', text_field: 'front', image_field: 'logo' },
          { id: 'back', label: 'Rug', text_field: 'back', image_field: 'back_logo', extra: 6 },
        ],
      },
      fields: [
        { id: 'front', label: 'Tekst op de borst', type: 'text', required: false, max: 30, extra: 0, help: '' },
        { id: 'logo', label: 'Logo of foto', type: 'image', required: false, extra: 0, help: '' },
        { id: 'back', label: 'Tekst op de rug', type: 'text', required: false, max: 30, extra: 0, help: '' },
        { id: 'back_logo', label: 'Logo of foto op de rug', type: 'image', required: false, extra: 0, help: '' },
      ],
    },
    {
      slug: 'mok-met-foto',
      title: 'Mok met foto',
      category: 'Cadeaus',
      short: 'Witte keramische mok met jouw foto en tekst.',
      description: 'Een persoonlijk cadeau dat elke dag gebruikt wordt. Vaatwasserbestendig bedrukt.',
      price: 14.95,
      images: ['assets/img/shop/mok-mockup.jpg', 'assets/img/shop/mok.jpg'],
      active: true, stock: null, lead_time: '3 à 5 werkdagen', max_qty: 50,
      variants: [],
      designer: {
        template: 'mok', color_variant: null, require_any: true,
        colors: { _: '#f7f6f2' },
        sides: [{ id: 'front', label: 'Mok', text_field: 'text', image_field: 'photo' }],
      },
      fields: [
        { id: 'photo', label: 'Jouw foto', type: 'image', required: true, extra: 0, help: 'JPG of PNG, zo scherp mogelijk.' },
        { id: 'text', label: 'Tekst op de mok', type: 'text', required: false, max: 30, extra: 0, help: '' },
      ],
    },
 
    {"slug": "kerstbal-hanger-led", "title": "Houten kerstbal-hanger met ledlicht", "category": "Kerst – verlicht", "short": "Verlichte houten kerstbal om in de boom te hangen.", "description": "Houten hanger met een winters tafereel in 3D, verlicht met warme ledjes (op batterij). Kies je motief: sneeuwman, kerstman of rendier. Geleverd in een geschenkdoosje.", "price": 9.95, "images": ["assets/img/shop/kerstbal-hanger-led.jpg"], "active": true, "stock": null, "lead_time": "2 à 3 werkdagen", "max_qty": 20, "variants": [{"name": "Motief", "values": [{"label": "Sneeuwman", "extra": 0}, {"label": "Kerstman", "extra": 0}, {"label": "Rendier", "extra": 0}]}], "fields": []},
    {"slug": "kerstfiguur-led", "title": "Kerstman of sneeuwman met ledlicht", "category": "Kerst – verlicht", "short": "Vrolijke houten staande figuur met verlichte schaatsscène.", "description": "Staande houten kerstfiguur met een verlicht tafereel in de buik, op een houten voet. Werkt op batterijen. Kies kerstman of sneeuwman.", "price": 24.95, "images": ["assets/img/shop/kerstfiguur-led.jpg"], "active": true, "stock": null, "lead_time": "2 à 3 werkdagen", "max_qty": 20, "variants": [{"name": "Figuur", "values": [{"label": "Kerstman", "extra": 0}, {"label": "Sneeuwman", "extra": 0}]}], "fields": []},
    {"slug": "lichtboog-winterdorp-zwart", "title": "Lichtboog winterdorp (zwart metaal)", "category": "Kerst – verlicht", "short": "Sfeervolle lichtboog met een winterdorp in silhouet.", "description": "Zwart metalen lichtboog met huisjes, lantaarns en dennenbomen. De ledverlichting achter het silhouet geeft een warme gloed. Werkt op batterijen.", "price": 39.95, "images": ["assets/img/shop/lichtboog-winterdorp-zwart.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "lichtboog-winterlandschap-hout", "title": "Houten lichtboog winterlandschap", "category": "Kerst – verlicht", "short": "Gelaagde houten lichtboog met huisje, figuurtjes en ledverlichting.", "description": "Klassieke lichtboog in hout met meerdere lagen: besneeuwde bomen, een vakwerkhuisje, wandelaars en hondjes. Met warme ledjes. Werkt op batterijen.", "price": 44.95, "images": ["assets/img/shop/lichtboog-winterlandschap-hout.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "maanlamp-kerstman-rendieren", "title": "Maanlamp kerstman met rendieren", "category": "Kerst – verlicht", "short": "Silhouet van een maan met de arrenslee boven een besneeuwd dorp.", "description": "Zwart silhouet in de vorm van een maan, met de kerstman en zijn rendieren boven een dorpje. Verlicht van achteren, op een houten voet.", "price": 34.95, "images": ["assets/img/shop/maanlamp-kerstman-rendieren.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "lamp-merry-christmas-kerstman-kat", "title": "Sfeerlamp Merry Christmas – kerstman met kat", "category": "Kerst – verlicht", "short": "Verlicht silhouet van de kerstman die speelt met een kat.", "description": "Zwart silhouet met de tekst Merry Christmas, verlicht van achteren, op een houten voet.", "price": 29.95, "images": ["assets/img/shop/lamp-merry-christmas-kerstman-kat.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "lamp-merry-christmas-kerstman-rendier", "title": "Sfeerlamp Merry Christmas – kerstman met rendier", "category": "Kerst – verlicht", "short": "Verlicht silhouet van de kerstman met zijn rendier.", "description": "Zwart silhouet met de tekst Merry Christmas, verlicht van achteren, op een houten voet.", "price": 29.95, "images": ["assets/img/shop/lamp-merry-christmas-kerstman-rendier.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "kerst-in-de-hemel-lichtje", "title": "Herdenkingslichtje \"Kerst in de hemel\"", "category": "Kerst – sfeerlichtjes", "short": "Houten kerstboom met gedicht, kabouter op slee en waxinelichtje.", "description": "Een warm gebaar voor wie iemand mist met kerst. Gegraveerde houten kerstboom met het gedicht \"Kerst in de hemel\", een kabouter op een slee en een waxinelichthouder.", "price": 24.95, "images": ["assets/img/shop/kerst-in-de-hemel-lichtje.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "kerst-lichtje-kabouters", "title": "Kerstlichtje met twee kabouters", "category": "Kerst – sfeerlichtjes", "short": "Gegraveerde kerstboom met twee kabouters in een schommelstoel.", "description": "Houten kerstboom met gegraveerde kersttekst, twee kabouters in een schommelstoel en een waxinelichthouder in glas.", "price": 29.95, "images": ["assets/img/shop/kerst-lichtje-kabouters.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "ros-beiaard-figuur", "title": "Ros Beiaard op voet (zwart metaal)", "category": "Dendermonde & regio", "short": "Het Ros Beiaard met de vier Heemskinderen als staand silhouet.", "description": "Zwart metalen silhouet van het Ros Beiaard op een metalen voet. Een mooi stukje Dendermonde voor op de kast.", "price": 34.95, "images": ["assets/img/shop/ros-beiaard-figuur.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "skyline-dendermonde", "title": "Skyline I ♥ Dendermonde", "category": "Dendermonde & regio", "short": "Metalen skyline van Dendermonde met het Ros Beiaard en de reuzen.", "description": "Zwart metalen skyline in een houten blok met gegraveerde tekst \"I ♥ Dendermonde\".", "price": 29.95, "images": ["assets/img/shop/skyline-dendermonde.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "skyline-aaghem", "title": "Skyline I love Aaghem", "category": "Dendermonde & regio", "short": "Metalen skyline van Aaigem op een gegraveerde houten voet.", "description": "Zwart metalen skyline in een houten blok met gegraveerde tekst \"I love Aaghem\".", "price": 24.95, "images": ["assets/img/shop/skyline-aaghem.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "skyline-buggenhout", "title": "Skyline I ♥ Buggenhout", "category": "Dendermonde & regio", "short": "Metalen skyline van Buggenhout op een gegraveerde houten voet.", "description": "Zwart metalen skyline in een houten blok met gegraveerde tekst \"I ♥ Buggenhout\".", "price": 24.95, "images": ["assets/img/shop/skyline-buggenhout.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "skyline-grembergen", "title": "Skyline I love Grembergen", "category": "Dendermonde & regio", "short": "Metalen skyline van Grembergen op een gegraveerde houten voet.", "description": "Zwart metalen skyline in een houten blok met gegraveerde tekst \"I Love Grembergen\".", "price": 24.95, "images": ["assets/img/shop/skyline-grembergen.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
    {"slug": "prints-historische-krijgers", "title": "Set van 3 prints – historische krijgers", "category": "Wanddecoratie", "short": "Drie geïllustreerde prints van krijgers uit verschillende tijden.", "description": "Set van drie kunstprints met geïllustreerde krijgers. Mooi als reeks aan de muur.", "price": 39.95, "images": ["assets/img/shop/prints-historische-krijgers.jpg"], "active": true, "stock": null, "lead_time": "3 à 5 werkdagen", "max_qty": 20, "variants": [], "fields": []},
  ],
};

const SLUG = /^[a-z0-9-]{2,60}$/;
export const TEMPLATES = ['tshirt', 'hoodie', 'mok', 'draagtas', 'pet'];
export const FONTS = ['Inter', 'Playfair Display', 'Bebas Neue', 'Pacifico', 'Caveat'];
const HEX = /^#[0-9a-f]{6}$/i;

function cleanDesigner(d, fields, variants) {
  if (!d || !TEMPLATES.includes(d.template)) return null;
  const ids = new Set(fields.map((f) => f.id));
  const kind = (id) => (fields.find((f) => f.id === id) || {}).type;
  const colors = {};
  for (const [k, v] of Object.entries(d.colors || {}).slice(0, 30)) {
    const parts = String(v).split('|').map((x) => x.trim());
    if (parts.every((x) => HEX.test(x))) colors[String(k).slice(0, 40)] = parts.slice(0, 2).join('|');
  }
  const cv = typeof d.color_variant === 'string' && variants.some((v) => v.name === d.color_variant) ? d.color_variant : null;
  const sides = (Array.isArray(d.sides) ? d.sides : []).slice(0, 4).map((x, i) => ({
    id: s(x.id, 20).toLowerCase().replace(/[^a-z0-9_]/g, '') || `kant${i + 1}`,
    label: s(x.label, 30) || 'Ontwerp',
    text_field: ids.has(x.text_field) && kind(x.text_field) !== 'image' ? x.text_field : null,
    image_field: ids.has(x.image_field) && kind(x.image_field) === 'image' ? x.image_field : null,
    extra: n2(x.extra),
  })).filter((x) => x.text_field || x.image_field);
  if (!sides.length) return null;
  return { template: d.template, color_variant: cv, colors, require_any: !!d.require_any, sides };
}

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
      fields: cleanFields(p.fields, fieldIds),
    };
  }).map((p, i) => ({ ...p, designer: cleanDesigner(input.products[i].designer, p.fields, p.variants) }));
  const categories = [...new Set([...(Array.isArray(input.categories) ? input.categories.map((c) => s(c, 40)).filter(Boolean) : []), ...products.map((p) => p.category).filter(Boolean)])];
  return { categories, products };
}

function cleanFields(list, fieldIds) {
  return (Array.isArray(list) ? list : []).slice(0, 8).map((f, j) => {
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
  });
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
export async function priceLine(cat, itemIn, hasFile) {
  let item = itemIn;
  const p = cat.products.find((x) => x.slug === (item && item.slug) && x.active);
  if (!p) throw new Error('Een product in je winkelmand bestaat niet meer');
  const qty = Math.floor(Number(item.qty));
  if (!(qty >= 1 && qty <= p.max_qty)) throw new Error(`${p.title}: kies een aantal tussen 1 en ${p.max_qty}`);
  if (p.stock !== null && qty > p.stock) throw new Error(p.stock > 0 ? `${p.title}: nog ${p.stock} op voorraad` : `${p.title} is uitverkocht`);
  // Live ontwerp: de velden volgen uit het ontwerp (de browser kan ze niet los vervalsen)
  let design = null, proof = null;
  if (p.designer && item.design && typeof item.design === 'object') {
    design = { sides: {} };
    const fields = { ...(item.fields || {}) };
    const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
    const cmOk = (a) => Array.isArray(a) && a.length === 2 && a.every((v) => Number.isFinite(v) && v > 0 && v < 200);
    for (const side of p.designer.sides) {
      const src = item.design.sides && item.design.sides[side.id];
      const out = {};
      if (side.text_field) delete fields[side.text_field];
      if (side.image_field) delete fields[side.image_field];
      const t = src && src.text;
      if (side.text_field && t && typeof t.value === 'string' && t.value.trim()) {
        out.text = {
          value: t.value.trim().replace(/\s+/g, ' '),
          font: FONTS.includes(t.font) ? t.font : FONTS[0],
          color: HEX.test(t.color) ? t.color.toLowerCase() : '#111111',
          size: num(t.size, 0.03, 0.5), x: num(t.x, 0, 1), y: num(t.y, 0, 1),
          ...(cmOk(t.cm) ? { cm: t.cm.map((v) => Math.round(v * 10) / 10) } : {}),
        };
        fields[side.text_field] = out.text.value;
      }
      const im = src && src.image;
      if (side.image_field && im && typeof im.key === 'string' && im.key) {
        out.image = { key: im.key, name: s(im.name, 200), x: num(im.x, 0, 1), y: num(im.y, 0, 1), scale: num(im.scale, 0.1, 1), ...(cmOk(im.cm) ? { cm: im.cm.map((v) => Math.round(v * 10) / 10) } : {}) };
        fields[side.image_field] = { key: im.key, name: out.image.name };
      }
      if (out.text || out.image) design.sides[side.id] = out;
    }
    if (p.designer.require_any && !Object.keys(design.sides).length) throw new Error(`${p.title}: voeg een tekst of afbeelding toe aan je ontwerp`);
    item = { ...item, fields };
    const pk = item.proof && typeof item.proof.key === 'string' ? item.proof.key : '';
    if (pk && /\.png$/.test(pk) && (await hasFile(pk))) proof = { key: pk };
  }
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
  if (p.designer) for (const sd of p.designer.sides) {
    if (sd.extra && pers.some((x) => x.id === sd.text_field || x.id === sd.image_field)) unit += sd.extra;
  }
  if (p.designer && p.designer.require_any && !pers.length) throw new Error(`${p.title}: voeg een tekst of afbeelding toe aan je ontwerp`);
  unit = Math.round(unit * 100) / 100;
  return {
    slug: p.slug,
    title: p.title,
    amount: qty,
    unit_incl: unit,
    incl: Math.round(unit * qty * 100) / 100,
    variants: chosen,
    personalization: pers,
    ...(design ? { design } : {}),
    ...(proof ? { proof } : {}),
    summary: [
      ...chosen.map((c) => `${c.name}: ${c.value}`),
      ...pers.map((x) => (x.type === 'image' ? `${x.label}: bestand ${x.name}` : `${x.label}: "${x.value}"`)),
      ...(design && p.designer ? p.designer.sides.flatMap((sd) => {
        const x = design.sides[sd.id], cmTxt = (a) => `${String(a[0]).replace('.', ',')} × ${String(a[1]).replace('.', ',')} cm`, out = [];
        if (x && x.image && x.image.cm) out.push(`${sd.label}: afbeelding ${cmTxt(x.image.cm)}`);
        if (x && x.text && x.text.cm) out.push(`${sd.label}: tekst ${cmTxt(x.text.cm)}`);
        return out;
      }) : []),
    ].join(' · ').slice(0, 700),
    lead_time: p.lead_time,
  };
}
