#!/usr/bin/env python3
"""Bouwt de webshoppagina's op uit shop.config.json (gedeelde kop en voet).

Gebruik:  python3 tools/build.py                 -> pagina's in de hoofdmap van deze shop
          python3 tools/build.py <map> [API-url]  -> pagina's in een andere map (bv. om te testen)
Maakt ook assets/css/theme.css (huisstijlkleuren) en shop-api/wrangler.toml.
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import shopconfig

CFG = shopconfig.load()
REP = shopconfig.replacements(CFG)
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else shopconfig.ROOT
API = sys.argv[2] if len(sys.argv) > 2 else shopconfig.worker_url(CFG)
_write = pathlib.Path.write_text
import hashlib as _hl
_h = _hl.sha1()
for _f in sorted(list((shopconfig.ROOT / "assets/css").glob("*.css")) + list((shopconfig.ROOT / "assets/js").glob("*.js")) + [shopconfig.ROOT / "shop.config.json"]):
    _h.update(_f.read_bytes())
ASSET_V = _h.hexdigest()[:8]

def _write_cfg(self, text, *a, **k):
    if self.suffix == ".html":
        text = shopconfig.apply(text, REP)
    return _write(self, text, *a, **k)
pathlib.Path.write_text = _write_cfg

CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>'
USER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'

def head(title, desc, robots="index, follow", canonical=None):
    return f'''<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <meta name="description" content="{desc}" />
  <meta name="robots" content="{robots}">
  <meta name="theme-color" content="#393a2e">
  <meta name="ap-shop-api" content="{API}">
  <meta name="ap-price-request" content="{'1' if CFG.get('price_request') else '0'}">
  {f'<link rel="canonical" href="https://www.atelier-putteman.be/{"" if canonical == "index.html" else canonical}">' if canonical else ''}
  <link rel="icon" href="assets/icons/favicon.ico" type="image/x-icon">
  <link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="nl_BE">
  <meta property="og:site_name" content="Atelier Putteman">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="https://www.atelier-putteman.be/assets/img/shop/tshirt-mockup.jpg">
  <link rel="stylesheet" href="assets/css/fonts.css?v={ASSET_V}">
  <link rel="stylesheet" href="assets/css/style.css?v={ASSET_V}">
  <link rel="stylesheet" href="assets/css/shop.css?v={ASSET_V}">
  <link rel="stylesheet" href="assets/css/theme.css?v={ASSET_V}">
</head>
<body>
  <div class="grain"></div>
  <div class="topbar">Ontwerp het zelf • Gratis verzending vanaf € 60 • Afhalen in Wieze</div>{promo_js()}
'''

def header(active=""):
    def a(href, label, key):
        return f'<a href="{href}"{" class=\"active\" aria-current=\"page\"" if key == active else ""}>{label}</a>'
    return f'''  <header>
    <nav class="container">
      <a href="index.html" class="brand" aria-label="Atelier Putteman webshop">
        <img class="brand-logo" src="assets/img/logo-atelier-putteman.png" alt="Atelier Putteman logo">
      </a>
      <div class="menu">
        {a("index.html#producten", "Producten", "winkel")}
        {a("index.html#hoe", "Hoe werkt het", "hoe")}
        {a("index.html#vragen", "Vragen", "vragen")}
        {a("index.html#contact", "Contact", "contact")}
      </div>
      <div class="nav-tools">
        <a class="m-shop" href="index.html#producten">Producten</a>
        <a class="icon-btn" href="account.html" aria-label="Mijn account">{USER_SVG}</a>
        <button class="icon-btn" type="button" data-open-cart aria-label="Winkelmand">{CART_SVG}<span class="cart-count" hidden>0</span></button>
      </div>
    </nav>
  </header>
'''

FOOTER = '''  <footer>
    <div class="container footer-inner">
      <span>© <span id="year">2026</span> Atelier Putteman · een handelsnaam van CS Group CommV · BE 1045.487.873</span>
      <span><a href="index.html#producten">Producten</a> · <a href="algemene-voorwaarden.html">Algemene voorwaarden</a> · <a href="privacyverklaring.html">Privacy</a> · <a href="mailto:info@atelier-putteman.be">info@atelier-putteman.be</a></span>
    </div>
  </footer>
'''

def promo_js():
    p = CFG.get("promo") or {}
    if not p.get("text") or not p.get("until"):
        return ""
    import json as _j
    return ("<script>(function(){var u=%s,t=%s,d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');"
            "if(k<=u){var b=document.querySelector('.topbar');if(b){b.textContent=t;b.classList.add('promo');}}})();</script>") % (_j.dumps(p["until"]), _j.dumps(p["text"]))

def page(name, title, desc, active, body, script="", robots="index, follow"):
    html = head(title, desc, robots, name if robots.startswith("index") else None) + header(active) + body + FOOTER
    html += f'  <script src="assets/js/demo-catalog.js?v={ASSET_V}"></script>\n  <script src="assets/js/designer.js?v={ASSET_V}"></script>\n  <script src="assets/js/shop.js?v={ASSET_V}"></script>\n'
    if script:
        html += f"  <script>\n{script}\n  </script>\n"
    tok = CFG.get("cf_analytics_token")
    if tok:
        html += f"""  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{{"token": "{tok}"}}'></script>\n"""
    html += "</body>\n</html>\n"
    (ROOT / name).write_text(html, encoding="utf-8")

