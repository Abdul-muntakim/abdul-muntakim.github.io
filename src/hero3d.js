// Hero 3D centrepiece: a glossy bar chart on a plinth with gold coins in orbit.
// Rendered with Three.js into the identity card. The CSS monogram stays as the fallback
// when WebGL is unavailable; reduced-motion users get a single still frame.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshPhysicalMaterial, MeshBasicMaterial,
  LatheGeometry, TorusGeometry, PlaneGeometry, CanvasTexture, Vector2, PMREMGenerator,
  DirectionalLight, ACESFilmicToneMapping, SRGBColorSpace, MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const card = document.querySelector('.identity-card');
const host = card?.querySelector('.monogram-scene');

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

if (host && webglOK()) start();

function coinGeometry() {
  // Lathe profile: flat face, raised rim, rounded edge.
  const r = 0.34, t = 0.07, pts = [];
  pts.push(new Vector2(0, t * 0.55));
  pts.push(new Vector2(r * 0.78, t * 0.55));
  pts.push(new Vector2(r * 0.82, t * 0.78));
  pts.push(new Vector2(r * 0.93, t * 0.8));
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 2 - (i / 8) * Math.PI;
    pts.push(new Vector2(r * 0.93 + Math.cos(a) * t * 0.8 * 0.6, Math.sin(a) * t * 0.8));
  }
  pts.push(new Vector2(r * 0.82, -t * 0.78));
  pts.push(new Vector2(r * 0.78, -t * 0.55));
  pts.push(new Vector2(0, -t * 0.55));
  return new LatheGeometry(pts.reverse(), 64);
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(6,22,16,.55)'); grd.addColorStop(.55, 'rgba(6,22,16,.18)'); grd.addColorStop(1, 'rgba(6,22,16,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; return tex;
}

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'hero3d';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 2.2, 7.1);
  camera.lookAt(0, 0.72, 0);

  const key = new DirectionalLight('#fff6dd', 1.6); key.position.set(3, 5, 4); scene.add(key);
  const rim = new DirectionalLight('#c5df9b', 1.1); rim.position.set(-4, 2, -3); scene.add(rim);

  const root = new Group(); scene.add(root);
  const chart = new Group(); root.add(chart);

  const cream = new MeshPhysicalMaterial({ color: '#eff0d5', roughness: .32, clearcoat: 1, clearcoatRoughness: .18, metalness: 0 });
  const lime = new MeshPhysicalMaterial({ color: '#c5df9b', roughness: .28, clearcoat: 1, clearcoatRoughness: .12, metalness: 0 });
  const plinthMat = new MeshPhysicalMaterial({ color: '#2f6150', roughness: .45, clearcoat: .8, clearcoatRoughness: .3 });
  const gold = new MeshPhysicalMaterial({ color: '#e2bd63', metalness: 1, roughness: .22, clearcoat: .6, clearcoatRoughness: .2 });

  const plinth = new Mesh(new RoundedBoxGeometry(2.55, 0.16, 1.15, 4, 0.07), plinthMat);
  plinth.position.y = -0.08; chart.add(plinth);

  const heights = [0.55, 0.95, 0.75, 1.3, 1.85];
  const bars = heights.map((h, i) => {
    const m = new Mesh(new RoundedBoxGeometry(0.36, 1, 0.36, 4, 0.06), i === heights.length - 1 ? lime : cream);
    m.position.set(-1.0 + i * 0.5, 0, 0);
    m.userData.h = h;
    chart.add(m);
    return m;
  });

  const shadow = new Mesh(new PlaneGeometry(4.2, 2.4), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.17; root.add(shadow);

  const ringMat = new MeshPhysicalMaterial({ color: '#c5df9b', roughness: .2, metalness: .2, transparent: true, opacity: .55 });
  const orbit = new Group();
  orbit.position.y = 0.95; orbit.rotation.set(0.32, 0, -0.28); root.add(orbit);
  const ring = new Mesh(new TorusGeometry(1.9, 0.008, 8, 160), ringMat);
  ring.rotation.x = Math.PI / 2; orbit.add(ring);

  const coinGeo = coinGeometry();
  const coins = [0, 1, 2].map(i => {
    const c = new Mesh(coinGeo, gold);
    c.userData = { phase: i * (Math.PI * 2 / 3), speed: 0.32 + i * 0.03, r: 1.9 };
    orbit.add(c);
    return c;
  });

  // Pointer parallax.
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  card.addEventListener('pointermove', e => {
    const b = card.getBoundingClientRect();
    target.x = ((e.clientX - b.left) / b.width - 0.5) * 2;
    target.y = ((e.clientY - b.top) / b.height - 0.5) * 2;
  });
  card.addEventListener('pointerleave', () => { target.x = 0; target.y = 0; });

  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole chart in frame on narrow cards.
    camera.fov = w / h < 0.9 ? 36 : 30;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  const ease = t => 1 - Math.pow(1 - t, 4);
  function pose(t) {
    // Bars grow in over the first 1.6s, staggered.
    bars.forEach((b, i) => {
      const k = reduced ? 1 : ease(MathUtils.clamp((t - 0.25 - i * 0.12) / 1.1, 0, 1));
      const h = b.userData.h * Math.max(k, 0.001) * (1 + (reduced ? 0 : Math.sin(t * 0.9 + i) * 0.025));
      b.scale.y = h; b.position.y = h / 2;
    });
    coins.forEach((c, i) => {
      const a = c.userData.phase + t * c.userData.speed;
      c.position.set(Math.cos(a) * c.userData.r, 0, Math.sin(a) * c.userData.r);
      c.rotation.set(Math.PI / 2 + Math.sin(t * 0.8 + i) * 0.35, 0, t * 1.2 + i);
    });
    cur.x += (target.x - cur.x) * 0.06; cur.y += (target.y - cur.y) * 0.06;
    root.rotation.y = (reduced ? -0.35 : -0.35 + Math.sin(t * 0.25) * 0.18) + cur.x * 0.35;
    root.rotation.x = cur.y * 0.12;
  }

  let raf = 0, visible = true, t0 = performance.now();
  function frame(now) {
    pose((now - t0) / 1000);
    renderer.render(scene, camera);
    raf = visible && !reduced ? requestAnimationFrame(frame) : 0;
  }
  function play() { if (!raf && !reduced) raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; visible ? play() : stop(); }).observe(host);
  }
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; visible ? play() : stop(); });

  pose(reduced ? 10 : 0);
  renderer.render(scene, camera);
  card.classList.add('has-3d');
  play();

  // Test hook: stop the loop and render a chosen moment.
  window.__hero3d = { stop, renderAt(s) { stop(); pose(s); renderer.render(scene, camera); } };
}
