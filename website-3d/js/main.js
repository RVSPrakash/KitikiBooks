/* Kitiki 3D — page wiring. Catalogue comes from assets/data.js (synced from website/data.js). */
import { BOOKROOM_CATEGORIES as CATS, BOOKROOM_ITEMS as ITEMS, BOOKROOM_HOTSPOTS as HOTS } from './bookroom-data.js';
import { manager, webglOK, loopWhileVisible, coverUrl, reduceMotion, isSmall } from './three-kit.js';
import { book3d, initial, AUTHOR_COLORS } from './sections.js';
let productImage = () => null;   // set once WebGL modules load (3D product renders for the Reading Room cards)

/* ---------- data (globals from the classic data.js script) ---------- */
/* global SEED, PILLARS, MOODS, QUOTES, CHILAKA, CHILAKA_EN, DEFAULT_SETTINGS, REGIONS, BUNDLES, AUTHOR_EN */
const BOOKS = typeof SEED !== 'undefined' ? SEED : [];
const S = typeof DEFAULT_SETTINGS !== 'undefined' ? DEFAULT_SETTINGS : { wa: '916281436158', free: 799 };
/* Store links. Opened from disk: the classic site next to this folder (website/index.html, or dist/index.html for the built copy).
   Deployed at kitikibooks.com/3d/: the same site, one level up. */
function storeUrl(path = '/') {
  if (location.protocol === 'file:') {
    const base = /\/website-3d\//.test(location.pathname) ? '../website/index.html' : '../index.html';
    return base + (path === '/' ? '' : '#' + path);
  }
  return '..' + path;
}
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* ---------- saved (wishlist) & bag: same localStorage keys and formats as the classic store ---------- */
const wish = new Set(store.get('kitiki-wish', []).map(Number));
const cart = store.get('kitiki-cart', {});
const saveWish = () => store.set('kitiki-wish', [...wish]);
const saveCart = () => store.set('kitiki-cart', cart);
function badges() {
  const sc = $('#savedCount'), bc = $('#bagCount'), n = Object.values(cart).reduce((a, b) => a + b, 0);
  sc.textContent = wish.size; sc.hidden = !wish.size; bc.textContent = n; bc.hidden = !n;
}
function toggleWish(b) {
  wish.has(b.id) ? wish.delete(b.id) : wish.add(b.id); saveWish(); badges(); renderSaved();
  chirp(wish.has(b.id) ? T('❤️ సేవ్ చేశాం: ', '❤️ Saved: ') + bt(b) : T('తీసేశాం: ', 'Removed: ') + bt(b));
  $$(`[data-wish="${b.id}"]`).forEach(el => { el.setAttribute('aria-pressed', wish.has(b.id)); el.textContent = wish.has(b.id) ? T('❤️ సేవ్ అయింది', '❤️ Saved') : T('🤍 సేవ్', '🤍 Save'); });
}
function addToBag(b) {
  if (b.stock <= 0) return chirp(T('😔 అయిపోయింది', '😔 Sold out'));
  cart[b.id] = Math.min(b.stock, (cart[b.id] || 0) + 1); saveCart(); badges(); if ($('#bagDrawer')?.classList.contains('on')) renderBag();
  chirp(T('📚 సంచిలో పడింది: ', '📚 In your bag: ') + bt(b));
}
const wishBtn = b => `<button class="btn ghost" type="button" data-wish="${b.id}" aria-pressed="${wish.has(b.id)}">${wish.has(b.id) ? T('❤️ సేవ్ అయింది', '❤️ Saved') : T('🤍 సేవ్', '🤍 Save')}</button>`;
const bagBtn = b => b.stock > 0 ? `<button class="btn primary" type="button" data-bag="${b.id}">${T('👜 సంచిలో వేయి', '👜 Add to bag')}</button>` : `<a class="btn primary" href="${storeUrl('/book/' + encodeURIComponent(b.slug))}">${T('🔔 చెప్పండి', '🔔 Notify me')}</a>`;
function renderSaved() {
  const l = [...wish].map(id => BOOKS.find(b => b.id === id)).filter(Boolean);
  $('#savedList').innerHTML = l.length ? l.map(b => `<div class="saved-row">
      <button class="saved-cv" data-open="${b.id}" aria-label="${esc(bt(b))}"><img src="${esc(coverUrl(b))}" alt=""></button>
      <div><b>${esc(bt(b))}</b><small>${esc(ba(b))}</small><span>${rs(b.p)}${b.stock <= 0 ? ` · ${T('అయిపోయింది', 'Sold out')}` : ''}</span></div>
      <div class="saved-acts">${b.stock > 0 ? `<button class="pill-btn" data-bag="${b.id}">👜</button>` : ''}<button class="pill-btn" data-wish-x="${b.id}" aria-label="${T('తీసేయి', 'Remove')}">✕</button></div></div>`).join('')
    : `<p class="saved-empty">🦜 ${T('ఇంకా ఏమీ సేవ్ చేయలేదు. నచ్చిన పుస్తకం మీద 🤍 నొక్కండి.', 'Nothing saved yet. Tap 🤍 on any book you like.')}</p>`;
  $('#savedFoot').innerHTML = l.length ? `<button class="btn primary" id="savedAllBag">${T(`అన్నీ సంచిలోకి (${l.length})`, `Add all to bag (${l.length})`)}</button>
    <a class="btn ghost" href="${storeUrl('/wishlist')}">${T('స్టోర్‌లో చూడండి →', 'Open in store →')}</a>` : '';
  const all = $('#savedAllBag'); if (all) all.onclick = () => l.forEach(b => b.stock > 0 && addToBag(b));
}
/* ---------- bag drawer (same cart as the classic store; checkout happens there) ---------- */
function bagTotals() {
  const ids = Object.keys(cart).map(Number).filter(id => { const b = BOOKS.find(x => x.id === id); return b && b.stock > 0 && cart[id] > 0; });
  const sub = ids.reduce((a, id) => a + BOOKS.find(b => b.id === id).p * cart[id], 0), cnt = ids.reduce((a, id) => a + cart[id], 0);
  const dealN = S.dealN || 4, dealPct = S.dealPct || 10, dealOff = cnt >= dealN ? Math.round(sub * dealPct / 100) : 0;
  return { ids, sub, cnt, dealN, dealPct, dealOff, after: sub - dealOff };
}
function renderBag() {
  const Tt = bagTotals(), free = S.free || 799, left = free - Tt.after;
  $('#bagShip').innerHTML = Tt.cnt
    ? `<p>${left > 0 ? T(`ఇంకా <b>${rs(left)}</b> కొంటే ఉచిత డెలివరీ 🚚`, `Add <b>${rs(left)}</b> more for free delivery 🚚`) : T('🎉 మీకు ఉచిత డెలివరీ!', '🎉 You’ve unlocked free delivery!')}</p>
       <div class="bag-bar"><i style="width:${Math.min(100, Tt.after / free * 100)}%"></i></div>
       <p class="bag-deal">${Tt.dealOff ? T(`🎉 ${Tt.dealN}+ పుస్తకాలు: ${Tt.dealPct}% తగ్గింపు`, `🎉 ${Tt.dealN}+ books: ${Tt.dealPct}% off`) : T(`📚 ఏవైనా ${Tt.dealN} పుస్తకాలకు ${Tt.dealPct}% తగ్గింపు · ఇంకా ${Tt.dealN - Tt.cnt}`, `📚 Any ${Tt.dealN} books get ${Tt.dealPct}% off · ${Tt.dealN - Tt.cnt} to go`)}</p>` : '';
  $('#bagList').innerHTML = Tt.ids.length ? Tt.ids.map(id => { const b = BOOKS.find(x => x.id === id); return `<div class="saved-row bag-row">
      <button class="saved-cv" data-bag-open="${b.id}" aria-label="${esc(bt(b))}"><img src="${esc(coverUrl(b))}" alt=""></button>
      <div><button class="bag-title" data-bag-open="${b.id}">${esc(bt(b))}</button><small>${esc(ba(b))}</small><span>${rs(b.p * cart[id])}${cart[id] > 1 ? ` <em>(${rs(b.p)} × ${cart[id]})</em>` : ''}</span></div>
      <div class="bag-acts"><div class="qty3"><button data-bag-dec="${b.id}" aria-label="${T('ఒకటి తగ్గించు', 'One less')}">−</button><output aria-live="polite">${cart[id]}</output><button data-bag-inc="${b.id}" aria-label="${T('ఒకటి పెంచు', 'One more')}"${cart[id] >= b.stock ? ' disabled' : ''}>+</button></div>
        <button class="bag-rm" data-bag-rm="${b.id}" aria-label="${T('తీసేయి', 'Remove')}" title="${T('తీసేయి', 'Remove')}">🗑</button></div></div>`; }).join('')
    : `<p class="saved-empty">🦜 ${T('మీ సంచి ఖాళీగా ఉంది. ఒక కథ వేసుకోండి!', 'Your bag is empty. Drop a story in!')}</p>`;
  $('#bagFoot').innerHTML = Tt.cnt
    ? `<div class="bag-sum"><span>${T('పుస్తకాలు', 'Items')} (${Tt.cnt})</span><span>${rs(Tt.sub)}</span></div>
       ${Tt.dealOff ? `<div class="bag-sum off"><span>${T('కట్ట తగ్గింపు', 'Bundle discount')}</span><span>−${rs(Tt.dealOff)}</span></div>` : ''}
       <div class="bag-sum tot"><span>${T('మొత్తం', 'Subtotal')}</span><span>${rs(Tt.after)}</span></div>
       <small class="bag-note">${T('డెలివరీ, కూపన్ చెక్అవుట్‌లో.', 'Delivery and coupons at checkout.')}</small>
       <a class="btn primary" href="${storeUrl('/checkout')}">${T('చెక్అవుట్ →', 'Checkout →')}</a>`
    : `<a class="btn primary" href="#shelf" data-bag-close>${T('పుస్తకాలు చూద్దాం →', 'Browse books →')}</a>`;
}
function openBag(on) {
  const d = $('#bagDrawer');
  if (on) openSaved(false);
  d.classList.toggle('on', on); d.setAttribute('aria-hidden', !on); d.inert = !on; $('#scrim').hidden = !on;
  if (on) { renderBag(); setTimeout(() => $('#bagClose').focus(), 50); }
}
function changeQty(id, d) {
  const b = BOOKS.find(x => x.id === id); if (!b) return;
  const q = (cart[id] || 0) + d;
  if (d > 0 && q > b.stock) { chirp(T('స్టాక్‌లో ఇంతే ఉన్నాయి', 'That’s all the stock we have')); return; }
  if (q <= 0) delete cart[id]; else cart[id] = q;
  saveCart(); badges(); renderBag();
}
function openSaved(on) {
  const d = $('#savedDrawer');
  if (on && $('#bagDrawer').classList.contains('on')) openBag(false);
  d.classList.toggle('on', on); d.setAttribute('aria-hidden', !on); d.inert = !on; $('#scrim').hidden = !on;
  if (on) { renderSaved(); setTimeout(() => $('#savedClose').focus(), 50); }
}