# ---------------------------------------------------------------- webshop (homepage)
page("index.html",
     "Atelier Putteman | Webshop voor gepersonaliseerde T-shirts, hoodies en mokken",
     "Ontwerp zelf je T-shirt, hoodie of mok met jouw naam, tekst of logo en zie het meteen live. Met zorg gemaakt door Atelier Putteman in Wieze.",
     "winkel",
     """  <main>
    <section class="hero">
      <div class="premium-line" aria-hidden="true">
        <svg viewBox="0 0 900 1200" preserveAspectRatio="none">
          <defs>
            <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#ffa239"/>
              <stop offset="50%" stop-color="#d8c9a7"/>
              <stop offset="100%" stop-color="#ffa239"/>
            </linearGradient>
          </defs>
          <path d="M455 0 C 260 180, 700 250, 430 430 S 280 720, 535 835 S 700 1040, 445 1200"/>
        </svg>
      </div>
      <div class="container hero-grid">
        <div>
          <div class="eyebrow">Gepersonaliseerde artikelen</div>
          <h1>Uniek gemaakt, perfect afgewerkt.</h1>
          <p>Van ontwerp tot afwerking: Atelier Putteman maakt persoonlijke artikelen.</p>
          <div class="hero-actions">
            <a class="btn magnetic" href="#producten">Start jouw project</a>
            <a class="btn secondary magnetic" href="#hoe">Hoe werkt het?</a>
          </div>
        </div>
        <div class="hero-card">
          <div class="mockup">
            <div class="dots" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
            <div class="mockup-title">
              <img src="assets/img/logo-atelier-putteman.png" alt="Atelier Putteman logo">
              <b>PUTTEMAN</b>
              <small>KWALITEIT OP MAAT</small>
            </div>
            <div class="mockup-bottom"><span>Gepersonaliseerde artikelen</span></div>
          </div>
        </div>
      </div>
    </section>

    <div class="marquee" aria-hidden="true"><div class="marquee-track">
      <span>T-shirts</span><span>Hoodies</span><span>Mokken</span><span>Jouw naam</span><span>Jouw logo</span><span>Live voorbeeld</span><span>Afhalen in Wieze</span>
      <span>T-shirts</span><span>Hoodies</span><span>Mokken</span><span>Jouw naam</span><span>Jouw logo</span><span>Live voorbeeld</span><span>Afhalen in Wieze</span>
    </div></div>

    <section id="producten" class="shop-section">
      <div class="container">
        <div class="shop-head">
          <div><div class="eyebrow">Webshop</div><h2 class="h2">Waar ben je naar op zoek?</h2></div>
          <label class="search-wrap"><span aria-hidden="true">⌕</span><input class="shop-search" id="search" type="search" placeholder="Zoek bv. mok, Wieze, Knaptand…" aria-label="Zoeken"></label>
        </div>
        <div class="cat-tiles" id="cats" aria-label="Categorieën"></div>
        <div id="home" aria-live="polite"><div class="product-grid"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div></div>
        <div class="browse" id="browse" hidden>
          <aside class="cat-side" id="side" aria-label="Categorieën"></aside>
          <div>
            <div class="browse-bar">
              <button type="button" class="link-btn" id="back">← Alle categorieën</button>
              <h3 id="btitle"></h3>
              <select id="sort" aria-label="Sorteren"><option value="">Aanbevolen</option><option value="pa">Prijs: laag → hoog</option><option value="pd">Prijs: hoog → laag</option><option value="n">Naam A → Z</option></select>
            </div>
            <div class="chips" id="chips" role="tablist" aria-label="Categorieën"></div>
            <div class="product-grid" id="grid"></div>
          </div>
        </div>
      </div>
    </section>

    <section id="hoe" class="section">
      <div class="container">
        <div class="eyebrow">Hoe werkt het</div>
        <h2 class="h2">In vier stappen bij jou thuis.</h2>
        <ol class="steps">
          <li><b>Kies je artikel</b><span>T-shirt, hoodie of mok, in de kleur en maat die je wil.</span></li>
          <li><b>Ontwerp het zelf</b><span>Typ je tekst, kies een lettertype en kleur, laad je logo of foto op en sleep alles op zijn plaats. Je ziet het meteen, van elke kant.</span></li>
          <li><b>Betaal veilig</b><span>Met Bancontact, Payconiq, kredietkaart of je bankapp.</span></li>
          <li><b>Wij maken het</b><span>We kijken je ontwerp na, maken je artikel met zorg en versturen het. Of je haalt het af in Wieze.</span></li>
        </ol>
      </div>
    </section>

    <section id="vragen" class="section">
      <div class="container faq-wrap">
        <div><div class="eyebrow">Vragen</div><h2 class="h2">Goed om te weten.</h2></div>
        <div class="faq">
          <details><summary>Hoe lang duurt het voor ik mijn bestelling heb?</summary><p>Mokken zijn meestal klaar in 3 à 5 werkdagen, T-shirts en hoodies in 5 à 7 werkdagen. Daarna duurt de verzending met bpost nog 1 à 2 werkdagen. Je krijgt een mail zodra je pakket vertrekt of klaarligt.</p></details>
          <details><summary>Wat kost de verzending?</summary><p>Verzenden kost € 6,95 en is gratis vanaf € 60. Afhalen in Wieze is altijd gratis, na afspraak.</p></details>
          <details><summary>Hoe kan ik betalen?</summary><p>Veilig online via Mollie: Bancontact, Payconiq, Visa, Mastercard en de apps van KBC en Belfius.</p></details>
          <details><summary>Welke bestanden kan ik opladen?</summary><p>JPG, PNG of PDF, tot 25 MB. Hoe scherper je afbeelding, hoe mooier het resultaat. Een logo met transparante achtergrond (PNG) werkt het best. Is je bestand te onscherp, dan nemen we contact met je op voor we beginnen.</p></details>
          <details><summary>Kan ik een gepersonaliseerd artikel terugsturen?</summary><p>Nee, artikelen met jouw naam, tekst, foto of logo maken we speciaal voor jou en kunnen niet geruild of teruggestuurd worden. Is er iets mis door onze fout, dan maken we het gratis opnieuw. Lees meer in de <a href="algemene-voorwaarden.html">algemene voorwaarden</a>.</p></details>
          <details><summary>Ik wil grote aantallen voor mijn club of bedrijf.</summary><p>Mail ons gerust op info@atelier-putteman.be met het aantal en wat je in gedachten hebt. Dan bezorgen we je een prijs op maat.</p></details>
          <details><summary>Ik zoek ontwerp, drukwerk of belettering.</summary><p>Daarvoor kan je terecht bij onze zusterzaak SP Reclamebureau: <a href="https://www.spreclamebureau.be" rel="noopener">www.spreclamebureau.be</a>.</p></details>
        </div>
      </div>
    </section>

    <section id="contact" class="section">
      <div class="container">
        <div class="premium-contact">
          <div class="premium-contact-copy">
            <div class="eyebrow">Contact</div>
            <h2>Vraag over je bestelling?</h2>
            <p>Mail of bel ons, we helpen je graag. Vermeld je bestelnummer als je al besteld hebt.</p>
          </div>
          <div class="premium-contact-actions">
            <a class="contact-action" href="mailto:info@atelier-putteman.be"><span class="contact-icon">✉</span><span><small>Mail ons</small><strong>info@atelier-putteman.be</strong></span></a>
            <a class="contact-action" href="tel:+32475761159"><span class="contact-icon">☎</span><span><small>Bel ons</small><strong>+32 475 76 11 59</strong></span></a>
            <div class="contact-action"><span class="contact-icon">⌂</span><span><small>Afhalen na afspraak</small><strong>Wieze (Lebbeke)</strong></span></div>
          </div>
        </div>
      </div>
    </section>
  </main>
""",
     r"""  (async () => {
    const S = window.APShop, $ = (id) => document.getElementById(id);
    const grid = $('grid'), chips = $('chips'), search = $('search'), cats = $('cats'), home = $('home'), browse = $('browse'), side = $('side');
    const DESIGN = '✦ Ontwerp het zelf';
    let cat, sel = '', q = '', sort = '';
    const inCat = (p, c) => (c === DESIGN ? !!p.designer || p.fields.length > 0 : p.category === c);
    const allCats = () => [DESIGN, ...cat.categories].filter((c) => cat.products.some((p) => inCat(p, c)));
    const count = (c) => cat.products.filter((p) => inCat(p, c)).length;
    const cover = (c) => { const ps = cat.products.filter((p) => inCat(p, c)); const p = ps.find((x) => !x.designer) || ps[0]; return c === DESIGN ? (ps.find((x) => x.designer) || p).images[0] : p.images[0]; };
    const sorted = (list) => {
      const l = [...list];
      if (sort === 'pa') l.sort((a, b) => a.price - b.price); else if (sort === 'pd') l.sort((a, b) => b.price - a.price); else if (sort === 'n') l.sort((a, b) => a.title.localeCompare(b.title, 'nl'));
      return l;
    };
    const go = (c, scroll = true) => { sel = c; q = ''; search.value = ''; try { history.replaceState(null, '', c ? '#c=' + encodeURIComponent(c) : '#producten'); } catch { /* ingesloten */ } draw(); if (scroll) (sel ? browse : $('producten')).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    const draw = () => {
      const t = q.trim().toLowerCase(), browsing = !!(sel || t);
      cats.innerHTML = allCats().map((c) => `<button type="button" class="cat-tile${c === sel ? ' on' : ''}${c === DESIGN ? ' special' : ''}" data-c="${S.esc(c)}"><img loading="lazy" src="${S.esc(S.img(cover(c)))}" alt=""><span><b>${S.esc(c)}</b><small>${count(c)} artikel${count(c) === 1 ? '' : 's'}</small></span></button>`).join('');
      cats.hidden = browsing;
      home.hidden = browsing; browse.hidden = !browsing;
      if (!browsing) {
        home.innerHTML = allCats().map((c) => {
          const all = cat.products.filter((p) => inCat(p, c)), n = all.length;
          const ps = c === DESIGN ? all : all.filter((p) => !inCat(p, DESIGN)).concat(all.filter((p) => inCat(p, DESIGN)));
          if (c !== DESIGN && n < 3) return '';
          return `<div class="shelf${c === DESIGN ? ' special' : ''}"><div class="shelf-head"><h3>${S.esc(c)}${c === DESIGN ? '<small>Kies je artikel, zet er je naam of foto op en zie het meteen</small>' : ''}</h3>${n > 4 ? `<button type="button" class="link-btn" data-c="${S.esc(c)}">Alle ${n} bekijken →</button>` : ''}</div>
            <div class="shelf-row">${ps.slice(0, 4).map(S.cardHtml).join('')}</div></div>`;
        }).join('') + (() => { const small = allCats().filter((c) => c !== DESIGN && count(c) < 3); if (!small.length) return ''; const ps = cat.products.filter((p) => small.includes(p.category)); return `<div class="shelf"><div class="shelf-head"><h3>Nog meer leuks<small>${small.map(S.esc).join(' · ')}</small></h3></div><div class="shelf-row">${ps.slice(0, 4).map(S.cardHtml).join('')}</div></div>`; })();
        return;
      }
      const list = sorted(cat.products.filter((p) => (!sel || inCat(p, sel)) && (!t || (p.title + ' ' + p.short + ' ' + p.category).toLowerCase().includes(t))));
      $('btitle').textContent = t ? `Zoekresultaten voor "${q.trim()}" (${list.length})` : `${sel} (${list.length})`;
      grid.innerHTML = list.length ? list.map(S.cardHtml).join('') : '<p class="empty">Geen artikelen gevonden. Probeer een ander woord of <button type="button" class="link-btn" data-c="">bekijk alles</button>.</p>';
      const nav = ['', ...allCats()].map((c) => `<button class="chip${c === sel && !t ? ' on' : ''}" role="tab" data-c="${S.esc(c)}">${c ? S.esc(c) : 'Alles'}<small>${c ? count(c) : cat.products.length}</small></button>`).join('');
      chips.innerHTML = nav; side.innerHTML = '<div class="side-title">Categorieën</div>' + nav;
    };
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b && $('producten').contains(b)) { e.preventDefault(); if (b.dataset.c === '' && !q) { go(''); return; } go(b.dataset.c); } });
    $('back').onclick = () => go('');
    $('sort').onchange = (e) => { sort = e.target.value; draw(); };
    search.oninput = () => { q = search.value; draw(); };
    try {
      cat = await S.catalog();
      const h = decodeURIComponent((location.hash.match(/^#c=(.+)$/) || [])[1] || '');
      sel = h && (h === DESIGN || cat.categories.includes(h)) ? h : '';
      draw();
      if (sel) $('producten').scrollIntoView();
    }
    catch { home.innerHTML = '<p class="empty">De webshop is even niet bereikbaar. Probeer het straks opnieuw of mail naar <a class="accent" href="mailto:info@atelier-putteman.be">info@atelier-putteman.be</a>.</p>'; return; }
    const p = new URLSearchParams(location.search).get('p');
    if (p) S.openProduct(p);
    if (location.hash === '#winkelmand') S.openCart();
    // zachte reveal en magnetische knoppen
    document.querySelectorAll('.magnetic').forEach((b) => {
      b.addEventListener('mousemove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.15}px, ${(e.clientY - r.top - r.height / 2) * 0.15}px)`; });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });
  })();""")

