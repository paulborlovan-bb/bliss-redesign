/* BlissDEPT · round 2 "Together" · shared layout for home, collection and product.
   Header, footer, prototype bar, scroll reveals and the people-first product card.
   Needs data/products.js, data/people.js and assets/js/shop.js first. */
(function () {
  const B = window.Bliss;
  const PEOPLE = window.BLISS_PEOPLE;
  const page = document.body.dataset.page || '';
  const params = new URLSearchParams(location.search);

  /* ---------- helpers ---------- */
  const photos = (p) => {
    const set = PEOPLE.photos[p.handle] || { people: [p.model ?? 0], flat: [p.packshot ?? 0] };
    return {
      people: set.people.map((i) => p.images[i]).filter(Boolean),
      flat: set.flat.map((i) => p.images[i]).filter(Boolean),
    };
  };
  const productURL = (p) => `product.html?p=${encodeURIComponent(p.handle)}`;
  const kindLabel = { Hoodie: 'Hoodies', 'T-Shirt': 'Tees', Crewneck: 'Crewneck' };
  const isNew = (p) => (p.tags || []).some((t) => t.startsWith('drop-'));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // keep "T-Shirt" on one line in big titles
  const titleHTML = (t) => esc(t).replace(/T-shirt/i, '<span class="nw">$&</span>');

  /* ---------- the card: a person first, the flat photo on hover ---------- */
  function card(p, opt = {}) {
    const ph = photos(p);
    const first = opt.view === 'flat' ? (ph.flat[0] || ph.people[0]) : (ph.people[0] || ph.flat[0]);
    const second = opt.view === 'flat' ? (ph.people[0] || ph.flat[1]) : (ph.flat[0] || ph.people[1]);
    const sizes = p.sizes.map((s) => `<button class="size size-sm" ${s.available ? '' : 'disabled'} data-add="${esc(p.handle)}" data-size="${s.size}" aria-label="Add size ${s.size}">${s.size}</button>`).join('');
    const tag = p.soldOut ? '<span class="card-tag sold">Sold out</span>' : isNew(p) ? '<span class="card-tag">New drop</span>' : '';
    return `
      <article class="card ${opt.view === 'flat' ? 'is-flat' : ''}" style="--a:${p.accent}" data-reveal>
        <div class="card-frame">
          <a class="card-media" href="${productURL(p)}" aria-label="${esc(p.title)}">
            <img class="im1" src="${B.img(first.src, 700)}" alt="${esc(p.title)}" loading="lazy" decoding="async">
            ${second ? `<img class="im2" src="${B.img(second.src, 700)}" alt="" loading="lazy" decoding="async">` : ''}
            ${tag}
          </a>
          ${p.soldOut ? '' : `<div class="card-quick glass-strong"><span class="eyebrow">Quick add</span><div class="sizes">${sizes}</div></div>`}
        </div>
        <div class="card-info">
          <a href="${productURL(p)}"><h3>${titleHTML(p.title)}</h3></a>
          <span class="card-price">${B.price(p.price)}</span>
        </div>
        <div class="card-sub"><i style="background:${p.accent}"></i>${p.kind} · ${p.fit} fit</div>
      </article>`;
  }

  /* ---------- header ---------- */
  const nav = [
    { href: 'collection.html', label: 'Shop all', on: page === 'collection' && !params.get('type') },
    { href: 'collection.html?type=Hoodie', label: 'Hoodies', on: page === 'collection' && params.get('type') === 'Hoodie' },
    { href: 'collection.html?type=T-Shirt', label: 'Tees', on: page === 'collection' && params.get('type') === 'T-Shirt' },
    { href: 'home.html#community', label: 'Community', on: false },
  ];
  const navHTML = nav.map((n) => `<a href="${n.href}"${n.on ? ' aria-current="page"' : ''}>${n.label}</a>`).join('');
  const hdr = document.querySelector('[data-site-header]');
  if (hdr) {
    hdr.className = 'hdr';
    hdr.innerHTML = `
      <a class="hdr-logo" href="home.html" aria-label="BlissDEPT home"><span data-logo></span></a>
      <nav class="hdr-nav glass" aria-label="Main">${navHTML}</nav>
      <div class="hdr-actions">
        <button class="icon-btn theme-toggle" data-theme-toggle aria-label="Switch light or dark"></button>
        <button class="icon-btn" data-cart-open data-icon="bag" aria-label="Open bag"><span class="count-badge" data-cart-count>0</span></button>
        <button class="icon-btn menu-btn" data-icon="menu" aria-label="Menu" aria-expanded="false" data-menu-btn></button>
      </div>
      <nav class="menu-sheet glass-strong" aria-label="Menu" data-menu>${navHTML}<a href="home.html#story">Our story</a></nav>`;
    const btn = hdr.querySelector('[data-menu-btn]');
    const sheet = hdr.querySelector('[data-menu]');
    btn.addEventListener('click', () => {
      const open = sheet.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
    });
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) { sheet.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
    const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- footer ---------- */
  const ftr = document.querySelector('[data-site-footer]');
  if (ftr) {
    ftr.className = 'ftr';
    ftr.innerHTML = `
      <div class="ftr-top">
        <div class="ftr-brand"><span data-logo></span><p>Christian streetwear from Romania, made for the people who wear it.</p></div>
        <nav aria-label="Shop"><b class="eyebrow">Shop</b><a href="collection.html">All pieces</a><a href="collection.html?type=Hoodie">Hoodies</a><a href="collection.html?type=T-Shirt">Tees</a><a href="collection.html?type=Crewneck">Crewneck</a></nav>
        <nav aria-label="Help"><b class="eyebrow">Help</b><a href="https://www.bliss-dept.com/policies/shipping-policy" target="_blank" rel="noopener">Shipping &amp; returns</a><a href="https://www.bliss-dept.com/pages/faqs-policies" target="_blank" rel="noopener">FAQ</a><a href="mailto:hello@bliss-dept.com">hello@bliss-dept.com</a></nav>
        <nav aria-label="Community"><b class="eyebrow">Community</b><a href="home.html#community">Share your photo</a><a href="home.html#vote">Vote on the next drop</a><a href="home.html#join">Join the family</a></nav>
      </div>
      <div class="ftr-word display" aria-hidden="true">Own your joy</div>
      <div class="ftr-bottom"><span>© 2026 BlissDEPT</span><span>We ship worldwide from Romania · prices in RON</span></div>`;
  }

  /* ---------- prototype bar ---------- */
  const bar = document.createElement('nav');
  bar.className = 'proto-bar glass-strong';
  bar.setAttribute('aria-label', 'Prototype');
  const firstProduct = 'product.html?p=hell-lost';
  bar.innerHTML = `<a href="index.html">Round 1</a><span class="sep"></span>
    <a href="home.html"${page === 'home' ? ' aria-current="page"' : ''}>Home</a>
    <a href="collection.html"${page === 'collection' ? ' aria-current="page"' : ''}>Collection</a>
    <a href="${page === 'product' ? location.search ? 'product.html' + location.search : firstProduct : firstProduct}"${page === 'product' ? ' aria-current="page"' : ''}>Product</a>
    <span class="sep"></span><button class="icon-btn theme-toggle" data-theme-toggle aria-label="Switch light or dark"></button>`;
  document.body.appendChild(bar);

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window && !B.reduced
    ? new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    : null;
  function reveal(root = document) {
    root.querySelectorAll('[data-reveal]:not(.in)').forEach((el) => { if (io) io.observe(el); else el.classList.add('in'); });
  }

  /* ---------- page tone: the section in the middle of the screen sets the page background (see site.css) ---------- */
  function tones() {
    const els = [...document.querySelectorAll('body [data-tone]')];
    if (!els.length) return;
    const html = document.documentElement;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting && html.dataset.tone !== e.target.dataset.tone) html.dataset.tone = e.target.dataset.tone; });
    }, { rootMargin: '-48% 0px -48% 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- simple email forms (prototype: no data leaves the page) ---------- */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-join]');
    if (!f) return;
    e.preventDefault();
    f.classList.add('done');
    B.toast(f.dataset.join || 'You’re in. Welcome to the family.');
    f.reset();
  });

  B.refresh();
  window.Site = { photos, productURL, card, reveal, tones, kindLabel, isNew, esc, titleHTML, params };
  const ready = () => { reveal(); tones(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
