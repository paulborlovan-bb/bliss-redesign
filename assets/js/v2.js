/* BlissDEPT · direction B · "Scripture" — page logic.
   Needs gsap + ScrollTrigger + SplitText + Lenis (classic scripts) and shop.js before it. */
import { createBadge } from './v2-badge.js';

const B = window.Bliss;
const R = B.reduced;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const isPhone = () => window.matchMedia('(max-width: 760px)').matches;
const canHover = window.matchMedia('(hover: hover)').matches;
const ICON_PLUS = B.icon('plus');

gsap.registerPlugin(ScrollTrigger, SplitText);
// always start at the top on reload: the pinned story and the hero intro expect it
ScrollTrigger.clearScrollMemory('manual');
if (!location.hash) window.scrollTo(0, 0);
if (R) document.documentElement.classList.add('reduced');

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!R) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
function scrollToEl(target) {
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.4 });
  else target.scrollIntoView({ behavior: R ? 'auto' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  if (a.dataset.filterLink) setFilter(a.dataset.filterLink);
  const t = id === '#top' ? document.body : document.querySelector(id);
  if (!t) return;
  e.preventDefault();
  if (id === '#top') { if (lenis) lenis.scrollTo(0, { duration: 1.4 }); else scrollTo({ top: 0, behavior: R ? 'auto' : 'smooth' }); }
  else scrollToEl(t);
});

/* ---------- helpers ---------- */
// Cut the white studio background off a photo and crop to the garment/model.
async function cutCropped(src, w = 1100) {
  const c = await B.cutout(src, w);
  const W = c.width, H = c.height;
  const d = c.getContext('2d').getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (d[(y * W + x) * 4 + 3] > 70) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W, x1 + 5); y1 = Math.min(H, y1 + 5);
  const o = document.createElement('canvas');
  o.width = x1 - x0; o.height = y1 - y0;
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return new Promise((r) => o.toBlob((b) => r({ url: URL.createObjectURL(b), w: o.width, h: o.height }), 'image/png'));
}
const preload = (url) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = () => r(i); i.src = url; });

/* =========================================================
   1 · HERO
   ========================================================= */
const HERO = [
  { handle: 'hell-lost', word: 'Hell Lost', photo: 2, tint: '#C99A2E' },
  { handle: 'pasion-heart', word: 'Passion', photo: 2, tint: '#D9573F' },
  { handle: 'left-the-99', word: 'Left the 99', photo: 2, tint: '#B0282A' },
  { handle: 'talk-to-jesus-t-shirt', word: 'Talk to Jesus', photo: 2, tint: '#8E7F6C' },
].map((h) => ({ ...h, p: B.byHandle(h.handle) }));

const hero = $('#hero');
const words = $$('.hero-word .w', hero);
const heroImg = $('.hero-img', hero);
const railList = $('.rail-list', hero);
const card = $('.hero-card', hero);
const hc = (k) => $(`[data-hc="${k}"]`, card) || $(`[data-hc="${k}"]`, hero);
const sizeSel = {};
let cur = 0;
let busy = false;

const heroCuts = HERO.map((h) => cutCropped(h.p.images[h.photo].src, 1100).catch(() => cutCropped(h.p.images[h.p.packshot].src, 1100)));

function setTint(c) { document.documentElement.style.setProperty('--accent', c); }

function buildWord(text) {
  words.forEach((w) => {
    w.innerHTML = [...text.toUpperCase()].map((ch) => (ch === ' ' ? '<span class="sp"></span>' : `<span class="ch">${ch}</span>`)).join('');
  });
}
function fitWord() {
  const box = words[0];
  const wrap = box.parentElement;
  wrap.style.setProperty('--fs', '100px');
  const w100 = box.getBoundingClientRect().width || 1;
  const target = hero.clientWidth - (isPhone() ? 24 : 48);
  const maxH = (isPhone() ? 0.2 : 0.4) * (isPhone() ? window.innerHeight : hero.clientHeight);
  const fs = Math.min((target / w100) * 100, maxH / 0.9);
  $$('.hero-word', hero).forEach((el) => el.style.setProperty('--fs', `${fs.toFixed(1)}px`));
}