# oude adres: winkel.html stuurt door naar de homepage (met eventuele ?p=)
(ROOT / "winkel.html").write_text("""<!DOCTYPE html>
<html lang="nl"><head><meta charset="UTF-8"><title>Webshop | Atelier Putteman</title>
<meta name="robots" content="noindex, follow"><link rel="canonical" href="https://www.atelier-putteman.be/">
<meta http-equiv="refresh" content="0; url=index.html#producten">
<script>location.replace('index.html' + location.search + (location.hash || '#producten'));</script>
</head><body><p><a href="index.html#producten">Naar de webshop</a></p></body></html>
""", encoding="utf-8")

# ---------------------------------------------------------------- afrekenen
page("afrekenen.html", "Afrekenen | Atelier Putteman", "Rond je bestelling bij Atelier Putteman veilig af.", "winkel",
     '''  <main class="page-wrap">
    <div class="container">
      <h1>Afrekenen<span class="accent">.</span></h1>
      <p class="lead">Nog even je gegevens, dan betaal je veilig via Mollie.</p>
      <div id="empty" class="panel" hidden><p>Je winkelmand is leeg.</p><p style="margin-top:14px"><a class="btn" href="index.html#producten">Naar de webshop</a></p></div>
      <form class="co-grid" id="co" novalidate hidden>
        <div>
          <div class="login-hint" id="loginHint">Heb je al een account? <a href="account.html?terug=afrekenen">Log in</a> en je gegevens staan meteen klaar. Bestellen zonder account kan ook.</div>
          <div class="panel">
            <h3>Jouw gegevens</h3>
            <div class="form">
              <div class="c3"><label for="first_name">Voornaam *</label><input id="first_name" autocomplete="given-name" required></div>
              <div class="c3"><label for="last_name">Achternaam *</label><input id="last_name" autocomplete="family-name" required></div>
              <div class="c3"><label for="email">E-mailadres *</label><input id="email" type="email" autocomplete="email" required></div>
              <div class="c3"><label for="phone">Gsm-nummer</label><input id="phone" type="tel" autocomplete="tel"></div>
              <div class="c3"><label for="company">Bedrijf (optioneel)</label><input id="company" autocomplete="organization"></div>
              <div class="c3"><label for="vat_number">Btw-nummer (optioneel)</label><input id="vat_number" placeholder="BE0123.456.789"></div>
            </div>
          </div>
          <div class="panel">
            <h3>Adres</h3>
            <div class="form">
              <div class="c4 keep"><label for="street">Straat *</label><input id="street" autocomplete="address-line1" required></div>
              <div class="c2 keep"><label for="house_number">Nr. *</label><input id="house_number" required></div>
              <div class="c2 keep"><label for="addition">Bus</label><input id="addition"></div>
              <div class="c2 keep"><label for="postal_code">Postcode *</label><input id="postal_code" autocomplete="postal-code" inputmode="numeric" required></div>
              <div class="c2"><label for="city">Gemeente *</label><input id="city" autocomplete="address-level2" required></div>
              <div class="c6"><label for="country">Land</label><select id="country" autocomplete="country"><option value="BE">België</option><option value="NL">Nederland</option><option value="LU">Luxemburg</option><option value="FR">Frankrijk</option><option value="DE">Duitsland</option></select></div>
            </div>
          </div>
          <div class="panel">
            <h3>Levering</h3>
            <div id="shipOpts"></div>
            <div id="payOpts" hidden style="margin-top:14px"><h3 style="margin-bottom:8px">Betalen</h3>
              <label class="radio-card"><input type="radio" name="paym" value="online" checked><span><b>Nu betalen</b><br><small class="muted">PAYNOW_HINT</small></span></label>
              <label class="radio-card"><input type="radio" name="paym" value="at_pickup"><span><b>Bij afhaling betalen</b><br><small class="muted">Cash of met Payconiq wanneer je je bestelling komt halen.</small></span></label>
            </div>
            <div class="form" style="margin-top:6px"><div class="c6"><label for="remarks">Opmerking bij je bestelling (optioneel)</label><textarea id="remarks" rows="3" maxlength="1000" placeholder="Bijvoorbeeld: graag levering na 17 u, of een detail over je ontwerp."></textarea></div></div>
          </div>
        </div>
        <aside class="panel summary">
          <h3>Overzicht</h3>
          <ul class="sum-lines" id="lines"></ul>
          <div class="np-hide code-row"><input id="dcode" placeholder="Kortingscode" autocomplete="off" aria-label="Kortingscode"><button type="button" class="btn secondary" id="dapply">Toepassen</button></div>
          <div class="np-hide small" id="dmsg" aria-live="polite"></div>
          <div class="np-hide sum-row"><span>Subtotaal</span><span id="sub">–</span></div>
          <div class="sum-row disc" id="discRow" hidden><span id="discLabel">Korting</span><span id="disc"></span></div>
          <div class="np-hide sum-row" style="margin-top:6px"><span id="shipLabel">Verzending</span><span id="ship">–</span></div>
          <div class="np-hide sum-row total" style="margin:14px 0"><span>Totaal</span><span id="tot">–</span></div>
          <p class="np-hide muted small" id="vatNote"></p>
          <label class="check" style="margin-top:14px" id="saveWrap" hidden><input type="checkbox" id="save_details" checked> Gegevens bewaren in mijn account</label>
          <label class="check" style="margin-top:12px"><input type="checkbox" id="terms"> <span>Ik ga akkoord met de <a href="algemene-voorwaarden.html" target="_blank">algemene voorwaarden</a> en weet dat gepersonaliseerde artikelen niet geruild of teruggestuurd kunnen worden.</span></label>
          <div class="err-msg" id="err" style="margin-top:12px" aria-live="assertive"></div>
          <button class="btn pay-btn" id="pay" type="submit">Betalen</button>
          <div class="pay-logos"><span>Bancontact</span><span>Payconiq</span><span>Visa / Mastercard</span><span>Apple Pay</span><span>Google Pay</span></div>
        </aside>
      </form>
    </div>
  </main>
''',
     r'''  (async () => {
    const S = window.APShop, $ = (s) => document.querySelector(s);
    try { await S.catalog(); } catch {}
    const items = S.cart();
    if (!items.length) { $('#empty').hidden = false; return; }
    $('#co').hidden = false;
    let shipping = S.store.get('ap-ship', 'ship');
    const F = ['first_name','last_name','email','phone','company','vat_number','street','house_number','addition','postal_code','city','country','remarks'];
    const saved = S.store.get('ap-details', {});
    F.forEach((k) => { if (saved[k] && $('#' + k)) $('#' + k).value = saved[k]; });
    if (S.token()) {
      try {
        const { user } = await S.api('/api/account');
        $('#loginHint').innerHTML = `Ingelogd als <b>${S.esc(user.email)}</b>. Je bestelling komt in je account.`;
        $('#saveWrap').hidden = false;
        if (!$('#email').value) $('#email').value = user.email;
        const pr = user.profile || {};
        for (const k of ['first_name','last_name','company','phone','vat_number']) if (!$('#' + k).value && pr[k]) $('#' + k).value = pr[k];
        const ad = (user.addresses || [])[0];
        if (ad && !$('#street').value) for (const k of ['street','house_number','addition','postal_code','city','country']) if (ad[k]) $('#' + k).value = ad[k];
      } catch { /* niet ingelogd */ }
    }
    let quote = null, code = S.store.get('ap-code', ''), payMethod = 'online';
    $('#dcode').value = code;
    const applyCode = () => { code = $('#dcode').value.trim().toUpperCase(); S.store.set('ap-code', code); load(); };
    $('#dapply').onclick = applyCode;
    $('#dcode').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } };
    async function load() {
      try {
        quote = await S.api('/api/quote', { json: { items: items.map(S.toItem), shipping, discount_code: code } });
        S.setNoPrices(!!quote.price_request);
        $('#err').textContent = '';
        $('#lines').innerHTML = quote.lines.map((l, i) => `<li><strong>${l.amount} × ${S.esc(l.title)}</strong><span>${S.hidePrices ? '' : S.eur(l.incl)}</span><small>${S.esc(S.lineSummary(items[i]))}</small></li>`).join('');
        const t = quote.totals;
        $('#sub').textContent = S.eur(t.subtotal_incl ?? (t.total_incl - t.shipping_incl));
        $('#discRow').hidden = !t.discount_incl;
        if (t.discount_incl) { $('#discLabel').textContent = t.discount_label; $('#disc').textContent = '− ' + S.eur(t.discount_incl); }
        const dm = $('#dmsg');
        if (quote.discount_error) { dm.className = 'small err-msg'; dm.textContent = quote.discount_error; }
        else if (t.discount_code) { dm.className = 'small ok-msg'; dm.textContent = `Code ${t.discount_code} toegepast ✓`; }
        else dm.textContent = '';
        $('#shipLabel').textContent = t.shipping_label;
        $('#ship').textContent = t.shipping_incl ? S.eur(t.shipping_incl) : 'gratis';
        $('#tot').textContent = S.eur(t.total_incl);
        $('#pay').textContent = S.hidePrices ? 'Bestelaanvraag versturen' : `Betalen · ${S.eur(t.total_incl)}`;
        $('#vatNote').textContent = t.vat_exempt ? 'Bijzondere vrijstellingsregeling kleine ondernemingen: er wordt geen btw aangerekend.' : `Inclusief ${S.eur(t.vat)} btw.`;
        $('#shipOpts').innerHTML = quote.shipping_options.map((o) => `<label class="radio-card"><input type="radio" name="ship" value="${o.id}" ${o.id === t.shipping_id ? 'checked' : ''}><span><b>${S.esc(o.label)}</b>${/^pickup/.test(o.id) ? '<br><small class="muted">We laten je weten wanneer je bestelling klaarligt.</small>' : ''}</span><b>${S.hidePrices ? '' : o.incl ? S.eur(o.incl) : 'gratis'}</b></label>`).join('');
        document.querySelectorAll('input[name=ship]').forEach((r) => (r.onchange = () => { shipping = r.value; S.store.set('ap-ship', shipping); load(); }));
        const pk = /^pickup/.test(t.shipping_id || '');
        $('#payOpts').hidden = !pk || S.hidePrices;
        if (!pk) payMethod = 'online';
        document.querySelectorAll('input[name=paym]').forEach((r) => { r.checked = r.value === payMethod; r.onchange = () => { payMethod = r.value; load(); }; });
        if (payMethod === 'at_pickup' && !S.hidePrices) $('#pay').textContent = `Bestelling plaatsen · ${S.eur(t.total_incl)}`;
        const pl = document.querySelector('.pay-logos');
        if (pl) { if (!pl.dataset.orig) pl.dataset.orig = pl.innerHTML; pl.innerHTML = S.hidePrices ? '<span>Je betaalt pas na onze bevestiging van prijs en levering</span>' : payMethod === 'at_pickup' ? '<span>Betalen bij afhaling: cash of Payconiq</span>' : pl.dataset.orig; }
      } catch (e) {
        $('#err').innerHTML = `${S.esc(e.message)} <a class="accent" href="index.html#winkelmand">Winkelmand aanpassen</a>`;
        $('#pay').disabled = true;
      }
    }
    await load();
    $('#co').onsubmit = async (e) => {
      e.preventDefault();
      document.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
      const v = Object.fromEntries(F.map((k) => [k, ($('#' + k).value || '').trim()]));
      const req = ['first_name','last_name','email','street','house_number','postal_code','city'].filter((k) => !v[k]);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) && !req.includes('email')) req.push('email');
      if (req.length) { req.forEach((k) => $('#' + k).classList.add('bad')); $('#' + req[0]).focus(); $('#err').textContent = 'Vul de gemarkeerde velden in.'; return; }
      if (!$('#terms').checked) { $('#err').textContent = 'Vink de algemene voorwaarden aan.'; return; }
      S.store.set('ap-details', v);
      if (S.demo) { $('#err').textContent = 'Testversie: online betalen staat nog uit, je bestelling is dus niet verstuurd. Alles tot hier werkt wel.'; return; }
      $('#pay').disabled = true; $('#pay').textContent = 'Even geduld…'; $('#err').textContent = '';
      try {
        const r = await S.api('/api/checkout', { json: {
          items: items.map(S.toItem), shipping, discount_code: quote && quote.totals.discount_code ? code : '', pay_method: payMethod, accept_terms: true, remarks: v.remarks, save_details: $('#save_details').checked,
          customer: { email: v.email, phone: v.phone, vat_number: v.vat_number },
          address: { company: v.company, first_name: v.first_name, last_name: v.last_name, street: v.street, house_number: v.house_number, addition: v.addition, postal_code: v.postal_code, city: v.city, country: v.country },
          return_url: location.origin + location.pathname.replace(/afrekenen\.html$/, 'bedankt.html'),
        } });
        S.store.set('ap-code', ''); location.href = r.checkout_url;
      } catch (err) {
        $('#err').textContent = err.message; $('#pay').disabled = false; load();
      }
    };
  })();''', robots="noindex, follow")

