/* Direction A · Halo — page logic. Needs gsap, ScrollTrigger, SplitText, Lenis, Bliss (shop.js). */
import { createStage } from './v1-gl.js';

const B = window.Bliss;
const { gsap, ScrollTrigger, SplitText } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);
const RM = B.reduced;
const html = document.documentElement;
if (RM) html.classList.add('rm');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isPhone = () => innerWidth <= 860;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- content ---------- */
const HERO = ['hell-lost', 'pasion-heart', 'left-the-99', 'talk-to-jesus-t-shirt'].map(B.byHandle);
const WORD = { 'hell-lost': 'Hell Lost', 'pasion-heart': 'Passion', 'left-the-99': 'Left the 99', 'talk-to-jesus-t-shirt': 'Talk to Jesus' };
// Callouts: wording taken from each product's own description on bliss-dept.com.
const FACTS = {
  'hell-lost': [['500', 'gsm heavyweight brushed cotton'], ['Dyed', 'Garment dyed and pre-shrunk'], ['Print', 'Hell Lost print, chest placement'], ['Fit', 'Signature oversized fit that falls wide']],
  'pasion-heart': [['500', 'gsm heavyweight brushed cotton'], ['Dyed', 'Garment dyed and pre-shrunk'], ['Print', 'Passion print on the back, embroidered chest logo'], ['Fit', 'Signature oversized fit that falls wide']],
  'left-the-99': [['300', 'gsm heavyweight cotton'], ['Dyed', 'Garment dyed and pre-shrunk'], ['Print', 'Screen print on the back, embroidered chest logo'], ['Fit', 'Signature oversized fit']],
  'talk-to-jesus-t-shirt': [['300', 'gsm heavyweight cotton'], ['Dyed', 'Garment dyed and pre-shrunk'], ['Print', 'Screen print on the back, embroidered chest logo'], ['Fit', 'Signature oversized fit']],
};
const LEAD = {
  Hoodie: 'Heavy, soft and built to be worn for years. Scroll to see it up close.',
  'T-Shirt': 'Heavyweight cotton that keeps its shape. Scroll to see it up close.',
};
// Points on the garment (fraction of the product box) where the callout lines start.
const POINTS = [[0.5, 0.2], [0.5, 0.42], [0.8, 0.58], [0.46, 0.83]];

let cur = 0;
let size = B.firstSize(HERO[0]);
let userTouched = false;

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!RM && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
function scrollToY(y, dur = 1.3) {
  if (lenis) lenis.scrollTo(y, { duration: dur });
  else window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
}
function scrollToEl(el) { scrollToY(el.getBoundingClientRect().top + window.scrollY); }

/* ---------- ink colour on the stage ---------- */
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function applyInk() {
  const p = HERO[cur];
  const dark = B.theme.get() === 'dark';
  const L = lum(p.accent);
  const light = dark || L < 0.18;
  html.style.setProperty('--ink', light ? '#F5F1EB' : '#151212');
  html.style.setProperty('--ink-soft', light ? 'rgba(245,241,235,.72)' : 'rgba(21,18,18,.64)');
  const word = $('[data-word]');
  if (!dark) word.style.color = L > 0.5 ? 'rgba(21,18,18,.07)' : 'rgba(255,255,255,.5)';
  else word.style.color = '';
}

/* ---------- 3D stage ---------- */
const anchorA = $('[data-anchor-hero]');
const anchorB = $('[data-anchor-turn]');
let stage = null;
try {
  stage = createStage({
    canvas: $('.gl'),
    products: HERO,
    getAnchors: () => ({ a: anchorA.getBoundingClientRect(), b: anchorB.getBoundingClientRect() }),
    theme: B.theme.get(),
  });
  gsap.ticker.add(stage.frame);
} catch (err) {
  // No WebGL: show the cut-out photo as a plain image in both places.
  console.warn('WebGL off, using images', err);
  const add = async (el) => {
    const p = HERO[cur];
    const im = new Image();
    im.alt = '';
    im.style.cssText = 'width:100%;height:100%;object-fit:contain;position:relative;z-index:2';
    im.src = await B.cutoutURL(p.images[p.packshot].src, 900);
    el.replaceChildren(im);
  };
  add(anchorA); add(anchorB);
  stage = { st: {}, show: () => { add(anchorA); add(anchorB); }, setTheme() {}, setAccent() {} };
}