function renderCard(i) {
  const h = HERO[i];
  const p = h.p;
  if (!(p.handle in sizeSel)) sizeSel[p.handle] = B.firstSize(p);
  const sel = sizeSel[p.handle];
  hc('kind').textContent = p.kind;
  hc('fit').textContent = p.fit;
  hc('title').textContent = p.title;
  hc('short').textContent = p.short;
  hc('material').textContent = p.material;
  hc('fitpill').textContent = `${p.fit} fit`;
  hc('idx').textContent = String(i + 1).padStart(2, '0');
  const left = p.sizes.filter((s) => s.available).length;
  hc('stock').textContent = p.soldOut ? 'Sold out in every size' : `${left} of ${p.sizes.length} sizes in stock`;
  hc('sizes').innerHTML = p.sizes.map((s) => `<button class="size" ${s.available ? '' : 'disabled'} aria-pressed="${s.size === sel}" data-sz="${s.size}" aria-label="Size ${s.size}${s.available ? '' : ', sold out'}">${s.size}</button>`).join('');
  hc('price').textContent = B.price(p.price);
  const buy = hc('buy');
  buy.disabled = p.soldOut;
  buy.textContent = p.soldOut ? 'Sold out' : 'Add to bag';
}
card.addEventListener('click', (e) => {
  const p = HERO[cur].p;
  const sz = e.target.closest('[data-sz]');
  if (sz) {
    sizeSel[p.handle] = sz.dataset.sz;
    $$('[data-sz]', card).forEach((b) => b.setAttribute('aria-pressed', b === sz));
    return;
  }
  if (e.target.closest('[data-hc="buy"]')) {
    if (B.cart.add(p.handle, sizeSel[p.handle])) setTimeout(B.openCart, 350);
    return;
  }
  if (e.target.closest('[data-hc="more"]')) B.quickView(p.handle);
});

