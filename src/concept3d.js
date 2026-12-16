// Concept site hero: a leaning stack of copper coins with one coin spinning above it.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshPhysicalMaterial, MeshBasicMaterial,
  LatheGeometry, PlaneGeometry, CanvasTexture, Vector2, PMREMGenerator, DirectionalLight,
  ACESFilmicToneMapping, SRGBColorSpace,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const host = document.querySelector('[data-concept-3d]');

function coinGeometry(r = 1, t = 0.16) {
  const pts = [new Vector2(0, t * .5), new Vector2(r * .8, t * .5), new Vector2(r * .84, t * .72), new Vector2(r * .93, t * .74)];
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - (i / 10) * Math.PI; pts.push(new Vector2(r * .93 + Math.cos(a) * t * .25, Math.sin(a) * t * .5)); }
  pts.push(new Vector2(r * .84, -t * .72), new Vector2(r * .8, -t * .5), new Vector2(0, -t * .5));
  return new LatheGeometry(pts.reverse(), 96);
}

function glow() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,.65)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const tx = new CanvasTexture(c); tx.colorSpace = SRGBColorSpace; return tx;
}

if (host) {
  let ok = false;
  try { ok = !!document.createElement('canvas').getContext('webgl2'); } catch {}
  if (ok) start();
}

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  host.querySelector('.fallback')?.remove();
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.set(0, 3.2, 13.5); camera.lookAt(0, 1.55, 0);
  const key = new DirectionalLight('#ffe3c8', 3.2); key.position.set(4, 6, 5); scene.add(key);
  const rim = new DirectionalLight('#ff9a5c', 2.4); rim.position.set(-5, 3, -4); scene.add(rim);

  const copper = new MeshPhysicalMaterial({ color: '#c06a38', metalness: .95, roughness: .3, envMapIntensity: .8, clearcoat: .4, clearcoatRoughness: .35 });
  const geo = coinGeometry();
  const root = new Group(); root.scale.setScalar(1.22); root.position.y = -.35; scene.add(root);
  const stack = new Group(); root.add(stack);
  const N = 11;
  for (let i = 0; i < N; i++) {
    const c = new Mesh(geo, copper);
    c.position.set(Math.sin(i * 1.7) * .06 + i * .018, i * .16, Math.cos(i * 1.3) * .05);
    c.rotation.set(Math.sin(i) * .03, i * .6, Math.cos(i * 2) * .03);
    stack.add(c);
  }
  stack.rotation.z = -.06;
  const hero = new Mesh(geo, copper); root.add(hero);
  const sh = new Mesh(new PlaneGeometry(4.5, 4.5), new MeshBasicMaterial({ map: glow(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -.1; root.add(sh);

  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener('pointermove', e => { target.x = e.clientX / innerWidth - .5; target.y = e.clientY / innerHeight - .5; });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  function pose(t) {
    hero.position.set(.15, 3.05 + Math.sin(t * 1.1) * .14, 0);
    hero.rotation.set(Math.PI / 2 - .25, 0, 0);
    hero.rotation.y = t * 1.3;
    cur.x += (target.x - cur.x) * .05; cur.y += (target.y - cur.y) * .05;
    root.rotation.y = -.4 + Math.sin(t * .2) * .12 + cur.x * .6;
    root.rotation.x = cur.y * .15;
  }
  let raf = 0; const t0 = performance.now();
  function frame(now) { pose((now - t0) / 1000); renderer.render(scene, camera); raf = reduced ? 0 : requestAnimationFrame(frame); }
  pose(1.2); renderer.render(scene, camera);
  if (!reduced) raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !reduced) raf = requestAnimationFrame(frame); });
  window.__concept3d = { renderAt(s) { cancelAnimationFrame(raf); raf = 0; pose(s); renderer.render(scene, camera); } };
}
