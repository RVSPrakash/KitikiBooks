/* =====================================================================
   Kitiki storefront — bilingual (తెలుగు / English) single-page app
   Hash routing (works from file://). Data lives in localStorage; the
   admin panel at #/admin edits it.
   ===================================================================== */
'use strict';

/* ---------------- tiny helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* First aksharam of a name (e.g. శ్రీశ్రీ → శ్రీ, త్రిపురనేని → త్రి, సత్యం → స). Slicing code points
   breaks conjuncts and leaves a dangling virama (శ్) that renders off-centre in round avatars. */
const initial = n => {
  const t = [...String(n || '').replace(/[^\u0C00-\u0C7F]/g, '')];
  if (!t.length) return [...String(n || '?').trim()][0] || '?';
  const cons = c => /[\u0C15-\u0C39\u0C58-\u0C5A]/.test(c), mark = c => /[\u0C00-\u0C04\u0C3C\u0C3E-\u0C4C\u0C55\u0C56\u0C62\u0C63]/.test(c);
  let i = 1;
  while (t[i] === '\u0C4D' && cons(t[i + 1] || '')) i += 2;
  while (i < t.length && mark(t[i])) i++;
  return t.slice(0, i).join('');
};
const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
const slugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { toast(T('⚠️ బ్రౌజర్ స్టోరేజ్ నిండింది. చిన్న ఫోటోలు వాడండి లేదా Data → Export చేయండి.', '⚠️ Browser storage is full. Use smaller photos or image links, or export a backup.')); return false; }
  }
};
const K = {books:'kitiki-books-v2', cart:'kitiki-cart', wish:'kitiki-wish', orders:'kitiki-orders', reviews:'kitiki-reviews',
  recent:'kitiki-recent', user:'kitiki-user', settings:'kitiki-settings', lantern:'kitiki-lantern', lang:'kitiki-lang', alerts:'kitiki-alerts'};

/* ---------------- language ---------------- */
let LANG = store.get(K.lang, 'te');
const T = (te, en) => LANG === 'en' ? en : te;
const bt = b => LANG === 'en' ? (b.en || b.t) : b.t;                       // title
const ba = b => LANG === 'en' ? (b.ae || b.a) : b.a;                       // author
const bbl = b => LANG === 'en' ? (b.blurbEn || b.blurb) : b.blurb;         // one-line blurb
const bab = b => LANG === 'en' ? (b.aboutEn || b.blurbEn || b.about || b.blurb) : (b.about || b.blurb);
/* Book language (the language a book is WRITTEN in; separate from the site's UI language toggle).
   b.lang is 'తెలుగు' | 'English' | 'తెలుగు + English' (bilingual books count as both). */
const bookLang = b => /english/i.test(b.lang || '') ? (/తెలుగు|telugu/i.test(b.lang) ? 'bi' : 'en') : 'te';
const inBookLang = (b, k) => !k || bookLang(b) === k || bookLang(b) === 'bi';
const BOOK_LANGS = [{k: 'te', te: 'తెలుగు', en: 'Telugu', glyph: 'అ'}, {k: 'en', te: 'ఇంగ్లీష్', en: 'English', glyph: 'A'}];
const blName = k => { const l = BOOK_LANGS.find(x => x.k === k); return l ? T(l.te, l.en) : ''; };
const blBooks = k => T(k === 'en' ? 'ఇంగ్లీష్ పుస్తకాలు' : 'తెలుగు పుస్తకాలు', k === 'en' ? 'English books' : 'Telugu books');
const langLabel = b => ({te: T('తెలుగు', 'Telugu'), en: 'English', bi: T('తెలుగు + English', 'Telugu + English')})[bookLang(b)];
const authorName = a => { if (LANG !== 'en') return a; const b = BOOKS.find(x => x.a === a); return (b && b.ae) || AUTHOR_EN[a] || a; };
const plName = p => T(p.te, p.name), plDesc = p => T(p.d, p.dEn), moodL = m => T(m.l, m.en), regName = r => T(r.te, r.en);
const stepName = s => T(s[2], s[3]);
const books = n => LANG === 'en' ? `${n} ${n === 1 ? 'book' : 'books'}` : `${n} ${n === 1 ? 'పుస్తకం' : 'పుస్తకాలు'}`;

/* ---------------- state ---------------- */
let BOOKS = store.get(K.books, null) || JSON.parse(JSON.stringify(SEED));
BOOKS.forEach(b => {                                 // migrate older saved catalogues
  const s = SEED.find(x => x.id === b.id && x.t === b.t);
  if (!b.ae) b.ae = AUTHOR_EN[b.a] || (s && s.ae) || '';
  if (!b.blurbEn && s) b.blurbEn = s.blurbEn;
  if (!b.aboutEn && s) b.aboutEn = s.aboutEn;
});
if (store.get(K.books, null) && !store.get('kitiki-seed-english', false)) {   // add the English starter titles once
  let next = Math.max(0, ...BOOKS.map(b => b.id)) + 1;
  SEED.filter(s => s.lang !== 'తెలుగు' && !BOOKS.some(b => b.slug === s.slug)).forEach(s => {
    const b = JSON.parse(JSON.stringify(s)); if (BOOKS.some(x => x.id === b.id)) b.id = next++; BOOKS.push(b);
  });
  store.set(K.books, BOOKS); store.set('kitiki-seed-english', true);
}
let S = Object.assign({}, DEFAULT_SETTINGS, store.get(K.settings, {}));
if ('adminPin' in S) { delete S.adminPin; S.adminPinHash = DEFAULT_SETTINGS.adminPinHash; const sv = store.get(K.settings, null); if (sv) { delete sv.adminPin; delete sv.adminPinHash; store.set(K.settings, sv); } }
if (S.wa === '910000000000') { S.wa = DEFAULT_SETTINGS.wa; const sv = store.get(K.settings, null); if (sv) { sv.wa = S.wa; store.set(K.settings, sv); } }
if (!store.get('kitiki-free-799', false)) {          // free-delivery threshold raised ₹499 -> ₹799 (only replaces the OLD default)
  if (+S.free === 499) { S.free = 799; const saved = store.get(K.settings, null); if (saved) { saved.free = 799; store.set(K.settings, saved); } }
  store.set('kitiki-free-799', true);
}
let cart = store.get(K.cart, {});
let wish = new Set(store.get(K.wish, []));
let orders = store.get(K.orders, []);
let reviews = store.get(K.reviews, {});
let recent = store.get(K.recent, []);
let user = store.get(K.user, null);
/* Back-in-stock waitlist: {id, book, name, contact, ch:'wa'|'email', at, status:'waiting'|'notified'|'cancelled', nAt, via, mine, seen} */
let alerts = store.get(K.alerts, []);
const saveAlerts = () => store.set(K.alerts, alerts);
const watching = id => alerts.find(a => a.book === +id && a.mine && a.status === 'waiting');
const waitCount = id => alerts.filter(a => a.book === +id && a.status === 'waiting').length;
let coupon = null;
const byId = id => BOOKS.find(b => b.id === +id);
const bySlug = s => BOOKS.find(b => b.slug === s) || byId(s);
const saveBooks = () => store.set(K.books, BOOKS);
function cleanCart() { for (const id in cart) if (!byId(id) || cart[id] <= 0) delete cart[id]; wish = new Set([...wish].filter(byId)); }
cleanCart();

/* ---------------- Chilaka the parrot (SVG) ---------------- */
function parrotSVG(cls = '') {
  return `<svg class="${cls}" viewBox="12 14 72 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="#1F1A17" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M56,92 C64,114 70,132 76,152 L68,151 C61,132 55,114 48,98 Z" fill="#2E8B57"/>
    <path d="M50,96 C55,116 58,134 60,150 L53,149 C50,132 46,116 43,100 Z" fill="#2A7F86"/>
    <path d="M50,40 C70,40 79,62 75,84 C71,102 55,108 44,101 C33,93 31,70 35,58 C38,48 43,40 50,40 Z" fill="#3FA34D"/>
    <path d="M39,62 C35,78 39,94 47,100 C43,86 43,72 46,62 Z" fill="#8BD17C" stroke="none"/>
    <g class="p-wing"><path d="M55,51 C73,55 78,78 71,97 C65,101 58,99 56,93 C60,80 60,66 55,51 Z" fill="#2E8B57"/>
    <path d="M60,66 C66,72 68,80 67,88 M58,78 C62,82 63,88 62,93" fill="none" stroke-width="1.8" opacity=".6"/></g>
    <circle cx="44" cy="35" r="16.5" fill="#3FA34D"/>
    <path d="M31,44 C38,53 52,55 61,46" fill="none" stroke="#E86A8A" stroke-width="3.2"/>
    <path d="M31,41 C38,50 52,52 61,43" fill="none"/>
    <path d="M31,28 C21,28 16,37 21,47 C23,42 27,40 31,40 Z" fill="#D7263D"/>
    <path d="M23,45 C26,48 30,48 32,45" fill="none" stroke-width="2"/>
    <path d="M42,101 L40,108 M48,102 L48,108" fill="none" stroke="#7B4B2A" stroke-width="3.2"/>
  </g>
  <circle cx="39" cy="31" r="5" fill="#FFFDF7" stroke="#1F1A17" stroke-width="1.6"/><circle cx="38.2" cy="31" r="2.7" fill="#1F1A17"/><circle cx="37.3" cy="30" r="1" fill="#fff"/></svg>`;
}
const parrotArt = (bob = true) => `<span class="parrot-art ${bob ? 'bob' : ''}">${parrotSVG()}</span>`;

/* ---------------- covers ---------------- */
const PAL = [['#1F6B57','#FFF1CC','#E8A317'],['#B83227','#FBF4E4','#E8A317'],['#7B4B2A','#FBF4E4','#E8A317'],['#E8A317','#0F4537','#B83227'],
 ['#0F4537','#FFF1CC','#3FA34D'],['#2F3A6B','#FBF4E4','#E8A317'],['#5B2A4C','#FBF4E4','#E8A317'],['#2A7F86','#FBF4E4','#FFF1CC'],['#C4622D','#FBF4E4','#0F4537']];
function wrapTitle(t) {
  const w = t.split(' '); if (t.length <= 9 || w.length === 1) return [t];
  let best = [t], diff = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), d = Math.abs(a.length - b.length); if (d < diff) { diff = d; best = [a, b]; } }
  return best;
}
let cvSeq = 0;
const coverAuthor = b => bookLang(b) === 'te' ? b.a : (b.ae || b.a);   // an English book's cover carries the English author name
function genCover(b) {
  const [bg, fg, ac] = PAL[(b.id * 7) % PAL.length], st = b.id % 6, u = 'cv' + (cvSeq++);
  let m = '';
  if (st === 0) m = `<circle cx="100" cy="120" r="42" fill="${ac}"/>` + [...Array(9)].map((_, i) => { const a = (-170 + i * 20) * Math.PI / 180; return `<line x1="${100 + 52 * Math.cos(a)}" y1="${120 + 52 * Math.sin(a)}" x2="${100 + 70 * Math.cos(a)}" y2="${120 + 70 * Math.sin(a)}" stroke="${ac}" stroke-width="6" stroke-linecap="round"/>`; }).join('') + `<rect x="20" y="120" width="160" height="50" fill="${bg}"/><line x1="30" y1="121" x2="170" y2="121" stroke="${fg}" stroke-width="2" opacity=".5"/>`;
  else if (st === 1) m = `<pattern id="${u}" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="2" fill="${fg}" opacity=".35"/></pattern><rect x="10" y="30" width="180" height="130" fill="url(#${u})"/>` + [0, 90, 180, 270].map(r => `<path transform="rotate(${r} 100 98)" d="M100 98 C82 80 82 56 100 50 C118 56 118 80 100 98Z" fill="none" stroke="${ac}" stroke-width="4"/>`).join('') + [45, 135, 225, 315].map(r => `<circle transform="rotate(${r} 100 98)" cx="100" cy="64" r="4" fill="${ac}"/>`).join('') + `<circle cx="100" cy="98" r="6" fill="${ac}"/>`;
  else if (st === 2) m = `<path d="M0 22 Q100 44 200 22" stroke="${fg}" stroke-width="2" fill="none" opacity=".7"/>` + [...Array(7)].map((_, i) => { const x = 14 + i * 29, y = 22 + 22 * Math.sin(Math.PI * x / 200) * 0.9; return i % 2 ? `<circle cx="${x}" cy="${y + 6}" r="6" fill="${ac}"/>` : `<path d="M${x} ${y} C${x - 9} ${y + 12} ${x - 7} ${y + 28} ${x} ${y + 38} C${x + 7} ${y + 28} ${x + 9} ${y + 12} ${x} ${y}Z" fill="#3FA34D"/>`; }).join('') + `<rect x="62" y="80" width="76" height="76" rx="8" transform="rotate(45 100 118)" fill="none" stroke="${ac}" stroke-width="3"/><circle cx="100" cy="118" r="10" fill="${ac}"/>`;
  else if (st === 3) m = `<rect x="58" y="58" width="84" height="106" fill="${fg}" opacity=".12"/><rect x="58" y="58" width="84" height="106" fill="none" stroke="${ac}" stroke-width="5"/>${[79, 100, 121].map(x => `<line x1="${x}" y1="60" x2="${x}" y2="162" stroke="${ac}" stroke-width="3"/>`).join('')}<line x1="60" y1="108" x2="140" y2="108" stroke="${ac}" stroke-width="3"/><rect x="48" y="46" width="104" height="10" rx="3" fill="${ac}"/><rect x="46" y="164" width="108" height="8" rx="3" fill="${ac}"/>`;
  else if (st === 4) m = [0, 1, 2, 3].map(i => `<path d="M-10 ${80 + i * 20} Q15 ${68 + i * 20} 40 ${80 + i * 20} T90 ${80 + i * 20} T140 ${80 + i * 20} T190 ${80 + i * 20} T240 ${80 + i * 20}" stroke="${i % 2 ? fg : ac}" stroke-width="4" fill="none" opacity="${i % 2 ? .45 : .9}"/>`).join('') + `<path d="M120 60 l18 -14 l18 14 z" fill="${fg}" opacity=".8"/><line x1="138" y1="46" x2="138" y2="66" stroke="${fg}" stroke-width="2"/>`;
  else m = `<rect x="14" y="14" width="172" height="272" rx="6" fill="none" stroke="${ac}" stroke-width="3"/><rect x="22" y="22" width="156" height="256" rx="4" fill="none" stroke="${fg}" stroke-width="1" opacity=".5"/><path d="M100 60 L130 100 L100 140 L70 100Z" fill="none" stroke="${ac}" stroke-width="4"/><circle cx="100" cy="100" r="12" fill="${ac}"/><circle cx="100" cy="100" r="5" fill="${bg}"/>`;
  const t = b.t || 'పుస్తకం', lines = wrapTitle(t), fs = Math.max(18, Math.min(34, 250 / Math.max(...lines.map(l => l.length)))), ty = lines.length > 1 ? 198 : 212;
  const title = lines.map((l, i) => `<text x="100" y="${ty + i * (fs * 1.25)}" text-anchor="middle" font-family="Baloo Tammudu 2,Kohinoor Telugu,sans-serif" font-weight="800" font-size="${fs}" fill="${fg}">${esc(l)}</text>`).join('');
  return `<svg viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(bt(b))}"><rect width="200" height="300" fill="${bg}"/>${m}${title}<text x="100" y="272" text-anchor="middle" font-family="Kitiki Latin,Tiro Telugu,Telugu Sangam MN,serif" font-size="${Math.min(13, 300 / Math.max(1, [...coverAuthor(b)].length))}" fill="${fg}" opacity=".85">${esc(coverAuthor(b))}</text><rect width="9" height="300" fill="#000" opacity=".18"/><rect x="9" width="2" height="300" fill="#fff" opacity=".18"/></svg>`;
}
const cover = (b, which = 'front') => {
  const src = which === 'back' ? b.back : b.cover;
  return src ? `<img src="${esc(src)}" alt="${esc(bt(b))}" loading="lazy" style="width:100%;aspect-ratio:2/3;object-fit:cover;display:block">` : genCover(b);
};

/* ---------------- reviews & ratings ---------------- */
const revsFor = id => reviews[id] || [];
function rating(id) { const r = revsFor(id); if (!r.length) return null; return {avg: (r.reduce((s, x) => s + x.r, 0) / r.length).toFixed(1), n: r.length}; }
const starStr = v => '★'.repeat(Math.round(v)) + '☆'.repeat(5 - Math.round(v));

/* ---------------- money ---------------- */
const soldOutInBag = () => Object.keys(cart).map(Number).filter(id => byId(id) && byId(id).stock <= 0);
function totals(withCoupon = false) {
  const ids = Object.keys(cart).map(Number).filter(id => byId(id) && byId(id).stock > 0);
  ids.forEach(id => { if (cart[id] > byId(id).stock) cart[id] = byId(id).stock; });       // stock fell below what's in the bag
  const sub = ids.reduce((s, id) => s + byId(id).p * cart[id], 0);
  const cnt = ids.reduce((s, id) => s + cart[id], 0);
  const weight = ids.reduce((s, id) => s + (byId(id).weight || 250) * cart[id], 0);
  const dealOff = cnt >= S.dealN ? Math.round(sub * S.dealPct / 100) : 0;
  const couponOff = withCoupon && coupon ? Math.round((sub - dealOff) * coupon.pct / 100) : 0;
  const after = sub - dealOff - couponOff;
  const ship = cnt === 0 || after >= S.free ? 0 : S.shipFee;
  return {ids, sub, cnt, weight, dealOff, couponOff, ship, total: after + ship, after};
}
function arrival() {
  const f = d => d.toLocaleDateString('en-IN', {weekday: 'short', day: 'numeric', month: 'short'});
  const a = new Date(), b = new Date(); a.setDate(a.getDate() + +S.shipMin); b.setDate(b.getDate() + +S.shipMax);
  return `${f(a)} – ${f(b)}`;
}
const waLink = text => `https://wa.me/${S.wa}?text=${encodeURIComponent(text)}`;
/* WhatsApp order (used until Shopify checkout is connected): the full order as one message to the shop */
const orderAddr = o => [o.addr.line, o.addr.area, o.addr.city, o.addr.state, o.addr.pin].filter(Boolean).join(', ');
const orderLines = o => o.items.map((i, n) => { const b = byId(i.id); return `${n + 1}. ${b ? (b.en ? b.en + ' / ' : '') + b.t : i.t} × ${i.q} = ₹${i.p * i.q}`; }).join('\n');
const orderMessage = o => [`Namaskaram Kitiki! New order #${o.id}`, '', orderLines(o), '',
  `Items: ₹${o.sub}` + (o.dealOff ? ` · Bundle −₹${o.dealOff}` : '') + (o.couponOff ? ` · Coupon ${o.coupon} −₹${o.couponOff}` : '') + ` · Delivery: ${o.ship ? '₹' + o.ship : 'FREE'}`,
  `*Total: ₹${o.total}*`, '', `${o.name} · ${o.phone}${o.email ? ' · ' + o.email : ''}`, orderAddr(o),
  o.note ? `Note: ${o.note}` : '', o.gift ? `🎁 Gift${o.giftMsg ? ': "' + o.giftMsg + '"' : ''}` : '', '', 'Please confirm and send the UPI payment link.'].filter((l, i, a) => l || a[i - 1]).join('\n');
const nriLink = () => waLink('Namaskaram Kitiki! 🌍 I would like to place an NRI / international order. Country: ___ · Books (titles & copies): ___');
const fmtDate = (d, o = {day: 'numeric', month: 'short', year: 'numeric'}) => new Date(d).toLocaleDateString('en-IN', o);

/* ---------------- shared UI pieces ---------------- */
/* ---------------- out of stock: notify-me waitlist ---------------- */
function notifyForm(b) {
  const last = store.get('kitiki-notify', {}), me = user || {};
  return `<form class="notify-form" data-book="${b.id}" novalidate>
    <label>${T('మీ పేరు', 'Your name')}<input name="name" required maxlength="40" value="${esc(last.name || me.name || '')}" autocomplete="name"></label>
    <label>${T('WhatsApp నంబర్ లేదా Email', 'WhatsApp number or email')}<input name="contact" required maxlength="60" value="${esc(last.contact || me.phone || me.email || '')}" placeholder="98xxxxxx10 · you@mail.com" autocomplete="email" inputmode="email"></label>
    <div class="e">${T('సరైన ఫోన్ (10 అంకెలు లేదా +దేశ కోడ్) లేదా email ఇవ్వండి', 'Enter a valid phone (10 digits, or +country code) or an email')}</div>
    <button class="btn green block">🔔 ${T('స్టాక్ వచ్చాక నాకు చెప్పండి', 'Notify me when it’s back')}</button>
    <small class="sub">${T('స్టాక్ వచ్చినప్పుడు ఒక్క సందేశం మాత్రమే. స్పామ్ లేదు. <a href="#/page/privacy">గోప్యతా విధానం</a>', 'Just one message when it’s back. No spam. <a href="#/page/privacy">Privacy Policy</a>')}</small>
  </form>`;
}
function oosPanel(b) {
  const w = watching(b.id), n = waitCount(b.id);
  const alt = BOOKS.filter(x => x.id !== b.id && x.stock > 0).map(x => ({x, s: (x.a === b.a ? 3 : 0) + (x.pl === b.pl ? 2 : 0) + x.moods.filter(m => b.moods.includes(m)).length}))
    .sort((a, c) => c.s - a.s).slice(0, 3).map(o => o.x);
  return `<div class="oos" id="oos">
    <div class="oos-h"><span class="ic" aria-hidden="true">📭</span><div><b>${T('ఈ పుస్తకం ప్రస్తుతం అయిపోయింది', 'Sold out right now')}</b>
      <small>${b.restock ? T(`మళ్ళీ సుమారు ${fmtShort(b.restock)} నాటికి వస్తుంది`, `Expected back around ${fmtShort(b.restock)}`) : T('కొత్త కాపీలు తెప్పిస్తున్నాం', 'We’re getting fresh copies')}${n ? ' · ' + T(`${n} మంది ఎదురుచూస్తున్నారు`, `${n} ${n === 1 ? 'reader is' : 'readers are'} waiting`) : ''}</small></div></div>
    ${w ? `<div class="oos-on">✅ ${T(`స్టాక్ వచ్చిన వెంటనే ${esc(w.contact)} కి చెప్తాం.`, `We’ll tell you at ${esc(w.contact)} as soon as it’s back.`)} <button type="button" class="linkbtn" data-unnotify="${w.id}">${T('రద్దు చేయి', 'Cancel alert')}</button></div>` : notifyForm(b)}
    <div class="oos-more"><button class="btn ghost sm" data-wish="${b.id}">${wish.has(b.id) ? T('❤️ సేవ్ అయింది', '❤️ Saved') : T('🤍 సేవ్ చేయి', '🤍 Save')}</button><a class="btn ghost sm" target="_blank" rel="noopener" href="${waLink('Namaskaram Kitiki! Is this book coming back soon? ' + (b.en || b.t))}">💬 ${T('WhatsApp లో అడగండి', 'Ask on WhatsApp')}</a></div>
    ${alt.length ? `<div class="oos-alt"><h4>${T('ఇవి ఇప్పుడు స్టాక్‌లో ఉన్నాయి', 'In stock now, you may like')}</h4><div class="oos-alt-row">${alt.map(x => `<a href="#/book/${esc(x.slug)}">${cover(x)}<span>${esc(bt(x))}</span><b>${rs(x.p)}</b></a>`).join('')}</div></div>` : ''}
  </div>`;
}
function subscribe(b, name, contact) {
  name = name.trim(); contact = contact.trim();
  const isMail = contact.includes('@'), phone = contact.replace(/[\s()-]/g, '');
  if (!name || (isMail ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact) : !/^(\+\d{8,15}|[6-9]\d{9})$/.test(phone))) return false;
  const c = isMail ? contact.toLowerCase() : phone;
  const dup = alerts.find(a => a.book === b.id && a.contact === c && a.status === 'waiting');
  if (dup) dup.mine = true;
  else { alerts.push({id: Date.now(), book: b.id, name, contact: c, ch: isMail ? 'email' : 'wa', at: Date.now(), status: 'waiting', mine: true});
    fbSave('stockAlerts', {handle: b.slug, title: b.en || b.t, name, contact: isMail ? c : (c.startsWith('+') ? c : '+91' + c), ch: isMail ? 'email' : 'wa', status: 'waiting'}); }
  saveAlerts(); store.set('kitiki-notify', {name, contact: c});
  chilakaSay(T('🔔 గుర్తుపెట్టుకున్నా!', '🔔 Got it!'), T(`"${bt(b)}" వచ్చిన వెంటనే చెప్తా.`, `I’ll tell you the moment “${bt(b)}” is back.`));
  return true;
}
function unsubscribe(id) {
  const a = alerts.find(x => x.id === +id); if (!a) return;
  a.status = 'cancelled'; saveAlerts(); toast(T('అలర్ట్ తీసేశాం', 'Alert removed'));
  refreshButtons(a.book);
}
function openNotify(b) {
  const w = watching(b.id), m = $('#modal');
  m.classList.add('notify-modal');
  m.innerHTML = `<button class="x" data-close aria-label="${T('మూసేయి', 'Close')}">✕</button><div class="cv">${cover(b)}</div>
    <div><span class="pill-tag">📭 ${T('అయిపోయింది', 'Sold out')}</span><h3>${esc(bt(b))}</h3><div class="au">${esc(ba(b))}</div>
    ${w ? `<p class="oos-on" style="margin-top:14px">✅ ${T(`స్టాక్ వచ్చిన వెంటనే ${esc(w.contact)} కి చెప్తాం.`, `We’ll tell you at ${esc(w.contact)} as soon as it’s back.`)}</p><button type="button" class="btn ghost sm" data-unnotify="${w.id}" style="margin-top:12px">${T('అలర్ట్ రద్దు చేయి', 'Cancel this alert')}</button>`
      : `<p class="sub" style="margin:10px 0 14px">${T('మళ్ళీ స్టాక్ వచ్చిన వెంటనే మీకు ఒక సందేశం పంపుతాం.', 'We’ll send you one message the moment it’s back in stock.')}${b.restock ? ' ' + T(`సుమారు ${fmtShort(b.restock)} నాటికి వస్తుందని అనుకుంటున్నాం.`, `We expect it around ${fmtShort(b.restock)}.`) : ''}</p>${notifyForm(b)}`}</div>`;
  m.classList.add('on'); $('#scrim').classList.add('on');
  const f = m.querySelector('input[name=name]'); if (f && !f.value) setTimeout(() => f.focus(), 250);
}
function backInStock() {                              // in-site alert for readers on this device
  if (route.name === 'admin') return;
  const ready = alerts.filter(a => a.mine && !a.seen && a.status !== 'cancelled' && byId(a.book) && byId(a.book).stock > 0);
  if (!ready.length) return;
  ready.forEach(a => { a.seen = true; if (a.status === 'waiting') { a.status = 'notified'; a.nAt = Date.now(); a.via = 'site'; } });
  saveAlerts();
  const bs = [...new Set(ready.map(a => a.book))].map(byId), b = bs[0];
  let el = $('#backBanner');
  if (!el) { el = document.createElement('div'); el.id = 'backBanner'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.innerHTML = `<div class="bb-cv">${cover(b)}</div><div class="bb-t"><small>🎉 ${T('మళ్ళీ స్టాక్‌లో!', 'Back in stock!')}</small><b>${esc(bt(b))}</b>${bs.length > 1 ? `<span>${T(`మీ జాబితాలో ఇంకా ${bs.length - 1}`, `+ ${bs.length - 1} more from your list`)}</span>` : `<span>${esc(ba(b))}</span>`}</div>
    <div class="bb-a"><button class="btn sm" data-add="${b.id}" data-bb>${T('+ సంచిలో వేయి', '+ Add to bag')}</button><a href="${bs.length > 1 ? '#/account/alerts' : '#/book/' + b.slug}" data-bb-close class="linkbtn">${T('చూడండి', 'View')}</a></div>
    <button class="x" data-bb-close aria-label="${T('మూసేయి', 'Close')}">✕</button>`;
  setTimeout(() => el.classList.add('on'), 30);
}
const fmtShort = d => new Date(d).toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});
const notifyBtn = b => watching(b.id)
  ? `<button class="add notify on" data-notify="${b.id}" title="${T('మీకు గుర్తు చేస్తాం', 'We’ll tell you when it’s back')}">🔔 ${T('జాబితాలో ✓', 'On list ✓')}</button>`
  : `<button class="add notify" data-notify="${b.id}">🔔 ${T('చెప్పండి', 'Notify me')}</button>`;