/* ---------- hero UI ---------- */
const railEl = $('[data-rail]');
const C = 2 * Math.PI * 34;
HERO.forEach((p, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', `${p.title}${p.soldOut ? ' (sold out)' : ''}`);
  b.setAttribute('aria-current', i === 0);
  b.innerHTML = `<img alt=""><svg class="ring" viewBox="0 0 76 76"><circle cx="38" cy="38" r="34" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>${p.soldOut ? '<span class="so">Sold out</span>' : ''}`;
  B.cutoutURL(p.images[p.packshot].src, 320).then((u) => { b.querySelector('img').src = u; });
  b.addEventListener('click', () => { stopAuto(); select(i); });
  railEl.appendChild(b);
});

function splitWords(el, text) {
  el.innerHTML = text.split(' ').map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
  return $$('.w > span', el);
}
function splitChars(el, text) {
  el.innerHTML = [...text].map((c) => `<span class="ch">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  return $$('.ch', el);
}

function renderSizes(p) {
  const wrap = $('[data-sizes]');
  if (!p.sizes.find((s) => s.size === size && s.available)) size = B.firstSize(p);
  wrap.innerHTML = p.sizes.map((s) => `<button class="size" type="button" ${s.available ? '' : 'disabled'} aria-pressed="${s.size === size}" data-sz="${s.size}" aria-label="Size ${s.size}${s.available ? '' : ', sold out'}">${s.size}</button>`).join('');
  const add = $('[data-buyadd]');
  add.classList.toggle('btn-red', !p.soldOut);
  add.textContent = p.soldOut ? 'Sold out · tell me when it’s back' : `Add to bag · ${B.price(p.price)}`;
  const tf = $('[data-tf-add]');
  tf.classList.toggle('btn-red', !p.soldOut);
  tf.textContent = p.soldOut ? 'Sold out · notify me' : (size ? `Add · size ${size}` : 'Add to bag');
}
$('[data-sizes]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-sz]');
  if (!b || b.disabled) return;
  stopAuto();
  size = b.dataset.sz;
  $$('[data-sz]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  const tf = $('[data-tf-add]');
  if (!HERO[cur].soldOut) tf.textContent = `Add · size ${size}`;
});
function addCurrent() {
  stopAuto();
  const p = HERO[cur];
  if (p.soldOut) { B.toast(`We’ll tell you when ${p.title} is back. (Prototype: nothing was sent.)`); return; }
  if (B.cart.add(p.handle, size)) setTimeout(() => B.openCart(), 350);
}
$('[data-buyadd]').addEventListener('click', addCurrent);
$('[data-tf-add]').addEventListener('click', addCurrent);
$('[data-hero-quick]').addEventListener('click', () => { stopAuto(); B.quickView(HERO[cur].handle); });

function fillCopy(p) {
  $('[data-kind]').textContent = p.kind;
  $('[data-short]').textContent = p.short;
  $('[data-price]').textContent = B.price(p.price);
  const st = $('[data-stock]');
  const avail = p.sizes.filter((s) => s.available).length;
  st.textContent = p.soldOut ? 'Sold out' : avail === p.sizes.length ? `All ${avail} sizes in stock` : `${avail} of ${p.sizes.length} sizes in stock`;
  st.classList.toggle('out', p.soldOut);
  $('[data-buyname]').textContent = p.title;
  $('[data-buyprice]').textContent = B.price(p.price);
  $('[data-buymeta]').textContent = `${p.material} · oversized fit`;
  const im = $('[data-buyimg]');
  im.src = B.img(p.images[p.model].src, 600);
  im.alt = `${p.title} worn`;
  $('[data-tf-name]').textContent = p.title;
  $('[data-tf-price]').textContent = p.soldOut ? 'Sold out' : B.price(p.price);
  $('[data-turn-lead]').textContent = LEAD[p.kind] || LEAD.Hoodie;
  renderSizes(p);
}

function swapCopy(p, instant) {
  const title = $('[data-title]');
  const word = $('[data-word]');
  if (instant || RM) {
    splitWords(title, p.title);
    splitChars(word, WORD[p.handle]);
    fillCopy(p);
    return;
  }
  const old = $$('.w > span', title);
  const oldCh = $$('.ch', word);
  const tl = gsap.timeline();
  tl.to(old, { yPercent: -110, duration: 0.35, ease: 'power3.in', stagger: 0.03 }, 0)
    .to(oldCh, { yPercent: -30, opacity: 0, duration: 0.3, ease: 'power2.in', stagger: 0.015 }, 0)
    .to(['[data-short]', '.hero-price', '.buy-top', '[data-buyimg]'], { opacity: 0, y: -6, duration: 0.25 }, 0)
    .add(() => {
      const ws = splitWords(title, p.title);
      const cs = splitChars(word, WORD[p.handle]);
      fillCopy(p);
      gsap.fromTo(ws, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'power4.out', stagger: 0.06 });
      gsap.fromTo(cs, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.025 });
      gsap.to(['[data-short]', '.hero-price', '.buy-top', '[data-buyimg]'], { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 });
    });
}

function select(i, { instant = false } = {}) {
  if (i === cur && !instant) return;
  cur = i;
  const p = HERO[i];
  gsap.to(html, { '--a1': p.accent, '--a2': p.accent2, duration: instant ? 0 : 1.3, ease: 'power2.inOut' });
  applyInk();
  stage.show(i, { instant });
  stage.setAccent(p.accent);
  swapCopy(p, instant);
  $$('button', railEl).forEach((b, n) => b.setAttribute('aria-current', n === i));
  setFacts(p);
  if (!userTouched) startAuto();
}

/* auto-advance with a progress ring on the active thumbnail */
let autoTween = null;
function startAuto() {
  autoTween?.kill();
  $$('.ring circle', railEl).forEach((c) => gsap.set(c, { strokeDashoffset: C }));
  if (RM || userTouched) return;
  const ring = $$('.ring circle', railEl)[cur];
  autoTween = gsap.fromTo(ring, { strokeDashoffset: C }, {
    strokeDashoffset: 0, duration: 6, ease: 'none',
    onComplete: () => select((cur + 1) % HERO.length),
  });
}
function stopAuto() {
  if (userTouched) return;
  userTouched = true;
  autoTween?.kill();
  $$('.ring circle', railEl).forEach((c) => gsap.to(c, { strokeDashoffset: C, duration: 0.4 }));
}
$('.buy-card').addEventListener('pointerdown', stopAuto);
ScrollTrigger.create({
  trigger: '.hero', start: 'top top', end: 'bottom 30%',
  onLeave: () => autoTween?.pause(), onEnterBack: () => autoTween?.resume(),
});

/* ---------- turn it around ---------- */
const calloutWrap = $('[data-callouts]');
const linesSvg = $('[data-lines]');
calloutWrap.innerHTML = [0, 1, 2, 3].map((n) => `<li class="callout glass" data-c="${n}"><b></b><span></span></li>`).join('');
linesSvg.innerHTML = [0, 1, 2, 3].map(() => '<path/><circle class="halo-dot" r="9"/><circle r="3.5"/>').join('');
const callouts = $$('.callout', calloutWrap);
const paths = $$('path', linesSvg);
const dots = $$('circle:not(.halo-dot)', linesSvg);
const halos = $$('circle.halo-dot', linesSvg);

function setFacts(p) {
  const f = FACTS[p.handle];
  callouts.forEach((c, n) => {
    c.querySelector('b').textContent = f[n][0];
    c.querySelector('span').textContent = f[n][1];
  });
  requestAnimationFrame(layoutCallouts);
}

function layoutCallouts() {
  const pin = $('.turn-pin').getBoundingClientRect();
  const a = anchorB.getBoundingClientRect();
  const ax = a.left - pin.left, ay = a.top - pin.top;
  const w = a.width, h = a.height;
  if (isPhone()) {
    const colW = (innerWidth - 32) / 2;
    const top = ay + h + 6;
    callouts.forEach((c, n) => {
      c.style.width = `${colW}px`;
      c.style.maxWidth = `${colW}px`;
      c.style.transform = `translate(${12 + (n % 2) * (colW + 8)}px, ${top + Math.floor(n / 2) * 52}px)`;
    });
    return;
  }
  const gap = Math.max(40, innerWidth * 0.05);
  callouts.forEach((c, n) => {
    c.style.width = '';
    c.style.maxWidth = '';
    const cw = c.offsetWidth, ch = c.offsetHeight;
    const x = Math.min(ax + w + gap - (n === 2 ? 0 : 30), innerWidth - cw - 28);
    const y = ay + h * (0.14 + n * 0.22) - ch / 2;
    c.style.transform = `translate(${x}px, ${y}px)`;
    const px = ax + w * POINTS[n][0], py = ay + h * POINTS[n][1];
    const ex = x - 6, ey = y + ch / 2;
    const elbow = ex - 36;
    paths[n].setAttribute('d', `M${px} ${py} L${elbow} ${ey} L${ex} ${ey}`);
    dots[n].setAttribute('cx', px); dots[n].setAttribute('cy', py);
    halos[n].setAttribute('cx', px); halos[n].setAttribute('cy', py);
    const len = paths[n].getTotalLength();
    paths[n].style.strokeDasharray = len;
    if (RM) paths[n].style.strokeDashoffset = 0;
    else if (!paths[n].dataset.init) { paths[n].style.strokeDashoffset = len; }
    paths[n].dataset.len = len;
  });
}

if (!RM) {
  // product glides from the hero stage into this section
  ScrollTrigger.create({
    trigger: '.turn', start: 'top bottom', end: 'top top',
    onUpdate: (s) => { stage.st.mix = s.progress; },
    onLeaveBack: () => { stage.st.mix = 0; },
  });
  // pinned part: the product swings, callouts and lines appear one by one
  const reveal = { p: 0 };
  ScrollTrigger.create({
    trigger: '.turn', start: 'top top', end: 'bottom bottom', scrub: 0.5,
    onUpdate: (s) => {
      const p = s.progress;
      stage.st.sway = Math.sin(p * Math.PI * 2) * 0.42;
      stage.st.boost = 1 + Math.sin(p * Math.PI) * 0.08;
      reveal.p = p;
      let shown = 0;
      callouts.forEach((c, n) => {
        const t = clamp((p - (0.08 + n * 0.17)) / 0.1, 0, 1);
        if (t > 0.5) shown = n + 1;
        if (!isPhone()) {
          const len = Number(paths[n].dataset.len || 0);
          paths[n].dataset.init = '1';
          paths[n].style.strokeDashoffset = len * (1 - clamp(t * 1.6, 0, 1));
          dots[n].style.opacity = t > 0 ? 1 : 0;
          halos[n].style.opacity = t > 0 ? 0.5 : 0;
        }
        const ct = clamp((t - 0.35) / 0.65, 0, 1);
        c.style.opacity = ct;
        c.style.translate = `${(1 - ct) * 18}px 0`;
      });
      $('[data-turn-step]').textContent = String(Math.max(1, shown)).padStart(2, '0');
      const ft = clamp((p - 0.78) / 0.1, 0, 1);
      const foot = $('[data-turn-foot]');
      foot.style.opacity = ft;
      foot.style.pointerEvents = ft > 0.5 ? 'auto' : 'none';
      foot.style.translate = `0 ${(1 - ft) * 16}px`;
    },
  });
  // start state
  callouts.forEach((c) => { c.style.opacity = 0; });
  $('[data-turn-foot]').style.opacity = 0;
  $$('circle', linesSvg).forEach((c) => { c.style.opacity = 0; });
} else {
  // reduced motion: no glide; the product simply sits in whichever section holds the middle of the screen
  stage.st.mix = 0;
  ScrollTrigger.create({
    trigger: '.turn', start: 'top center', end: 'bottom center',
    onToggle: (s) => { stage.st.mix = s.isActive ? 1 : 0; },
  });
}

/* ---------- collection arc ---------- */
const arcEl = $('[data-arc]');
const orbEl = $('.orb');
const colEl = $('.collection');
let filter = 'all';
let items = [];
const ARC = { pos: 0, target: 0 };
let arcST = null;
let geo = { cx: 0, cy: 0, R: 800, step: 0.35 };

function cardHTML(p) {
  const cut = p.packshot != null;
  return `<button class="arc-card${cut ? ' cut' : ''}" type="button" data-handle="${p.handle}" aria-label="${p.title}, ${p.soldOut ? 'sold out' : B.price(p.price)}">
    <img alt="" ${cut ? '' : `src="${B.img(p.images[0].src, 520)}"`} draggable="false">${p.soldOut ? '<span class="so">Sold out</span>' : ''}<span class="pr">${B.price(p.price)}</span></button>`;
}
function buildArc() {
  items = B.products.filter((p) => filter === 'all' || p.kind === filter);
  arcEl.innerHTML = items.map(cardHTML).join('');
  $$('.arc-card', arcEl).forEach((el) => {
    const p = B.byHandle(el.dataset.handle);
    if (p.packshot != null) B.cutoutURL(p.images[p.packshot].src, 520).then((u) => { el.querySelector('img').src = u; });
  });
  measureArc();
}
function measureArc() {
  const pin = $('.col-pin').getBoundingClientRect();
  const o = orbEl.getBoundingClientRect();
  geo.cx = o.left - pin.left + o.width / 2;
  geo.cy = o.top - pin.top + o.height / 2;
  const H = $('.col-pin').clientHeight;
  geo.R = geo.cy - H * (isPhone() ? 0.47 : 0.535);
  const card = $('.arc-card', arcEl);
  const cw = card ? card.offsetWidth : 230;
  geo.step = (cw * (isPhone() ? 1.08 : 1.16)) / geo.R;
  layoutArc(true);
}
let lastActive = -1;
function layoutArc(force) {
  const cards = arcEl.children;
  for (let i = 0; i < cards.length; i++) {
    const d = i - ARC.pos;
    const ad = Math.abs(d);
    const th = d * geo.step;
    const x = geo.cx + geo.R * Math.sin(th);
    const y = geo.cy - geo.R * Math.cos(th);
    const s = 1 + 0.2 * Math.max(0, 1 - ad);
    const el = cards[i];
    el.style.transform = `translate(${x}px, ${y}px) rotate(${th}rad) scale(${s})`;
    el.style.opacity = clamp(1.25 - Math.max(0, ad - 2.2) * 0.55, 0, 1);
    el.style.zIndex = String(100 - Math.round(ad * 10));
    el.classList.toggle('active', ad < 0.5);
    el.tabIndex = ad < 3 ? 0 : -1;
  }
  const a = clamp(Math.round(ARC.pos), 0, items.length - 1);
  if (a !== lastActive || force) { lastActive = a; setLabel(items[a]); }
}
function setLabel(p) {
  if (!p) return;
  $('[data-al-kind]').textContent = `${String(lastActive + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')} · ${p.kind}`;
  $('[data-al-title]').textContent = p.title;
  $('[data-al-price]').textContent = p.soldOut ? 'Sold out' : B.price(p.price);
  $('[data-al-plus]').dataset.quick = p.handle;
  if (!RM) gsap.fromTo('[data-arc-label] > *', { y: 10, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.04, overwrite: true });
}
gsap.ticker.add(() => {
  const d = ARC.target - ARC.pos;
  if (Math.abs(d) < 0.0005) return;
  ARC.pos += d * (RM ? 1 : 0.14);
  layoutArc();
});

function rangePx() { return arcST ? arcST.end - arcST.start : 0; }
function goTo(idx) {
  idx = clamp(idx, 0, items.length - 1);
  if (arcST && items.length > 1) {
    const inside = scrollY >= arcST.start - 2 && scrollY <= arcST.end + 2;
    const y = arcST.start + (idx / (items.length - 1)) * rangePx();
    scrollToY(y, inside ? 0.9 : 1.4);
  } else {
    ARC.target = idx;
  }
}
if (!RM) {
  arcST = ScrollTrigger.create({
    trigger: colEl, start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { ARC.target = s.progress * Math.max(0, items.length - 1); },
  });
  // gentle snap to the nearest piece once scrolling stops inside the arc
  ScrollTrigger.addEventListener('scrollEnd', () => {
    if (!arcST || drag || items.length < 2) return;
    const y = scrollY;
    if (y <= arcST.start + 2 || y >= arcST.end - 2) return;
    const idx = Math.round(((y - arcST.start) / rangePx()) * (items.length - 1));
    const ty = arcST.start + (idx / (items.length - 1)) * rangePx();
    if (Math.abs(ty - y) > 3) scrollToY(ty, 0.6);
  });
}
$('[data-arc-prev]').addEventListener('click', () => goTo(Math.round(ARC.target) - 1));
$('[data-arc-next]').addEventListener('click', () => goTo(Math.round(ARC.target) + 1));

// drag the arc sideways
let drag = null;
arcEl.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, startTarget: ARC.target, startY: scrollY, moved: false, id: e.pointerId };
});
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) { drag.moved = true; arcEl.classList.add('dragging'); try { arcEl.setPointerCapture(drag.id); } catch (_) {} }
  const dPos = -dx / (geo.step * geo.R);
  if (arcST && items.length > 1) {
    const y = clamp(drag.startY + (dPos / (items.length - 1)) * rangePx(), arcST.start, arcST.end);
    if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
  } else {
    ARC.target = clamp(drag.startTarget + dPos, 0, items.length - 1);
  }
});
window.addEventListener('pointerup', () => {
  if (!drag) return;
  const moved = drag.moved;
  arcEl.classList.remove('dragging');
  drag = null;
  if (moved) {
    arcEl.dataset.justDragged = '1';
    setTimeout(() => { delete arcEl.dataset.justDragged; }, 60);
    if (!arcST) ARC.target = Math.round(ARC.target);
  }
});
arcEl.addEventListener('click', (e) => {
  const card = e.target.closest('.arc-card');
  if (!card || arcEl.dataset.justDragged) return;
  const i = items.findIndex((p) => p.handle === card.dataset.handle);
  if (Math.abs(i - ARC.target) > 0.5) goTo(i);
  else B.quickView(card.dataset.handle);
});

