/* Direction A · Halo — the floating 3D product.
   One fixed, transparent WebGL canvas over the page. The product (a cut-out packshot on a
   slightly bent, breathing plane) follows DOM "anchors": it sits in the hero stage, then glides
   into the pinned "Turn it around" section while that section scrolls in. */
import * as THREE from 'three';

const VERT = /* glsl */`
  uniform float uTime;
  uniform float uBend;
  uniform float uWave;
  varying vec2 vUv;
  varying float vSlope;
  void main() {
    vUv = uv;
    vec3 p = position;
    float x = p.x;
    float y = p.y;
    float w1 = sin(y * 5.0 + uTime * 1.25) * 0.010;
    float w2 = sin(x * 6.0 + y * 2.0 + uTime * 0.9) * 0.009;
    p.z += -x * x * uBend + (w1 + w2) * uWave;
    vSlope = -2.0 * x * uBend + cos(x * 6.0 + y * 2.0 + uTime * 0.9) * 0.054 * uWave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform vec3 uRim;
  uniform float uRimAmt;
  uniform float uSheen;
  uniform float uSheenPos;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vSlope;
  void main() {
    vec2 uv = vUv;
    if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
    vec4 c = texture2D(uMap, uv);
    float a = c.a;
    if (a < 0.003) discard;
    vec2 o = uTexel * 7.0;
    float n = texture2D(uMap, uv + vec2(o.x, 0.0)).a + texture2D(uMap, uv - vec2(o.x, 0.0)).a
            + texture2D(uMap, uv + vec2(0.0, o.y)).a + texture2D(uMap, uv - vec2(0.0, o.y)).a;
    float body = smoothstep(0.55, 0.95, a);
    float rim = clamp(body - n * 0.25, 0.0, 1.0) * body;
    vec3 col = c.rgb;
    col *= 1.0 + vSlope * 0.55;
    float d = (uv.x - uSheenPos) * 2.6 + (uv.y - 0.5) * 0.9;
    col += exp(-d * d * 4.0) * uSheen * 0.10 * body;
    col += uRim * rim * uRimAmt;
    gl_FragColor = vec4(col, a * uOpacity);
  }
`;

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 32, 0, 128, 32, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.save();
  x.scale(1, 0.25);
  x.fillRect(0, 0, 256, 256);
  x.restore();
  return new THREE.CanvasTexture(c);
}