function card(b, opts = {}) {
  const inBag = cart[b.id], rt = rating(b.id), out = b.stock <= 0;
  return `<article class="bk ${out ? 'out' : ''}" data-id="${b.id}">
    ${opts.num ? `<span class="num">${opts.num}</span>` : ''}
    ${out ? `<span class="tag" style="background:#555">${T('అయిపోయింది', 'Sold out')}</span>` : b.mrp > b.p ? `<span class="tag">${Math.round((1 - b.p / b.mrp) * 100)}% ${T('తగ్గింపు', 'off')}</span>` : ''}
    <a class="cv" href="#/book/${esc(b.slug)}" aria-label="${esc(bt(b))}">${cover(b)}</a>
    <button class="heart ${wish.has(b.id) ? 'on' : ''}" data-wish="${b.id}" aria-label="${T('సేవ్', 'Save')}">${wish.has(b.id) ? '❤️' : '🤍'}</button>
    ${bookLang(b) !== 'te' ? `<span class="ltag ${bookLang(b)}" title="${T('పుస్తకం భాష', 'Book language')}">${bookLang(b) === 'en' ? 'English' : T('తెలుగు + English', 'Telugu + English')}</span>` : ''}
    <h4><a href="#/book/${esc(b.slug)}">${esc(bt(b))}</a></h4>
    ${LANG === 'en' && b.t !== b.en ? `<div class="au" style="font-family:var(--serif);font-size:13px;opacity:.85">${esc(b.t)}</div>` : ''}
    <div class="au"><a class="au-link" href="#/books?author=${encodeURIComponent(b.a)}">${esc(ba(b))}</a></div>
    ${rt ? `<div class="stars">${starStr(rt.avg)}<span>${rt.avg} · ${rt.n}</span></div>` : ''}
    ${out ? `<div class="stockline out">${b.restock ? T(`మళ్ళీ ${fmtShort(b.restock)} నాటికి`, `Back around ${fmtShort(b.restock)}`) : T('మళ్ళీ త్వరలో', 'Back soon')}</div>` : b.stock <= 3 ? `<div class="stockline low">${T(`కేవలం ${b.stock} మిగిలాయి`, `Only ${b.stock} left`)}</div>` : ''}
    <div class="meta"><span class="price">${rs(b.p)}${b.mrp > b.p ? `<s>${rs(b.mrp)}</s>` : ''}</span>
    ${out ? notifyBtn(b) : `<button class="add ${inBag ? 'done' : ''}" data-add="${b.id}">${inBag ? T('✓ సంచిలో', '✓ In bag') : T('+ సంచి', '+ Add')}</button>`}</div>
  </article>`;
}
const row = list => `<div class="row">${list.map(b => card(b)).join('')}</div>`;
const section = (title, list, more) => list.length ? `<section class="blk"><div class="head"><div><h2>${title}</h2></div>${more ? `<a class="more" href="${more}">${T('అన్నీ చూడండి →', 'See all →')}</a>` : ''}</div>${row(list)}</section>` : '';
const crumbs = (...parts) => `<div class="crumbs"><a class="back" href="javascript:history.back()" aria-label="${T('వెనక్కి', 'Back')}">←</a><a href="#/">${T('హోమ్', 'Home')}</a>${parts.map((p, i) => i === parts.length - 1 ? ` › <b>${p[0]}</b>` : ` › <a href="${p[1]}">${p[0]}</a>`).join('')}</div>`;
const emptyState = (title, text, btn) => `<div class="empty-state">${parrotArt()}<h3>${title}</h3><p>${text}</p>${btn || `<a class="btn sm" href="#/books">${T('పుస్తకాలు చూద్దాం →', 'Browse books →')}</a>`}</div>`;

/* ---------------- toast ---------------- */
let tt;
function toast(h) { const t = $('#toast'); t.innerHTML = h; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }

/* =====================================================================
   ADD-TO-BAG CELEBRATION: flying cover → petal burst → Chilaka speaks
   ===================================================================== */
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const visibleBag = () => { const tb = $('#tabBag'); return tb && tb.getClientRects().length && getComputedStyle($('.tabbar')).display !== 'none' ? tb : $('#bagBtn'); };
function bagBump() { const bb = visibleBag(); bb.classList.remove('bump', 'bagglow'); void bb.offsetWidth; bb.classList.add('bump', 'bagglow'); }
function petal(kind, x, y, dist, dur, angle) {
  const p = document.createElement('div'); p.className = 'petal ' + kind; p.style.left = x + 'px'; p.style.top = y + 'px'; document.body.appendChild(p);
  const a = angle ?? Math.random() * Math.PI * 2, d = dist * (0.6 + Math.random() * 0.6), rot = Math.random() * 720 - 360;
  const an = p.animate([{transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1},
    {transform: `translate(calc(-50% + ${Math.cos(a) * d * .7}px), calc(-50% + ${Math.sin(a) * d * .7}px)) scale(1.1) rotate(${rot / 2}deg)`, opacity: 1, offset: .55},
    {transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 26}px)) scale(.8) rotate(${rot}deg)`, opacity: 0}],
    {duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)'});
  an.onfinish = () => p.remove();
}
function burst(x, y) { const k = ['leaf', 'marigold', 'spark', 'leaf', 'marigold', 'spark']; for (let i = 0; i < 18; i++) petal(k[i % k.length], x, y, 60 + Math.random() * 50, 900 + Math.random() * 450, (i / 18) * Math.PI * 2 + Math.random() * .3); }
function plusOne(r, n) {
  const e = document.createElement('div'); e.className = 'plus1'; e.textContent = `+${n} 📚`; e.style.left = (r.left + r.width / 2 - 22) + 'px'; e.style.top = (r.top - 4) + 'px'; document.body.appendChild(e);
  e.animate([{transform: 'translateY(0) scale(.6)', opacity: 0}, {transform: 'translateY(-18px) scale(1.1)', opacity: 1, offset: .3}, {transform: 'translateY(-46px) scale(1)', opacity: 0}], {duration: 1200, easing: 'ease-out'}).onfinish = () => e.remove();
}
function flyToBag(b, srcEl, n) {
  const bag = visibleBag(), tr = bag.getBoundingClientRect();
  if (reduceMotion || !srcEl || !tr.width) { bagBump(); return; }
  const src = (srcEl.closest('.bk') && srcEl.closest('.bk').querySelector('.cv')) || (route.name === 'book' && $('.gallery .slide.on')) || srcEl.closest('.deal-row') || srcEl;
  const r = src.getBoundingClientRect(); if (!r.width) { bagBump(); return; }
  const w = Math.min(r.width, 130, Math.max(60, r.width)), h = w * 1.5;
  const x0 = r.left + r.width / 2 - w / 2, y0 = r.top + Math.min(r.height, h) / 2 - h / 2;
  const dx = tr.left + tr.width / 2 - (x0 + w / 2), dy = tr.top + tr.height / 2 - (y0 + h / 2);
  const f = document.createElement('div'); f.className = 'flyer'; f.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px`; f.innerHTML = cover(b); document.body.appendChild(f);
  const lift = Math.min(170, Math.abs(dy) * .35 + 90);
  const an = f.animate([
    {transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1},
    {transform: `translate(${dx * .08}px,${-30}px) scale(1.08) rotate(-4deg)`, opacity: 1, offset: .15},
    {transform: `translate(${dx * .5}px,${dy * .5 - lift}px) scale(.62) rotate(-16deg)`, opacity: 1, offset: .55},
    {transform: `translate(${dx}px,${dy}px) scale(.1) rotate(14deg)`, opacity: .6}], {duration: 950, easing: 'cubic-bezier(.45,0,.4,1)'});
  for (let i = 0; i < 7; i++) setTimeout(() => { const fr = f.getBoundingClientRect(); if (f.isConnected && fr.width) petal(i % 2 ? 'spark' : 'leaf', fr.left + fr.width / 2, fr.top + fr.height / 2, 26, 600); }, 140 + i * 95);
  an.onfinish = () => { f.remove(); burst(tr.left + tr.width / 2, tr.top + tr.height / 2); bagBump(); plusOne(tr, n); };
}
let popT, popSeq = 0;
function chilakaSay(main, sub) {
  const el = $('#chilakaPop');
  el.querySelector('.say').innerHTML = `${main}${sub ? `<small>${sub}</small>` : ''}`;
  el.classList.remove('on', 'leave'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(popT); const me = ++popSeq;
  popT = setTimeout(() => { if (me !== popSeq) return; el.classList.add('leave'); setTimeout(() => { if (me === popSeq) el.classList.remove('on', 'leave'); }, 800); }, 2700);
}
const PICK_LINES = [['భలే ఎంపిక! 👏', 'Great pick! 👏'], ['సంచిలో పడింది! 📚', 'Into the bag! 📚'], ['ఈ కథ మీకు నచ్చుతుంది 💛', 'You’ll love this one 💛'], ['ఇంకోటి వేద్దామా? 😉', 'One more, maybe? 😉']];

/* ---------------- counts & persistence ---------------- */
function sync() {
  cleanCart();
  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  [['#bagCount', n], ['#bagCount2', n], ['#wishCount', wish.size]].forEach(([s, v]) => { const e = $(s); if (e) { e.textContent = v; e.classList.toggle('on', v > 0); } });
  store.set(K.cart, cart); store.set(K.wish, [...wish]);
  miniBag();
}
function refreshButtons(id) {
  $$(`[data-add="${id}"]`).forEach(b => { if (b.classList.contains('add')) { b.classList.toggle('done', !!cart[id]); b.textContent = cart[id] ? T('✓ సంచిలో', '✓ In bag') : T('+ సంచి', '+ Add'); } });
  $$(`.add[data-notify="${id}"]`).forEach(n => { const b = byId(id); if (b) n.outerHTML = notifyBtn(b); });
  $$(`.heart[data-wish="${id}"]`).forEach(h => { h.classList.toggle('on', wish.has(id)); h.textContent = wish.has(id) ? '❤️' : '🤍'; });
}
function addToBag(id, q = 1, quiet = false, srcEl = null) {
  const b = byId(id); if (!b) return;
  if (b.stock <= 0) { toast(T('ఈ పుస్తకం ప్రస్తుతం అయిపోయింది 😔', 'This book is sold out right now 😔')); return; }
  const before = totals();
  const was = cart[id] || 0;
  cart[id] = Math.min(was + q, b.stock);
  if (cart[id] === was) { toast(T('స్టాక్‌లో ఇంతే ఉన్నాయి', 'That’s all the stock we have')); return; }
  sync(); refreshButtons(id);
  if (srcEl && srcEl.classList && srcEl.classList.contains('add')) { srcEl.classList.remove('pop'); void srcEl.offsetWidth; srcEl.classList.add('pop'); }
  const after = totals();
  if (!quiet) {
    flyToBag(b, srcEl, cart[id] - was);
    let msg;
    if (!before.dealOff && after.dealOff) msg = [T(`🎉 కట్ట తగ్గింపు వచ్చింది! ${S.dealPct}% ఆదా`, `🎉 Bundle discount unlocked! ${S.dealPct}% off`), T(`${S.dealN}+ పుస్తకాలు సంచిలో`, `${S.dealN}+ books in your bag`)];
    else if (before.after < S.free && after.after >= S.free) msg = [T('🚚 ఉచిత డెలివరీ వచ్చింది!', '🚚 Free delivery unlocked!'), esc(bt(b))];
    else { const l = PICK_LINES[Math.floor(Math.random() * PICK_LINES.length)]; msg = [T(l[0], l[1]), esc(bt(b))]; }
    setTimeout(() => chilakaSay(msg[0], msg[1]), reduceMotion ? 0 : 450);
  }
  drawerRender();
}
function toggleWish(id) {
  wish.has(id) ? wish.delete(id) : wish.add(id); sync(); refreshButtons(id);
  toast(wish.has(id) ? T('❤️ తర్వాత చదువుదాం, సేవ్ చేశాం', '❤️ Saved for later') : T('సేవ్ నుంచి తీసేశాం', 'Removed from saved'));
  if (route.name === 'wishlist') render();
}

/* ---------------- bag drawer & mini bag ---------------- */
function drawerRender() {
  const Tt = totals(), left = S.free - Tt.after;
  $('#ship').innerHTML = (Tt.cnt ? (left > 0 ? T(`ఇంకా <b style="color:var(--kumkum)">${rs(left)}</b> కొంటే ఉచిత డెలివరీ 🚚`, `Add <b style="color:var(--kumkum)">${rs(left)}</b> more for free delivery 🚚`) : T('🎉 మీకు ఉచిత డెలివరీ వచ్చింది!', '🎉 You’ve unlocked free delivery!')) : T('మీ సంచి ఖాళీగా ఉంది', 'Your bag is empty'))
    + `<div class="bar"><i style="width:${Math.min(100, Tt.after / S.free * 100)}%"></i></div>`
    + (Tt.cnt ? `<div class="deal">${Tt.dealOff ? T(`🎉 ${S.dealN}+ పుస్తకాలు: ${S.dealPct}% తగ్గింపు వచ్చింది (−${rs(Tt.dealOff)})`, `🎉 ${S.dealN}+ books: ${S.dealPct}% off applied (−${rs(Tt.dealOff)})`) : T(`📚 ఏవైనా ${S.dealN} పుస్తకాలు తీసుకుంటే ${S.dealPct}% తగ్గింపు · ఇంకా ${S.dealN - Tt.cnt}`, `📚 Any ${S.dealN} books get ${S.dealPct}% off · ${S.dealN - Tt.cnt} to go`)}</div>` : '');
  $('#items').innerHTML = Tt.ids.length ? Tt.ids.map(id => { const b = byId(id); return `<div class="it"><a href="#/book/${esc(b.slug)}" data-close-nav>${cover(b)}</a><div><b>${esc(bt(b))}</b><small>${esc(ba(b))}</small><div class="price" style="font-size:16px">${rs(b.p * cart[id])}</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px"><button class="del" data-rm="${id}" aria-label="${T('తీసేయి', 'Remove')}" title="${T('తీసేయి', 'Remove')}">🗑</button><div class="qty"><button data-dec="${id}" aria-label="−">−</button><span>${cart[id]}</span><button data-inc="${id}" aria-label="+">+</button></div></div></div>`; }).join('')
    + `<div class="billbox bill"><h4>${T('బిల్లు', 'Bill summary')}</h4><div><span>${T('పుస్తకాలు', 'Items')} (${Tt.cnt})</span><span>${rs(Tt.sub)}</span></div>${Tt.dealOff ? `<div><span>${T('కట్ట తగ్గింపు', 'Bundle discount')}</span><span class="free">−${rs(Tt.dealOff)}</span></div>` : ''}<div><span>🚚 ${T('డెలివరీ', 'Delivery')}</span><span class="${Tt.ship ? '' : 'free'}">${Tt.ship ? rs(Tt.ship) : 'FREE'}</span></div><div><span>⚖️ ${T('బరువు', 'Bag weight')}</span><span>${Tt.weight >= 1000 ? (Tt.weight / 1000).toFixed(1) + ' kg' : Tt.weight + ' g'}</span></div></div>
      <div class="abroad"><b>🌍 ${T('విదేశాల నుంచి ఆర్డర్?', 'Ordering from outside India?')}</b>${T('మేము ప్రపంచమంతా పంపిస్తాం. మీ సంచి WhatsApp లో పంపండి, షిప్పింగ్ ధర చెప్తాం.', 'We ship worldwide. Send us your bag on WhatsApp for a shipping quote.')}<a class="btn green sm" target="_blank" rel="noopener" href="${waLink('Namaskaram Kitiki! I would like these books shipped abroad:\n' + Tt.ids.map(id => `• ${byId(id).en || byId(id).t} × ${cart[id]}`).join('\n'))}">${T('WhatsApp లో ఆర్డర్', 'Order via WhatsApp')}</a></div>`
    : `<div class="empty">${parrotArt()}<p style="font-size:20px;font-weight:700;color:var(--head);margin-top:10px">${T('మీ సంచి ఖాళీగా ఉంది.', 'Your bag is empty.')}</p><p>${T('ఒక కథ వేసుకోండి!', 'Drop a story in!')}</p><a class="btn sm" href="#/books" data-close-nav style="margin-top:14px">${T('పుస్తకాలు చూద్దాం →', 'Browse books →')}</a></div>`;
  const so = soldOutInBag();
  if (so.length) {
    if (!Tt.ids.length) $('#items').innerHTML = '';
    $('#items').insertAdjacentHTML('afterbegin', `<div class="so-box"><b>😔 ${T('మీరు వేశాక ఇవి అయిపోయాయి', 'Sold out since you added them')}</b><small>${T('ఇవి బిల్లులో లేవు. స్టాక్ వచ్చాక చెప్పమంటారా?', 'They’re not in your bill. Want us to tell you when they’re back?')}</small>
      ${so.map(id => { const b = byId(id); return `<div class="so-it">${cover(b)}<span>${esc(bt(b))}</span>${notifyBtn(b)}<button class="linkbtn" data-rm="${id}">${T('తీసేయి', 'Remove')}</button></div>`; }).join('')}</div>`);
  }
  $('#total').textContent = rs(Tt.total);
  $('#checkout').disabled = !Tt.cnt;
}
function miniBag() {
  const el = $('#minibag'); if (!el) return;
  const Tt = totals();
  const hide = !Tt.cnt || ['checkout', 'admin', 'order'].includes(route.name) || $('#drawer').classList.contains('on');
  el.classList.toggle('on', !hide);
  if (!Tt.cnt) return;
  const first = byId(Tt.ids[Tt.ids.length - 1]), left = S.free - Tt.after;
  el.innerHTML = `${cover(first)}<div style="flex:1"><b>${books(Tt.cnt)} · ${rs(Tt.total)}</b><small>${left > 0 ? T(`ఇంకా ${rs(left)} కొంటే ఉచిత డెలివరీ`, `${rs(left)} more for free delivery`) : T('🎉 ఉచిత డెలివరీ వచ్చింది', '🎉 Free delivery unlocked')}</small><div class="mb"><i style="width:${Math.min(100, Tt.after / S.free * 100)}%"></i></div></div><span>›</span>`;
}
function openDrawer() { drawerRender(); $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); miniBag(); }
function closeAll() { ['#drawer', '#modal', '#scrim'].forEach(s => $(s).classList.remove('on')); $('#modal').classList.remove('notify-modal'); $('#lightbox').classList.remove('on'); miniBag(); }