function buildRail() {
  railList.innerHTML = HERO.map((h, i) => `<button class="rail-thumb" role="tab" style="--c:${h.tint}" aria-selected="${i === cur}" aria-label="${h.p.title}${h.p.soldOut ? ' (sold out)' : ''}" data-i="${i}"><img alt="">${h.p.soldOut ? '<span class="so">Sold out</span>' : ''}</button>`).join('');
  $$('.rail-thumb', railList).forEach(async (b) => {
    const h = HERO[b.dataset.i];
    $('img', b).src = await B.cutoutURL(h.p.images[h.p.packshot].src, 240);
  });
  railList.addEventListener('click', (e) => {
    const b = e.target.closest('.rail-thumb');
    if (b) show(Number(b.dataset.i));
  });
  $$('.rail-arrow', hero).forEach((b) => b.addEventListener('click', () => show((cur + Number(b.dataset.step) + HERO.length) % HERO.length, Number(b.dataset.step))));
  hero.addEventListener('keydown', (e) => {
    if (!e.target.closest('.hero-rail')) return;
    if (['ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); show((cur + 1) % HERO.length, 1); }
    if (['ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); show((cur + HERO.length - 1) % HERO.length, -1); }
  });
}

async function show(i, dirHint) {
  if (busy || i === cur) return;
  busy = true;
  const dir = dirHint || (i > cur ? 1 : -1);
  const h = HERO[i];
  const cut = await heroCuts[i];
  await preload(cut.url);
  cur = i;
  $$('.rail-thumb', railList).forEach((b) => b.setAttribute('aria-selected', Number(b.dataset.i) === i));
  setTint(h.tint);
  const swap = $('.hc-swap', card);
  const oldChars = $$('.ch', hero);
  if (R) {
    buildWord(h.word); fitWord(); renderCard(i); heroImg.src = cut.url;
    busy = false;
    return;
  }
  const tl = gsap.timeline({ onComplete: () => { busy = false; } });
  tl.to(oldChars, { yPercent: -112 * dir, duration: 0.42, ease: 'power3.in', stagger: { each: 0.018, from: dir > 0 ? 'start' : 'end' } }, 0)
    .to(heroImg, { opacity: 0, x: -70 * dir, scale: 0.97, duration: 0.45, ease: 'power2.in' }, 0)
    .to([swap, hc('price')], { opacity: 0, y: -8, duration: 0.25, ease: 'power2.in' }, 0)
    .add(() => {
      buildWord(h.word);
      fitWord();
      renderCard(i);
      heroImg.src = cut.url;
      // new letters exist only now, so animate them here (a function as tween targets is not supported)
      gsap.fromTo($$('.ch', hero), { yPercent: 112 * dir }, { yPercent: 0, duration: 0.8, delay: 0.02, ease: 'power4.out', stagger: { each: 0.028, from: dir > 0 ? 'start' : 'end' } });
    }, 0.46)
    .fromTo(heroImg, { opacity: 0, x: 90 * dir, scale: 1.02 }, { opacity: 1, x: 0, scale: 1, duration: 1, ease: 'expo.out', immediateRender: false }, 0.44)
    .to([swap, hc('price')], { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 0.62);
}

async function initHero() {
  buildRail();
  buildWord(HERO[0].word);
  renderCard(0);
  setTint(HERO[0].tint);
  await document.fonts.ready;
  fitWord();
  const cut = await heroCuts[0];
  await preload(cut.url);
  heroImg.src = cut.url;
  if (R) { gsap.set(heroImg, { opacity: 1 }); return; }
  gsap.timeline({ delay: 0.1 })
    .from($$('.ch', hero), { yPercent: 112, duration: 1.1, ease: 'power4.out', stagger: 0.035 }, 0)
    .fromTo(heroImg, { opacity: 0, y: 80, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 1.4, ease: 'expo.out' }, 0.15)
    .from('.hero-rail', { x: -40, opacity: 0, duration: 1, ease: 'expo.out' }, 0.4)
    .from(card, { x: 40, opacity: 0, duration: 1, ease: 'expo.out' }, 0.45)
    .from('.hero-foot', { opacity: 0, duration: 1 }, 0.7)
    .from('.hdr > *', { y: -20, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06 }, 0.2);

  // Mouse parallax: the giant word, the figure and the glass panels sit on different depths.
  if (canHover) {
    const back = $('.hero-word.back'), front = $('.hero-word.front'), fig = $('.hero-figure');
    const qx = [back, front].map((el) => gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }));
    const qy = [back, front].map((el) => gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }));
    const fx = gsap.quickTo(fig, 'x', { duration: 1.2, ease: 'power3' });
    const fy = gsap.quickTo(fig, 'y', { duration: 1.2, ease: 'power3' });
    const px = [$('.hero-rail'), card].map((el) => gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }));
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      qx.forEach((q) => q(nx * -26)); qy.forEach((q) => q(ny * -14));
      fx(nx * 22); fy(ny * 8);
      px.forEach((q) => q(nx * 8));
    });
    hero.addEventListener('pointerleave', () => { qx.forEach((q) => q(0)); qy.forEach((q) => q(0)); fx(0); fy(0); px.forEach((q) => q(0)); });
  }
  // On scroll the giant word sinks behind and the figure rises a little: depth while leaving.
  gsap.to('.hero-word', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-figure', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
}
window.addEventListener('resize', () => { fitWord(); });

/* =========================================================
   2 · THE OVAL (3D badge journey)
   ========================================================= */
const promise = $('#promise');
const half = B.byHandle('bliss-dept-patch-zip-hoodie');
$('[data-pr="photo"]').src = B.img(half.images[2].src, 1100);
$('[data-pr="thumb"]').src = B.img(half.images[0].src, 140);
$('[data-pr="title"]').textContent = half.title;
$('[data-pr="price"]').textContent = `${B.price(half.price)} · ${half.sizes.filter((s) => s.available).length} sizes left`;
$('[data-pr="quick"]').addEventListener('click', () => B.quickView(half.handle));

/* Badge state lives here (screen pixels), the scroll timeline drives it; the 3D renderer reads it.
   One pin + one master timeline (travel in from the hero, then the pinned story), created in page order. */