// filters
const filtersEl = $('[data-filters]');
function moveFilterPill() {
  const on = $('[aria-selected="true"]', filtersEl);
  const pill = $('.filter-pill', filtersEl);
  pill.style.width = `${on.offsetWidth}px`;
  pill.style.transform = `translateX(${on.offsetLeft}px)`;
}
function setFilter(f, { scroll = false } = {}) {
  filter = f;
  $$('[data-filter]', filtersEl).forEach((b) => b.setAttribute('aria-selected', b.dataset.filter === f));
  moveFilterPill();
  buildArc();
  ARC.target = arcST ? arcST.progress * Math.max(0, items.length - 1) : 0;
  ARC.pos = ARC.target;
  lastActive = -1;
  layoutArc(true);
  if (!RM) gsap.fromTo(arcEl, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
  if (scroll) scrollToY(colEl.getBoundingClientRect().top + scrollY);
  updateNav();
}
filtersEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-filter]');
  if (b) setFilter(b.dataset.filter);
});

/* ---------- header: nav pill, links, menu, search ---------- */
const nav = $('[data-nav]');
const pill = $('.nav-pill', nav);
let activeKey = 'top';
function linkFor(key) { return $(`[data-nav-link="${key}"]`, nav); }
function movePill(link) {
  $$('a', nav).forEach((a) => a.classList.toggle('on', a === link));
  if (!link) { pill.style.opacity = 0; return; }
  pill.style.opacity = 1;
  pill.style.width = `${link.offsetWidth}px`;
  pill.style.transform = `translateX(${link.offsetLeft - 5}px)`;
}
function updateNav() {
  let key = activeKey;
  if (key === 'collection') key = filter === 'all' ? null : filter;
  movePill(key ? linkFor(key) : null);
}
nav.addEventListener('mouseover', (e) => { const a = e.target.closest('a'); if (a) movePill(a); });
nav.addEventListener('mouseleave', updateNav);
[['.hero', 'top'], ['.turn', 'top'], ['.collection', 'collection'], ['.story', 'story'], ['.news', 'drop']].forEach(([sel, key]) => {
  ScrollTrigger.create({ trigger: sel, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive) { activeKey = key; updateNav(); } } });
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  if (id === '#') return;
  e.preventDefault();
  $('[data-menu]').classList.remove('open');
  $('[data-menu-btn]').setAttribute('aria-expanded', 'false');
  if (a.dataset.filterLink) { setFilter(a.dataset.filterLink, { scroll: true }); return; }
  const t = $(id);
  if (t) scrollToY(id === '#top' ? 0 : t.getBoundingClientRect().top + scrollY);
});
$('[data-menu-btn]').addEventListener('click', (e) => {
  const m = $('[data-menu]');
  const open = !m.classList.contains('open');
  m.classList.toggle('open', open);
  e.currentTarget.setAttribute('aria-expanded', open);
});

