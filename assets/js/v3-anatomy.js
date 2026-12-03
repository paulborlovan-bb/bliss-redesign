/* Direction C · DEPARTMENT — exploded 3D view of the selected piece (Three.js).
   Four thin rounded plates: cut-out garment on frosted glass, print close-up, detail close-up, spec card.
   Scroll (window.V3.anat.p, set by the pinned ScrollTrigger in v3.js) tilts the stack to an isometric
   angle, pulls the plates apart, steps through each layer, then puts it back together. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const B = window.Bliss;
const V3 = window.V3;
const stageEl = document.querySelector('[data-anat-stage]');
const canvas = document.querySelector('[data-anat-canvas]');
const labelsEl = document.querySelector('[data-anat-labels]');
const viewEl = document.querySelector('[data-anat-view]');
const sepEl = document.querySelector('[data-anat-sep]');
const reduced = B.reduced;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  document.querySelector('[data-anat-fallback]').hidden = false;
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, .1, 100);
camera.position.set(0, 0, 11);

const root = new THREE.Group();
const stack = new THREE.Group();
stack.rotation.order = 'XYZ';
root.add(stack);
scene.add(root);

/* ---------- lights ---------- */
const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1414, 1.1);
const key = new THREE.DirectionalLight(0xffffff, 1.7);
key.position.set(4, 6, 6);
const rim = new THREE.DirectionalLight(0xc9302c, 3.2);
rim.position.set(-5, -2.5, -6);
const rim2 = new THREE.PointLight(0xc9302c, 14, 0, 1);
rim2.position.set(3.5, -1.5, -2.5);
scene.add(hemi, key, rim, rim2);

/* ---------- geometry ---------- */
const W = 2.6, T = .07, R = .17;
const plateGeo = new RoundedBoxGeometry(W, T, W, 5, R);
const faceGeo = new THREE.PlaneGeometry(W * .93, W * .93);
faceGeo.rotateX(-Math.PI / 2);
const outlineGeo = (() => {
  const s = new THREE.Shape();
  const h = W / 2 + .004, r = R;
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
  const pts = s.getPoints(18).map((p) => new THREE.Vector3(p.x, T / 2 + .004, p.y));
  return new THREE.BufferGeometry().setFromPoints(pts);
})();

const TH = {
  dark: { plate: 0x171313, glass: 0x564a4a, glassOp: .4, em: 0x000000, line: 0xd8403a, lineOp: .5, hemi: 1.1, rim: 3.2, axis: 0xffffff, axisOp: .16, card: '#141111', ink: '#F5F1EB', dim: 'rgba(245,241,235,.45)', grid: 'rgba(255,255,255,.06)' },
  light: { plate: 0xffffff, glass: 0xf3f3f1, glassOp: .62, em: 0x9a9a98, line: 0xa42325, lineOp: .55, hemi: 1.5, rim: 1.6, axis: 0x000000, axisOp: .14, card: '#FFFFFF', ink: '#0F0F0F', dim: 'rgba(15,15,15,.45)', grid: 'rgba(0,0,0,.06)' },
};
const th = () => TH[B.theme.get() === 'dark' ? 'dark' : 'light'];

const layers = [];
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group();
  const isGlass = i === 0;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x171313, roughness: isGlass ? .18 : .45, metalness: isGlass ? .05 : .18, transparent: isGlass, opacity: isGlass ? .5 : 1, depthWrite: !isGlass });
  const body = new THREE.Mesh(plateGeo, bodyMat);
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, opacity: 0, depthWrite: false });
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.y = T / 2 + .002;
  face.renderOrder = 2;
  const line = new THREE.LineLoop(outlineGeo, new THREE.LineBasicMaterial({ color: 0xd8403a, transparent: true, opacity: .5 }));
  g.add(body, face, line);
  g.userData = { body, face, line, lift: 0 };
  stack.add(g);
  layers.push(g);
}
// dashed centre axis through the stack
const axisGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 3.1, 0), new THREE.Vector3(0, -3.1, 0)]);
const axis = new THREE.Line(axisGeo, new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: .06, gapSize: .08, transparent: true, opacity: .16 }));
axis.computeLineDistances();
stack.add(axis);

