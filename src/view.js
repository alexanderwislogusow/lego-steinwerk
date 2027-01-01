// 3D-Anzeige: Formen der Teile, Modellansicht, kleine Teilebilder.
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PART, COLORS, isClear } from './catalog.js';
import { size } from './engine.js';
import { DIR } from './finish.js';

const U = 0.4, G = 0.015; // Höhe einer Platte, Luft zwischen Teilen
const at = (g, x, y, z) => g.translate(x, y, z);
const bx = (x0, x1, y0, y1, z0, z1) => at(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Steinkörper mit runden Kanten. Für Umrisslinien scharfkantig. */
let sharp = false;
const rb = (x0, x1, y0, y1, z0, z1) => (sharp ? bx(x0, x1, y0, y1, z0, z1) : at(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 2, 0.035), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
const cy = (x, y, z, r, h, r2 = r, n = 20) => at(new T.CylinderGeometry(r2, r, h, n), x, y + h / 2, z);
const ro = (g, rx, ry = 0, rz = 0) => g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)));
const nub = (x, y, z) => (sharp ? cy(x, y, z, 0.3, 0.19, 0.3, 20) : at(new T.LatheGeometry([[0.3, 0], [0.3, 0.155], [0.29, 0.18], [0.265, 0.19], [0, 0.19]].map((p) => new T.Vector2(...p)), 22), x, y, z));
const hull = (...p) => new ConvexGeometry(p.map((q) => new T.Vector3(...q)));
const tube = (r, ...p) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q))), 16, r, 8);
/** Seitenprofil [z, y] über die Breite x0..x1. */
function profile(pts, x0, x1) {
  const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([z, y]) => new T.Vector2(-z, y))), { depth: x1 - x0, bevelEnabled: false });
  return at(ro(g, 0, Math.PI / 2), x0, 0, 0);
}
const nubs = (w, d, y, test = () => true) => { const o = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (test(i, j)) o.push(nub(i + 0.5, y, j + 0.5)); return o; };
const arc = (z0, y0, z1, y1) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI / 2; return [z0 + (z1 - z0) * (1 - Math.cos(a)), y0 + (y1 - y0) * Math.sin(a)]; });