const search = $('[data-search]');
const sInput = $('[data-search-input]');
const sList = $('[data-search-list]');
function renderSearch() {
  const q = sInput.value.trim().toLowerCase();
  const res = B.products.filter((p) => !q || `${p.title} ${p.kind}`.toLowerCase().includes(q));
  sList.innerHTML = res.length ? res.map((p) => `<button type="button" data-quick="${p.handle}"><img src="${B.img(p.images[0].src, 120)}" alt=""><span>${p.title}</span><small>${p.soldOut ? 'Sold out' : B.price(p.price)}</small></button>`).join('') : '<div class="search-empty">Nothing found. Try “hoodie” or “tee”.</div>';
}
$('[data-search-btn]').addEventListener('click', () => {
  const open = !search.classList.contains('open');
  search.classList.toggle('open', open);
  $('[data-search-btn]').setAttribute('aria-expanded', open);
  if (open) { renderSearch(); setTimeout(() => sInput.focus(), 60); }
});
sInput.addEventListener('input', renderSearch);
sList.addEventListener('click', () => { search.classList.remove('open'); });
document.addEventListener('pointerdown', (e) => { if (!search.contains(e.target)) search.classList.remove('open'); });

const hdr = $('[data-hdr]');
const onScrollHdr = () => hdr.classList.toggle('is-scrolled', scrollY > 30);
if (lenis) lenis.on('scroll', onScrollHdr); else window.addEventListener('scroll', onScrollHdr, { passive: true });
onScrollHdr();