/* ---------- language (Telugu-first, like the store) ---------- */
let LANG = store.get('kitiki-lang', 'te');
const T = (te, en) => (LANG === 'en' ? en : te);
const bt = b => (LANG === 'en' ? b.en || b.t : b.t), ba = b => (LANG === 'en' ? b.ae || b.a : b.a);
const bbl = b => (LANG === 'en' ? b.blurbEn || b.blurb : b.blurb);
/* Header fit check (Safari squeezed the logo under "Windows"): measure real overlap, then step down. */
function fitNav() {
  const nav = $('#nav'), brand = $('.brand', nav), links = $('nav', nav), tools = $('.nav-tools', nav);
  nav.classList.remove('nav-tight', 'nav-tighter');
  const clash = () => {
    const b = brand.getBoundingClientRect(), t = tools.getBoundingClientRect(), l = links.getBoundingClientRect();
    if (getComputedStyle(links).display === 'none') return b.right + 8 > t.left;
    return b.right + 8 > l.left || l.right + 8 > t.left || links.scrollWidth > links.clientWidth + 1;
  };
  if (clash()) nav.classList.add('nav-tight');
  if (clash()) nav.classList.add('nav-tighter');
}
function applyLang() {
  document.documentElement.lang = LANG;
  $$('[data-en]').forEach(el => { if (!el.dataset.te) el.dataset.te = el.innerHTML; el.innerHTML = LANG === 'en' ? el.dataset.en : el.dataset.te; });
  $('#langBtn').textContent = LANG === 'en' ? 'తెలుగు' : 'EN';
  renderAll();
  requestAnimationFrame(fitNav);
}

/* ---------- lantern (dark) mode ---------- */
let lantern = store.get('kitiki-lantern', matchMedia('(prefers-color-scheme: dark)').matches);
function applyLantern() {
  document.body.classList.toggle('lantern', lantern);
  $('#lampBtn').textContent = lantern ? '☀️' : '🪔';
  const lb = $('#lampBtn2'); if (lb) lb.textContent = lantern ? T('☀️ పగలు చేద్దాం', '☀️ Back to daylight') : T('🪔 లాంతరు వెలిగించు', '🪔 Light the lantern');
  $('meta[name=theme-color]').content = lantern ? '#130E09' : '#1F6B57';
  hero?.setNight(lantern);
}

