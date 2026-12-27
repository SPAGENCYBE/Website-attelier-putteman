"""Gedeelde instellingen voor de webshop-basis (SP Reclamebureau — Shop-pakket).

Alle klantgegevens staan in shop.config.json in de hoofdmap. De pagina's en de
backend-instellingen worden daaruit opgebouwd. De basis is gemaakt voor Atelier
Putteman: de teksten daarvan worden automatisch vervangen door die van de klant.
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent

# Waarden zoals ze in de sjablonen staan (= Atelier Putteman, de eerste klant)
TEMPLATE = {
    "name": "Atelier Putteman",
    "domain": "www.atelier-putteman.be",
    "email": "info@atelier-putteman.be",
    "phone": "0475 76 11 59",
    "place": "Wieze",
    "place_long": "Wieze (Lebbeke)",
    "address": "Rooien 75, 9280 Wieze",
    "legal_name": "CS Group CommV",
    "vat": "BE 1045.487.873",
    "logo": "assets/img/logo-atelier-putteman.png",
    "og_image": "assets/img/shop/tshirt-mockup.jpg",
}


# Teksten die je per klant kan aanpassen in shop.config.json -> "texts"
TEXTS = {
    "topbar": "Ontwerp het zelf • Gratis verzending vanaf € 60 • Afhalen in Wieze",
    "home_title": "Webshop voor gepersonaliseerde T-shirts, hoodies en mokken",
    "home_description": "Ontwerp zelf je T-shirt, hoodie of mok met jouw naam, tekst of logo en zie het meteen live. Met zorg gemaakt door Atelier Putteman in Wieze.",
    "eyebrow": "Gepersonaliseerde artikelen",
    "hero_title": "Uniek gemaakt, perfect afgewerkt.",
    "hero_text": "Van ontwerp tot afwerking: Atelier Putteman maakt persoonlijke artikelen.",
    "hero_card_word": "<b>PUTTEMAN</b>",
    "hero_card_sub": "KWALITEIT OP MAAT",
    "marquee": "<span>T-shirts</span><span>Hoodies</span><span>Mokken</span><span>Jouw naam</span><span>Jouw logo</span><span>Live voorbeeld</span>",
}


def load(path=None):
    p = pathlib.Path(path) if path else ROOT / "shop.config.json"
    c = json.loads(p.read_text(encoding="utf-8"))
    for k in ("name", "domain", "email"):
        if not c.get(k):
            raise SystemExit(f"shop.config.json: '{k}' ontbreekt")
    c.setdefault("place_long", c.get("place", ""))
    c.setdefault("colors", {})
    c.setdefault("texts", {})
    c.setdefault("replace", {})
    return c


def eur(n):
    return f"€ {float(n):.2f}".replace(".", ",").replace(",00", "") if float(n) == int(float(n)) else f"€ {float(n):.2f}".replace(".", ",")


def replacements(c):
    """Tekstvervangingen sjabloon -> klant (langste eerst, in één doorgang)."""
    rep = {}
    t = TEMPLATE
    bare = lambda d: d.replace("www.", "")
    pairs = [
        (t["address"], c.get("address", "")),
        (t["place_long"], c.get("place_long", "")),
        (t["email"], c["email"]),
        (t["domain"], c["domain"]),
        (bare(t["domain"]), bare(c["domain"])),
        (t["logo"], c.get("logo", t["logo"])),
        (t["og_image"], c.get("og_image", t["og_image"])),
        (t["phone"], c.get("phone", "")),
        (t["legal_name"], c.get("legal_name", "")),
        (t["vat"], c.get("vat", "")),
        (t["name"], c["name"]),
        (t["place"], c.get("place", "")),
        ("€ 6,95", eur(c.get("shipping_eur", 6.95))),
        ("€ 60", eur(c.get("free_shipping_from", 60))),
    ]
    for a, b in pairs:
        if a and a != b:
            rep[a] = b
    for k, v in c.get("texts", {}).items():
        if k not in TEXTS or v in (None, ""):
            continue
        if k == "marquee" and isinstance(v, list):
            v = "".join(f"<span>{x}</span>" for x in v)
        if k == "hero_card_word":
            v = f"<b>{v}</b>"
        if TEXTS[k] != v:
            rep[TEXTS[k]] = v
    rep["PAYNOW_HINT"] = "Via overschrijving: je krijgt de gegevens meteen na je bestelling." if c.get("payment_mode") == "transfer" else "Online met Bancontact, Payconiq of kaart."
    if c.get("payment_mode") == "transfer":
        rep.update(TRANSFER_TEXTS)
    rep.update({k: v for k, v in c.get("replace", {}).items() if k})
    return rep


# Teksten als de shop (voorlopig) enkel via overschrijving werkt
TRANSFER_TEXTS = {
    "<span>Met Bancontact, Payconiq, kredietkaart of je bankapp.</span>": "<span>Via overschrijving: je krijgt de gegevens meteen na je bestelling.</span>",
    "<p>Veilig online via Mollie: Bancontact, Payconiq, Visa, Mastercard en de apps van KBC en Belfius.</p>": "<p>Via overschrijving. Na je bestelling zie je meteen het rekeningnummer en de gestructureerde mededeling, en je krijgt ze ook per mail. We starten zodra je betaling binnen is.</p>",
    "dan betaal je veilig via Mollie.": "daarna krijg je de gegevens voor je overschrijving.",
    '<button class="btn pay-btn" id="pay" type="submit">Betalen</button>': '<button class="btn pay-btn" id="pay" type="submit">Bestelling plaatsen</button>',
    '<div class="pay-logos"><span>Bancontact</span><span>Payconiq</span><span>Visa / Mastercard</span><span>Apple Pay</span><span>Google Pay</span></div>': '<div class="pay-logos"><span>Betalen via overschrijving</span></div>',
    "`Betalen · ${S.eur(t.total_incl)}`": "`Bestelling plaatsen · ${S.eur(t.total_incl)}`",
}


def apply(text, rep):
    if not rep:
        return text
    rx = re.compile("|".join(re.escape(k) for k in sorted(rep, key=len, reverse=True)))
    return rx.sub(lambda m: rep[m.group(0)], text)


def theme_css(c):
    col = c.get("colors", {})
    m = {"dark": "--dark", "green": "--green", "accent": "--orange", "beige": "--beige", "light": "--white"}
    lines = [f"  {v}: {col[k]};" for k, v in m.items() if col.get(k)]
    return "/* Automatisch gemaakt uit shop.config.json — huisstijlkleuren van deze shop */\n:root {\n" + "\n".join(lines) + "\n}\n"


def site_url(c):
    return "https://" + c["domain"].replace("https://", "").rstrip("/")


def worker_url(c):
    return f"https://{c['worker_name']}.{c['workers_subdomain']}.workers.dev"


def wrangler_toml(c):
    d = c["domain"].replace("https://", "").rstrip("/")
    bare = d.replace("www.", "")
    q = lambda s: json.dumps(str(s), ensure_ascii=False)
    pickup = f"Afhalen in {c.get('place', '')} (na afspraak)" if c.get("pickup") else ""
    contact = " of ".join(x for x in [c.get("email"), c.get("phone")] if x)
    inv = c.get("invoices_kv_id") or ""
    return f'''# Automatisch gemaakt uit shop.config.json (python3 tools/build.py). Pas daar aan, niet hier.
name = {q(c["worker_name"])}
main = "src/index.js"
compatibility_date = "2026-11-01"

[vars]
SHOP_NAME = {q(c["name"])}
SHOP_TAGLINE = {q(c.get("tagline", ""))}
THEME_DARK = {q(c.get("colors", {}).get("dark", "#393a2e"))}
THEME_ACCENT = {q(c.get("colors", {}).get("accent", "#ffa239"))}
ORDER_PREFIX = {q(c.get("order_prefix", "WS"))}
SITE_URL = {q("https://" + d)}
{"ASSET_BASE = " + q(c["asset_base"]) + "   # foto's in de beheerpagina (tot de site live staat)" + chr(10) if c.get("asset_base") else ""}WORKER_URL = {q(worker_url(c))}
ALLOWED_ORIGINS = {q(f"https://{d},https://{bare}")}
PAYMENT_MODE = {q(c.get("payment_mode", "mollie"))}          # "mollie", "transfer" (overschrijving) of "test" (niets betalen)
PRICE_REQUEST = {q("1" if c.get("price_request") else "0")}   # "1" = prijzen verborgen: klanten sturen een aanvraag, jij bevestigt de prijs + betaallink
SHIPPING_EUR = {q(c.get("shipping_eur", 6.95))}
FREE_SHIPPING_FROM = {q(c.get("free_shipping_from", 0))}
PICKUP_LABEL = {q(pickup)}   # leeg = geen afhaaloptie
{"PICKUP2_LABEL = " + q("Afhalen in " + c["pickup_extra"] + " (na afspraak)") + chr(10) if c.get("pickup") and c.get("pickup_extra") else ""}PICKUP_INFO = {q("Laat even weten wanneer je langskomt via " + contact + "." if pickup else "")}
VAT_EXEMPT = {q("1" if c.get("vat_exempt") else "0")}
OWNER_EMAIL = {q(c["email"])}
MAIL_FROM = {q(c.get("mail_from") or c["name"] + " <shop@" + bare + ">")}
BANK_NAME = {q(c.get("legal_name") or c["name"])}
{"BANK_IBAN = " + q(c["bank_iban"]) + chr(10) if c.get("bank_iban") else ""}{"BANK_BIC = " + q(c["bank_bic"]) + chr(10) if c.get("bank_bic") else ""}SELLER_NAME = {q(c["name"])}
SELLER_LEGAL = {q(c.get("legal_name", ""))}
SELLER_ADDRESS = {q(c.get("address", ""))}
SELLER_VAT = {q(c.get("vat", ""))}
{"SELLER_IBAN = " + q(c["bank_iban"]) + chr(10) if c.get("bank_iban") else ""}SELLER_EMAIL = {q(c["email"])}

# Geheimen (niet hier invullen):  npx wrangler secret put <NAAM>
#   MOLLIE_API_KEY   test_... of live_...  (Mollie-account van de klant)
#   SIGNING_SECRET   willekeurige lange tekst
#   ADMIN_KEY        wachtwoord voor /admin
#   RESEND_API_KEY   voor bevestigingsmails en inlogcodes
#   BANK_IBAN        rekeningnummer voor overschrijvingen (als het niet in shop.config.json staat)
#   BANK_BIC         BIC van die rekening

[[kv_namespaces]]
binding = "ORDERS"
id = {q(c.get("orders_kv_id") or "VUL_IN_NA_AANMAKEN")}
''' + (f'''
# Gedeelde factuurteller (bv. met andere shops van dezelfde onderneming)
[[kv_namespaces]]
binding = "INVOICES"
id = {q(inv)}
''' if inv else "")
