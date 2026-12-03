/* Direction B · the traveling 3D BlissDEPT oval badge (Three.js).
   One full-screen fixed canvas. Position is given in SCREEN pixels (st.x, st.y = centre, st.w = width),
   so the scroll timeline can aim it at real page elements. Two "magnets":
   st.a0      0..1 pulls it onto the hero anchor element (follows it while it scrolls),
   st.attach  0..1 pulls it onto the patch marker on the photo (and to its size). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const RX = 1;
const RY = 0.418;           // same ratio as the 2D logo (220 × 92)
const DEPTH = 0.07;
const BEV_T = 0.055;
const BEV_S = 0.045;

function faceTexture(renderer) {
  const W = 2048;
  const H = Math.round(W * RY / RX);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  const ink = '#F3E9DA';
  x.clearRect(0, 0, W, H);
  // inner ring (like the cream merrow line on the real patch)
  x.strokeStyle = ink;
  x.lineWidth = 26;
  x.beginPath();
  x.ellipse(W / 2, H / 2, W / 2 * 0.905, H / 2 * 0.80, 0, 0, Math.PI * 2);
  x.stroke();
  // script word
  x.shadowColor = 'rgba(0,0,0,.35)';
  x.shadowBlur = 14;
  x.shadowOffsetY = 8;
  x.fillStyle = ink;
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  x.font = `${Math.round(H * 0.47)}px Yellowtail, cursive`;
  x.fillText('Blissdept', W / 2 + W * 0.005, H * 0.6);
  // swash under the word
  x.lineWidth = 22;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(W * 0.27, H * 0.7);
  x.quadraticCurveTo(W * 0.52, H * 0.8, W * 0.76, H * 0.66);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

function ellipseShape(rx, ry, n = 160) {
  // build from points without repeating the first one (absellipse leaves a seam notch at angle 0)
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(new THREE.Vector2(Math.cos(a) * rx, Math.sin(a) * ry));
  }
  return new THREE.Shape(pts);
}

function faceGeometry() {
  const g = new THREE.ShapeGeometry(ellipseShape(RX, RY), 96);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (p.getX(i) + RX) / (2 * RX), (p.getY(i) + RY) / (2 * RY));
  }
  uv.needsUpdate = true;
  return g;
}

export async function createBadge(canvas, { theme = 'dark', st: stIn = null } = {}) {
  try { await document.fonts.load('80px Yellowtail'); } catch (e) {}
  await document.fonts.ready;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 4, 6);
  const rim = new THREE.DirectionalLight(0xffd9c2, 1.4);
  rim.position.set(4, -2, -5);
  scene.add(key, rim);

  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(ellipseShape(RX, RY), {
      depth: DEPTH, bevelEnabled: true, bevelThickness: BEV_T, bevelSize: BEV_S, bevelSegments: 10, curveSegments: 128,
    }).translate(0, 0, -DEPTH / 2),
    new THREE.MeshPhysicalMaterial({
      color: 0x9E1F22, roughness: 0.5, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.25,
      sheen: 0.18, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xc8302c),
    }),
  );
  const tex = faceTexture(renderer);
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: tex, transparent: true, roughness: 0.55, clearcoat: 0.4, clearcoatRoughness: 0.3,
    bumpMap: tex, bumpScale: 3, depthWrite: false,
  });
  const fg = faceGeometry();
  const front = new THREE.Mesh(fg, faceMat);
  front.position.z = DEPTH / 2 + BEV_T + 0.003;
  const back = new THREE.Mesh(fg, faceMat);
  back.rotation.y = Math.PI;
  back.position.z = -(DEPTH / 2 + BEV_T + 0.003);

  const group = new THREE.Group();
  group.add(body, front, back);
  scene.add(group);

  const st = stIn || { x: innerWidth / 2, y: innerHeight / 2, w: 300, rx: 0, ry: 0, rz: 0, opacity: 0, a0: 0, attach: 0, idle: 1 };
  let anchorEl = null;
  let markerEl = null;
  let vw = 0;
  let vh = 0;
  let visible = false;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === vw && h === vh) return;
    vw = w;
    vh = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function setTheme(t) {
    renderer.toneMappingExposure = t === 'light' ? 1.02 : 0.95;
    scene.environmentIntensity = t === 'light' ? 0.6 : 0.5;
    key.intensity = t === 'light' ? 2.2 : 1.9;
    rim.intensity = t === 'light' ? 0.7 : 1.5;
  }
  setTheme(theme);

  const lerp = (a, b, t) => a + (b - a) * t;
  function rectCenter(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
  }

  function render(time = 0) {
    const op = st.opacity;
    canvas.style.opacity = op.toFixed(3);
    if (op <= 0.002) {
      if (visible) { visible = false; renderer.clear(); }
      return;
    }
    visible = true;
    resize();
    let x = st.x;
    let y = st.y;
    let w = st.w;
    if (anchorEl && st.a0 > 0) {
      const a = rectCenter(anchorEl);
      x = lerp(x, a.x, st.a0); y = lerp(y, a.y, st.a0); w = lerp(w, a.w, st.a0);
    }
    if (markerEl && st.attach > 0) {
      const m = rectCenter(markerEl);
      x = lerp(x, m.x, st.attach); y = lerp(y, m.y, st.attach); w = lerp(w, m.w, st.attach);
    }
    const hh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const ww = hh * camera.aspect;
    group.position.set((x / vw - 0.5) * ww, (0.5 - y / vh) * hh, 0);
    const s = (w / vw) * ww / (2 * (RX + BEV_S));
    group.scale.setScalar(Math.max(s, 0.0001));
    const idle = st.idle * (1 - st.attach);
    const t = time;
    group.rotation.set(
      st.rx + Math.sin(t * 0.9) * 0.08 * idle,
      st.ry + Math.sin(t * 0.55) * 0.16 * idle,
      st.rz + Math.sin(t * 0.7) * 0.03 * idle,
    );
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => { vw = 0; resize(); });
  resize();

  return {
    st,
    render,
    setTheme,
    setAnchor(el) { anchorEl = el; },
    setMarker(el) { markerEl = el; },
  };
}
