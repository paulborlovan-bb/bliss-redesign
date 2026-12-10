/* BlissDEPT · round 2 "Together" · collection (all pieces / hoodies / tees / crewneck). */
(function () {
  const B = window.Bliss;
  const S = window.Site;
  const PEOPLE = window.BLISS_PEOPLE;
  const $ = (s, r = document) => r.querySelector(s);
  const all = B.products;

  const TYPES = [
    { key: 'all', label: 'All', title: 'All pieces', intro: 'Ten pieces, one message. Heavy fleece and garment-dyed cotton, shown on the people who wear them.' },
    { key: 'Hoodie', label: 'Hoodies', title: 'Hoodies', intro: 'Heavy 400 to 500 gsm fleece, garment dyed and pre-shrunk. Made for the cold months and made to last.' },
    { key: 'T-Shirt', label: 'Tees', title: 'Tees', intro: 'Garment-dyed cotton tees, printed with what we believe. Wear them in the fields, at the table, everywhere.' },
    { key: 'Crewneck', label: 'Crewneck', title: 'Crewneck', intro: 'The 99 ♥ 1, embroidered. Inspired by the parable of the lost sheep: He leaves the 99 to go after the one.' },
  ];
  let type = TYPES.some((t) => t.key === S.params.get('type')) ? S.params.get('type') : 'all';
  let view = 'people';
  let sort = 'featured';

  // faces in the head: real people from the shop's photos
  $('[data-faces]').innerHTML = PEOPLE.wall.slice(0, 4).map((w) => `<img src="${B.img(B.byHandle(w.h).images[w.i].src, 120)}" alt="">`).join('');

  const chips = $('[data-chips]');
  chips.innerHTML = TYPES.map((t) => {
    const n = t.key === 'all' ? all.length : all.filter((p) => p.kind === t.key).length;
    return `<button role="tab" data-type="${t.key}" aria-selected="false">${t.label}<small>${n}</small></button>`;
  }).join('');

  function sorted(list) {
    const l = [...list];
    if (sort === 'low') l.sort((a, b) => a.price - b.price);
    else if (sort === 'high') l.sort((a, b) => b.price - a.price);
    else if (sort === 'new') l.sort((a, b) => Number(S.isNew(b)) - Number(S.isNew(a)));
    else l.sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || Number(S.isNew(b)) - Number(S.isNew(a)));
    return l;
  }

  function storyTile() {
    const p = B.byHandle('life-lately-t-shirt');
    return `<a class="col-story" href="home.html#community" data-reveal>
      <img src="${B.img(p.images[4].src, 1000)}" alt="Meli and Clau on a Sunday walk, wearing the Life Lately tee" loading="lazy">
      <span class="cs-copy">
        <span class="eyebrow">The BlissDEPT family</span>
        <strong class="display">Worn together.</strong>
        <span>Meet the people who wear it, share yours, and vote on the next drop.</span>
        <span class="link-arrow">See the community ${B.icon('arrow')}</span>
      </span>
    </a>`;
  }

  function render() {
    const t = TYPES.find((x) => x.key === type);
    const list = sorted(type === 'all' ? all : all.filter((p) => p.kind === type));
    $('[data-title]').textContent = t.title;
    window.Motion.rise($('[data-title]'), { now: true, stagger: 0.08 });
    $('[data-crumb]').textContent = t.title;
    $('[data-intro]').textContent = t.intro;
    document.title = `BlissDEPT · ${t.title}`;
    $('[data-count]').textContent = `${list.length} ${list.length === 1 ? 'piece' : 'pieces'}${list.some((p) => p.soldOut) ? ` · ${list.filter((p) => p.soldOut).length} sold out` : ''}`;
    const cards = list.map((p) => S.card(p, { view }));
    if (type === 'all' && sort === 'featured' && cards.length > 4) cards.splice(4, 0, storyTile());
    $('[data-grid]').innerHTML = cards.join('');
    chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.type === type));
    document.querySelectorAll('.hdr-nav a, .menu-sheet a').forEach((a) => {
      const u = new URL(a.href, location.href);
      const on = u.pathname.endsWith('collection.html') && (u.searchParams.get('type') || 'all') === type;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    S.reveal();
    if (window.Motion.on) window.Motion.ST.refresh();
  }

  chips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    type = b.dataset.type;
    const u = new URL(location.href);
    if (type === 'all') u.searchParams.delete('type'); else u.searchParams.set('type', type);
    history.replaceState(null, '', u);
    render();
  });
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    view = b.dataset.view;
    document.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    render();
  }));
  $('[data-sort]').addEventListener('change', (e) => { sort = e.target.value; render(); });

  render();
})();
