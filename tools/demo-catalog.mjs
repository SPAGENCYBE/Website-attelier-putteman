// Maakt assets/js/demo-catalog.js (catalogus voor de testversie zonder backend) uit de SEED-catalogus.
import { SEED, cleanCatalog } from '../shop-api/src/catalog.js';
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../assets/js/demo-catalog.js', import.meta.url);
const old = readFileSync(f, 'utf8').replace(/^[\s\S]*?window\.AP_DEMO_CATALOG = /, '').replace(/;\s*$/, '');
const settings = JSON.parse(old).settings;
const c = cleanCatalog(SEED);
const out = { categories: c.categories, products: c.products.filter((p) => p.active).map((p) => ({ ...p, sold_out: p.stock !== null && p.stock <= 0 })), settings };
writeFileSync(f, '// Testmodus: catalogus zolang de webshop-backend nog niet online staat (automatisch gegenereerd)\nwindow.AP_DEMO_CATALOG = ' + JSON.stringify(out) + ';\n');
console.log('demo-catalog.js:', out.products.length, 'producten');
