/* BlissDEPT · round 2 "Together" · home page. */
(function () {
  const B = window.Bliss;
  const S = window.Site;
  const PEOPLE = window.BLISS_PEOPLE;
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement;

  /* ---------- 1 · hero: pick a piece; a real person wearing it steps in front of its name ---------- */
  const hero = $('.hero');
  const cutSrc = (h) => `assets/img/people/${PEOPLE.cut[h]}.webp`;
  const items = PEOPLE.moments.map((m) => ({ ...m, p: B.byHandle(m.h) })).filter((m) => m.p && PEOPLE.cut[m.h]);
  const figs = [...hero.querySelectorAll('.fig')];
  const words = [...hero.querySelectorAll('.hero-word .w')];
  const rail = $('.hero-rail');
  const railList = $('[data-rail]');
  const card = $('.hero-card');
  const hc = (k) => card.querySelector(`[data-hc="${k}"]`);
  const sizeSel = {};
  const DURATION = 6500;
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.2S3.6 16.1 1.9 10.6C.8 7 3.1 3.6 6.6 3.6c2.3 0 3.9 1.3 5.4 3.2 1.5-1.9 3.1-3.2 5.4-3.2 3.5 0 5.8 3.4 4.7 7C20.4 16.1 12 21.2 12 21.2z"/></svg>';
  let cur = -1, layer = 0, wordTimer = null, cardTok = 0;
  let stopped = B.reduced; // autoplay stops for good once someone picks a piece or a size
  const pauses = new Set();

  railList.innerHTML = items.map((m, i) => {
    const ph = S.photos(m.p);
    const t = ph.flat[0] || ph.people[0];
    return `<button class="rail-thumb" role="tab" aria-selected="false" tabindex="-1" aria-label="${S.esc(m.p.title)}" data-i="${i}"><img src="${B.img(t.src, 160)}" alt=""></button>`;
  }).join('');
  const thumbs = [...railList.children];
  const preload = (i) => { const im = new Image(); im.src = cutSrc(items[(i + items.length) % items.length].h); };

  function setAccent(c, instant) {
    if (!instant) { root.style.setProperty('--accent', c); return; }
    root.style.transition = 'none';
    root.style.setProperty('--accent', c);
    void root.offsetWidth;
    root.style.transition = '';
  }

  // the name, as big as the width allows (Scripture)
  const wordHTML = (text) => [...text.toUpperCase()].map((ch, i) => (ch === ' ' ? '<span class="sp"></span>'
    : `<span class="ch${ch === '♥' ? ' heart' : ''}" style="--i:${i}">${ch === '♥' ? HEART : S.esc(ch)}</span>`)).join('');
  function fitWord() {
    hero.style.setProperty('--fs', '100px');
    const w100 = words[0].getBoundingClientRect().width || 1;
    const phone = matchMedia('(max-width: 860px)').matches;
    const stageH = $('.hero-stage').clientHeight;
    const fs = Math.min(((hero.clientWidth - (phone ? 24 : 64)) / w100) * 100, ((phone ? 0.22 : 0.34) * stageH) / 0.8);
    hero.style.setProperty('--fs', `${fs.toFixed(1)}px`);
  }
  function setWord(text) {
    clearTimeout(wordTimer);
    const put = () => {
      words.forEach((w) => { w.classList.remove('out'); w.classList.add('pre'); w.innerHTML = wordHTML(text); });
      fitWord();
      void hero.offsetWidth;
      words.forEach((w) => w.classList.remove('pre'));
    };
    if (!words[0].children.length) { put(); return; }
    words.forEach((w) => w.classList.add('out'));
    wordTimer = setTimeout(put, 420);
  }
  addEventListener('resize', () => { clearTimeout(fitWord.t); fitWord.t = setTimeout(fitWord, 120); });
  if (document.fonts) document.fonts.ready.then(fitWord);

  function renderCard(m) {
    const p = m.p;
    const ph = S.photos(p);
    if (!(p.handle in sizeSel)) sizeSel[p.handle] = B.firstSize(p);
    const sel = sizeSel[p.handle];
    hc('face').src = B.img((ph.people[0] || ph.flat[0]).src, 80);
    hc('who').textContent = `${m.who} · ${m.where}`;
    hc('kind').textContent = `${p.kind === 'T-Shirt' ? 'T-shirt' : p.kind} · ${p.fit} fit`;
    hc('title').innerHTML = S.titleHTML(p.title);
    hc('short').textContent = p.short;
    const left = p.sizes.filter((x) => x.available).length;
    hc('stock').textContent = p.soldOut ? 'Sold out' : left === p.sizes.length ? 'All sizes in stock' : `${left} of ${p.sizes.length} sizes left`;
    hc('sizes').innerHTML = p.sizes.map((x) => `<button class="size" ${x.available ? '' : 'disabled'} aria-pressed="${x.size === sel}" data-sz="${x.size}" aria-label="Size ${x.size}${x.available ? '' : ', sold out'}">${x.size}</button>`).join('');
    hc('price').textContent = B.price(p.price);
    hc('buy').disabled = p.soldOut;
    hc('buy').textContent = p.soldOut ? 'Sold out' : 'Add to bag';
    hc('more').href = S.productURL(p);
    hc('title').href = S.productURL(p);
    hc('go').textContent = `See the ${{ Hoodie: 'hoodie', 'T-Shirt': 'T-shirt', Crewneck: 'crewneck' }[p.kind] || 'piece'}`;
    hc('goic').innerHTML = B.icon('arrow');
  }

  function show(i) {
    const n = (i + items.length) % items.length;
    if (n === cur) return;
    const first = cur < 0;
    cur = n;
    const m = items[cur];
    // the person (one at a time)
    const next = figs[layer ^ 1];
    const prev = figs[layer];
    next.alt = `${m.who}, wearing the ${m.p.title}`;
    next.style.setProperty('--sink', PEOPLE.sink[m.h] || '0%');
    let swapped = false;
    const swap = () => {
      if (swapped) return;
      swapped = true;
      next.onload = null;
      next.classList.add('is-on');
      prev.classList.remove('is-on');
      layer ^= 1;
    };
    next.onload = swap;
    next.src = cutSrc(m.h);
    if (next.complete && next.naturalWidth) swap();
    setAccent(m.p.accent, first);
    setWord(m.word);
    // the card
    const tok = ++cardTok;
    if (first) renderCard(m);
    else {
      card.classList.add('swapping');
      setTimeout(() => { if (tok !== cardTok) return; renderCard(items[cur]); card.classList.remove('swapping'); }, 260);
    }
    thumbs.forEach((b, k) => { b.setAttribute('aria-selected', k === cur); b.tabIndex = k === cur ? 0 : -1; });
    preload(cur + 1);
    restart();
  }

  // autoplay: the ring around the current thumbnail fills, then the next piece comes in
  function restart() {
    rail.style.setProperty('--dur', `${DURATION}ms`);
    rail.classList.remove('run');
    if (stopped) return;
    void rail.offsetWidth;
    rail.classList.add('run');
  }
  rail.addEventListener('animationend', (e) => { if (e.animationName === 'ring-fill' && !stopped) show(cur + 1); });
  const pause = (why, on) => { if (on) pauses.add(why); else pauses.delete(why); rail.classList.toggle('paused', pauses.size > 0); };
  const stop = () => { stopped = true; rail.classList.remove('run'); };
  [rail, card].forEach((el) => {
    el.addEventListener('pointerenter', () => pause('hover', true));
    el.addEventListener('pointerleave', () => pause('hover', false));
    el.addEventListener('focusin', () => pause('focus', true));
    el.addEventListener('focusout', () => pause('focus', false));
  });
  new IntersectionObserver(([e]) => pause('offscreen', !e.isIntersecting)).observe(hero);
  document.addEventListener('visibilitychange', () => pause('hidden', document.hidden));

  rail.addEventListener('click', (e) => {
    const t = e.target.closest('[data-i]');
    const a = e.target.closest('[data-step]');
    if (!t && !a) return;
    stop();
    show(t ? Number(t.dataset.i) : cur + Number(a.dataset.step));
  });
  rail.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step || !e.target.closest('.rail-thumb')) return;
    e.preventDefault();
    stop();
    show(cur + step);
    thumbs[cur].focus();
  });
  card.addEventListener('click', (e) => {
    const p = items[cur].p;
    const sz = e.target.closest('[data-sz]');
    if (sz) {
      stop();
      sizeSel[p.handle] = sz.dataset.sz;
      card.querySelectorAll('[data-sz]').forEach((b) => b.setAttribute('aria-pressed', b === sz));
      return;
    }
    if (e.target.closest('[data-hc="buy"]')) {
      stop();
      if (B.cart.add(p.handle, sizeSel[p.handle])) setTimeout(B.openCart, 350);
    }
  });
  show(0);

  /* gentle depth: the person and the name drift a little with the pointer */
  if (!B.reduced && matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      hero.style.setProperty('--mx', x.toFixed(3));
      hero.style.setProperty('--my', y.toFixed(3));
    });
  }

  /* ---------- 2 · new in ---------- */
  const NEW = ['crewneck-99-♥-1', 'bliss-dept-patch-zip-hoodie', 'hell-lost', 'pasion-heart'];
  $('[data-new]').innerHTML = NEW.map((h) => S.card(B.byHandle(h))).join('');

  /* ---------- 3 · the table ---------- */
  const crew = B.byHandle('crewneck-99-♥-1');
  const masa = B.byHandle('cu-cine-stai-la-masa-t-shirt');
  $('[data-tb="big"]').src = B.img(crew.images[5].src, 1200);
  $('[data-tb="small"]').src = B.img(masa.images[8].src, 700);
  const mp = $('[data-tb="prod"]');
  mp.href = S.productURL(masa);
  mp.innerHTML = `<img src="${B.img(masa.images[3].src, 160)}" alt=""><span><span class="eyebrow">The tee with the question</span><strong>${masa.title}</strong><span>${B.price(masa.price)}</span></span><span class="hl-go">${B.icon('arrow')}</span>`;

  /* ---------- 4 · built together ---------- */
  const wall = $('[data-wall]');
  wall.innerHTML = PEOPLE.wall.map((w) => {
    const p = B.byHandle(w.h);
    return `<figure class="wall-item ${w.size || ''}" data-reveal>
      <img src="${B.img(p.images[w.i].src, w.size === 'tall' ? 800 : 600)}" alt="${S.esc(w.cap)} in the ${S.esc(p.title)}" loading="lazy">
      <figcaption><strong>${S.esc(w.cap)}</strong><a href="${S.productURL(p)}">${S.esc(p.title)}</a></figcaption>
    </figure>`;
  }).join('') + `
    <a class="wall-item share" href="mailto:hello@bliss-dept.com?subject=My%20BlissDEPT%20photo" data-reveal>
      <span class="share-oval">${B.icon('plus')}</span>
      <strong class="display">Your photo here</strong>
      <span>Wear it, share it with <b>#ownyourjoy</b> and we’ll add you to the wall.</span>
    </a>`;

  // faces next to the join form: real people from the shop's photos
  $('[data-faces]').innerHTML = PEOPLE.wall.slice(0, 5).map((w) => `<img src="${B.img(B.byHandle(w.h).images[w.i].src, 120)}" alt="">`).join('') + '<span>Join them</span>';

  // vote (prototype: remembered in this browser only)
  const KEY = 'bliss-vote-v1';
  const list = $('[data-vote]');
  const done = $('[data-vote-done]');
  let picked = null;
  try { picked = localStorage.getItem(KEY); } catch (e) {}
  list.innerHTML = PEOPLE.vote.map((v) => `
    <button class="vote-opt" role="radio" aria-checked="false" data-v="${v.id}" style="--c:${v.color}">
      <span class="vo-swatch"></span>
      <span class="vo-text"><strong>${v.name}</strong><small>${v.ref} · ${v.piece}</small></span>
      <span class="vo-check"><i class="vc-plus">${B.icon('plus')}</i><i class="vc-tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></i></span>
    </button>`).join('');
  function markVote() {
    list.querySelectorAll('.vote-opt').forEach((b) => b.setAttribute('aria-checked', b.dataset.v === picked));
    const v = PEOPLE.vote.find((x) => x.id === picked);
    done.hidden = !v;
    if (v) done.innerHTML = `Thank you. You picked <b>${v.name}</b>. We share the result with everyone when voting closes.`;
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    picked = b.dataset.v;
    try { localStorage.setItem(KEY, picked); } catch (err) {}
    markVote();
    B.toast('Vote saved. Thank you!');
  });
  markVote();

  /* ---------- between: the band of words and faces ---------- */
  const faces = PEOPLE.wall.map((w) => B.img(B.byHandle(w.h).images[w.i].src, 260));
  const bandRow = (phrases, offset) => {
    const one = phrases.map((t, i) => `<span>${t}</span><span class="band-face"><img src="${faces[(i + offset) % faces.length]}" alt="" loading="lazy"></span>`).join('');
    return one + one + one;
  };
  const bands = [...document.querySelectorAll('[data-band]')];
  bands[0].innerHTML = bandRow(['Own your joy', 'Made together', 'Worn by real people'], 0);
  bands[1].innerHTML = bandRow(['Rejoice always', 'Cu cine stai la masă?', 'Built with you'], 3);

  /* ---------- the promise: the oval patch gets a real edge (thin layers stacked in depth) ---------- */
  const coinIn = $('[data-coin]');
  const coinEl = $('.coin');
  const RIM = 9;
  coinIn.insertAdjacentHTML('afterbegin', Array.from({ length: RIM * 2 + 1 }, (_, i) => {
    const z = i - RIM;
    return `<i class="rim" style="--z:${z};--b:${(Math.abs(z) / RIM).toFixed(2)}"></i>`;
  }).join(''));

  B.refresh();
  S.reveal();

  /* ---------- scroll scenes (motion.js; skipped with reduced motion) ---------- */
  const Mo = window.Motion;
  if (!Mo.on) return;
  const { gsap, ST, mm } = Mo;

  // hero: as you scroll on, the name sinks, the person steps closer, the rail and card drift away
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
    .to('.par-back, .par-front', { yPercent: 26, ease: 'none', duration: 1 }, 0)
    .to('.par-fig', { yPercent: -5, scale: 1.07, transformOrigin: '50% 100%', ease: 'none', duration: 1 }, 0)
    .to('.hero-glow', { opacity: 0, ease: 'none', duration: 1 }, 0);
  mm.add('(min-width: 861px)', () => {
    gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero-rail', { '--oy': '-90px', opacity: 0, ease: 'none', duration: 0.6 }, 0)
      .to('.hero-card', { '--oy': '-150px', opacity: 0, ease: 'none', duration: 0.6 }, 0)
      .to('.hero-foot', { opacity: 0, ease: 'none', duration: 0.4 }, 0)
      .set({}, {}, 1);
  });

  // the table: the big photo opens up from a smaller frame, the print close-up floats past
  document.querySelectorAll('.tb-photo').forEach((f) => f.removeAttribute('data-reveal'));
  const open = { trigger: '.table', start: 'top 85%', end: 'top 20%', scrub: true };
  gsap.fromTo('.tb-photo.big', { clipPath: 'inset(9% 12% 9% 12% round 80px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: open });
  gsap.fromTo('.tb-photo.big img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { ...open } });
  gsap.fromTo('.tb-photo.small', { y: 170, rotate: 7 }, { y: -50, rotate: -2, ease: 'none', scrollTrigger: { trigger: '.table', start: 'top bottom', end: 'bottom top', scrub: true } });

  // the band: two rows slide in opposite directions with the scroll
  const bandST = { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: 0.5 };
  gsap.fromTo(bands[0], { xPercent: -4 }, { xPercent: -22, ease: 'none', scrollTrigger: bandST });
  gsap.fromTo(bands[1], { xPercent: -22 }, { xPercent: -4, ease: 'none', scrollTrigger: { ...bandST } });

  // built together (desktop): the section holds still and the family slides past, sideways
  mm.add('(min-width: 861px)', () => {
    const sec = $('.community');
    const pin = $('.wall-pin');
    const bar = $('.wall-bar');
    sec.classList.add('has-track');
    const dist = () => Math.max(0, wall.scrollWidth - innerWidth);
    const skew = gsap.quickTo(wall, 'skewX', { duration: 0.6, ease: 'power3' });
    gsap.to(wall, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: pin, pin: true, start: 'top top', end: () => `+=${dist()}`, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (st) => { skew(gsap.utils.clamp(-3, 3, st.getVelocity() / -500)); bar.style.setProperty('--p', st.progress.toFixed(3)); },
        onToggle: (st) => { if (!st.isActive) skew(0); },
      },
    });
    const settle = () => skew(0);
    ST.addEventListener('scrollEnd', settle);
    return () => { ST.removeEventListener('scrollEnd', settle); sec.classList.remove('has-track'); };
  });

  // the promise: the coin rolls in, the verse lights up word by word as you read
  // the oval turns once while it crosses the screen: "Own your joy" on the way in, the logo while you read, then it turns on
  const shadow = $('.coin-shadow');
  gsap.set(coinIn, { rotationX: 12, rotationZ: -4 });
  gsap.fromTo(coinIn, { rotationY: -180 }, {
    rotationY: 180,
    ease: 'none',
    scrollTrigger: { trigger: '.promise-grid', start: 'top 92%', end: 'bottom 8%', scrub: 1 },
    onUpdate() {
      const r = gsap.getProperty(coinIn, 'rotationY');
      const c = Math.abs(Math.cos((r * Math.PI) / 180));
      shadow.style.setProperty('--ss', (0.4 + 0.6 * c).toFixed(3));
      // the light slides across whichever face is turned to you
      const k = ((((r + 90) % 180) + 180) % 180) / 180;
      coinEl.style.setProperty('--sx', `${(100 - k * 100).toFixed(1)}%`);
    },
  });
  gsap.fromTo(coinEl, { scale: 0.84, y: 70 }, { scale: 1, y: -30, ease: 'none', scrollTrigger: { trigger: '.promise', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo(Mo.words($('.verse')), { opacity: 0.12 }, { opacity: 1, stagger: 0.15, ease: 'none', scrollTrigger: { trigger: '.promise', start: 'top 70%', end: 'center 50%', scrub: true } });

  ST.refresh();
})();