# ---------------------------------------------------------------- bedankt
page("bedankt.html", "Bedankt | Atelier Putteman", "Je bestelling bij Atelier Putteman.", "winkel",
     '''  <main class="page-wrap">
    <div class="container" style="max-width:820px">
      <h1 id="tTitle">Bedankt voor je <span class="accent">bestelling.</span></h1>
      <p class="lead" id="tLead">Even je betaling controleren…</p>
      <div id="tBody"></div>
      <p style="margin-top:30px" class="actions"><a class="btn secondary" href="index.html#producten">Verder winkelen</a> <a class="btn secondary" href="account.html">Mijn bestellingen</a></p>
    </div>
  </main>
''',
     r'''  (async () => {
    const S = window.APShop, q = new URLSearchParams(location.search), id = q.get('order'), t = q.get('t');
    const lead = document.getElementById('tLead'), body = document.getElementById('tBody');
    if (!id || !t) { lead.textContent = 'We hebben geen bestelling gevonden.'; return; }
    const lines = (o) => `<div class="panel"><ul class="sum-lines">${o.lines.map((l) => `<li>${l.proof ? `<img src="${S.esc(l.proof)}" alt="Ontwerp" style="grid-column:1/-1;width:100%;max-width:420px;border-radius:14px;background:#f3efe6">` : ''}<strong>${l.amount} × ${S.esc(l.title)}</strong><span>${(o.status === 'request') ? '' : S.eur(l.incl)}</span><small>${S.esc(l.summary)}</small></li>`).join('')}</ul>
      ${(o.status === 'request') ? '' : `${o.totals.discount_incl ? `<div class="sum-row"><span>${S.esc(o.totals.discount_label)}</span><span>− ${S.eur(o.totals.discount_incl)}</span></div>` : ''}
      <div class="sum-row"><span>${S.esc(o.totals.shipping_label)}</span><span>${o.totals.shipping_incl ? S.eur(o.totals.shipping_incl) : 'gratis'}</span></div>
      <div class="sum-row total" style="margin-top:10px"><span>Totaal</span><span>${S.eur(o.totals.total_incl)}</span></div>`}
      <p style="margin-top:16px"><a class="accent" target="_blank" href="${S.API}/api/order/${encodeURIComponent(id)}/invoice?t=${encodeURIComponent(t)}">Bestelbevestiging / factuur bekijken</a></p></div>`;
    for (let i = 0; i < 10; i++) {
      let o;
      try { o = await S.api(`/api/order/${encodeURIComponent(id)}?t=${encodeURIComponent(t)}`); }
      catch { lead.textContent = 'We konden je bestelling niet ophalen. Je krijgt een bevestiging per mail.'; return; }
      if (o.request) {
        S.setCart([]);
        document.getElementById('tTitle').innerHTML = 'Bedankt voor je <span class="accent">aanvraag.</span>';
        lead.textContent = `Aanvraagnummer ${o.id}. We bekijken je aanvraag en mailen je zo snel mogelijk de prijs, met een link om veilig online te betalen. Je betaalt pas na onze bevestiging.`;
        body.innerHTML = lines(o).replace(/<p style="margin-top:16px">.*?<\/p>/s, '');
        return;
      }
      if (o.pay_url) {
        lead.innerHTML = `Bestelnummer ${S.esc(o.id)}. Je betaling is nog niet binnen. <a class="btn" style="margin-top:14px" href="${S.esc(o.pay_url)}">Betaal ${S.eur(o.totals.total_incl)} online</a>`;
        body.innerHTML = lines(o);
        if (i < 9) { await new Promise((r) => setTimeout(r, 2000)); continue; }
        return;
      }
      if (o.pay_at_pickup) {
        S.setCart([]);
        lead.textContent = `Bestelnummer ${o.id}. Je betaalt ${S.eur(o.totals.total_incl)} bij het afhalen, cash of met Payconiq. We laten je weten wanneer alles klaarligt.`;
        body.innerHTML = lines(o);
        return;
      }
      if (o.status === 'awaiting_transfer' && o.payment) {
        S.setCart([]);
        const p = o.payment;
        lead.textContent = `Bestelnummer ${o.id}. Schrijf het bedrag over, dan gaan we aan de slag.`;
        body.innerHTML = `<div class="panel"><h3>Betaalgegevens</h3>
          <div class="sum-row"><span>Bedrag</span><strong>${S.eur(p.amount)}</strong></div>
          <div class="sum-row"><span>Rekening</span><strong>${S.esc(p.iban)}</strong></div>
          <div class="sum-row"><span>Op naam van</span><span>${S.esc(p.name)}</span></div>
          <div class="sum-row"><span>Mededeling</span><strong>${S.esc(p.reference)}</strong></div></div>${lines(o)}`;
        return;
      }
      if (o.status.startsWith('payment_')) {
        document.getElementById('tTitle').innerHTML = 'Betaling <span class="accent">niet gelukt.</span>';
        lead.innerHTML = 'Je betaling werd geannuleerd of is mislukt. Je winkelmand staat nog klaar. <a class="accent" href="afrekenen.html">Opnieuw proberen</a>';
        return;
      }
      const paid = o.status !== 'awaiting_payment';
      if (paid || i === 9) {
        if (paid) S.setCart([]);
        lead.textContent = paid ? `We hebben je betaling ontvangen. Bestelnummer ${o.id}. Je krijgt ook een bevestiging per mail.` : `Je betaling wordt nog verwerkt. Bestelnummer ${o.id}.`;
        const pickup = /^pickup/.test(o.totals.shipping_id || '');
        const order = ['paid', 'in_production', pickup ? 'ready_pickup' : 'shipped', 'completed'];
        const at = order.indexOf(o.status);
        const steps = [['Betaald', paid], ['In productie', at >= 1], [pickup ? 'Klaar om af te halen' : 'Verzonden', at >= 2]];
        body.innerHTML = `<ul class="status-steps">${steps.map(([n, d]) => `<li class="${d ? 'done' : ''}">${n}</li>`).join('')}</ul>
          ${o.tracking_url ? `<p><a class="accent" href="${S.esc(o.tracking_url)}" target="_blank" rel="noopener">Volg je pakket</a></p>` : ''}${lines(o)}
          <p class="muted" style="margin-top:18px">Vragen? Mail naar <a class="accent" href="mailto:info@atelier-putteman.be?subject=Bestelling%20${S.esc(o.id)}">info@atelier-putteman.be</a> met je bestelnummer.</p>`;
        return;
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
  })();''', robots="noindex, nofollow")