const SHAPES = {
  box: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h)],
  jumper: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), nub(w / 2, h, d / 2)],
  handleplate: (w, d, h) => [...SHAPES.box(w, d, h), bx(-0.35, 0, 0.1, 0.3, 0.1, 0.25), bx(-0.35, 0, 0.1, 0.3, 0.75, 0.9), at(ro(cy(0, -0.5, 0, 0.13, 1), Math.PI / 2), -0.4, 0.2, 0.5)],
  slope: (w, d, h) => [profile([[G, 0], [d - G, 0], [d - G, h], [d - 1, h], [G, 0.2]], G, w - G), ...nubs(w, d, h, (i, j) => j === d - 1)],
  cheese: (w, d, h) => [profile([[G, 0], [d - G, 0], [d - G, h], [d - 0.12, h], [G, 0.16]], G, w - G)],
  bow: (w, d, h) => [profile([[d - G, 0], [G, 0], ...arc(G, 0.15, d / 2, h), ...arc(d - G, 0.15, d / 2, h).reverse().slice(1)], G, w - G)],
  side: (w, d, h) => [...SHAPES.box(w, d, h), ...Array.from({ length: w }, (_, i) => at(ro(nub(0, 0, 0), -Math.PI / 2), i + 0.5, h / 2, G))],
  side2: (w, d, h) => [...SHAPES.side(w, d, h), at(ro(nub(0, 0, 0), Math.PI / 2), 0.5, h / 2, 1 - G)],
  ribbed: (w, d, h) => [rb(G, w - G, 0, h, 0.1, 0.9), ...Array.from({ length: 5 }, (_, i) => bx(0.04 + i * 0.44, 0.2 + i * 0.44, 0.06, h - 0.06, G, 1 - G)), ...nubs(w, d, h)],
  masonry: (w, d, h) => [rb(0.03, w - 0.03, 0, h, 0.05, 0.95), ...[[0.04, 1.28, 0.06], [1.34, 1.96, 0.06], [0.04, 0.64, 0.63], [0.7, 1.96, 0.63]].map(([a, b, y]) => bx(a, b, y, y + 0.5, G, 1 - G)), ...nubs(w, d, h)],
  dome: (w, d, h) => [at(new T.SphereGeometry(w / 2 - G, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, (h - 0.2) / (w / 2), 1), w / 2, 0.2, d / 2), cy(w / 2, 0, d / 2, w / 2 - G, 0.2, w / 2 - G, 32), nub(w / 2, h - 0.03, d / 2)],
  blossom: (w) => [...[0, 1, 2, 3].map((i) => cy(w / 2 + Math.cos(i * Math.PI / 2) * w * 0.27, 0.1, w / 2 + Math.sin(i * Math.PI / 2) * w * 0.27, w * 0.23, 0.22)), cy(w / 2, 0, w / 2, w * 0.25, 0.32), nub(w / 2, 0.32, w / 2)],
  gate: (w, d, h) => [at(ro(profile([[w - G, h], [G, h], [G, 0], [1, 0], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [w / 2 - (w / 2 - 1) * Math.cos(a), (h - 0.35) * Math.sin(a)]; }), [w - 1, 0], [w - G, 0]], G, 1 - G), 0, Math.PI / 2), 0, 0, 1), ...nubs(w, d, h)],
  corner: (w, d, h) => [hull([0, 0, 0], [2, 0, 0], [0, 0, 2], [2, 0, 2], [0, 0.2, 0], [2, 0.2, 0], [0, 0.2, 2], [1, h, 1], [2, h, 1], [1, h, 2], [2, h, 2]), nub(1.5, h, 1.5)],
  inverse: (w, d, h) => [profile([[d - 1, 0], [d - G, 0], [d - G, h], [G, h], [G, h - 0.2]], G, w - G), ...nubs(w, d, h)],
  curve: (w, d, h) => [profile([[d - G, 0], [G, 0], ...arc(G, 0.15, d - G, h)], G, w - G)],
  curvestud: (w, d, h) => [profile([[d - G, 0], [G, 0], ...arc(G, 0.3, d - 1, h), [d - 1, h - 0.3], [d - G, h - 0.3]], G, w - G), ...nubs(w, d, h - 0.3, (i, j) => j === d - 1)],
  wedgeL: (w, d, h) => [hull([1, 0, 0], [2, 0, 0], [0, 0, 2], [2, 0, 2], [1, h, 0], [2, h, 0], [1, h, 2], [2, h, 2], [0, 0.2, 2]), ...nubs(w, d, h, (i) => i === 1)],
  wedgeR: (w, d, h) => [hull([0, 0, 0], [1, 0, 0], [0, 0, 2], [2, 0, 2], [0, h, 0], [1, h, 0], [0, h, 2], [1, h, 2], [2, 0.2, 2]), ...nubs(w, d, h, (i) => i === 0)],
  tile: (w, d, h) => [rb(G, w - G, 0.05, h, G, d - G), bx(0.06, w - 0.06, 0, 0.05, 0.06, d - 0.06)],
  roundtile: (w, d, h) => [cy(w / 2, 0, d / 2, w / 2 - 0.02, h, w / 2 - 0.02, 32)],
  grille: (w, d, h) => [bx(G, w - G, 0, 0.12, G, d - G), ...[0, 1, 2, 3, 4].map((i) => bx(0.02 + i * 0.44, 0.2 + i * 0.44, 0.1, h, G, d - G)), bx(G, w - G, 0.1, h, G, 0.14), bx(G, w - G, 0.1, h, 0.86, 1 - G)],
  handletile: (w, d, h) => [bx(G, w - G, 0, h, G, d - G), bx(0.1, 0.3, h, h + 0.6, 0.4, 0.62), bx(1.7, 1.9, h, h + 0.6, 0.4, 0.62), bx(0.1, 1.9, h + 0.5, h + 0.7, 0.4, 0.62)],
  round: (w, d, h) => [cy(w / 2, 0, d / 2, w / 2 - 0.1, 0.15, w / 2 - 0.1, 32), cy(w / 2, 0.15, d / 2, w / 2 - G, h - 0.15, w / 2 - G, 32), ...nubs(w, d, h)],
  roundhole: (w, d, h) => [...SHAPES.round(w, d, h), at(ro(new T.TorusGeometry(0.27, 0.07, 8, 20), 0), 1, h / 2, 0.02)],
  cone: (w, d, h) => [cy(w / 2, 0, d / 2, w / 2 - 0.02, 0.25, w / 2 - 0.02, 28), cy(w / 2, 0.25, d / 2, w / 2 - 0.02, h - 0.25, 0.3 * (w > 1 ? 1.25 : 1), 28), nub(w / 2, h, d / 2)],
  window: (w, d, h) => [bx(G, 0.16, 0, h, 0.1, 0.9), bx(w - 0.16, w - G, 0, h, 0.1, 0.9), bx(G, w - G, 0, 0.16, 0.05, 0.95), bx(G, w - G, h - 0.16, h, 0.05, 0.95), bx(0.95, 1.05, 0, h, 0.45, 0.55), bx(G, w - G, h / 2 - 0.05, h / 2 + 0.05, 0.45, 0.55), ...nubs(w, d, h)],
  axle: (w, d, h) => [...SHAPES.box(w, d, h), ...[[-0.72, -0.08], [d + 0.08, d + 0.72]].flatMap(([a, b]) => [at(ro(cy(0, -0.32, 0, 0.82, 0.64, 0.82, 28), Math.PI / 2), 1, 0.25, (a + b) / 2), at(ro(cy(0, -0.35, 0, 0.42, 0.7, 0.42, 20), Math.PI / 2), 1, 0.25, (a + b) / 2)]), at(ro(cy(0, -1.3, 0, 0.12, 2.6), Math.PI / 2), 1, 0.25, 1)],
  rim: () => [at(ro(new T.TorusGeometry(0.4, 0.1, 10, 28), Math.PI / 2), 0.5, 0.2, 0.5), cy(0.5, 0.12, 0.5, 0.12, 0.2), bx(0.12, 0.88, 0.14, 0.26, 0.43, 0.57), bx(0.43, 0.57, 0.14, 0.26, 0.12, 0.88)],
  log: (w, d, h) => Array.from({ length: w }, (_, i) => i).flatMap((i) => [cy(i + 0.5, 0, 0.5, 0.5, h, 0.5, 24), nub(i + 0.5, h, 0.5)]),
  pinbrick: (w, d, h) => [...SHAPES.box(w, d, h), at(ro(cy(0, 0, 0, 0.28, 0.95), -Math.PI / 2), 1, h / 2, 0), at(ro(cy(0, 0, 0, 0.33, 0.12), -Math.PI / 2), 1, h / 2, -0.85)],
  arch: (w, d, h) => [profile([[3, h], [0, h], [0, h - 0.5], ...arc(0, h - 0.5, 2, 0).map(([z], i) => [2 * Math.sin((i / 10) * Math.PI / 2), (h - 0.5) * Math.cos((i / 10) * Math.PI / 2)]), [3, 0]], G, 1 - G)].map((g) => at(ro(g, 0, Math.PI / 2), 0, 0, 1)).concat(nubs(w, d, h)),
  pin: () => [at(ro(cy(0, 0, 0, 0.27, 2), 0, 0, -Math.PI / 2), 0, 0.3, 0.5), at(ro(cy(0, 0, 0, 0.36, 0.14), 0, 0, -Math.PI / 2), 0.93, 0.3, 0.5)],
  bush: () => [cy(0.5, 0, 0.5, 0.45, 0.2), cy(0.5, 0.2, 0.5, 0.33, 0.45), cy(0.5, 0.65, 0.5, 0.45, 0.2), cy(0.5, 0.66, 0.5, 0.14, 0.22)],
  hair: () => [at(new T.IcosahedronGeometry(0.55, 1).scale(1, 0.8, 1), 0.5, 0.45, 0.5), ...[0, 1, 2, 3, 4].map((i) => tube(0.1, [0.15 + i * 0.17, 0.75, 0.9], [0.15 + i * 0.17, 1, 0.5], [0.15 + i * 0.17, 0.5, -0.05]))],
  arm: () => [tube(0.11, [0.1, 0.2, 0.9], [0.4, 0.2, 0.5], [0.9, 0.2, 0.3]), at(ro(new T.TorusGeometry(0.17, 0.08, 8, 16, 4.6), Math.PI / 2), 1.1, 0.2, 0.25)],
  horn: () => [hull([0.2, 0, 0.3], [0.2, 0, 0.7], [0.8, 0, 0.3], [0.8, 0, 0.7], [0.55, 0.9, 0.4], [0.55, 0.9, 0.6], [0.95, 0.9, 0.5]), hull([0.55, 0.85, 0.4], [0.55, 0.85, 0.6], [0.95, 0.85, 0.5], [1.3, 1.7, 0.5]), cy(0.4, -0.35, 0.5, 0.13, 0.4)],
  blaster: () => [at(ro(cy(0, 0, 0, 0.3, 1.2), 0, 0, -Math.PI / 2), 0, 0.7, 0.5), at(ro(cy(0, 0, 0, 0.13, 1.8), 0, 0, -Math.PI / 2), 1.2, 0.7, 0.5), at(ro(cy(0, 0, 0, 0.2, 0.3), 0, 0, -Math.PI / 2), 2.6, 0.7, 0.5), tube(0.1, [0.5, 0.6, 0.5], [0.6, 0, 0.5], [1.3, 0, 0.5], [1.7, 0.6, 0.5])],
  flower: () => [cy(0.5, 0, 0.5, 0.45, 0.25), cy(0.5, 0.25, 0.5, 0.3, 0.2), ...[-0.9, 0, 0.9].map((a) => at(ro(at(new T.SphereGeometry(0.4, 14, 8).scale(1, 0.16, 0.55), 0.7, 0, 0), 0, a), 0.5, 0.1, 0.5))],
  twig: () => [tube(0.11, [0.5, 0, 0.5], [0.5, 0.5, 0.5], [0.5, 0.8, 0.5]), tube(0.1, [0.5, 0.75, 0.5], [0.3, 1, 0.5], [0.1, 1.3, 0.5]), tube(0.1, [0.5, 0.75, 0.5], [0.7, 1, 0.5], [0.95, 1.15, 0.5])]
};
const geos = {}, lines = {};
function geo(id) { return (geos[id] ??= make(id)); }
function make(id) {
  const P = PART[id], all = SHAPES[P.shape](P.w, P.d, P.h * U).map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal'].includes(k)) n.deleteAttribute(k); return n; });
  return at(mergeGeometries(all), -P.w / 2, 0, -P.d / 2);
}
function edge(id) { if (!lines[id]) { sharp = true; lines[id] = new T.EdgesGeometry(make(id), 35); sharp = false; } return lines[id]; }
const mats = {}, COLORS_EXTRA = [['wiese', '#4fae3a']];
const mat = (c) => (mats[c] ??= new T.MeshPhysicalMaterial({ color: COLORS[c][1], clearcoat: 0.45, clearcoatRoughness: 0.2, envMapIntensity: 0.7, roughness: c === 'gold' || c === 'silber' ? 0.35 : 0.4, metalness: c === 'gold' || c === 'silber' ? 0.4 : 0, side: T.DoubleSide, ...(isClear(c) && { transparent: true, opacity: 0.6 }) }));
const ink = new T.LineBasicMaterial({ color: '#101820', transparent: true, opacity: 0.22 });
const pale = new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22 });
const hot = new T.MeshBasicMaterial({ color: '#e0151c', side: T.BackSide });
const dark = (c) => ['schwarz', 'dunkelblau', 'dunkelbraun', 'dunkelgruen', 'dunkelrot'].includes(c);

