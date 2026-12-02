# Nieuwe klantwebshop maken (Shop-pakket — SP Reclamebureau)

Deze shop (Atelier Putteman) is de basis voor elke nieuwe klantwebshop. Per klant
krijg je een eigen kopie: eigen site, eigen beheerpagina, eigen Mollie-account en
facturen op naam van de klant.

## 1. Kopie maken

```bash
python3 tools/nieuwe-klant.py ../shop-<klantnaam>
```

Dit maakt de map met een in te vullen `shop.config.json`.

## 2. Instellingen invullen (`shop.config.json`)

| Veld | Wat |
|---|---|
| `name`, `tagline` | Naam en slogan van de shop (ook op facturen) |
| `domain`, `email`, `phone` | Website, contactmail, telefoon |
| `place`, `place_long`, `address` | Gemeente, gemeente voluit, volledig adres |
| `legal_name`, `vat` | Juridische naam en ondernemingsnummer (factuur) |
| `logo`, `og_image` | Pad naar het logo en de deelafbeelding (zet de bestanden in `assets/img/`) |
| `colors` | Huisstijl: `dark`, `green`, `accent`, `beige`, `light` |
| `shipping_eur`, `free_shipping_from`, `pickup` | Verzendkost, gratis vanaf, afhalen ja/nee |
| `vat_exempt` | `true` = kleine-ondernemingsregeling (geen btw) |
| `order_prefix` | 2 à 4 letters voor de bestelnummers, bv. `BJ` |
| `worker_name` | Naam van de backend, bv. `jansens-shop-api` |
| `orders_kv_id` | Na stap 4 invullen |
| `invoices_kv_id` | Leeg laten (alleen voor een gedeelde factuurreeks met een andere shop van dezelfde onderneming) |
| `mail_from` | Afzender van de mails, na verificatie van het domein bij Resend |
| `texts` | Teksten op de homepage: `topbar`, `hero_title`, `hero_text`, `eyebrow`, `hero_card_word`, `hero_card_sub`, `marquee` (lijst), `home_title`, `home_description` |
| `replace` | Vrije vervangingen `"oude tekst": "nieuwe tekst"` voor alles wat nog niet past (bv. FAQ-teksten) |

Daarna opnieuw:

```bash
python3 tools/nieuwe-klant.py ../shop-<klantnaam>
```

Dit bouwt alle pagina's, `assets/css/theme.css` en `shop-api/wrangler.toml`.
Het script meldt of er nog ergens "Putteman" in staat.

Later iets wijzigen? Pas `shop.config.json` aan in de klantmap en voer daar
`python3 tools/build.py` uit.

## 3. Producten

De klant start met drie voorbeeldproducten (T-shirt, hoodie, mok met live ontwerper).
In de beheerpagina kan de klant ze verbergen of verwijderen, en zelf producten toevoegen:
- één per één (`+ Nieuw product`, `Dupliceren`, foto's slepen)
- of in één keer uit Excel (`Importeren uit Excel`, met het voorbeeldbestand)

## 4. Online zetten

```bash
cd ../shop-<klantnaam>
git init && git add -A && git commit -m "Webshop <klant>"
# GitHub-repo aanmaken, pushen, GitHub Pages aanzetten met het domein van de klant

cd shop-api
npm install
npx wrangler kv namespace create ORDERS        # id -> shop.config.json -> orders_kv_id
python3 ../tools/build.py                      # wrangler.toml bijwerken
npx wrangler secret put MOLLIE_API_KEY         # Mollie-account van de klant
npx wrangler secret put SIGNING_SECRET         # willekeurige lange tekst
npx wrangler secret put ADMIN_KEY              # wachtwoord beheerpagina
npx wrangler secret put RESEND_API_KEY         # mails
npx wrangler deploy
```

Beheerpagina: `https://<worker_name>.<workers_subdomain>.workers.dev/admin`

## 5. Testen

- `node test/flow.test.mjs` in `shop-api` (automatische test van de hele bestelling)
- Zet tijdelijk `PAYMENT_MODE = "test"` om een bestelling te plaatsen zonder te betalen.

## Verbeteringen doorvoeren naar klanten

Verbeteringen maak je in de basis (deze repo). Kopieer daarna `assets/js`, `assets/css`
(behalve `theme.css`), `shop-api/src` en `tools` naar de klantmap, en voer
`python3 tools/build.py` uit.