# ---------------------------------------------------------------- account
page("account.html", "Mijn account | Atelier Putteman", "Je bestellingen, facturen en gegevens bij Atelier Putteman.", "",
     '''  <main class="page-wrap">
    <div class="container" style="max-width:900px">
      <h1 id="aTitle">Mijn <span class="accent">account.</span></h1>
      <p class="lead" id="aLead">Bekijk je bestellingen, download je facturen en bestel eenvoudig opnieuw.</p>
      <div id="auth" class="panel" hidden style="max-width:520px">
        <div class="tabs-row"><button class="chip on" data-m="login">Inloggen</button><button class="chip" data-m="code">Code per e-mail</button><button class="chip" data-m="register">Account maken</button></div>
        <form class="form" id="authForm" novalidate>
          <div class="c6"><label for="aEmail">E-mailadres</label><input id="aEmail" type="email" autocomplete="email" required></div>
          <div class="c6" id="pwRow"><label for="aPw">Wachtwoord</label><input id="aPw" type="password" autocomplete="current-password" minlength="8"></div>
          <div class="c6" id="codeRow" hidden><label for="aCode">Code uit je mail</label><input id="aCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div>
          <div class="c6 err-msg" id="aErr" aria-live="assertive"></div>
          <div class="c6"><button class="btn" id="aBtn" type="submit" style="width:100%">Inloggen</button></div>
        </form>
      </div>
      <div id="me" hidden>
        <div class="tabs-row"><button class="chip on" data-t="orders">Bestellingen</button><button class="chip" data-t="details">Mijn gegevens</button><button class="chip" id="logout">Uitloggen</button></div>
        <div id="orders"></div>
        <div id="details" hidden class="panel">
          <form class="form" id="detForm">
            <div class="c3"><label for="dFirst">Voornaam</label><input id="dFirst"></div>
            <div class="c3"><label for="dLast">Achternaam</label><input id="dLast"></div>
            <div class="c3"><label for="dPhone">Gsm-nummer</label><input id="dPhone" type="tel"></div>
            <div class="c3"><label for="dCompany">Bedrijf</label><input id="dCompany"></div>
            <div class="c6"><label for="dVat">Btw-nummer</label><input id="dVat"></div>
            <div class="c6"><button class="btn" type="submit">Opslaan</button> <span id="dMsg" class="muted small"></span></div>
          </form>
          <form class="form" id="pwForm" style="margin-top:26px">
            <div class="c6"><h3 style="margin:0">Wachtwoord instellen of wijzigen</h3></div>
            <div class="c3"><label for="cPw">Huidig wachtwoord (indien je er een hebt)</label><input id="cPw" type="password" autocomplete="current-password"></div>
            <div class="c3"><label for="nPw">Nieuw wachtwoord (min. 8 tekens)</label><input id="nPw" type="password" autocomplete="new-password" minlength="8"></div>
            <div class="c6"><button class="btn secondary" type="submit">Wachtwoord bewaren</button> <span id="pMsg" class="muted small"></span></div>
          </form>
        </div>
      </div>
    </div>
  </main>
''',
     r'''  (() => {
    const S = window.APShop, $ = (s) => document.querySelector(s);
    const setTok = (t) => { try { t ? localStorage.setItem(S.TOKEN_KEY, t) : localStorage.removeItem(S.TOKEN_KEY); } catch {} };
    const back = new URLSearchParams(location.search).get('terug');
    let mode = 'login', codeSent = false, USER = null;
    function setMode(m) {
      mode = m; codeSent = false;
      document.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
      $('#pwRow').hidden = m === 'code'; $('#codeRow').hidden = true; $('#aErr').textContent = '';
      $('#aPw').autocomplete = m === 'register' ? 'new-password' : 'current-password';
      $('#aBtn').textContent = m === 'login' ? 'Inloggen' : m === 'register' ? 'Account maken' : 'Stuur mij een code';
    }
    document.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
    $('#authForm').onsubmit = async (e) => {
      e.preventDefault();
      const email = $('#aEmail').value.trim(), pw = $('#aPw').value;
      $('#aErr').textContent = ''; $('#aBtn').disabled = true;
      try {
        let r;
        if (mode === 'login') r = await S.api('/api/auth/login', { json: { email, password: pw } });
        else if (mode === 'register') r = await S.api('/api/auth/register', { json: { email, password: pw } });
        else if (!codeSent) { await S.api('/api/auth/code', { json: { email } }); codeSent = true; $('#codeRow').hidden = false; $('#aCode').focus(); $('#aBtn').textContent = 'Inloggen met code'; $('#aErr').textContent = 'Kijk in je mailbox voor de code.'; }
        else r = await S.api('/api/auth/verify', { json: { email, code: $('#aCode').value.trim() } });
        if (r && r.token) { setTok(r.token); if (back === 'afrekenen') { location.href = 'afrekenen.html'; return; } start(); }
      } catch (err) { $('#aErr').textContent = err.message; }
      $('#aBtn').disabled = false;
    };
    document.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => {
      document.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b));
      $('#orders').hidden = b.dataset.t !== 'orders'; $('#details').hidden = b.dataset.t !== 'details';
    }));
    $('#logout').onclick = async () => { try { await S.api('/api/auth/logout', { method: 'POST' }); } catch {} setTok(''); location.reload(); };
    $('#detForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await S.api('/api/account', { method: 'PUT', json: { profile: { first_name: $('#dFirst').value, last_name: $('#dLast').value, phone: $('#dPhone').value, company: $('#dCompany').value, vat_number: $('#dVat').value } } });
        $('#dMsg').textContent = 'Opgeslagen ✓';
      } catch (err) { $('#dMsg').textContent = err.message; }
    };
    $('#pwForm').onsubmit = async (e) => {
      e.preventDefault();
      try { await S.api('/api/account/password', { json: { current_password: $('#cPw').value, new_password: $('#nPw').value } }); $('#pMsg').textContent = 'Wachtwoord bewaard ✓'; $('#nPw').value = ''; $('#cPw').value = ''; }
      catch (err) { $('#pMsg').textContent = err.message; }
    };
    async function start() {
      try { USER = (await S.api('/api/account')).user; } catch { setTok(''); $('#auth').hidden = false; $('#me').hidden = true; setMode('login'); return; }
      $('#auth').hidden = true; $('#me').hidden = false;
      $('#aLead').textContent = `Ingelogd als ${USER.email}.`;
      const pr = USER.profile || {};
      $('#dFirst').value = pr.first_name || ''; $('#dLast').value = pr.last_name || ''; $('#dPhone').value = pr.phone || ''; $('#dCompany').value = pr.company || ''; $('#dVat').value = pr.vat_number || '';
      $('#orders').innerHTML = '<p class="muted">Bestellingen laden…</p>';
      try {
        const { orders } = await S.api('/api/account/orders');
        $('#orders').innerHTML = orders.length ? orders.map((o, i) => `<div class="order-card">
          <div class="top"><strong>${S.esc(o.id)} · ${new Date(o.created_at).toLocaleDateString('nl-BE')}</strong><span class="badge ${['ready_pickup','shipped'].includes(o.status) ? 'hot' : ''}">${S.esc(o.status_label)}</span></div>
          <ul>${o.lines.map((l) => `<li>${l.proof ? `<img src="${S.esc(l.proof)}" alt="Ontwerp" style="float:right;width:72px;height:72px;object-fit:contain;border-radius:10px;background:#f3efe6;margin-left:10px">` : ''}${l.amount} × ${S.esc(l.title)}${(o.status === 'request') ? '' : ' — ' + S.eur(l.incl)}<small>${S.esc(l.summary)}</small></li>`).join('')}</ul>
          <div class="actions"><span class="muted" style="margin-right:auto">${(o.status === 'request') ? '' : 'Totaal ' + S.eur(o.totals.total_incl)}</span>
            ${o.tracking_url ? `<a class="btn secondary small-btn" target="_blank" rel="noopener" href="${S.esc(o.tracking_url)}">Volg pakket</a>` : ''}
            <a class="btn secondary small-btn" target="_blank" href="${S.API}/api/order/${encodeURIComponent(o.id)}/invoice?t=${encodeURIComponent(o.token)}">${o.invoice_no ? 'Factuur ' + S.esc(o.invoice_no) : 'Bestelbevestiging'}</a>
            <button class="btn small-btn" data-re="${i}">Opnieuw bestellen</button></div></div>`).join('')
          : '<div class="panel"><p>Je hebt nog geen bestellingen.</p><p style="margin-top:14px"><a class="btn" href="index.html#producten">Naar de webshop</a></p></div>';
        document.querySelectorAll('[data-re]').forEach((b) => (b.onclick = async () => {
          const cat = await S.catalog(); const o = orders[+b.dataset.re]; const c = S.cart(); let n = 0;
          for (const l of o.lines) {
            const p = cat.products.find((x) => x.slug === l.slug); if (!p) continue;
            c.push({ id: Math.random().toString(36).slice(2, 10), slug: p.slug, qty: l.reorder.qty, variants: l.reorder.variants, fields: l.reorder.fields, title: p.title, image: (l.reorder.proof && l.reorder.proof.preview) || p.images[0] || '', unit_incl: l.incl / l.amount, ...(l.reorder.design ? { design: l.reorder.design } : {}), ...(l.reorder.proof ? { proof: l.reorder.proof } : {}) }); n++;
          }
          S.setCart(c); n ? S.openCart() : S.toast('Deze artikelen zijn niet meer beschikbaar.');
        }));
      } catch (err) { $('#orders').innerHTML = `<p class="err-msg">${S.esc(err.message)}</p>`; }
    }
    S.catalog().catch(() => {}).then(() => {
      if (S.demo) { $('#auth').hidden = false; setMode('login'); $('#aErr').textContent = 'Accounts werken nog niet in de testversie.'; return; }
      if (S.token()) start(); else { $('#auth').hidden = false; setMode('login'); }
    });
  })();''', robots="noindex, nofollow")