COLORS_EXTRA.forEach(([k, v]) => (mats[k] = new T.MeshStandardMaterial({ color: v, roughness: 0.5 })));
const dot = at(new T.CylinderGeometry(0.29, 0.3, 0.19, 14, 1), 0, 0.095, 0), stripe = new T.BoxGeometry(2, 0.02, 0.16);
/** Lage eines Teils im Raum. Seitlich angesteckte Teile liegen mit dem Rücken an der Wand. */
function place(o, a) {
  const [w, d] = size(a.p, a.r), [dx, dz] = a.side ? DIR[a.r] : [0, 0];
  o.position.set(a.x + w / 2 - dx / 2, a.y * U + (a.side ? 0.6 : 0), a.z + d / 2 - dz / 2);
  o.rotation.set(a.side ? -Math.PI / 2 : 0, -a.r * Math.PI / 2, 0, 'YXZ');
  return o;
}
function mesh(a, plain = false) {
  const m = place(new T.Mesh(geo(a.p), mat(a.c)), a);
  m.castShadow = !isClear(a.c); m.receiveShadow = true;
  if (!plain) m.add(new T.LineSegments(edge(a.p), dark(a.c) ? pale : ink));
  return m;
}
/** Viele Teile auf einmal: gleiche Teile in gleicher Farbe als ein einziger Zeichenauftrag. */
function crowd(pieces) {
  const lots = new Map(), one = new T.Object3D();
  for (const a of pieces) { const k = a.p + '|' + a.c; if (!lots.has(k)) lots.set(k, []); lots.get(k).push(a); }
  return [...lots.values()].map((l) => {
    const m = new T.InstancedMesh(geo(l[0].p), mat(l[0].c), l.length);
    l.forEach((a, i) => { place(one, a).updateMatrix(); m.setMatrixAt(i, one.matrix); });
    m.castShadow = !isClear(l[0].c); m.receiveShadow = true; m.frustumCulled = false;
    return m;
  });
}
/** Die Kanten vieler Teile als höchstens zwei Linienzüge, hell auf dunklen und dunkel auf hellen Steinen. */
function outlines(pieces) {
  return [[ink, pieces.filter((a) => !dark(a.c))], [pale, pieces.filter((a) => dark(a.c))]].filter(([, l]) => l.length).map(([stuff, l]) => {
    const src = l.map((a) => edge(a.p).attributes.position), out = new Float32Array(src.reduce((n, p) => n + p.count * 3, 0)); let o = 0;
    const one = new T.Object3D(), v = new T.Vector3();
    l.forEach((a, i) => { const p = src[i]; place(one, a).updateMatrix(); for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j).applyMatrix4(one.matrix).toArray(out, o); o += 3; } });
    return new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(out, 3)), stuff);
  });
}
function lights(scene, r) {
  const g = new T.PMREMGenerator(r), room = new RoomEnvironment();
  scene.environment = g.fromScene(room, 0.03).texture; scene.environmentIntensity = 0.45; g.dispose();
  scene.add(new T.HemisphereLight('#ffffff', '#b9cbd6', 0.85));
  const sun = new T.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-9, 20, -12);
  scene.add(sun);
  return sun;
}
let webgl;
export function canShow() { if (webgl === undefined) { try { webgl = !!document.createElement('canvas').getContext('webgl2'); } catch { webgl = false; } } return webgl; }