export function createStage({ canvas, products, getAnchors, theme = 'light' }) {
  const gsap = window.gsap;
  const reduced = window.Bliss.reduced;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const isTouch = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.75 : 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const D = 10;
  camera.position.z = D;

  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  scene.add(group);

  const uniforms = {
    uMap: { value: null },
    uTexel: { value: new THREE.Vector2(1 / 900, 1 / 1100) },
    uTime: { value: 0 },
    uBend: { value: 0.32 },
    uWave: { value: reduced ? 0 : 1 },
    uRim: { value: new THREE.Color('#ffffff') },
    uRimAmt: { value: 0.25 },
    uSheen: { value: 0.6 },
    uSheenPos: { value: 0.3 },
    uOpacity: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 56, 56), mat);
  inner.add(mesh);

  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0 });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.16), shadowMat);
  shadow.position.set(0, -0.44, -0.05);
  group.add(shadow);

  // state (tweened from outside with gsap)
  const st = {
    flip: 0,          // coin flip angle while swapping products
    lift: 0,          // extra float height
    sway: 0,          // scroll-driven turn (turn section), radians
    boost: 1,         // scroll-driven scale
    mix: 0,           // 0 = hero anchor, 1 = turn anchor
    tiltX: 0, tiltY: 0, tx: 0, ty: 0,
    shadowBase: theme === 'dark' ? 0.55 : 0.3,
    visible: false,
  };

  // textures
  const tex = new Map();
  function loadTex(i) {
    if (tex.has(i)) return tex.get(i);
    const p = products[i];
    const job = window.Bliss.cutout(p.images[p.packshot].src, 1000).then((c) => {
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      return { t, w: c.width, h: c.height };
    });
    tex.set(i, job);
    return job;
  }
  let cur = -1;
  let aspect = 0.8;
  function setTex(t) {
    uniforms.uMap.value = t.t;
    uniforms.uTexel.value.set(1 / t.w, 1 / t.h);
    aspect = t.w / t.h;
    mesh.scale.set(aspect, 1, 1);
    shadow.scale.set(aspect * 0.9, 1, 1);
  }

  async function show(i, { instant = false } = {}) {
    if (i === cur) return;
    const first = cur === -1;
    const t = await loadTex(i);
    if (first || instant || reduced) {
      cur = i;
      setTex(t);
      if (first) {
        gsap.fromTo(uniforms.uOpacity, { value: 0 }, { value: 1, duration: 1.1, ease: 'power2.out' });
        gsap.fromTo(st, { lift: -0.12 }, { lift: 0, duration: 1.4, ease: 'power3.out' });
        gsap.to(shadowMat, { opacity: st.shadowBase, duration: 1.2 });
      }
      return;
    }
    cur = i;
    gsap.killTweensOf(st, 'flip');
    const tl = gsap.timeline();
    tl.to(st, { flip: Math.PI / 2, duration: 0.38, ease: 'power2.in' })
      .add(() => { setTex(t); st.flip = -Math.PI / 2; })
      .to(st, { flip: 0, duration: 0.85, ease: 'power3.out' });
    gsap.timeline()
      .to(st, { lift: 0.06, duration: 0.4, ease: 'power2.out' })
      .to(st, { lift: 0, duration: 0.9, ease: 'power3.out' });
    gsap.timeline()
      .to(uniforms.uSheenPos, { value: 1.2, duration: 0.38, ease: 'power2.in' })
      .set(uniforms.uSheenPos, { value: -0.4 })
      .to(uniforms.uSheenPos, { value: 0.3, duration: 0.85, ease: 'power3.out' });
  }

  function setTheme(t, accent) {
    const dark = t === 'dark';
    st.shadowBase = dark ? 0.6 : 0.3;
    gsap.to(shadowMat, { opacity: st.shadowBase, duration: 0.6 });
    gsap.to(uniforms.uRimAmt, { value: dark ? 0.5 : 0.18, duration: 0.6 });
    gsap.to(uniforms.uSheen, { value: dark ? 1.1 : 0.6, duration: 0.6 });
    setAccent(accent, dark);
  }
  function setAccent(hex, dark = document.documentElement.getAttribute('data-theme') === 'dark') {
    const c = new THREE.Color(hex);
    if (dark) c.lerp(new THREE.Color('#ffffff'), 0.35); else c.set('#ffffff');
    gsap.to(uniforms.uRim.value, { r: c.r, g: c.g, b: c.b, duration: 1 });
  }

  // pointer tilt
  if (!isTouch && !reduced) {
    window.addEventListener('pointermove', (e) => {
      st.tx = (e.clientX / innerWidth - 0.5);
      st.ty = (e.clientY / innerHeight - 0.5);
    }, { passive: true });
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  let wasVisible = true;
  const clock = new THREE.Clock();

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const { a, b } = getAnchors();
    const H = innerHeight;
    const onA = a && a.bottom > -40 && a.top < H + 40;
    const onB = b && b.bottom > -40 && b.top < H + 40;
    const visible = (onA || onB) && uniforms.uMap.value;
    if (!visible) {
      if (wasVisible) { renderer.clear(); wasVisible = false; }
      st.visible = false;
      return;
    }
    wasVisible = true;
    st.visible = true;
    const m = smooth(Math.max(0, Math.min(1, st.mix)));
    const ra = a || b, rb = b || a;
    const cx = lerp(ra.left + ra.width / 2, rb.left + rb.width / 2, m);
    const cy = lerp(ra.top + ra.height / 2, rb.top + rb.height / 2, m);
    const hh = lerp(ra.height, rb.height, m);
    const wpp = (2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H;
    group.position.set((cx - innerWidth / 2) * wpp, -(cy - H / 2) * wpp, 0);
    const s = hh * wpp * st.boost;
    group.scale.set(s, s, s);

    st.tiltX += (st.ty - st.tiltX) * Math.min(1, dt * 4);
    st.tiltY += (st.tx - st.tiltY) * Math.min(1, dt * 4);
    const idle = reduced ? 0 : 1;
    const float = Math.sin(t * 0.9) * 0.018 * idle + st.lift;
    inner.position.y = float;
    inner.rotation.y = st.flip + st.sway + st.tiltY * 0.32;
    inner.rotation.x = st.tiltX * 0.18 + Math.sin(t * 0.6) * 0.02 * idle;
    inner.rotation.z = Math.sin(t * 0.45) * 0.022 * idle - st.sway * 0.06;
    shadow.scale.x = aspect * (0.9 - float * 1.4);
    shadowMat.opacity = Math.max(0, st.shadowBase * (1 - float * 5)) * uniforms.uOpacity.value;
    uniforms.uTime.value = t;
    renderer.render(scene, camera);
  }

  // first texture, then the rest in the background
  show(0, { instant: true }).then(() => products.forEach((_, i) => loadTex(i)));
  setTheme(theme, products[0].accent);

  return { st, show, setTheme, setAccent, frame, loadTex, uniforms };
}