/* ---------------- search ---------------- */
let act = -1;
function searchPanel() {
  const trend = BOOKS.filter(b => b.rank).sort((a, b) => a.rank - b.rank).slice(0, 8);
  const authors = [...new Set(BOOKS.map(b => b.a))].slice(0, 12);
  const rec = recent.map(byId).filter(Boolean).slice(0, 8);
  return `<div class="sp"><h6>📈 ${T('ఇప్పుడు ట్రెండింగ్', 'Trending now')}</h6><div class="trend">${trend.map((b, i) => `<a href="#/book/${esc(b.slug)}"><em>#${i + 1}</em>${cover(b)}${esc(bt(b))}</a>`).join('')}</div>
    <h6>📚 ${T('పుస్తకం భాష', 'Book language')}</h6><div class="chiprow">${BOOK_LANGS.map(L => `<a href="#/books?bl=${L.k}">${L.glyph} ${blBooks(L.k)}</a>`).join('')}</div>
    <h6>✍️ ${T('రచయితలు', 'Authors')}</h6><div class="chiprow">${authors.map(a => `<a href="#/books?author=${encodeURIComponent(a)}">${esc(authorName(a))}</a>`).join('')}</div>
    <h6>🪟 ${T('కిటికీలు & మూడ్', 'Windows & moods')}</h6><div class="chiprow">${PILLARS.map(p => `<a href="#/books?pillar=${p.k}">${p.em} ${plName(p)}</a>`).join('')}${MOODS.map(m => `<a href="#/books?mood=${m.k}">${moodL(m)}</a>`).join('')}</div>
    ${rec.length ? `<h6>👀 ${T('ఇటీవల చూసినవి', 'Recently viewed')}</h6><div class="trend">${rec.map(b => `<a href="#/book/${esc(b.slug)}">${cover(b)}${esc(bt(b))}</a>`).join('')}</div>` : ''}</div>`;
}
const searchText = b => [b.t, b.en, b.a, b.ae, b.pub, b.isbn, b.lang, bookLang(b) === 'te' ? 'telugu' : 'english', ...(b.tags || [])].join(' ').toLowerCase();
function search(v) {
  const r = $('#results'); v = v.trim().toLowerCase(); act = -1;
  if (!v) { r.innerHTML = searchPanel(); r.classList.add('show'); return; }
  const hits = BOOKS.filter(b => searchText(b).includes(v)).slice(0, 7);
  r.innerHTML = hits.length ? hits.map(b => `<a class="r" href="#/book/${esc(b.slug)}" role="option">${cover(b)}<div><b>${esc(bt(b))}</b><br><small>${esc(ba(b))} · ${rs(b.p)}${b.stock <= 0 ? ` · <b style="color:var(--kumkum)">${T('అయిపోయింది', 'Sold out')}</b>` : ''}</small></div></a>`).join('') + `<a class="r" href="#/books?q=${encodeURIComponent(v)}" style="justify-content:center;font-weight:700;color:var(--green)">${T('అన్ని ఫలితాలు చూడండి →', 'See all results →')}</a>`
    : `<div class="none" style="display:flex;gap:12px;align-items:center"><span class="parrot-art" style="width:44px">${parrotSVG()}</span>${T(`అయ్యో! "${esc(v)}" దొరకలేదు. "Budugu" లేదా "శ్రీశ్రీ" వెతకండి`, `Oops! Nothing for "${esc(v)}". Try "Budugu" or "Sri Sri"`)}</div>`;
  r.classList.add('show');
}

/* ---------------- router ---------------- */
const route = {name: '', params: {}, arg: ''};
/* Real, crawlable URLs (kitikibooks.com/book/maha-prasthanam) when served over http(s); #/ routes when opened as a file. */
const PATHMODE = location.protocol !== 'file:';
const COLL_SLUG = {nestham: 'feel-good-books', payanam: 'novels-life-stories', moolalu: 'telugu-classics', gnanam: 'poetry-wisdom', kids: 'telugu-kids-books'};
const authorSlug = a => slugify((BOOKS.find(b => b.a === a) || {}).ae || AUTHOR_EN[a] || a);
function canonicalPath(h) {                          // '#/books?pillar=moolalu' -> '/collections/telugu-classics'
  const [path, qs] = String(h).replace(/^#/, '').split('?'), q = new URLSearchParams(qs || ''), keys = [...q.keys()];
  if (path === '/books' && keys.length === 1) {
    const k = keys[0], v = q.get(k);
    if (k === 'bl' && v === 'te') return '/telugu-books';
    if (k === 'bl' && v === 'en') return '/english-books';
    if (k === 'pillar' && COLL_SLUG[v]) return '/collections/' + COLL_SLUG[v];
    if (k === 'author' && v) return '/authors/' + authorSlug(v);
    if (k === 'sort' && v === 'new') return '/new-arrivals';
  }
  return (path || '/') + (qs ? '?' + qs : '');
}
function currentRef() {
  if (PATHMODE && !location.hash.startsWith('#/')) { const pth = location.pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/'; return '#' + pth + location.search; }
  return location.hash || '#/';
}
function parseHash() {
  const h = currentRef();
  if (!h.startsWith('#/')) return {name: 'home', anchor: h.slice(1)};
  const [path, qs] = h.slice(2).split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent), params = Object.fromEntries(new URLSearchParams(qs || ''));
  const anchor = PATHMODE && location.hash && !location.hash.startsWith('#/') ? location.hash.slice(1) : undefined;
  const alias = {'telugu-books': {bl: 'te'}, 'english-books': {bl: 'en'}, 'new-arrivals': {sort: 'new'}, 'best-sellers': {sort: 'pop'}}[parts[0]];
  if (alias) return {name: 'books', arg: '', arg2: '', params: Object.assign(params, alias), anchor};
  if (parts[0] === 'collections' && parts[1]) { const k = Object.keys(COLL_SLUG).find(x => COLL_SLUG[x] === parts[1] || x === parts[1]); return {name: 'books', arg: '', params: Object.assign(params, k ? {pillar: k} : {}), anchor}; }
  if (parts[0] === 'authors' && parts[1]) { const b = BOOKS.find(x => authorSlug(x.a) === parts[1]); return {name: 'books', arg: '', params: Object.assign(params, b ? {author: b.a} : {}), anchor}; }
  return {name: parts[0] || 'home', arg: parts[1] || '', arg2: parts[2] || '', params, anchor};
}
const VIEWS = {};
function render() {
  const r = parseHash(), was = route.name;
  if (r.name === 'home' && was === 'home' && r.anchor) { const el = document.getElementById(r.anchor); if (el) el.scrollIntoView({behavior: 'smooth'}); return; }
  Object.assign(route, {name: r.name, arg: r.arg, arg2: r.arg2, params: r.params || {}});
  const view = VIEWS[r.name] || VIEWS.notfound;
  $('#results').classList.remove('show');
  closeAll();
  const app = $('#app');
  app.innerHTML = ''; app.onclick = app.onchange = null;
  if (r.name !== 'book') { const ld = document.getElementById('ld-book'); if (ld) ld.remove(); }
  const res = view(app, r);
  fillLive();
  setTimeout(backInStock, 900);
  app.querySelectorAll('[data-ph-en]').forEach(el => { if (!el.dataset.phTe) el.dataset.phTe = el.placeholder; el.placeholder = LANG === 'en' ? el.dataset.phEn : el.dataset.phTe; });
  { const link = document.querySelector('link[rel=canonical]'); if (link && PATHMODE) link.href = 'https://kitikibooks.com' + canonicalPath(currentRef()).split('?')[0]; }
  document.title = (res && res.title ? res.title + ' · ' : '') + T('కిటికీ · Kitiki — తెలుగు పుస్తకాల కిటికీ', 'Kitiki — Telugu books, delivered');
  $$('.links a, .tabbar a').forEach(a => { const href = a.getAttribute('href'); a.classList.toggle('on', href === '#/' + r.name || href === '/' + r.name); });
  if (r.anchor) setTimeout(() => { const el = document.getElementById(r.anchor); if (el) el.scrollIntoView({behavior: 'smooth'}); }, 60);
  else if (!(was === r.name && r.name === 'books')) window.scrollTo(0, 0);
  observeReveal();
  miniBag();
}
window.addEventListener('hashchange', render);
window.addEventListener('popstate', render);
const setUrl = (h, push) => { if (PATHMODE) history[push ? 'pushState' : 'replaceState'](null, '', canonicalPath(h)); else history.replaceState(null, '', h.startsWith('#') ? h : '#' + h); };
const go = h => {
  h = h.startsWith('#') ? h : '#' + h;
  if (!PATHMODE) { if (location.hash === h) render(); else location.hash = h; return; }
  const url = canonicalPath(h);
  if (url !== location.pathname + location.search) history.pushState(null, '', url);
  render();
};
if (PATHMODE && location.hash.startsWith('#/')) history.replaceState(null, '', canonicalPath(location.hash));   // old #/ links keep working
if (PATHMODE) {
  const fixLinks = root => (root.querySelectorAll ? root : document).querySelectorAll('a[href^="#/"]').forEach(a => a.setAttribute('href', canonicalPath(a.getAttribute('href'))));
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && (n.matches && n.matches('a[href^="#/"]') ? n.setAttribute('href', canonicalPath(n.getAttribute('href'))) : fixLinks(n))))).observe(document.documentElement, {childList: true, subtree: true});
  document.addEventListener('DOMContentLoaded', () => fixLinks(document));
  fixLinks(document);
  document.addEventListener('click', e => {                         // same-site links navigate without a full reload
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    const href = a.getAttribute('href'); if (!href.startsWith('/') || href.startsWith('//') || /\.(png|jpe?g|webp|svg|pdf|xml|txt|json|csv)$/i.test(href)) return;
    e.preventDefault(); go('#' + href);
  });
}

/* ---------------- reveal ---------------- */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), {threshold: .08}) : null;
function observeReveal() { $$('.reveal:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in')); }

/* =====================================================================
   VIEWS
   ===================================================================== */

/* ---------------- HOME ---------------- */
let chirpTimer, qTimer;
VIEWS.home = app => {
  app.appendChild($('#tpl-home').content.cloneNode(true));
  app.querySelectorAll('.mini-parrot').forEach(el => el.innerHTML = parrotSVG());
  $('#pillars').innerHTML = PILLARS.map(p => `<a class="pillar" href="#/books?pillar=${p.k}" style="background:${p.bg}"><span class="arch"></span><span class="em">${p.em}</span><span class="n">${books(BOOKS.filter(b => b.pl === p.k).length)}</span><small>${LANG === 'en' ? p.te : p.en}</small><h3>${plName(p)}</h3><p>${plDesc(p)}</p></a>`).join('');
  $('#langCards').innerHTML = BOOK_LANGS.map(L => {
    const list = BOOKS.filter(b => inBookLang(b, L.k)), fan = list.filter(b => b.stock > 0).sort((a, b) => (a.rank || 99) - (b.rank || 99)).slice(0, 3);
    const sub = L.k === 'te' ? T('క్లాసిక్స్, కొత్త గొంతులు, పిల్లల కథలు', 'Classics, new voices, children’s stories') : T('తెలుగు క్లాసిక్స్ అనువాదాలు & ఇంగ్లీష్ పుస్తకాలు', 'Translations of Telugu classics & English favourites');
    return `<a class="langcard ${L.k}" href="#/books?bl=${L.k}"><span class="glyph" aria-hidden="true">${L.glyph}</span>
      <span class="txt"><small>${T('పుస్తకం భాష', 'Book language')}</small><b>${blBooks(L.k)}</b><span>${sub}</span><em>${books(list.length)} →</em></span>
      <span class="fan" aria-hidden="true">${fan.map((b, j) => `<span style="--j:${j}">${cover(b)}</span>`).join('')}</span></a>`;
  }).join('');
  $('#ranked').innerHTML = BOOKS.filter(b => b.rank).sort((a, b) => a.rank - b.rank).slice(0, 10).map(b => card(b, {num: b.rank})).join('');
  $('#chips').innerHTML = MOODS.map((m, i) => `<button class="chip ${i ? '' : 'on'}" role="tab" data-mood="${m.k}">${moodL(m)}</button>`).join('');
  moodRender('laugh');
  $('#regionTabs').innerHTML = REGIONS.map((r, i) => `<button class="reg ${i ? '' : 'on'}" style="--rc:${r.c}" data-reg="${r.k}"><div class="ic">${r.ic}</div><h3>${regName(r)}</h3><p>${T(r.d, r.dEn)}</p><div class="say">${T(r.say, r.sayEn)}</div></button>`).join('');
  regionRender('telangana');
  $('#bundles').innerHTML = BUNDLES.map((x, i) => {
    const bs = x.ids.map(byId).filter(Boolean); if (!bs.length) return '';
    const sum = bs.reduce((s, b) => s + b.p, 0), n = bs.length;
    return `<div class="bundle"><div class="save">₹${Math.max(0, sum - x.p)}<br>${T('ఆదా', 'saved')}</div><div class="fan">${bs.map((b, j) => `<a href="#/book/${esc(b.slug)}" style="position:absolute;left:${10 + j * (220 / (n + 1))}px;bottom:0;width:96px;transform:rotate(${(j - (n - 1) / 2) * 8}deg);transform-origin:bottom center;border-radius:3px 8px 8px 3px;overflow:hidden;box-shadow:0 10px 20px rgba(0,0,0,.2)">${cover(b)}</a>`).join('')}</div>
    <h3>${T(x.t, x.en)}</h3><p>${T(x.d, x.dEn)}</p><div class="meta"><span class="price">${rs(x.p)}<s>${rs(sum)}</s></span><button class="add" data-bundle="${i}">${T('+ కట్ట మొత్తం', '+ Add bundle')}</button></div></div>`;
  }).join('');
  $('#pockets').innerHTML = [[150, 'జేబు ఖర్చు', 'Pocket money', '#FFE9A8', '🪙'], [300, 'కిడ్డీ బ్యాంక్', 'Piggy bank', '#CDE9DC', '🐷'], [0, 'పెద్ద పుస్తకాలు', 'Big books', '#F6D3CC', '🐘']]
    .map(([v, t, en, c, e]) => `<a class="pocket" href="#/books?${v ? 'max=' + v : 'min=301'}" style="background:${c}"><div class="amt">${v ? '₹' + v : '₹300+'}</div><h3>${T(t, en)}</h3><p>${v ? T(`₹${v} లోపు`, `Under ₹${v}`) : T('అసలైన క్లాసిక్స్, పెద్ద సైజులో', 'The real classics, in full size')} · ${books(BOOKS.filter(b => v ? b.p <= v : b.p > 300).length)}</p><span class="coin">${e}</span></a>`).join('');
  const AUC = ['#C4622D', '#B83227', '#5B2A4C', '#7B4B2A', '#1F6B57', '#2F3A6B', '#2A7F86', '#E8A317'];
  const authors = [...new Set(BOOKS.map(b => b.a))].filter(a => a !== 'సంకలనం').slice(0, 10);
  $('#authors').innerHTML = authors.map((n, i) => `<a class="au-c" href="#/books?author=${encodeURIComponent(n)}"><div class="av" style="background:${AUC[i % AUC.length]}">${esc(initial(n))}</div><span>${esc(authorName(n))}</span></a>`).join('');
  $('#wins').innerHTML = ['౧', '౨', '౩', '౪', '౫', '౬', '౭', '౮'].map((n, i) => `<div class="win" data-win="${i}" role="button" tabindex="0" aria-label="Surprise window ${i + 1}"><div class="inside"></div><div class="d l"></div><div class="d r"></div><div class="lbl">${LANG === 'en' ? i + 1 : n}</div></div>`).join('');
  if ($('#brTeaser')) $('#brTeaser').innerHTML = BOOKROOM.filter(i => i.featured).map(brCard).join('');
  $('#allGrid').innerHTML = BOOKS.slice().sort((a, b) => (a.rank || 99) - (b.rank || 99)).slice(0, 12).map(b => card(b)).join('');
  $('#qd').innerHTML = QUOTES.map((_, i) => `<button aria-label="quote ${i + 1}" data-q="${i}"></button>`).join('');
  clearInterval(qTimer); showQ(0); qTimer = setInterval(() => $('#qt') ? showQ((qi + 1) % QUOTES.length) : clearInterval(qTimer), 6000);
  const hm = $('.hero-mark'), bub = $('#bubble');
  setTimeout(() => hm && hm.classList.add('open'), 600);
  let ci = 0; const chirp = () => { if (!$('#bubble')) return clearInterval(chirpTimer); bub.classList.add('hide'); setTimeout(() => { bub.textContent = (LANG === 'en' ? CHILAKA_EN : CHILAKA)[ci++ % CHILAKA.length]; bub.classList.remove('hide'); }, 350); };
  clearInterval(chirpTimer); setTimeout(chirp, 1800); chirpTimer = setInterval(chirp, 5000);
  hm.addEventListener('click', e => {
    if (e.target.closest('.k-parrot')) { const pool = BOOKS.filter(x => x.stock > 0), b = pool[Math.floor(Math.random() * pool.length)] || BOOKS[0]; bub.textContent = T('ఇది చదవండి: ', 'Read this: ') + bt(b) + ' 📖'; bub.classList.remove('hide'); setTimeout(() => go('#/book/' + b.slug), 900); return; }
    hm.classList.toggle('open');
  });
  return {title: ''};
};
let qi = 0;
function showQ(i) { qi = i; const q = $('#qt'), w = $('#qw'); if (!q) return; q.style.opacity = w.style.opacity = 0; setTimeout(() => { const Q = QUOTES[i]; q.textContent = LANG === 'en' ? Q[2] : Q[0]; w.textContent = '— ' + (LANG === 'en' ? Q[3] + ' · ' + Q[0] : Q[1]); q.style.opacity = w.style.opacity = 1; }, 350); $$('#qd button').forEach((b, j) => b.classList.toggle('on', j === i)); }
function moodRender(k) { const g = $('#moodGrid'); g.innerHTML = BOOKS.filter(b => b.moods.includes(k)).slice(0, 6).map(b => card(b)).join(''); g.classList.remove('fade-swap'); void g.offsetWidth; g.classList.add('fade-swap'); }
function regionRender(k) { const g = $('#regionRow'); const l = BOOKS.filter(b => b.reg === k); g.innerHTML = l.length ? l.map(b => card(b)).join('') : `<p class="sub">${T('త్వరలో ఈ ప్రాంతపు పుస్తకాలు వస్తాయి.', 'Books from this region are coming soon.')}</p>`; g.classList.remove('fade-swap'); void g.offsetWidth; g.classList.add('fade-swap'); }
const usedWin = new Set();
function openWin(w) {
  if (w.classList.contains('open')) { go('#/book/' + byId(w.dataset.book).slug); return; }
  const avail = BOOKS.filter(b => b.stock > 0);
  let pool = avail.filter(b => !usedWin.has(b.id)); if (!pool.length) { usedWin.clear(); pool = avail.length ? avail : BOOKS; }
  const b = pool[Math.floor(Math.random() * pool.length)]; usedWin.add(b.id);
  w.dataset.book = b.id; w.querySelector('.inside').innerHTML = `<div style="width:62%;border-radius:2px 6px 6px 2px;overflow:hidden;box-shadow:0 6px 12px rgba(0,0,0,.2)">${cover(b)}</div><b>${esc(bt(b))}</b>`; w.classList.add('open');
  const r = w.getBoundingClientRect(); if (!reduceMotion) for (let i = 0; i < 8; i++) petal(i % 2 ? 'marigold' : 'leaf', r.left + r.width / 2, r.top + r.height / 3, 50, 900, (i / 8) * Math.PI * 2);
}

/* ---------------- SHOP / BOOKS ---------------- */
VIEWS.books = app => {
  const P = route.params;
  const authors = [...new Set(BOOKS.map(b => b.a))].sort((a, b) => authorName(a).localeCompare(authorName(b)));
  const pubs = [...new Set(BOOKS.map(b => b.pub).filter(Boolean))];
  const chk = (name, val, label) => `<label><input type="checkbox" data-f="${name}" value="${esc(val)}" ${(P[name] || '').split(',').includes(val) ? 'checked' : ''}> ${label}</label>`;
  const heading = P.q ? T(`"${esc(P.q)}" కోసం`, `Results for "${esc(P.q)}"`) : P.bl && !P.author && !P.pillar ? blBooks(P.bl) : P.author ? esc(authorName(P.author)) : P.pillar && PILLARS.find(p => p.k === P.pillar) ? plName(PILLARS.find(p => p.k === P.pillar)) : P.sort === 'new' ? T('కొత్తవి', 'New arrivals') : T('అన్ని పుస్తకాలు', 'All books');
  app.innerHTML = `<div class="wrap page">${crumbs([T('పుస్తకాలు', 'Books')])}
    <span class="pill-tag">${T('పూర్తి షెల్ఫ్', 'The whole shelf')}</span><h1 class="big">${heading}</h1>
    <div class="langseg" role="radiogroup" aria-label="${T('పుస్తకం భాష', 'Book language')}">
      <span class="lbl">📚 ${T('పుస్తకం భాష', 'Book language')}</span>
      ${[{k: '', l: T('అన్నీ', 'All')}, ...BOOK_LANGS.map(x => ({k: x.k, l: blName(x.k), g: x.glyph}))].map(o => `<button type="button" role="radio" data-bl="${o.k}" aria-checked="${(P.bl || '') === o.k}" class="${(P.bl || '') === o.k ? 'on' : ''}">${o.g ? `<i>${o.g}</i>` : ''}${o.l}<small>${BOOKS.filter(b => inBookLang(b, o.k)).length}</small></button>`).join('')}
    </div>
    <div class="shop">
      <aside class="filters" id="filters">
        <h4>🔍 ${T('వెతుకు', 'Search')}</h4><input type="search" class="fq" placeholder="${T('పేరు, రచయిత…', 'Title, author…')}" value="${esc(P.q || '')}" style="width:100%;font:inherit;padding:8px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--text)">
        <h4>🪟 ${T('కిటికీ', 'Window')}</h4>${PILLARS.map(p => chk('pillar', p.k, p.em + ' ' + plName(p))).join('')}
        <h4>💭 ${T('మూడ్', 'Mood')}</h4>${MOODS.map(m => chk('mood', m.k, moodL(m))).join('')}
        <h4>📍 ${T('ప్రాంతం', 'Region')}</h4>${REGIONS.map(r => chk('reg', r.k, r.ic + ' ' + regName(r))).join('')}
        <h4>₹ ${T('ధర', 'Price')}</h4><div style="display:flex;gap:8px"><input type="number" data-n="min" placeholder="${T('కనీసం', 'Min')}" value="${esc(P.min || '')}"><input type="number" data-n="max" placeholder="${T('గరిష్ఠం', 'Max')}" value="${esc(P.max || '')}"></div>
        <h4>✍️ ${T('రచయిత', 'Author')}</h4><select data-s="author"><option value="">${T('అందరూ', 'All authors')}</option>${authors.map(a => `<option value="${esc(a)}" ${P.author === a ? 'selected' : ''}>${esc(authorName(a))}</option>`).join('')}</select>
        ${pubs.length ? `<h4>🏢 ${T('ప్రచురణ', 'Publisher')}</h4><select data-s="pub"><option value="">${T('అన్నీ', 'All')}</option>${pubs.map(a => `<option ${P.pub === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>` : ''}
        <h4>📦 ${T('లభ్యత', 'Availability')}</h4><label><input type="checkbox" data-b="instock" ${P.instock ? 'checked' : ''}> ${T('స్టాక్‌లో ఉన్నవి మాత్రమే', 'In stock only')}</label>
        <label><input type="checkbox" data-b="sale" ${P.sale ? 'checked' : ''}> ${T('తగ్గింపులో ఉన్నవి', 'On sale')}</label>
      </aside>
      <div>
        <div class="shop-top"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="chip ftoggle" id="ftoggle">⚙️ ${T('ఫిల్టర్లు', 'Filters')}</button><b id="count"></b><div class="active-f" id="activeF"></div></div>
          <select class="chip" id="sort" aria-label="Sort"><option value="pop">${T('ప్రాచుర్యం', 'Popular')}</option><option value="new">${T('కొత్తవి', 'Newest')}</option><option value="lo">${T('ధర: తక్కువ → ఎక్కువ', 'Price: low → high')}</option><option value="hi">${T('ధర: ఎక్కువ → తక్కువ', 'Price: high → low')}</option><option value="az">${T('పేరు (అ-హ)', 'Title (A–Z)')}</option><option value="rate">${T('రేటింగ్', 'Rating')}</option></select></div>
        <div class="grid" id="shopGrid"></div>
      </div>
    </div></div>`;
  $('#sort').value = P.sort || 'pop';
  shopResults();
  const upd = () => {
    const p = {};
    const q = $('.fq').value.trim(); if (q) p.q = q;
    ['pillar', 'mood', 'reg'].forEach(n => { const v = $$(`[data-f="${n}"]:checked`).map(i => i.value); if (v.length) p[n] = v.join(','); });
    $$('[data-n]').forEach(i => { if (i.value) p[i.dataset.n] = i.value; });
    $$('[data-s]').forEach(i => { if (i.value) p[i.dataset.s] = i.value; });
    $$('[data-b]').forEach(i => { if (i.checked) p[i.dataset.b] = '1'; });
    const bl = ($('.langseg .on') || {}).dataset; if (bl && bl.bl) p.bl = bl.bl;
    if ($('#sort').value !== 'pop') p.sort = $('#sort').value;
    setUrl('#/books' + (Object.keys(p).length ? '?' + new URLSearchParams(p) : ''));
    route.params = p; shopResults();
  };
  $('#filters').addEventListener('change', upd);
  $('.fq').addEventListener('input', () => { clearTimeout(upd.t); upd.t = setTimeout(upd, 250); });
  $('#sort').onchange = upd;
  $$('.langseg button').forEach(btn => btn.onclick = () => {
    $$('.langseg button').forEach(x => { x.classList.toggle('on', x === btn); x.setAttribute('aria-checked', x === btn); });
    upd(); $('h1.big').textContent = btn.dataset.bl ? blBooks(btn.dataset.bl) : T('అన్ని పుస్తకాలు', 'All books');
  });
  $('#ftoggle').onclick = () => $('#filters').classList.toggle('open');
  return {title: T('పుస్తకాలు', 'Books')};
};
function shopResults() {
  const P = route.params, has = (k, v) => (P[k] || '').split(',').includes(v);
  let l = BOOKS.filter(b =>
    (!P.q || searchText(b).includes(P.q.toLowerCase())) &&
    (!P.pillar || has('pillar', b.pl)) && (!P.mood || b.moods.some(m => has('mood', m))) && (!P.reg || has('reg', b.reg)) &&
    (!P.min || b.p >= +P.min) && (!P.max || b.p <= +P.max) && (!P.author || b.a === P.author) && (!P.pub || b.pub === P.pub) &&
    (!P.instock || b.stock > 0) && (!P.sale || b.mrp > b.p) && inBookLang(b, P.bl));
  const s = P.sort || 'pop', R = b => +(rating(b.id) || {avg: 0}).avg;
  l.sort(s === 'lo' ? (a, b) => a.p - b.p : s === 'hi' ? (a, b) => b.p - a.p : s === 'az' ? (a, b) => bt(a).localeCompare(bt(b)) : s === 'new' ? (a, b) => (b.created || b.id) - (a.created || a.id) : s === 'rate' ? (a, b) => R(b) - R(a) : (a, b) => (a.rank || 99) - (b.rank || 99));
  l = l.filter(b => b.stock > 0).concat(l.filter(b => b.stock <= 0));
  $('#count').textContent = books(l.length);
  const names = (list, k, v) => v.split(',').map(x => { const o = list.find(p => p.k === x); return o ? k(o) : x; }).join(', ');
  const labels = {q: v => `"${v}"`, pillar: v => names(PILLARS, plName, v), mood: v => names(MOODS, moodL, v), reg: v => names(REGIONS, regName, v), min: v => '≥ ₹' + v, max: v => '≤ ₹' + v, author: v => authorName(v), pub: v => v, instock: () => T('స్టాక్‌లో', 'In stock'), sale: () => T('తగ్గింపు', 'On sale'), bl: v => blBooks(v)};
  const act = Object.keys(P).filter(k => labels[k]);
  $('#activeF').innerHTML = act.map(k => `<button data-unf="${k}">${esc(labels[k](P[k]))} ✕</button>`).join('') + (act.length ? `<button data-unf="*" style="background:var(--kumkum)">${T('అన్నీ తీసేయి', 'Clear all')}</button>` : '');
  $('#shopGrid').innerHTML = l.length ? l.map(b => card(b)).join('') : `<div style="grid-column:1/-1">${emptyState(T('ఏమీ దొరకలేదు', 'Nothing found'), T('ఫిల్టర్లు మార్చి చూడండి.', 'Try changing the filters.'), `<a class="btn sm" href="#/books">${T('అన్ని పుస్తకాలు', 'All books')}</a>`)}</div>`;
}

/* ---------------- PRODUCT ---------------- */
function bookMeta(b) {                              // structured data + share meta for the current book (JS-rendering crawlers)
  let el = document.getElementById('ld-book');
  if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'ld-book'; document.head.appendChild(el); }
  const url = 'https://kitikibooks.com/book/' + b.slug;
  el.textContent = JSON.stringify({'@context': 'https://schema.org', '@type': 'Book', name: b.en || b.t, alternateName: b.t !== b.en ? b.t : undefined,
    author: {'@type': 'Person', name: b.ae || b.a}, inLanguage: bookLang(b) === 'en' ? 'en' : bookLang(b) === 'bi' ? ['te', 'en'] : 'te',
    isbn: b.isbn || undefined, numberOfPages: b.pages || undefined, bookFormat: /hard/i.test(b.binding || '') ? 'https://schema.org/Hardcover' : 'https://schema.org/Paperback',
    publisher: b.pub ? {'@type': 'Organization', name: b.pub} : undefined, description: b.blurbEn || b.blurb, url,
    offers: {'@type': 'Offer', price: b.p, priceCurrency: 'INR', url, availability: b.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: {'@type': 'Organization', name: 'Kitiki'}}});
  const md = document.querySelector('meta[name=description]'); if (md) md.content = `${b.en || b.t} by ${b.ae || b.a} · ₹${b.p} · Kitiki, Telugu & English books delivered.`;
}
VIEWS.book = app => {
  const b = bySlug(route.arg);
  if (!b) return VIEWS.notfound(app);
  bookMeta(b);
  recent = [b.id, ...recent.filter(x => x !== b.id)].slice(0, 12); store.set(K.recent, recent);
  const pl = PILLARS.find(p => p.k === b.pl) || PILLARS[0], rg = REGIONS.find(r => r.k === b.reg), rt = rating(b.id);
  const stockChip = b.stock <= 0 ? `<span class="mchip out">● ${T('అయిపోయింది', 'Sold out')}</span>` : b.stock <= 5 ? `<span class="mchip low">● ${T(`కేవలం ${b.stock} మిగిలాయి`, `Only ${b.stock} left`)}</span>` : `<span class="mchip ok">● ${T('స్టాక్‌లో ఉంది', 'In stock')}</span>`;
  const related = BOOKS.filter(x => x.id !== b.id).map(x => ({x, s: (x.pl === b.pl ? 2 : 0) + x.moods.filter(m => b.moods.includes(m)).length + (x.a === b.a ? 3 : 0)})).sort((a, c) => c.s - a.s).map(o => o.x);
  const trio = [b, ...related.filter(x => x.stock > 0).slice(0, 2)];
  const sameAuthor = BOOKS.filter(x => x.a === b.a && x.id !== b.id);
  const samePub = b.pub ? BOOKS.filter(x => x.pub === b.pub && x.id !== b.id) : [];
  const recentL = recent.slice(1).map(byId).filter(Boolean);
  const slides = [cover(b)].concat(b.back ? [cover(b, 'back')] : []);
  const url = location.href.split('#')[0] + '#/book/' + b.slug;
  const details = [[T('రచయిత', 'Author'), ba(b)], [T('ప్రచురణ', 'Publisher'), b.pub], [T('భాష', 'Language'), langLabel(b)], [T('బైండింగ్', 'Binding'), b.binding], [T('పేజీలు', 'Pages'), b.pages || ''], [T('బరువు', 'Weight'), b.weight ? b.weight + ' g' : ''], ['ISBN', b.isbn], [T('సంవత్సరం', 'Year'), b.year || ''], [T('కిటికీ', 'Window'), pl.em + ' ' + plName(pl)], [T('ప్రాంతం', 'Region'), rg ? rg.ic + ' ' + regName(rg) : '']].filter(d => d[1]);
  app.innerHTML = `<div class="wrap page">
    ${crumbs([T('పుస్తకాలు', 'Books'), '#/books'], [plName(pl), '#/books?pillar=' + b.pl], [esc(bt(b))])}
    <div class="pdp">
      <div class="gallery"><div class="stage">
        ${slides.map((s, i) => `<div class="slide ${i ? '' : 'on'}">${s}</div>`).join('')}
        <button class="zoom" id="zoom" aria-label="${T('పెద్దగా చూడు', 'Zoom')}">⛶</button>
        ${slides.length > 1 ? `<button class="nav l" data-slide="-1" aria-label="prev">‹</button><button class="nav r" data-slide="1" aria-label="next">›</button>` : ''}
      </div>${slides.length > 1 ? `<div class="gdots">${slides.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>
      <div class="pinfo">
        <h1>${esc(bt(b))}</h1>${b.t !== b.en && (LANG === 'en' ? b.t : b.en) ? `<div class="en">${esc(LANG === 'en' ? b.t : b.en)}</div>` : ''}
        <div class="rating-line">${rt ? `<span class="s">${starStr(rt.avg)}</span> ${rt.avg} · <a href="#reviews" data-scroll="reviews">${rt.n} ${T('సమీక్షలు', rt.n === 1 ? 'review' : 'reviews')}</a>` : `<a href="#reviews" data-scroll="reviews">✍️ ${T('మొదటి సమీక్ష మీదే!', 'Be the first to review!')}</a>`}</div>
        <div class="rule"></div>
        <div class="chips-row">
          <a class="who-chip" href="#/books?author=${encodeURIComponent(b.a)}"><span class="i" style="background:${pl.c}">✍️</span><span><small>${T('రచయిత', 'Author')}</small><b>${esc(ba(b))}</b></span></a>
          ${b.pub ? `<a class="who-chip" href="#/books?pub=${encodeURIComponent(b.pub)}"><span class="i" style="background:var(--teak)">🏢</span><span><small>${T('ప్రచురణ', 'Publisher')}</small><b>${esc(b.pub)}</b></span></a>` : ''}
        </div>
        <div class="pricebox">
          <div class="big">${rs(b.p)}${b.mrp > b.p ? `<s>${rs(b.mrp)}</s><span class="off">${Math.round((1 - b.p / b.mrp) * 100)}% ${T('తగ్గింపు', 'off')}</span>` : ''}</div>
          <div class="tax">${T('అన్ని పన్నులతో కలిపి', 'Inclusive of all taxes')}</div>
          <div class="meta-chips">${stockChip}<a class="mchip" href="#/books?bl=${bookLang(b) === 'en' ? 'en' : 'te'}">📖 ${langLabel(b)}</a><span class="mchip">🚚 ${T(`${S.shipMin}–${S.shipMax} రోజుల్లో · దేశమంతటా`, `Ships in ${S.shipMin}–${S.shipMax} days · Pan India`)}</span><a class="mchip wa" target="_blank" rel="noopener" href="${waLink('Namaskaram Kitiki! I would like this book shipped abroad: ' + (b.en || b.t) + ' (' + url + ')')}">🌍 ${T('విదేశాల్లో ఉన్నారా? WhatsApp', 'Outside India? WhatsApp us')}</a></div>
          ${b.stock > 0 ? `<div class="meta-chips" style="margin-top:10px"><span class="mchip date">📅 ${T('చేరేది', 'Arrives')} <b>&nbsp;${arrival()}</b></span></div>` : ''}
        </div>
        <div class="specs">
          ${b.weight ? `<div class="spec"><span class="i">⚖️</span><div><b>${b.weight} g</b><small>${T('షిప్పింగ్ బరువు', 'shipping weight')}</small></div></div>` : ''}
          ${b.pages ? `<div class="spec"><span class="i">📄</span><div><b>${b.pages}</b><small>${T('పేజీలు', 'pages')}</small></div></div>` : ''}
          ${b.binding ? `<div class="spec"><span class="i">📘</span><div><b>${esc(b.binding)}</b><small>${T('బైండింగ్', 'binding')}</small></div></div>` : ''}
        </div>
        ${b.stock > 0 ? `<div class="buyrow"><div class="stepper"><button data-step="-1" aria-label="−">−</button><span id="pq">1</span><button data-step="1" aria-label="+">+</button></div>
          <button class="btn" id="addBtn">${cart[b.id] ? T('✓ సంచిలో ఉంది · ఇంకోటి వేయి', '✓ In bag · Add another') : T('సంచిలో వేయి', 'Add to bag')}</button>
          <button class="round heart-big" data-wish="${b.id}" aria-label="Save">${wish.has(b.id) ? '❤️' : '🤍'}</button></div>
          <button class="btn green block" id="buyNow">${T('ఇప్పుడే కొనండి', 'Buy it now')}</button>`
        : oosPanel(b)}
        ${trio.length > 1 ? `<div class="deals"><h3>${T('కలిపి కొంటే బాగుంటుంది', 'Better together')}</h3>${trio.map((x, i) => `<label class="deal-row"><input type="checkbox" data-trio="${x.id}" checked>${cover(x)}<div style="flex:1"><b>${esc(bt(x))} ${i ? '' : `<small>· ${T('ఈ పుస్తకం', 'this book')}</small>`}</b><small>${esc(ba(x))}</small></div><b>${rs(x.p)}</b></label>`).join('')}
          <button class="btn green block" id="trioBtn"></button></div>` : ''}
        <div class="share-row">
          <a target="_blank" rel="noopener" href="${waLink('Namaskaram Kitiki! A question about: ' + (b.en || b.t))}">💬 ${T('అడగండి', 'Ask us')}</a>
          <button id="shareBtn">🔗 ${T('షేర్', 'Share')}</button>
          <a target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(bt(b) + ' — ' + url)}">🟢 WhatsApp</a>
          <button id="copyBtn">📋 ${T('లింక్ కాపీ', 'Copy link')}</button>
        </div>
        <div class="trust3"><div><span>🚚</span>${T(`₹${S.free} పైన ఉచితం`, `Free over ₹${S.free}`)}</div><div><span>🔒</span>${T('సురక్షిత చెల్లింపు', 'Secure checkout')}</div><div><span>🔁</span>${T('సులువుగా మార్పు', 'Easy replacement')}</div></div>
        <div class="tabs"><div class="tl"><button class="on" data-tab="0">${T('గురించి', 'About')}</button><button data-tab="1">${T('వివరాలు', 'Details')}</button><button data-tab="2">${T('డెలివరీ', 'Shipping')}</button></div>
          <div class="tp on"><p>${esc(bab(b)).replace(/\n/g, '<br>')}</p></div>
          <div class="tp"><div class="dl">${details.map(d => `<div><small>${d[0]}</small><b>${esc(d[1])}</b></div>`).join('')}</div></div>
          <div class="tp"><ul class="shipl"><li>🚚 ${T(`దేశమంతటా ${S.shipMin}–${S.shipMax} రోజుల్లో. ₹${S.free} పైన ఆర్డర్లకు ఉచిత డెలివరీ (లేకపోతే ₹${S.shipFee}).`, `Ships across India in ${S.shipMin}–${S.shipMax} days. Free delivery on orders over ₹${S.free} (otherwise ₹${S.shipFee}).`)}</li><li>🔁 ${T('పాడైన లేదా తప్పు పుస్తకం వచ్చిందా? మెసేజ్ చేయండి, మార్చి పంపిస్తాం.', 'Damaged or wrong book? Message us and we’ll replace it.')}</li><li>💳 ${T('UPI, కార్డులు, నెట్ బ్యాంకింగ్ అన్నీ పనిచేస్తాయి.', 'UPI, cards and net banking all work.')}</li><li>🌍 ${T('విదేశాల్లో ఉన్నారా? NRI / బల్క్ ఆర్డర్లు', 'Outside India? NRI & bulk orders')} <a href="${nriLink()}" target="_blank" rel="noopener" style="color:var(--turmeric);font-weight:700">WhatsApp →</a></li><li> <a href="#/page/shipping" style="color:var(--turmeric);font-weight:700">${T('పూర్తి పాలసీ', 'Full policy')}</a></li></ul></div>
        </div>
      </div>
    </div>
    <section class="reviews" id="reviews">
      <div class="rev-head"><div><h2>${T('పాఠకుల మాట', 'Reader reviews')}</h2><div class="rating-line">${rt ? `<span class="s">${starStr(rt.avg)}</span> ${rt.avg} · ${rt.n} ${T('సమీక్షలు', 'reviews')}` : T('ఇంకా సమీక్షలు లేవు. మొదటిది మీరే రాయండి!', 'No reviews yet. Write the first one!')}</div></div><button class="more" id="writeRev">✍️ ${T('సమీక్ష రాయండి', 'Write a review')}</button></div>
      <form class="card-box rev-form" id="revForm"><div class="form-grid">
        <div class="fld"><label>${T('మీ పేరు', 'Your name')}</label><input name="n" required maxlength="40" value="${esc(user ? user.name : '')}"></div>
        <div class="fld"><label>${T('రేటింగ్', 'Rating')}</label><div class="star-pick" id="starPick">${[1, 2, 3, 4, 5].map(i => `<span data-star="${i}">★</span>`).join('')}</div><input type="hidden" name="r" value="5"></div>
        <div class="fld full"><label>${T('మీ అభిప్రాయం', 'Your review')}</label><textarea name="t" required maxlength="600" placeholder="${T('ఈ పుస్తకం మీకు ఎలా అనిపించింది?', 'How did you like this book?')}"></textarea></div>
        <div class="full"><button class="btn">${T('సమీక్ష పంపండి', 'Post review')}</button></div></div></form>
      <div class="rev-grid">${revsFor(b.id).slice().reverse().map(r => `<div class="rev"><div class="top"><span class="av">${esc(initial(r.n))}</span><div><b>${esc(r.n)}</b><div class="s">${starStr(r.r)} <small>${fmtDate(r.d)}</small></div></div></div><p>${esc(r.t)}</p></div>`).join('')}</div>
    </section>
    ${section(T('ఇదే రచయిత నుంచి · ', 'More by ') + esc(ba(b)), sameAuthor, '#/books?author=' + encodeURIComponent(b.a))}
    ${samePub.length ? section(T('ఇంకా ', 'More from ') + esc(b.pub) + T(' నుంచి', ''), samePub, '#/books?pub=' + encodeURIComponent(b.pub)) : ''}
    ${section(T('ఇటీవల చూసినవి', 'Recently viewed'), recentL)}
    ${section(T('ఇది నచ్చితే ఇవీ నచ్చుతాయి', 'You may also like'), related.slice(0, 10), '#/books?pillar=' + b.pl)}
  </div>`;
  let q = 1, si = 0;
  $$('[data-step]').forEach(btn => btn.onclick = () => { q = Math.max(1, Math.min(b.stock, q + +btn.dataset.step)); $('#pq').textContent = q; });
  if ($('#addBtn')) {
    $('#addBtn').onclick = e => { addToBag(b.id, q, false, e.currentTarget); $('#addBtn').textContent = T('✓ సంచిలో ఉంది · ఇంకోటి వేయి', '✓ In bag · Add another'); };
    $('#buyNow').onclick = () => { if (!cart[b.id]) addToBag(b.id, q, true); go('#/checkout'); };
  }
  const trioUpd = () => { const sel = $$('[data-trio]:checked').map(i => byId(i.dataset.trio)); const tb = $('#trioBtn'); if (!tb) return; tb.textContent = sel.length ? T(`ఈ ${sel.length} సంచిలో వేయి · ${rs(sel.reduce((s, x) => s + x.p, 0))}`, `Add these ${sel.length} · ${rs(sel.reduce((s, x) => s + x.p, 0))}`) : T('కనీసం ఒకటి ఎంచుకోండి', 'Pick at least one'); tb.disabled = !sel.length; };
  $$('[data-trio]').forEach(i => i.onchange = trioUpd); trioUpd();
  if ($('#trioBtn')) $('#trioBtn').onclick = e => { const sel = $$('[data-trio]:checked'); sel.forEach((i, k) => setTimeout(() => addToBag(+i.dataset.trio, 1, k < sel.length - 1, i.closest('.deal-row')), k * 220)); };
  const slideTo = d => { const sl = $$('.slide'); si = (si + d + sl.length) % sl.length; sl.forEach((s, i) => s.classList.toggle('on', i === si)); $$('.gdots i').forEach((s, i) => s.classList.toggle('on', i === si)); };
  $$('[data-slide]').forEach(btn => btn.onclick = () => slideTo(+btn.dataset.slide));
  $('#zoom').onclick = () => { $('#lightbox').innerHTML = slides[si]; $('#lightbox').classList.add('on'); };
  $('#shareBtn').onclick = async () => { if (navigator.share) { try { await navigator.share({title: bt(b), text: bbl(b), url}); } catch (e) {} } else copy(url); };
  $('#copyBtn').onclick = () => copy(url);
  $$('[data-tab]').forEach(t => t.onclick = () => { $$('[data-tab]').forEach(x => x.classList.toggle('on', x === t)); $$('.tp').forEach((p, i) => p.classList.toggle('on', i === +t.dataset.tab)); });
  $('#writeRev').onclick = () => { $('#revForm').classList.toggle('on'); $('#revForm [name=n]').focus(); };
  const paint = v => $$('#starPick span').forEach(s => s.style.opacity = +s.dataset.star <= v ? 1 : .25);
  paint(5);
  $$('#starPick span').forEach(s => { s.onclick = () => { $('#revForm [name=r]').value = s.dataset.star; paint(+s.dataset.star); }; });
  $('#revForm').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target);
    (reviews[b.id] = reviews[b.id] || []).push({n: f.get('n').trim(), r: +f.get('r'), t: f.get('t').trim(), d: Date.now()});
    store.set(K.reviews, reviews); render(); setTimeout(() => { $('#reviews').scrollIntoView(); chilakaSay(T('🙏 ధన్యవాదాలు!', '🙏 Thank you!'), T('మీ సమీక్ష చేరింది', 'Your review is live')); }, 50);
  };
  return {title: bt(b)};
};
function copy(text) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(T('📋 లింక్ కాపీ అయింది', '📋 Link copied'))).catch(() => { prompt(T('ఈ లింక్ కాపీ చేయండి:', 'Copy this link:'), text); }); }

/* ---------------- WISHLIST ---------------- */
VIEWS.wishlist = app => {
  const l = [...wish].map(byId).filter(Boolean);
  app.innerHTML = `<div class="wrap page">${crumbs([T('సేవ్ చేసినవి', 'Saved')])}
    <span class="pill-tag">${T('తర్వాత కోసం', 'Saved for later')}</span><h1 class="big">${T('తర్వాత చదువుదాం ❤️', 'Your wishlist ❤️')}</h1>
    ${l.length ? `<div style="margin-bottom:20px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" id="allToBag">${T(`అన్నీ సంచిలోకి (${l.length}) →`, `Add all to bag (${l.length}) →`)}</button><button class="btn ghost sm" id="shareWish">🟢 ${T('WhatsApp లో పంపు', 'Share on WhatsApp')}</button></div><div class="grid">${l.map(b => card(b)).join('')}</div>`
    : emptyState(T('ఇంకా ఏమీ సేవ్ చేయలేదు', 'Nothing saved yet'), T('నచ్చిన పుస్తకం మీద 🤍 నొక్కండి, ఇక్కడ దాచి ఉంచుతాం.', 'Tap 🤍 on any book and we’ll keep it here for you.'))}</div>`;
  if (l.length) {
    $('#allToBag').onclick = e => { const av = l.filter(b => b.stock > 0), so = l.length - av.length; av.forEach(b => addToBag(b.id, 1, true)); chilakaSay(T('📚 సంచిలో పడ్డాయి!', '📚 In your bag!'), books(av.length) + (so ? T(` · ${so} అయిపోయాయి`, ` · ${so} sold out`) : '')); openDrawer(); };
    $('#shareWish').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent('My Kitiki wishlist 📚\n' + l.map(b => '• ' + (b.en || b.t) + ' — ' + (b.ae || b.a)).join('\n')), '_blank');
  }
  return {title: T('సేవ్ చేసినవి', 'Wishlist')};
};

/* ---------------- ACCOUNT ---------------- */
VIEWS.account = app => {
  const tab = route.arg || 'orders';
  if (!user) {
    app.innerHTML = `<div class="wrap page narrow"><h1 class="big">${T('నా ఖాతా', 'My account')}</h1><div class="card-box" style="text-align:center;padding:34px">
      ${parrotArt()}<h3 style="font-size:24px;color:var(--head);margin:6px 0">${T('మీ ఆర్డర్లన్నీ ఒకే చోట', 'All your orders in one place')}</h3><p class="sub" style="margin-bottom:18px">${T('మీ పేరు, ఫోన్ నంబర్‌తో లోపలికి రండి.', 'Sign in with your name and phone number.')}</p>
      <form id="signin" class="form-grid" style="max-width:460px;margin:0 auto;text-align:left">
        <div class="fld full"><label>${T('పేరు', 'Name')}</label><input name="name" required maxlength="40"></div>
        <div class="fld full"><label>${T('ఫోన్ (10 అంకెలు)', 'Phone (10 digits)')}</label><input name="phone" required inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10"><div class="e">${T('సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి', 'Enter a valid 10-digit mobile number')}</div></div>
        <div class="fld full"><label>${T('Email (ఐచ్ఛికం)', 'Email (optional)')}</label><input name="email" type="email"></div>
        <div class="full"><button class="btn block">${T('లోపలికి వెళ్దాం →', 'Sign in →')}</button><p class="consent-note">${T('కొనసాగడం ద్వారా మా <a href="#/page/privacy">గోప్యతా విధానం</a>కి అంగీకరిస్తున్నారు.', 'By continuing you agree to our <a href="#/page/privacy">Privacy Policy</a>.')}</p></div></form>
      <p class="sub" style="font-size:13px;margin-top:14px">${T('ఈ ప్రివ్యూలో వివరాలు మీ బ్రౌజర్‌లోనే ఉంటాయి. అసలు స్టోర్‌లో OTP తో లాగిన్ ఉంటుంది.', 'In this preview your details stay in your browser. The live store will use OTP sign-in.')}</p></div></div>`;
    $('#signin').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); user = {name: f.get('name').trim(), phone: f.get('phone').trim(), email: f.get('email').trim(), addr: null}; store.set(K.user, user); render(); chilakaSay(T(`🙏 స్వాగతం, ${esc(user.name)}!`, `🙏 Welcome, ${esc(user.name)}!`)); };
    return {title: T('నా ఖాతా', 'My account')};
  }
  const mine = orders.filter(o => o.phone === user.phone);
  const spent = mine.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0), pts = Math.floor(spent / 10);
  const statusName = st => { const s = ORDER_STEPS.find(x => x[0] === st); return s ? stepName(s) : T('రద్దయింది', 'Cancelled'); };
  let body = '';
  if (tab === 'orders') body = mine.length ? mine.slice().reverse().map(o => `<a class="order-card" href="#/order/${o.id}"><div><b>#${o.id}</b> · <small>${fmtDate(o.date)}</small><div class="sub">${o.items.map(i => esc(LANG === 'en' && byId(i.id) ? byId(i.id).en : i.t)).join(', ')}</div></div><div style="text-align:right"><span class="status ${o.status}">${statusName(o.status)}</span><div class="price" style="margin-top:4px">${rs(o.total)}</div></div></a>`).join('')
    : emptyState(T('ఇంకా ఆర్డర్లు లేవు', 'No orders yet'), T('మొదటి కథ కోసం కిటికీ తెరవండి!', 'Open the window to your first story!'));
  else if (tab === 'bag') { const Tt = totals(); body = Tt.cnt ? `<div class="card-box" style="margin-bottom:14px"><b>${books(Tt.cnt)} · ${rs(Tt.total)}</b><div style="color:#2E8B57;font-weight:600">${Tt.ship ? T(`ఇంకా ${rs(S.free - Tt.after)} కొంటే ఉచిత డెలివరీ`, `${rs(S.free - Tt.after)} more for free delivery`) : T('ఉచిత డెలివరీ వచ్చింది', 'Free delivery unlocked')}</div><div class="bar"><i style="width:${Math.min(100, Tt.after / S.free * 100)}%"></i></div></div>${Tt.ids.map(id => { const b = byId(id); return `<div class="order-card"><div style="display:flex;gap:14px;align-items:center"><a href="#/book/${esc(b.slug)}" style="width:50px;border-radius:2px 6px 6px 2px;overflow:hidden">${cover(b)}</a><div><b>${esc(bt(b))}</b><div class="price">${rs(b.p)}</div></div></div><div style="display:flex;gap:10px;align-items:center"><div class="qty"><button data-dec="${id}">−</button><span>${cart[id]}</span><button data-inc="${id}">+</button></div><button class="del" data-rm="${id}">🗑</button></div></div>`; }).join('')}<a class="btn block" href="#/checkout">${T('చెక్అవుట్ →', 'Checkout →')}</a>` : emptyState(T('సంచి ఖాళీగా ఉంది', 'Your bag is empty'), T('ఒక కథ వేసుకోండి!', 'Drop a story in!')); }
  else if (tab === 'alerts') {
    const my = alerts.filter(a => a.mine && a.status !== 'cancelled' && byId(a.book)).sort((a, c) => c.at - a.at);
    body = my.length ? `<div class="alert-list">${my.map(a => { const b = byId(a.book), back = b.stock > 0; return `<div class="alert-row ${back ? 'back' : ''}"><a href="#/book/${esc(b.slug)}" class="ac">${cover(b)}</a>
      <div class="at"><b><a href="#/book/${esc(b.slug)}">${esc(bt(b))}</a></b><small>${esc(ba(b))}</small>
        <span class="st">${back ? T('🎉 మళ్ళీ స్టాక్‌లో!', '🎉 Back in stock!') : T('⏳ స్టాక్ కోసం ఎదురుచూస్తున్నాం', '⏳ Waiting for stock') + (b.restock ? ' · ' + T(`సుమారు ${fmtShort(b.restock)}`, `around ${fmtShort(b.restock)}`) : '')}</span>
        <small>${T('అడిగింది', 'Requested')} ${fmtDate(a.at)} · ${esc(a.contact)}</small></div>
      <div class="aa">${back ? `<button class="add ${cart[b.id] ? 'done' : ''}" data-add="${b.id}">${cart[b.id] ? T('✓ సంచిలో', '✓ In bag') : T('+ సంచి', '+ Add')}</button>` : ''}<button class="linkbtn" data-unnotify="${a.id}">${T('తీసేయి', 'Remove')}</button></div></div>`; }).join('')}</div>`
      : emptyState(T('అలర్ట్‌లు లేవు', 'No alerts yet'), T('అయిపోయిన పుస్తకం మీద "చెప్పండి" నొక్కితే, అది మళ్ళీ వచ్చాక మీకు చెప్తాం.', 'Tap “Notify me” on a sold-out book and we’ll tell you when it’s back.'), `<a class="btn sm" href="#/books">${T('పుస్తకాలు చూద్దాం →', 'Browse books →')}</a>`);
  }
  else if (tab === 'points') body = `<div class="points"><small style="letter-spacing:.14em;font-weight:700">${T('కిటికీ పాయింట్లు', 'KITIKI POINTS')}</small><div class="n">${pts}</div><p>${T(`ప్రతి ₹10 కి 1 పాయింట్. మొత్తం కొన్నది ${rs(spent)}.`, `1 point for every ₹10. You’ve spent ${rs(spent)} so far.`)}</p></div>
    <div class="tier">${[['🌱 మొలక', '🌱 Sprout', 0], ['🌿 చిగురు', '🌿 Sapling', 100], ['🌳 మర్రిచెట్టు', '🌳 Banyan', 300]].map(([n, en, t], i, a) => `<div class="${pts >= t && (!a[i + 1] || pts < a[i + 1][2]) ? 'on' : ''}"><b>${T(n, en)}</b><br><small>${t}+ ${T('పాయింట్లు', 'points')}</small></div>`).join('')}</div>
    <p class="sub" style="margin-top:14px">${T('పాయింట్లను త్వరలో తగ్గింపుగా వాడుకోవచ్చు. ప్రస్తుతం స్వాగత కూపన్:', 'Points will soon work as discounts. Welcome coupon for now:')} <b>${esc((S.coupons[0] || {}).code || '')}</b></p>`;
  else if (tab === 'profile') { const a = user.addr || {}; body = `<form class="card-box" id="profile"><div class="form-grid">
    <div class="fld"><label>${T('పేరు', 'Name')}</label><input name="name" value="${esc(user.name)}" required></div><div class="fld"><label>${T('ఫోన్', 'Phone')}</label><input name="phone" value="${esc(user.phone)}" required pattern="[6-9][0-9]{9}" maxlength="10"></div>
    <div class="fld full"><label>Email</label><input name="email" type="email" value="${esc(user.email || '')}"></div>
    <div class="fld full"><label>${T('చిరునామా', 'Address')}</label><input name="line" value="${esc(a.line || '')}"></div>
    <div class="fld"><label>${T('ఊరు / నగరం', 'Town / city')}</label><input name="city" value="${esc(a.city || '')}"></div><div class="fld"><label>PIN</label><input name="pin" value="${esc(a.pin || '')}" pattern="[1-9][0-9]{5}" maxlength="6"></div>
    <div class="full" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn">${T('సేవ్ చేయి', 'Save')}</button><button type="button" class="btn ghost" id="lampToggle">🪔 ${T('లాంతరు mode', 'Lantern mode')}</button><button type="button" class="btn ghost" id="langToggle2">🌐 ${T('English', 'తెలుగు')}</button><button type="button" class="btn ghost danger" id="signout">${T('బయటికి వెళ్ళు', 'Sign out')}</button></div></div></form>`; }
  app.innerHTML = `<div class="wrap page narrow"><h1 class="big">${T('నమస్కారం', 'Namaskaram')}, ${esc(user.name)} 👋</h1>
    <div class="seg">${[['orders', 'నా ఆర్డర్లు', 'My orders'], ['bag', 'నా సంచి', 'My bag'], ['alerts', `🔔 అలర్ట్‌లు${alerts.some(a => a.mine && a.status === 'waiting') ? ` (${alerts.filter(a => a.mine && a.status === 'waiting').length})` : ''}`, `🔔 Alerts${alerts.some(a => a.mine && a.status === 'waiting') ? ` (${alerts.filter(a => a.mine && a.status === 'waiting').length})` : ''}`], ['points', 'కిటికీ పాయింట్లు', 'Kitiki points'], ['profile', 'ప్రొఫైల్', 'Profile']].map(([k, l, en]) => `<a href="#/account/${k}" class="${tab === k ? 'on' : ''}">${T(l, en)}</a>`).join('')}</div>${body}</div>`;
  if ($('#profile')) {
    $('#profile').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); Object.assign(user, {name: f.get('name').trim(), phone: f.get('phone').trim(), email: f.get('email').trim()}); user.addr = Object.assign(user.addr || {}, {line: f.get('line').trim(), city: f.get('city').trim(), pin: f.get('pin').trim()}); store.set(K.user, user); toast(T('✅ సేవ్ అయింది', '✅ Saved')); };
    $('#signout').onclick = () => { user = null; localStorage.removeItem(K.user); toast(T('మళ్ళీ రండి! 🙏', 'Come back soon! 🙏')); go('#/'); };
    $('#lampToggle').onclick = () => lamp(!document.body.classList.contains('lantern'));
    $('#langToggle2').onclick = () => setLang(LANG === 'en' ? 'te' : 'en');
  }
  return {title: T('నా ఖాతా', 'My account')};
};

