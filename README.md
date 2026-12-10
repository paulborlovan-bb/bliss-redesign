# BlissDEPT · shop redesign prototype

## Round 2 · Together (10 December 2026)

The client liked Halo (A) and Scripture (B). Round 2 merges them, puts people and the community first, and is calmer.

- `home.html` · home: pick a piece on the rail (like Halo and Scripture); a real person wearing it, cut out of the shop photos, stands in front of its name in giant letters, the page takes its colour, and the card has size + add to bag; autoplay stops once someone picks; new drop on people; "Who do you sit at the table with?"; "Built together" (photo wall, vote on the next design, join); the coin + Philippians 4:4
- `collection.html` · collection (`?type=Hoodie`, `T-Shirt`, `Crewneck`): people-first cards, flat-photo switch, sort, community tile in the grid
- `product.html?p=<handle>` · product: people-first gallery, size + fit note from the real description, details, shipping and returns from the live policy, "What it says", the family strip, related pieces, sticky add bar

Shared: `assets/css/site.css` + `assets/js/site.js` (header, footer, card, reveals, page tone), `data/people.js` (which photos show people, cut-outs, hero moments, wall, example vote options).

Page tone: sections carry `data-tone` (accent, base, warm, sand). The section crossing the middle of the screen sets the tone on `<html>`, and the whole page background eases to that colour, so sections have no edges or gradients of their own.

Cut-outs: `assets/img/people/*.webp` are made from the shop's own photos with Apple Vision (subject lift), using `tools/cutout.m`:

```
clang -isysroot /Library/Developer/CommandLineTools/SDKs/MacOSX26.5.sdk -fobjc-arc -framework Foundation -framework Vision -framework CoreImage -framework CoreVideo -framework CoreGraphics tools/cutout.m -o cutout
./cutout photo.jpg out.png          # prints the box and whether the person touches the bottom or sides
cwebp -q 80 -alpha_q 85 -m 6 -resize 0 1600 out.png -o assets/img/people/<handle>__<index>.webp
```

Open points: vote options are examples; names on photos (Meli, Clau, Elias) come from the photo file names (confirm with BlissDEPT); no Instagram link on the live shop, so the community uses #ownyourjoy.

## Round 1 · 3 December 2026

Three directions for the bliss-dept.com home page, each with a light and a dark version:

- `v1.html` · A · Halo
- `v2.html` · B · Scripture
- `v3.html` · C · Department

`index.html` links to everything. Products, photos, prices and stock come from the live store (read 3 December 2026). Checkout opens the live store's cart. The logo is a placeholder redraw.

Local preview: `node serve.mjs 8786`, then open http://127.0.0.1:8786/

## Scroll motion (round 2)

`assets/js/motion.js` is shared by home, collection and product. It loads after GSAP 3.13 + ScrollTrigger and Lenis 1.3.4 (jsdelivr CDN, same as round 1) and exposes `window.Motion` (`on`, `gsap`, `ST`, `mm`, `lenis`, `rise(el)`, `words(el)`).

- Smooth scrolling with Lenis; it stops while the bag or quick view is open and leaves the drawer, modal and menu to scroll on their own.
- Every `main .h2` rises word by word; the footer "Own your joy" rises letter by letter at the end of the page.
- Home: the hero name sinks while the person steps closer and the rail and card drift away. The table photo opens up from a smaller frame, and the print close-up floats past. A band of words and faces slides in two directions. On desktop (≥861px) the "Built together" wall pins and slides sideways, with a light skew from scroll speed and a progress bar. The oval patch (front: logo, back: "Own your joy", an edge of 19 thin layers stacked in depth so it has real thickness) turns once while it crosses the screen, with a light that slides across it and a shadow that narrows when it is edge-on; the verse lights up word by word.
- Product: the title rises, the gallery photos drift inside their frames on desktop, and the person in "What it says" rises in front of the words.
- Collection: smooth scrolling, and the title rises on every filter change.
- With `prefers-reduced-motion` (or if the CDN is down) `Motion.on` is false and none of this runs: the pages behave exactly as before.
