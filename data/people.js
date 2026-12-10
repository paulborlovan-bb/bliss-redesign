// Round 2 · "Together": people-first photo picks, layered on top of products.js.
// All photos are the shop's own (Shopify CDN). Indices point into each product's images[].
// people = photos of a person wearing the piece, best first. flat = flat lay / packshot / close-up.
// Names (Meli, Clau, Elias) come from the photo file names on the live shop: check with BlissDEPT before launch.
window.BLISS_PEOPLE = {
  photos: {
    'crewneck-99-♥-1':              { people: [6, 3, 5, 4], flat: [0, 2] },
    'bliss-dept-patch-zip-hoodie':  { people: [1, 0, 4, 3, 5, 6], flat: [2] },
    'cu-cine-stai-la-masa-t-shirt': { people: [16, 4, 0, 2, 6, 7, 10, 13], flat: [3, 1, 5] },
    'jesus-saves-t-shirt':          { people: [1, 3, 0, 4, 5, 6, 7, 8], flat: [2] },
    'life-lately-t-shirt':          { people: [0, 4, 3, 1, 2], flat: [5] },
    'roada-duhului-t-shirt':        { people: [0, 2, 1, 4, 5, 6, 8, 9, 10, 11, 12], flat: [3] },
    'left-the-99':                  { people: [3, 1, 2, 4], flat: [0, 5, 6, 7] },
    'pasion-heart':                 { people: [2, 5, 3, 4], flat: [0, 8, 1, 6, 7] },
    'hell-lost':                    { people: [2, 1, 4, 3], flat: [0, 8, 5, 6, 7, 9] },
    'talk-to-jesus-t-shirt':        { people: [4, 2, 3, 1], flat: [0, 5, 6] },
  },

  // Hero: the oval shows real people, the page takes the colour of what they wear.
  moments: [
    { h: 'life-lately-t-shirt',          i: 4,  who: 'Meli & Clau',  where: 'Sunday walk',   pos: '50% 38%' },
    { h: 'crewneck-99-♥-1',              i: 6,  who: 'Around the table', where: 'Christmas eve', pos: '50% 30%' },
    { h: 'jesus-saves-t-shirt',          i: 1,  who: 'In the wheat',  where: 'Summer',       pos: '50% 30%' },
    { h: 'bliss-dept-patch-zip-hoodie',  i: 1,  who: 'In the woods',  where: 'Autumn',       pos: '50% 35%' },
    { h: 'cu-cine-stai-la-masa-t-shirt', i: 16, who: 'Elias',         where: 'Family first', pos: '50% 35%' },
  ],

  // Home · "Built together" photo wall.
  wall: [
    { h: 'life-lately-t-shirt',          i: 4,  cap: 'Meli & Clau', size: 'tall' },
    { h: 'crewneck-99-♥-1',              i: 3,  cap: 'Around the table' },
    { h: 'bliss-dept-patch-zip-hoodie',  i: 4,  cap: 'In the woods' },
    { h: 'cu-cine-stai-la-masa-t-shirt', i: 13, cap: 'Family days', size: 'tall' },
    { h: 'roada-duhului-t-shirt',        i: 0,  cap: 'Clau' },
    { h: 'jesus-saves-t-shirt',          i: 3,  cap: 'Out in the fields' },
    { h: 'cu-cine-stai-la-masa-t-shirt', i: 0,  cap: 'Elias' },
  ],

  // Home · "Help design the next drop". EXAMPLE options only: the team sets the real ones.
  vote: [
    { id: 'psalm-23', name: 'Psalm 23',     ref: 'The Lord is my shepherd', piece: 'Heavyweight tee · cream',  color: '#E6DDCC' },
    { id: 'prodigal', name: 'The Prodigal', ref: 'Luke 15:20',              piece: 'Hoodie · washed black',    color: '#2A2523' },
    { id: 'salt',     name: 'Salt & Light', ref: 'Matthew 5:13–14',         piece: 'Crewneck · forest green',  color: '#4E5A45' },
  ],
};