const PIN_VH = 3.4;
const st = { x: innerWidth / 2, y: innerHeight / 2, w: 400, rx: 0.25, ry: -0.7, rz: 0.12, opacity: 0, a0: 1, attach: 0, idle: 1 };
const slotY = () => { const s = $('.s1 .pr-static-logo'); return s && s.offsetHeight ? s.offsetTop + s.offsetHeight / 2 : innerHeight * 0.5; };
const K = {
  // phone: centre on the empty slot between "It's not just" and "a logo." (the stage sits at the top of the screen while pinned)
  centre: () => ({ x: innerWidth / 2, y: isPhone() ? slotY() : innerHeight * 0.5, w: Math.min(innerWidth * (isPhone() ? 0.84 : 0.56), 860) }),
  aside: () => ({ x: innerWidth * (isPhone() ? 0.5 : 0.7), y: innerHeight * (isPhone() ? 0.34 : 0.5), w: Math.min(innerWidth * (isPhone() ? 0.7 : 0.36), 560) }),
};
function initBadgeTimeline() {
  if (R) return;
  ScrollTrigger.create({ trigger: promise, start: 'top top', end: () => `+=${innerHeight * PIN_VH}`, pin: $('.pr-stage'), anticipatePin: 1 });

  // travel: from the hero anchor (desktop: visible next to the figure; phone: hidden) to the centre
  const travel = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    .fromTo(st, { a0: 1 }, { a0: 0, duration: 1 }, 0)
    .fromTo(st, { opacity: () => (isPhone() ? 0 : 1) }, { opacity: 1, duration: 0.5, ease: 'none' }, 0)
    .fromTo(st, { rx: 0.25, ry: -0.7, rz: 0.12 }, { rx: 0.18, ry: 0, rz: 0, ease: 'power1.inOut', duration: 1 }, 0)
    .fromTo(st, { x: () => K.centre().x, y: () => K.centre().y, w: () => K.centre().w }, { x: () => K.centre().x, y: () => K.centre().y, w: () => K.centre().w, duration: 1 }, 0);

  // pinned story: spin → aside → land on the patch → melt into the real one
  // hidden start states, set up front (staggered from() inside a nested, time-scaled timeline
  // only pre-hid the first element)
  const hid = { y: 70, opacity: 0, filter: 'blur(8px)' };
  gsap.set('.s2 > *', hid);
  gsap.set('.pr-copy > *', hid);
  gsap.set('.pr-photo', { yPercent: 70, rotate: 6, scale: 0.9, opacity: 0 });
  const show = { y: 0, opacity: 1, filter: 'blur(0px)' };
  const gone = { y: -60, opacity: 0, filter: 'blur(8px)' };
  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
  tl.to(st, { ry: Math.PI * 2, rx: 0.1, duration: 3, ease: 'none' }, 0)
    .to('.s1 > *', { ...gone, stagger: 0.08, duration: 0.8 }, 2.6)
    .to(st, { x: () => K.aside().x, y: () => K.aside().y, w: () => K.aside().w, ry: Math.PI * 2 + 0.55, rx: -0.15, rz: -0.1, duration: 1.4 }, 3)
    .to('.s2 > *', { ...show, stagger: 0.12, duration: 1 }, 3.4)
    .to(st, { ry: Math.PI * 2 + 0.25, rx: 0.05, duration: 1.2 }, 4.4)
    .to('.s2 > *', { ...gone, stagger: 0.08, duration: 0.8 }, 5.6)
    .to('.pr-photo', { yPercent: 0, rotate: 0, scale: 1, opacity: 1, duration: 1.4, ease: 'expo.out' }, 5.8)
    .to('.pr-copy > *', { ...show, stagger: 0.1, duration: 1 }, 6.2)
    .to(st, { attach: 1, ry: Math.PI * 4, rx: 0, rz: 0.28, duration: 1.6, ease: 'power3.inOut' }, 6.2)
    .to(st, { opacity: 0, duration: 0.8, ease: 'power1.in' }, 8.4)
    .to({}, { duration: 0.6 }, 9.2);

  // one scrubbed master: 1 viewport of travel + PIN_VH viewports pinned
  const master = gsap.timeline({
    scrollTrigger: { trigger: promise, start: 'top bottom', end: () => `+=${innerHeight * (1 + PIN_VH)}`, scrub: 0.9, invalidateOnRefresh: true },
  });
  master.add(travel, 0);
  master.add(tl.timeScale(tl.duration() / PIN_VH), 1);
}

let badge = null;
async function initBadge() {
  if (R) return;
  try {
    badge = await createBadge($('.badge-canvas'), { theme: B.theme.get(), st });
  } catch (err) {
    console.warn('3D badge off:', err);
    Object.assign($('.pr-static-logo').style, { display: 'block', visibility: 'visible' });
    return;
  }
  badge.setAnchor($('.hero-badge-anchor'));
  badge.setMarker($('.patch-marker'));
  window.addEventListener('theme:change', (e) => badge.setTheme(e.detail));
  // render only while the hero/oval area is on screen
  // (keeps drawing while the scrub is still catching up, so a fast jump never leaves a stale frame)
  let active = true;
  let lastOp = -1;
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', endTrigger: promise, end: 'bottom top', onToggle: (s) => { active = s.isActive; } });
  gsap.ticker.add((t) => {
    if (active || st.opacity !== lastOp) { lastOp = st.opacity; badge.render(t); }
  });
}

