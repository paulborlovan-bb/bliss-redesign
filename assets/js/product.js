/* BlissDEPT · round 2 "Together" · product page (product.html?p=<handle>). */
(function () {
  const B = window.Bliss;
  const S = window.Site;
  const PEOPLE = window.BLISS_PEOPLE;
  const $ = (s, r = document) => r.querySelector(s);
  const p = B.byHandle(S.params.get('p')) || B.byHandle('hell-lost');
  const ph = S.photos(p);
  const desc = p.description;

  document.title = `${p.title} · BlissDEPT`;
  // the page takes the colour of the piece straight away (no fade from the default colour)
  const html = document.documentElement;
  html.style.transition = 'none';
  html.style.setProperty('--accent', p.accent);
  void html.offsetWidth;
  html.style.transition = '';

  /* ---------- copy taken from the real product description ---------- */
  const gsm = (desc.match(/(\d{3})\s?gsm/i) || [])[1];
  function fitNote() {
    if (/runs small/i.test(desc)) return 'Runs small. We suggest one size up.';
    if (/true to size/i.test(desc)) return 'True to size. Take your usual size.';
    if (/falls wide/i.test(desc)) return 'Our signature oversized fit, cut to fall wide. Take your usual size for the loose look.';
    if (/oversized/i.test(desc)) return 'Our signature oversized fit. Take your usual size for the relaxed look.';
    return 'Take your usual size.';
  }
  function details() {
    const d = [];
    d.push(`${p.material}${gsm && !p.material.includes(gsm) ? `, ${gsm} gsm` : ''}`);
    if (/garment dyed/i.test(desc)) d.push('Garment dyed and pre-shrunk');
    if (/oval patch/i.test(desc)) d.push('Embroidered BlissDEPT oval patch on the chest');
    if (/embroidered sheep/i.test(desc)) d.push('Embroidered sheep and playing-card details on the chest');
    const place = desc.match(/(?:graphics|branding) sit[s]? (?:at|to) the (back|chest)/i) || desc.match(/print,? (back|chest) placement/i);
    if (place) d.push(`Print on the ${place[1].toLowerCase()}`);
    if (/hand-drawn print on the back/i.test(desc)) d.push('Large hand-drawn print on the back: a chapel in the woods');
    if (/embroidered logo on the chest/i.test(desc)) d.push('Embroidered logo on the chest');
    if (/silicone/i.test(desc)) d.push('Silicone detail on the sleeve');
    if (/kangaroo pocket/i.test(desc)) d.push('Kangaroo pocket');
    if (/half-zip/i.test(desc)) d.push('Half zip');
    if (/100% co/i.test(desc)) d.push('100% cotton');
    d.push(`${p.fit} fit`);
    return d;
  }
  function story() {
    return desc.split(/\.+\s+/)
      .slice(1)
      .filter((s) => s && !/signature collection|composition|^\d+%|^\d+\s?gsm/i.test(s))
      .slice(0, 4)
      .map((s) => s.replace(/\s*100% cotton.*$/i, '').trim())
      .filter(Boolean)
      .join('. ')
      .replace(/\.?$/, '.');
  }

  /* ---------- top ---------- */
  const kindA = $('[data-crumb-kind]');
  kindA.textContent = S.kindLabel[p.kind] || p.kind;
  kindA.href = `collection.html?type=${encodeURIComponent(p.kind)}`;
  $('[data-crumb-title]').textContent = p.title;
  $('[data-kind]').textContent = `${p.kind} · ${p.fit} fit`;
  $('[data-title]').innerHTML = S.titleHTML(p.title);
  window.Motion.rise($('[data-title]'), { now: true, delay: 0.1 });
  $('[data-price]').textContent = B.price(p.price);
  $('[data-short]').textContent = p.short;
  $('[data-fit]').textContent = fitNote();
  $('[data-details]').innerHTML = details().map((x) => `<li>${S.esc(x)}</li>`).join('');
  $('[data-story]').textContent = story();

  const avail = p.sizes.filter((s) => s.available).map((s) => s.size);
  const stock = $('[data-stock]');
  if (!avail.length) { stock.textContent = 'Sold out'; stock.classList.add('out'); }
  else if (avail.length === p.sizes.length) stock.textContent = 'In stock';
  else { stock.textContent = `Left: ${avail.join(', ')}`; stock.classList.add('low'); }

  /* ---------- gallery: people first ---------- */
  const shots = [...ph.people, ...ph.flat];
  const FIRST = 6;
  const gal = $('[data-gallery]');
  const more = $('[data-gal-more]');
  function renderGallery(all) {
    const list = all ? shots : shots.slice(0, FIRST);
    gal.innerHTML = list.map((im, i) => `<figure class="gal-item"><img src="${B.img(im.src, i < 2 ? 1100 : 800)}" alt="${S.esc(p.title)}, photo ${i + 1}" ${i > 1 ? 'loading="lazy"' : ''} decoding="async"></figure>`).join('');
    more.hidden = all || shots.length <= FIRST;
    more.textContent = `Show all ${shots.length} photos`;
    $('[data-gal-count]').textContent = `1 / ${list.length}`;
  }
  more.addEventListener('click', () => renderGallery(true));
  gal.addEventListener('scroll', () => {
    const w = gal.firstElementChild?.getBoundingClientRect().width || 1;
    $('[data-gal-count]').textContent = `${Math.round(gal.scrollLeft / (w + 8)) + 1} / ${gal.children.length}`;
  }, { passive: true });
  renderGallery(false);

  /* ---------- size + add ---------- */
  let size = avail[0] || null;
  const sizesEl = $('[data-sizes]');
  const addBtn = $('[data-add-btn]');
  const stAdd = $('[data-st-add]');
  sizesEl.innerHTML = p.sizes.map((s) => `<button class="size" role="radio" ${s.available ? '' : 'disabled'} aria-checked="false" aria-pressed="false" data-sz="${s.size}">${s.size}</button>`).join('');
  function markSize() {
    sizesEl.querySelectorAll('[data-sz]').forEach((b) => { const on = b.dataset.sz === size; b.setAttribute('aria-pressed', on); b.setAttribute('aria-checked', on); });
    $('[data-size-pick]').textContent = size ? `Size ${size}` : '';
    const label = p.soldOut || !size ? 'Sold out' : `Add to bag · ${B.price(p.price)}`;
    addBtn.textContent = label;
    addBtn.disabled = p.soldOut || !size;
    stAdd.textContent = p.soldOut || !size ? 'Sold out' : 'Add to bag';
    stAdd.disabled = addBtn.disabled;
    $('[data-st-meta]').textContent = `${B.price(p.price)}${size ? ` · ${size}` : ''}`;
  }
  sizesEl.addEventListener('click', (e) => { const b = e.target.closest('[data-sz]'); if (b && !b.disabled) { size = b.dataset.sz; markSize(); } });
  const add = () => { if (size && B.cart.add(p.handle, size)) setTimeout(B.openCart, 250); };
  addBtn.addEventListener('click', add);
  stAdd.addEventListener('click', add);
  $('[data-notify]').hidden = !(p.soldOut || !avail.length);
  markSize();

  // sticky bar when the main button scrolls away
  const sticky = $('[data-sticky]');
  $('[data-st-img]').src = B.img((ph.people[0] || ph.flat[0]).src, 160);
  $('[data-st-title]').textContent = p.title;
  new IntersectionObserver(([e]) => {
    const show = !e.isIntersecting && e.boundingClientRect.top < 0;
    sticky.classList.toggle('show', show);
    sticky.setAttribute('aria-hidden', !show);
  }).observe(addBtn);

  /* ---------- what it says ---------- */
  const line = p.short.replace(/\.$/, '');
  $('[data-says]').innerHTML = `<span>${S.esc(line)}</span><span>${S.esc(line)}</span>`;
  $('[data-says-line]').textContent = p.short;
  const sayImg = ph.people[1] || ph.people[0] || ph.flat[0];
  const sayEl = $('[data-says-img]');
  sayEl.alt = `${p.title}, worn`;
  if (PEOPLE.cut[p.handle]) {
    // a real person, cut out ahead of time (assets/img/people), standing in front of the words
    const fig = $('.says-oval');
    fig.classList.add('is-person');
    fig.style.setProperty('--sink', PEOPLE.sink[p.handle] || '0%');
    sayEl.src = `assets/img/people/${PEOPLE.cut[p.handle]}.webp`;
  } else if (p.packshot !== null && p.packshot !== undefined) {
    // studio photos on white: cut the person out so they stand in front of the words (Scripture)
    $('.says-oval').classList.add('is-cut');
    B.cutoutURL(sayImg.src, 1000).then((u) => { sayEl.src = u; }).catch(() => { sayEl.src = B.img(sayImg.src, 900); });
  } else {
    sayEl.src = B.img(sayImg.src, 900);
  }

  /* ---------- the family: community photos from the other pieces ---------- */
  const fam = PEOPLE.wall.filter((w) => w.h !== p.handle);
  $('[data-fam]').innerHTML = fam.map((w) => {
    const q = B.byHandle(w.h);
    return `<a class="fam-item" href="${S.productURL(q)}"><img src="${B.img(q.images[w.i].src, 600)}" alt="${S.esc(w.cap)} in the ${S.esc(q.title)}" loading="lazy"><span><strong>${S.esc(w.cap)}</strong>${S.esc(q.title)}</span></a>`;
  }).join('') + `<a class="fam-item share" href="mailto:hello@bliss-dept.com?subject=${encodeURIComponent(`My ${p.title}`)}"><span class="share-oval">${B.icon('plus')}</span><strong class="display">Wearing yours?</strong><span>Send us a photo, or share it with <b>#ownyourjoy</b>.</span></a>`;

  /* ---------- more ---------- */
  const others = B.products.filter((x) => x.handle !== p.handle);
  const pick = [...others.filter((x) => x.kind === p.kind && !x.soldOut), ...others.filter((x) => x.kind !== p.kind && !x.soldOut), ...others.filter((x) => x.soldOut)].slice(0, 4);
  $('[data-more]').innerHTML = pick.map((x) => S.card(x)).join('');

  B.refresh();
  S.reveal();

  /* ---------- scroll scenes (motion.js; skipped with reduced motion) ---------- */
  const Mo = window.Motion;
  if (!Mo.on) return;
  const { gsap, ST, mm } = Mo;
  // gallery (desktop): each photo drifts a little inside its frame
  let drift = [];
  const galDrift = () => {
    drift.forEach((t) => t.revert());
    drift = [];
    if (!matchMedia('(min-width: 961px)').matches) return;
    gal.querySelectorAll('.gal-item img').forEach((im) => {
      drift.push(gsap.fromTo(im, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    });
  };
  mm.add('(min-width: 961px)', () => { galDrift(); return () => { drift.forEach((t) => t.revert()); drift = []; }; });
  more.addEventListener('click', () => { galDrift(); ST.refresh(); });
  // what it says: the person rises in front of the words as the band comes up
  if (document.querySelector('.says-oval.is-person')) {
    gsap.fromTo('.says-oval', { '--rise': '140px', '--rs': 0.9 }, { '--rise': '0px', '--rs': 1, ease: 'none', scrollTrigger: { trigger: '.says', start: 'top bottom', end: 'center 60%', scrub: true } });
  }
  ST.refresh();
})();
