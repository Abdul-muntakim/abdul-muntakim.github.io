// Three.js scenes for the site. Each element with data-3d="layers|story|coin|orb" gets a canvas.
// Scenes only render while on screen; reduced-motion users get still frames (the story still follows scroll).
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointer = { x: 0, y: 0 };
addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });

function webgl() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }

function renderer(host) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2));
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping;
  r.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(r.domElement);
  return r;
}
const envFor = r => new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
function coinGeo(rad = 1, t = .16) {
  const p = [new T.Vector2(0, t * .5), new T.Vector2(rad * .8, t * .5), new T.Vector2(rad * .84, t * .72), new T.Vector2(rad * .93, t * .74)];
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - i / 10 * Math.PI; p.push(new T.Vector2(rad * .93 + Math.cos(a) * t * .25, Math.sin(a) * t * .5)); }
  p.push(new T.Vector2(rad * .84, -t * .72), new T.Vector2(rad * .8, -t * .5), new T.Vector2(0, -t * .5));
  return new T.LatheGeometry(p.reverse(), 80);
}
const gold = () => new T.MeshPhysicalMaterial({ color: '#e2bd63', metalness: 1, roughness: .22, clearcoat: .6, clearcoatRoughness: .2 });
const ease = x => 1 - Math.pow(1 - x, 3);
const clamp01 = (x, a, b) => Math.min(Math.max((x - a) / (b - a), 0), 1);

// Hero: coins and shapes floating between the name and its outline copy.
function layers(el) {
  const r = renderer(el), s = new T.Scene(); s.environment = envFor(r);
  const cam = new T.PerspectiveCamera(32, 1, .1, 100); cam.position.set(0, 0, 14);
  const L = new T.DirectionalLight('#fff3d6', 1.5); L.position.set(4, 6, 6); s.add(L);
  const g = coinGeo(.9, .16), gm = gold();
  const green = new T.MeshPhysicalMaterial({ color: '#2f6150', roughness: .3, clearcoat: 1, clearcoatRoughness: .15 });
  const cream = new T.MeshPhysicalMaterial({ color: '#eff0d5', roughness: .3, clearcoat: 1 });
  const spots = [[-3.6, 1.6, 1], [-.2, -.2, 2], [2.4, 3, -1], [6, -1.2, 1.5], [4.4, .7, 3], [2.6, -1.1, -.5], [6.8, 3.3, -2]];
  const items = spots.map(([x, y, z], i) => {
    const geo = i === 4 ? new RoundedBoxGeometry(1.1, 1.1, 1.1, 4, .18) : i === 6 ? new T.SphereGeometry(.55, 48, 32) : g;
    const m = new T.Mesh(geo, i === 4 ? green : i === 6 ? cream : gm);
    m.userData = { x, y, z, ph: i * 1.3 }; s.add(m); return m;
  });
  const c = { x: 0, y: 0 };
  return {
    resize(w, h) { r.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w / h < 1 ? 15 : 14; cam.updateProjectionMatrix(); },
    frame(t) {
      c.x += (pointer.x - c.x) * .05; c.y += (pointer.y - c.y) * .05;
      items.forEach(m => { const u = m.userData;
        m.position.set(u.x + Math.sin(t * .4 + u.ph) * .35 - c.x * (.4 + u.z * .25), u.y + Math.cos(t * .5 + u.ph) * .4 + c.y * (.4 + u.z * .25), u.z);
        m.rotation.set(t * .35 + u.ph, t * .5 + u.ph, 0); });
      r.render(s, cam);
    },
  };
}