/* =========================================================
   3 · LOOKBOOK (horizontal)
   ========================================================= */
const LOOK = [
  ['roada-duhului-t-shirt', 0], ['cu-cine-stai-la-masa-t-shirt', 4], ['crewneck-99-♥-1', 5, 'wide'],
  ['jesus-saves-t-shirt', 1], ['life-lately-t-shirt', 1], ['bliss-dept-patch-zip-hoodie', 3],
  ['cu-cine-stai-la-masa-t-shirt', 9], ['jesus-saves-t-shirt', 7], ['roada-duhului-t-shirt', 7, 'wide'], ['life-lately-t-shirt', 4],
];
function buildLook() {
  const track = $('.life-track');
  track.insertAdjacentHTML('beforeend', LOOK.map(([h, n, cls], i) => {
    const p = B.byHandle(h);
    return `<figure class="lc ${cls || ''}"><img src="${B.img(p.images[n].src, 900)}" alt="${p.title}, worn" loading="lazy" decoding="async"><span class="lc-no">${String(i + 1).padStart(2, '0')}</span><figcaption class="glass-strong"><div><strong>${p.title}</strong><span>${B.price(p.price)}${p.soldOut ? ' · sold out' : ''}</span></div><button class="icon-btn" data-quick="${p.handle}" aria-label="Quick view ${p.title}">${ICON_PLUS}</button></figcaption></figure>`;
  }).join(''));
}
function initLook() {
  if (R || isPhone()) return;
  const track = $('.life-track');
  const bar = $('.life-progress i');
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  const skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3' });
  let blurV = 0;
  gsap.to(track, {
    x: () => -dist(),
    ease: 'none',
    scrollTrigger: {
      trigger: '.life', pin: '.life-pin', start: 'top top', end: () => `+=${dist()}`, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: (self) => {
        const v = self.getVelocity();
        skew(gsap.utils.clamp(-9, 9, v / -260));
        blurV = Math.min(3, Math.abs(v) / 900);
        track.style.setProperty('--mb', `${blurV.toFixed(2)}px`);
        bar.style.transform = `scaleX(${self.progress})`;
      },
      onToggle: (self) => { if (!self.isActive) { skew(0); track.style.setProperty('--mb', '0px'); } },
    },
  });
  // ease the blur back to 0 when the scroll stops
  gsap.ticker.add(() => {
    if (blurV > 0.01) { blurV *= 0.9; track.style.setProperty('--mb', `${blurV.toFixed(2)}px`); }
    else if (blurV) { blurV = 0; track.style.setProperty('--mb', '0px'); skew(0); }
  });
}

/* =========================================================
   4 · SHOP GRID
   ========================================================= */