# ---------------------------------------------------------------- juridisch
ID = "Atelier Putteman, een handelsnaam van CS Group CommV · Rooien 75, 9280 Wieze (Lebbeke) · ondernemingsnummer BE 1045.487.873 · <a href=\"mailto:info@atelier-putteman.be\">info@atelier-putteman.be</a> · 0475 76 11 59"

page("algemene-voorwaarden.html", "Algemene voorwaarden | Atelier Putteman", "Algemene voorwaarden voor bestellingen en opdrachten bij Atelier Putteman.", "",
     f'''  <main class="page-wrap">
    <div class="container legal">
      <div class="eyebrow">Juridisch</div>
      <h1>Algemene <span class="accent">voorwaarden.</span></h1>
      <p class="lead">Laatste update: december 2026 · {ID}.</p>

      <h2>1. Toepassing</h2>
      <p>Deze voorwaarden gelden voor alle bestellingen via de webshop op atelier-putteman.be en voor bestellingen op aanvraag (bijvoorbeeld grote aantallen). Door een bestelling te plaatsen of een prijsofferte goed te keuren, aanvaard je deze voorwaarden.</p>

      <h2>2. Bestellen in de webshop</h2>
      <p>Je bestelling is definitief zodra de betaling ontvangen is, of bij betalen bij afhaling zodra je ze plaatst. Je krijgt dan een bevestiging per e-mail. Je controleert zelf of de teksten, namen, spelling en opgeladen bestanden die je ingeeft juist zijn: we personaliseren je artikel zoals je het bestelde. Zien we een duidelijke fout of is een bestand niet geschikt (bijvoorbeeld te onscherp), dan nemen we contact met je op voor we starten.</p>

      <h2>3. Prijzen en betaling</h2>
      <p>Alle prijzen zijn in euro. Atelier Putteman valt onder de bijzondere vrijstellingsregeling voor kleine ondernemingen: er wordt geen btw aangerekend. Verzendkosten worden vóór de betaling duidelijk getoond. Je betaalt online via Mollie (onder meer Bancontact, Payconiq, kredietkaart en bankapps) of, indien aangeboden, via overschrijving. Bij overschrijving starten we pas na ontvangst van de betaling. Kies je voor afhalen, dan kan je ook bij het afhalen betalen, cash of met Payconiq. De bestelling is dan definitief bij het plaatsen ervan; wie een gepersonaliseerd artikel niet afhaalt of betaalt, blijft het verschuldigde bedrag verschuldigd.</p>

      <h2>4. Levering en afhalen</h2>
      <p>De vermelde levertermijnen zijn indicatief en gaan in na ontvangst van de betaling. We verzenden met bpost naar het adres dat je opgeeft. Kies je voor afhalen, dan laten we je weten wanneer je bestelling klaarligt en spreken we een moment af. Vertraging door overmacht, leveranciers of transport geeft geen recht op schadevergoeding, maar we houden je altijd op de hoogte. Overschrijden we de termijn met meer dan 30 dagen, dan mag je de bestelling kosteloos annuleren.</p>

      <h2>5. Herroepingsrecht</h2>
      <p>Als consument heb je bij een aankoop op afstand in principe 14 kalenderdagen bedenktijd na ontvangst. <strong>Dit herroepingsrecht geldt niet voor artikelen die volgens jouw specificaties gemaakt zijn of duidelijk gepersonaliseerd zijn</strong>, zoals artikelen met een naam, tekst, foto of logo naar keuze (artikel VI.53, 3° van het Wetboek van economisch recht). Voor niet-gepersonaliseerde artikelen meld je de herroeping binnen 14 dagen per e-mail aan info@atelier-putteman.be. Je stuurt het artikel ongebruikt en in de originele verpakking terug binnen 14 dagen daarna. De kosten van de terugzending zijn voor jou. We betalen het aankoopbedrag, inclusief de standaard verzendkost, terug binnen 14 dagen nadat we het artikel terug ontvangen hebben.</p>

      <h2>6. Kleuren en materialen</h2>
      <p>Kleuren op een scherm kunnen licht afwijken van de kleur op textiel, keramiek of andere materialen. Ook de positie en grootte van een bedrukking kunnen licht variëren. Kleine verschillen eigen aan het handwerk zijn geen gebrek.</p>

      <h2>7. Aangeleverde bestanden en rechten</h2>
      <p>Je garandeert dat je de teksten, foto's en logo's die je oplaadt mag gebruiken en dat ze geen rechten van anderen schenden. We weigeren bestellingen met inhoud die beledigend, discriminerend of onwettig is; je krijgt dan je geld terug.</p>

      <h2>8. Garantie en klachten</h2>
      <p>Als consument heb je recht op de wettelijke garantie van 2 jaar op gebreken die bij de levering bestonden. Meld een probleem zo snel mogelijk, liefst binnen 7 dagen na ontvangst, met foto's via info@atelier-putteman.be. Is een artikel beschadigd of door onze fout verkeerd gepersonaliseerd, dan maken we het opnieuw of betalen we je terug.</p>

      <h2>9. Bestellingen op aanvraag</h2>
      <p>Prijsoffertes voor grote aantallen zijn vrijblijvend en 30 dagen geldig, tenzij anders vermeld. Bij annulatie na goedkeuring blijven reeds bestelde materialen verschuldigd. Facturen zijn betaalbaar binnen de termijn op de factuur.</p>

      <h2>10. Aansprakelijkheid</h2>
      <p>Onze aansprakelijkheid is beperkt tot het bedrag van de betrokken bestelling, behalve bij opzet of zware fout. We zijn niet aansprakelijk voor indirecte schade. Dit beperkt je wettelijke rechten als consument niet.</p>

      <h2>11. Toepasselijk recht en geschillen</h2>
      <p>Het Belgisch recht is van toepassing. We zoeken altijd eerst samen een oplossing. Lukt dat niet, dan kan je als consument terecht bij de Consumentenombudsdienst (consumentenombudsdienst.be) of het Europese ODR-platform (ec.europa.eu/consumers/odr). Anders zijn de rechtbanken van het gerechtelijk arrondissement Oost-Vlaanderen bevoegd.</p>
    </div>
  </main>
''', "")