/* ---------- Chilaka's chirps ---------- */
let chirpT = 0;
function chirp(msg) { const c = $('#chirp'); c.textContent = '🦜 ' + msg; c.classList.add('on'); clearTimeout(chirpT); chirpT = setTimeout(() => c.classList.remove('on'), 3200); }

/* ---------- book dialog ---------- */
function openBook(b) {
  const d = $('#bookDialog');
  const soldOut = b.stock <= 0;
  d.innerHTML = `<button class="x" aria-label="${T('మూసేయి', 'Close')}">✕</button><div class="dlg">
    <img src="${esc(coverUrl(b))}" alt="${esc(bt(b))}">
    <div><h3>${esc(bt(b))}</h3><div class="au" style="color:var(--muted)">${esc(ba(b))}</div>
      <p style="font-family:var(--serif)">${esc(bbl(b))}</p>
      <div class="price" style="font-size:24px;font-weight:800;color:var(--head)">${rs(b.p)}${b.mrp > b.p ? ` <s style="font-size:15px;color:var(--muted)">${rs(b.mrp)}</s>` : ''}</div>
      ${soldOut ? `<span class="tag out">${T('అయిపోయింది', 'Sold out')}</span>` : ''}
      <div class="acts" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        ${bagBtn(b)}${wishBtn(b)}
        <a class="btn ghost" href="${storeUrl('/book/' + encodeURIComponent(b.slug))}">${T('పూర్తి వివరాలు →', 'Full details →')}</a>
        <a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/${S.wa}?text=${encodeURIComponent('Namaskaram Kitiki! A question about: ' + (b.en || b.t))}">💬 WhatsApp</a>
      </div></div></div>`;
  d.querySelector('.x').onclick = () => d.close();
  d.onclick = e => { if (e.target === d) d.close(); };   // backdrop click closes (every time, not just the first click)
  if (!d.open) d.showModal();                            // re-opening while open throws InvalidStateError (Safari/Chrome)
}
const surprise = () => { const pool = BOOKS.filter(b => b.stock > 0); const b = pool[Math.floor(Math.random() * pool.length)]; if (!b) return; chirp(T('ఇది చదవండి: ', 'Read this: ') + bt(b)); setTimeout(() => openBook(b), 600); };

/* ---------- tilt (CSS 3D) for cards ---------- */
function tilt(el, max = 12) {
  if (reduceMotion || matchMedia('(hover: none)').matches) return;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.transform = `rotateY(${(x - 0.5) * max}deg) rotateX(${(0.5 - y) * max}deg) translateZ(10px)`;
    el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`);
  });
  el.addEventListener('pointerleave', () => (el.style.transform = ''));
}
function magnetic(el) {
  if (reduceMotion || matchMedia('(hover: none)').matches) return;
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.2}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`; });
  el.addEventListener('pointerleave', () => (el.style.transform = ''));
}

/* ---------- sections ---------- */
function renderArches() {
  const pl = typeof PILLARS !== 'undefined' ? PILLARS : [];
  $('#arches').innerHTML = pl.map(p => {
    const fan = BOOKS.filter(b => b.pl === p.k && b.stock > 0).slice(0, 3);
    return `<a class="arch" href="#shelf" data-pillar="${p.k}" style="--c:${p.bg || p.c}" aria-label="${esc(T(p.te, p.name))}: ${T('షెల్ఫ్‌లో చూపించు', 'show on the shelf')}">
      <div class="face"><span class="em">${p.em}</span>
        <div class="books">${fan.map(b => `<img src="${esc(coverUrl(b))}" alt="${esc(bt(b))}" title="${esc(bt(b))}" data-open="${b.id}" loading="lazy">`).join('')}</div>
        <h3>${esc(T(p.te, p.name))}</h3><p>${esc(T(p.d, p.dEn))}</p>
        <span class="n">${BOOKS.filter(b => b.pl === p.k).length} ${T('పుస్తకాలు', 'books')}</span></div></a>`;
  }).join('');
  $$('.arch').forEach(a => {
    tilt(a, 14);
    a.addEventListener('click', e => {
      e.preventDefault();
      const id = e.target.closest('[data-open]')?.dataset.open;
      if (id) return openBook(BOOKS.find(b => b.id === +id));          // a fanned cover → that book's details
      showOnShelf(a.dataset.pillar);                                       // the window → the shelf, filtered to it
    });
  });
}

let shelfFilter = '', shelf = null;
const isEn = b => /english/i.test(b.lang || ''), isTe = b => !isEn(b) || /తెలుగు|telugu/i.test(b.lang || '');
function shelfBooks() {
  const f = shelfFilter;
  const keep = b => {
    if (!f) return true;
    if (f === 'bl:en') return isEn(b);
    if (f === 'bl:te') return isTe(b);
    if (f.startsWith('au:')) return b.a === f.slice(3);
    if (f.startsWith('p:')) { const [lo, hi] = f.slice(2).split('-').map(Number); return b.p >= (lo || 0) && (!hi || b.p <= hi); }
    return b.pl === f;
  };
  return BOOKS.filter(keep).sort((a, c) => (a.stock > 0 ? 0 : 1) - (c.stock > 0 ? 0 : 1)).slice(0, 24);
}
/** Filter the 3D shelf (from language cards, pocket money, writers, windows) and bring it into view. */
function showOnShelf(f) {
  shelfFilter = f; renderShelfFilters();
  if (shelf) shelf.setBooks(shelfBooks()); else renderShelfFallback();
  $('#shelf').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}
