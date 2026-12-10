/* BlissDEPT · round 2 "Together" · home page. */
(function () {
  const B = window.Bliss;
  const S = window.Site;
  const PEOPLE = window.BLISS_PEOPLE;
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement;

  /* ---------- 1 · hero: real people cut out in front of the words, page colour follows what they wear ---------- */
  const cutSrc = (h) => `assets/img/people/${PEOPLE.cut[h]}.webp`;
  const moments = PEOPLE.moments.map((m) => ({ ...m, p: B.byHandle(m.h) })).filter((m) => m.p && PEOPLE.cut[m.h]);
  const figs = [...document.querySelectorAll('.hero-figure .fig')];
  const dots = $('[data-dots]');
  const look = $('[data-look]');
  let cur = -1, layer = 0, timer = null, paused = false;
  const DURATION = 5600;

  dots.innerHTML = moments.map((m, i) => `<button role="tab" aria-label="${S.esc(m.who)}" aria-selected="false" data-i="${i}"><i></i></button>`).join('');
  const preload = (i) => { const im = new Image(); im.src = cutSrc(moments[(i + moments.length) % moments.length].h); };

  function setAccent(c, instant) {
    if (!instant) { root.style.setProperty('--accent', c); return; }
    root.style.transition = 'none';
    root.style.setProperty('--accent', c);
    void root.offsetWidth;
    root.style.transition = '';
  }

  function show(i, instant) {
    const n = (i + moments.length) % moments.length;
    if (n === cur) return;
    cur = n;
    const m = moments[cur];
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
    setAccent(m.p.accent, instant);
    $('[data-who-where]').textContent = `${m.who} · ${m.where}`;
    const ph = S.photos(m.p);
    const thumb = ph.flat[0] || ph.people[0];
    $('[data-look-img]').src = B.img(thumb.src, 160);
    $('[data-look-name]').textContent = m.p.title;
    $('[data-look-price]').textContent = m.p.soldOut ? 'Sold out' : B.price(m.p.price);
    look.href = S.productURL(m.p);
    dots.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-selected', k === cur));
    preload(cur + 1);
    restart();
  }
  function restart() {
    clearTimeout(timer);
    dots.style.setProperty('--dur', `${DURATION}ms`);
    dots.classList.remove('run'); void dots.offsetWidth; dots.classList.add('run');
    if (!paused && !B.reduced) timer = setTimeout(() => show(cur + 1), DURATION);
  }
  dots.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) show(Number(b.dataset.i)); });
  const hero = $('.hero');
  const setPaused = (v) => { paused = v; dots.classList.toggle('paused', v); if (v) clearTimeout(timer); else restart(); };
  new IntersectionObserver(([e]) => setPaused(!e.isIntersecting)).observe(hero);
  document.addEventListener('visibilitychange', () => setPaused(document.hidden));
  show(0, true);

  /* gentle depth: the person and the words drift a little with the pointer */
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

  B.refresh();
  S.reveal();
})();