/** Modell zum Drehen. steps: Liste von Teilnummern je Schritt. */
export function show(el, pieces, { spin = false, still = false, lift = 0, plate = false, zoom = 1, low = false, road = null, grid = false } = {}) {
  if (!canShow()) { el.innerHTML = '<p class="no3d">Dieses Gerät kann leider kein 3D anzeigen.</p>'; return { step() {}, mark() {}, dispose() {}, set() {} }; }
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  el.append(r.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.5, 400), ctl = new OrbitControls(cam, r.domElement);
  const sun = lights(scene, r), body = new T.Group(); scene.add(body);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  const floor = new T.Mesh(new T.CircleGeometry(200, 40).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.2 }));
  floor.receiveShadow = true; scene.add(floor);
  ctl.enablePan = false; ctl.enableDamping = true; ctl.maxPolarAngle = plate ? 1.5 : 1.62; ctl.autoRotateSpeed = low ? 0.5 : 1.1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ctl.autoRotate = spin && !calm; ctl.addEventListener('start', () => (ctl.autoRotate = false));
  const past = new T.Group(); scene.add(past);
  let all = [], fresh = [], t0 = 0, radius = 5, placed = false;
  // Gezeichnet wird nur, wenn sich etwas ändert. Das schont Akku und schwache Geräte.
  let dirty = true, last = 0, slow = 0, turned = 0;
  const redraw = () => (dirty = r.shadowMap.needsUpdate = true);
  ctl.addEventListener('change', () => (dirty = true)); r.domElement.addEventListener('webglcontextrestored', redraw);
  const base = new T.Group(); scene.add(base);
  function frame() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    r.setSize(w, h); cam.aspect = w / h;
    const f = Math.tan((cam.fov * Math.PI) / 360) * Math.min(1, cam.aspect), dist = (radius / f) * (still ? 1.08 : cam.aspect < 1 || grid ? 1 : 1.28) * zoom;
    const dir = cam.position.clone().sub(ctl.target); if (!placed) dir.set(-0.62, low ? 0.36 : plate ? 0.46 : 0.55, -1);
    placed = true; cam.position.copy(ctl.target).add(dir.setLength(dist)); ctl.minDistance = dist * 0.3; ctl.maxDistance = dist * 1.7;
    if (scene.fog) { scene.fog.near = dist + radius; scene.fog.far = dist + radius + 60; }
    if (lift) cam.setViewOffset(w, h, 0, h * lift, w, h);
    cam.updateProjectionMatrix(); redraw();
  }
  function set(p) {
    body.clear(); pieces = p; if (plate) { all = []; body.add(...crowd(p)); } else { all = p.map((a) => mesh(a)); body.add(...all); }
    const box = new T.Box3().setFromObject(body), s = box.getBoundingSphere(new T.Sphere());
    radius = s.radius; const old = ctl.target.clone(); ctl.target.copy(s.center); if (cam.position.lengthSq()) cam.position.add(s.center.clone().sub(old));
    floor.position.y = box.min.y;
    if (grid) { // Noppenraster am Boden, damit man Abstände zwischen einzelnen Teilen abzählen kann
      base.clear(); const x0 = Math.floor(box.min.x) - 1, x1 = Math.ceil(box.max.x) + 1, z0 = Math.floor(box.min.z) - 1, z1 = Math.ceil(box.max.z) + 1, pts = [];
      for (let x = x0; x <= x1; x++) pts.push(x, 0, z0, x, 0, z1);
      for (let z = z0; z <= z1; z++) pts.push(x0, 0, z, x1, 0, z);
      const l = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)), new T.LineBasicMaterial({ color: '#6fb0d6' }));
      l.position.y = box.min.y + 0.005; base.add(l);
    }
    if (plate) ground(box);
    const q = sun.shadow.camera; q.left = q.bottom = -radius * 1.5; q.right = q.top = radius * 1.5; q.far = 120; q.updateProjectionMatrix();
    sun.position.copy(s.center).add(new T.Vector3(-0.35, 1, -0.6).setLength(50)); sun.target.position.copy(s.center); scene.add(sun.target);
    frame();
  }
  /** Steinewelt: weite Noppenplatte bis in den Dunst, Autos auf der Straße. */
  function ground(box) {
    base.clear();
    const y = box.min.y, cx = Math.round((box.min.x + box.max.x) / 2), cz = Math.round((box.min.z + box.max.z) / 2), R = 34;
    const way = road ?? (y < -0.01 ? [Math.floor(box.min.z) - 1, Math.ceil(box.max.z) + 1] : null);
    const far = new T.Mesh(new T.CircleGeometry(160, 48).rotateX(-Math.PI / 2).translate(cx, y - 0.01, cz), mat('wiese')); far.receiveShadow = true; base.add(far);
    const s = new T.InstancedMesh(dot, mat('wiese'), 4 * R * R), q = new T.Matrix4(); let n = 0;
    for (let x = cx - R; x < cx + R; x++) for (let z = cz - R; z < cz + R; z++) if (!way || z < way[0] || z >= way[1]) s.setMatrixAt(n++, q.makeTranslation(x + 0.5, y, z + 0.5));
    s.count = n; s.receiveShadow = true; base.add(s);
    if (way) {
      const w = new T.Mesh(new T.BoxGeometry(300, 0.02, way[1] - way[0]).translate(cx, y, (way[0] + way[1]) / 2), mat('dunkelgrau')); w.receiveShadow = true; base.add(w);
      for (let x = cx - 60; x < cx + 60; x += 4) for (const z of [way[0] + 0.3, way[1] - 0.3]) base.add(new T.Mesh(stripe, mat('weiss')).translateX(x).translateY(y + 0.02).translateZ(z));
    }
    scene.fog = new T.Fog('#bfe6fb', 50, 100);
    floor.visible = false;
  }
  set(pieces);
  const ease = (x) => 1 - (1 - x) ** 3;
  function tick(now) {
    const gap = now - last;
    if (ctl.autoRotate) {
      if (gap < 30) return; // 30 Bilder je Sekunde reichen zum Drehen
      if (last) { turned += Math.min(gap, 2000); slow = gap > 70 ? slow + 1 : 0; }
      if (slow > 5) { slow = 0; if (r.getPixelRatio() > 1) { r.setPixelRatio(1); redraw(); } else ctl.autoRotate = false; }
      if (turned > 25000) ctl.autoRotate = false;
    }
    ctl.dampingFactor = 1 - 0.95 ** Math.max(1, Math.min(gap, 1000) / 16.7); // nach Zeit, nicht je Bild
    last = now; ctl.update(Math.min(gap, 100) / 1000);
    const falling = now - t0 < fresh.length * 90 + 600;
    if (falling || dirty) fresh.forEach((m, i) => { const k = calm ? 1 : Math.min(1, Math.max(0, (now - t0 - i * 90) / 420)); m.position.y = m.userData.y + (1 - ease(k)) * 3.2; m.visible = k > 0; });
    if (falling) redraw();
    if (!dirty) return;
    dirty = false; r.render(scene, cam);
  }
  const ro = new ResizeObserver(frame); ro.observe(el);
  if (!still) r.setAnimationLoop(tick);
  return {
    set,
    /** Zeigt alles bis zu diesem Schritt, neue Teile mit rotem Rand. */
    step(steps, n, drop = true) {
      all.forEach((m) => { m.visible = false; m.children.length = 1; if (m.userData.y !== undefined) m.position.y = m.userData.y; });
      const old = steps.slice(0, n).flat();
      for (const o of past.children) { if (o.isInstancedMesh) o.dispose(); else o.geometry.dispose(); }
      past.clear();
      if (old.length < 60) old.forEach((i) => (all[i].visible = true));
      else past.add(...crowd(old.map((i) => pieces[i])), ...outlines(old.map((i) => pieces[i])));
      fresh = steps[n].map((i) => all[i]);
      for (const m of fresh) { m.visible = true; m.userData.y = m.position.y; const P = PART[pieces[all.indexOf(m)].p], l = new T.Mesh(m.geometry, hot), H = P.h * U; l.scale.set(1 + 0.14 / P.w, 1 + 0.14 / H, 1 + 0.14 / P.d); l.position.y = -0.07; m.add(l); }
      t0 = drop ? performance.now() : -1e6; redraw();
    },
    /** Lässt einzelne Teile hüpfen. */
    mark(list) { for (const m of fresh) if (m.userData.y !== undefined) { m.position.y = m.userData.y; m.visible = true; } fresh = list.map((i) => all[i]); fresh.forEach((m) => (m.userData.y ??= m.position.y)); t0 = performance.now(); redraw(); },
    picture() { ctl.update(); r.shadowMap.needsUpdate = true; r.render(scene, cam); return r.domElement.toDataURL('image/png'); },
    dispose() { r.setAnimationLoop(null); ro.disconnect(); ctl.dispose(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); }
  };
}