function filterLabel(f) {
  if (f.startsWith('au:')) { const a = f.slice(3), b = BOOKS.find(x => x.a === a); return '✍️ ' + (b ? ba(b) : a); }
  if (f.startsWith('p:')) { const [lo, hi] = f.slice(2).split('-'); return hi ? T(`₹${hi} లోపు`, `Under ₹${hi}`) : `₹${lo}+`; }
  if (f === 'bl:te') return 'అ · ' + T('తెలుగు', 'Telugu');
  return '';
}
function renderShelfFilters() {
  const pl = typeof PILLARS !== 'undefined' ? PILLARS : [];
  const opts = [['', T('అన్నీ', 'All')], ...pl.map(p => [p.k, p.em + ' ' + T(p.te, p.name)]), ['bl:te', 'అ · ' + T('తెలుగు', 'Telugu')], ['bl:en', 'A · English']];
  if (shelfFilter && !opts.some(o => o[0] === shelfFilter)) opts.push([shelfFilter, filterLabel(shelfFilter) + ' ✕']);
  $('#shelfFilters').innerHTML = opts.map(([k, l]) => `<button class="chip" role="tab" aria-selected="${k === shelfFilter}" data-k="${k}">${esc(l)}</button>`).join('');
  $$('#shelfFilters .chip').forEach(c => c.onclick = () => {
    shelfFilter = c.dataset.k === shelfFilter && /^(au|p):/.test(c.dataset.k) ? '' : c.dataset.k;   // tapping an author/price chip clears it
    renderShelfFilters(); if (shelf) shelf.setBooks(shelfBooks()); else renderShelfFallback();
  });
}
function renderBookCard(b) {
  if (!b) return;
  $('#bookCard').innerHTML = `<img src="${esc(coverUrl(b))}" alt="">
    <div><h3>${esc(bt(b))}</h3><div class="au">${esc(ba(b))}</div>
      <div><span class="tag">📖 ${esc(/english/i.test(b.lang || '') ? 'English' : T('తెలుగు', 'Telugu'))}</span>${b.stock <= 0 ? `<span class="tag out">${T('అయిపోయింది', 'Sold out')}</span>` : ''}</div>
      <p class="blurb">${esc(bbl(b))}</p>
      <div class="price">${rs(b.p)}${b.mrp > b.p ? `<s>${rs(b.mrp)}</s>` : ''}</div>
      <div class="acts" style="margin-top:10px">${bagBtn(b)}${wishBtn(b)}
      <button class="btn ghost" type="button" id="cardMore">${T('వివరాలు', 'Details')}</button></div></div>`;
  $('#cardMore').onclick = () => openBook(b);
}
function renderShelfFallback() {   // no WebGL: a simple horizontal shelf of covers
  const l = shelfBooks();
  $('.shelf-stage').innerHTML = `<div style="display:flex;gap:14px;overflow-x:auto;padding:30px;height:100%;align-items:center">${l.map(b => `<button class="cover-btn" data-slug="${esc(b.slug)}"><img src="${esc(coverUrl(b))}" alt="${esc(bt(b))}"></button>`).join('')}</div>`;
  $$('.shelf-stage [data-slug]').forEach(x => x.onclick = () => openBook(BOOKS.find(b => b.slug === x.dataset.slug)));
  renderBookCard(l[0]);
}

let mood = 'laugh';
function renderMoods() {
  const ms = typeof MOODS !== 'undefined' ? MOODS : [];
  $('#moodChips').innerHTML = ms.map(m => `<button class="chip" role="tab" aria-selected="${m.k === mood}" data-k="${m.k}">${esc(T(m.l, m.en))}</button>`).join('');
  $$('#moodChips .chip').forEach(c => c.onclick = () => { mood = c.dataset.k; renderMoods(); });
  $('#moodGrid').innerHTML = BOOKS.filter(b => b.moods.includes(mood)).slice(0, 10).map((b, i) => `
    <div class="flip" style="animation-delay:${i * 60}ms">
      <div class="flip-in" role="button" tabindex="0" data-slug="${esc(b.slug)}" aria-label="${esc(bt(b))} — ${esc(ba(b))}, ${rs(b.p)}">
        <span class="fr"><img src="${esc(coverUrl(b))}" alt="" loading="lazy"></span>
        <span class="bk"><b>${esc(bt(b))}</b><small>${esc(ba(b))}</small><em>${esc(bbl(b))}</em><span>${rs(b.p)} · ${T('వివరాలు →', 'Details →')}</span></span>
      </div>
      <button class="flip-heart" data-wish-h="${b.id}" aria-pressed="${wish.has(b.id)}" aria-label="${T('సేవ్', 'Save')}">${wish.has(b.id) ? '❤️' : '🤍'}</button>
    </div>`).join('');
  $$('#moodGrid .flip-in').forEach(f => {
    f.onclick = () => { if (matchMedia('(hover: none)').matches && !f.classList.contains('on')) { f.classList.add('on'); return; } openBook(BOOKS.find(b => b.slug === f.dataset.slug)); };
    f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBook(BOOKS.find(b => b.slug === f.dataset.slug)); } };
  });
}

let qi = 0;
function renderQuote() {
  const qs = typeof QUOTES !== 'undefined' ? QUOTES : []; if (!qs.length) return;
  const q = qs[qi % qs.length];
  $('#quoteText').textContent = LANG === 'en' ? q[2] : q[0];
  $('#quoteWho').textContent = '— ' + (LANG === 'en' ? q[3] : q[1]);
}

