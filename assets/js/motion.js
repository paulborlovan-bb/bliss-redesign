/* BlissDEPT · round 2 "Together" · scroll motion shared by all pages.
   Smooth scrolling (Lenis) + GSAP ScrollTrigger, headings that rise word by word, the footer word.
   Page scripts add their own scenes through window.Motion. Off with prefers-reduced-motion
   (or if the CDN scripts did not load): the pages then work exactly as before. */
(function () {
  const B = window.Bliss;
  const M = { on: false, rise: () => {}, words: () => [] };
  window.Motion = M;
  if (!window.gsap || !window.ScrollTrigger || B.reduced) return;

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  Object.assign(M, { on: true, gsap, ST: ScrollTrigger, mm: gsap.matchMedia() });
  document.documentElement.classList.add('motion');

  /* ---------- smooth scroll ---------- */
  if (window.Lenis) {
    const lenis = new window.Lenis({
      lerp: 0.1,
      smoothWheel: true,
      anchors: { offset: -70 },
      // the bag, quick view and menu scroll on their own
      prevent: (node) => !!(node.closest && node.closest('.b-drawer, .b-modal, [data-menu]')),
    });
    M.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // hold the page still while the bag or quick view is open
    new MutationObserver(() => {
      if (document.querySelector('.b-scrim.open')) lenis.stop(); else lenis.start();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- split a heading into words, keeping <em>, <br> and spans ---------- */
  M.words = (el) => {
    if (!el) return [];
    if (el.dataset.split) return [...el.querySelectorAll('.mw-i')];
    el.dataset.split = '1';
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'mw';
            w.innerHTML = '<span class="mw-i"></span>';
            w.firstChild.textContent = t;
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('mw')) {
          walk(n);
        }
      });
    };
    walk(el);
    return [...el.querySelectorAll('.mw-i')];
  };

  /* ---------- headings rise word by word when they come into view ---------- */
  M.rise = (el, opt = {}) => {
    if (!el) return;
    el.removeAttribute('data-split');
    const words = M.words(el);
    gsap.fromTo(words, { yPercent: 115 }, {
      yPercent: 0,
      duration: opt.duration || 1.1,
      ease: 'expo.out',
      stagger: opt.stagger || 0.06,
      delay: opt.delay || 0,
      scrollTrigger: opt.now ? undefined : { trigger: el, start: 'top 88%', once: true },
    });
  };
  document.querySelectorAll('main .h2').forEach((h) => M.rise(h));

  /* ---------- footer: "Own your joy" rises letter by letter as the page ends ---------- */
  const fw = document.querySelector('.ftr-word');
  if (fw) {
    fw.innerHTML = [...fw.textContent].map((c) => (c === ' ' ? '<span class="fw-sp"> </span>' : `<span class="fw-c">${c}</span>`)).join('');
    gsap.fromTo(fw.querySelectorAll('.fw-c'), { yPercent: 100 }, {
      yPercent: 0, ease: 'none', stagger: 0.04,
      scrollTrigger: { trigger: fw, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
    });
  }

  /* layout settles after fonts and images: measure the scenes again */
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
