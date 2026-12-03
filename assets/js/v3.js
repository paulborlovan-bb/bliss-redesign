/* Direction C · DEPARTMENT — page logic (hero HUD, anatomy scroll, collections, fitting room).
   The WebGL exploded view lives in v3-anatomy.js and reads window.V3. */
(function () {
  const B = window.Bliss;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = B.reduced;
  const phone = window.matchMedia('(max-width: 760px)');
  const hasGsap = !!window.gsap;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------- facts per black piece (all taken from the product descriptions) ---------- */
  const BLACK = ['hell-lost', 'pasion-heart', 'left-the-99', 'talk-to-jesus-t-shirt'];
  const D = {
    'hell-lost': {
      name: 'Hell Lost', gsm: '500', weight: 'Heavyweight brushed cotton',
      print: 'Hell Lost print, chest', detail: 'Silicone sleeve detail', extra: 'Kangaroo pocket',
      fitLine: 'Oversized, falls wide',
      tex: { print: { i: 7, fy: .42 }, detail: { i: 5, fy: .55 } },
      cDetail: 'Silicone sleeve detail',
      pts: { print: [.5, .4], weight: [.7, .58], detail: [.09, .9], fit: [.5, .8] },
    },
    'pasion-heart': {
      name: 'Passion Heart', gsm: '500', weight: 'Heavyweight brushed cotton',
      print: 'Passion print, back', detail: 'Silicone sleeve detail', extra: 'Embroidered logo, chest',
      fitLine: 'Oversized, falls wide',
      cDetail: 'Silicone sleeve detail',
      tex: { print: { i: 6, fy: .5 }, detail: { i: 7, fy: .5 } },
      pts: { print: [.5, .45], weight: [.73, .58], detail: [.09, .9], fit: [.5, .8] },
    },
    'left-the-99': {
      name: 'Left The 99', gsm: '300', weight: 'Heavyweight cotton',
      print: 'Left The 99 screen print, back', detail: '99 ♥ 1 marks on the back', extra: 'Embroidered logo, chest',
      fitLine: 'Signature oversized fit',
      cDetail: '99 ♥ 1 marks on the back',
      tex: { print: { i: 6, fy: .5 }, detail: { i: 7, fy: .5 } },
      pts: { print: [.52, .47], weight: [.8, .32], detail: [.33, .24], fit: [.6, .92] },
    },
    'talk-to-jesus-t-shirt': {
      name: 'Talk To Jesus', gsm: '300', weight: 'Heavyweight cotton',
      print: 'Talk To Jesus screen print, back', detail: 'Embroidered logo, chest', extra: 'Signature oversized fit',
      fitLine: 'Signature oversized fit',
      cDetail: 'Bliss Dept. script, back',
      tex: { print: { i: 2, fy: .3 }, detail: { i: 5, fy: .5 } },
      pts: { print: [.5, .53], weight: [.82, .32], detail: [.5, .25], fit: [.6, .92] },
    },
  };

  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const V3 = window.V3 = {
    current: 'hell-lost',
    D,
    anat: { p: reduced ? 1 : 0 },
    anatState(p) {
      if (reduced) return { tilt: 1, explode: 1, active: -1 };
      const tilt = smooth(.02, .24, p) * (1 - smooth(.84, .99, p));
      const explode = smooth(.14, .46, p) * (1 - smooth(.8, .97, p));
      const active = p >= .46 && p < .8 ? Math.min(3, Math.floor((p - .46) / .34 * 4)) : -1;
      return { tilt, explode, active };
    },
    layers(handle) {
      const p = B.byHandle(handle), d = D[handle];
      return [
        { k: 'Outer', v: `${d.gsm}gsm ${d.weight.toLowerCase()}` },
        { k: 'Graphic', v: d.print },
        { k: 'Detail', v: d.detail },
        { k: 'Finish', v: 'Garment dyed, pre-shrunk' },
      ].map((l, i) => ({ ...l, n: String(i + 1).padStart(2, '0'), p }));
    },
    setActive(i) {
      $$('[data-layers] li').forEach((li, n) => li.classList.toggle('on', n === i));
    },
  };

  /* ---------- Lenis + GSAP ---------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    window.__lenis = lenis;
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      // pin spacers change the page height; keep Lenis' scroll limit in step
      ScrollTrigger.addEventListener('refresh', () => lenis.resize());
    }
  }
  const hudH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-h')) || 64;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const t = id === '#top' ? document.body : $(id);
    if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : t, { offset: id === '#anatomy' ? 0 : -hudH() - 10, duration: 1.4 });
    else (id === '#top' ? window.scrollTo({ top: 0 }) : t.scrollIntoView());
  });

  /* ---------- HUD header: clock, hide on scroll down, active link ---------- */
  const clock = $('[data-clock]');
  const tickClock = () => {
    const d = new Date();
    clock.textContent = `LOCAL ${[d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':')}`;
  };
  tickClock();
  setInterval(tickClock, 1000);
  const hud = $('[data-hud]');
  let lastY = 0;
  const onScroll = (y) => {
    hud.classList.toggle('hide', y > lastY + 2 && y > 400 && !document.querySelector('.b-drawer.open'));
    if (y < lastY - 2 || y < 400) hud.classList.remove('hide');
    lastY = y;
  };
  if (lenis) lenis.on('scroll', (l) => onScroll(l.scroll)); else window.addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  /* ---------- ticker ---------- */
  const tickWords = ['Own your joy', '500gsm brushed cotton', 'Garment dyed · pre-shrunk', 'Signature oversized fit', 'Embroidered logo on the chest', 'Rejoice in the Lord always · Philippians 4:4'];
  $('[data-ticker]').innerHTML = [...tickWords, ...tickWords].map((w) => `<span>${w}</span>`).join('');

  /* ======================================================================
     HERO · DETAILS MATTER
     ====================================================================== */
  const stage = $('[data-stage]');
  const gImg = $('[data-garment]');
  const gX = $('[data-garment-xray]');
  const leaders = $('[data-leaders]');
  const calloutsEl = $('[data-callouts]');
  const tabsEl = $('[data-tabs]');
  let heroSize = null;

  // Cut-out, then cropped tight to the garment (the packshots have a lot of white around them),
  // so the piece fills the stage and the callout points are relative to the garment itself.
  const cropJobs = {};
  V3.cropCut = (h) => {
    if (cropJobs[h]) return cropJobs[h];
    const p = B.byHandle(h);
    cropJobs[h] = B.cutout(p.images[p.packshot].src, 1000).then((c) => {
      const W = c.width, H = c.height;
      const d = c.getContext('2d').getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y += 2) {
        for (let x = 0; x < W; x += 2) {
          if (d[(y * W + x) * 4 + 3] > 205) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
      }
      if (x1 <= x0) { x0 = 0; y0 = 0; x1 = W; y1 = H; }
      const pad = Math.round(Math.max(x1 - x0, y1 - y0) * .025);
      x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W, x1 + pad); y1 = Math.min(H, y1 + pad * 2.5);
      const out = document.createElement('canvas');
      out.width = x1 - x0; out.height = y1 - y0;
      out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      return new Promise((res) => out.toBlob((b) => res({ canvas: out, url: URL.createObjectURL(b) }), 'image/png'));
    });
    return cropJobs[h];
  };
  const cutURL = {};
  BLACK.forEach((h) => { cutURL[h] = V3.cropCut(h).then((r) => r.url); });

  tabsEl.innerHTML = BLACK.map((h, i) => {
    const p = B.byHandle(h);
    return `<button class="tab" role="tab" aria-selected="${i === 0}" data-tab="${h}"><b>${String(i + 1).padStart(2, '0')}</b><span class="t-name">${D[h].name}</span><span class="t-st ${p.soldOut ? 'so' : ''}">${p.soldOut ? 'SOLD OUT' : p.kind.toUpperCase()}</span></button>`;
  }).join('');
  $('[data-count-black]').textContent = String(BLACK.length).padStart(2, '0');

  function calloutData(h) {
    const p = B.byHandle(h), d = D[h];
    return [
      { key: 'print', n: '01', k: 'Graphic', v: d.print, slot: 'tl' },
      { key: 'weight', n: '02', k: 'Weight', v: `${d.gsm}gsm · ${d.weight}`, slot: 'tr' },
      { key: 'detail', n: '03', k: 'Detail', v: d.cDetail || d.detail, slot: 'bl' },
      { key: 'fit', n: '04', k: 'Fit', v: d.fitLine, slot: 'br' },
    ].map((c) => ({ ...c, pt: d.pts[c.key], p }));
  }

  function layoutCallouts(animate) {
    const h = V3.current;
    const st = stage.getBoundingClientRect();
    const W = st.width, H = st.height;
    if (!W || !gImg.naturalWidth) return;
    const wrap = $('[data-garment-wrap]').getBoundingClientRect();
    const wx = wrap.left - st.left, wy = wrap.top - st.top, ww = wrap.width, wh = wrap.height;
    const iw = gImg.naturalWidth, ih = gImg.naturalHeight;
    const sc = Math.min(ww / iw, wh / ih);
    const dw = iw * sc, dh = ih * sc, ox = wx + (ww - dw) / 2, oy = wy + (wh - dh) / 2;
    const P = (x, y) => [ox + x * dw, oy + y * dh];
    const compact = phone.matches;
    const data = calloutData(h);
    calloutsEl.classList.toggle('compact', compact);
    // phone: the facts sit under the stage as a 2x2 list instead of on top of the garment
    if (compact && calloutsEl.parentElement === stage) stage.after(calloutsEl);
    if (!compact && calloutsEl.parentElement !== stage) leaders.after(calloutsEl);
    leaders.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const LW = Math.min(172, W * .3);
    const slots = {
      tl: { x: 0, y: H * .05, side: 'left' },
      tr: { x: W - LW, y: H * .05, side: 'right' },
      bl: { x: 0, y: H * .9, side: 'left' },
      br: { x: W - LW, y: H * .9, side: 'right' },
    };
    calloutsEl.innerHTML = data.map((c) => `<div class="callout ${slots[c.slot].side}" data-c="${c.key}"><div class="c-k"><b>${c.n}</b>${c.k}</div><div class="c-v">${c.v}</div></div>`).join('');
    let svg = '';
    data.forEach((c) => {
      const [px, py] = P(c.pt[0], c.pt[1]);
      const el = calloutsEl.querySelector(`[data-c="${c.key}"]`);
      if (!compact) {
        const s = slots[c.slot];
        el.style.left = `${s.x}px`;
        el.style.top = `${s.y}px`;
        el.style.width = `${LW}px`;
        const ax = s.side === 'left' ? s.x + LW + 8 : s.x - 8;
        const ay = s.y + 8;
        const ex = ax + (s.side === 'left' ? 26 : -26);
        svg += `<path d="M${ax} ${ay} H${ex} L${px} ${py}" pathLength="1"/>`;
      }
      svg += `<circle class="halo" cx="${px}" cy="${py}" r="6"/><circle class="pt" cx="${px}" cy="${py}" r="3.5"/>`;
      if (compact) svg += `<text x="${px + 9}" y="${py - 7}" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600" fill="currentColor">${c.n}</text>`;
    });
    leaders.innerHTML = svg;
    leaders.style.color = '';
    if (animate && hasGsap && !reduced) {
      const paths = leaders.querySelectorAll('path');
      if (paths.length) gsap.fromTo(paths, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .9, ease: 'power3.out', stagger: .08, delay: .15 });
      gsap.fromTo(leaders.querySelectorAll('circle'), { scale: 0, transformOrigin: 'center', transformBox: 'fill-box' }, { scale: 1, duration: .5, ease: 'back.out(2)', stagger: .05, delay: .2 });
      gsap.fromTo(calloutsEl.children, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .07, delay: .25 });
    }
  }

  const scrambleChars = '0123456789ABCDEF';
  function scramble(el, to) {
    if (reduced || !hasGsap) { el.textContent = to; return; }
    const o = { t: 0 };
    gsap.to(o, {
      t: 1, duration: .6, ease: 'none',
      onUpdate() {
        const n = Math.floor(o.t * to.length);
        el.textContent = to.slice(0, n) + to.slice(n).replace(/[0-9A-Z]/g, () => scrambleChars[(Math.random() * 16) | 0]);
      },
      onComplete() { el.textContent = to; },
    });
  }

  function renderBuy(h) {
    const p = B.byHandle(h);
    heroSize = B.firstSize(p);
    $('[data-buy-kind]').textContent = `${p.kind} · ${p.fit}`.toUpperCase();
    const st = $('[data-buy-status]');
    st.textContent = p.soldOut ? 'SOLD OUT' : 'IN STOCK';
    st.classList.toggle('out', p.soldOut);
    $('[data-buy-title]').textContent = p.title;
    $('[data-buy-short]').textContent = p.short;
    $('[data-buy-price]').textContent = B.price(p.price);
    $('[data-foot-mat]').textContent = `${D[h].gsm}GSM ${D[h].weight.toUpperCase()}`;
    const sz = $('[data-buy-sizes]');
    sz.innerHTML = p.sizes.map((s) => `<button class="size" ${s.available ? '' : 'disabled'} aria-pressed="${s.size === heroSize}" data-sz="${s.size}" aria-label="Size ${s.size}${s.available ? '' : ', sold out'}">${s.size}</button>`).join('');
    const add = $('[data-buy-add]');
    add.disabled = p.soldOut;
    add.textContent = p.soldOut ? 'Sold out' : `Add to bag · ${B.price(p.price)}`;
    scramble($('[data-coords]'), `X ${(D[h].pts.print[0]).toFixed(3)} · Y ${(D[h].pts.print[1]).toFixed(3)} · Z ${D[h].gsm}.000`);
  }
  $('[data-buy-sizes]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sz]');
    if (!b) return;
    heroSize = b.dataset.sz;
    $$('[data-buy-sizes] .size').forEach((x) => x.setAttribute('aria-pressed', x === b));
  });
  $('[data-buy-add]').addEventListener('click', () => {
    if (B.cart.add(V3.current, heroSize)) setTimeout(B.openCart, 350);
  });
  $('[data-buy-quick]').addEventListener('click', () => B.quickView(V3.current));

  let switching = 0;
  async function selectProduct(h, first) {
    const job = ++switching;
    V3.current = h;
    $$('[data-tab]').forEach((t) => t.setAttribute('aria-selected', t.dataset.tab === h));
    const url = await cutURL[h];
    if (job !== switching) return;
    const swap = () => {
      gImg.src = url;
      gX.src = url;
      gImg.alt = B.byHandle(h).title;
      const ready = gImg.decode ? gImg.decode().catch(() => {}) : Promise.resolve();
      return ready.then(() => {
        if (job !== switching) return;
        layoutCallouts(true);
        renderBuy(h);
        if (hasGsap && !reduced) {
          gsap.fromTo([gImg, gX], { opacity: 0, y: 26, scale: .96, filter: 'blur(8px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: .9, ease: 'expo.out', clearProps: 'filter,transform', onComplete: () => { gX.style.opacity = ''; } });
          gsap.fromTo('[data-buy] > *', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .55, stagger: .04, ease: 'power3.out' });
        } else {
          gImg.style.opacity = 1; gX.style.opacity = 1;
        }
      });
    };
    if (!first && hasGsap && !reduced && gImg.src) {
      gsap.to([gImg, gX], { opacity: 0, y: -18, scale: .97, duration: .32, ease: 'power2.in', onComplete: swap });
      gsap.to(calloutsEl.children, { opacity: 0, duration: .2 });
      gsap.to(leaders, { opacity: 0, duration: .2, onComplete: () => gsap.set(leaders, { opacity: 1 }) });
    } else {
      await swap();
    }
    window.dispatchEvent(new CustomEvent('v3:product', { detail: h }));
    renderAnatomyText(h);
    syncWearing(h);
  }
  tabsEl.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (t && t.dataset.tab !== V3.current) selectProduct(t.dataset.tab);
  });
  tabsEl.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const i = BLACK.indexOf(V3.current);
    const n = (i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + BLACK.length) % BLACK.length;
    selectProduct(BLACK[n]);
    tabsEl.querySelector(`[data-tab="${BLACK[n]}"]`).focus();
  });
  new ResizeObserver(() => layoutCallouts(false)).observe(stage);
  phone.addEventListener('change', () => layoutCallouts(false));

  /* ======================================================================
     ANATOMY (text side; the 3D is in v3-anatomy.js)
     ====================================================================== */
  function renderAnatomyText(h) {
    $('[data-anat-name]').textContent = D[h].name.toUpperCase();
    $('[data-layers]').innerHTML = V3.layers(h).map((l) => `<li><b>${l.n}</b><span class="l-name">${l.k}</span><span class="l-val">${l.v}</span></li>`).join('');
  }
  renderAnatomyText(V3.current);

  if (hasGsap && !reduced) {
    ScrollTrigger.create({
      trigger: '[data-anatomy-pin]',
      start: 'top top',
      end: () => `+=${Math.round(innerHeight * (phone.matches ? 2 : 2.4))}`,
      pin: true,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => { V3.anat.p = self.progress; },
    });
  }

  /* ======================================================================
     COLLECTIONS + ON A HANGER
     ====================================================================== */
  const all = B.products;
  const cats = [
    { key: 'Hoodie', name: 'Hoodies', cut: 'pasion-heart' },
    { key: 'T-Shirt', name: 'T-Shirts', cut: 'left-the-99' },
    { key: 'Crewneck', name: 'Crewneck', photo: B.byHandle('crewneck-99-♥-1') },
    { key: 'All', name: 'All pieces', photo: B.byHandle('roada-duhului-t-shirt') },
  ];
  const inCat = (k) => (k === 'All' ? all : all.filter((p) => p.kind === k));
  $('[data-total]').textContent = String(all.length).padStart(2, '0');
  $('[data-cats]').innerHTML = cats.map((c, i) => {
    const list = inCat(c.key);
    const from = Math.min(...list.map((p) => p.price));
    const img = c.photo
      ? `<div class="cat-img photo-wrap"><img class="photo" src="${B.img(c.photo.images[c.photo.lifestyle].src, 700)}" alt="" loading="lazy"></div>`
      : `<div class="cat-img"><img class="cut" data-cat-cut="${c.cut}" alt=""></div>`;
    return `<button class="cat ${c.photo ? 'on-photo' : ''}" role="tab" aria-selected="${c.key === 'All'}" data-cat="${c.key}">${img}
      <span class="c-top mono"><span class="dim">${String(i + 1).padStart(2, '0')}</span><span>${String(list.length).padStart(2, '0')} ${list.length === 1 ? 'PIECE' : 'PIECES'}</span></span>
      <span class="c-bot"><span><span class="c-name">${c.name}</span><br><span class="mono dim">FROM ${B.price(from)}</span></span><span class="c-go">${B.icon('arrow')}</span></span></button>`;
  }).join('');
  $$('[data-cat-cut]').forEach(async (im) => { im.src = await cutURL[im.dataset.catCut]; });

  const hanger = $('[data-hanger]');
  hanger.innerHTML = all.map((p) => `
    <article class="hang" data-kind="${p.kind}">
      <span class="hook" aria-hidden="true"></span>
      ${p.soldOut ? '<span class="tag-so">SOLD OUT</span>' : ''}
      <button class="hang-img" data-quick="${p.handle}" aria-label="Quick view: ${p.title}"><img src="${B.img(p.images[p.lifestyle ?? 0].src, 420)}" alt="${p.title}" loading="lazy"></button>
      <div class="h-t">${p.title}</div>
      <div class="h-row"><span class="mono">${B.price(p.price)}</span>${p.soldOut ? '' : `<button class="icon-btn h-add" data-add="${p.handle}" aria-label="Add ${p.title} to bag, size ${B.firstSize(p)}">${B.icon('plus')}</button>`}</div>
    </article>`).join('');
  function filterHanger(k) {
    const items = $$('.hang', hanger);
    const show = items.filter((el) => k === 'All' || el.dataset.kind === k);
    items.forEach((el) => el.classList.toggle('hidden', !show.includes(el)));
    $('[data-hanger-count]').textContent = `${String(show.length).padStart(2, '0')} ${show.length === 1 ? 'PIECE' : 'PIECES'}`;
    hanger.scrollTo({ left: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (hasGsap && !reduced) gsap.fromTo(show, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .55, stagger: .05, ease: 'power3.out', clearProps: 'opacity,transform' });
  }
  $('[data-cats]').addEventListener('click', (e) => {
    const c = e.target.closest('[data-cat]');
    if (!c) return;
    $$('[data-cat]').forEach((x) => x.setAttribute('aria-selected', x === c));
    filterHanger(c.dataset.cat);
  });
  const step = () => (hanger.querySelector('.hang:not(.hidden)')?.offsetWidth || 214) * 2 + 44;
  $('[data-hanger-prev]').addEventListener('click', () => hanger.scrollBy({ left: -step(), behavior: 'smooth' }));
  $('[data-hanger-next]').addEventListener('click', () => hanger.scrollBy({ left: step(), behavior: 'smooth' }));

  // 3D tilt on the category cards (mouse only)
  $$('[data-cat]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduced) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.classList.add('tilting');
      card.style.setProperty('--ry', `${(x - .5) * 14}deg`);
      card.style.setProperty('--rx', `${(.5 - y) * 10}deg`);
      card.style.setProperty('--gx', `${x * 100}%`);
      card.style.setProperty('--gy', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });

  /* ======================================================================
     FITTING ROOM
     ====================================================================== */
  const FIT = B.byHandle('hell-lost');
  const fitSrc = FIT.images[2].src;
  const fitImg = $('[data-fit-img]');
  fitImg.src = B.img(fitSrc, 1000);
  fitImg.width = FIT.images[2].w;
  fitImg.height = FIT.images[2].h;
  const HS = [
    { n: '01', x: 50, y: 49, k: 'Graphic', v: 'Hell Lost print at the chest.' },
    { n: '02', x: 33, y: 37, k: 'Fabric', v: '500gsm heavyweight brushed cotton, garment dyed and pre-shrunk.' },
    { n: '03', x: 24, y: 77, k: 'Sleeve', v: 'Silicone sleeve detail and ribbed trims.' },
    { n: '04', x: 70, y: 70, k: 'Fit', v: 'Signature oversized fit that falls wide. Kangaroo pocket.' },
  ];
  const hsWrap = $('[data-hotspots]');
  hsWrap.innerHTML = HS.map((h, i) => `<button class="hs" style="left:${h.x}%;top:${h.y}%" data-hs="${i}" aria-expanded="false" aria-label="${h.k}">${h.n}</button>`).join('');
  const note = $('[data-hs-note]');
  const photo = $('[data-fit-photo]');
  hsWrap.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hs]');
    if (!b) return;
    e.stopPropagation();
    const open = b.getAttribute('aria-expanded') === 'true';
    $$('.hs', hsWrap).forEach((x) => x.setAttribute('aria-expanded', 'false'));
    if (open) { note.hidden = true; return; }
    const h = HS[b.dataset.hs];
    b.setAttribute('aria-expanded', 'true');
    note.innerHTML = `<b>${h.n} · ${h.k}</b>${h.v}`;
    note.hidden = false;
    const pr = photo.getBoundingClientRect(), br = b.getBoundingClientRect();
    const nw = note.offsetWidth, nh = note.offsetHeight;
    const bx = br.left - pr.left, by = br.top - pr.top;
    const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
    let x = bx + br.width + 12, y = by - 10;
    if (x + nw > pr.width - 10) x = bx - 12 - nw;
    if (x < 10) {
      // no room at either side (phone): put the note under the dot, or above it
      x = clamp(bx + br.width / 2 - nw / 2, 10, pr.width - nw - 10);
      y = by + br.height + 12;
      if (y + nh > pr.height - 10) y = by - nh - 12;
    }
    y = clamp(y, 10, pr.height - nh - 10);
    note.style.left = `${x}px`;
    note.style.top = `${y}px`;
    if (hasGsap && !reduced) gsap.fromTo(note, { opacity: 0, scale: .94, y: 6 }, { opacity: 1, scale: 1, y: 0, duration: .4, ease: 'power3.out' });
  });
  document.addEventListener('click', (e) => {
    if (!note.hidden && !e.target.closest('[data-hs-note]')) { note.hidden = true; $$('.hs', hsWrap).forEach((x) => x.setAttribute('aria-expanded', 'false')); }
  });

  // magnifier lens
  const frame = $('[data-fit-frame]');
  const lens = $('[data-lens]');
  const Z = 2.6;
  lens.style.backgroundImage = `url("${B.img(fitSrc, 2000)}")`;
  frame.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.target.closest('.hs')) { lens.classList.remove('on'); return; }
    const r = frame.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const L = lens.offsetWidth / 2;
    lens.style.left = `${x}px`;
    lens.style.top = `${y}px`;
    lens.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
    lens.style.backgroundPosition = `${-(x * Z - L)}px ${-(y * Z - L)}px`;
    lens.classList.add('on');
  });
  frame.addEventListener('pointerleave', () => lens.classList.remove('on'));
  frame.addEventListener('pointercancel', () => lens.classList.remove('on'));

  // size finder
  const ORDER = ['XS', 'S', 'M', 'L', 'XL', '2XL'];
  let pref = 'regular';
  let recSize = null;
  $$('[data-pref]').forEach((b) => b.addEventListener('click', () => {
    pref = b.dataset.pref;
    $$('[data-pref]').forEach((x) => x.setAttribute('aria-checked', x === b));
  }));
  function recommend(h, c) {
    let i = c <= 88 ? 0 : c <= 94 ? 1 : c <= 101 ? 2 : c <= 108 ? 3 : c <= 116 ? 4 : 5;
    const why = [`a ${c} cm chest sits in ${ORDER[i]}`];
    if (h >= 190 && i < 3) { i = 3; why.push('at your height L gives the length'); }
    else if (h >= 182 && i < 2) { i = 2; why.push('your height needs the extra length'); }
    if (pref === 'roomy') { i = Math.min(5, i + 1); why.push('one size up for extra room'); }
    return { size: ORDER[i], why };
  }
  $('[data-finder]').addEventListener('submit', (e) => {
    e.preventDefault();
    const h = Math.round(+$('[data-p-height]').value || 0);
    const c = Math.round(+$('[data-p-chest]').value || 0);
    if (h < 140 || h > 215 || c < 70 || c > 150) {
      $('[data-rec]').textContent = '—';
      $('[data-rec-why]').textContent = 'Use centimetres: height 140–215, chest 70–150.';
      return;
    }
    const r = recommend(h, c);
    recSize = r.size;
    $('[data-rec]').textContent = r.size;
    $('[data-rec-why]').innerHTML = `${r.why.join(', ')}. Pieces are already cut oversized. <span class="dim">Guide only, the brand's size chart decides.</span>`;
    const res = $('[data-result]');
    res.classList.remove('flash'); void res.offsetWidth; res.classList.add('flash');
    wear.forEach((w) => applyRec(w));
    renderWear();
  });

  // you are wearing
  const tops = all.filter((p) => p.kind === 'Hoodie' || p.kind === 'Crewneck');
  const tees = all.filter((p) => p.kind === 'T-Shirt');
  const wear = [
    { role: 'Top', list: tops, handle: 'hell-lost', size: null },
    { role: 'Tee', list: tees, handle: 'roada-duhului-t-shirt', size: null },
  ];
  function nearest(p, want) {
    const avail = p.sizes.filter((s) => s.available).map((s) => s.size);
    if (!avail.length) return null;
    if (!want) return avail[0];
    if (avail.includes(want)) return want;
    const wi = ORDER.indexOf(want);
    return avail.slice().sort((a, b) => {
      const da = ORDER.indexOf(a) - wi, db = ORDER.indexOf(b) - wi;
      return Math.abs(da) - Math.abs(db) || db - da;
    })[0];
  }
  function applyRec(w) {
    const p = B.byHandle(w.handle);
    let want = recSize;
    if (want && p.handle === 'bliss-dept-patch-zip-hoodie') want = ORDER[Math.min(5, ORDER.indexOf(want) + 1)]; // runs small
    w.size = nearest(p, want);
    w.note = want && w.size && w.size !== want ? `${want} is sold out, closest is ${w.size}` : (want && p.handle === 'bliss-dept-patch-zip-hoodie' ? 'Runs small, so one size up' : '');
  }
  wear.forEach((w) => applyRec(w));
  function renderWear() {
    const rows = $('[data-wear-rows]');
    rows.innerHTML = wear.map((w, wi) => {
      const p = B.byHandle(w.handle);
      return `<div class="wear-row">
        <div class="w-img"><img src="${B.img(p.images[0].src, 160)}" alt=""></div>
        <div class="w-mid">
          <select data-wsel="${wi}" aria-label="${w.role}">${w.list.map((o) => `<option value="${o.handle}" ${o.handle === w.handle ? 'selected' : ''} ${o.soldOut ? 'disabled' : ''}>${o.title}${o.soldOut ? ' (sold out)' : ''}</option>`).join('')}</select>
          <div class="sizes">${p.sizes.map((s) => `<button class="size" ${s.available ? '' : 'disabled'} aria-pressed="${s.size === w.size}" data-wsz="${wi}" data-v="${s.size}" aria-label="Size ${s.size}">${s.size}</button>`).join('')}</div>
          ${w.note ? `<span class="mono dim">${w.note}</span>` : ''}
        </div>
        <div class="w-p">${B.price(p.price)}</div>
      </div>`;
    }).join('');
    const ok = wear.every((w) => w.size && !B.byHandle(w.handle).soldOut);
    $('[data-wear-total]').textContent = B.price(wear.reduce((a, w) => a + B.byHandle(w.handle).price, 0));
    const btn = $('[data-wear-add]');
    btn.disabled = !ok;
  }
  $('[data-wear-rows]').addEventListener('change', (e) => {
    const s = e.target.closest('[data-wsel]');
    if (!s) return;
    const w = wear[s.dataset.wsel];
    w.handle = s.value;
    applyRec(w);
    renderWear();
  });
  $('[data-wear-rows]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-wsz]');
    if (!b) return;
    const w = wear[b.dataset.wsz];
    w.size = b.dataset.v;
    w.note = '';
    renderWear();
  });
  $('[data-wear-add]').addEventListener('click', () => {
    let n = 0;
    wear.forEach((w) => { if (B.cart.add(w.handle, w.size)) n++; });
    if (n === 2) B.toast('Both pieces added to your bag');
    if (n) setTimeout(B.openCart, 400);
  });
  function syncWearing(h) {
    const p = B.byHandle(h);
    if (p.soldOut) return;
    const w = p.kind === 'T-Shirt' ? wear[1] : wear[0];
    if (w.handle === h) return;
    w.handle = h;
    applyRec(w);
    renderWear();
  }
  renderWear();

  /* ======================================================================
     MOTION: intro, split headings, reveals, active nav
     ====================================================================== */
  selectProduct(V3.current, true);

  if (hasGsap && !reduced) {
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    document.fonts.ready.then(() => {
      const heroSplit = SplitText.create('.hero-title', { type: 'words', mask: 'words' });
      intro.from(heroSplit.words, { yPercent: 110, duration: 1.2, stagger: .08 }, .1)
        .from('.hero-meta, .hero-lead', { opacity: 0, y: 14, duration: .9, stagger: .08 }, .3)
        .from('.tab', { opacity: 0, x: -16, duration: .7, stagger: .06, clearProps: 'opacity,transform' }, .45)
        .from('.ring', { opacity: 0, duration: 1.4, clearProps: 'opacity' }, .2)
        .from('.buy', { opacity: 0, x: 24, duration: 1, clearProps: 'opacity,transform' }, .5)
        .from('.hero-foot > *', { opacity: 0, y: 10, duration: .7, stagger: .05 }, .7);

      $$('.sec-title').forEach((el) => {
        const s = SplitText.create(el, { type: 'lines,words', mask: 'lines' });
        gsap.from(s.words, { yPercent: 110, duration: 1.1, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
      });
      ScrollTrigger.refresh();
    });
    gsap.from('.cat', { opacity: 0, '--rx': '38deg', duration: 1.1, stagger: .09, ease: 'expo.out', clearProps: 'opacity', scrollTrigger: { trigger: '[data-cats]', start: 'top 85%' } });
    gsap.from('.hang', { opacity: 0, x: 40, duration: .9, stagger: .05, ease: 'expo.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: hanger, start: 'top 90%' } });
    gsap.from('.fit-photo, .fit-side .panel', { opacity: 0, y: 50, duration: 1.1, stagger: .1, ease: 'expo.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: '.fit-grid', start: 'top 80%' } });
    gsap.from('.acc', { opacity: 0, y: 30, duration: .9, stagger: .07, ease: 'expo.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: '.accs', start: 'top 85%' } });
    gsap.from('.foot-word', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.foot', start: 'top 85%' } });
    // gentle parallax of the hero stage
    gsap.to('.stage', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  const navLinks = $$('.hud-nav a');
  if (hasGsap) {
    ['#anatomy', '#collections', '#fitting', '#need'].forEach((id, i) => {
      ScrollTrigger.create({
        trigger: id, start: 'top 50%', end: 'bottom 50%',
        onToggle: (s) => { if (s.isActive) navLinks.forEach((a, n) => a.classList.toggle('on', n === i)); else navLinks[i].classList.remove('on'); },
      });
    });
  }
})();