/* ---------- Reading Room ---------- */
let roomCat = '', room = null;
const catLabel = k => { const c = CATS.find(x => x.k === k); return c ? `${c.ic} ${T(c.te, c.en)}` : k; };
const wanted = new Set(store.get('kitiki-readingroom-want', []));
function renderRoomCats() {
  $('#roomCats').innerHTML = [['', T('అన్నీ', 'Everything')], ...CATS.map(c => [c.k, `${c.ic} ${T(c.te, c.en)}`])]
    .map(([k, l]) => `<button class="chip" role="tab" aria-selected="${k === roomCat}" data-k="${k}">${esc(l)}</button>`).join('');
  $$('#roomCats .chip').forEach(c => c.onclick = () => pickCat(c.dataset.k, false));
}
function renderAcc() {
  const list = ITEMS.filter(i => !roomCat || i.cat === roomCat);
  const c = CATS.find(x => x.k === roomCat);
  $('#accGrid').innerHTML = (c ? `<p style="grid-column:1/-1;margin:0;color:var(--muted)">${esc(T(c.d, c.dEn))}</p>` : '') + list.map(i => {
    const cat = CATS.find(x => x.k === i.cat);
    const live = i.status === 'live';
    return `<article class="acc" style="--hue:${i.hue}">
      <div class="art" aria-hidden="true">${i.img ? `<img src="${esc(i.img)}" alt="">` : productImage(i.id) ? `<img src="${productImage(i.id)}" alt="">` : (cat ? cat.ic : '✨')}</div>
      <h3>${esc(T(i.te, i.en))}</h3><div class="craft">${esc(i.craft)}</div>
      <div class="row">${live && i.price ? `<b>${rs(i.price)}</b>` : `<span class="soon">${T('త్వరలో', 'Coming soon')}</span>`}
        ${live && i.link ? `<a class="want" href="${esc(i.link)}">${T('కొనండి', 'Buy')}</a>` : `<button class="want" type="button" data-id="${i.id}" aria-pressed="${wanted.has(i.id)}">${wanted.has(i.id) ? T('✓ కావాలి', '✓ Want it') : T('♡ కావాలి', '♡ Want it')}</button>`}</div></article>`;
  }).join('');
  $$('#accGrid .acc').forEach(a => tilt(a, 10));
  $$('#accGrid .want[data-id]').forEach(b => b.onclick = () => {
    const id = b.dataset.id; wanted.has(id) ? wanted.delete(id) : wanted.add(id); store.set('kitiki-readingroom-want', [...wanted]);
    renderAcc(); renderInterest();
    if (wanted.has(id)) chirp(T('గుర్తుపెట్టుకున్నా! వెయిట్‌లిస్ట్‌లో చేరితే ముందే చెప్తా.', 'Noted! Join the waitlist below and I’ll tell you first.'));
  });
}
function renderInterest() {
  const wantedCats = new Set(ITEMS.filter(i => wanted.has(i.id)).map(i => i.cat));
  $('#interestChips').innerHTML = CATS.map(c => `<button type="button" class="chip" aria-selected="${wantedCats.has(c.k)}" data-k="${c.k}">${c.ic} ${esc(T(c.te, c.en))}</button>`).join('');
  $$('#interestChips .chip').forEach(ch => ch.onclick = () => ch.setAttribute('aria-selected', ch.getAttribute('aria-selected') !== 'true'));
}
function pickCat(k, fromScene) {
  roomCat = roomCat === k && fromScene ? '' : k;
  renderRoomCats(); renderAcc();
  if (room) roomCat ? room.focus(roomCat) : room.reset();
  if (fromScene) $('#roomCats').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
}
function wireWaitlist() {
  $('#waitlist').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, name = f.name.value.trim(), contact = f.contact.value.trim(), msg = $('#waitMsg');
    const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact), okPhone = /^(\+\d{8,15}|[6-9]\d{9})$/.test(contact.replace(/[\s()-]/g, ''));
    if (!name || !(okMail || okPhone)) { msg.className = 'form-msg err'; msg.textContent = T('పేరు, సరైన ఫోన్ లేదా email ఇవ్వండి', 'Please enter your name and a valid phone or email'); return; }
    const cats = $$('#interestChips .chip[aria-selected=true]').map(c => c.dataset.k);
    const list = store.get('kitiki-readingroom-waitlist', []); list.push({ name, contact, cats, items: [...wanted], at: Date.now(), lang: LANG }); store.set('kitiki-readingroom-waitlist', list);
    msg.className = 'form-msg';
    msg.innerHTML = T('🎉 మీరు వెయిట్‌లిస్ట్‌లో ఉన్నారు! ', '🎉 You’re on the list! ') +
      `<a href="https://wa.me/${S.wa}?text=${encodeURIComponent(`Namaskaram Kitiki! Please add me to the Reading Room waitlist. Name: ${name} · Contact: ${contact}${cats.length ? ' · Interested in: ' + cats.join(', ') : ''}`)}" target="_blank" rel="noopener">${T('WhatsApp లో నిర్ధారించండి →', 'Confirm on WhatsApp →')}</a>`;
    f.reset(); chirp(T('చదువు గది తెరిచిన రోజు మీకే మొదట!', 'You’ll be first through the Reading Room door!'));
  });
}