page("privacyverklaring.html", "Privacyverklaring | Atelier Putteman", "Hoe Atelier Putteman met je persoonsgegevens omgaat.", "",
     f'''  <main class="page-wrap">
    <div class="container legal">
      <div class="eyebrow">Juridisch</div>
      <h1>Privacy&shy;verklaring<span class="accent">.</span></h1>
      <p class="lead">Laatste update: december 2026 · Verwerkingsverantwoordelijke: {ID}.</p>

      <h2>1. Welke gegevens verwerken we?</h2>
      <p>Wanneer je bestelt of een account maakt: je naam, e-mailadres, telefoonnummer, adres, eventueel bedrijfsnaam en btw-nummer, je bestellingen, de teksten en bestanden die je oplaadt voor personalisatie en (als je een wachtwoord kiest) een versleutelde versie van je wachtwoord. Wanneer je ons mailt: de inhoud van je bericht.</p>

      <h2>2. Waarom?</h2>
      <ul>
        <li>om je bestelling te maken, te verzenden of klaar te zetten voor afhaling en je op de hoogte te houden (uitvoering van de overeenkomst);</li>
        <li>om facturen op te maken en onze boekhouding te voeren (wettelijke verplichting);</li>
        <li>om je account en bestelgeschiedenis bij te houden, zodat je makkelijk opnieuw kan bestellen (op jouw vraag);</li>
        <li>om je vragen te beantwoorden.</li>
      </ul>
      <p>We sturen geen reclamemails zonder je toestemming en verkopen je gegevens nooit.</p>

      <h2>3. Met wie delen we gegevens?</h2>
      <p>Enkel met partijen die nodig zijn om je bestelling af te handelen: Mollie (betalingen), Cloudflare (hosting van de webshop en opslag van bestellingen), Resend (verzending van bevestigingsmails), bpost (verzending), onze boekhouder en, indien nodig, een leverancier die een onderdeel van je artikel maakt. Deze partijen krijgen enkel de gegevens die ze voor hun taak nodig hebben.</p>

      <h2>4. Hoe lang bewaren we ze?</h2>
      <p>Opgeladen personalisatiebestanden bewaren we maximaal 90 dagen, tenzij je ze nodig hebt voor een nabestelling. Bestel- en factuurgegevens bewaren we zo lang de boekhoudwetgeving dat vraagt (10 jaar). Je account blijft bestaan tot je vraagt om het te verwijderen.</p>

      <h2>5. Cookies en lokale opslag</h2>
      <p>De website gebruikt geen tracking- of advertentiecookies. Je browser bewaart lokaal je winkelmand, je laatst ingevulde gegevens en (als je inlogt) een inlogsleutel, zodat de webshop werkt. Die blijven op je eigen toestel. Lettertypes worden vanaf onze eigen website geladen, niet via externe diensten.</p>
      <p>Om te weten hoeveel mensen de webshop bezoeken, gebruiken we Cloudflare Web Analytics. Dat telt anoniem paginabezoeken, zonder cookies en zonder je als persoon te volgen.</p>

      <h2>6. Jouw rechten</h2>
      <p>Je kan je gegevens inkijken, laten verbeteren of laten verwijderen, je verzetten tegen een verwerking of je gegevens opvragen in een leesbaar formaat. Mail hiervoor naar <a href="mailto:info@atelier-putteman.be">info@atelier-putteman.be</a>. Ben je niet tevreden over hoe we met je gegevens omgaan, dan kan je klacht indienen bij de Gegevensbeschermingsautoriteit (gegevensbeschermingsautoriteit.be).</p>

      <h2>7. Beveiliging</h2>
      <p>Alle verbindingen zijn versleuteld. Betaalgegevens komen nooit bij ons terecht: die verwerkt Mollie. Wachtwoorden worden enkel versleuteld (gehasht) opgeslagen.</p>
    </div>
  </main>
''', "")

# ---------------------------------------------------------------- huisstijl en backend-instellingen
pathlib.Path.write_text = _write
for extra in ("sitemap.xml", "robots.txt"):
    f = ROOT / extra
    if f.exists():
        f.write_text(shopconfig.apply(f.read_text(encoding="utf-8"), REP), encoding="utf-8")
if (ROOT / "CNAME").exists():
    (ROOT / "CNAME").write_text(CFG["domain"].replace("https://", "").rstrip("/") + "\n", encoding="utf-8")
(ROOT / "assets/css/theme.css").write_text(shopconfig.theme_css(CFG), encoding="utf-8")
(ROOT / "shop-api").mkdir(exist_ok=True)
(ROOT / "shop-api/wrangler.toml").write_text(shopconfig.wrangler_toml(CFG), encoding="utf-8")
print(f"Klaar: {CFG['name']} -> {ROOT} (API {API})")