/* ---------- textures ---------- */
const TEX = 1024;
const roundClip = (x, s) => {
  const r = s * (R / W) * 1.08;
  x.beginPath();
  x.roundRect(0, 0, s, s, r);
  x.clip();
};
const makeTex = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
};
function loadImg(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}
async function photoTex(src, fy = .5) {
  const im = await loadImg(B.img(src, 900));
  const c = document.createElement('canvas');
  c.width = c.height = TEX;
  const x = c.getContext('2d');
  roundClip(x, TEX);
  const s = Math.min(im.naturalWidth, im.naturalHeight);
  const sx = (im.naturalWidth - s) / 2;
  const sy = Math.max(0, Math.min(im.naturalHeight - s, (im.naturalHeight - s) * fy));
  x.drawImage(im, sx, sy, s, s, 0, 0, TEX, TEX);
  // thin inner frame
  x.strokeStyle = 'rgba(255,255,255,.18)';
  x.lineWidth = 3;
  x.beginPath(); x.roundRect(10, 10, TEX - 20, TEX - 20, TEX * (R / W)); x.stroke();
  return makeTex(c);
}
async function cutTex(handle) {
  const cut = (await V3.cropCut(handle)).canvas;
  const c = document.createElement('canvas');
  c.width = c.height = TEX;
  const x = c.getContext('2d');
  const k = Math.min(TEX * .86 / cut.width, TEX * .86 / cut.height);
  const w = cut.width * k, h = cut.height * k;
  x.drawImage(cut, (TEX - w) / 2, (TEX - h) / 2 + 10, w, h);
  return makeTex(c);
}
function specTex(handle) {
  const t = th();
  const d = V3.D[handle];
  const p = B.byHandle(handle);
  const c = document.createElement('canvas');
  c.width = c.height = TEX;
  const x = c.getContext('2d');
  roundClip(x, TEX);
  x.fillStyle = t.card; x.fillRect(0, 0, TEX, TEX);
  x.strokeStyle = t.grid; x.lineWidth = 2;
  for (let i = 64; i < TEX; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, TEX); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(TEX, i); x.stroke(); }
  x.fillStyle = t.dim;
  x.font = '500 30px "JetBrains Mono", monospace';
  x.fillText('04 / FINISH', 72, 104);
  x.textAlign = 'right';
  x.fillText(p.kind.toUpperCase(), TEX - 72, 104);
  x.textAlign = 'left';
  x.fillStyle = t.ink;
  x.font = '700 400px "Barlow Condensed", sans-serif';
  const nw = x.measureText(d.gsm).width;
  x.fillText(d.gsm, 60, 560);
  x.fillStyle = '#C9302C';
  x.font = '700 130px "Barlow Condensed", sans-serif';
  x.fillText('GSM', 60 + nw + 24, 560);
  x.fillStyle = t.ink;
  x.font = '500 34px "JetBrains Mono", monospace';
  ['100% COTTON', 'GARMENT DYED', 'PRE-SHRUNK', p.fit.toUpperCase() + ' FIT'].forEach((l, i) => x.fillText(l, 72, 760 + i * 52));
  x.fillStyle = t.dim;
  x.font = '500 26px "JetBrains Mono", monospace';
  x.textAlign = 'right';
  x.fillText('BLISS DEPT.', TEX - 72, TEX - 76);
  return makeTex(c);
}

let texJob = 0;
async function loadProduct(handle) {
  const job = ++texJob;
  const d = V3.D[handle];
  const p = B.byHandle(handle);
  await document.fonts.ready;
  const maps = await Promise.all([
    cutTex(handle),
    photoTex(p.images[d.tex.print.i].src, d.tex.print.fy),
    photoTex(p.images[d.tex.detail.i].src, d.tex.detail.fy),
    Promise.resolve(specTex(handle)),
  ]).catch((e) => { console.warn('anatomy textures', e); return null; });
  if (!maps || job !== texJob) return;
  layers.forEach((g, i) => {
    const m = g.userData.face.material;
    const old = m.map;
    m.map = maps[i];
    m.needsUpdate = true;
    m.opacity = 1;
    if (old) old.dispose();
  });
  pulse = 1;
  buildLabels(handle);
  dirty = true;
}

/* ---------- HTML labels next to each plate ---------- */
let labelEls = [];
function buildLabels(handle) {
  const L = V3.layers(handle);
  labelsEl.innerHTML = L.map((l) => `<div class="anat-label"><span class="dot"></span><div class="tx"><b><em>${l.n}</em>${l.k.toUpperCase()}</b><span>${l.v}</span></div></div>`).join('');
  labelEls = [...labelsEl.children];
}

/* ---------- theme ---------- */
function applyTheme() {
  const t = th();
  layers.forEach((g, i) => {
    const { body, line } = g.userData;
    body.material.color.setHex(i === 0 ? t.glass : t.plate);
    if (i === 0) body.material.opacity = t.glassOp;
    body.material.emissive.setHex(t.em);
    line.material.color.setHex(t.line);
    line.material.opacity = t.lineOp;
  });
  axis.material.color.setHex(t.axis);
  axis.material.opacity = t.axisOp;
  hemi.intensity = t.hemi;
  rim.intensity = t.rim;
  const sm = layers[3].userData.face.material;
  if (sm.map) { const old = sm.map; sm.map = specTex(V3.current); sm.needsUpdate = true; old.dispose(); }
  dirty = true;
}
window.addEventListener('theme:change', applyTheme);
window.addEventListener('v3:product', (e) => loadProduct(e.detail));

