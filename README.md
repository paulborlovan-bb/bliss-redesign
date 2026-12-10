# BlissDEPT · shop redesign prototype

## Round 2 · Together (10 December 2026)

The client liked Halo (A) and Scripture (B). Round 2 merges them, puts people and the community first, and is calmer.

- `home.html` · home: real people in the oval with giant words (Scripture), the page colour follows what they wear (Halo); new drop on people; "Who do you sit at the table with?"; "Built together" (photo wall, vote on the next design, join); the oval + Philippians 4:4
- `collection.html` · collection (`?type=Hoodie`, `T-Shirt`, `Crewneck`): people-first cards, flat-photo switch, sort, community tile in the grid
- `product.html?p=<handle>` · product: people-first gallery, size + fit note from the real description, details, shipping and returns from the live policy, "What it says", the family strip, related pieces, sticky add bar

Shared: `assets/css/site.css` + `assets/js/site.js` (header, footer, card, reveals), `data/people.js` (which photos show people, hero moments, wall, example vote options).

Open points: vote options are examples; names on photos (Meli, Clau, Elias) come from the photo file names (confirm with BlissDEPT); no Instagram link on the live shop, so the community uses #ownyourjoy.

## Round 1 · 3 December 2026

Three directions for the bliss-dept.com home page, each with a light and a dark version:

- `v1.html` · A · Halo
- `v2.html` · B · Scripture
- `v3.html` · C · Department

`index.html` links to everything. Products, photos, prices and stock come from the live store (read 3 December 2026). Checkout opens the live store's cart. The logo is a placeholder redraw.

Local preview: `node serve.mjs 8786`, then open http://127.0.0.1:8786/
