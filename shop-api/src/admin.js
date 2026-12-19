// Beheerpagina: <WORKER_URL>/admin
// Tab "Bestellingen": overzicht, personalisatie + bestanden, status wijzigen (klant krijgt een mail).
// Tab "Producten": producten toevoegen, aanpassen, foto's opladen, maten/kleuren en personalisatievelden.

import { ADMIN_EXTRA } from './admin-extra.js';

export function adminPage(env) {
  const shop = String((env && env.SHOP_NAME) || 'Atelier Putteman').replace(/[<>&"]/g, '');
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Beheer | ${shop}</title>
<style>
:root{--g:#4e513f;--d:#2f3026;--o:${String((env && env.THEME_ACCENT) || '#ffa239').replace(/[^#0-9a-fA-F]/g, '')};--b:#d8c9a7;--w:#fffaf0;--m:rgba(216,201,167,.75);--l:rgba(216,201,167,.2)}
[hidden]{display:none!important}*{box-sizing:border-box}body{font-family:Inter,system-ui,Arial,sans-serif;background:var(--d);color:var(--w);margin:0}
header{display:flex;gap:16px;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid var(--l);position:sticky;top:0;background:rgba(47,48,38,.95);z-index:5}
h1{font-family:Georgia,serif;font-size:22px;margin:0}.tabs{display:flex;gap:8px}
.tab{background:transparent;color:var(--m);border:1px solid var(--l);border-radius:999px;padding:8px 16px;font-weight:700;cursor:pointer}
.tab.on{background:var(--o);color:var(--d);border-color:var(--o)}
main{max-width:1100px;margin:0 auto;padding:22px}.muted{color:var(--m)}
.card{background:rgba(78,81,63,.45);border:1px solid var(--l);border-radius:16px;padding:16px 18px;margin:12px 0}
.row{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center}
.badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;background:#555}
.b-paid{background:#a35b00}.b-in_production{background:#6b5a12}.b-ready_pickup,.b-shipped{background:#1f6b3a}.b-completed{background:#3d4a3a}
.b-awaiting_payment,.b-payment_canceled,.b-payment_expired,.b-payment_failed,.b-cancelled{background:#4a4a44}.b-awaiting_transfer,.b-awaiting_pickup_payment,.b-request{background:#7a4a00}.quote{border:1px dashed var(--l);border-radius:12px;padding:12px;margin:10px 0}.quote .qr{display:flex;justify-content:space-between;gap:10px;align-items:center;margin:4px 0}.quote input{width:110px;text-align:right}.quote textarea{width:100%;min-height:54px;margin-top:6px}.b-amount_mismatch{background:#7f1d1d}
button,.btn{background:var(--o);color:var(--d);border:0;border-radius:10px;padding:9px 14px;font-weight:800;cursor:pointer;font-size:14px;text-decoration:none;display:inline-block}
button.sec{background:transparent;color:var(--w);border:1px solid var(--l)}button.del{background:#7f1d1d;color:#fff}
ul.lines{margin:10px 0;padding-left:18px}ul.lines li{margin:6px 0}.pers{color:var(--b);font-size:14px}
.pers img{height:56px;border-radius:6px;vertical-align:middle;margin:4px 6px 0 0;background:#fff}
input,select,textarea{background:rgba(0,0,0,.25);border:1px solid var(--l);color:var(--w);border-radius:9px;padding:8px 10px;font:inherit;width:100%}
label{font-size:12px;color:var(--m);font-weight:700;display:block;margin:8px 0 4px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.plist{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.pcard{cursor:pointer;position:relative}.pcard.sel{outline:2px solid var(--o)}.pcard .pchk{position:absolute;top:8px;left:8px;width:26px;height:26px;margin:0;accent-color:#ffa239;cursor:pointer;z-index:2}.pcard.off img{opacity:.45}.pbulk{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--bg,#1d1e17);border:1px solid var(--l);border-radius:12px;padding:10px 12px;margin:10px 0}.pbulk input[type=search],.pbulk select{max-width:220px}.pbulk .grow{flex:1}.pmode{display:flex;flex-wrap:wrap;gap:10px;align-items:center;border:1px solid var(--l);border-radius:12px;padding:10px 12px;margin:10px 0}.pmode .seg{display:inline-flex;border:1px solid var(--l);border-radius:999px;overflow:hidden}.pmode .seg button{border:0;border-radius:0;background:transparent;color:inherit}.pmode .seg button.on{background:var(--o);color:#1f2016}.pprice{display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%;padding-top:8px;border-top:1px dashed var(--l)}.pprice input{max-width:120px}.badge.req{background:#7a4a00}.pcard img{width:100%;height:140px;object-fit:cover;border-radius:10px;background:#222}
.sub{border:1px dashed var(--l);border-radius:12px;padding:10px;margin:8px 0}
.thumbs{display:flex;gap:8px;flex-wrap:wrap}.thumbs div{position:relative}.thumbs img{width:90px;height:90px;object-fit:cover;border-radius:8px}
.thumbs button{position:absolute;top:2px;right:2px;padding:2px 7px;font-size:12px}
.proof{float:right;width:120px;height:120px;object-fit:contain;border-radius:10px;background:#f3efe6;margin:0 0 8px 12px}
.err{color:#ffb4b4}.ok{color:#a7f3a0}#login{max-width:380px;margin:80px auto}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.small{font-size:13px}.thumbs .mainbtn{top:auto;bottom:2px;right:2px;background:rgba(0,0,0,.55);color:#fff;border:0}.mainlbl{position:absolute;left:4px;bottom:4px;font-size:11px;background:var(--o);color:var(--d);border-radius:6px;padding:1px 6px;font-weight:800}
.dropz{display:block;border:2px dashed var(--l);border-radius:12px;padding:18px;text-align:center;margin:10px 0;cursor:pointer;color:var(--m);font-size:14px}.dropz.over{border-color:var(--o);background:rgba(255,162,57,.08)}.dropz b{color:var(--w)}
</style></head><body>
<div id="login" class="card" hidden><h1>${shop} — beheer</h1><label>Beheerwachtwoord</label><input id="pw" type="password" autocomplete="current-password"><p><button id="go">Inloggen</button> <span id="lerr" class="err"></span></p></div>
<div id="app" hidden>
<header><h1>${shop}</h1><div class="tabs"><button class="tab on" data-t="orders">Bestellingen</button><button class="tab" data-t="products">Producten</button><button class="tab" data-t="discounts">Kortingscodes</button></div><button class="sec" id="out">Uitloggen</button></header>
<main><section id="t-orders"><div class="filters" id="ofilter"></div><p class="muted" id="oinfo">Laden…</p><div id="olist"></div></section>
<section id="t-products" hidden><div class="row"><p class="muted">Klik op een product om het aan te passen. Wijzigingen staan meteen online na "Opslaan".</p><span class="tools"><button class="sec" id="pimp">Importeren uit Excel</button> <button class="sec" id="pexp">Exporteren</button> <button id="padd">+ Nieuw product</button></span></div>
<p class="muted small" id="ptools">Veel producten tegelijk? Vul het <a href="#" id="pvb" style="color:var(--o)">voorbeeldbestand</a> in (Excel), en laad het op met "Importeren". Bestaande producten met dezelfde titel of code worden bijgewerkt, bv. om prijzen te wijzigen. <input type="file" id="pimpfile" accept=".xlsx,.csv,text/csv" hidden><span id="pimpmsg"></span></p><div class="pmode" id="pmode"><b>Prijzen in de webshop:</b><span class="seg"><button id="pmv">Zichtbaar</button><button id="pmr">Alles op aanvraag</button></span><span class="muted small" id="pmtxt"></span></div><div class="pbulk" id="pbulk"><input type="search" id="pq" placeholder="Zoek product…"><select id="pf"><option value="">Alle producten</option><option value="on">Zichtbaar</option><option value="off">Verborgen</option></select><select id="pcat"><option value="">Alle categorieën</option></select><span class="grow"></span><b id="pselc">0 geselecteerd</b><button class="sec" id="pselall">Alles selecteren</button><button class="sec" id="pon" disabled>Zichtbaar maken</button><button class="sec" id="poff" disabled>Verbergen</button><button class="sec" id="ppr" disabled>Prijs aanpassen…</button><button class="sec" id="preq" disabled>Prijs op aanvraag</button><button class="sec" id="pshow" disabled>Prijs tonen</button><button class="del" id="prm" disabled>Verwijderen</button><button class="sec" id="pclr" disabled>Selectie wissen</button><span id="pbmsg"></span><div class="pprice" id="pprice" hidden><b>Nieuwe prijs voor de selectie:</b><select id="ppm"><option value="set">Vaste prijs (€)</option><option value="pct">Procent erbij/eraf (%)</option><option value="eur">Bedrag erbij/eraf (€)</option></select><input type="number" step="0.01" id="ppv" placeholder="bv. 12 of -10"><label class="small"><input type="checkbox" id="pp95"> afronden op ,95</label><button id="ppgo">Toepassen</button><button class="sec" id="ppx">Annuleren</button><span class="muted small" id="pphelp"></span></div></div><div class="plist" id="plist"></div><div id="pedit"></div></section>
<section id="t-discounts" hidden><div class="row"><p class="muted">Klanten vullen de code in bij het afrekenen. De korting wordt op de server berekend en staat op de factuur.</p><span><button class="sec" id="dadd">+ Nieuwe code</button> <button id="dsave">Opslaan</button></span></div><p id="dmsg"></p><div id="dlist"></div></section></main>
</div>
<script>
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const eur=n=>'€ '+Number(n||0).toFixed(2).replace('.',',');
let KEY=sessionStorage.getItem('ap-admin')||'';
const api=(p,o={})=>fetch(p,{...o,headers:{...(o.headers||{}),Authorization:'Admin '+KEY}}).then(async r=>{const j=await r.json().catch(()=>({}));if(r.status===403){logout();throw new Error('Geen toegang');}if(!r.ok)throw new Error(j.error||'Fout');return j;});
function logout(){sessionStorage.removeItem('ap-admin');KEY='';$('#app').hidden=true;$('#login').hidden=false;}
$('#go').onclick=async()=>{KEY=$('#pw').value;try{await api('/api/admin/orders');sessionStorage.setItem('ap-admin',KEY);start();}catch(e){$('#lerr').textContent='Verkeerd wachtwoord';}};
$('#pw').onkeydown=e=>{if(e.key==='Enter')$('#go').click();};
$('#out').onclick=logout;
document.querySelectorAll('.tab[data-t]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab[data-t]').forEach(x=>x.classList.toggle('on',x===b));['orders','products','discounts'].forEach(t=>$('#t-'+t).hidden=b.dataset.t!==t);if(b.dataset.t==='products')loadProducts();if(b.dataset.t==='discounts')loadDiscounts().catch(e=>$('#dmsg').textContent=e.message);});

/* ---------- bestellingen ---------- */
const FLT=[['todo','Te doen'],['all','Alles'],['open','Niet betaald']];let flt='todo',ORDERS=[];
const NEXT={awaiting_pickup_payment:[['in_production','In productie']],paid:[['in_production','In productie']],in_production:[['ready_pickup','Klaar om af te halen'],['shipped','Verzonden']],ready_pickup:[['completed','Afgehaald']],shipped:[['completed','Afgerond']]};
function renderOrders(){
  $('#ofilter').innerHTML=FLT.map(([k,l])=>'<button class="tab '+(k===flt?'on':'')+'" data-f="'+k+'">'+l+'</button>').join('');
  const todo=o=>['request','paid','in_production','ready_pickup','awaiting_transfer','awaiting_pickup_payment','amount_mismatch'].includes(o.status);
  const list=ORDERS.filter(o=>flt==='all'||(flt==='todo'?todo(o):o.status.startsWith('awaiting')||o.status.startsWith('payment_')));
  $('#oinfo').textContent=list.length+' bestelling(en)';
  $('#olist').innerHTML=list.map(o=>{
    const nx=(NEXT[o.status]||[]).filter(([s])=>!(s==='ready_pickup'&&!o.pickup)&&!(s==='shipped'&&o.pickup));
    return '<div class="card"><div class="row"><strong>'+esc(o.id)+' · '+eur(o.total_incl)+'</strong><span class="badge b-'+esc(o.status)+'">'+esc(o.status_label)+'</span></div>'
    +'<div class="muted">'+new Date(o.created_at).toLocaleString('nl-BE')+' · '+esc(o.name)+' · <a style="color:inherit" href="mailto:'+esc(o.email)+'">'+esc(o.email)+'</a>'+(o.phone?' · '+esc(o.phone):'')+'</div>'
    +'<div class="muted">'+(o.pickup?'<b style="color:var(--o)">'+esc(String(o.shipping||'Afhalen').toUpperCase())+'</b>':'Verzenden: '+esc(o.address))+(o.reference?' · mededeling <b>'+esc(o.reference)+'</b>':'')+(o.pay_at_pickup?(o.paid?' · <b>betaald bij afhaling</b>':' · <b style="color:var(--o)">BETAALT CASH / PAYCONIQ BIJ AFHALING</b>'):'')+'</div>'
    +'<ul class="lines">'+o.lines.map(l=>'<li>'+(l.proof?'<a href="'+esc(l.proof)+'" target="_blank"><img class="proof" src="'+esc(l.proof)+'" alt="Ontwerp"></a>':'')+'<b>'+l.amount+' × '+esc(l.title)+'</b> '+(l.variants||[]).map(v=>esc(v.name)+': '+esc(v.value)).join(' · ')
      +'<div class="pers">'+(l.personalization||[]).map(x=>x.type==='image'?'<a href="'+esc(x.url)+'" target="_blank" style="color:inherit">'+(/\\.(jpg|png)$/.test(x.key)?'<img src="'+esc(x.url)+'">':'')+esc(x.label)+': '+esc(x.name)+' ⤓</a>':esc(x.label)+': <b>“'+esc(x.value)+'”</b>').join('<br>')+(l.design?'<div class="muted" style="font-size:13px">'+Object.entries(l.design.sides).map(([k,d])=>esc(({front:'Voorkant',back:'Achterkant'})[k]||k)+': '+(d.text?'tekst in '+esc(d.text.font)+' <span style="display:inline-block;width:11px;height:11px;border-radius:3px;vertical-align:middle;background:'+esc(d.text.color)+'"></span> '+esc(d.text.color)+(d.text.cm?' · <b>'+esc(d.text.cm.join(' × ').replace(/\\./g,','))+' cm</b>':''):'')+(d.image?(d.text?' + ':'')+'afbeelding'+(d.image.cm?' <b>'+esc(d.image.cm.join(' × ').replace(/\\./g,','))+' cm</b>':''):'')).join(' · ')+'</div>':'')+'</div><div style="clear:both"></div></li>').join('')+'</ul>'
    +(o.remarks?'<p class="pers">Opmerking: '+esc(o.remarks)+'</p>':'')
    +'<div class="row"><span>'+(o.invoice_no?'<a class="btn sec" style="background:transparent;color:var(--w);border:1px solid var(--l)" target="_blank" href="/api/order/'+esc(o.id)+'/invoice?t='+esc(o.token)+'">Factuur '+esc(o.invoice_no)+'</a>':'<a class="muted" target="_blank" href="/api/order/'+esc(o.id)+'/invoice?t='+esc(o.token)+'">Bestelbevestiging</a>')+'</span><span>'
    +(((o.request||/^(awaiting_payment|awaiting_transfer|payment_)/.test(o.status))&&!o.paid&&!o.pay_at_pickup)?'<div class="quote" data-q="'+esc(o.id)+'"><b>'+(o.request?'Prijs bevestigen':'Prijs aanpassen / nieuwe betaallink')+'</b>'+o.lines.map((l,i)=>'<div class="qr"><span>'+l.amount+' × '+esc(l.title)+'</span><span>€ <input type="number" step="0.01" min="0" data-ql="'+i+'" value="'+Number(l.incl).toFixed(2)+'"></span></div>').join('')+'<div class="qr"><span>'+esc(o.shipping||'Verzending')+'</span><span>€ <input type="number" step="0.01" min="0" data-qs value="'+Number(o.shipping_incl||0).toFixed(2)+'"></span></div>'+(o.discount_incl?'<div class="qr muted"><span>Korting</span><span>− '+eur(o.discount_incl)+'</span></div>':'')+'<textarea data-qn placeholder="Optioneel: extra uitleg voor de klant (bv. levertijd)"></textarea>'+(o.pay_url?'<div class="muted" style="font-size:13px">Huidige betaallink: <a style="color:inherit" target="_blank" href="'+esc(o.pay_url)+'">openen</a></div>':'')+'<div class="qr"><span class="muted" data-qt></span><button data-quote="'+esc(o.id)+'">'+(o.request?'Prijs bevestigen + betaallink sturen':'Nieuwe betaallink sturen')+'</button></div></div>':'')
    +(o.status==='awaiting_transfer'||o.status==='awaiting_payment'?'<button data-id="'+esc(o.id)+'" data-s="paid">'+(o.status==='awaiting_payment'?'Betaald (cash / Payconiq / overschrijving)':'Betaling ontvangen')+'</button> ':'')
    +(o.request?'<button data-id="'+esc(o.id)+'" data-s="cancelled">Annuleren</button> ':'')
    +nx.map(([s,l])=>'<button data-id="'+esc(o.id)+'" data-s="'+s+'">'+(s==='completed'&&o.pay_at_pickup&&!o.paid?'Afgehaald + betaald':l)+'</button> ').join('')+'</span></div></div>';}).join('');
}
async function loadOrders(){try{ORDERS=(await api('/api/admin/orders')).orders;renderOrders();document.querySelectorAll('.quote').forEach(qTotal);}catch(e){$('#oinfo').textContent=e.message;}}
document.addEventListener('input',e=>{const q=e.target.closest&&e.target.closest('.quote');if(q)qTotal(q);});
function qTotal(q){const o=ORDERS.find(x=>x.id===q.dataset.q);let t=0;q.querySelectorAll('[data-ql]').forEach(i=>t+=Number(i.value)||0);t+=Number(q.querySelector('[data-qs]').value)||0;t-=o?o.discount_incl||0:0;q.querySelector('[data-qt]').textContent='Totaal: '+eur(Math.max(0,t));}
document.addEventListener('click',async e=>{
  const qid=e.target.dataset&&e.target.dataset.quote;
  if(qid){const q=e.target.closest('.quote');const lines=[...q.querySelectorAll('[data-ql]')].map(i=>Number(i.value));const shipping=Number(q.querySelector('[data-qs]').value);
    if(!confirm('Prijs bevestigen voor '+qid+'? De klant krijgt een mail met de prijs en de betaallink.'))return;
    e.target.disabled=true;try{const r=await api('/api/admin/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order:qid,lines,shipping,note:q.querySelector('[data-qn]').value})});alert(r.via==='mollie'?'Verstuurd: de klant kreeg een betaallink van '+eur(r.total_incl)+'.':'Mollie lukte (nog) niet. De klant kreeg de gegevens voor een overschrijving van '+eur(r.total_incl)+'.');}catch(err){alert(err.message);}loadOrders();return;}
  const f=e.target.dataset&&e.target.dataset.f;if(f){flt=f;renderOrders();return;}
  const id=e.target.dataset&&e.target.dataset.id,s=e.target.dataset&&e.target.dataset.s;if(!id||!s)return;
  let tracking='';if(s==='shipped'){tracking=prompt('Track & trace-link (mag leeg blijven):','')||'';}
  else if(!confirm('Status van '+id+' wijzigen? De klant krijgt een mail.'))return;
  e.target.disabled=true;try{await api('/api/admin/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order:id,status:s,tracking_url:tracking})});}catch(err){alert(err.message);}loadOrders();});

/* ---------- producten ---------- */
let CAT=null,cur=null;
const img=u=>/^assets\\//.test(u)?'${String((env && (env.ASSET_BASE || env.SITE_URL)) || '').replace(/'/g, '')}/'+u:u;
async function loadProducts(){CAT=await api('/api/admin/catalog');renderPlist();pMode();}
const PSEL=new Set();
function pVisible(){const q=($('#pq').value||'').toLowerCase().trim(),f=$('#pf').value,c=$('#pcat').value;return CAT.products.map((p,i)=>i).filter(i=>{const p=CAT.products[i];return(!q||(p.title+' '+p.category+' '+p.slug).toLowerCase().includes(q))&&(!f||(f==='on')===!!p.active)&&(!c||p.category===c);});}
function pBar(){const n=PSEL.size;$('#pselc').textContent=n+' geselecteerd';['pon','poff','prm','pclr','ppr','preq','pshow'].forEach(id=>$('#'+id).disabled=!n);const vis=pVisible();$('#pselall').textContent=vis.length&&vis.every(i=>PSEL.has(CAT.products[i].slug))?'Niets selecteren':'Alles selecteren ('+vis.length+')';}
function renderPlist(){const cs=$('#pcat'),cv=cs.value;cs.innerHTML='<option value="">Alle categorieën</option>'+[...new Set(CAT.products.map(p=>p.category))].map(c=>'<option'+(c===cv?' selected':'')+'>'+esc(c)+'</option>').join('');
  for(const sl of [...PSEL])if(!CAT.products.some(p=>p.slug===sl))PSEL.delete(sl);
  const vis=pVisible();
  $('#plist').innerHTML=vis.length?vis.map(i=>{const p=CAT.products[i],on=PSEL.has(p.slug);return '<div class="card pcard'+(on?' sel':'')+(p.active?'':' off')+'" data-i="'+i+'"><input type="checkbox" class="pchk" title="Selecteren"'+(on?' checked':'')+'>'+(p.images[0]?'<img src="'+esc(img(p.images[0]))+'">':'')+'<div class="row"><b>'+esc(p.title)+'</b>'+(p.active?'':'<span class="badge">verborgen</span>')+(p.price_request||CAT.price_mode==='request'?'<span class="badge req">op aanvraag</span>':'')+'</div><div class="muted">'+esc(p.category)+' · '+eur(p.price)+(p.stock!==null?' · voorraad '+p.stock:'')+'</div></div>';}).join(''):'<p class="muted">Geen producten gevonden.</p>';
  document.querySelectorAll('.pcard').forEach(c=>{const i=+c.dataset.i,ch=c.querySelector('.pchk');
    ch.onclick=e=>{e.stopPropagation();const sl=CAT.products[i].slug;ch.checked?PSEL.add(sl):PSEL.delete(sl);c.classList.toggle('sel',ch.checked);pBar();};
    c.onclick=e=>{if(e.shiftKey||e.ctrlKey||e.metaKey){ch.click();return;}edit(i);};});
  pBar();}
$('#pq').oninput=renderPlist;$('#pf').onchange=$('#pcat').onchange=renderPlist;
$('#pselall').onclick=()=>{const vis=pVisible().map(i=>CAT.products[i].slug);if(vis.length&&vis.every(s=>PSEL.has(s)))vis.forEach(s=>PSEL.delete(s));else vis.forEach(s=>PSEL.add(s));renderPlist();};
$('#pclr').onclick=()=>{PSEL.clear();renderPlist();};
async function pBulk(fn,msg){const before=JSON.stringify(CAT);fn();try{const r=await api('/api/admin/catalog',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(CAT)});CAT=r.catalog;PSEL.clear();renderPlist();$('#pbmsg').innerHTML='<span class="ok">'+msg+' ✓</span>';setTimeout(()=>{$('#pbmsg').innerHTML='';},4000);}catch(e){CAT=JSON.parse(before);renderPlist();$('#pbmsg').innerHTML='<span class="err">'+esc(e.message)+'</span>';}}
$('#pon').onclick=()=>{const n=PSEL.size;pBulk(()=>CAT.products.forEach(p=>{if(PSEL.has(p.slug))p.active=true;}),n+' product(en) zichtbaar gemaakt');};
$('#poff').onclick=()=>{const n=PSEL.size;pBulk(()=>CAT.products.forEach(p=>{if(PSEL.has(p.slug))p.active=false;}),n+' product(en) verborgen');};
function pMode(){const r=CAT.price_mode==='request';$('#pmv').classList.toggle('on',!r);$('#pmr').classList.toggle('on',r);$('#pmtxt').textContent=r?'Klanten zien nergens prijzen en sturen een aanvraag; jij bevestigt de prijs met een betaallink.':'Prijzen zijn zichtbaar, behalve bij producten met "op aanvraag".';}
async function setMode(m){if(CAT.price_mode===m)return;if(!confirm(m==='request'?'Alle prijzen in de webshop verbergen? Klanten sturen dan een aanvraag.':'Alle prijzen in de webshop weer tonen? (Producten met "op aanvraag" blijven verborgen.)'))return;await pBulk(()=>{CAT.price_mode=m;},m==='request'?'Alle prijzen staan op aanvraag':'Prijzen zijn zichtbaar');pMode();}
$('#pmv').onclick=()=>setMode('visible');$('#pmr').onclick=()=>setMode('request');
$('#preq').onclick=()=>{const n=PSEL.size;pBulk(()=>CAT.products.forEach(p=>{if(PSEL.has(p.slug))p.price_request=true;}),n+' product(en) op prijs op aanvraag gezet');};
$('#pshow').onclick=()=>{const n=PSEL.size,all=CAT.price_mode==='request';
  if(all&&!confirm('Nu staan alle prijzen op aanvraag. De prijs van de '+n+' geselecteerde product(en) wordt zichtbaar; de andere producten blijven op aanvraag. Doorgaan?'))return;
  pBulk(()=>{if(all){CAT.price_mode='visible';CAT.products.forEach(p=>{p.price_request=!PSEL.has(p.slug);});}else CAT.products.forEach(p=>{if(PSEL.has(p.slug))p.price_request=false;});},'Prijs zichtbaar bij '+n+' product(en)').then(pMode);};
const ppCalc=(old)=>{const m=$('#ppm').value,v=Number($('#ppv').value);let n=m==='set'?v:m==='pct'?old*(1+v/100):old+v;if($('#pp95').checked&&n>1)n=Math.max(0.95,Math.round(n)-0.05);return Math.round(n*100)/100;};
function ppHelp(){const sel=CAT.products.filter(p=>PSEL.has(p.slug));if(!sel.length||$('#ppv').value===''){$('#pphelp').textContent='';return;}const ex=sel.slice(0,3).map(p=>p.title+': '+eur(p.price)+' → '+eur(ppCalc(p.price))).join(' · ');$('#pphelp').textContent='Voorbeeld: '+ex+(sel.length>3?' …':'');}
$('#ppr').onclick=()=>{$('#pprice').hidden=false;$('#ppv').focus();ppHelp();};$('#ppx').onclick=()=>{$('#pprice').hidden=true;};
$('#ppm').onchange=$('#ppv').oninput=$('#pp95').onchange=ppHelp;
$('#ppgo').onclick=()=>{if($('#ppv').value===''){$('#ppv').focus();return;}const sel=CAT.products.filter(p=>PSEL.has(p.slug));const bad=sel.find(p=>!(ppCalc(p.price)>0));if(bad){alert('De nieuwe prijs van "'+bad.title+'" zou '+eur(ppCalc(bad.price))+' worden. Een prijs moet groter zijn dan € 0.');return;}
  if(!confirm('Prijs aanpassen van '+sel.length+' product(en)?'))return;const n=sel.length;pBulk(()=>sel.forEach(p=>{p.price=ppCalc(p.price);}),'Prijs aangepast bij '+n+' product(en)').then(()=>{$('#pprice').hidden=true;$('#ppv').value='';});};
$('#prm').onclick=()=>{const n=PSEL.size,names=CAT.products.filter(p=>PSEL.has(p.slug)).map(p=>'• '+p.title);if(!confirm(n+' product(en) definitief verwijderen?\\n\\n'+names.slice(0,15).join('\\n')+(names.length>15?'\\n… en '+(names.length-15)+' meer':'')+'\\n\\nTip: "Verbergen" kan je later terugdraaien, verwijderen niet.'))return;pBulk(()=>{CAT.products=CAT.products.filter(p=>!PSEL.has(p.slug));},n+' product(en) verwijderd');};
$('#padd').onclick=()=>{CAT.products.push({slug:'nieuw-product-'+Date.now().toString(36),title:'Nieuw product',category:CAT.categories[0]||'',short:'',description:'',price:10,images:[],active:false,stock:null,lead_time:'3 à 5 werkdagen',max_qty:50,variants:[],fields:[]});edit(CAT.products.length-1);};
function edit(i){cur=i;const p=CAT.products[i];
  $('#plist').hidden=true;$('#padd').hidden=true;$('#ptools').hidden=true;$('#pbulk').hidden=true;$('#pmode').hidden=true;
  $('#pedit').innerHTML='<div class="card"><div class="row"><h2 style="margin:0">'+esc(p.title)+'</h2><span><button class="sec" id="pback">← Terug</button> <button class="sec" id="pdup">Dupliceren</button> <button id="psave">Opslaan</button></span></div>'
  +'<div class="grid"><div><label>Titel</label><input data-k="title" value="'+esc(p.title)+'"></div><div><label>Korte naam (in de link)</label><input data-k="slug" value="'+esc(p.slug)+'"></div>'
  +'<div><label>Categorie</label><input data-k="category" list="cats" value="'+esc(p.category)+'"><datalist id="cats">'+CAT.categories.map(c=>'<option value="'+esc(c)+'">').join('')+'</datalist></div>'
  +'<div><label>Prijs per stuk (€)</label><input data-k="price" type="number" step="0.01" min="0" value="'+p.price+'"></div>'
  +'<div><label>Voorraad (leeg = onbeperkt)</label><input data-k="stock" type="number" min="0" value="'+(p.stock??'')+'"></div>'
  +'<div><label>Levertijd</label><input data-k="lead_time" value="'+esc(p.lead_time)+'"></div>'
  +'<div><label>Max. aantal per bestelling</label><input data-k="max_qty" type="number" min="1" value="'+p.max_qty+'"></div>'
  +'<div><label>Prijs op aanvraag</label><select data-k="price_request"><option value="0"'+(p.price_request?'':' selected')+'>Nee, prijs tonen</option><option value="1"'+(p.price_request?' selected':'')+'>Ja, klant vraagt prijs aan</option></select></div>'
  +'<div><label>Zichtbaar in de shop</label><select data-k="active"><option value="1"'+(p.active?' selected':'')+'>Ja</option><option value="0"'+(p.active?'':' selected')+'>Nee, verborgen</option></select></div></div>'
  +'<label>Korte omschrijving</label><input data-k="short" value="'+esc(p.short)+'"><label>Volledige omschrijving</label><textarea data-k="description" rows="4">'+esc(p.description)+'</textarea>'
  +'<label>Foto\\'s (eerste = hoofdfoto)</label><div class="thumbs">'+p.images.map((u,j)=>'<div><img src="'+esc(img(u))+'"><button class="del" data-rmimg="'+j+'">×</button>'+(j?'<button class="sec mainbtn" data-main="'+j+'" title="Maak hoofdfoto">★</button>':'<span class="mainlbl">hoofdfoto</span>')+'</div>').join('')+'</div><label class="dropz" id="pdrop"><input type="file" id="pimg" accept="image/jpeg,image/png,image/webp" multiple hidden><b>Sleep foto\\'s hierheen</b> of klik om te kiezen <span id="pimgs" class="muted"></span></label>'
  +'<h3>Keuzes (bv. maat, kleur)</h3>'+p.variants.map((v,j)=>'<div class="sub"><div class="row"><input style="max-width:220px" data-v="'+j+'" data-vk="name" value="'+esc(v.name)+'"><button class="del" data-rmv="'+j+'">Verwijder keuze</button></div><label>Waarden — één per regel, meerprijs na |  (bv. XXL|2)</label><textarea rows="3" data-v="'+j+'" data-vk="values">'+esc(v.values.map(x=>x.label+(x.extra?'|'+x.extra:'')).join('\\n'))+'</textarea></div>').join('')
  +'<button class="sec" id="addv">+ Keuze toevoegen</button>'
  +'<h3>Personalisatie</h3>'+p.fields.map((f,j)=>'<div class="sub"><div class="grid"><div><label>Label</label><input data-f2="'+j+'" data-fk="label" value="'+esc(f.label)+'"></div><div><label>Soort</label><select data-f2="'+j+'" data-fk="type">'+[['text','Korte tekst'],['textarea','Lange tekst'],['image','Foto / logo opladen']].map(([v,l])=>'<option value="'+v+'"'+(f.type===v?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'
    +'<div><label>Verplicht</label><select data-f2="'+j+'" data-fk="required"><option value="1"'+(f.required?' selected':'')+'>Ja</option><option value="0"'+(f.required?'':' selected')+'>Nee</option></select></div>'
    +'<div><label>Max. tekens</label><input type="number" data-f2="'+j+'" data-fk="max" value="'+f.max+'"></div><div><label>Meerprijs (€)</label><input type="number" step="0.01" data-f2="'+j+'" data-fk="extra" value="'+f.extra+'"></div></div>'
    +'<label>Hulptekst</label><input data-f2="'+j+'" data-fk="help" value="'+esc(f.help)+'"><p><button class="del" data-rmf="'+j+'">Verwijder veld</button></p></div>').join('')
  +'<button class="sec" id="addf">+ Personalisatieveld toevoegen</button>'
  +'<h3>Live ontwerper</h3><p class="muted" style="font-size:13px">Klanten ontwerpen dit artikel zelf op een voorbeeld. Sjabloon: tshirt, hoodie, mok, draagtas, pet of boxer. Kleuren: kleurnaam = hexcode (dezelfde namen als bij de keuze "Kleur"). Laat leeg om de ontwerper uit te zetten.</p>'
  +'<label>Ontwerper (instellingen)</label><textarea rows="8" id="pdesign" style="font-family:monospace;font-size:12px">'+esc(p.designer?JSON.stringify(p.designer,null,1):'')+'</textarea>'
  +'<p class="row"><button class="del" id="pdel">Product verwijderen</button><span><span id="pmsg"></span> <button id="psave2">Opslaan</button></span></p></div>';
  const P=()=>CAT.products[cur];
  $('#pedit').querySelectorAll('[data-k]').forEach(el=>el.oninput=el.onchange=()=>{const k=el.dataset.k;let v=el.value;if(k==='price')v=Number(v);if(k==='max_qty')v=Number(v);if(k==='stock')v=v===''?null:Number(v);if(k==='active'||k==='price_request')v=v==='1';P()[k]=v;});
  $('#pedit').querySelectorAll('[data-vk]').forEach(el=>el.oninput=()=>{const v=P().variants[+el.dataset.v];if(el.dataset.vk==='name')v.name=el.value;else v.values=el.value.split('\\n').map(s=>s.trim()).filter(Boolean).map(s=>{const[a,b]=s.split('|');return{label:a.trim(),extra:Number((b||'0').replace(',','.'))||0};});});
  $('#pedit').querySelectorAll('[data-fk]').forEach(el=>el.oninput=el.onchange=()=>{const f=P().fields[+el.dataset.f2],k=el.dataset.fk;f[k]=k==='required'?el.value==='1':['max','extra'].includes(k)?Number(el.value):el.value;});
  $('#pedit').querySelectorAll('[data-rmimg]').forEach(b=>b.onclick=()=>{P().images.splice(+b.dataset.rmimg,1);edit(cur);});
  $('#pedit').querySelectorAll('[data-rmv]').forEach(b=>b.onclick=()=>{P().variants.splice(+b.dataset.rmv,1);edit(cur);});
  $('#pedit').querySelectorAll('[data-rmf]').forEach(b=>b.onclick=()=>{P().fields.splice(+b.dataset.rmf,1);edit(cur);});
  $('#addv').onclick=()=>{P().variants.push({name:'Kleur',values:[]});edit(cur);};
  $('#addf').onclick=()=>{P().fields.push({id:'veld'+(P().fields.length+1),label:'Tekst',type:'text',required:false,max:40,extra:0,help:''});edit(cur);};
  $('#pback').onclick=async()=>{await loadProducts();$('#pedit').innerHTML='';$('#plist').hidden=false;$('#padd').hidden=false;$('#ptools').hidden=false;$('#pbulk').hidden=false;$('#pmode').hidden=false;};
  $('#pdel').onclick=()=>{if(!confirm('Product "'+P().title+'" verwijderen?'))return;CAT.products.splice(cur,1);save(true);};
  $('#pdesign').oninput=()=>{const v=$('#pdesign').value.trim();try{P().designer=v?JSON.parse(v):null;$('#pdesign').style.borderColor='';}catch{$('#pdesign').style.borderColor='#ff8080';}};
  $('#psave').onclick=$('#psave2').onclick=()=>save(false);
  const addImgs=async files=>{if(!files.length)return;$('#pimgs').textContent='Opladen…';const urls=await uploadImages([...files]);P().images.push(...urls);P().images=P().images.slice(0,8);edit(cur);};
  $('#pimg').onchange=e=>addImgs(e.target.files);
  const dz=$('#pdrop');dz.ondragover=e=>{e.preventDefault();dz.classList.add('over');};dz.ondragleave=()=>dz.classList.remove('over');dz.ondrop=e=>{e.preventDefault();dz.classList.remove('over');addImgs(e.dataTransfer.files);};
  $('#pedit').querySelectorAll('[data-main]').forEach(b=>b.onclick=()=>{const j=+b.dataset.main;const [u]=P().images.splice(j,1);P().images.unshift(u);edit(cur);});
  $('#pdup').onclick=()=>{edit(dupProduct(cur));$('#pmsg').innerHTML='<span class="ok">Kopie gemaakt (nog verborgen). Pas aan en klik op Opslaan.</span>';};
}
async function save(back){try{const r=await api('/api/admin/catalog',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(CAT)});CAT=r.catalog;if(back){$('#pedit').innerHTML='';$('#plist').hidden=false;$('#padd').hidden=false;$('#ptools').hidden=false;$('#pbulk').hidden=false;$('#pmode').hidden=false;renderPlist();}else{$('#pmsg').innerHTML='<span class="ok">Opgeslagen ✓</span>';}}catch(e){$('#pmsg')?($('#pmsg').innerHTML='<span class="err">'+esc(e.message)+'</span>'):alert(e.message);}}
${ADMIN_EXTRA}
function start(){$('#login').hidden=true;$('#app').hidden=false;loadOrders();}
if(KEY)api('/api/admin/orders').then(start).catch(logout);else logout();
</script></body></html>`;
}