let filter = 'all';
let query = '';
function buildGrid() {
  const grid = $('[data-grid]');
  const order = ['hell-lost', 'pasion-heart', 'bliss-dept-patch-zip-hoodie', 'crewneck-99-♥-1', 'cu-cine-stai-la-masa-t-shirt', 'jesus-saves-t-shirt', 'life-lately-t-shirt', 'roada-duhului-t-shirt', 'left-the-99', 'talk-to-jesus-t-shirt'];
  const list = order.map(B.byHandle).filter(Boolean);
  grid.innerHTML = list.map((p) => {
    const cut = p.packshot != null;
    const a = cut ? '' : B.img(p.images[0].src, 700);
    const b = B.img(p.images[cut ? p.model : 1].src, 700);
    const first = B.firstSize(p);
    return `<article class="pc ${p.soldOut ? 'soldout' : ''}" data-kind="${p.kind}" data-name="${p.title.toLowerCase()}">
      <div class="pc-mw">
        <button class="pc-media ${cut ? 'cut' : ''}" style="--c:${p.accent}" data-quick="${p.handle}" aria-label="Quick view ${p.title}">
          <img class="a" ${cut ? `data-cut="${p.handle}"` : `src="${a}"`} alt="${p.title}" loading="lazy" decoding="async">
          <img class="b" src="${b}" alt="" loading="lazy" decoding="async">
          ${p.soldOut ? '<span class="pc-tag glass-strong">Sold out</span>' : ''}
        </button>
        <button class="icon-btn pc-add" ${p.soldOut ? 'disabled' : `data-add="${p.handle}" data-size="${first}"`} aria-label="${p.soldOut ? `${p.title} is sold out` : `Add ${p.title}, size ${first}`}">${ICON_PLUS}</button>
      </div>
      <div class="pc-info"><div><h3>${p.title}</h3><span class="sub">${p.kind} · ${p.fit}</span></div><div class="pc-price">${B.price(p.price)}</div></div>
    </article>`;
  }).join('');
  $$('img[data-cut]', grid).forEach(async (im) => {
    const p = B.byHandle(im.dataset.cut);
    im.src = await B.cutoutURL(p.images[p.packshot].src, 700);
  });
  $('[data-shop-count]').textContent = `${list.length} pieces`;
}
function applyFilter(animate = true) {
  const cards = $$('.pc');
  const shown = [];
  cards.forEach((c) => {
    const ok = (filter === 'all' || c.dataset.kind === filter) && (!query || c.dataset.name.includes(query));
    c.hidden = !ok;
    if (ok) shown.push(c);
  });
  $('[data-empty]').hidden = shown.length > 0;
  $$('.filters [data-filter]').forEach((b) => b.setAttribute('aria-selected', b.dataset.filter === filter));
  if (animate && !R) gsap.fromTo(shown, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.04, overwrite: true });
  ScrollTrigger.refresh();
}
function setFilter(f) { filter = f; applyFilter(); if (navSection === '#shop') markNav(shopNavIdx()); }
// header pill: in the shop it follows the filter (Hoodies / Tees), elsewhere the section
let navSection = '#hero';
const shopNavIdx = () => (filter === 'Hoodie' ? 1 : filter === 'T-Shirt' ? 2 : -1);
function markNav(n) { $$('.hdr-nav a').forEach((a, i) => a.setAttribute('aria-current', i === n)); }
$('.filters').addEventListener('click', (e) => { const b = e.target.closest('[data-filter]'); if (b) setFilter(b.dataset.filter); });
$('[data-search-input]').addEventListener('input', (e) => { query = e.target.value.trim().toLowerCase(); applyFilter(false); });
$('[data-search]').addEventListener('click', () => { scrollToEl($('#shop')); setTimeout(() => $('[data-search-input]').focus({ preventScroll: true }), lenis ? 1300 : 300); });

/* =========================================================
   5 · WORD + reveals + footer
   ========================================================= */
function initReveals() {
  if (R) return;
  $$('[data-reveal]').forEach((el) => {
    gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  gsap.from('.pc', { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '[data-grid]', start: 'top 85%', once: true } });
  const q = $('[data-split]');
  const split = SplitText.create(q, { type: 'lines', mask: 'lines', linesClass: 'wl', autoSplit: true,
    onSplit: (self) => gsap.from(self.lines, { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: q, start: 'top 80%', once: true } }) });
  gsap.fromTo('.word-ring', { scale: 0.7, rotate: -8, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.word', start: 'top bottom', end: 'center center', scrub: true } });
  // header: the nav pill follows the section you are in
  [['#hero', () => 0], ['#life', () => 3], ['#shop', shopNavIdx], ['#word', () => 4]].forEach(([sel, n]) => {
    ScrollTrigger.create({ trigger: sel, start: 'top 45%', end: 'bottom 45%', onToggle: (s) => { if (s.isActive) { navSection = sel; markNav(n()); } } });
  });
  return split;
}
$('[data-join]').addEventListener('submit', (e) => {
  e.preventDefault();
  B.toast('Prototype: the drop list form is not connected yet');
  e.target.reset();
});

/* ---------- go ---------- */
buildLook();
buildGrid();
initHero().then(() => ScrollTrigger.refresh());
initBadgeTimeline();
initLook();
initReveals();
initBadge();
window.addEventListener('load', () => {
  if (!location.hash) { window.scrollTo(0, 0); if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); }
  ScrollTrigger.refresh();
});
