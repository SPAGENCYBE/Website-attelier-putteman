#!/usr/bin/env python3
"""Maakt een nieuwe klantwebshop op basis van deze shop.

Stap 1:  python3 tools/nieuwe-klant.py ../shop-bakkerij-jansens
         -> maakt de map met een in te vullen shop.config.json
Stap 2:  vul shop.config.json in (naam, domein, gegevens, kleuren, logo)
Stap 3:  python3 tools/nieuwe-klant.py ../shop-bakkerij-jansens
         -> bouwt alle pagina's en de backend-instellingen voor die klant

Zie HANDLEIDING-NIEUWE-KLANT.md voor het online zetten.
"""
import json, pathlib, re, shutil, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE.parent
SKIP = {".git", "node_modules", ".wrangler", "__pycache__", ".dev.vars"}

BLANCO = {
    "_uitleg": "Vul alles in en voer daarna opnieuw uit: python3 tools/nieuwe-klant.py <deze map>",
    "name": "Naam van de shop",
    "tagline": "korte slogan",
    "domain": "www.voorbeeld.be",
    "email": "info@voorbeeld.be",
    "phone": "",
    "place": "Gemeente",
    "place_long": "Gemeente",
    "address": "Straat 1, 1000 Gemeente",
    "legal_name": "Juridische naam BV",
    "vat": "BE 0000.000.000",
    "logo": "assets/img/logo.png",
    "og_image": "assets/img/shop/tshirt-mockup.jpg",
    "colors": {"dark": "#1f2a37", "green": "#2f3e4e", "accent": "#f59e0b", "beige": "#e5e7eb", "light": "#ffffff"},
    "shipping_eur": 6.95,
    "free_shipping_from": 60,
    "pickup": False,
    "vat_exempt": False,
    "order_prefix": "WS",
    "worker_name": "naam-shop-api",
    "workers_subdomain": "spreclamebureau",
    "orders_kv_id": "VUL_IN_NA_AANMAKEN",
    "invoices_kv_id": "",
    "mail_from": "",
    "bank_iban": "",
    "bank_bic": "",
    "texts": {
        "topbar": "Gratis verzending vanaf € 60",
        "home_title": "Webshop",
        "home_description": "Bestel online bij ...",
        "eyebrow": "Webshop",
        "hero_title": "Titel op de homepage.",
        "hero_text": "Eén zin over de shop.",
        "hero_card_word": "NAAM",
        "hero_card_sub": "SLOGAN",
        "marquee": ["Product 1", "Product 2", "Product 3"],
    },
    "replace": {},
}


def copy_template(dst):
    def ignore(d, names):
        return [n for n in names if n in SKIP]
    shutil.copytree(SRC, dst, ignore=ignore, dirs_exist_ok=True)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    dst = pathlib.Path(sys.argv[1]).resolve()
    cfg_path = dst / "shop.config.json"
    if dst == SRC:
        sys.exit("Kies een andere map dan deze shop zelf.")

    if not cfg_path.exists():
        copy_template(dst)
        cfg_path.write_text(json.dumps(BLANCO, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Map aangemaakt: {dst}\nVul nu {cfg_path} in en voer dit script opnieuw uit.")
        return

    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    leeg = [k for k in ("name", "domain", "email", "worker_name") if not cfg.get(k) or cfg[k] == BLANCO.get(k)]
    if leeg:
        sys.exit("Nog niet ingevuld in shop.config.json: " + ", ".join(leeg))
    if not re.fullmatch(r"[a-z0-9-]{3,60}", cfg["worker_name"]):
        sys.exit("worker_name: alleen kleine letters, cijfers en -")
    if not (dst / cfg.get("logo", "")).exists():
        print(f"Let op: logo {cfg.get('logo')} bestaat nog niet in {dst}. Zet het bestand daar en bouw opnieuw.")

    # bouwen met de scripts in de klantmap zelf (zodat die map op zichzelf staat)
    subprocess.run([sys.executable, str(dst / "tools/build.py")], check=True, cwd=dst)
    rest = sorted({str(p.relative_to(dst)) for p in dst.glob("*.html") if "Putteman" in p.read_text(encoding="utf-8")})
    if rest:
        print("Controleer nog (bevat 'Putteman'):", ", ".join(rest))
    print(f"""
Klaar. Volgende stappen (zie HANDLEIDING-NIEUWE-KLANT.md):
  1. cd "{dst}" && git init && maak een GitHub-repo + GitHub Pages met domein {cfg['domain']}
  2. cd shop-api && npx wrangler kv namespace create ORDERS  -> id in shop.config.json (orders_kv_id), opnieuw bouwen
  3. npx wrangler secret put MOLLIE_API_KEY / SIGNING_SECRET / ADMIN_KEY / RESEND_API_KEY
  4. npx wrangler deploy
  5. Beheer: https://{cfg['worker_name']}.{cfg['workers_subdomain']}.workers.dev/admin""")


if __name__ == "__main__":
    main()