/* ---------------- CHECKOUT ---------------- */
let repaintCheckout = null;   // set while the checkout page is open, so −/+/🗑 in the summary update it in place
VIEWS.checkout = app => {
  const T0 = totals(true);
  if (!T0.cnt) { app.innerHTML = `<div class="wrap page narrow">${emptyState(T('సంచి ఖాళీగా ఉంది', 'Your bag is empty'), T('చెక్అవుట్‌కి ముందు ఒక కథ వేసుకోండి!', 'Add a story before you check out!'))}</div>`; return {title: T('చెక్అవుట్', 'Checkout')}; }
  // LIVE: Shopify connected → every way into checkout (bag, Buy now, account, the 3D site) ends at Shopify's secure checkout
  if (shopifyReady()) { app.innerHTML = `<div class="wrap page narrow" style="text-align:center;padding:60px 0"><p class="sub">🔒 ${T('సురక్షిత చెల్లింపు పేజీకి తీసుకెళ్తున్నాం…', 'Taking you to secure checkout…')}</p></div>`; location.replace(shopifyCheckoutUrl()); return {title: T('చెక్అవుట్', 'Checkout')}; }
  const u = user || {}, a = u.addr || {}, so = soldOutInBag();
  app.innerHTML = `<div class="wrap page">${crumbs([T('చెక్అవుట్', 'Checkout')])}
  ${so.length ? `<div class="so-box" style="margin-bottom:18px"><b>😔 ${T('ఈ పుస్తకాలు అయిపోయాయి, ఈ ఆర్డర్‌లో లేవు:', 'These sold out and are not in this order:')}</b> <span>${so.map(id => esc(bt(byId(id)))).join(', ')}</span> <small>${T('సంచిలో "చెప్పండి" నొక్కితే స్టాక్ వచ్చాక చెప్తాం.', 'Tap “Notify me” in your bag and we’ll tell you when they’re back.')}</small></div>` : ''}
  <div class="co"><form id="coForm" novalidate>
    <h3>📞 ${T('సంప్రదింపు', 'Contact')}</h3><div class="form-grid">
      <div class="fld"><label>${T('పూర్తి పేరు', 'Full name')} *</label><input name="name" required maxlength="60" value="${esc(u.name || '')}"><div class="e">${T('పేరు ఇవ్వండి', 'Please enter your name')}</div></div>
      <div class="fld"><label>${T('మొబైల్ (10 అంకెలు)', 'Mobile (10 digits)')} *</label><input name="phone" required inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" value="${esc(u.phone || '')}"><div class="e">${T('సరైన 10 అంకెల నంబర్ ఇవ్వండి', 'Enter a valid 10-digit number')}</div></div>
      <div class="fld full"><label>${T('Email (ఆర్డర్ వివరాల కోసం)', 'Email (for order updates)')}</label><input name="email" type="email" value="${esc(u.email || '')}"><div class="e">${T('సరైన email ఇవ్వండి', 'Enter a valid email')}</div></div></div>
    <h3>🏠 ${T('డెలివరీ చిరునామా', 'Delivery address')}</h3><div class="form-grid">
      <div class="fld full"><label>${T('ఇంటి నంబర్, వీధి', 'House no., street')} *</label><input name="line" required value="${esc(a.line || '')}"><div class="e">${T('చిరునామా ఇవ్వండి', 'Please enter your address')}</div></div>
      <div class="fld full"><label>${T('ప్రాంతం / ల్యాండ్‌మార్క్', 'Area / landmark')}</label><input name="area" value="${esc(a.area || '')}"></div>
      <div class="fld"><label>${T('ఊరు / నగరం', 'Town / city')} *</label><input name="city" required value="${esc(a.city || '')}"><div class="e">${T('ఊరి పేరు ఇవ్వండి', 'Please enter your town')}</div></div>
      <div class="fld"><label>${T('రాష్ట్రం', 'State')} *</label><select name="state">${STATES.map(s => `<option ${(a.state || 'Telangana') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      <div class="fld"><label>${T('PIN కోడ్', 'PIN code')} *</label><input name="pin" required inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" value="${esc(a.pin || '')}"><div class="e">${T('6 అంకెల PIN ఇవ్వండి', 'Enter a 6-digit PIN')}</div></div>
      <div class="fld"><label>${T('డెలివరీ నోట్', 'Delivery note')}</label><input name="note" placeholder="${T('ఉదా: గేట్ దగ్గర ఇవ్వండి', 'e.g. Leave at the gate')}"></div>
      <label class="full" style="display:flex;gap:8px;align-items:center;font-size:15px"><input type="checkbox" name="save" checked style="accent-color:var(--green)"> ${T('తర్వాతి సారి కోసం ఈ వివరాలు గుర్తుంచుకో', 'Remember these details for next time')}</label>
      <label class="full" style="display:flex;gap:8px;align-items:center;font-size:15px"><input type="checkbox" name="gift" style="accent-color:var(--green)"> 🎁 ${T('బహుమతిగా పంపుతున్నాను (ధర లేని బిల్లు + చీటీ)', 'This is a gift (no prices on the bill + a note)')}</label>
      <div class="fld full" id="giftMsg" style="display:none"><label>${T('చీటీలో మీ మాట', 'Your note')}</label><textarea name="giftMsg" maxlength="200" style="min-height:70px"></textarea></div></div>
    <h3>💳 ${T('చెల్లింపు', 'Payment')}</h3><input type="hidden" name="pay" value="WhatsApp">
    <div class="card-box wa-pay" style="background:var(--sun);border:0"><b>💬 ${T('WhatsApp లో ఆర్డర్', 'Order on WhatsApp')}</b>
      <p class="sub" style="margin:4px 0 0;font-size:14px">${T('మీ ఆర్డర్ మాకు WhatsApp లో వస్తుంది. స్టాక్, డెలివరీ ధృవీకరించి UPI పేమెంట్ లింక్ పంపుతాం. ఇప్పుడు డబ్బు కట్టనవసరం లేదు.', 'Your order comes to us on WhatsApp. We confirm stock and delivery, then send you a UPI payment link. Nothing is charged now.')}</p></div>
    <label class="consent"><input type="checkbox" name="agree" required> <span>${T('<a href="#/page/terms">నిబంధనలు</a>, <a href="#/page/refunds">రీఫండ్ విధానం</a>, <a href="#/page/privacy">గోప్యతా విధానం</a> చదివి అంగీకరిస్తున్నాను.', 'I agree to the <a href="#/page/terms">Terms</a>, <a href="#/page/refunds">Refund policy</a> and <a href="#/page/privacy">Privacy Policy</a>.')}</span></label>
    <button class="btn block" style="margin-top:16px" id="placeBtn"></button>
  </form>
  <aside class="summary card-box"><h3>${T('మీ ఆర్డర్', 'Your order')}</h3><div id="sumItems"></div>
    <div class="coupon"><input id="cpn" placeholder="${T('కూపన్ కోడ్', 'Coupon code')}" value="${esc(coupon ? coupon.code : '')}"><button type="button" id="cpnBtn">${coupon ? T('తీసేయి', 'Remove') : T('వాడు', 'Apply')}</button></div><div class="bill" id="bill"></div>
    <div class="mchip date" style="margin-top:12px">📅 ${T('చేరేది', 'Arrives')} ${arrival()}</div></aside></div></div>`;
  const paintSummary = () => {
    const Tt = totals(true);
    if (!Tt.cnt) { render(); return; }   // last book removed → show the empty-bag state
    $('#sumItems').innerHTML = Tt.ids.map(id => { const b = byId(id); return `<div class="sum-it"><a class="th" href="#/book/${esc(b.slug)}" aria-label="${esc(bt(b))}">${cover(b)}<i>${cart[id]}</i></a><div><a class="sum-t" href="#/book/${esc(b.slug)}"><b>${esc(bt(b))}</b></a><br><small class="sub">${esc(ba(b))} · ${rs(b.p)}</small>
      <div class="sum-ctl"><div class="qty"><button type="button" data-dec="${id}" aria-label="${T('ఒకటి తగ్గించు', 'One less')}">−</button><span>${cart[id]}</span><button type="button" data-inc="${id}" aria-label="${T('ఒకటి పెంచు', 'One more')}">+</button></div><button type="button" class="del" data-rm="${id}" aria-label="${T('తీసేయి', 'Remove')}" title="${T('తీసేయి', 'Remove')}">🗑</button></div></div><b>${rs(b.p * cart[id])}</b></div>`; }).join('');
    $('#bill').innerHTML = `<div><span>${T('పుస్తకాలు', 'Items')} (${Tt.cnt})</span><span>${rs(Tt.sub)}</span></div>${Tt.dealOff ? `<div><span>${T('కట్ట తగ్గింపు', 'Bundle discount')} (${S.dealPct}%)</span><span class="free">−${rs(Tt.dealOff)}</span></div>` : ''}${Tt.couponOff ? `<div><span>${T('కూపన్', 'Coupon')} ${esc(coupon.code)}</span><span class="free">−${rs(Tt.couponOff)}</span></div>` : ''}<div><span>🚚 ${T('డెలివరీ', 'Delivery')}</span><span class="${Tt.ship ? '' : 'free'}">${Tt.ship ? rs(Tt.ship) : 'FREE'}</span></div><div class="tot"><span>${T('మొత్తం', 'Total')}</span><span>${rs(Tt.total)}</span></div>`;
    const pay = ($('[name=pay]:checked') || {}).value;
    $('#placeBtn').textContent = `💬 ${T('WhatsApp లో ఆర్డర్ పంపు', 'Send order on WhatsApp')} · ${rs(Tt.total)}`;
  };
  paintSummary(); repaintCheckout = paintSummary;
  $$('[name=pay]').forEach(r => r.onchange = paintSummary);
  $('[name=gift]').onchange = e => $('#giftMsg').style.display = e.target.checked ? 'block' : 'none';
  $('#cpnBtn').onclick = () => {
    if (coupon) { coupon = null; $('#cpn').value = ''; $('#cpnBtn').textContent = T('వాడు', 'Apply'); toast(T('కూపన్ తీసేశాం', 'Coupon removed')); return paintSummary(); }
    const c = (S.coupons || []).find(x => x.code.toUpperCase() === $('#cpn').value.trim().toUpperCase());
    if (!c) return toast(T('ఈ కూపన్ పని చేయదు 😕', 'That coupon doesn’t work 😕'));
    coupon = c; $('#cpnBtn').textContent = T('తీసేయి', 'Remove'); chilakaSay(T(`🎉 ${c.code}: ${c.pct}% తగ్గింపు!`, `🎉 ${c.code}: ${c.pct}% off!`)); paintSummary();
  };
  $('#coForm').onsubmit = e => {
    e.preventDefault(); const form = e.target; let ok = true;
    $$('.fld', form).forEach(f => { const i = $('input,select', f); const bad = i && !i.checkValidity(); f.classList.toggle('err', bad); if (bad && ok) { ok = false; i.focus(); } });
    if (!ok) return toast(T('దయచేసి ఎర్రగా ఉన్న వివరాలు సరిచేయండి', 'Please fix the fields marked in red'));
    if (!form.agree.checked) { form.querySelector('.consent').classList.add('err'); return toast(T('దయచేసి నిబంధనలకు అంగీకరించండి', 'Please accept the Terms and Privacy Policy')); }
    const f = Object.fromEntries(new FormData(form)), Tt = totals(true);
    const short = Tt.ids.find(id => cart[id] > byId(id).stock); if (short) return toast(`${bt(byId(short))}: ${T('స్టాక్ సరిపోదు', 'not enough stock')}`);
    const o = {id: 'KT' + Date.now().toString(36).toUpperCase().slice(-6), date: Date.now(), name: f.name, phone: f.phone, email: f.email,
      addr: {line: f.line, area: f.area, city: f.city, state: f.state, pin: f.pin}, note: f.note, gift: !!f.gift, giftMsg: f.giftMsg || '', pay: f.pay,
      items: Tt.ids.map(id => ({id, t: byId(id).t, p: byId(id).p, q: cart[id]})), sub: Tt.sub, dealOff: Tt.dealOff, couponOff: Tt.couponOff, coupon: coupon ? coupon.code : '', ship: Tt.ship, total: Tt.total,
      status: 'placed', history: [{s: 'placed', d: Date.now()}]};
    Tt.ids.forEach(id => { byId(id).stock = Math.max(0, byId(id).stock - cart[id]); });
    saveBooks(); orders.push(o); store.set(K.orders, orders);
    // send it to the shop: WhatsApp (opened inside this click, so pop-up blockers allow it) + Firestore when configured
    fbSave('orders', {orderId: o.id, name: String(o.name).slice(0, 60), phone: String(o.phone).slice(0, 15), email: String(o.email || '').slice(0, 120),
      address: orderAddr(o).slice(0, 400), items: orderLines(o).slice(0, 3000), total: o.total, note: String((o.note || '') + (o.gift ? ' | GIFT: ' + o.giftMsg : '')).slice(0, 400)});
    window.open(waLink(orderMessage(o)), '_blank');
    if (f.save) { user = Object.assign(user || {}, {name: f.name, phone: f.phone, email: f.email, addr: o.addr}); store.set(K.user, user); }
    cart = {}; coupon = null; sync();
    go('#/order/' + o.id);
  };
  return {title: T('చెక్అవుట్', 'Checkout')};
};

/* ---------------- ORDER CONFIRMATION / TRACKING ---------------- */
VIEWS.order = app => {
  const o = orders.find(x => x.id === route.arg);
  if (!o) return VIEWS.notfound(app);
  const idx = ORDER_STEPS.findIndex(s => s[0] === o.status), fresh = Date.now() - o.date < 10 * 60 * 1000;
  app.innerHTML = `<div class="wrap page narrow">
    ${fresh ? `<div style="text-align:center;margin-bottom:16px" id="thanks">${parrotArt()}<h1 class="big" style="margin:0">${T('ధన్యవాదాలు', 'Thank you')}, ${esc(o.name)}!</h1><p class="sub">${o.pay === 'WhatsApp' ? T('మీ ఆర్డర్ WhatsApp లో మాకు పంపారు. స్టాక్ ధృవీకరించి UPI పేమెంట్ లింక్ పంపుతాం. WhatsApp తెరుచుకోకపోతే కింది బటన్ నొక్కండి.', 'Your order is on its way to us on WhatsApp. We’ll confirm stock and send a UPI payment link. If WhatsApp didn’t open, tap the button below.') : T('మీ పుస్తకం బయలుదేరడానికి సిద్ధమవుతోంది. త్వరలో మీ గడప దగ్గర.', 'Your books are getting ready to travel. They’ll be at your doorstep soon.')}</p></div>` : `<h1 class="big">${T('ఆర్డర్', 'Order')} #${o.id}</h1>`}
    <div class="card-box"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px"><div><b>${T('ఆర్డర్', 'Order')} #${o.id}</b><div class="sub">${new Date(o.date).toLocaleString('en-IN', {dateStyle: 'medium', timeStyle: 'short'})} · ${esc(o.pay)}</div></div>${o.status === 'cancelled' ? `<span class="status cancelled">${T('రద్దయింది', 'Cancelled')}</span>` : `<span class="mchip date">📅 ${T('చేరేది', 'Arrives')} ${arrival()}</span>`}</div>
      ${o.status !== 'cancelled' ? `<div class="timeline">${ORDER_STEPS.map((s, i) => `<div class="st ${i <= idx ? 'done' : ''}"><i>${i <= idx ? '✓' : s[1]}</i>${stepName(s)}</div>`).join('')}</div>` : ''}</div>
    <div class="card-box" style="margin-top:14px"><h3 style="color:var(--head);margin-bottom:8px">${T('పుస్తకాలు', 'Books')}</h3>${o.items.map(i => { const b = byId(i.id); return `<div class="sum-it"><div class="th">${b ? cover(b) : '📕'}<i>${i.q}</i></div><div><b>${esc(b ? bt(b) : i.t)}</b></div><b>${rs(i.p * i.q)}</b></div>`; }).join('')}
      <div class="bill" style="margin-top:8px"><div><span>${T('పుస్తకాలు', 'Items')}</span><span>${rs(o.sub)}</span></div>${o.dealOff ? `<div><span>${T('కట్ట తగ్గింపు', 'Bundle discount')}</span><span class="free">−${rs(o.dealOff)}</span></div>` : ''}${o.couponOff ? `<div><span>${T('కూపన్', 'Coupon')} ${esc(o.coupon)}</span><span class="free">−${rs(o.couponOff)}</span></div>` : ''}<div><span>${T('డెలివరీ', 'Delivery')}</span><span class="${o.ship ? '' : 'free'}">${o.ship ? rs(o.ship) : 'FREE'}</span></div><div class="tot"><span>${T('మొత్తం', 'Total')}</span><span>${rs(o.total)}</span></div></div></div>
    <div class="card-box" style="margin-top:14px"><b>📍 ${T('డెలివరీ చిరునామా', 'Delivery address')}</b><p class="sub">${esc(o.name)} · ${esc(o.phone)}<br>${esc([o.addr.line, o.addr.area, o.addr.city, o.addr.state, o.addr.pin].filter(Boolean).join(', '))}</p>${o.gift ? `<p>🎁 ${T('బహుమతి', 'Gift')}${o.giftMsg ? ': "' + esc(o.giftMsg) + '"' : ''}</p>` : ''}</div>
    <div class="cta" style="margin-top:18px;justify-content:center">${o.pay === 'WhatsApp' ? `<a class="btn green" id="waSend" target="_blank" rel="noopener" href="${waLink(orderMessage(o))}">💬 ${T('ఆర్డర్ WhatsApp లో పంపు', 'Send order on WhatsApp')}</a>` : `<a class="btn green" target="_blank" rel="noopener" href="${waLink(`Namaskaram Kitiki! About my order #${o.id} (${rs(o.total)}).`)}">💬 ${T('WhatsApp లో అడగండి', 'Ask on WhatsApp')}</a>`}<a class="btn" href="#/books">${T('ఇంకా పుస్తకాలు →', 'More books →')}</a><a class="btn ghost" href="#/account/orders">${T('నా ఆర్డర్లు', 'My orders')}</a></div></div>`;
  if (fresh && !reduceMotion) setTimeout(() => { const r = $('#thanks .parrot-art').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); setTimeout(() => burst(r.left + r.width / 2, r.top + r.height / 3), 350); }, 300);
  return {title: T('ఆర్డర్', 'Order') + ' #' + o.id};
};

/* ---------------- COLLECTIONS ---------------- */
VIEWS.collections = app => {
  const coll = (href, e, bg, t, sub) => `<a class="coll" href="${href}"><span class="e" style="background:${bg}">${e}</span><span><b>${t}</b><small>${sub}</small></span></a>`;
  const cnt = fn => books(BOOKS.filter(fn).length);
  const h2 = (t) => `<h2 style="font-size:26px;margin:30px 0 14px">${t}</h2>`;
  app.innerHTML = `<div class="wrap page">${crumbs([T('కలెక్షన్లు', 'Collections')])}
    <span class="pill-tag">${T('కలెక్షన్లు', 'Collections')}</span><h1 class="big">${T('ఏ కిటికీ తెరుద్దాం?', 'Which window shall we open?')}</h1>
    ${h2('🪟 ' + T('ఐదు కిటికీలు', 'The five windows'))}<div class="coll-grid">${PILLARS.map(p => coll('#/books?pillar=' + p.k, p.em, p.bg, plName(p), cnt(b => b.pl === p.k))).join('')}</div>
    ${h2('💭 ' + T('మూడ్‌ని బట్టి', 'By mood'))}<div class="coll-grid">${MOODS.map(m => { const l = moodL(m); return coll('#/books?mood=' + m.k, l.split(' ')[0], 'var(--sun)', l.split(' ').slice(1).join(' '), cnt(b => b.moods.includes(m.k))); }).join('')}</div>
    ${h2('📍 ' + T('మన ఊరి కథలు', 'Stories from our regions'))}<div class="coll-grid">${REGIONS.map(r => coll('#/books?reg=' + r.k, r.ic, 'var(--sun)', regName(r), cnt(b => b.reg === r.k))).join('')}</div>
    ${h2('₹ ' + T('జేబు ఖర్చు', 'By price'))}<div class="coll-grid">${coll('#/books?max=150', '🪙', '#FFE9A8', T('₹150 లోపు', 'Under ₹150'), cnt(b => b.p <= 150))}${coll('#/books?max=300', '🐷', '#CDE9DC', T('₹300 లోపు', 'Under ₹300'), cnt(b => b.p <= 300))}${coll('#/books?min=301', '🐘', '#F6D3CC', '₹300+', cnt(b => b.p > 300))}${coll('#/books?sale=1', '🏷', '#F8DCD9', T('తగ్గింపులో', 'On sale'), cnt(b => b.mrp > b.p))}</div>
  </div>`;
  return {title: T('కలెక్షన్లు', 'Collections')};
};

/* ---------------- READING ROOM (reading accessories · coming soon) ---------------- */
/* Flat 2D illustrations for each product (viewBox 200×140), in the brand palette. */
function brArt(kind) {
  const W = (inner, bg = '#FFF1CC') => `<svg viewBox="0 0 200 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true"><rect width="200" height="140" rx="18" fill="${bg}"/>${inner}</svg>`;
  const teeth = (y, w, c) => [...Array(Math.ceil(w / 12))].map((_, i) => `<path d="M${i * 12} ${y} l6 -8 l6 8z" fill="${c}"/>`).join('');
  switch (kind) {
    case 'calendar': return W(`<rect x="58" y="22" width="84" height="100" rx="8" fill="#7B4B2A"/><rect x="62" y="30" width="76" height="86" rx="4" fill="#FBF4E4"/>
      <rect x="62" y="30" width="76" height="20" fill="#B83227"/><text x="100" y="45" font-size="11" font-weight="800" fill="#fff" text-anchor="middle" font-family="Baloo Tammudu 2,sans-serif">జనవరి · 2027</text>
      <text x="100" y="92" font-size="40" font-weight="800" fill="#0F4537" text-anchor="middle" font-family="Baloo Tammudu 2,sans-serif">౧</text>
      <text x="100" y="108" font-size="8" fill="#7B4B2A" text-anchor="middle" font-family="Baloo Tammudu 2,sans-serif">రోజుకో పద్యం</text>
      <circle cx="80" cy="26" r="4" fill="#E8A317"/><circle cx="120" cy="26" r="4" fill="#E8A317"/>
      <path d="M146 96 l26 -6 l-4 26 l-24 4z" fill="#FBF4E4" stroke="#E6D8B8" transform="rotate(12 158 106)"/>`, '#FFE9A8');
    case 'kanchi': return W([['#5B2A4C', '#B83227', 40], ['#1F6B57', '#E8A317', 78], ['#B83227', '#0F4537', 116]].map(([body, border, x], i) => `
      <g transform="rotate(${(i - 1) * 6} ${x + 22} 120)"><rect x="${x}" y="24" width="44" height="96" rx="4" fill="${body}"/>
      <rect x="${x}" y="96" width="44" height="24" fill="${border}"/><rect x="${x}" y="94" width="44" height="3" fill="#E8B64A"/>
      <g transform="translate(${x} 96)">${teeth(0, 44, '#E8B64A')}</g><rect x="${x}" y="24" width="6" height="96" fill="${border}"/>
      ${[0, 1, 2].map(r => [0, 1].map(c => `<circle cx="${x + 16 + c * 14}" cy="${40 + r * 16}" r="2" fill="#E8B64A"/>`).join('')).join('')}</g>`).join(''), '#F6D3CC');
    case 'postcards': return W([0, 1, 2].map(i => `<g transform="rotate(${(i - 1) * 10} 100 80)"><rect x="52" y="34" width="96" height="66" rx="5" fill="#FBF4E4" stroke="#E6D8B8"/>
      <rect x="60" y="42" width="30" height="22" fill="${['#E8A317', '#1F6B57', '#B83227'][i]}"/><line x1="98" y1="48" x2="138" y2="48" stroke="#C9B48A" stroke-width="2"/><line x1="98" y1="60" x2="138" y2="60" stroke="#C9B48A" stroke-width="2"/><line x1="60" y1="80" x2="138" y2="80" stroke="#C9B48A" stroke-width="2"/></g>`).join(''), '#CDE9DC');
    case 'journal': return W(`<rect x="62" y="20" width="76" height="104" rx="6" fill="#0F4537"/><rect x="62" y="20" width="10" height="104" fill="#1F6B57"/>
      <path d="M100 46 a18 22 0 0 1 18 22 v22 h-36 v-22 a18 22 0 0 1 18 -22z" fill="#FFF1CC"/><rect x="99" y="48" width="2" height="42" fill="#7B4B2A"/>
      <text x="104" y="110" font-size="10" font-weight="800" fill="#E8A317" text-anchor="middle" font-family="Baloo Tammudu 2,sans-serif">చదువు డైరీ</text><rect x="128" y="20" width="5" height="40" fill="#B83227"/>`, '#FFE9A8');
    case 'bookmark': return W([['#B83227', 54], ['#1F6B57', 84], ['#E8A317', 114], ['#7B4B2A', 144]].map(([c, x], i) => `<g transform="rotate(${(i - 1.5) * 7} ${x} 120)"><rect x="${x - 12}" y="18" width="24" height="96" rx="3" fill="#F3E1C2" stroke="${c}" stroke-width="2"/>
      ${[0, 1, 2].map(k => `<circle cx="${x}" cy="${38 + k * 26}" r="7" fill="${c}"/><circle cx="${x}" cy="${38 + k * 26}" r="2.5" fill="#3B2A1A"/>`).join('')}<line x1="${x}" y1="114" x2="${x}" y2="128" stroke="${c}" stroke-width="3"/></g>`).join(''), '#FBE7D3');
    case 'parrot': return W(`<rect x="96" y="50" width="8" height="80" rx="2" fill="#D4A03A"/><ellipse cx="100" cy="46" rx="16" ry="22" fill="#55B947"/><circle cx="96" cy="22" r="11" fill="#55B947"/>
      <path d="M86 22 l-9 4 l9 3z" fill="#C8322A"/><circle cx="93" cy="20" r="2" fill="#111"/><path d="M104 40 q14 10 6 30 q-10 -8 -6 -30z" fill="#2F8A3A"/>`, '#CDE9DC');
    case 'gopuram': return W([62, 138].map(x => [0, 1, 2, 3, 4].map(k => `<rect x="${x - 22 + k * 4}" y="${108 - k * 16}" width="${44 - k * 8}" height="16" rx="2" fill="${k % 2 ? '#C9962B' : '#D4A03A'}"/>`).join('') + `<circle cx="${x}" cy="26" r="5" fill="#E8B64A"/>`).join('') +
      ['#1F6B57', '#B83227', '#E8A317', '#2F3A6B'].map((c, i) => `<rect x="${84 + i * 8}" y="${54 + (i % 2) * 6}" width="8" height="${70 - (i % 2) * 6}" fill="${c}"/>`).join(''), '#FFE9A8');
    case 'lantern': return W(`<circle cx="100" cy="70" r="46" fill="#FFD27A" opacity=".45"/><circle cx="100" cy="74" r="28" fill="#FFC75A" opacity=".55"/>
      <path d="M84 50 h32 l6 50 h-44z" fill="#FFE1A0"/><path d="M84 50 h32 l6 50 h-44z" fill="none" stroke="#2B2420" stroke-width="3"/><line x1="100" y1="50" x2="100" y2="100" stroke="#2B2420" stroke-width="2"/>
      <path d="M80 50 l20 -16 l20 16z" fill="#2B2420"/><rect x="76" y="100" width="48" height="8" rx="2" fill="#2B2420"/><circle cx="100" cy="28" r="6" fill="none" stroke="#2B2420" stroke-width="3"/><ellipse cx="100" cy="82" rx="5" ry="9" fill="#E8A317"/>`, '#3A2C12');
    case 'stand': return W(`<path d="M50 118 l50 -50 l50 50" fill="none" stroke="#7B4B2A" stroke-width="8" stroke-linecap="round"/><path d="M44 82 q28 -14 56 0 q28 -14 56 0 v8 q-28 -12 -56 2 q-28 -14 -56 -2z" fill="#FBF4E4" stroke="#C9B48A"/>
      <line x1="100" y1="82" x2="100" y2="92" stroke="#C9B48A"/><rect x="106" y="80" width="3" height="30" fill="#B83227"/>`, '#F6D3CC');
    case 'ikat': return W(`<rect x="56" y="22" width="88" height="104" rx="10" fill="#B83227"/>${[0, 1, 2, 3].map(r => [0, 1, 2].map(c => `<rect x="${70 + c * 26}" y="${34 + r * 24}" width="12" height="12" fill="${['#E8A317', '#0F4537', '#FBF4E4'][(r + c) % 3]}" transform="rotate(45 ${76 + c * 26} ${40 + r * 24})"/>`).join('')).join('')}
      <path d="M78 22 q22 -22 44 0" fill="none" stroke="#7B4B2A" stroke-width="4"/>`, '#FFE9A8');
    case 'shelf': return W(`<path d="M58 124 v-60 a42 42 0 0 1 84 0 v60z" fill="#1F6B57"/><path d="M68 118 v-54 a32 32 0 0 1 64 0 v54z" fill="#FBF4E4"/><rect x="66" y="86" width="68" height="5" fill="#7B4B2A"/>
      ${['#B83227', '#E8A317', '#2F3A6B', '#7B4B2A', '#1F6B57'].map((c, i) => `<rect x="${74 + i * 11}" y="${62 + (i % 2) * 4}" width="9" height="${24 - (i % 2) * 4}" fill="${c}"/>`).join('')}<circle cx="100" cy="106" r="7" fill="#55B947"/>`, '#CDE9DC');
    case 'cushion': return W(`<rect x="40" y="70" width="120" height="44" rx="18" fill="#3B3129"/><rect x="40" y="88" width="120" height="6" fill="#E8A317"/><rect x="40" y="96" width="120" height="3" fill="#B83227"/>
      <rect x="54" y="42" width="92" height="30" rx="15" fill="#3B3129"/><rect x="96" y="42" width="6" height="30" fill="#E8A317"/>`, '#FFE9A8');
    case 'toys': return W([['#D0473A', 62], ['#E8A317', 100], ['#2F8A3A', 138]].map(([c, x]) => `<ellipse cx="${x}" cy="98" rx="16" ry="20" fill="${c}"/><circle cx="${x}" cy="66" r="11" fill="${c}"/><path d="M${x - 8} 58 l8 -14 l8 14z" fill="#0F4537"/><ellipse cx="${x - 5}" cy="92" rx="4" ry="7" fill="#fff" opacity=".35"/>`).join(''), '#FBE7D3');
    case 'poster': return W(`<rect x="50" y="16" width="100" height="112" rx="4" fill="#FBF4E4" stroke="#E8A317" stroke-width="4"/>
      ${['అ', 'ఆ', 'ఇ', 'ఈ', 'ఉ', 'ఊ', 'ఋ', 'ఎ', 'ఏ'].map((l, i) => `<text x="${72 + (i % 3) * 28}" y="${48 + Math.floor(i / 3) * 30}" font-size="22" font-weight="800" fill="${['#1F6B57', '#B83227', '#2F3A6B'][i % 3]}" text-anchor="middle" font-family="Baloo Tammudu 2,sans-serif">${l}</text>`).join('')}`, '#D9DDF3');
    default: return W('<text x="100" y="86" font-size="44" text-anchor="middle">✨</text>');
  }
}
const brWanted = () => new Set(store.get('kitiki-bookroom-want', []));
function brCard(it) {
  const want = brWanted().has(it.id), live = it.status === 'live';
  return `<article class="br-card">
    <div class="br-art">${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy">` : brArt(it.art)}</div>
    <h3>${esc(T(it.te, it.en))}</h3><p class="br-craft">${esc(T(it.craftTe || it.craft, it.craft))}</p>
    <div class="br-row">${live && it.price ? `<b class="price">${rs(it.price)}</b>` : `<span class="br-soon">${T('త్వరలో', 'Coming soon')}</span>`}
      ${live && it.link ? `<a class="add" href="${esc(it.link)}">${T('కొనండి', 'Buy')}</a>` : `<button class="br-want ${want ? 'on' : ''}" data-br-want="${esc(it.id)}" aria-pressed="${want}">${want ? T('❤️ కావాలి', '❤️ Want it') : T('🤍 కావాలి', '🤍 Want it')}</button>`}</div></article>`;
}
VIEWS['reading-room'] = app => {
  const cat = route.params.cat || '';
  const list = BOOKROOM.filter(i => !cat || i.cat === cat);
  const me = user || {};
  app.innerHTML = `<div class="wrap page">${crumbs([T('చదువు గది', 'Reading Room')])}
    <div class="br-hero">
      <div><span class="pill-tag br-new">✨ ${T('కొత్తది · త్వరలో', 'New · coming soon')}</span>
        <h1 class="big">${T('కిటికీ చదువు గది', 'The Kitiki Reading Room')}</h1>
        <p class="sub">${T('మీరు చదువుకునే మూల కోసం: రోజుకో పద్యం క్యాలెండర్, కంచిపట్టు అంచు పుస్తకాలు, కలంకారీ బుక్‌మార్క్‌లు, లాంతరు దీపాలు, ఇంకా ఎన్నో. ఆంధ్ర, తెలంగాణ కళాకారులతో కలిసి.', 'For the corner where you read: a Telugu verse-a-day tear-off calendar, Kanchipuram-pattern books, Kalamkari bookmarks, lantern lamps and more, made with artisans from Andhra & Telangana.')}</p>
        <a class="btn" href="#br-wait" data-scroll="br-wait">🔔 ${T('వెయిట్‌లిస్ట్‌లో చేరండి', 'Join the waitlist')}</a></div>
      <div class="br-hero-art">${['calendar', 'kanchi', 'lantern', 'bookmark'].map(a => `<div>${brArt(a)}</div>`).join('')}</div>
    </div>
    <div class="br-cats" role="tablist">${[['', T('అన్నీ', 'Everything'), '✨'], ...BOOKROOM_CATS.map(c => [c.k, T(c.te, c.en), c.ic])].map(([k, l, ic]) =>
      `<a class="chip ${k === cat ? 'on' : ''}" role="tab" aria-selected="${k === cat}" href="#/reading-room${k ? '?cat=' + k : ''}">${ic} ${esc(l)} <small>${k ? BOOKROOM.filter(i => i.cat === k).length : BOOKROOM.length}</small></a>`).join('')}</div>
    <div class="br-grid">${list.map(brCard).join('')}</div>
    <form class="card-box br-wait" id="br-wait" novalidate>
      <div><h2>${T('మొదట మీకే తెలియాలి', 'Be first through the door')}</h2><p class="sub">${T('చదువు గది తెరిచిన రోజు ఒక్క సందేశం, ముందస్తు ధరతో. స్పామ్ లేదు.', 'One message the day the Reading Room opens, with early-bird prices. No spam.')}</p></div>
      <div class="form-grid">
        <div class="fld"><label>${T('పేరు', 'Name')}</label><input name="name" required maxlength="40" value="${esc(me.name || '')}"></div>
        <div class="fld"><label>${T('WhatsApp లేదా Email', 'WhatsApp or email')}</label><input name="contact" required maxlength="60" value="${esc(me.phone || me.email || '')}" placeholder="98xxxxxx10 · you@mail.com"></div>
        <div class="full"><button class="btn green">🔔 ${T('వెయిట్‌లిస్ట్‌లో చేరండి', 'Join the waitlist')}</button> <span class="br-msg" id="brMsg" role="status"></span></div>
      </div></form>
  </div>`;
  return {title: T('చదువు గది', 'Reading Room')};
};
VIEWS['book-room'] = VIEWS['reading-room'];   // old links keep working
document.addEventListener('click', e => {
  const w = e.target.closest('[data-br-want]'); if (!w) return;
  const s = brWanted(), id = w.dataset.brWant; s.has(id) ? s.delete(id) : s.add(id); store.set('kitiki-bookroom-want', [...s]);
  w.outerHTML = brCard(BOOKROOM.find(i => i.id === id)).match(/<button[^]*?<\/button>/)[0];
  if (s.has(id)) chilakaSay(T('❤️ గుర్తుపెట్టుకున్నా!', '❤️ Noted!'), T('వెయిట్‌లిస్ట్‌లో చేరితే, వచ్చిన రోజే చెప్తా.', 'Join the waitlist and I’ll tell you the day it arrives.'));
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'br-wait') return; e.preventDefault();
  const f = new FormData(e.target), name = String(f.get('name') || '').trim(), contact = String(f.get('contact') || '').trim(), msg = $('#brMsg');
  const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact), okPhone = /^(\+\d{8,15}|[6-9]\d{9})$/.test(contact.replace(/[\s()-]/g, ''));
  if (!name || !(okMail || okPhone)) { msg.className = 'br-msg err'; msg.textContent = T('పేరు, సరైన ఫోన్ లేదా email ఇవ్వండి', 'Please enter your name and a valid phone or email'); return; }
  const items = [...brWanted()].map(id => (BOOKROOM.find(i => i.id === id) || {}).en).filter(Boolean);
  const list = store.get('kitiki-bookroom-waitlist', []); list.push({name, contact, items, at: Date.now(), lang: LANG}); store.set('kitiki-bookroom-waitlist', list);
  msg.className = 'br-msg';
  msg.innerHTML = T('🎉 మీరు వెయిట్‌లిస్ట్‌లో ఉన్నారు! ', '🎉 You’re on the list! ') + `<a target="_blank" rel="noopener" href="${waLink(`Namaskaram Kitiki! Please add me to the Reading Room waitlist. Name: ${name} · Contact: ${contact}${items.length ? ' · Interested in: ' + items.join(', ') : ''}`)}">${T('WhatsApp లో నిర్ధారించండి →', 'Confirm on WhatsApp →')}</a>`;
  chilakaSay(T('🎉 చదువు గది తెరిచిన రోజు మీకే మొదట!', '🎉 You’ll be first through the Reading Room door!'));
});

/* ---------------- STATIC PAGES ---------------- */
/* ---------------- legal ---------------- */
const fillme = (v, label) => v ? esc(v) : `<span class="fillme" title="Admin → Settings">[${label}: add in Admin → Settings]</span>`;
const LEGAL_UPDATED = '27 November 2026';
const legalHead = () => `<p class="legal-meta">${T('చివరిగా మార్చింది', 'Last updated')}: ${LEGAL_UPDATED} · ${fillme(S.legalName, 'Legal name')}${S.owner ? ' (' + esc(S.owner) + ')' : ''}</p>`;
const teSummary = items => LANG === 'en' ? '' : `<div class="legal-te"><b>సంక్షిప్తంగా</b><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul><small>పూర్తి వివరాలు కింద ఇంగ్లీష్‌లో ఉన్నాయి; అదే చట్టపరంగా వర్తిస్తుంది.</small></div>`;
const legalContact = () => `<p>${fillme(S.legalName, 'Legal name')}${S.owner ? ', proprietor ' + esc(S.owner) : ''}<br>${fillme(S.address, 'Registered address').replace(/\n/g, '<br>')}<br>Email: <a href="mailto:${esc(S.email)}">${esc(S.email)}</a> · Phone / WhatsApp: ${esc(S.phone || '+' + S.wa)}${S.gstin ? '<br>GSTIN: ' + esc(S.gstin) : ''}</p>`;
const LEGAL = {
  privacy: [() => T('గోప్యతా విధానం', 'Privacy Policy'), () => `<div class="prose legal">${legalHead()}${teSummary([
      'ఆర్డర్ పంపడానికి, మీకు సమాచారం ఇవ్వడానికి అవసరమైన వివరాలు మాత్రమే తీసుకుంటాం: పేరు, ఫోన్, email, చిరునామా.',
      'మీ వివరాలను ఎవరికీ అమ్మము. చెల్లింపు (Razorpay / Shopify), కొరియర్, హోస్టింగ్ (Google Firebase) సంస్థలతో పని కోసం మాత్రమే పంచుకుంటాం.',
      '"స్టాక్ వచ్చాక చెప్పండి", వార్తాలేఖ మీ అనుమతితో మాత్రమే. ఎప్పుడైనా ఆపేయొచ్చు.',
      'మీ వివరాలు చూడాలన్నా, సరిచేయాలన్నా, తొలగించాలన్నా ఫిర్యాదుల అధికారికి రాయండి.'])}
    <h2>1. Who we are</h2><p>This website is run by:</p>${legalContact()}
    <p>We act as the <b>data fiduciary</b> for the personal data described below under India's Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information Technology Act, 2000.</p>
    <h2>2. What we collect</h2><ul>
      <li><b>Order details</b>: name, mobile number, email, delivery address, books ordered, gift note.</li>
      <li><b>Account details</b>: name, mobile number, email, saved address.</li>
      <li><b>Stock alerts</b> ("Notify me"): your name and the WhatsApp number or email you give us, and the book.</li>
      <li><b>Newsletter</b>: your email, only if you sign up.</li>
      <li><b>Messages and reviews</b> you send us or post on the site.</li>
      <li><b>Payment</b>: card, UPI and bank details are entered on our payment partner's secure page (Razorpay / Shopify Payments). <b>We never see or store your card or UPI PIN.</b></li>
      <li><b>Device storage</b>: your bag, wishlist, language and recently viewed books are kept in your browser's local storage so the site remembers them. We do not use advertising cookies.</li></ul>
    <h2>3. Why we use it</h2><ul>
      <li>To take payment, pack and deliver your order, and send order and delivery updates (SMS, WhatsApp or email).</li>
      <li>To answer your questions, handle replacements and refunds, and prevent fraud.</li>
      <li>To tell you when a book you asked about is back in stock, and to send the newsletter, <b>only with your consent</b>.</li>
      <li>To keep accounts and meet tax and legal obligations.</li></ul>
    <h2>4. Who we share it with</h2><p>We <b>never sell</b> your personal data. We share only what is needed with: payment processors (Razorpay, Shopify), courier and logistics partners (to deliver your parcel), our hosting and database provider (Google Firebase), and messaging/email providers used to send your updates. We may disclose data if the law requires it.</p>
    <h2>5. How long we keep it</h2><p>Order and invoice records are kept as long as tax and accounting law requires. Stock-alert details are deleted once the alert is sent or cancelled. Newsletter details are kept until you unsubscribe. Account details are kept until you ask us to delete them.</p>
    <h2>6. Your rights</h2><p>Under the DPDP Act you may ask to <b>access</b>, <b>correct</b>, <b>update</b> or <b>erase</b> your personal data, <b>withdraw consent</b> at any time (it won't affect what was done before), and <b>nominate</b> someone to exercise these rights for you. Write to our Grievance Officer (below). You may also approach the Data Protection Board of India.</p>
    <h2>7. Children</h2><p>Many of our readers are children, but orders must be placed by an adult. If you are under 18, please ask a parent or guardian to order for you.</p>
    <h2>8. Security</h2><p>The site uses HTTPS. Payments are handled by PCI-DSS compliant partners. Access to order data is limited to people who need it to serve you.</p>
    <h2>9. Grievance Officer</h2><p>${fillme(S.grievanceName, 'Grievance officer')} · <a href="mailto:${esc(S.grievanceEmail)}">${esc(S.grievanceEmail)}</a> · ${esc(S.phone || '')}. See <a href="#/page/grievance">Grievance redressal</a>.</p>
    <h2>10. Changes</h2><p>We will update this page if our practices change and show the date above.</p></div>`],
  terms: [() => T('నిబంధనలు & షరతులు', 'Terms & Conditions'), () => `<div class="prose legal">${legalHead()}${teSummary([
      'ధరలు రూపాయల్లో, పన్నులతో సహా. చెల్లింపు UPI / కార్డ్ / నెట్ బ్యాంకింగ్ ద్వారా. Cash on Delivery లేదు.',
      'స్టాక్ అయిపోతే ఆర్డర్ రద్దు చేసి, పూర్తి డబ్బు వెనక్కి ఇస్తాం.',
      'పాడైన / తప్పు పుస్తకం వస్తే 7 రోజుల్లో చెప్పండి, మారుస్తాం లేదా డబ్బు వెనక్కి.',
      'ఈ నిబంధనలకు భారతీయ చట్టాలు వర్తిస్తాయి.'])}
    <h2>1. About these terms</h2><p>By using kitikibooks.com or placing an order you agree to these terms, our <a href="#/page/privacy">Privacy Policy</a>, <a href="#/page/refunds">Refund & Cancellation Policy</a> and <a href="#/page/shipping">Shipping policy</a>. The seller is:</p>${legalContact()}
    <h2>2. Eligibility</h2><p>You must be 18 or older, or ordering under the supervision of a parent or guardian, and able to enter a binding contract under Indian law.</p>
    <h2>3. Books, prices and offers</h2><ul><li>All prices are in Indian Rupees (₹) and include applicable taxes. Delivery charges, if any, are shown before you pay (free above ₹${S.free}).</li>
      <li>We describe books, covers and editions as accurately as we can; covers may vary slightly by print run. Country of origin of all books: India unless stated otherwise.</li>
      <li>Bundle discounts and coupons apply as described at the time of the order and cannot be exchanged for cash.</li>
      <li>If a price or description is clearly wrong, we may cancel the order and refund you in full.</li></ul>
    <h2>4. Orders and stock</h2><p>An order is confirmed when payment succeeds and you receive a confirmation. If a book turns out to be unavailable, we will tell you and refund that book in full. "Notify me" stock alerts are a courtesy; they do not reserve a copy.</p>
    <h2>5. Payment</h2><p>We accept UPI, debit/credit cards and net banking through our payment partners (Razorpay / Shopify Payments). <b>We do not offer Cash on Delivery.</b> We never ask for your card number, CVV, UPI PIN or OTP by phone, WhatsApp or email.</p>
    <h2>6. Delivery</h2><p>See our <a href="#/page/shipping">Shipping policy</a>. Delivery times are estimates. International (NRI) orders are quoted separately; customs duties and taxes in the destination country are the buyer's responsibility.</p>
    <h2>7. Cancellations, returns and refunds</h2><p>See our <a href="#/page/refunds">Refund & Cancellation Policy</a>.</p>
    <h2>8. Reviews and messages</h2><p>Reviews must be your own honest opinion and must not be abusive, unlawful or promotional. We may remove reviews that break these rules.</p>
    <h2>9. Intellectual property</h2><p>The Kitiki name, logo, illustrations, design and text on this site belong to ${fillme(S.legalName, 'Legal name')} and may not be copied without permission. Book titles, covers and content belong to their respective authors and publishers.</p>
    <h2>10. Liability</h2><p>To the extent the law allows, our liability for any order is limited to the amount you paid for it. Nothing in these terms limits your rights under the Consumer Protection Act, 2019.</p>
    <h2>11. Governing law</h2><p>These terms are governed by the laws of India. Courts at ${fillme(S.city, 'City, State')} have jurisdiction, without affecting your right to approach a consumer commission.</p>
    <h2>12. Contact & grievances</h2><p>Questions or complaints: <a href="#/page/grievance">Grievance redressal</a>.</p></div>`],
  refunds: [() => T('రీఫండ్ & రద్దు విధానం', 'Refund & Cancellation Policy'), () => `<div class="prose legal">${legalHead()}${teSummary([
      'పుస్తకం బయలుదేరక ముందు రద్దు చేస్తే పూర్తి డబ్బు వెనక్కి.',
      'పాడైన, తప్పు లేదా లోపం ఉన్న పుస్తకం వస్తే, అందుకున్న 7 రోజుల్లో ఫోటోతో చెప్పండి. ఉచితంగా మారుస్తాం లేదా డబ్బు వెనక్కి ఇస్తాం.',
      'ఆమోదించిన 5–7 పని దినాల్లో, మీరు చెల్లించిన పద్ధతిలోనే డబ్బు వెనక్కి వస్తుంది.'])}
    <h2>1. Cancelling an order</h2><ul><li><b>Before dispatch:</b> message us on WhatsApp (+${esc(S.wa)}) or email ${esc(S.email)} with your order number. You get a <b>full refund</b>.</li>
      <li><b>After dispatch:</b> the order can no longer be cancelled, but the replacement and refund rules below still apply.</li>
      <li>We may cancel an order if a book is unavailable, the address is unserviceable, or payment looks fraudulent; you get a full refund.</li></ul>
    <h2>2. Damaged, defective or wrong books</h2><p>If a book arrives damaged, misprinted, with missing pages, or is not the book you ordered, tell us <b>within 7 days of delivery</b> with your order number and a photo of the book and the parcel. We will send a <b>free replacement</b>, or a <b>full refund</b> if a replacement isn't available. You won't pay for return shipping.</p>
    <h2>3. Change of mind</h2><p>Because books can be read and returned, we cannot accept returns for change of mind unless the book is unopened and still sealed, and you tell us within 7 days of delivery. In that case we refund the book price; delivery charges and return postage are not refunded.</p>
    <h2>4. How refunds are paid</h2><p>Approved refunds go back to the original payment method (UPI, card or net banking) within <b>5–7 working days</b>. Your bank may take a few more days to show it.</p>
    <h2>5. International (NRI) orders</h2><p>Damaged or wrong books are replaced or refunded as above. International shipping charges and any customs duties are non-refundable unless the mistake was ours.</p>
    <h2>6. Need help?</h2><p>See <a href="#/page/grievance">Grievance redressal</a> or <a href="#/page/contact">contact us</a>.</p></div>`],
  grievance: [() => T('ఫిర్యాదుల పరిష్కారం', 'Grievance redressal'), () => `<div class="prose legal">${legalHead()}${teSummary([
      'ఏ సమస్య అయినా ఫిర్యాదుల అధికారికి రాయండి. 48 గంటల్లో అందిందని చెప్తాం, ఒక నెలలోపు పరిష్కరిస్తాం.',
      'జాతీయ వినియోగదారుల హెల్ప్‌లైన్: 1915 · consumerhelpline.gov.in'])}
    <p>As required by the Consumer Protection (E-Commerce) Rules, 2020 and the Information Technology Rules, our Grievance Officer is:</p>
    <div class="legal-card"><b>${fillme(S.grievanceName, 'Grievance officer')}</b><br>Grievance Officer, ${fillme(S.legalName, 'Legal name')}<br>${fillme(S.address, 'Registered address').replace(/\n/g, '<br>')}<br>Email: <a href="mailto:${esc(S.grievanceEmail)}">${esc(S.grievanceEmail)}</a><br>Phone / WhatsApp: ${esc(S.phone || '+' + S.wa)}<br>Hours: ${esc(S.hours || '')}</div>
    <h2>How we handle complaints</h2><ol><li>Write to the Grievance Officer with your name, order number (if any) and the issue.</li><li>We <b>acknowledge within 48 hours</b> and give you a reference number.</li><li>We <b>resolve it within one month</b> of receiving it, and tell you the outcome.</li></ol>
    <h2>If you're not satisfied</h2><p>You can contact the <b>National Consumer Helpline</b> on <b>1915</b> or at <a href="https://consumerhelpline.gov.in" target="_blank" rel="noopener">consumerhelpline.gov.in</a>, or approach your district consumer commission.</p>
    <h2>Seller details</h2>${legalContact()}</div>`]
};
const PAGES = {
  about: [() => T('మా కథ', 'Our story'), () => T(
    `<div class="prose"><p>ప్రతి తెలుగు బాల్యానికి ఒక కిటికీ ఉంది. ఆకుపచ్చ రెక్కల చెక్క కిటికీ, ఇనుప ఊచలు, పైన మామిడాకుల తోరణం. వేసవి మధ్యాహ్నం చందమామతో కూర్చున్న చోటు. వాన చూసిన చోటు.</p><p>ఒక పుస్తకం కూడా సరిగ్గా అదే చేస్తుంది: ఇంట్లోంచి కదలకుండానే పెద్ద ప్రపంచాన్ని చూపిస్తుంది. <b>కిటికీ</b> ఆ కిటికీని మళ్ళీ తెరుస్తోంది: పాత క్లాసిక్స్, కొత్త గొంతులు, అన్నీ మీ గడప దాకా.</p><h2>మా మాట</h2><p>ప్రతి పుస్తకం జాగ్రత్తగా ప్యాక్ చేస్తాం. ప్రతి ప్రశ్నకి మనిషే జవాబిస్తాడు. ప్రతి పాఠకుడు మాకు నేస్తం.</p></div>`,
    `<div class="prose"><p>Every Telugu childhood had a window: green wooden shutters, iron bars, a garland of mango leaves above. The place where we read Chandamama on summer afternoons and watched the rain.</p><p>A book does exactly what that window did: it shows you a bigger world without leaving home. <b>Kitiki</b> (Telugu for “window”) opens that window again, with old classics and new voices delivered to your doorstep.</p><h2>Our promise</h2><p>Every book packed with care. Every question answered by a real person. Every reader treated as a friend.</p></div>`)],
  shipping: [() => T('డెలివరీ & మార్పులు', 'Shipping & returns'), () => T(
    `<div class="prose"><h2>🚚 డెలివరీ</h2><p>దేశమంతటా ${S.shipMin}–${S.shipMax} పని దినాల్లో. ₹${S.free} పైన ఆర్డర్లకు డెలివరీ ఉచితం; లేకపోతే ₹${S.shipFee}.</p><h2>🌍 విదేశాలకు / NRI బల్క్ ఆర్డర్లు</h2><p>WhatsApp లో మీ పుస్తకాల జాబితా పంపండి. బరువుని బట్టి షిప్పింగ్ ధర చెప్తాం; తెలుగు సంఘాలు, బడులు, గ్రంథాలయాల బల్క్ ఆర్డర్లకు ప్రత్యేక ధరలు. <a href="${nriLink()}" target="_blank" rel="noopener">WhatsApp లో అడగండి →</a></p><h2>🔁 మార్పులు</h2><p>పాడైన లేదా తప్పు పుస్తకం వస్తే, అందుకున్న 7 రోజుల్లో ఫోటోతో మెసేజ్ చేయండి. ఉచితంగా మార్చి పంపిస్తాం.</p><h2>💳 చెల్లింపు</h2><p>UPI, కార్డులు, నెట్ బ్యాంకింగ్. ఆర్డర్ చేసేటప్పుడే సురక్షితంగా చెల్లించండి.</p></div>`,
    `<div class="prose"><h2>🚚 Delivery</h2><p>Across India in ${S.shipMin}–${S.shipMax} working days. Free delivery on orders over ₹${S.free}; otherwise ₹${S.shipFee}.</p><h2>🌍 International &amp; NRI bulk orders</h2><p>Send us your book list on WhatsApp and we’ll quote shipping by weight. Telugu associations, schools and libraries abroad get special bulk pricing. <a href="${nriLink()}" target="_blank" rel="noopener">Chat on WhatsApp →</a></p><h2>🔁 Replacements</h2><p>Received a damaged or wrong book? Message us a photo within 7 days and we’ll replace it free.</p><h2>💳 Payment</h2><p>UPI, cards and net banking, paid securely when you place the order.</p></div>`)],
  faq: [() => T('తరచూ అడిగే ప్రశ్నలు', 'FAQ'), () => `<div class="faq">${[
    ['ఆర్డర్ ఎప్పుడు చేరుతుంది?', 'When will my order arrive?', `సాధారణంగా ${S.shipMin}–${S.shipMax} రోజుల్లో. ఆర్డర్ పేజీలో స్థితి చూడొచ్చు.`, `Usually in ${S.shipMin}–${S.shipMax} days. Track it on your order page.`],
    ['ఎలా చెల్లించాలి?', 'How can I pay?', 'UPI (GPay, PhonePe, Paytm, BHIM), కార్డ్ లేదా నెట్ బ్యాంకింగ్. ఆర్డర్ చేసేటప్పుడే చెల్లించాలి.', 'UPI (GPay, PhonePe, Paytm, BHIM), card or net banking, paid when you place the order.'],
    ['విదేశాలకు (NRI) పంపుతారా?', 'Do you ship abroad / take NRI orders?', `పంపుతాం. NRI కుటుంబాలు, తెలుగు సంఘాలు, బడులు, గ్రంథాలయాల బల్క్ ఆర్డర్లకు ప్రత్యేక ధరలు. <a href="${nriLink()}" target="_blank" rel="noopener">WhatsApp లో మీ జాబితా పంపండి</a>.`, `Yes. Bulk orders for NRI families, Telugu associations, schools and libraries get special pricing. <a href="${nriLink()}" target="_blank" rel="noopener">Send us your list on WhatsApp</a>.`],
    ['ఉచిత డెలివరీ ఎప్పుడు?', 'When is delivery free?', `₹${S.free} పైన ప్రతి ఆర్డర్‌కి.`, `On every order over ₹${S.free}.`],
    ['కట్ట తగ్గింపు ఏంటి?', 'What is the bundle discount?', `ఏవైనా ${S.dealN} పుస్తకాలు తీసుకుంటే ${S.dealPct}% తగ్గింపు, సంచిలోనే ఆటోమేటిక్‌గా.`, `Any ${S.dealN} books get ${S.dealPct}% off, applied automatically in your bag.`],
    ['బహుమతిగా పంపొచ్చా?', 'Can I send a book as a gift?', 'పంపొచ్చు. చెక్అవుట్‌లో "బహుమతి" ఎంచుకుని మీ మాట రాయండి.', 'Yes. Tick “gift” at checkout and add your note.'],
    ['నాకు కావాల్సిన పుస్తకం దొరకట్లేదు', 'I can’t find the book I want', 'WhatsApp చేయండి. వెతికి తెప్పిస్తాం.', 'WhatsApp us and we’ll find it for you.']
  ].map(([q, qe, a, ae]) => `<details><summary>${T(q, qe)}</summary><p>${T(a, ae)}</p></details>`).join('')}</div>`],
  contact: [() => T('మమ్మల్ని కలవండి', 'Contact us'), () => `<div class="coll-grid" style="max-width:760px"><a class="coll" target="_blank" rel="noopener" href="${waLink('Namaskaram Kitiki!')}"><span class="e" style="background:#E7F7EC">💬</span><span><b>WhatsApp</b><small>${T('త్వరగా జవాబు', 'Quickest reply')}</small></span></a><a class="coll" href="mailto:${esc(S.email)}"><span class="e" style="background:var(--sun)">✉️</span><span><b>Email</b><small>${esc(S.email)}</small></span></a><a class="coll" href="https://www.instagram.com/kitikibooks" target="_blank" rel="noopener"><span class="e" style="background:#F6D3CC">📸</span><span><b>Instagram</b><small>@kitiki.in</small></span></a></div>
    <form class="card-box" id="contactForm" style="max-width:760px;margin-top:18px"><div class="form-grid"><div class="fld"><label>${T('పేరు', 'Name')}</label><input name="n" required></div><div class="fld"><label>${T('ఫోన్ / Email', 'Phone / email')}</label><input name="c" required></div><div class="fld full"><label>${T('మీ మాట', 'Message')}</label><textarea name="m" required></textarea></div><div class="full"><button class="btn">${T('పంపండి →', 'Send →')}</button><p class="consent-note">${T('కొనసాగడం ద్వారా మా <a href="#/page/privacy">గోప్యతా విధానం</a>కి అంగీకరిస్తున్నారు.', 'By continuing you agree to our <a href="#/page/privacy">Privacy Policy</a>.')}</p></div></div></form>`]
};
VIEWS.page = app => {
  const p = PAGES[route.arg] || LEGAL[route.arg]; if (!p) return VIEWS.notfound(app);
  app.innerHTML = `<div class="wrap page">${crumbs([p[0]()])}<h1 class="big">${p[0]()}</h1>${p[1]()}</div>`;
  if ($('#contactForm')) $('#contactForm').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); fbSave('messages', {name: String(f.get('n')).slice(0, 80), contact: String(f.get('c')).slice(0, 80), message: String(f.get('m')).slice(0, 2000)}); window.open(waLink(`Namaskaram Kitiki! I am ${f.get('n')} (${f.get('c')}).\n${f.get('m')}`), '_blank'); e.target.reset(); toast(T('💬 WhatsApp తెరుస్తున్నాం…', '💬 Opening WhatsApp…')); };
  return {title: p[0]()};
};
VIEWS.notfound = app => {
  app.innerHTML = `<div class="wrap page narrow">${emptyState(T('అయ్యో! ఈ కిటికీ మూసి ఉంది.', 'Oops! This window is closed.'), T('మీరు వెతికిన పేజీ దొరకలేదు.', 'We couldn’t find that page.'), `<a class="btn sm" href="#/">${T('హోమ్‌కి వెళ్దాం', 'Go home')}</a>`)}</div>`;
  return {title: T('దొరకలేదు', 'Not found')};
};

/* =====================================================================
   ADMIN — add / edit / delete books, orders, reviews, settings, data
   ===================================================================== */
const isAdmin = () => sessionStorage.getItem('kitiki-admin') === '1';

/* ---------------- LIVE: Shopify checkout (Razorpay runs inside Shopify) ----------------
   Each book needs b.shopifyVariant (Admin → Data → "Import Shopify variant IDs"). When every book in the bag has one and
   S.shopifyDomain is set, Checkout sends the bag to Shopify via a cart permalink: https://SHOP/cart/VARIANT:QTY,VARIANT:QTY */
const shopifyReady = () => !!(S.shopifyDomain && totals().ids.length && totals().ids.every(id => byId(id).shopifyVariant));
function shopifyCheckoutUrl() {
  const Tt = totals(), dom = String(S.shopifyDomain).replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const items = Tt.ids.map(id => `${byId(id).shopifyVariant}:${cart[id]}`).join(',');
  const q = new URLSearchParams(); if (user && user.email) q.set('checkout[email]', user.email);
  q.set('attributes[source]', 'kitiki-site'); q.set('attributes[language]', LANG);
  return `https://${dom}/cart/${items}?${q}`;
}

/* ---------------- LIVE: Firebase (stock alerts, newsletter, messages) ----------------
   Fill website/firebase-config.js; until then nothing is sent anywhere. Writes are create-only (see firebase/firestore.rules). */
const FB = (window.KITIKI_FIREBASE && window.KITIKI_FIREBASE.apiKey) ? window.KITIKI_FIREBASE : null;
let fbDb = null;
function fbInit() {
  if (!FB) return Promise.resolve(null);
  if (fbDb !== null) return Promise.resolve(fbDb);
  const v = '10.12.2', load = src => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
  return load(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`).then(() => load(`https://www.gstatic.com/firebasejs/${v}/firebase-firestore-compat.js`))
    .then(() => { firebase.initializeApp(FB); fbDb = firebase.firestore(); return fbDb; }).catch(() => (fbDb = false));
}
function fbSave(col, doc) {
  if (!FB) return;
  fbInit().then(db => db && db.collection(col).add(Object.assign({}, doc, {createdAt: firebase.firestore.FieldValue.serverTimestamp(), lang: LANG}))).catch(() => {});
}
function sha256(str) {
  const K2 = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const bytes = Array.from(new TextEncoder().encode(str)), l = bytes.length * 8;
  bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < bytes.length; o += 64) {
    const w = [];
    for (let i = 0; i < 64; i++) w[i] = i < 16 ? (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3]
      : (((r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10)) + w[i - 7] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 16]) | 0);
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K2[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H = H.map((v, i) => (v + [a, b, c, d, e, f, g, h][i]) | 0);
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
VIEWS.admin = app => {
  if (!isAdmin()) {
    app.innerHTML = `<div class="wrap admin narrow"><div class="card-box" style="max-width:420px;margin:40px auto;text-align:center;padding:34px"><div style="font-size:52px">🔐</div><h1 style="font-size:28px;color:var(--head)">${T('కిటికీ Admin', 'Kitiki Admin')}</h1><p class="sub">${T('స్టోర్ నిర్వహణకు PIN ఇవ్వండి', 'Enter your PIN to manage the store')}</p>
      <form id="pinForm" style="margin-top:16px"><div class="fld"><input name="pin" type="password" autocomplete="current-password" placeholder="Password" autofocus style="text-align:center;font-size:24px;letter-spacing:.4em"></div><button class="btn block" style="margin-top:12px">${T('లోపలికి →', 'Enter →')}</button></form>
      <p class="sub" style="font-size:13px;margin-top:14px">${T('Admin పాస్‌వర్డ్ మర్చిపోతే data.js లో adminPinHash మార్చండి (ADMIN_GUIDE చూడండి).', 'Forgot the admin password? Reset adminPinHash in data.js (see ADMIN_GUIDE).')}</p></div></div>`;
    $('#pinForm').onsubmit = e => { e.preventDefault(); if (sha256(String(new FormData(e.target).get('pin') || '')) === S.adminPinHash) { sessionStorage.setItem('kitiki-admin', '1'); render(); } else toast(T('తప్పు PIN ❌', 'Wrong PIN ❌')); };
    return {title: 'Admin'};
  }
  const tab = route.arg || 'books';
  const nav = `<div class="admin-top"><h1>🛠 ${T('కిటికీ Admin', 'Kitiki Admin')}</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn ghost sm" href="#/">🏠 ${T('స్టోర్ చూడు', 'View store')}</a><button class="btn ghost sm danger" id="logout">${T('బయటికి', 'Log out')}</button></div></div>
    <div class="seg">${[['books', '📚 పుస్తకాలు', '📚 Books'], ['orders', `📦 ఆర్డర్లు (${orders.filter(o => o.status === 'placed').length})`, `📦 Orders (${orders.filter(o => o.status === 'placed').length})`], ['alerts', `🔔 స్టాక్ అలర్ట్‌లు (${alerts.filter(a => a.status === 'waiting').length})`, `🔔 Stock alerts (${alerts.filter(a => a.status === 'waiting').length})`], ['reviews', '⭐ సమీక్షలు', '⭐ Reviews'], ['settings', '⚙️ Settings', '⚙️ Settings'], ['data', '💾 Data', '💾 Data']].map(([k, l, en]) => `<a href="#/admin/${k}" class="${tab === k || (tab === 'edit' && k === 'books') ? 'on' : ''}">${T(l, en)}</a>`).join('')}</div>`;
  const wrap = h => { app.innerHTML = `<div class="wrap admin">${nav}${h}</div>`; $('#logout').onclick = () => { sessionStorage.removeItem('kitiki-admin'); go('#/'); }; };
  ({books: adminBooks, edit: adminEdit, orders: adminOrders, alerts: adminAlerts, reviews: adminReviews, settings: adminSettings, data: adminData}[tab] || adminBooks)(wrap);
  return {title: 'Admin'};
};
function adminBooks(wrap) {
  const P = route.params, rev = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
  wrap(`<div class="stats"><div class="stat"><b>${BOOKS.length}</b><small>${T('పుస్తకాలు', 'Books')}</small></div><div class="stat"><b>${BOOKS.filter(b => b.stock <= 5).length}</b><small>${T('తక్కువ / అయిపోయిన స్టాక్', 'Low / out of stock')}</small></div><a class="stat" href="#/admin/alerts"><b>${alerts.filter(a => a.status === 'waiting').length}</b><small>🔔 ${T('స్టాక్ కోసం ఎదురుచూపు', 'Readers waiting')}</small></a><div class="stat"><b>${orders.length}</b><small>${T('ఆర్డర్లు', 'Orders')}</small></div><div class="stat"><b>${rs(rev)}</b><small>${T('మొత్తం అమ్మకాలు', 'Total sales')}</small></div></div>
    <div class="toolbar"><input id="aq" placeholder="🔍 ${T('పేరు, రచయిత, ISBN…', 'Title, author, ISBN…')}" value="${esc(P.q || '')}"><select id="apl"><option value="">${T('అన్ని కిటికీలు', 'All windows')}</option>${PILLARS.map(p => `<option value="${p.k}">${p.em} ${plName(p)}</option>`).join('')}</select><select id="ast"><option value="">${T('అన్ని స్టాక్', 'All stock')}</option><option value="low">${T('తక్కువ (≤5)', 'Low (≤5)')}</option><option value="out">${T('అయిపోయినవి', 'Out of stock')}</option></select><a class="btn sm" href="#/admin/edit/new">+ ${T('కొత్త పుస్తకం', 'New book')}</a></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>${T('పుస్తకం', 'Book')}</th><th>${T('రచయిత', 'Author')}</th><th>${T('ధర', 'Price')}</th><th>${T('స్టాక్', 'Stock')}</th><th>${T('కిటికీ', 'Window')}</th><th>Top</th><th></th></tr></thead><tbody id="atb"></tbody></table></div>`);
  const paint = () => {
    const q = $('#aq').value.trim().toLowerCase(), pl = $('#apl').value, st = $('#ast').value;
    const l = BOOKS.filter(b => (!q || searchText(b).includes(q)) && (!pl || b.pl === pl) && (!st || (st === 'out' ? b.stock <= 0 : b.stock <= 5)));
    $('#atb').innerHTML = l.map(b => { const p = PILLARS.find(x => x.k === b.pl) || {}; return `<tr><td class="th">${cover(b)}</td><td><b>${esc(b.t)}</b><br><small class="sub">${esc(b.en)}</small></td><td>${esc(b.a)}${b.ae ? `<br><small class="sub">${esc(b.ae)}</small>` : ''}</td><td><b>${rs(b.p)}</b>${b.mrp > b.p ? `<br><small class="sub"><s>${rs(b.mrp)}</s></small>` : ''}</td>
      <td><input class="stock ${b.stock <= 0 ? 'zero' : b.stock <= 5 ? 'low' : ''}" type="number" min="0" value="${b.stock}" data-stock="${b.id}" aria-label="stock">${waitCount(b.id) ? `<a class="wbadge" href="#/admin/alerts" title="${T('ఎదురుచూస్తున్న పాఠకులు', 'Readers waiting')}">🔔 ${waitCount(b.id)}</a>` : ''}</td><td>${p.em || ''} ${p.k ? plName(p) : ''}</td><td>${b.rank || '—'}</td>
      <td><div class="acts"><a href="#/book/${esc(b.slug)}" title="${T('స్టోర్‌లో చూడు', 'View in store')}">👁</a><a href="#/admin/edit/${b.id}" title="${T('మార్చు', 'Edit')}">✏️</a><button data-dup="${b.id}" title="${T('కాపీ', 'Duplicate')}">⧉</button><button data-del="${b.id}" title="${T('తొలగించు', 'Delete')}" class="danger">🗑</button></div></td></tr>`; }).join('') || `<tr><td colspan="8" style="text-align:center;padding:30px" class="sub">${T('ఏమీ దొరకలేదు', 'Nothing found')}</td></tr>`;
  };
  paint();
  ['#aq', '#apl', '#ast'].forEach(s => $(s).addEventListener('input', paint));
  $('#atb').addEventListener('change', e => { const i = e.target.closest('[data-stock]'); if (!i) return; const b = byId(i.dataset.stock), prev = b.stock; b.stock = Math.max(0, parseInt(i.value) || 0); saveBooks(); restockPrompt(b, prev); toast(`✅ ${esc(bt(b))}: ${T('స్టాక్', 'stock')} ${b.stock}`); paint(); });
  $('#atb').addEventListener('click', e => {
    const d = e.target.closest('[data-del]'), c = e.target.closest('[data-dup]');
    if (d) { const b = byId(d.dataset.del); if (confirm(T(`"${b.t}" తొలగించాలా? ఇది వెనక్కి రాదు.`, `Delete "${b.en || b.t}"? This cannot be undone.`))) { BOOKS = BOOKS.filter(x => x !== b); delete cart[b.id]; wish.delete(b.id); saveBooks(); sync(); toast(T('🗑 తొలగించాం', '🗑 Deleted')); paint(); } }
    if (c) { const b = byId(c.dataset.dup), n = JSON.parse(JSON.stringify(b)); n.id = Math.max(0, ...BOOKS.map(x => x.id)) + 1; n.t += T(' (కాపీ)', ' (copy)'); n.en += ' (copy)'; n.slug = uniqueSlug(b.slug + '-copy'); n.rank = 0; n.created = Date.now(); BOOKS.push(n); saveBooks(); go('#/admin/edit/' + n.id); }
  });
}
function uniqueSlug(s, selfId) { let base = slugify(s) || 'book', out = base, i = 2; while (BOOKS.some(b => b.slug === out && b.id !== selfId)) out = base + '-' + i++; return out; }
function fileToDataURL(file, max = 700) {
  return new Promise((res, rej) => {
    if (!file.type.startsWith('image/')) return rej(new Error('not image'));
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .82)); }; img.onerror = rej; img.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
function adminEdit(wrap) {
  const isNew = route.arg2 === 'new' || !route.arg2;
  const b = isNew ? {id: 0, t: '', en: '', a: '', ae: '', pub: '', p: '', mrp: '', stock: 10, isbn: '', pages: '', weight: 250, lang: 'తెలుగు', binding: 'Paperback', year: '', pl: 'nestham', moods: [], reg: '', rank: 0, blurb: '', blurbEn: '', about: '', aboutEn: '', cover: '', back: '', tags: [], featured: false, slug: ''} : JSON.parse(JSON.stringify(byId(route.arg2) || {}));
  if (!isNew && !b.id) { wrap(emptyState(T('ఈ పుస్తకం లేదు', 'Book not found'), '', `<a class="btn sm" href="#/admin/books">${T('వెనక్కి', 'Back')}</a>`)); return; }
  const F = (name, label, attrs = '', full = false, hint = '') => `<div class="fld ${full ? 'full' : ''}"><label>${label}</label><input name="${name}" value="${esc(b[name] ?? '')}" ${attrs}>${hint ? `<div class="hint">${hint}</div>` : ''}<div class="e">${T('ఇది తప్పనిసరి / సరిగ్గా ఇవ్వండి', 'Required / please check this')}</div></div>`;
  const img = (name, label) => `<div class="fld"><label>${label}</label><div class="imgdrop" data-drop="${name}">${b[name] ? `<img src="${esc(b[name])}" alt="">` : '🖼'}<div>${T('ఫోటో ఇక్కడ వదలండి లేదా నొక్కండి', 'Drop a photo here or click')}<br><small>${T('JPG/PNG · ఆటోమేటిక్‌గా చిన్నదిగా చేస్తాం', 'JPG/PNG · resized automatically')}</small></div><input type="file" accept="image/*" hidden data-file="${name}"></div><input name="${name}Url" placeholder="${T('లేదా ఫోటో లింక్ (https://…)', 'or paste an image link (https://…)')}" value="${esc(b[name] && !b[name].startsWith('data:') ? b[name] : '')}" style="margin-top:8px">${b[name] ? `<button type="button" class="btn ghost sm danger" data-clear="${name}" style="margin-top:8px">${T('ఫోటో తీసేయి', 'Remove photo')}</button>` : ''}</div>`;
  wrap(`<div class="crumbs"><a class="back" href="#/admin/books">←</a><a href="#/admin/books">${T('పుస్తకాలు', 'Books')}</a> › <b>${isNew ? T('కొత్త పుస్తకం', 'New book') : esc(bt(b))}</b></div>
  <form class="editor" id="ed" novalidate><div>
    <div class="sect"><h3>📖 ${T('ప్రాథమిక వివరాలు', 'Basics')}</h3><div class="form-grid">
      ${F('t', T('పేరు (తెలుగు)', 'Title (Telugu)') + ' *', 'required maxlength="120"')}${F('en', T('పేరు (English)', 'Title (English)') + ' *', 'required maxlength="120"', false, T('English మోడ్, search & link కోసం', 'Used in English mode, search and the page link'))}
      ${F('a', T('రచయిత (తెలుగు)', 'Author (Telugu)') + ' *', 'required list="authorsList"')}${F('ae', T('రచయిత (English)', 'Author (English)'), 'list="authorsEnList"')}
      ${F('pub', T('ప్రచురణ సంస్థ', 'Publisher'), 'list="pubList"')}${F('slug', T('లింక్ (slug)', 'Page link (slug)'), 'pattern="[a-z0-9-]*"', false, T('ఖాళీగా వదిలితే English పేరు నుంచి', 'Leave empty to build it from the English title'))}
      <datalist id="authorsList">${[...new Set(BOOKS.map(x => x.a))].map(a => `<option value="${esc(a)}">`).join('')}</datalist><datalist id="authorsEnList">${[...new Set(BOOKS.map(x => x.ae).filter(Boolean))].map(a => `<option value="${esc(a)}">`).join('')}</datalist><datalist id="pubList">${[...new Set(BOOKS.map(x => x.pub).filter(Boolean))].map(a => `<option value="${esc(a)}">`).join('')}</datalist>
      <div class="fld full"><label>${T('చిన్న వివరణ (తెలుగు, 1 వాక్యం)', 'Short description (Telugu, 1 line)')} *</label><input name="blurb" required maxlength="140" value="${esc(b.blurb)}"><div class="e">${T('తప్పనిసరి', 'Required')}</div></div>
      <div class="fld full"><label>${T('చిన్న వివరణ (English)', 'Short description (English)')}</label><input name="blurbEn" maxlength="160" value="${esc(b.blurbEn || '')}"></div>
      <div class="fld full"><label>${T('పుస్తకం గురించి (తెలుగు)', 'About the book (Telugu)')}</label><textarea name="about" maxlength="4000">${esc(b.about)}</textarea></div>
      <div class="fld full"><label>${T('పుస్తకం గురించి (English)', 'About the book (English)')}</label><textarea name="aboutEn" maxlength="4000">${esc(b.aboutEn || '')}</textarea></div></div></div>
    <div class="sect"><h3>₹ ${T('ధర & స్టాక్', 'Price & stock')}</h3><div class="form-grid">
      ${F('p', T('అమ్మకపు ధర (₹)', 'Selling price (₹)') + ' *', 'required type="number" min="1" step="1"')}${F('mrp', 'MRP (₹)', 'type="number" min="0" step="1"', false, T('ధర కంటే ఎక్కువ అయితే % తగ్గింపు చూపిస్తాం', 'If higher than price, a % off badge appears'))}
      ${F('stock', T('స్టాక్ (కాపీలు)', 'Stock (copies)') + ' *', 'required type="number" min="0" step="1"')}${F('restock', T('మళ్ళీ స్టాక్ (అంచనా తేదీ)', 'Expected restock date'), 'type="date"', false, T('స్టాక్ 0 అయినప్పుడు పాఠకులకు "సుమారు ఈ తేదీకి" అని చూపిస్తాం', 'Shown to readers as “back around …” while it’s sold out'))}${F('rank', T('టాప్ 10 ర్యాంక్', 'Top-10 rank'), 'type="number" min="0" max="99"', false, T('0 = టాప్ 10 లో లేదు', '0 = not in the Top 10'))}</div></div>
    <div class="sect"><h3>📋 ${T('పుస్తకం వివరాలు', 'Book details')}</h3><div class="form-grid">
      ${F('isbn', 'ISBN', 'pattern="[0-9Xx-]{0,17}"')}${F('shopifyVariant', 'Shopify variant ID', 'pattern="[0-9]*"', false, T('Data → "Shopify variant IDs import" తో ఆటోమేటిక్‌గా నిండుతుంది', 'Filled automatically by Data → “Import Shopify variant IDs”'))}${F('pages', T('పేజీలు', 'Pages'), 'type="number" min="0"')}${F('weight', T('బరువు (గ్రాములు)', 'Weight (grams)'), 'type="number" min="0"', false, T('షిప్పింగ్ బరువు కోసం', 'For shipping weight'))}${F('year', T('ప్రచురణ సంవత్సరం', 'Year published'), 'type="number" min="1800" max="2100"')}
      <div class="fld"><label>${T('భాష', 'Language')}</label><select name="lang">${['తెలుగు', 'English', 'తెలుగు + English'].map(x => `<option ${b.lang === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="fld"><label>${T('బైండింగ్', 'Binding')}</label><select name="binding">${['Paperback', 'Hardcover', 'Pocket', 'Box set'].map(x => `<option ${b.binding === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div></div>
    <div class="sect"><h3>🪟 ${T('ఎక్కడ కనిపించాలి', 'Where it appears')}</h3><div class="form-grid">
      <div class="fld"><label>${T('కిటికీ', 'Window')} *</label><select name="pl">${PILLARS.map(p => `<option value="${p.k}" ${b.pl === p.k ? 'selected' : ''}>${p.em} ${plName(p)}</option>`).join('')}</select></div>
      <div class="fld"><label>${T('ప్రాంతం', 'Region')}</label><select name="reg"><option value="">—</option>${REGIONS.map(r => `<option value="${r.k}" ${b.reg === r.k ? 'selected' : ''}>${r.ic} ${regName(r)}</option>`).join('')}</select></div>
      <div class="fld full"><label>${T('మూడ్‌లు', 'Moods')}</label><div class="checks">${MOODS.map(m => `<label><input type="checkbox" name="moods" value="${m.k}" ${b.moods.includes(m.k) ? 'checked' : ''}> ${moodL(m)}</label>`).join('')}</div></div>
      <div class="fld full"><label>${T('ట్యాగ్‌లు (కామాతో)', 'Tags (comma separated)')}</label><input name="tags" value="${esc((b.tags || []).join(', '))}" placeholder="${T('ఉదా: జ్ఞానపీఠం, కథలు, Award', 'e.g. Jnanpith, stories, award')}"></div></div></div>
    <div class="sect"><h3>🖼 ${T('కవర్ ఫోటోలు', 'Cover photos')}</h3><div class="form-grid">${img('cover', T('ముందు కవర్', 'Front cover'))}${img('back', T('వెనక కవర్ (ఐచ్ఛికం)', 'Back cover (optional)'))}</div><p class="hint" style="margin-top:8px">${T('ఫోటో లేకపోతే కిటికీ డిజైన్ కవర్ ఆటోమేటిక్‌గా తయారవుతుంది.', 'With no photo, a Kitiki-style cover is generated automatically.')}</p></div>
  </div>
  <div class="side"><div class="prev"><div class="cvp" id="pv"></div><b id="pvT"></b><div class="sub" id="pvA"></div><div class="price" id="pvP"></div>
    <button class="btn block" style="margin-top:14px">${isNew ? T('+ పుస్తకం చేర్చు', '+ Add book') : T('💾 మార్పులు సేవ్ చేయి', '💾 Save changes')}</button>
    <a class="btn ghost block" href="#/admin/books" style="margin-top:10px">${T('రద్దు', 'Cancel')}</a>
    ${isNew ? '' : `<button type="button" class="btn ghost block danger" id="delBook" style="margin-top:10px">🗑 ${T('ఈ పుస్తకం తొలగించు', 'Delete this book')}</button>`}</div></div></form>`);
  const form = $('#ed'), imgs = {cover: b.cover, back: b.back};
  const preview = () => {
    const f = new FormData(form), tmp = Object.assign({}, b, {t: f.get('t') || 'పుస్తకం', en: f.get('en') || 'Book', a: f.get('a') || 'రచయిత', id: b.id || BOOKS.length + 1, cover: imgs.cover});
    $('#pv').innerHTML = cover(tmp); $('#pvT').textContent = (LANG === 'en' ? f.get('en') : f.get('t')) || T('పేరు', 'Title'); $('#pvA').textContent = (LANG === 'en' ? f.get('ae') || f.get('a') : f.get('a')) || ''; $('#pvP').textContent = f.get('p') ? rs(+f.get('p')) : '';
  };
  preview(); form.addEventListener('input', preview);
  $('[name=a]', form).addEventListener('change', e => { const ae = $('[name=ae]', form); if (!ae.value) { const m = BOOKS.find(x => x.a === e.target.value && x.ae); if (m) ae.value = m.ae; else if (AUTHOR_EN[e.target.value]) ae.value = AUTHOR_EN[e.target.value]; } });
  $$('[data-drop]').forEach(d => {
    const name = d.dataset.drop, fi = $(`[data-file="${name}"]`);
    const take = async file => { try { imgs[name] = await fileToDataURL(file); d.innerHTML = `<img src="${imgs[name]}" alt=""><div>✅ ${T('ఫోటో చేరింది · మార్చడానికి మళ్ళీ నొక్కండి', 'Photo added · click to change')}</div>`; d.appendChild(fi); preview(); } catch (e) { toast(T('ఈ ఫైల్ ఫోటో కాదు', 'That file is not an image')); } };
    d.onclick = () => fi.click(); fi.onchange = () => fi.files[0] && take(fi.files[0]);
    d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over');
    d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); e.dataTransfer.files[0] && take(e.dataTransfer.files[0]); };
  });
  $$('[name$=Url]').forEach(i => i.oninput = () => { const n = i.name.replace('Url', ''); imgs[n] = i.value.trim(); preview(); });
  $$('[data-clear]').forEach(btn => btn.onclick = () => { imgs[btn.dataset.clear] = ''; $(`[name=${btn.dataset.clear}Url]`).value = ''; btn.remove(); $(`[data-drop=${btn.dataset.clear}]`).firstChild.replaceWith(document.createTextNode('🖼')); preview(); });
  if ($('#delBook')) $('#delBook').onclick = () => { if (confirm(T(`"${b.t}" తొలగించాలా?`, `Delete "${b.en || b.t}"?`))) { BOOKS = BOOKS.filter(x => x.id !== b.id); delete cart[b.id]; wish.delete(b.id); saveBooks(); sync(); toast(T('🗑 తొలగించాం', '🗑 Deleted')); go('#/admin/books'); } };
  form.onsubmit = e => {
    e.preventDefault(); let ok = true;
    $$('.fld', form).forEach(f => { const i = $('input:not([type=file]):not([type=checkbox]),select,textarea', f); const bad = i && !i.checkValidity(); f.classList.toggle('err', bad); if (bad && ok) { ok = false; i.focus(); } });
    if (!ok) return toast(T('ఎర్రగా ఉన్నవి సరిచేయండి', 'Please fix the fields in red'));
    const f = new FormData(form), num = k => Math.max(0, Math.round(+f.get(k) || 0)), str = k => (f.get(k) || '').trim();
    const out = Object.assign(b, {
      t: str('t'), en: str('en'), a: str('a'), ae: str('ae'), pub: str('pub'), blurb: str('blurb'), blurbEn: str('blurbEn'), about: str('about') || str('blurb'), aboutEn: str('aboutEn') || str('blurbEn'),
      p: num('p'), mrp: num('mrp'), stock: num('stock'), restock: str('restock'), rank: num('rank'), isbn: str('isbn'), shopifyVariant: str('shopifyVariant'), pages: num('pages'), weight: num('weight') || 250, year: num('year'),
      lang: f.get('lang'), binding: f.get('binding'), pl: f.get('pl'), reg: f.get('reg'), moods: f.getAll('moods'),
      tags: str('tags').split(',').map(s => s.trim()).filter(Boolean), cover: imgs.cover || '', back: imgs.back || ''
    });
    out.slug = uniqueSlug(str('slug') || out.en || out.t, out.id || -1);
    if (isNew) { out.id = Math.max(0, ...BOOKS.map(x => x.id)) + 1; out.created = Date.now(); BOOKS.push(out); }
    else BOOKS[BOOKS.findIndex(x => x.id === out.id)] = out;
    if (!isNew) restockPrompt(out, b.stock);
    if (saveBooks()) { toast(isNew ? T('🎉 కొత్త పుస్తకం చేరింది!', '🎉 New book added!') : T('💾 సేవ్ అయింది', '💾 Saved')); go('#/admin/books'); }
  };
}
const bookUrl = b => location.href.split('#')[0] + '#/book/' + b.slug;
const waNumber = c => { const d = String(c).replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };
const backMsg = (a, b) => `Namaskaram ${a.name} garu! 🎉 "${b.en || b.t}" is back in stock at Kitiki 🪟\n${b.t !== b.en ? b.t + ' మళ్ళీ వచ్చింది!\n' : ''}Order here: ${bookUrl(b)}`;
function restockPrompt(b, prev) {                    // stock went 0 -> >0 while readers wait: offer to notify them
  const n = waitCount(b.id);
  if (prev <= 0 && b.stock > 0 && n) setTimeout(() => { if (confirm(T(`"${bt(b)}" కోసం ${n} మంది ఎదురుచూస్తున్నారు. ఇప్పుడే వాళ్ళకి చెప్దామా?`, `${n} ${n === 1 ? 'reader is' : 'readers are'} waiting for “${bt(b)}”. Notify them now?`))) go('#/admin/alerts'); }, 80);
}
function adminAlerts(wrap) {
  const live = alerts.filter(a => a.status !== 'cancelled'), by = {};
  live.forEach(a => (by[a.book] = by[a.book] || []).push(a));
  const rows = Object.keys(by).map(Number).filter(byId).map(id => ({b: byId(id), all: by[id], w: by[id].filter(a => a.status === 'waiting')}))
    .sort((x, y) => ((y.b.stock > 0 && y.w.length) ? 1 : 0) - ((x.b.stock > 0 && x.w.length) ? 1 : 0) || y.w.length - x.w.length);
  const ready = rows.filter(r => r.b.stock > 0 && r.w.length), waiting = live.filter(a => a.status === 'waiting').length;
  const stLabel = a => a.status === 'waiting' ? `<span class="pill w">⏳ ${T('ఎదురుచూపు', 'Waiting')}</span>` : `<span class="pill n">✅ ${T('చెప్పాం', 'Notified')}${a.nAt ? ' · ' + fmtShort(a.nAt) : ''}${a.via === 'site' ? ' · ' + T('సైట్‌లో', 'on site') : ''}</span>`;
  wrap(`<div class="stats"><div class="stat"><b>${waiting}</b><small>⏳ ${T('ఎదురుచూస్తున్న పాఠకులు', 'Readers waiting')}</small></div><div class="stat"><b>${rows.filter(r => r.w.length).length}</b><small>📚 ${T('వెయిట్‌లిస్ట్ ఉన్న పుస్తకాలు', 'Books with a waitlist')}</small></div><div class="stat ${ready.length ? 'hot' : ''}"><b>${ready.length}</b><small>📣 ${T('స్టాక్ వచ్చింది, చెప్పాలి', 'Back in stock, notify now')}</small></div><div class="stat"><b>${live.filter(a => a.status === 'notified').length}</b><small>✅ ${T('చెప్పినవి', 'Notified')}</small></div></div>
    <p class="sub" style="margin:-6px 0 18px">${T('పాఠకులు అయిపోయిన పుస్తకం మీద "చెప్పండి" నొక్కినప్పుడు ఇక్కడ చేరతారు. స్టాక్ పెంచాక, ప్రతి పాఠకుడికి సిద్ధంగా ఉన్న WhatsApp / Email సందేశం ఒక్క నొక్కుతో పంపండి.', 'Readers land here when they tap “Notify me” on a sold-out book. Once you restock, send each one a ready-made WhatsApp or email in one tap.')}</p>
    ${rows.length ? rows.map(({b, all, w}) => { const isReady = b.stock > 0 && w.length, mails = w.filter(a => a.ch === 'email').map(a => a.contact);
      return `<div class="al-card ${isReady ? 'ready' : ''}">
        <div class="al-head"><div class="th">${cover(b)}</div><div class="al-t"><b>${esc(bt(b))}</b><small>${esc(ba(b))}</small>
          <div class="al-meta">${b.stock > 0 ? `<span class="pill n">📦 ${T('స్టాక్', 'In stock')}: ${b.stock}</span>` : `<span class="pill o">📭 ${T('అయిపోయింది', 'Sold out')}</span>`}<span class="pill w">⏳ ${w.length} ${T('ఎదురుచూపు', 'waiting')}</span></div></div>
          <div class="al-act">${isReady ? `<button class="btn green sm" data-al-mark="${b.id}">✓ ${T('అందరికీ చెప్పాం అని గుర్తించు', 'Mark all notified')}</button>${mails.length ? `<a class="btn ghost sm" href="mailto:?bcc=${encodeURIComponent(mails.join(','))}&subject=${encodeURIComponent('Back in stock at Kitiki: ' + (b.en || b.t))}&body=${encodeURIComponent('Namaskaram! 🎉 "' + (b.en || b.t) + '" is back in stock at Kitiki.\nOrder here: ' + bookUrl(b))}" data-al-mailall="${b.id}">✉️ ${T('అందరికీ Email (BCC)', 'Email all (BCC)')}</a>` : ''}`
            : `<label class="al-in">${T('స్టాక్ పెంచు', 'Restock')}<input type="number" min="0" value="${b.stock}" data-al-stock="${b.id}"></label><label class="al-in">${T('అంచనా తేదీ', 'Expected')}<input type="date" value="${esc(b.restock || '')}" data-al-eta="${b.id}"></label>`}</div></div>
        <details ${isReady ? 'open' : ''}><summary>${T('పాఠకుల జాబితా', 'Reader list')} (${all.length})</summary>
          <table class="al-tbl"><thead><tr><th>${T('పేరు', 'Name')}</th><th>${T('సంప్రదింపు', 'Contact')}</th><th>${T('అడిగింది', 'Requested')}</th><th>${T('స్థితి', 'Status')}</th><th></th></tr></thead><tbody>
          ${all.sort((a, c) => a.at - c.at).map(a => `<tr><td>${esc(a.name)}</td><td>${a.ch === 'email' ? '✉️' : '💬'} ${esc(a.contact)}</td><td>${fmtDate(a.at)}</td><td>${stLabel(a)}</td><td class="acts">
            ${b.stock > 0 && a.status === 'waiting' ? (a.ch === 'email' ? `<a class="btn sm" href="mailto:${encodeURIComponent(a.contact)}?subject=${encodeURIComponent('Back in stock at Kitiki: ' + (b.en || b.t))}&body=${encodeURIComponent(backMsg(a, b))}" data-al-sent="${a.id}">✉️ ${T('పంపు', 'Email')}</a>` : `<a class="btn green sm" target="_blank" rel="noopener" href="https://wa.me/${waNumber(a.contact)}?text=${encodeURIComponent(backMsg(a, b))}" data-al-sent="${a.id}">💬 WhatsApp</a>`) : ''}
            <button class="linkbtn" data-al-del="${a.id}" title="${T('తొలగించు', 'Delete')}">🗑</button></td></tr>`).join('')}</tbody></table></details></div>`; }).join('')
      : emptyState(T('ఇంకా అలర్ట్‌లు లేవు', 'No stock alerts yet'), T('అయిపోయిన పుస్తకాల మీద పాఠకులు "చెప్పండి" నొక్కితే ఇక్కడ కనిపిస్తారు.', 'When readers tap “Notify me” on sold-out books, they appear here.'), ' ')}`);
  const app = $('#app');
  app.onclick = e => {
    const m = e.target.closest('[data-al-mark]'), sent = e.target.closest('[data-al-sent],[data-al-mailall]'), del = e.target.closest('[data-al-del]');
    if (m) { alerts.forEach(a => { if (a.book === +m.dataset.alMark && a.status === 'waiting') { a.status = 'notified'; a.nAt = Date.now(); a.via = 'manual'; } }); saveAlerts(); toast(T('✅ అందరికీ చెప్పాం', '✅ Marked as notified')); render(); }
    else if (sent) { const ids = sent.dataset.alSent ? [+sent.dataset.alSent] : alerts.filter(a => a.book === +sent.dataset.alMailall && a.status === 'waiting' && a.ch === 'email').map(a => a.id);
      alerts.forEach(a => { if (ids.includes(a.id)) { a.status = 'notified'; a.nAt = Date.now(); a.via = sent.dataset.alSent && a.ch === 'wa' ? 'wa' : 'email'; } }); saveAlerts(); setTimeout(render, 400); }
    else if (del && confirm(T('ఈ అలర్ట్ తొలగించాలా?', 'Delete this alert?'))) { alerts = alerts.filter(a => a.id !== +del.dataset.alDel); saveAlerts(); render(); }
  };
  app.onchange = e => {
    const st = e.target.closest('[data-al-stock]'), eta = e.target.closest('[data-al-eta]');
    if (st) { const b = byId(st.dataset.alStock); b.stock = Math.max(0, parseInt(st.value) || 0); saveBooks(); toast(`✅ ${bt(b)}: ${T('స్టాక్', 'stock')} ${b.stock}`); render(); }
    if (eta) { const b = byId(eta.dataset.alEta); b.restock = eta.value; saveBooks(); toast(T('📅 అంచనా తేదీ సేవ్ అయింది', '📅 Expected date saved')); }
  };
}
function adminOrders(wrap) {
  wrap(orders.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${T('ఆర్డర్', 'Order')}</th><th>${T('తేదీ', 'Date')}</th><th>${T('కస్టమర్', 'Customer')}</th><th>${T('పుస్తకాలు', 'Books')}</th><th>${T('మొత్తం', 'Total')}</th><th>${T('చెల్లింపు', 'Payment')}</th><th>${T('స్థితి', 'Status')}</th></tr></thead><tbody>${orders.slice().reverse().map(o => `<tr><td><a href="#/order/${o.id}" style="color:var(--green);font-weight:700">#${o.id}</a></td><td>${fmtDate(o.date, {day: 'numeric', month: 'short'})}</td><td><b>${esc(o.name)}</b><br><small class="sub">${esc(o.phone)} · ${esc(o.addr.city)} ${esc(o.addr.pin)}</small></td><td>${o.items.map(i => `${esc(i.t)} ×${i.q}`).join('<br>')}${o.gift ? '<br>🎁' : ''}</td><td><b>${rs(o.total)}</b></td><td>${esc(o.pay)}</td>
    <td><select data-ost="${o.id}" style="font:inherit;padding:6px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text)">${[...ORDER_STEPS.map(s => [s[0], stepName(s)]), ['cancelled', T('రద్దు', 'Cancelled')]].map(([k, l]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select><br><a target="_blank" rel="noopener" href="https://wa.me/91${esc(o.phone)}?text=${encodeURIComponent(`Namaskaram ${o.name}! About your Kitiki order #${o.id}.`)}" style="font-size:13px;color:#1E7A43">💬 ${T('కస్టమర్‌కి WhatsApp', 'WhatsApp customer')}</a></td></tr>`).join('')}</tbody></table></div>`
    : emptyState(T('ఇంకా ఆర్డర్లు లేవు', 'No orders yet'), T('స్టోర్‌లో చెక్అవుట్ చేసినవి ఇక్కడ కనిపిస్తాయి.', 'Orders placed in the store appear here.'), ' '));
  $$('[data-ost]').forEach(s => s.onchange = () => {
    const o = orders.find(x => x.id === s.dataset.ost), prev = o.status; o.status = s.value; o.history.push({s: s.value, d: Date.now()});
    if (s.value === 'cancelled' && prev !== 'cancelled') o.items.forEach(i => { const b = byId(i.id); if (b) b.stock += i.q; });
    if (prev === 'cancelled' && s.value !== 'cancelled') o.items.forEach(i => { const b = byId(i.id); if (b) b.stock = Math.max(0, b.stock - i.q); });
    saveBooks(); store.set(K.orders, orders); toast(`✅ #${o.id}: ${s.selectedOptions[0].text}`);
  });
}
function adminReviews(wrap) {
  const all = Object.entries(reviews).flatMap(([id, l]) => l.map(r => ({id: +id, ...r}))).sort((a, b) => b.d - a.d);
  wrap(all.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${T('పుస్తకం', 'Book')}</th><th>${T('పేరు', 'Name')}</th><th>${T('రేటింగ్', 'Rating')}</th><th>${T('సమీక్ష', 'Review')}</th><th>${T('తేదీ', 'Date')}</th><th></th></tr></thead><tbody>${all.map(r => `<tr><td>${esc(byId(r.id) ? bt(byId(r.id)) : T('(తొలగించిన పుస్తకం)', '(deleted book)'))}</td><td>${esc(r.n)}</td><td style="color:#D4A017">${starStr(r.r)}</td><td style="max-width:380px">${esc(r.t)}</td><td>${fmtDate(r.d)}</td><td><div class="acts"><button class="danger" data-rdel="${r.id}:${r.d}" title="${T('తొలగించు', 'Delete')}">🗑</button></div></td></tr>`).join('')}</tbody></table></div>`
    : emptyState(T('ఇంకా సమీక్షలు లేవు', 'No reviews yet'), T('పాఠకులు రాసిన సమీక్షలు ఇక్కడ వస్తాయి; అనుచితమైనవి తొలగించవచ్చు.', 'Reader reviews appear here; you can delete inappropriate ones.'), ' '));
  $$('[data-rdel]').forEach(btn => btn.onclick = () => { const [id, d] = btn.dataset.rdel.split(':').map(Number); if (!confirm(T('ఈ సమీక్ష తొలగించాలా?', 'Delete this review?'))) return; reviews[id] = (reviews[id] || []).filter(r => r.d !== d); store.set(K.reviews, reviews); toast(T('🗑 తొలగించాం', '🗑 Deleted')); render(); });
}
function adminSettings(wrap) {
  const F = (k, l, attrs = 'type="number" min="0"', hint = '') => `<div class="fld"><label>${l}</label><input name="${k}" value="${esc(S[k])}" ${attrs}>${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
  wrap(`<form class="narrow" id="setForm" style="margin:0"><div class="sect"><h3>🚚 ${T('డెలివరీ', 'Delivery')}</h3><div class="form-grid">${F('free', T('ఉచిత డెలివరీ కనీస మొత్తం (₹)', 'Free delivery above (₹)'))}${F('shipFee', T('డెలివరీ చార్జీ (₹)', 'Delivery fee (₹)'))}${F('shipMin', T('కనీసం ఎన్ని రోజులు', 'Minimum days'))}${F('shipMax', T('గరిష్ఠం ఎన్ని రోజులు', 'Maximum days'))}</div></div>
    <div class="sect"><h3>🎁 ${T('ఆఫర్లు', 'Offers')}</h3><div class="form-grid">${F('dealN', T('ఎన్ని పుస్తకాలకు కట్ట తగ్గింపు', 'Books needed for bundle discount'))}${F('dealPct', T('కట్ట తగ్గింపు %', 'Bundle discount %'), 'type="number" min="0" max="90"')}
      <div class="fld full"><label>${T('కూపన్లు (ఒక్కో లైన్‌కి CODE:%)', 'Coupons (one CODE:% per line)')}</label><textarea name="coupons" style="min-height:80px">${esc((S.coupons || []).map(c => c.code + ':' + c.pct).join('\n'))}</textarea><div class="hint">${T('ఉదా', 'e.g.')}: TOLIKATHA:10</div></div></div></div>
    <div class="sect"><h3>📞 ${T('సంప్రదింపు', 'Contact')}</h3><div class="form-grid">${F('wa', T('WhatsApp నంబర్ (91 తో)', 'WhatsApp number (with 91)'), 'pattern="[0-9]{10,15}" required', T('ఉదా: 919876543210', 'e.g. 919876543210'))}${F('email', 'Email', 'type="email"')}</div></div>
    <div class="sect"><h3>🛍 Shopify</h3><div class="form-grid">${F('shopifyDomain', T('Shopify స్టోర్ డొమైన్', 'Shopify store domain'), 'type="text" placeholder="kitiki.myshopify.com"', T('నింపి, పుస్తకాలకు variant IDs import చేస్తే, చెక్అవుట్ Shopify (Razorpay) కి వెళ్తుంది', 'Once set and variant IDs are imported, Checkout goes to Shopify (paid via Razorpay)'))}</div></div>
    <div class="sect"><h3>⚖️ ${T('వ్యాపార & చట్టపరమైన వివరాలు', 'Business & legal details')}</h3><p class="sub" style="margin:-4px 0 12px">${T('గోప్యతా విధానం, నిబంధనలు, ఫిర్యాదుల పేజీల్లో, ఫుటర్‌లో చూపిస్తాం. ఖాళీలు నింపండి.', 'Shown on the Privacy, Terms, Refund and Grievance pages and in the footer. Fill every blank before launch.')}</p><div class="form-grid">
      ${F('legalName', T('చట్టపరమైన వ్యాపార పేరు', 'Legal business name'), 'type="text" required')}${F('owner', T('యజమాని', 'Proprietor / owner'), 'type="text"')}
      <div class="fld full"><label>${T('రిజిస్టర్డ్ చిరునామా', 'Registered address')}</label><textarea name="address" style="min-height:70px">${esc(S.address || '')}</textarea></div>
      ${F('city', T('నగరం, రాష్ట్రం (కోర్టు పరిధి)', 'City, State (for jurisdiction)'), 'type="text"')}${F('gstin', 'GSTIN', 'type="text" maxlength="15"', T('ఉంటే మాత్రమే', 'Only if registered'))}
      ${F('phone', T('కస్టమర్ కేర్ ఫోన్', 'Customer-care phone'), 'type="text"')}${F('hours', T('సపోర్ట్ సమయం', 'Support hours'), 'type="text"')}
      ${F('grievanceName', T('ఫిర్యాదుల అధికారి', 'Grievance officer'), 'type="text" required')}${F('grievanceEmail', T('ఫిర్యాదుల email', 'Grievance email'), 'type="email" required')}</div></div>
    <div class="sect"><h3>🔐 ${T('Admin పాస్‌వర్డ్', 'Admin password')}</h3><div class="form-grid"><div class="fld"><label>${T('కొత్త పాస్‌వర్డ్ (మార్చాలంటే మాత్రమే)', 'New password (only to change it)')}</label><input name="newPin" type="password" minlength="8" autocomplete="new-password"><div class="hint">${T('8+ అక్షరాలు. దీని fingerprint మాత్రమే సేవ్ అవుతుంది.', '8+ characters. Only its fingerprint is saved, never the password.')}</div></div></div></div>
    <button class="btn">💾 ${T('సేవ్ చేయి', 'Save')}</button></form>`);
  $('#setForm').onsubmit = e => {
    e.preventDefault(); if (!e.target.checkValidity()) return toast(T('వివరాలు సరిచేయండి', 'Please check the fields'));
    const f = new FormData(e.target);
    ['free', 'shipFee', 'shipMin', 'shipMax', 'dealN', 'dealPct'].forEach(k => S[k] = Math.max(0, +f.get(k) || 0));
    if (S.shipMax < S.shipMin) S.shipMax = S.shipMin;
    S.wa = f.get('wa').trim(); S.email = f.get('email').trim();
    ['legalName', 'owner', 'address', 'city', 'gstin', 'phone', 'hours', 'grievanceName', 'grievanceEmail', 'shopifyDomain'].forEach(k => S[k] = String(f.get(k) || '').trim());
    if (f.get('newPin')) S.adminPinHash = sha256(String(f.get('newPin')));
    S.coupons = f.get('coupons').split('\n').map(l => l.split(':')).filter(p => p[0] && p[0].trim() && +p[1] > 0).map(p => ({code: p[0].trim().toUpperCase(), pct: Math.min(90, +p[1])}));
    store.set(K.settings, S); toast(T('💾 Settings సేవ్ అయ్యాయి', '💾 Settings saved')); drawerRender(); paintChrome();
  };
}
function adminData(wrap) {
  let bytes = 0; for (const k in localStorage) if (k.startsWith('kitiki-')) bytes += (localStorage.getItem(k) || '').length * 2;
  const pct = Math.min(100, bytes / (5 * 1024 * 1024) * 100);
  wrap(`<div class="narrow" style="margin:0">
    <div class="sect"><h3>📊 ${T('బ్రౌజర్ స్టోరేజ్', 'Browser storage')}</h3><p>${(bytes / 1024 / 1024).toFixed(2)} MB / ~5 MB</p><div class="usage"><i class="${pct > 80 ? 'warn' : ''}" style="width:${pct}%"></i></div><p class="hint" style="margin-top:8px">${T('కవర్ ఫోటోలు ఎక్కువ స్థలం తీసుకుంటాయి. నిండితే ఫోటో లింక్‌లు (URL) వాడండి.', 'Cover photos take the most space. If it fills up, use image links instead.')}</p></div>
    <div class="sect"><h3>⬇️ ${T('బ్యాకప్ (Export)', 'Backup (export)')}</h3><p class="sub">${T('పుస్తకాలు, సెట్టింగ్‌లు, ఆర్డర్లు, సమీక్షలు ఒక JSON ఫైల్‌గా.', 'Books, settings, orders and reviews as one JSON file.')}</p><button class="btn sm" id="exp" style="margin-top:10px">${T('బ్యాకప్ డౌన్‌లోడ్', 'Download backup')}</button></div>
    <div class="sect"><h3>⬆️ Import</h3><p class="sub">${T('ఇంతకు ముందు తీసిన బ్యాకప్ ఫైల్ ఎంచుకోండి. ఇప్పుడున్న డేటా మారిపోతుంది.', 'Choose a backup file. Current data will be replaced.')}</p><label class="btn ghost sm" style="cursor:pointer;margin-top:10px">⬆️ ${T('బ్యాకప్ ఫైల్ ఎంచుకోండి', 'Choose backup file')}<input type="file" accept="application/json,.json" id="imp" hidden></label></div>
    <div class="sect"><h3>🛍 Shopify</h3><p class="sub">${T('1) పుస్తకాలను Shopify CSV గా డౌన్‌లోడ్ చేసి Shopify → Products → Import లో ఎక్కించండి. 2) మీ స్టోర్‌లో /products.json?limit=250 తెరిచి ఆ ఫైల్ సేవ్ చేసి ఇక్కడ ఎంచుకోండి, variant IDs ఆటోమేటిక్‌గా నిండుతాయి.', '1) Download the catalogue as a Shopify CSV and upload it in Shopify → Products → Import. 2) Open https://YOUR-SHOP/products.json?limit=250, save that file and choose it here: every book gets its variant ID and sold-out status.')}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" id="shopCsv">⬇️ ${T('Shopify CSV', 'Export for Shopify (CSV)')}</button><label class="btn ghost sm" style="cursor:pointer">⬆️ ${T('variant IDs import', 'Import Shopify variant IDs')}<input type="file" accept="application/json,.json" id="shopJson" hidden></label></div>
      <p class="sub" style="margin-top:8px">${T('variant ID ఉన్న పుస్తకాలు', 'Books with a variant ID')}: <b>${BOOKS.filter(b => b.shopifyVariant).length} / ${BOOKS.length}</b></p></div>
    <div class="sect"><h3>♻️ Reset</h3><p class="sub">${T('పుస్తకాల జాబితాను మొదటి నమూనాకు మార్చు (ఆర్డర్లు, సమీక్షలు అలాగే ఉంటాయి).', 'Restore the sample catalogue (orders and reviews stay).')}</p><button class="btn ghost sm danger" id="reset" style="margin-top:10px">${T('నమూనా జాబితాకు మార్చు', 'Reset to sample')}</button></div></div>`);
  $('#shopCsv').onclick = () => {
    const cols = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Product Category', 'Type', 'Tags', 'Published', 'Option1 Name', 'Option1 Value', 'Variant SKU', 'Variant Grams', 'Variant Inventory Tracker', 'Variant Inventory Qty', 'Variant Inventory Policy', 'Variant Fulfillment Service', 'Variant Price', 'Variant Compare At Price', 'Variant Requires Shipping', 'Variant Taxable', 'Variant Barcode', 'Image Src', 'Image Alt Text', 'SEO Title', 'SEO Description', 'Status'];
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = BOOKS.map(b => { const pl = PILLARS.find(x => x.k === b.pl) || {};
      return [b.slug, (b.en && b.en !== b.t) ? `${b.en} | ${b.t}` : (b.en || b.t), `<p>${esc(b.blurbEn || '')}</p><p>${esc(b.blurb || '')}</p>`, b.pub || 'Kitiki', 'Media > Books > Print Books', 'Book',
        [bookLang(b) === 'en' ? 'English' : bookLang(b) === 'bi' ? 'Telugu, English' : 'Telugu', pl.name, b.ae || b.a, ...(b.moods || []), ...(b.tags || [])].filter(Boolean).join(', '),
        'TRUE', 'Title', 'Default Title', b.isbn || 'KT-' + b.id, b.weight || 250, 'shopify', b.stock, 'deny', 'manual', b.p, b.mrp > b.p ? b.mrp : '', 'TRUE', 'FALSE', b.isbn || '',
        /^https?:/.test(b.cover || '') ? b.cover : `https://kitikibooks.com/img/covers/${b.slug}.jpg`, b.en || b.t, `${b.en || b.t} · ${b.ae || b.a} | Kitiki`, (b.blurbEn || b.blurb || '').slice(0, 300), 'active'].map(q).join(','); });
    const blob = new Blob(['﻿' + cols.map(q).join(',') + '\n' + rows.join('\n')], {type: 'text/csv'}), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `kitiki-shopify-products-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(T('⬇️ Shopify CSV సిద్ధం', '⬇️ Shopify CSV downloaded'));
  };
  $('#shopJson').onchange = e => { const file = e.target.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => {
    try { const d = JSON.parse(r.result), list = d.products || []; let n = 0, out = 0;
      list.forEach(pr => { const b = BOOKS.find(x => x.slug === pr.handle), v = (pr.variants || [])[0]; if (!b || !v) return;
        b.shopifyVariant = String(v.id); n++; if (v.available === false && b.stock > 0) { b.stock = 0; out++; } });
      saveBooks(); toast(T(`✅ ${n} పుస్తకాలకు variant ID వచ్చింది${out ? `, ${out} అయిపోయినవి` : ''}`, `✅ ${n} books linked to Shopify${out ? `, ${out} marked sold out` : ''}`)); render();
    } catch (err) { toast(T('❌ ఇది Shopify products.json కాదు', '❌ That isn’t a Shopify products.json file')); } }; r.readAsText(file); };
  $('#exp').onclick = () => { const blob = new Blob([JSON.stringify({app: 'kitiki', version: 3, exported: new Date().toISOString(), books: BOOKS, settings: S, orders, reviews, alerts}, null, 2)], {type: 'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `kitiki-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast(T('⬇️ బ్యాకప్ డౌన్‌లోడ్ అవుతోంది', '⬇️ Downloading backup')); };
  $('#imp').onchange = e => { const file = e.target.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (d.app !== 'kitiki' || !Array.isArray(d.books)) throw 0; if (!confirm(T(`${d.books.length} పుస్తకాలు import చేయాలా?`, `Import ${d.books.length} books?`))) return; BOOKS = d.books; if (d.settings) S = Object.assign({}, DEFAULT_SETTINGS, d.settings); if (d.orders) orders = d.orders; if (d.reviews) reviews = d.reviews; if (Array.isArray(d.alerts)) { alerts = d.alerts; saveAlerts(); } saveBooks(); store.set(K.settings, S); store.set(K.orders, orders); store.set(K.reviews, reviews); sync(); toast(T('✅ Import పూర్తయింది', '✅ Import complete')); render(); } catch (err) { toast(T('❌ ఇది కిటికీ బ్యాకప్ ఫైల్ కాదు', '❌ That is not a Kitiki backup file')); } }; r.readAsText(file); };
  $('#reset').onclick = () => { if (confirm(T('పుస్తకాల జాబితా నమూనాకు మారుతుంది. మీరు చేర్చినవి పోతాయి. కొనసాగించాలా?', 'The catalogue will be reset to the sample. Books you added will be lost. Continue?'))) { BOOKS = JSON.parse(JSON.stringify(SEED)); saveBooks(); sync(); toast(T('♻️ నమూనా జాబితా వచ్చింది', '♻️ Sample catalogue restored')); go('#/admin/books'); } };
}

/* =====================================================================
   CHROME: language, lantern, header/footer texts, global events
   ===================================================================== */
function fillLive() {                               // settings-driven bits that live in static HTML/templates
  $$('.seller-line').forEach(el => el.innerHTML = [esc(S.legalName), S.owner ? esc(S.owner) : '', S.gstin ? 'GSTIN ' + esc(S.gstin) : '', `<a href="#/page/grievance">${T('ఫిర్యాదుల అధికారి', 'Grievance Officer')}</a>`].filter(Boolean).join(' · '));
  $$('.free-amt').forEach(el => el.textContent = S.free);
  $$('[data-nri-wa]').forEach(el => el.href = nriLink());
}
function paintChrome() {
  document.documentElement.lang = LANG === 'en' ? 'en' : 'te';
  document.body.classList.toggle('en', LANG === 'en');
  $('#langBtn').textContent = LANG === 'en' ? 'తె' : 'EN';
  $('#langBtn').title = LANG === 'en' ? 'తెలుగులో చూడండి' : 'View in English';
  $$('[data-ph-en]').forEach(el => { if (!el.dataset.phTe) el.dataset.phTe = el.placeholder; el.placeholder = LANG === 'en' ? el.dataset.phEn : el.dataset.phTe; });
  $$('[data-title-en]').forEach(el => { if (!el.dataset.titleTe) el.dataset.titleTe = el.title; el.title = LANG === 'en' ? el.dataset.titleEn : el.dataset.titleTe; });
  $('#marq').innerHTML = (LANG === 'en'
    ? `<span>🦜 <b>Free delivery</b> above ₹${S.free}</span><span>🌍 <b>NRI &amp; international</b> bulk orders · WhatsApp</span><span>🎁 Any <b>${S.dealN} books</b> get <b>${S.dealPct}% off</b></span><span>🎟 First-order coupon <b>${esc((S.coupons[0] || {}).code || '')}</b></span><span>📚 <b>Telugu &amp; English</b> books</span><span>🪟 Kitiki is Telugu for <b>“window”</b></span>`
    : `<span>🦜 ₹${S.free} పైన <b>ఉచిత డెలివరీ</b> · Free delivery above ₹${S.free}</span><span>🌍 <b>NRI / విదేశీ</b> బల్క్ ఆర్డర్లు · WhatsApp</span><span>🎁 ఏవైనా <b>${S.dealN} పుస్తకాలు</b> తీసుకుంటే <b>${S.dealPct}% తగ్గింపు</b></span><span>🎟 మొదటి ఆర్డర్‌కి కూపన్ <b>${esc((S.coupons[0] || {}).code || '')}</b></span><span>📚 <b>తెలుగు &amp; ఇంగ్లీష్</b> పుస్తకాలు</span>`).repeat(2);
  $('#waFloat').href = waLink('Namaskaram Kitiki! 🦜');
  fillLive();
  $('#waTip').textContent = T('WhatsApp లో అడగండి 🦜', 'Chat with us on WhatsApp 🦜');
  $('#drawerTitle').textContent = T('మీ సంచి 👜', 'Your bag 👜');
  $('#totalLbl').textContent = T('మొత్తం', 'Total');
  $('#checkout').textContent = T('చెక్అవుట్ →', 'Checkout →');
  $('.lamp-lbl') && ($('.lamp-lbl').textContent = '');
}
function setLang(l) {
  LANG = l; store.set(K.lang, l); paintChrome(); drawerRender(); render();
  chilakaSay(l === 'en' ? 'Hello! Now in English 🦜' : 'నమస్కారం! ఇప్పుడు తెలుగులో 🦜', l === 'en' ? 'తెలుగు కోసం "తె" నొక్కండి' : 'Tap "EN" for English');
}
function lamp(on) {
  document.body.classList.toggle('lantern', on); store.set(K.lantern, on);
  $('#lampBtn').textContent = on ? '☀️' : '🪔';
  $$('#lampBtn2').forEach(b => { b.innerHTML = on ? `☀️ <span data-l="te">పగలు చేద్దాం</span><span data-l="en">Back to daylight</span>` : `🪔 <span data-l="te">లాంతరు వెలిగించు</span><span data-l="en">Light the lantern</span>`; });
  document.querySelector('meta[name=theme-color]').content = on ? '#130E09' : '#1F6B57';
}
document.addEventListener('submit', e => {
  const f = e.target.closest('.notify-form'); if (!f) return;
  e.preventDefault();
  const b = byId(f.dataset.book), fd = new FormData(f);
  if (!subscribe(b, fd.get('name') || '', fd.get('contact') || '')) { f.classList.add('bad'); return; }
  if ($('#modal').classList.contains('on')) closeAll();
  refreshButtons(b.id);
  if (route.name === 'book') render();
});
document.addEventListener('click', e => {
  const nt = e.target.closest('[data-notify],[data-unnotify],[data-bb-close]');
  if (nt) {
    if (nt.dataset.notify) { e.preventDefault(); openNotify(byId(nt.dataset.notify)); }
    else if (nt.dataset.unnotify) { e.preventDefault(); unsubscribe(nt.dataset.unnotify); if ($('#modal').classList.contains('on')) closeAll(); if (['book', 'account'].includes(route.name)) render(); }
    else { const bb = $('#backBanner'); if (bb) bb.classList.remove('on'); }
    return;
  }
  const t = e.target.closest('[data-add],[data-wish],[data-mood],[data-reg],[data-bundle],[data-inc],[data-dec],[data-rm],[data-q],[data-win],[data-close],[data-close-nav],[data-scroll],[data-unf],#lampBtn2');
  if (!t) return;
  const d = t.dataset;
  if (d.add && (t.classList.contains('add') || 'bb' in d)) { e.preventDefault(); addToBag(+d.add, 1, false, t); if ('bb' in d) $('#backBanner').classList.remove('on'); if (route.name === 'account') render(); }
  else if (d.wish) { e.preventDefault(); toggleWish(+d.wish); if (t.classList.contains('btn')) t.textContent = wish.has(+d.wish) ? T('❤️ సేవ్ అయింది', '❤️ Saved') : T('🤍 సేవ్ చేయి', '🤍 Save'); if (t.classList.contains('heart-big')) t.textContent = wish.has(+d.wish) ? '❤️' : '🤍'; }
  else if (d.mood) { $$('#chips .chip').forEach(c => c.classList.toggle('on', c === t)); moodRender(d.mood); }
  else if (d.reg) { $$('#regionTabs .reg').forEach(c => c.classList.toggle('on', c === t)); regionRender(d.reg); }
  else if (d.bundle) { const all = BUNDLES[+d.bundle].ids.filter(byId), ids = all.filter(id => byId(id).stock > 0); if (ids.length < all.length) toast(T(`${all.length - ids.length} పుస్తకం(లు) అయిపోయాయి; మిగతావి వేశాం`, `${all.length - ids.length} sold out; added the rest`)); ids.forEach((id, k) => setTimeout(() => addToBag(id, 1, k < ids.length - 1, t.closest('.bundle').querySelectorAll('.fan a')[k] || t), k * 200)); }
  else if (d.inc) { const b = byId(d.inc); if (cart[d.inc] < b.stock) cart[d.inc]++; else toast(T('స్టాక్‌లో ఇంతే ఉన్నాయి', 'That’s all the stock we have')); sync(); drawerRender(); if (route.name === 'account') render(); if (route.name === 'checkout' && repaintCheckout) repaintCheckout(); }
  else if (d.dec || d.rm) { const id = d.dec || d.rm; if (d.rm || --cart[id] <= 0) delete cart[id]; sync(); refreshButtons(+id); drawerRender(); if (route.name === 'account') render(); if (route.name === 'checkout' && repaintCheckout) repaintCheckout(); }
  else if (d.q && t.closest('#qd')) { clearInterval(qTimer); showQ(+d.q); }
  else if (d.win !== undefined) openWin(t);
  else if ('close' in d || 'closeNav' in d) closeAll();
  else if (d.scroll) { e.preventDefault(); const el = document.getElementById(d.scroll); if (el) el.scrollIntoView({behavior: 'smooth'}); }
  else if (d.unf) { if (d.unf === '*') route.params = {}; else delete route.params[d.unf]; setUrl('#/books' + (Object.keys(route.params).length ? '?' + new URLSearchParams(route.params) : '')); render(); }
  else if (t.id === 'lampBtn2') lamp(!document.body.classList.contains('lantern'));
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.win !== undefined) openWin(e.target); });

function initChrome() {
  $('#chilakaPop .bird').innerHTML = parrotSVG();
  $$('.mini-parrot').forEach(el => el.innerHTML = parrotSVG());
  $('#bagBtn').onclick = $('#tabBag').onclick = openDrawer;
  $('#minibag').onclick = openDrawer;
  $('#scrim').onclick = closeAll;
  $('#lightbox').onclick = closeAll;
  $('#lampBtn').onclick = () => lamp(!document.body.classList.contains('lantern'));
  $('#langBtn').onclick = () => setLang(LANG === 'en' ? 'te' : 'en');
  { const sb = $('.search'), q = $('#q');                                  // phones: the round search button opens across the header
    q.addEventListener('focus', () => sb.classList.add('open'));
    q.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== q) sb.classList.remove('open'); }, 200)); }
  $('#tabSearch').onclick = () => { window.scrollTo({top: 0, behavior: 'smooth'}); setTimeout(() => $('#q').focus(), 300); };
  $('#checkout').onclick = () => { if (shopifyReady()) { location.href = shopifyCheckoutUrl(); return; } closeAll(); go('#/checkout'); };
  document.addEventListener('submit', e => { if (e.target.id === 'newsForm') { e.preventDefault(); const em = (e.target.querySelector('input[type=email]') || {}).value; if (em) fbSave('newsletter', {email: em.trim().toLowerCase()}); e.target.reset(); chilakaSay(T('🎉 స్వాగతం!', '🎉 Welcome aboard!'), T('ఆదివారం కలుద్దాం', 'See you on Sunday')); } });
  const q = $('#q');
  q.onfocus = () => search(q.value);
  q.oninput = () => search(q.value);
  q.onkeydown = e => {
    const r = $$('#results a.r');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!r.length) return; act = (act + (e.key === 'ArrowDown' ? 1 : -1) + r.length) % r.length; r.forEach((x, i) => x.classList.toggle('act', i === act)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (act >= 0 && r[act]) go(r[act].getAttribute('href')); else if (q.value.trim()) go('#/books?q=' + encodeURIComponent(q.value.trim())); $('#results').classList.remove('show'); q.blur(); }
    else if (e.key === 'Escape') { $('#results').classList.remove('show'); q.blur(); }
  };
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } if (e.key === 'Escape') closeAll(); });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) $('#results').classList.remove('show'); });
  document.addEventListener('pointermove', e => { document.documentElement.style.setProperty('--mx', e.clientX + 'px'); document.documentElement.style.setProperty('--my', e.clientY + 'px'); }, {passive: true});
  let deferred = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
  document.addEventListener('click', e => { if (!e.target.closest('[data-install]')) return; if (deferred) { deferred.prompt(); deferred = null; } else toast(T('📲 Browser menu → "Add to Home Screen"', '📲 Browser menu → “Add to Home Screen”')); });
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith('kitiki-')) location.reload(); });
}

initChrome();
paintChrome();
if (store.get(K.lantern, false)) lamp(true); else lamp(false);
sync();
render();

/* ---------------- offline support (installs the app on Android, keeps the shop open on patchy networks) ---------------- */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname)))
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