/* ---------- the classic home sections, in 3D ---------- */
const B3 = (b, opt = {}) => book3d(b, { esc, title: bt(b), cover: coverUrl(b), ...opt });
function renderLangs() {
  $('#langCards').innerHTML = [['te', 'అ', T('తెలుగు పుస్తకాలు', 'Telugu books'), T('క్లాసిక్స్, కొత్త గొంతులు, పిల్లల కథలు', 'Classics, new voices, children’s stories'), isTe],
    ['en', 'A', T('ఇంగ్లీష్ పుస్తకాలు', 'English books'), T('తెలుగు క్లాసిక్స్ అనువాదాలు & ఇంగ్లీష్ పుస్తకాలు', 'Translations of Telugu classics & English favourites'), isEn]].map(([k, g, name, sub, fn]) => {
    const list = BOOKS.filter(fn), fan = list.filter(b => b.stock > 0).sort((a, c) => (a.rank || 99) - (c.rank || 99)).slice(0, 3);
    return `<button class="lang-card ${k}" data-lang-f="bl:${k}"><span class="lc-glyph" aria-hidden="true">${g}</span>
      <span class="lc-txt"><small>${T('పుస్తకం భాష', 'Book language')}</small><b>${name}</b><span>${sub}</span><em>${list.length} ${T('పుస్తకాలు', 'books')} →</em></span>
      <span class="lc-fan">${fan.map((b, j) => `<span style="--j:${j}">${B3(b, { w: 92 })}</span>`).join('')}</span></button>`;
  }).join('');
}
function renderTop10() {
  const l = BOOKS.filter(b => b.rank).sort((a, c) => a.rank - c.rank).slice(0, 10);
  $('#ranked').innerHTML = l.map(b => `<div class="rank-item"><span class="rank-n" aria-hidden="true">${b.rank}</span>${B3(b, { w: 128 })}
    <div class="rank-meta"><b>${esc(bt(b))}</b><small>${esc(ba(b))}</small><span>${rs(b.p)}</span></div></div>`).join('');
}
const usedWin = new Set(); let winBooks = {};
function renderWins() {
  const nums = ['౧', '౨', '౩', '౪', '౫', '౬', '౭', '౮'];
  $('#wins').innerHTML = nums.map((n, i) => {
    const b = winBooks[i] && BOOKS.find(x => x.id === winBooks[i]);
    return `<button class="win ${b ? 'open' : ''}" data-win="${i}" aria-label="${b ? esc(bt(b)) : T('కిటికీ ', 'Window ') + (i + 1)}">
      <span class="win-inside">${b ? `<img src="${esc(coverUrl(b))}" alt=""><b>${esc(bt(b))}</b>` : ''}</span>
      <span class="win-shutter l"></span><span class="win-shutter r"></span>
      <span class="win-n" aria-hidden="true">${LANG === 'en' ? i + 1 : n}</span></button>`;
  }).join('');
}
function openWin(i) {
  if (winBooks[i]) return openBook(BOOKS.find(b => b.id === winBooks[i]));
  const avail = BOOKS.filter(b => b.stock > 0); let pool = avail.filter(b => !usedWin.has(b.id));
  if (!pool.length) { usedWin.clear(); pool = avail.length ? avail : BOOKS; }
  const b = pool[Math.floor(Math.random() * pool.length)]; usedWin.add(b.id); winBooks[i] = b.id;
  renderWins(); chirp(T('ఇదిగో: ', 'Here you go: ') + bt(b));
}
let region = 'telangana';
function renderRegions() {
  const rg = typeof REGIONS !== 'undefined' ? REGIONS : [];
  $('#regionTabs').innerHTML = rg.map(r => `<button class="region ${r.k === region ? 'on' : ''}" role="tab" aria-selected="${r.k === region}" data-region="${r.k}" style="--rc:${r.c}">
    <span class="r-ic">${r.ic}</span><b>${esc(T(r.te, r.en))}</b><small>${esc(T(r.d, r.dEn))}</small><em>${esc(T(r.say, r.sayEn))}</em></button>`).join('');
  const l = BOOKS.filter(b => b.reg === region);
  $('#regionRow').innerHTML = l.length ? l.map(b => `<div class="rail-item">${B3(b, { w: 120 })}<b>${esc(bt(b))}</b><small>${esc(ba(b))} · ${rs(b.p)}</small></div>`).join('')
    : `<p class="muted">${T('త్వరలో ఈ ప్రాంతపు పుస్తకాలు వస్తాయి.', 'Books from this region are coming soon.')}</p>`;
}
function renderBundles() {
  const bs = typeof BUNDLES !== 'undefined' ? BUNDLES : [];
  $('#bundleGrid').innerHTML = bs.map((x, i) => {
    const l = x.ids.map(id => BOOKS.find(b => b.id === id)).filter(Boolean); if (!l.length) return '';
    const sum = l.reduce((a, b) => a + b.p, 0);
    return `<article class="bundle glass"><span class="bundle-save">₹${Math.max(0, sum - x.p)}<br><small>${T('ఆదా', 'saved')}</small></span>
      <div class="bundle-fan">${l.map((b, j) => `<span style="--j:${j};--n:${l.length}">${B3(b, { w: 96 })}</span>`).join('')}</div>
      <h3>${esc(T(x.t, x.en))}</h3><p>${esc(T(x.d, x.dEn))}</p>
      <div class="bundle-row"><span class="bundle-price">${rs(x.p)} <s>${rs(sum)}</s></span><button class="btn primary" data-bundle="${i}">${T('+ కట్ట మొత్తం', '+ Add bundle')}</button></div></article>`;
  }).join('');
}
function renderPocket() {
  $('#pocketGrid').innerHTML = [[150, T('జేబు ఖర్చు', 'Pocket money'), '#FFE9A8', '🪙', 'p:0-150'], [300, T('కిడ్డీ బ్యాంక్', 'Piggy bank'), '#CDE9DC', '🐷', 'p:0-300'], [0, T('పెద్ద పుస్తకాలు', 'Big books'), '#F6D3CC', '🐘', 'p:301-']]
    .map(([v, t, c, e, f]) => `<button class="pocket" style="--pc:${c}" data-shelf-f="${f}">
      <span class="coin" aria-hidden="true"><span class="coin-face">${v ? '₹' + v : '₹300+'}</span><span class="coin-face back">${e}</span></span>
      <b>${t}</b><small>${v ? T(`₹${v} లోపు`, `Under ₹${v}`) : T('అసలైన క్లాసిక్స్, పెద్ద సైజులో', 'The real classics, in full size')} · ${BOOKS.filter(b => v ? b.p <= v : b.p > 300).length} ${T('పుస్తకాలు', 'books')}</small></button>`).join('');
}
/* writer badge: Telugu first aksharam, or English initials ("Sri Sri" → "SS") in English mode */
const avOf = (te, en) => (LANG === 'en' && en ? en.split(/[\s.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') : initial(te));
function renderAuthors() {
  const am = 'ముళ్ళపూడి వెంకటరమణ', amb = BOOKS.find(b => b.a === am);
  $('#aotm').innerHTML = `<span class="aotm-av" aria-hidden="true">${avOf(am, amb && amb.ae)}</span>
    <div><span class="eyebrow">${T('ఈ నెల రచయిత', 'Author of the month')}</span>
      <h3>${esc(amb ? ba(amb) : am)}</h3><div class="aotm-yrs">1931 – 2011 · ${T('హాస్యం, సినిమా, జ్ఞాపకాలు', 'Humour, cinema, memoir')}</div>
      <p>${T('బుడుగుని సృష్టించిన వారు, బాపు గారి ప్రాణ స్నేహితుడు. ఆయన వాక్యం చదివితే పెదవుల మీద చిరునవ్వు ఆగదు.', 'The creator of Budugu and Bapu’s lifelong friend. Read one sentence of his and you can’t stop smiling.')}</p>
      <button class="btn primary" data-shelf-f="au:${esc(am)}">${T('ఆయన పుస్తకాలు →', 'His books →')}</button></div>
    <div class="aotm-books">${BOOKS.filter(b => b.a === am).slice(0, 3).map(b => B3(b, { w: 96 })).join('')}</div>`;
  const authors = [...new Set(BOOKS.map(b => b.a))].filter(a => a !== 'సంకలనం').slice(0, 12);
  $('#authorRail').innerHTML = authors.map((a, i) => { const b = BOOKS.find(x => x.a === a);
    return `<button class="author" data-shelf-f="au:${esc(a)}" style="--ac:${AUTHOR_COLORS[i % AUTHOR_COLORS.length]}"><span class="author-av">${esc(avOf(a, b && b.ae))}</span><span class="author-n">${esc(b ? ba(b) : a)}</span></button>`; }).join('');
}
function addBundle(i) {
  const x = BUNDLES[i], l = x.ids.map(id => BOOKS.find(b => b.id === id)).filter(b => b && b.stock > 0);
  l.forEach(b => { cart[b.id] = Math.min(b.stock, (cart[b.id] || 0) + 1); }); saveCart(); badges();
  chirp(T('📚 కట్ట సంచిలో పడింది!', '📚 Bundle in your bag!') + ` (${l.length})`);
}

function renderAll() {
  renderLangs(); renderArches(); renderTop10(); renderShelfFilters(); renderMoods(); renderWins(); renderRegions(); renderBundles(); renderPocket(); renderAuthors();
  renderQuote(); renderRoomCats(); renderAcc(); renderInterest();
  if (shelf) shelf.setBooks(shelfBooks()); else if (!gl) renderShelfFallback();
  room?.relabel(); renderSaved(); if ($('#bagDrawer')?.classList.contains('on')) renderBag(); if (!$('#searchBox').hidden) renderSearch();
  $('#statBooks').textContent = BOOKS.length;
  $('#year').textContent = new Date().getFullYear();
  requestAnimationFrame(railState);
}

/* ---------- boot ---------- */
const gl = webglOK() && !/[?&]nogl\b/.test(location.search);   // ?nogl previews the no-WebGL fallback
let hero = null;

/* ---------- search (mirrors the classic store's matching) ---------- */
const searchText = b => [b.t, b.en, b.a, b.ae, b.pub, b.isbn, b.lang, isEn(b) ? 'english' : 'telugu', ...(b.tags || [])].join(' ').toLowerCase();
let sbAct = -1;
function renderSearch() {
  const v = $('#searchInput').value.trim(), q = v.toLowerCase(), r = $('#searchResults'); sbAct = -1;
  $('#searchInput').placeholder = T('పుస్తకం, రచయిత, ISBN… వెతకండి', 'Search a book, writer, ISBN…');
  if (!q) {
    const trend = [...BOOKS].filter(b => b.rank).sort((a, b) => a.rank - b.rank).slice(0, 6);
    const authors = [...new Set(BOOKS.map(b => b.a))].slice(0, 10);
    const pl = typeof PILLARS !== 'undefined' ? PILLARS : [];
    r.innerHTML = `<h6>📈 ${T('ఇప్పుడు ట్రెండింగ్', 'Trending now')}</h6>
      <div class="sb-trend">${trend.map((b, i) => `<button class="sb-hit" data-sb="${b.id}" role="option"><em>#${i + 1}</em><img src="${esc(coverUrl(b))}" alt=""><span>${esc(bt(b))}</span></button>`).join('')}</div>
      <h6>✍️ ${T('రచయితలు', 'Authors')}</h6>
      <div class="sb-chips">${authors.map(a => { const b = BOOKS.find(x => x.a === a); return `<button data-shelf-f="au:${esc(a)}">${esc(b ? ba(b) : a)}</button>`; }).join('')}</div>
      <h6>🪟 ${T('కిటికీలు', 'Windows')}</h6>
      <div class="sb-chips">${pl.map(p => `<button data-shelf-f="${esc(p.k)}">${p.em} ${esc(T(p.te, p.name))}</button>`).join('')}</div>`;
    return;
  }
  const hits = BOOKS.filter(b => searchText(b).includes(q)).slice(0, 7);
  const all = `<a class="sb-all" href="${esc(storeUrl('/books?q=' + encodeURIComponent(v)))}">${T('స్టోర్‌లో అన్ని ఫలితాలు చూడండి →', 'See all results in the store →')}</a>`;
  r.innerHTML = hits.length
    ? hits.map(b => `<button class="sb-row-hit sb-hit" data-sb="${b.id}" role="option"><img src="${esc(coverUrl(b))}" alt="">
        <span><b>${esc(bt(b))}</b><small>${esc(ba(b))} · ${rs(b.p)}${b.stock <= 0 ? ` · <i class="sb-out">${T('అయిపోయింది', 'Sold out')}</i>` : ''}</small></span></button>`).join('') + all
    : `<p class="sb-none">🦜 ${T(`అయ్యో! "${esc(v)}" దొరకలేదు. "Budugu" లేదా "శ్రీశ్రీ" వెతకండి.`, `Oops! Nothing for "${esc(v)}". Try "Budugu" or "Sri Sri".`)}</p>` + all;
}
function openSearch(on = true) {
  const box = $('#searchBox');
  if (on) {
    box.hidden = false; requestAnimationFrame(() => box.classList.add('on'));
    renderSearch(); setTimeout(() => $('#searchInput').focus(), 30);
  } else {
    box.classList.remove('on'); setTimeout(() => { box.hidden = true; }, 250);
  }
}
function wireSearch() {
  $('#searchBtn').onclick = () => openSearch(true);
  $('#searchClose').onclick = () => { openSearch(false); $('#searchBtn').focus({ preventScroll: true }); };
  $('#searchBox').addEventListener('click', e => {
    if (e.target.id === 'searchBox') return openSearch(false);          // click outside the panel
    const hit = e.target.closest('[data-sb]');
    if (hit) { openSearch(false); openBook(BOOKS.find(b => b.id === Number(hit.dataset.sb))); return; }
    if (e.target.closest('[data-shelf-f]')) openSearch(false);          // the shelf filter itself is applied by wireGlobal
  });
  $('#searchInput').addEventListener('input', renderSearch);
  $('#searchInput').addEventListener('keydown', e => {
    const hits = $$('#searchResults .sb-row-hit');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!hits.length) return;
      sbAct = (sbAct + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      hits.forEach((h, i) => h.classList.toggle('act', i === sbAct)); hits[sbAct].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const pick = hits[Math.max(sbAct, 0)];
      if (pick) pick.click(); else if (e.target.value.trim()) location.href = storeUrl('/books?q=' + encodeURIComponent(e.target.value.trim()));
    }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#searchBox').hidden) { openSearch(false); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && $('#searchBox').hidden && !$('#bookDialog')?.open) { e.preventDefault(); openSearch(true); }
  });
}

/* ‹ › buttons for the sideways rails (a mouse wheel can't scroll them sideways) */
function railState() {
  $$('.rail-btn').forEach(b => {
    const r = document.getElementById(b.dataset.rail); if (!r) return;
    const max = r.scrollWidth - r.clientWidth - 2;
    b.disabled = b.dataset.dir === '-1' ? r.scrollLeft <= 12 : r.scrollLeft >= max - 10;   // snap-scrolling settles a few px off the ends
    b.parentElement.hidden = max <= 0;
  });
}
function wireRails() {
  document.addEventListener('click', e => {
    const b = e.target.closest('.rail-btn'); if (!b) return;
    const r = document.getElementById(b.dataset.rail);
    r.scrollBy({ left: +b.dataset.dir * r.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  ['ranked', 'regionRow'].forEach(id => $('#' + id)?.addEventListener('scroll', railState, { passive: true }));
  addEventListener('resize', railState);
}

function wireGlobal() {
  wireSearch(); wireRails();
  addEventListener('resize', fitNav); document.fonts?.ready.then(fitNav);
  $$('[data-store]').forEach(a => (a.href = storeUrl(a.dataset.store)));
  $('#savedBtn').onclick = () => openSaved(true);
  $('#savedClose').onclick = () => openSaved(false);
  $('#bagLink').onclick = () => openBag(true);
  $('#bagClose').onclick = () => openBag(false);
  $('#scrim').onclick = () => { openSaved(false); openBag(false); };
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('#savedDrawer').classList.contains('on')) openSaved(false); if ($('#bagDrawer').classList.contains('on')) openBag(false); });
  $('#bagDrawer').addEventListener('click', e => {
    const t = e.target.closest('[data-bag-open],[data-bag-inc],[data-bag-dec],[data-bag-rm],[data-bag-close]'); if (!t) return;
    const d = t.dataset;
    if (d.bagOpen) { openBag(false); openBook(BOOKS.find(b => b.id === +d.bagOpen)); }
    else if (d.bagInc) changeQty(+d.bagInc, 1);
    else if (d.bagDec) changeQty(+d.bagDec, -1);
    else if (d.bagRm) { const b = BOOKS.find(x => x.id === +d.bagRm); delete cart[+d.bagRm]; saveCart(); badges(); renderBag(); chirp(T('తీసేశాం: ', 'Removed: ') + bt(b)); }
    else if ('bagClose' in d) openBag(false);
  });
  document.addEventListener('click', e => {
    const w = e.target.closest('[data-wish]'), h = e.target.closest('[data-wish-h]'), x = e.target.closest('[data-wish-x]'), g = e.target.closest('[data-bag]'), o = e.target.closest('#savedList [data-open]');
    const find = id => BOOKS.find(b => b.id === +id);
    if (w) toggleWish(find(w.dataset.wish));
    else if (h) { const b = find(h.dataset.wishH); toggleWish(b); h.textContent = wish.has(b.id) ? '❤️' : '🤍'; h.setAttribute('aria-pressed', wish.has(b.id)); }
    else if (x) toggleWish(find(x.dataset.wishX));
    else if (g) addToBag(find(g.dataset.bag));
    else if (o) { openSaved(false); openBook(find(o.dataset.open)); }
    const b3 = e.target.closest('.b3d[data-open]'), win = e.target.closest('[data-win]'), rg = e.target.closest('[data-region]'), bu = e.target.closest('[data-bundle]');
    const sf = e.target.closest('[data-shelf-f]'), lf = e.target.closest('[data-lang-f]'), pl = e.target.closest('[data-pillar-link]'), sv = e.target.closest('[data-open-saved]');
    if (b3 && !b3.closest('.arch')) openBook(find(b3.dataset.open));
    else if (win) openWin(+win.dataset.win);
    else if (rg) { region = rg.dataset.region; renderRegions(); }
    else if (bu) addBundle(+bu.dataset.bundle);
    else if (sf) showOnShelf(sf.dataset.shelfF);
    else if (lf) showOnShelf(lf.dataset.langF);
    else if (pl) { e.preventDefault(); showOnShelf(pl.dataset.pillarLink); }
    else if (sv) { e.preventDefault(); openSaved(true); }
  });
  document.addEventListener('keydown', e => { const b3 = e.target.closest && e.target.closest('.b3d[data-open]'); if (b3 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openBook(BOOKS.find(b => b.id === +b3.dataset.open)); } });
  const nri = `https://wa.me/${S.wa}?text=${encodeURIComponent('Namaskaram Kitiki! 🌍 I would like to place an NRI / international order. Country: ___ · Books (titles & copies): ___')}`;
  $$('[data-nri]').forEach(a => (a.href = nri));
  $('#lampBtn2').onclick = () => { lantern = !lantern; store.set('kitiki-lantern', lantern); applyLantern(); };
  $('#newsForm').addEventListener('submit', e => {
    e.preventDefault();
    const em = e.target.email.value.trim(), msg = $('#newsMsg');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { msg.className = 'form-msg err'; msg.textContent = T('సరైన email ఇవ్వండి', 'Please enter a valid email'); return; }
    msg.className = 'form-msg';
    msg.innerHTML = T('🎉 దాదాపు అయిపోయింది! ', '🎉 Almost there! ') + `<a href="mailto:${S.email || 'hello@kitiki.in'}?subject=${encodeURIComponent('Kitiki Sunday letter')}&body=${encodeURIComponent('Please add me to the Sunday letter: ' + em)}">${T('email తో నిర్ధారించండి →', 'Confirm by email →')}</a>`;
    e.target.reset();
  });
  badges();
}

async function boot() {
  wireGlobal();
  $('#langBtn').onclick = () => { LANG = LANG === 'en' ? 'te' : 'en'; store.set('kitiki-lang', LANG); applyLang(); };
  $('#lampBtn').onclick = () => { lantern = !lantern; store.set('kitiki-lantern', lantern); applyLantern(); };
  $$('.magnetic').forEach(magnetic);
  wireWaitlist();

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$('.reveal').forEach(el => io.observe(el));

  // nav hides on scroll down, returns on scroll up
  let lastY = scrollY;
  addEventListener('scroll', () => { const y = scrollY; $('#nav').classList.toggle('hide', y > lastY && y > 200); lastY = y; }, { passive: true });

  // loading progress
  let loaded = false;
  const finish = () => { if (loaded) return; loaded = true; $('#loader').classList.add('done'); setTimeout(() => chirp(T('కిటికీ తెరుచుకుంది! కిందికి జరపండి.', 'The window is open! Scroll down.')), 900); };
  manager.onProgress = (_, a, b) => ($('#loadbar').style.width = `${Math.round((a / b) * 100)}%`);
  manager.onLoad = finish;
  setTimeout(finish, 6000);    // never trap readers behind the loader

  if (gl) {
    const [{ createHero }, { createShelf }, { createRoom }, prod] = await Promise.all([import('./hero.js'), import('./shelf.js'), import('./room.js'), import('./products3d.js')]);
    productImage = prod.productImage;
    hero = createHero($('#hero3d'), { books: BOOKS, onBook: openBook, onChilaka: surprise });
    const heroEl = $('#hero3d'), run = $('.hero-run');
    const heroLoop = loopWhileVisible(document.querySelector('.hero'), (t, dt) => {
      const total = innerHeight + run.offsetHeight;
      hero.setProgress(scrollY / total);
      heroEl.style.visibility = scrollY > total + innerHeight * 0.2 ? 'hidden' : '';
      hero.frame(t, dt);
    }, { margin: '200% 0px' });
    applyLantern();

    shelf = createShelf($('#shelf3d'), { onFocus: renderBookCard, onOpen: openBook });
    shelf.setBooks(shelfBooks());
    $('#shelfPrev').onclick = () => shelf.next(-1); $('#shelfNext').onclick = () => shelf.next(1);
    loopWhileVisible($('#shelf3d'), shelf.frame);

    room = createRoom($('#room3d'), { hotspots: HOTS, hotLayer: $('#hotspots'), labels: catLabel, onPick: k => pickCat(k, true) });
    loopWhileVisible($('#room3d'), room.frame);
    heroLoop.renderOnce();
  } else {
    $('#hero3d').hidden = true; $('#heroFallback').hidden = false;
    $('.room-stage').innerHTML = `<img src="assets/kitiki-hero.webp" alt="" style="width:100%;height:100%;object-fit:cover;opacity:.85">`;
    finish();
  }
  applyLang();
  applyLantern();
  if (!reduceMotion) setInterval(() => { qi++; const q = $('#quote'); q.style.opacity = 0; setTimeout(() => { renderQuote(); q.style.opacity = 1; }, 450); }, 7000);
}
boot();

// for the screenshot harness / debugging
window.__kitiki = { openBook, surprise, pickCat: k => pickCat(k, false), openSaved, toggleWish: id => toggleWish(BOOKS.find(b => b.id === id)), storeUrl };