/** Kleines Bild eines Teils. Einmal gezeichnet, dann gemerkt. */
const pics = {}; let studio;
export function pic(id, color) {
  const c = COLORS[color] ? color : 'hellgrau', key = id + c;
  if (pics[key]) return pics[key];
  if (!canShow()) return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect x="1" y="3" width="8" height="5" fill="${COLORS[c][1]}"/></svg>`);
  if (!studio) {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(180, 150);
    studio = { r, scene: new T.Scene(), cam: new T.OrthographicCamera() }; lights(studio.scene, r);
  }
  const { r, scene, cam } = studio, m = mesh({ p: id, c, x: 0, y: 0, z: 0, r: 0 });
  scene.add(m);
  const b = new T.Box3().setFromObject(m), s = b.getBoundingSphere(new T.Sphere()), dir = new T.Vector3(-0.75, 0.85, -1).normalize();
  cam.position.copy(s.center).addScaledVector(dir, 40); cam.lookAt(s.center); cam.updateMatrixWorld();
  let X = 0, Y = 0; // passend zuschneiden
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const v = new T.Vector3(x, y, z).applyMatrix4(cam.matrixWorldInverse); X = Math.max(X, Math.abs(v.x)); Y = Math.max(Y, Math.abs(v.y)); }
  const k = Math.max(X / 1.2, Y, 0.75) * 1.06;
  Object.assign(cam, { left: -k * 1.2, right: k * 1.2, top: k, bottom: -k, near: 0.1, far: 100 }); cam.updateProjectionMatrix();
  r.render(scene, cam); scene.remove(m);
  return (pics[key] = r.domElement.toDataURL('image/png'));
}