// Journey: chart builds and camera turns with page scroll through the section.
function story(el) {
  const section = el.closest('[data-story]');
  const r = renderer(el), s = new T.Scene(); s.environment = envFor(r);
  const cam = new T.PerspectiveCamera(32, 1, .1, 100);
  const L = new T.DirectionalLight('#fff6dd', 1.4); L.position.set(3, 5, 4); s.add(L);
  const cream = new T.MeshPhysicalMaterial({ color: '#f4f2e0', roughness: .3, clearcoat: 1, clearcoatRoughness: .15 });
  const lime = new T.MeshPhysicalMaterial({ color: '#9cc46a', roughness: .28, clearcoat: 1 });
  const base = new T.Mesh(new RoundedBoxGeometry(3.2, .18, 1.3, 4, .08), new T.MeshPhysicalMaterial({ color: '#244d41', roughness: .4, clearcoat: .8 }));
  base.position.y = -.09; s.add(base);
  const H = [.5, .9, 1.3, 1.8];
  const bars = H.map((h, i) => { const m = new T.Mesh(new RoundedBoxGeometry(.5, 1, .5, 4, .08), i === 3 ? lime : cream); m.position.x = -1.12 + i * .75; s.add(m); return m; });
  const g = coinGeo(.32, .07), gm = gold();
  const coins = [...Array(8)].map(() => { const m = new T.Mesh(g, gm); s.add(m); return m; });
  let wide = true;
  const progress = () => { const b = section.getBoundingClientRect(), span = b.height - innerHeight; return span > 0 ? Math.min(Math.max(-b.top / span, 0), 1) : 0; };
  return {
    resize(w, h) { r.setSize(w, h, false); cam.aspect = w / h; wide = w > 820; cam.updateProjectionMatrix(); },
    frame(t) {
      const p = progress(), ox = wide ? -1.1 : 0;
      section.style.setProperty('--p', p.toFixed(3));
      bars.forEach((b, i) => { const k = ease(clamp01(p, .04 + i * .1, .2 + i * .1)); const h = Math.max(H[i] * k, .001); b.scale.y = h; b.position.y = h / 2; });
      const ang = -.35 + ease(clamp01(p, .3, 1)) * 1.1 + (RM ? 0 : Math.sin(t * .4) * .04), rad = (wide ? 8.2 : 13) - ease(clamp01(p, .6, 1)) * .6;
      cam.position.set(Math.sin(ang) * rad - ox, 2.4, Math.cos(ang) * rad); cam.lookAt(-ox, (wide ? .95 : .5) + ease(clamp01(p, .6, 1)) * .55, 0);
      coins.forEach((m, i) => { const k = ease(clamp01(p, .62 + i * .03, .82 + i * .03));
        m.position.set(1.12 + (1 - k) * Math.sin(i * 2.1) * 2.4, 2 + i * .085 * k + (1 - k) * (2 + i * .4), (1 - k) * Math.cos(i * 1.7) * 1.6);
        m.rotation.set((1 - k) * (t + i), 0, (1 - k) * t * .7); m.visible = p > .55; });
      r.render(s, cam);
    },
    scrollDriven: true,
  };
}

// Contact: engraved gold coin.
function faceTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const gr = g.createRadialGradient(256, 230, 40, 256, 256, 256); gr.addColorStop(0, '#f7dd92'); gr.addColorStop(1, '#c99a3e');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(120,84,20,.55)'; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 214, 0, 7); g.stroke();
  g.font = 'italic 300 190px "Source Serif", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8a6420'; g.fillText('am.', 256, 250);
  g.font = '600 22px -apple-system, "Segoe UI", sans-serif';
  const txt = 'ABDUL MUNTAKIM · ACCOUNTING & FINANCE · ';
  for (let i = 0; i < txt.length; i++) { const a = -Math.PI / 2 + i / txt.length * Math.PI * 2; g.save(); g.translate(256 + Math.cos(a) * 184, 256 + Math.sin(a) * 184); g.rotate(a + Math.PI / 2); g.fillText(txt[i], 0, 0); g.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.center.set(.5, .5); t.rotation = Math.PI / 2; return t;
}
function coin(el) {
  const r = renderer(el), s = new T.Scene(); s.environment = envFor(r);
  const cam = new T.PerspectiveCamera(30, 1, .1, 100); cam.position.set(0, 0, 10);
  const L = new T.DirectionalLight('#fff1cf', 2); L.position.set(-3, 4, 6); s.add(L);
  const tex = faceTex();
  const face = new T.MeshPhysicalMaterial({ map: tex, bumpMap: tex, bumpScale: 2.5, metalness: .85, roughness: .32, clearcoat: .4 });
  const side = new T.MeshPhysicalMaterial({ color: '#d6ad55', metalness: 1, roughness: .3 });
  const grp = new T.Group();
  const body = new T.Mesh(new T.CylinderGeometry(2, 2, .26, 128, 1), [side, face, face]); body.rotation.x = Math.PI / 2; grp.add(body);
  grp.add(new T.Mesh(new T.TorusGeometry(2, .09, 24, 160), side));
  s.add(grp);
  // Redraw once the serif font has loaded so the engraving uses it.
  document.fonts?.load('italic 300 190px "Source Serif"').then(() => { const n = faceTex(); face.map = n; face.bumpMap = n; face.needsUpdate = true; }).catch(() => {});
  const c = { x: 0, y: 0 };
  return {
    resize(w, h) { r.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w / h < 1 ? 13 : 10; cam.updateProjectionMatrix(); },
    frame(t) { c.x += (pointer.x - c.x) * .05; c.y += (pointer.y - c.y) * .05;
      grp.rotation.y = -.45 + Math.sin(t * .35) * .5 + c.x * .45; grp.rotation.x = -.1 + Math.sin(t * .5) * .08 + c.y * .25; r.render(s, cam); },
  };
}

