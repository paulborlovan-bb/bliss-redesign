/* BlissDEPT redesign — shared shop logic for all three home variations.
   Needs data/products.js first. Exposes window.Bliss:
   products, byHandle, img, price, cart (add/remove/setQty/count/subtotal/checkoutUrl),
   openCart, closeCart, quickView, toast, theme (get/set/toggle), cutout, cutoutURL,
   firstSize, reduced, logoSVG, icon.
   Wiring by attributes (works for elements added later too):
   [data-cart-open]            opens the cart drawer
   [data-cart-count]           shows the number of items
   [data-quick="handle"]       opens the quick view
   [data-add="handle"] [data-size="M"]  adds straight to the cart (size optional: first in stock)
   [data-theme-toggle]         switches light/dark
   [data-logo]                 gets the logo svg
   Events on window: "cart:change", "theme:change". */
(function () {
  const STORE = 'https://www.bliss-dept.com';
  const products = window.BLISS_PRODUCTS || [];
  const byHandle = (h) => products.find((p) => p.handle === h);
  const img = (src, w = 900) => `${src}?width=${w}`;
  const price = (n) => `${Math.round(n)} RON`;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const firstSize = (p) => (p.sizes.find((s) => s.available) || {}).size || null;

  /* ---------- icons ---------- */
  const I = {
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    sun: '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
    moon: '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    arrowL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 8h16M4 16h16"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
  };
  const icon = (name) => I[name] || '';

  /* Placeholder redraw of the BlissDEPT oval script badge (the real logo only exists inside the
     hero video on bliss-dept.com). Replace with the brand's own file when we get it. */
  const logoSVG = (opts = {}) => {
    const fill = opts.fill || 'var(--red)';
    const ink = opts.ink || '#F3E9DA';
    return `<svg viewBox="0 0 220 92" role="img" aria-label="BlissDEPT"><ellipse cx="110" cy="46" rx="108" ry="44" fill="${fill}"/><ellipse cx="110" cy="46" rx="100" ry="37" fill="none" stroke="${ink}" stroke-width="2"/><text x="110" y="58" text-anchor="middle" font-family="Yellowtail, cursive" font-size="40" fill="${ink}">Blissdept</text><path d="M58 66c30 6 74 6 108-2" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  };

  /* ---------- theme ---------- */
  const theme = {
    get: () => document.documentElement.getAttribute('data-theme') || 'light',
    set(t) {
      document.documentElement.setAttribute('data-theme', t);
      try { localStorage.setItem('bliss-theme', t); } catch (e) {}
      window.dispatchEvent(new CustomEvent('theme:change', { detail: t }));
    },
    toggle() { theme.set(theme.get() === 'dark' ? 'light' : 'dark'); },
  };
  // ?theme=dark|light wins, then the saved choice, then the page's own default (data-theme on <html>).
  (function initTheme() {
    const q = new URLSearchParams(location.search).get('theme');
    let saved = null;
    try { saved = localStorage.getItem('bliss-theme'); } catch (e) {}
    const t = q || saved;
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
    else if (!document.documentElement.getAttribute('data-theme')) document.documentElement.setAttribute('data-theme', 'light');
  })();

  /* ---------- cart ---------- */
  const KEY = 'bliss-cart-v1';
  let items = [];
  try { items = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { items = []; }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('cart:change', { detail: { items: items.slice() } }));
  };
  const cart = {
    get items() { return items.slice(); },
    add(handle, size, qty = 1) {
      const p = byHandle(handle);
      if (!p) return false;
      size = size || firstSize(p);
      const v = p.sizes.find((s) => s.size === size);
      if (!v || !v.available) { toast('That size is sold out'); return false; }
      const line = items.find((i) => i.handle === handle && i.size === size);
      if (line) line.qty += qty; else items.push({ handle, size, id: v.id, qty });
      save();
      toast(`Added · ${p.title} · ${size}`, img(p.images[0].src, 120));
      return true;
    },
    setQty(handle, size, qty) {
      const line = items.find((i) => i.handle === handle && i.size === size);
      if (!line) return;
      line.qty = qty;
      if (line.qty <= 0) items = items.filter((i) => i !== line);
      save();
    },
    remove(handle, size) { cart.setQty(handle, size, 0); },
    count: () => items.reduce((a, i) => a + i.qty, 0),
    subtotal: () => items.reduce((a, i) => a + (byHandle(i.handle)?.price || 0) * i.qty, 0),
    // Shopify cart permalink: opens the live store's real cart/checkout with these items.
    checkoutUrl: () => `${STORE}/cart/${items.map((i) => `${i.id}:${i.qty}`).join(',')}`,
  };

  /* ---------- toast ---------- */
  let toastEl, toastTimer;
  function toast(msg, thumb) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'b-toast glass-strong';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = (thumb ? `<img src="${thumb}" alt="">` : '') + `<span>${msg}</span>`;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  /* ---------- scrim, drawer, modal ---------- */
  let scrim, drawer, modal, lastFocus;
  function ensureShell() {
    if (scrim) return;
    scrim = document.createElement('div');
    scrim.className = 'b-scrim';
    scrim.addEventListener('click', closeAll);
    drawer = document.createElement('aside');
    drawer.className = 'b-drawer glass-strong';
    drawer.setAttribute('aria-label', 'Your bag');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = `<header><h2>Your bag</h2><button class="icon-btn" data-close aria-label="Close bag">${I.close}</button></header><div class="items"></div><footer><div class="sum"><span>Subtotal</span><span data-subtotal>0 RON</span></div><div class="note">Shipping and taxes are calculated at checkout.</div><a class="btn btn-red" data-checkout href="#">Checkout ${I.arrow}</a></footer>`;
    modal = document.createElement('div');
    modal.className = 'b-modal glass-strong';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    document.body.append(scrim, drawer, modal);
    drawer.querySelector('[data-close]').addEventListener('click', closeAll);
    drawer.addEventListener('click', (e) => {
      const b = e.target.closest('[data-q]');
      if (!b) return;
      const line = items.find((i) => i.handle === b.dataset.h && i.size === b.dataset.s);
      if (line) cart.setQty(line.handle, line.size, line.qty + Number(b.dataset.q));
    });
    renderCart();
  }
  function renderCart() {
    if (!drawer) return;
    const list = drawer.querySelector('.items');
    if (!items.length) {
      list.innerHTML = `<div class="b-empty"><strong>Empty for now</strong>Pick something that says what you believe.</div>`;
    } else {
      list.innerHTML = items.map((i) => {
        const p = byHandle(i.handle);
        if (!p) return '';
        return `<div class="b-item"><img src="${img(p.images[0].src, 200)}" alt=""><div><div class="t">${p.title}</div><div class="m">Size ${i.size}</div><div class="qty"><button data-q="-1" data-h="${i.handle}" data-s="${i.size}" aria-label="One less">${I.minus}</button><span>${i.qty}</span><button data-q="1" data-h="${i.handle}" data-s="${i.size}" aria-label="One more">${I.plus}</button></div></div><div class="p">${price(p.price * i.qty)}</div></div>`;
      }).join('');
      list.querySelectorAll('.qty svg').forEach((s) => { s.style.width = '14px'; s.style.height = '14px'; });
    }
    drawer.querySelector('[data-subtotal]').textContent = price(cart.subtotal());
    const co = drawer.querySelector('[data-checkout]');
    co.href = items.length ? cart.checkoutUrl() : '#';
    co.toggleAttribute('aria-disabled', !items.length);
    co.style.opacity = items.length ? '' : '.45';
    co.style.pointerEvents = items.length ? '' : 'none';
  }
  function updateCounts(bump) {
    const n = cart.count();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = n;
      el.classList.toggle('has', n > 0);
      if (bump && n > 0) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    });
  }
  function openCart() {
    ensureShell();
    lastFocus = document.activeElement;
    renderCart();
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    scrim.classList.add('open');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    window.__lenis?.stop?.();
    setTimeout(() => drawer.querySelector('[data-close]').focus(), 50);
  }
  function closeAll() {
    if (!scrim) return;
    scrim.classList.remove('open');
    drawer.classList.remove('open');
    modal.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    modal.setAttribute('aria-hidden', 'true');
    window.__lenis?.start?.();
    lastFocus?.focus?.();
  }
  function quickView(handle) {
    ensureShell();
    const p = byHandle(handle);
    if (!p) return;
    lastFocus = document.activeElement;
    let size = firstSize(p);
    const gal = p.images.slice(0, 8);
    modal.innerHTML = `
      <button class="icon-btn close" data-close aria-label="Close">${I.close}</button>
      <div class="gal"><img data-main src="${img(gal[0].src, 1100)}" alt="${p.title}">
        <div class="thumbs glass">${gal.map((g, n) => `<button data-i="${n}" aria-label="Photo ${n + 1}" aria-current="${n === 0}"><img src="${img(g.src, 120)}" alt=""></button>`).join('')}</div></div>
      <div class="info">
        <div class="eyebrow">${p.kind} · ${p.fit}</div>
        <h3>${p.title}</h3>
        <div class="price">${price(p.price)}</div>
        <p>${p.description.split('. ').slice(0, 3).join('. ').replace(/\.?$/, '.')}</p>
        <div class="meta"><span>${p.material}</span><span>${p.fit} fit</span></div>
        <div><div class="eyebrow" style="margin-bottom:10px">Size</div><div class="sizes">${p.sizes.map((s) => `<button class="size" ${s.available ? '' : 'disabled'} aria-pressed="${s.size === size}" data-sz="${s.size}">${s.size}</button>`).join('')}</div></div>
        <button class="btn btn-red" data-qv-add ${p.soldOut ? 'disabled' : ''}>${p.soldOut ? 'Sold out' : `Add to bag · ${price(p.price)}`}</button>
        <a class="eyebrow" href="${p.url}" target="_blank" rel="noopener" style="text-decoration:underline;text-underline-offset:4px">See it on the current shop</a>
      </div>`;
    modal.querySelector('[data-close]').addEventListener('click', closeAll);
    modal.querySelectorAll('.thumbs button').forEach((b) => b.addEventListener('click', () => {
      modal.querySelector('[data-main]').src = img(gal[b.dataset.i].src, 1100);
      modal.querySelectorAll('.thumbs button').forEach((x) => x.setAttribute('aria-current', x === b));
    }));
    modal.querySelectorAll('[data-sz]').forEach((b) => b.addEventListener('click', () => {
      size = b.dataset.sz;
      modal.querySelectorAll('[data-sz]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    }));
    modal.querySelector('[data-qv-add]').addEventListener('click', () => {
      if (cart.add(p.handle, size)) { closeAll(); setTimeout(openCart, 250); }
    });
    drawer.classList.remove('open');
    scrim.classList.add('open');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    window.__lenis?.stop?.();
    setTimeout(() => modal.querySelector('[data-close]').focus(), 50);
  }

  /* ---------- cut-out: remove the white studio background from a packshot ----------
     Flood-fills from the image border through light, grey pixels. Light pixels become transparent,
     the grey floor shadow becomes a soft see-through black shadow. Dark garments stop the fill,
     so white prints inside the garment stay. Needs CORS (Shopify CDN sends it). */
  const cutCache = new Map();
  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.decoding = 'async';
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }
  function cutout(src, w = 900, opt = {}) {
    const key = `${src}|${w}|${JSON.stringify(opt)}`;
    if (cutCache.has(key)) return cutCache.get(key);
    const job = loadImage(img(src, w)).then((im) => {
      const W = im.naturalWidth, H = im.naturalHeight;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, W, H);
      const a = d.data;
      const lo = opt.lo ?? 150;           // lightest grey still counted as background/shadow
      const sat = opt.sat ?? 26;          // max colourfulness of background pixels
      const seen = new Uint8Array(W * H);
      const stack = [];
      const isBg = (i) => {
        const r = a[i * 4], g = a[i * 4 + 1], b = a[i * 4 + 2];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        return (r + g + b) / 3 >= lo && mx - mn <= sat;
      };
      for (let X = 0; X < W; X++) { stack.push(X, (H - 1) * W + X); }
      for (let Y = 0; Y < H; Y++) { stack.push(Y * W, Y * W + W - 1); }
      while (stack.length) {
        const i = stack.pop();
        if (seen[i] || !isBg(i)) continue;
        seen[i] = 1;
        const X = i % W, Y = (i / W) | 0;
        if (X > 0) stack.push(i - 1);
        if (X < W - 1) stack.push(i + 1);
        if (Y > 0) stack.push(i - W);
        if (Y < H - 1) stack.push(i + W);
      }
      const shadow = opt.shadow ?? 0.75;
      for (let i = 0; i < W * H; i++) {
        const p = i * 4;
        if (seen[i]) {
          const lum = (a[p] + a[p + 1] + a[p + 2]) / 3;
          const t = Math.max(0, Math.min(1, (250 - lum) / (250 - lo)));
          a[p] = a[p + 1] = a[p + 2] = 0;
          a[p + 3] = Math.round(255 * Math.pow(t, 1.6) * shadow);
        } else {
          // soften the 1px rim next to the background (it is half white)
          const X = i % W, Y = (i / W) | 0;
          const nb = (X > 0 && seen[i - 1]) || (X < W - 1 && seen[i + 1]) || (Y > 0 && seen[i - W]) || (Y < H - 1 && seen[i + W]);
          if (nb) {
            const lum = (a[p] + a[p + 1] + a[p + 2]) / 3;
            if (lum > 120) {
              const k = Math.max(.25, 1 - (lum - 120) / 135);
              a[p + 3] = Math.round(255 * k);
              a[p] *= .55; a[p + 1] *= .55; a[p + 2] *= .55;
            }
          }
        }
      }
      x.putImageData(d, 0, 0);
      return c;
    });
    cutCache.set(key, job);
    return job;
  }
  const urlCache = new Map();
  function cutoutURL(src, w = 900, opt = {}) {
    const key = `${src}|${w}|${JSON.stringify(opt)}`;
    if (!urlCache.has(key)) {
      urlCache.set(key, cutout(src, w, opt).then((c) => new Promise((r) => c.toBlob((b) => r(URL.createObjectURL(b)), 'image/png'))));
    }
    return urlCache.get(key);
  }

  /* ---------- wiring ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-cart-open],[data-quick],[data-add],[data-theme-toggle]');
    if (!t) return;
    if (t.hasAttribute('data-cart-open')) { e.preventDefault(); openCart(); }
    else if (t.hasAttribute('data-quick')) { e.preventDefault(); quickView(t.dataset.quick); }
    else if (t.hasAttribute('data-add')) { e.preventDefault(); cart.add(t.dataset.add, t.dataset.size); }
    else if (t.hasAttribute('data-theme-toggle')) { e.preventDefault(); theme.toggle(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  window.addEventListener('cart:change', () => { renderCart(); updateCounts(true); });
  function fillStatic() {
    document.querySelectorAll('[data-logo]:not([data-filled])').forEach((el) => { el.innerHTML = logoSVG(); el.classList.add('bliss-logo'); el.setAttribute('data-filled', ''); });
    document.querySelectorAll('[data-icon]:not([data-filled])').forEach((el) => { el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)); el.setAttribute('data-filled', ''); });
    document.querySelectorAll('[data-theme-toggle]:not([data-filled])').forEach((el) => { el.insertAdjacentHTML('afterbegin', I.sun + I.moon); el.setAttribute('data-filled', ''); });
    updateCounts(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillStatic); else fillStatic();

  window.Bliss = { products, byHandle, img, price, cart, openCart, closeCart: closeAll, quickView, toast, theme, cutout, cutoutURL, firstSize, reduced, logoSVG, icon, refresh: fillStatic, STORE };
})();