/* ---------- forms ---------- */
$$('[data-notify]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  f.reset();
  B.toast('You’re on the list. (Prototype: nothing was sent.)');
}));

/* ---------- story ---------- */
const storyEl = $('[data-story]');
const STORY = [
  ['cu-cine-stai-la-masa-t-shirt', 'a', 'Who do you sit at the table with?'],
  ['crewneck-99-♥-1', 'b', 'He leaves the 99 for the one.'],
  ['roada-duhului-t-shirt', 'c', 'The fruit of the Spirit.'],
];
storyEl.innerHTML = STORY.map(([h, cls, quote]) => {
  const p = B.byHandle(h);
  return `<article class="s-card ${cls}"><img src="${B.img(p.images[p.lifestyle].src, cls === 'a' ? 1400 : 1000)}" alt="${p.title}" loading="lazy">
    <div class="s-quote">${quote}</div>
    <div class="s-cap glass"><div><strong>${p.title}</strong><small>${p.soldOut ? 'Sold out' : B.price(p.price)}</small></div><button class="btn btn-sm" data-quick="${p.handle}">View</button></div></article>`;
}).join('');
if (!RM) {
  $$('.s-card img', storyEl).forEach((im) => {
    gsap.fromTo(im, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  const split = new SplitText('[data-verse]', { type: 'words', wordsClass: 'word' });
  split.words.forEach((w) => { if (/Rejoice/.test(w.textContent)) w.style.color = 'var(--red)'; });
  gsap.fromTo(split.words, { opacity: 0.1, yPercent: 12 }, {
    opacity: 1, yPercent: 0, stagger: 0.12, ease: 'none',
    scrollTrigger: { trigger: '.scripture', start: 'top 75%', end: 'center 45%', scrub: true },
  });
  gsap.from('.verse-body, .scripture .ref', { opacity: 0, y: 20, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.verse-body', start: 'top 90%' } });
}

/* ---------- newsletter bubbles ---------- */
const stack = $('[data-news-stack]');
[['left-the-99', '12%', '12%', 1], ['pasion-heart', '48%', '30%', 1.25], ['talk-to-jesus-t-shirt', '18%', '58%', .9]].forEach(([h, x, y, s], n) => {
  const p = B.byHandle(h);
  const d = document.createElement('div');
  d.className = 'bubble';
  d.style.left = x; d.style.top = y; d.style.scale = s;
  d.innerHTML = '<img alt="">';
  B.cutoutURL(p.images[p.packshot].src, 400).then((u) => { d.querySelector('img').src = u; });
  stack.appendChild(d);
  if (!RM) gsap.to(d, { y: -14 - n * 4, rotate: n % 2 ? 4 : -4, duration: 3 + n * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
});

/* ---------- theme ---------- */
window.addEventListener('theme:change', (e) => {
  applyInk();
  stage.setTheme(e.detail, HERO[cur].accent);
});

/* ---------- start ---------- */
select(0, { instant: true });
setFilter('all');
moveFilterPill();
updateNav();
requestAnimationFrame(() => { layoutCallouts(); measureArc(); });
window.addEventListener('resize', () => { layoutCallouts(); measureArc(); moveFilterPill(); updateNav(); });
document.fonts?.ready.then(() => { layoutCallouts(); moveFilterPill(); updateNav(); ScrollTrigger.refresh(); });
window.addEventListener('load', () => ScrollTrigger.refresh());

if (!RM) {
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.from('.hdr > *', { y: -30, opacity: 0, duration: 1, stagger: 0.08 }, 0.1)
    .fromTo('.stage', { clipPath: 'inset(6% 4% 6% 4% round 36px)' }, { clipPath: 'inset(0% 0% 0% 0% round 36px)', duration: 1.4, ease: 'power3.inOut', clearProps: 'clipPath' }, 0)
    .from('.hero-title .w > span', { yPercent: 110, duration: 1.1, stagger: 0.08 }, 0.45)
    .from('[data-word] .ch', { yPercent: 50, opacity: 0, duration: 1.2, stagger: 0.03 }, 0.35)
    .from(['.hero-eyebrow', '[data-short]', '.hero-price', '.hero-actions'], { y: 20, opacity: 0, duration: 0.9, stagger: 0.07 }, 0.6)
    .from('.buy-card', { x: 40, opacity: 0, duration: 1.1 }, 0.6)
    .from('.rail button', { scale: 0.6, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'back.out(1.6)' }, 0.75)
    .from(['.notify', '.scroll-cue'], { y: 20, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.9);
  gsap.utils.toArray('.col-head > *').forEach((el, n) => {
    gsap.from(el, { y: 30, opacity: 0, duration: 1, ease: 'power3.out', delay: n * 0.06, scrollTrigger: { trigger: colEl, start: 'top 70%' } });
  });
}