/* ---------- size ---------- */
let vw = 1, vh = 1, zNear = 8, zFar = 11, narrow = false, offX = 0;
function resize() {
  const r = stageEl.getBoundingClientRect();
  vw = Math.max(1, r.width); vh = Math.max(1, r.height);
  renderer.setSize(vw, vh, false);
  camera.aspect = vw / vh;
  // fit the exploded stack (≈5.6 units tall, ≈4.4 wide) with room for labels on the right
  // phone: the stack moves left so the labels get their own column on the right
  narrow = vw < 560;
  const needH = 7.1, needW = narrow ? 6.1 : 7.8;
  offX = narrow ? -1.05 : 0;
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  zFar = Math.max(needH / (2 * tan), needW / (2 * tan * camera.aspect));
  // front view: the single plate fills most of the stage
  zNear = Math.max(W * 1.45 / (2 * tan), W * 1.3 / (2 * tan * camera.aspect));
  camera.updateProjectionMatrix();
  dirty = true;
}
new ResizeObserver(resize).observe(stageEl);

/* ---------- pointer parallax ---------- */
const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
stageEl.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const r = stageEl.getBoundingClientRect();
  ptr.tx = (e.clientX - r.left) / r.width - .5;
  ptr.ty = (e.clientY - r.top) / r.height - .5;
});
stageEl.addEventListener('pointerleave', () => { ptr.tx = 0; ptr.ty = 0; });

/* ---------- loop ---------- */
let visible = false, dirty = true, sp = V3.anat.p, pulse = 0, lastActive = -2;
const lerp = (a, b, t) => a + (b - a) * t;
const v = new THREE.Vector3();
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const clock = new THREE.Clock();

function frame() {
  const dt = Math.min(.05, clock.getDelta());
  const time = clock.elapsedTime;
  sp = lerp(sp, V3.anat.p, reduced ? 1 : 1 - Math.pow(.0015, dt));
  const s = V3.anatState(sp);
  ptr.x = lerp(ptr.x, ptr.tx, .06);
  ptr.y = lerp(ptr.y, ptr.ty, .06);

  // orientation: front (faces the camera) → isometric
  stack.rotation.x = lerp(Math.PI / 2, .58, s.tilt);
  stack.rotation.y = lerp(0, .62, s.tilt);
  stack.rotation.z = 0;
  root.rotation.y = ptr.x * .35 + (reduced ? 0 : Math.sin(time * .35) * .04 * s.tilt);
  root.rotation.x = ptr.y * .18;
  if (!reduced && s.tilt < .05) stack.position.y = Math.sin(time * 1.2) * .05; else stack.position.y = lerp(stack.position.y, 0, .1);

  const open = Math.max(s.tilt, s.explode);
  camera.position.z = lerp(zNear, zFar, open);
  root.position.x = offX * open;

  // separation
  const gap = lerp(T + .012, 1.34, s.explode);
  const faceIn = Math.max(0, Math.min(1, s.explode / .25));
  pulse = Math.max(0, pulse - dt * 2.2);
  const sc = 1 - Math.sin(pulse * Math.PI) * .04;
  stack.scale.setScalar(sc);
  layers.forEach((g, i) => {
    const on = s.active === i;
    g.userData.lift = lerp(g.userData.lift, on ? .22 : 0, .12);
    g.position.y = (1.5 - i) * gap + g.userData.lift;
    g.userData.line.material.opacity = (on ? 1 : th().lineOp) * (.35 + .65 * Math.max(s.explode, s.tilt));
    if (g.userData.face.material.map) g.userData.face.material.opacity = i === 0 ? 1 : faceIn;
    if (i === 0) g.userData.body.material.opacity = lerp(.94, th().glassOp, faceIn);
    g.visible = i === 0 || faceIn > .01 || s.tilt > .02;
  });
  axis.material.opacity = th().axisOp * s.explode;
  axis.scale.y = .4 + s.explode * .9;

  renderer.render(scene, camera);

  // labels: to the right of each plate's right-most corner on screen
  const show = Math.max(0, Math.min(1, (s.explode - .35) / .4));
  layers.forEach((g, i) => {
    const el = labelEls[i];
    if (!el) return;
    let best = null;
    corners.forEach(([cx, cz]) => {
      v.set(cx * W / 2, T / 2, cz * W / 2);
      g.localToWorld(v);
      v.project(camera);
      const x = (v.x * .5 + .5) * vw, y = (-v.y * .5 + .5) * vh;
      if (!best || x > best.x) best = { x, y };
    });
    const maxX = vw - el.offsetWidth - 6;
    const x = Math.min(best.x + 10, maxX);
    el.style.transform = `translate(${x}px, ${best.y - el.offsetHeight / 2}px)`;
    el.style.opacity = show;
    el.classList.toggle('on', s.active === i);
  });

  if (s.active !== lastActive) { V3.setActive(s.active); lastActive = s.active; }
  viewEl.textContent = s.tilt < .15 ? 'FRONT' : s.tilt > .85 ? 'ISOMETRIC' : 'ROTATING';
  sepEl.textContent = `${String(Math.round(s.explode * 100)).padStart(3, '0')}%`;
  dirty = false;
}

function loop() {
  if (visible && !document.hidden) frame();
  requestAnimationFrame(loop);
}
new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) clock.getDelta(); }, { rootMargin: '120px' }).observe(stageEl);

resize();
applyTheme();
loadProduct(V3.current);
requestAnimationFrame(loop);