// Web work header: particle orb.
function orb(el) {
  const r = renderer(el), s = new T.Scene();
  const cam = new T.PerspectiveCamera(40, 1, .1, 100); cam.position.set(0, 0, 9);
  const N = innerWidth < 700 ? 7000 : 12000, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, rr = Math.sqrt(1 - y * y), th = i * 2.399963; pos.set([Math.cos(th) * rr * 2.2, y * 2.2, Math.sin(th) * rr * 2.2], i * 3); seed[i] = Math.random(); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('seed', new T.BufferAttribute(seed, 1));
  const uni = { t: { value: 0 }, px: { value: new T.Vector2() }, dpr: { value: r.getPixelRatio() } };
  const mat = new T.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float t;uniform vec2 px;uniform float dpr;attribute float seed;varying float vA;varying float vS;
    void main(){vec3 p=position;vec3 n=normalize(p);
      float w=sin(n.x*4.+t*1.1)*sin(n.y*5.-t*.9)*sin(n.z*4.+t*.7);
      float pull=max(dot(n,normalize(vec3(px.x,-px.y,.8))),0.);
      p+=n*(w*.28+pull*pull*.45);
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=(1.2+seed*2.2)*dpr*(9./-mv.z);vA=.5+.5*w;vS=seed;}`,
    fragmentShader: `varying float vA;varying float vS;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;
      vec3 c=mix(vec3(.55,.75,.45),vec3(.97,.96,.82),vA);c=mix(c,vec3(.89,.74,.39),step(.94,vS));
      gl_FragColor=vec4(c,(1.-d*2.)*(.35+.65*vA));}` });
  const sphere = new T.Points(geo, mat), grp = new T.Group(); grp.add(sphere); s.add(grp);
  const rings = [[3.1, .35, 1800], [3.7, -.5, 2200]].map(([R, tilt, M]) => {
    const a = new Float32Array(M * 3);
    for (let i = 0; i < M; i++) { const th = i / M * Math.PI * 2, j = (Math.random() - .5) * .08; a.set([Math.cos(th) * (R + j), j, Math.sin(th) * (R + j)], i * 3); }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(a, 3));
    const p = new T.Points(gg, new T.PointsMaterial({ color: '#c5df9b', size: .03, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false }));
    p.rotation.set(1.25, 0, tilt); grp.add(p); return p;
  });
  const c = { x: 0, y: 0 };
  return {
    resize(w, h) { r.setSize(w, h, false); cam.aspect = w / h; const wide = w > 820; grp.position.set(wide ? 2.4 : 0, wide ? 0 : 1.6, 0); cam.position.z = w / h < 1 ? 13 : 9; cam.updateProjectionMatrix(); },
    frame(t) { c.x += (pointer.x - c.x) * .05; c.y += (pointer.y - c.y) * .05; uni.t.value = t; uni.px.value.set(c.x, c.y);
      sphere.rotation.y = t * .12; rings[0].rotation.z = .35 + t * .05; rings[1].rotation.z = -.5 - t * .04;
      grp.rotation.x = c.y * .25; grp.rotation.y = c.x * .4; r.render(s, cam); },
  };
}

const kinds = { layers, story, coin, orb };
const live = [];
if (webgl()) {
  document.querySelectorAll('[data-3d]').forEach(el => {
    const make = kinds[el.dataset['3d']]; if (!make) return;
    const sc = make(el); sc.el = el; sc.on = false; live.push(sc);
    const fit = () => sc.resize(el.clientWidth, el.clientHeight);
    new ResizeObserver(fit).observe(el); fit();
    el.closest('[data-3d-host]')?.classList.add('has-3d');
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { sc.on = e.isIntersecting; if (RM && sc.on) sc.frame(4); }, { rootMargin: '100px' }).observe(el);
    else sc.on = true;
    sc.frame(RM ? 4 : 0);
  });
  if (RM) addEventListener('scroll', () => live.forEach(sc => sc.scrollDriven && sc.on && sc.frame(0)), { passive: true });
  else {
    const t0 = performance.now();
    const loop = now => { if (!document.hidden && !window.__scenes.paused) live.forEach(sc => sc.on && sc.frame((now - t0) / 1000)); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
window.__scenes = { live, renderAt(s) { live.forEach(sc => sc.frame(s)); } };
