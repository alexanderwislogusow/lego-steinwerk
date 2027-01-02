// 3D-Anzeige: Formen der Teile, Modellansicht, kleine Teilebilder.
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PART, COLORS, isClear } from './catalog.js';
import { longUrl } from './extra.js';
import { size, broad } from './engine.js';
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
/** Grundriss [x, z] senkrecht hochgezogen. */
const upright = (pts, y0, h) => at(ro(new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), { depth: h - y0, bevelEnabled: false }), -Math.PI / 2), 0, y0, 0);
const half = (x, from) => Array.from({ length: 11 }, (_, i) => { const a = ((from + i * 18) * Math.PI) / 180; return [x + 0.485 * Math.cos(a), 0.5 + 0.485 * Math.sin(a)]; });
/** Was vorne (-z) an einem Teil dransitzt. */
const clasp = (x, y, stand) => [at(stand ? ro(new T.TorusGeometry(0.17, 0.07, 8, 16, 4.6), Math.PI / 2, 0, 0.8) : ro(new T.TorusGeometry(0.17, 0.07, 8, 16, 4.6), 0, Math.PI / 2, 0), x, y, -0.2), bx(x - 0.1, x + 0.1, y - 0.1, y + 0.1, -0.07, 0.05)];
const loop = (x, y) => [at(new T.TorusGeometry(0.24, 0.09, 8, 20), x, y, 0)];
const knob = (x, y) => [at(ro(cy(0, 0, 0, 0.1, 0.3, 0.1, 14), -Math.PI / 2), x, y, 0.02)];
const END = (w, d, h, end) => {
  const m = w / 2, y = h / 2, two = w > 1 ? [0.5, w - 0.5] : [m];
  switch (end) {
    case 'stand': return clasp(m, y, true);
    case 'two': return two.flatMap((x) => clasp(x, y));
    case 'top': return [at(ro(new T.TorusGeometry(0.2, 0.08, 8, 16, 4.4), 0, 0, -0.65), m, h + 0.26, d / 2)];
    case 'ring': return [at(ro(new T.TorusGeometry(0.2, 0.1, 10, 20), Math.PI / 2), m, y, -0.24)];
    case 'tooth': return [hull([m - 0.25, 0, 0.1], [m + 0.25, 0, 0.1], [m - 0.25, h, 0.1], [m + 0.25, h, 0.1], [m, 0.05, -0.75])];
    case 'teeth': return [0.35, m, w - 0.35].map((x) => hull([x - 0.2, 0, 0.1], [x + 0.2, 0, 0.1], [x - 0.2, h, 0.1], [x + 0.2, h, 0.1], [x, 0.05, -0.55]));
    case 'fang': return [hull([m - 0.25, 0, 0.1], [m + 0.25, 0, 0.1], [m - 0.25, 0, -0.25], [m + 0.25, 0, -0.25], [m, h + 0.75, -0.2])];
    case 'bar': return [at(ro(cy(0, 0, 0, 0.1, w - 0.2, 0.1, 14), 0, 0, -Math.PI / 2), 0.1, y, -0.35), ...[0.1, w - 0.26].map((x) => bx(x, x + 0.16, y - 0.08, y + 0.08, -0.38, 0.05))];
    case 'grips': return [0.2, w - 0.2].map((x) => at(ro(cy(0, 0, 0, 0.1, 0.55, 0.1, 14), -Math.PI / 2), x, y, 0.05));
    case 'mast': return [cy(m, h, d / 2, 0.16, 0.8, 0.16, 18)];
    case 'rail': return [rb(G, w - G, y, h, -0.22, 0.05)];
    case 'tube': return [at(ro(cy(0, 0, 0, 0.24, 0.75, 0.24, 18), -Math.PI / 2), m, y, 0.05)];
    case 'nub': return [at(ro(nub(0, 0, 0), -Math.PI / 2), m, y, G)];
    case 'nubs': return two.map((x) => at(ro(nub(0, 0, 0), -Math.PI / 2), x, y, G));
    case 'balls': return [-0.25, w + 0.25].map((x) => at(new T.SphereGeometry(0.27, 18, 14), x, y, d / 2));
    case 'endclip': return [at(ro(new T.TorusGeometry(0.22, 0.09, 8, 18, 4.4), Math.PI / 2, 0, 2.4), -0.22, y, d / 2)];
    case 'lows': return Array.from({ length: w }, (_, i) => at(ro(cy(0, 0, 0, 0.3, 0.3), -Math.PI / 2), i + 0.5, -0.12, 0.12));
    case 'peg': return [at(ro(cy(0, 0, 0, 0.14, 0.75), -Math.PI / 2), m, y, 0.05)];
    case 'endball': return [at(new T.SphereGeometry(0.27, 18, 14), -0.25, y, d / 2)];
    case 'threeballs': return [...END(w, d, h, 'balls'), at(new T.SphereGeometry(0.27, 18, 14), m, y, -0.25)];
    case 'balltop': return [at(new T.SphereGeometry(0.42, 18, 14), 0.35, h + 0.45, d / 2)];
    case 'endpin': return [cy(-0.25, 0.2, d / 2, 0.15, h - 0.4), cy(-0.25, h * 0.6, d / 2, 0.27, 0.25), rb(-0.25, 0.05, h * 0.6, h * 0.8, d / 2 - 0.12, d / 2 + 0.12)];
    case 'ball': return [at(new T.SphereGeometry(0.26, 18, 14), m, y, -0.3), ...knob(m, y)];
    case 'socket': return [at(ro(new T.TorusGeometry(0.26, 0.1, 10, 20, 4.4), Math.PI / 2, 0, 0.9), m, y, -0.32)];
    case 'eye': return [at(ro(new T.TorusGeometry(0.28, 0.11, 10, 22), 0, 0, 0), m, y, -0.06), ...loop(m, y)];
    case 'eyes': return two.flatMap((x) => loop(x, y));
    case 'hub': return knob(m, y).map((g) => at(ro(g, 0), 0, 0, -0.12));
    case 'hubs': return [at(ro(cy(0, 0, 0, 0.12, w + 0.7, 0.12, 14), 0, 0, -Math.PI / 2), -0.35, y, d / 2)];
    case 'finger': return [rb(m - 0.14, m + 0.14, 0, h, -0.42, 0.05)];
    case 'fingers': return [-0.34, 0.14].map((x) => rb(m + x, m + x + 0.2, 0, h, -0.42, 0.05));
    case 'left': return [rb(-0.42, 0.05, 0, h, d / 2 - 0.14, d / 2 + 0.14)];
    case 'lefts': return [-0.34, 0.14].map((z) => rb(-0.42, 0.05, 0, h, d / 2 + z, d / 2 + z + 0.2));
    default: return clasp(m, y);
  }
};
const nubs = (w, d, y, test = () => true) => { const o = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (test(i, j)) o.push(nub(i + 0.5, y, j + 0.5)); return o; };
const arc = (z0, y0, z1, y1) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI / 2; return [z0 + (z1 - z0) * (1 - Math.cos(a)), y0 + (y1 - y0) * Math.sin(a)]; });

const ball = (x, y, z, r, sx = 1, sy = 1, sz = 1) => at(new T.SphereGeometry(r, 16, 12).scale(sx, sy, sz), x, y, z), M = 0.5;
/** Formen der Sonderteile. Vorne ist -z. Haare und Hüte reichen nach unten über den Kopf. */
const DECO = {
  legs: () => [...[0.06, 1.03].flatMap((x) => [rb(x, x + 0.91, 0, 1.62, 0.18, 0.86), rb(x, x + 0.91, 0, 0.35, 0.02, 0.6)]), rb(0.08, 1.92, 1.55, 1.85, 0.16, 0.86), bx(0.3, 1.7, 1.8, 2, 0.3, 0.75)],
  torso: () => [hull([0.1, 0, 0.18], [1.9, 0, 0.18], [0.1, 0, 0.86], [1.9, 0, 0.86], [0.38, 1.5, 0.22], [1.62, 1.5, 0.22], [0.38, 1.5, 0.82], [1.62, 1.5, 0.82]), cy(1, 1.48, M, 0.26, 0.13), ...[-1, 1].flatMap((k) => [tube(0.19, [1 + k * 0.72, 1.25, 0.5], [1 + k * 0.98, 0.8, 0.5], [1 + k * 0.82, 0.45, 0.05], [1 + k * 0.56, 0.42, -0.25]), at(ro(new T.TorusGeometry(0.16, 0.07, 8, 16, 4.7), Math.PI / 2, 0, 0.8), 1 + k * 0.5, 0.42, -0.45)])],
  head: () => [cy(M, 0, M, 0.3, 0.12), cy(M, 0.1, M, 0.44, 0.1, 0.38, 24), cy(M, 0.2, M, 0.44, 0.75, 0.44, 24), cy(M, 0.95, M, 0.34, 0.1, 0.44, 24), nub(M, 1.04, M), ball(0.35, 0.68, 0.08, 0.055), ball(0.65, 0.68, 0.08, 0.055), tube(0.03, [0.32, 0.43, 0.1], [M, 0.35, 0.05], [0.68, 0.43, 0.1])],
  hair2: () => [at(new T.SphereGeometry(0.58, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.75, 1), M, -0.2, M + 0.04), rb(0.05, 0.95, -0.75, -0.1, 0.6, 1.06), ...[0, 0.88].map((x) => rb(x, x + 0.12, -0.6, -0.1, 0.25, 0.9))],
  cap: () => [at(new T.SphereGeometry(0.56, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.8, 1), M, -0.22, M), cy(M, -0.28, M, 0.57, 0.08, 0.57, 24), rb(0.12, 0.88, -0.28, -0.2, -0.4, 0.2)],
  tophat: () => [cy(M, -0.25, M, 0.68, 0.08, 0.68, 24), cy(M, -0.2, M, 0.47, 0.85, 0.5, 24)],
  helm: () => [at(new T.SphereGeometry(0.6, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), M, -0.35, M), rb(-0.08, 1.08, -0.95, -0.3, 0.55, 1.1), ...[-0.1, 0.98].map((x) => rb(x, x + 0.12, -0.9, -0.3, 0.1, 0.9))],
  tool: (w, d, h, P) => { const e = P.info?.[1] ?? '', s = cy(M, 0, M, 0.08, h, 0.08, 10), is = (t) => new RegExp(t, 'i').test(e); return is('sword|katana|cutlass|scimitar|rapier|knife|dagger') ? [cy(M, 0.1, M, 0.08, 0.6, 0.08, 10), bx(0.25, 0.75, 0.68, 0.76, 0.4, 0.6), hull([0.38, 0.76, M], [0.62, 0.76, M], [M, 0.76, 0.45], [M, 0.76, 0.55], [0.4, h - 0.3, M], [0.6, h - 0.3, M], [M, h, M], [M, h - 0.3, 0.46], [M, h - 0.3, 0.54])] : is('axe') ? [s, hull([0.45, h - 0.6, 0.46], [0.45, h - 0.6, 0.54], [0.45, h - 0.15, 0.46], [0.45, h - 0.15, 0.54], [0, h - 0.85, M], [0, h + 0.05, M])] : is('shovel') ? [s, rb(0.25, 0.75, h - 0.8, h, 0.44, 0.56)] : is('broom') ? [s, rb(0.05, 0.95, 0, 0.35, 0.3, 0.7)] : is('hammer|mallet') ? [s, at(ro(cy(0, -0.35, 0, 0.18, 0.7), 0, 0, Math.PI / 2), M, h - 0.18, M)] : is('wrench|spanner') ? [s, at(new T.TorusGeometry(0.16, 0.08, 8, 16, 4.6), M, h, M)] : is('pan') ? [cy(M, 0, M, 0.08, 0.9, 0.08, 10), at(ro(cy(0, 0, 0, 0.42, 0.14, 0.38, 24), Math.PI / 2), M, h - 0.3, 0.43)] : [s, cy(M, h - 0.45, M, 0.15, 0.45, 0.01, 10)]; },
  claw: () => [at(ro(cy(0, 0, 0, 0.17, 0.5), Math.PI / 2), M, 0.3, 0.5), hull([0.3, 0.1, 0.5], [0.7, 0.1, 0.5], [0.3, 0.5, 0.5], [0.7, 0.5, 0.5], [0.4, 0.45, 0.1], [0.6, 0.45, 0.1], [M, 0, -0.35])],
  spike: () => [cy(M, 0, M, 0.15, 0.4), cy(M, 0.35, M, 0.3, 0.9, 0.04)],
  ballpin: () => [ball(0.3, 0.3, M, 0.3), at(ro(cy(0, 0, 0, 0.14, 1.5), 0, 0, -Math.PI / 2), 0.4, 0.3, M), at(ro(cy(0, 0, 0, 0.24, 0.15), 0, 0, -Math.PI / 2), 0.95, 0.3, M)],
  cuppin: () => [at(ro(new T.TorusGeometry(0.28, 0.14, 10, 20, 4.4), Math.PI / 2, 0, 2.4), 0.35, 0.3, M), at(ro(cy(0, 0, 0, 0.15, 1.1), 0, 0, -Math.PI / 2), 0.7, 0.3, M)],
  cupball: () => [at(ro(new T.TorusGeometry(0.28, 0.14, 10, 20, 4.4), Math.PI / 2, 0, 2.4), 0.35, 0.3, M), at(ro(cy(0, 0, 0, 0.12, 0.7), 0, 0, -Math.PI / 2), 0.7, 0.3, M), ball(1.5, 0.3, M, 0.3)],
  step: () => [rb(0, 1.05, 0, 0.4, G, 1 - G), rb(0.95, 2, 0.4, 0.8, G, 1 - G), hull([0.9, 0, G], [0.9, 0, 1 - G], [0.95, 0.42, G], [0.95, 0.42, 1 - G], [1.95, 0.42, G], [1.95, 0.42, 1 - G]), nub(0.5, 0.4, M), nub(1.5, 0.8, M)],
  saddle: (w, d, h) => [hull(...[G, 1 - G].flatMap((z) => [[0, 0, z], [w, 0, z], [0, 0.2, z], [w, 0.2, z], [w / 2 - 0.45, h, z], [w / 2 + 0.45, h, z]])), nub(w / 2, h, M)],
  slot: (w, d, h) => [rb(G, w - G, 0, h * 0.33, G, d - G), rb(G, w - G, h * 0.67, h, G, d - G), rb(G, w - G, 0.1, h - 0.1, 0.6, d - G), ...nubs(w, d, h)],
  globe: () => [ball(1, 1, 1, 1), at(new T.TorusGeometry(1, 0.06, 8, 36).rotateX(Math.PI / 2), 1, 1, 1), at(ro(cy(0, 0, 0, 0.25, 0.15), -Math.PI / 2), 1, 1, 0.08)],
  petal: (w, d, h) => [hull([w, 0, 0], ...Array.from({ length: 63 }, (_, i) => { const a = ((i % 9) / 16) * Math.PI, b = (Math.floor(i / 9) / 12) * Math.PI; return [[0, 0.1], [0, 0]].map(([, y]) => [w - w * Math.sin(a) * Math.cos(b), y + (h - 0.1) * Math.sin(b), w * Math.cos(a) * Math.cos(b)]); }).flat())],
  flame: () => [ball(M, 0.45, M, 0.45, 1, 1, 1), cy(M, 0.6, M, 0.4, 1.1, 0.02, 12)],
  elbow: () => [cy(M, 0, M, 0.2, 0.3), tube(0.2, [M, 0.1, M], [M, 0.8, 0.45], [M, 1.5, 0.1], [M, 1.5, -0.3]), at(ro(cy(0, -0.45, 0, 0.17, 0.9), 0, 0, Math.PI / 2), M, 0.15, M)],
  jaw: () => [hull([0.1, 0, 3], [1.9, 0, 3], [0.1, 0.35, 3], [1.9, 0.35, 3], [0.65, 0, 0], [1.35, 0, 0], [0.65, 0.3, 0], [1.35, 0.3, 0]), ...[0.7, 1.3].map((x) => cy(x, 0.3, 0.3, 0.1, 0.25, 0.01)), nub(1, 0.35, 2.3)],
  beak: () => [hull([0.1, 0.1, 3], [1.9, 0.1, 3], [0.2, 1.6, 2.8], [1.8, 1.6, 2.8], [0.2, 1.5, 1.8], [1.8, 1.5, 1.8], [0.6, 0.2, 0], [1.4, 0.2, 0], [0.7, 0.6, 0.05], [1.3, 0.6, 0.05]), ball(0.28, 1, 1.5, 0.16), ball(1.72, 1, 1.5, 0.16), nub(0.6, 1.58, 2.4), nub(1.4, 1.58, 2.4)],
  rod: () => [tube(0.12, [0, 0.2, M], [1.5, 0.7, M], [3, 0.9, M], [4.5, 0.7, M], [6, 0, M])],
  wing: () => [upright([[0, 0.4], [1.2, 0.2], [3, 0], [5, 0.2], [6, 0.8], [5, 1.3], [4.3, 1.2], [3.7, 1.9], [2.8, 1.7], [2.2, 2.4], [1.4, 2.2], [0.7, 3], [0.3, 1.8]], 0, 0.12), ...[[0.1, 0.5], [6, 0.8], [3.2, 0.05]].map(([x, z]) => at(new T.TorusGeometry(0.22, 0.09, 8, 18).rotateX(Math.PI / 2), x, 0.08, z))],
  octo: (w, d, h) => [upright([[0.4, G], [w - 0.4, G], [w - G, 0.4], [w - G, d - 0.4], [w - 0.4, d - G], [0.4, d - G], [G, d - 0.4], [G, 0.4]], 0, h), nub(w / 2, h, d / 2)],
  offset: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), ...Array.from({ length: (w - 1) * d }, (_, i) => nub((i % (w - 1)) + 1, h, Math.floor(i / (w - 1)) + 0.5))],
  ledge: (w, d, h) => [profile([[G, 0], [d - G, 0], [d - G, h], [d - 1, h], [G, 0.3]], G, w - G), ...nubs(w, d, h, (i, j) => j === d - 1)],
  ridge: () => [rb(G, 2 - G, 0, 1, G, 1 - G), hull(...[G, 1 - G].flatMap((z) => [[0, 0.3, z], [1.05, 0.3, z], [0.75, 2, z]])), nub(1.5, 1, M)],
  tent: (w, d, h) => [hull([0, 0, 0], [w, 0, 0], [0, 0, d], [w, 0, d], [0, 0.3, 0], [w, 0.3, 0], [0, 0.3, d], [w, 0.3, d], [0, h, d / 2], [w, h, d / 2])],
  ramp: (w, d, h, P) => [profile([[G, 0], [d - G, 0], [d - G, h], [G, 0.2]], G, w - G), ...(P.knobs ? [0.5, 1.5].map((z) => at(ro(nub(0, 0, 0), -Math.atan((h - 0.2) * 0.4 / d)), w / 2, 0.2 + ((h - 0.2) * z) / d, z)) : [])],
  tub: (w, d, h) => [cy(M, 0, M, 0.48, h * 0.5), at(new T.CylinderGeometry(0.48, 0.48, h * 0.5, 20, 1, true, Math.PI / 2, Math.PI), M, h * 0.75, M), at(new T.CylinderGeometry(0.36, 0.36, h * 0.5, 20, 1, false, Math.PI * 0.75, Math.PI / 2), M, h * 0.75, M)],
  hood: (w, d, h) => [at(new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(w / 2 - G, h - 0.3, d / 2 - G), w / 2, 0.3, d / 2), at(new T.CylinderGeometry(1, 1, 0.3, 28).scale(w / 2 - G, 1, d / 2 - G), w / 2, 0.15, d / 2)],
  shell: (w, d, h) => [ball(w / 2, h / 2, M, 1, w / 2, h / 2, 0.5), at(new T.TorusGeometry(1, 0.08, 8, 36).scale(w / 2, h / 2, 1), w / 2, h / 2, M + 0.1)],
  face: (w, d, h) => [ball(w / 2, h / 2, d / 2, 1, w / 2, h / 2, d / 2), ball(w / 2, h * 0.3, d * 0.1, 1, w * 0.3, h * 0.16, d * 0.2), ...[0.24, 0.76].map((x) => ball(w * x, h * 0.6, d * 0.12, 1, w * 0.09, h * 0.14, d * 0.08))],
  fork: () => [cy(1, 0, M, 0.15, 0.7), at(ro(cy(0, 0, 0, 0.14, 1.4), 0, 0, -Math.PI / 2), 0.3, 0.75, M), ...[0.4, 1.6].map((x) => at(ro(new T.TorusGeometry(0.28, 0.12, 10, 20, 4.4), 0, Math.PI / 2, 0).rotateX(0.9), x, 1.15, M))],
  hook: () => [at(ro(cy(0, 0, 0, 0.35, 0.9), 0, 0, -Math.PI / 2 + 0.5), 0, 0.4, M), at(ro(new T.TorusGeometry(0.35, 0.15, 10, 20, 4.4), 0, 0, 2.6), 1, 1.25, M)],
  joint: () => [cy(M, 0, M, 0.3, 1), cy(M, 0.9, M, 0.2, 0.3), at(ro(cy(0, 0, 0, 0.36, 0.8), Math.PI / 2), M, 1.4, 0.1)],
  fist: () => [ball(M, 0.4, 0.6, 0.45, 1, 0.9, 1.1), ...[0.25, 0.5, 0.75].map((x) => ball(x, 0.35, 0.1, 0.17, 1, 1.2, 1.6))],
  needle: (w) => [at(ro(cy(0, 0, 0, 0.17, 0.5), 0, 0, -Math.PI / 2), 0, 0.3, M), at(ro(cy(0, 0, 0, 0.22, w - 0.45, 0.03), 0, 0, -Math.PI / 2), 0.45, 0.3, M)],
  bent: (w, d, h) => [tube(0.2, [0, 0.2, M], [w * 0.35, 0.25, M], [w * 0.9, h * 0.4 - 0.25, M], [w, h * 0.4 + 0.1, M], [w, h * 0.4 + 0.5, M])],
  splash: () => [cy(M, 0, 1.5, 0.45, 0.4), nub(M, 0.4, 1.5), ...[-0.6, 0, 0.6].map((x) => hull([M - 0.15, 0, 1.4], [M + 0.15, 0, 1.4], [M - 0.15, 0.3, 1.4], [M + 0.15, 0.3, 1.4], [M + x - 0.2, 0.15, 0.3], [M + x + 0.2, 0.15, 0.3], [M + x, 0.35, 0.3], [M + x * 1.5, 0.25, -0.6]))],
  tail: () => [tube(0.22, [0.2, 0, M], [0.5, 0.6, M], [1, 1.3, M]), ball(1.05, 1.7, M, 0.6, 1, 1.3, 0.8), ball(0.75, 2.5, M, 0.5, 1, 1.1, 0.8)],
  ear: (w) => [at(ro(cy(0, 0, 0, 0.3, 0.5, 0.45), 0, 0, -Math.PI / 2), 0, 0.4, M), ball(w * 0.45, 0.4, M, 1, w * 0.4, 0.4, 0.55), at(ro(cy(0, 0, 0, 0.42, w * 0.5, 0.03), 0, 0, -Math.PI / 2), w * 0.55, 0.4, M)],
  earlet: () => [at(new T.TorusGeometry(0.3, 0.14, 10, 22), M, 0.4, M), hull(...[0.35, 0.65].flatMap((z) => [[0.08, 0.5, z], [0.92, 0.5, z], [0.25, 0.8, z], [0.75, 0.8, z]]), [M, 1.7, M])],
  collar: (w, d, h) => [cy(w / 2, 0, d / 2, w / 2 - G, h, 1.05, 30), ...[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z]) => nub(w / 2 + x, h, d / 2 + z))],
  bentplate: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h), hull(...[G, w - G].flatMap((x) => [[x, 0, 0.1], [x, h, 0.1], [x, -1.2, -1.2], [x, h - 1.2, -1.5]])), ...[0.5, 1.5].flatMap((x) => [0.3, 0.75].map((k) => at(ro(nub(0, 0, 0), -0.65), x, h - 1.2 * k, 0.1 - 1.6 * k)))],
  tree: (w, d, h) => [cy(w / 2, 0, d / 2, 0.95, 0.3), cy(w / 2, 0, d / 2, 0.35, h * 0.5, 0.25), ball(w / 2, h * 0.68, d / 2, 1.75, 1, h * 0.18 / 1.0 / 1.3, 1), ...[[1.1, 0.5, 1], [2.9, 0.55, 1.2], [1.2, 0.52, 2.9], [2.9, 0.48, 2.8]].map(([x, y, z]) => ball(x, h * y, z, 0.95)), ball(w / 2, h * 0.86, d / 2, 0.95)],
  pine: (w, d, h) => [cy(w / 2, 0, d / 2, w * 0.22, h * 0.15), ...[0, 1, 2, 3].map((i) => cy(w / 2, h * (0.1 + i * 0.21), d / 2, (w / 2 - 0.03) * (1 - i * 0.2), h * 0.27, 0.12, 9))],
  bush: (w, d, h) => [cy(1, 0, 1, 0.8, 0.3), ...[0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3, 4].map((k) => { const a = (k * 2 * Math.PI) / 5 + i * 0.6, q = 0.55 - i * 0.1; return ball(1 + Math.cos(a) * q, 0.45 + (i * (h - 0.9)) / 4, 1 + Math.sin(a) * q, 0.42 - i * 0.03); })), ball(1, h - 0.45, 1, 0.45)],
  sprout: () => [cy(M, 0, M, 0.45, 0.3), ...[0.5, 2.6, 4.7].map((a) => hull(...[[0.1, 0.2, 0], [0.6, 0.55, 0.26], [0.6, 0.55, -0.26], [1.05, 0.5, 0], [0.55, 0.68, 0]].map(([x, y, z]) => [M + x * Math.cos(a) - z * Math.sin(a), y, M + x * Math.sin(a) + z * Math.cos(a)])))],
  bale: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h), ...[0.25, 0.45].map((y) => bx(-0.01, w + 0.01, y, y + 0.06, -0.01, d + 0.01))],
  frog: () => [ball(M, 0.3, 0.55, 0.42, 1, 0.7, 1), ball(M, 0.45, 0.25, 0.28, 1.1, 0.7, 1), ball(0.32, 0.65, 0.2, 0.11), ball(0.68, 0.65, 0.2, 0.11), ...[0.08, 0.92].flatMap((x) => [ball(x, 0.15, 0.7, 0.24, 0.6, 0.6, 1.2), ball(x, 0.07, 0.12, 0.13, 1, 0.5, 1.4)])],
  bird: () => [cy(M, 0, M, 0.3, 0.2), ball(M, 0.7, M, 0.35, 0.9, 1.4, 1), ball(M, 1.25, 0.38, 0.27), hull([0.4, 1.3, 0.16], [0.6, 1.3, 0.16], [M, 1.15, 0.14], [M, 1.08, -0.08]), hull([0.3, 0.6, 0.7], [0.7, 0.6, 0.7], [0.35, -0.1, 1.15], [0.65, -0.1, 1.15], [M, 0.5, 0.85]), ...[0.16, 0.84].map((x) => ball(x, 0.68, 0.55, 0.28, 0.35, 1.5, 1))],
  crab: () => [ball(M, 0.28, M, 0.45, 1.1, 0.6, 0.85), ball(0.35, 0.58, 0.25, 0.08), ball(0.65, 0.58, 0.25, 0.08), ...[-1, 1].flatMap((k) => [tube(0.08, [M + k * 0.4, 0.25, 0.35], [M + k * 0.65, 0.25, 0.1], [M + k * 0.5, 0.25, -0.15]), ball(M + k * 0.45, 0.25, -0.2, 0.17), ...[0.5, 0.75].map((z) => tube(0.05, [M + k * 0.4, 0.25, z], [M + k * 0.62, 0.3, z + 0.03], [M + k * 0.72, 0.02, z + 0.06]))])],
  chair: () => [rb(0.1, 1.9, 0.5, 0.72, 0.1, 1.9), rb(0.1, 1.9, 0.6, 2, 1.7, 1.9), rb(0.3, 1.7, 0, 0.55, 0.3, 1.7), nub(0.5, 0.72, 0.5), nub(1.5, 0.72, 0.5)],
  crate: (w, d, h) => [rb(0.08, w - 0.08, 0, h - 0.15, 0.08, d - 0.08), rb(G, w - G, h - 0.25, h, G, d - G), rb(G, w - G, 0, 0.2, G, d - G), ...[G, w - 0.2].flatMap((x) => [G, d - 0.2].map((z) => bx(x, x + 0.18, 0, h, z, z + 0.18)))],
  barrel: (w, d, h) => [cy(1, 0, 1, 0.72, h / 2, 0.97, 24), cy(1, h / 2, 1, 0.97, h / 2, 0.72, 24), ...[0.2, 0.75].map((k) => at(ro(new T.TorusGeometry(0.87, 0.05, 8, 28), Math.PI / 2), 1, h * k + 0.06, 1))],
  bucket: () => [at(new T.LatheGeometry([[0, 0.02], [0.32, 0.02], [0.45, 0.95], [0.5, 0.95], [0.5, 1.03], [0.38, 1.03], [0.27, 0.15], [0, 0.15]].map((p) => new T.Vector2(...p)), 24), M, 0, M)],
  goblet: () => [at(new T.LatheGeometry([[0, 0], [0.4, 0], [0.38, 0.12], [0.12, 0.25], [0.1, 0.5], [0.4, 0.75], [0.42, 1.15], [0.34, 1.15], [0.3, 0.8], [0, 0.65]].map((p) => new T.Vector2(...p)), 24), M, 0, M)],
  cup: () => [at(new T.LatheGeometry([[0, 0], [0.36, 0], [0.36, 0.75], [0.28, 0.75], [0.28, 0.15], [0, 0.15]].map((p) => new T.Vector2(...p)), 24), M, 0, M), at(new T.TorusGeometry(0.2, 0.06, 8, 16), 0.95, 0.38, M)],
  bottle: () => [at(new T.LatheGeometry([[0, 0], [0.38, 0], [0.38, 0.8], [0.15, 1.1], [0.15, 1.5], [0, 1.5]].map((p) => new T.Vector2(...p)), 24), M, 0, M)],
  scoop: (w, d, h) => [profile([[G, 0], [d - G, 0], [d - G, 0.4], [0.6, h], [G, h]], 0.1, w - 0.1), ...[0.3, 0.6, 0.9].map((y) => bx(0.2, w - 0.2, y, y + 0.1, -0.06, 0.05))],
  wheelstand: (w, d) => [rb(G, w - G, 0, 0.4, G, d - G), hull([0.7, 0.4, 0.3], [1.3, 0.4, 0.3], [0.7, 0.4, 0.8], [1.3, 0.4, 0.8], [0.85, 1.3, 0.25], [1.15, 1.3, 0.25], [0.85, 1.3, 0.45], [1.15, 1.3, 0.45]), at(ro(new T.TorusGeometry(0.55, 0.08, 10, 28), -1), 1, 1.45, 0.35), at(ro(bx(-0.5, 0.5, -0.06, 0.06, -0.04, 0.04), -1), 1, 1.45, 0.35)],
  tap: () => [cy(M, 0, M, 0.4, 0.3), cy(M, 0.3, M, 0.2, 0.75), tube(0.15, [M, 0.65, M], [M, 0.68, 0.05], [M, 0.4, -0.15]), rb(0.2, 0.8, 1, 1.12, 0.4, 0.6)],
  lever: () => [cy(M, 0, M, 0.47, 0.3), ball(M, 0.35, M, 0.28), tube(0.08, [M, 0.3, M], [M, 0.9, 0.62], [M, 1.45, 0.75]), ball(M, 1.5, 0.76, 0.12)],
  swirl: () => [cy(M, 0, M, 0.47, 0.2), ...[[0.44, 0.28], [0.33, 0.46], [0.21, 0.62]].map(([r, y]) => at(ro(new T.TorusGeometry(r * 0.6, r * 0.42, 10, 22), Math.PI / 2), M, y, M)), cy(M, 0.62, M, 0.14, 0.25, 0.01)],
  fez: () => [cy(M, 0, M, 0.58, 0.78, 0.44, 28)],
  scope: () => [cy(M, 0, M, 0.45, 0.35), cy(M, 0.35, M, 0.34, 0.9), cy(M, 1.25, M, 0.27, 0.72), nub(M, 1.9, M)],
  pillar: (w, d, h) => [cy(M, 0, M, 0.47, 0.35), cy(M, 0.3, M, 0.3, h - 0.6), cy(M, h - 0.35, M, 0.47, 0.35), nub(M, h, M)],
  stump: (w, d, h) => [cy(1, 0, 1, 0.97, 0.25, 0.97, 30), cy(1, 0.25, 1, 0.97, h - 0.25, 0.55, 30), nub(1, h, 1)],
  jar: (w, d, h) => [cy(1, 0, 1, 0.9, h - 0.9, 0.9, 30), at(new T.SphereGeometry(0.9, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 1, h - 0.9, 1), nub(1, h - 0.03, 1)],
  rail: (w, d, h) => [rb(G, w - G, 0, 0.3, 0.15, 0.85), rb(G, w - G, h - 0.35, h, 0.15, 0.85), ...Array.from({ length: w }, (_, i) => [cy(i + 0.5, 0.3, M, 0.14, h - 0.6, 0.14, 12), ball(i + 0.5, h / 2, M, 0.24), nub(i + 0.5, h, M)]).flat()]
};
const SHAPES = {
  ...DECO,
  box: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h)],
  jumper: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), nub(w / 2, h, d / 2)],
  handleplate: (w, d, h) => [...SHAPES.box(w, d, h), bx(-0.35, 0, 0.1, 0.3, 0.1, 0.25), bx(-0.35, 0, 0.1, 0.3, 0.75, 0.9), at(ro(cy(0, -0.5, 0, 0.13, 1), Math.PI / 2), -0.4, 0.2, 0.5)],
  slope: (w, d, h) => [profile([[G, 0], [d - G, 0], [d - G, h], [d - 1, h], [G, 0.2]], G, w - G), ...nubs(w, d, h, (i, j) => j === d - 1)],
  cheese: (w, d, h) => [profile([[G, 0], [d - G, 0], [d - G, h], [d - 0.12, h], [G, 0.16]], G, w - G)],
  bow: (w, d, h) => [profile([[d - G, 0], [G, 0], ...arc(G, 0.15, d / 2, h), ...arc(d - G, 0.15, d / 2, h).reverse().slice(1)], G, w - G)],
  side: (w, d, h) => [...SHAPES.box(w, d, h), ...Array.from({ length: w }, (_, i) => at(ro(nub(0, 0, 0), -Math.PI / 2), i + 0.5, h / 2, G))],
  side2: (w, d, h) => [...SHAPES.side(w, d, h), at(ro(nub(0, 0, 0), Math.PI / 2), 0.5, h / 2, 1 - G)],
  ribbed: (w, d, h) => [rb(G, w - G, 0, h, 0.1, 0.9), ...Array.from({ length: 5 }, (_, i) => bx(0.04 + i * 0.44, 0.2 + i * 0.44, 0.06, h - 0.06, G, 1 - G)), ...nubs(w, d, h)],
  masonry: (w, d, h) => [rb(0.03, w - 0.03, 0, h, 0.05, 0.95), ...[[0.04, 1.28, 0.06], [1.34, 1.96, 0.06], [0.04, 0.64, 0.63], [0.7, 1.96, 0.63]].flatMap(([a, b, y]) => Array.from({ length: w / 2 }, (_, i) => bx(a + 2 * i, b + 2 * i, y, y + 0.5, G, 1 - G))), ...nubs(w, d, h)],
  dome: (w, d, h) => [at(new T.SphereGeometry(w / 2 - G, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, (h - 0.2) / (w / 2), 1), w / 2, 0.2, d / 2), cy(w / 2, 0, d / 2, w / 2 - G, 0.2, w / 2 - G, 32), nub(w / 2, h - 0.03, d / 2)],
  blossom: (w) => [...[0, 1, 2, 3].map((i) => cy(w / 2 + Math.cos(i * Math.PI / 2) * w * 0.27, 0.1, w / 2 + Math.sin(i * Math.PI / 2) * w * 0.27, w * 0.23, 0.22)), cy(w / 2, 0, w / 2, w * 0.25, 0.32), nub(w / 2, 0.32, w / 2)],
  gate: (w, d, h) => [at(ro(profile([[w - G, h], [G, h], [G, 0], [1, 0], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [w / 2 - (w / 2 - 1) * Math.cos(a), (h - 0.35) * Math.sin(a)]; }), [w - 1, 0], [w - G, 0]], G, 1 - G), 0, Math.PI / 2), 0, 0, 1), ...nubs(w, d, h)],
  corner: (w, d, h) => [hull([0, 0, 0], [2, 0, 0], [0, 0, 2], [2, 0, 2], [0, 0.2, 0], [2, 0.2, 0], [0, 0.2, 2], [1, h, 1], [2, h, 1], [1, h, 2], [2, h, 2]), nub(1.5, h, 1.5)],
  inverse: (w, d, h) => [profile([[d - 1, 0], [d - G, 0], [d - G, h], [G, h], [G, h - 0.2]], G, w - G), ...nubs(w, d, h)],
  poly: (w, d, h, P) => [upright(P.poly, P.flat ? 0.05 : 0, h), ...(P.flat ? [] : nubs(w, d, h, (i, j) => P.full.has(`${i},${j}`)))],
  pill: (w, d, h) => [upright([...half(w - 0.5, 270), ...half(0.5, 90)], 0, h), ...nubs(w, d, h)],
  some: (w, d, h, P) => [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h, (i, j) => ({ 1: j === d - 1, 2: i === 0 || i === w - 1, 3: j === 1, 4: j === d - 1 || i === 0 || i === w - 1 })[P.some]), ...(P.some === 5 ? [nub(1, h, 1), nub(3, h, 1)] : [])],
  tech: (w, d, h, P) => [...SHAPES.box(w, d, h), ...Array.from({ length: P.hole || w === 1 ? w : w - 1 }, (_, i) => i + (P.hole || w === 1 ? 0.5 : 1)).flatMap((x) => [G, d - G].map((z) => at(new T.TorusGeometry(0.25, 0.05, 8, 20), x, h / 2 + 0.08, z)))],
  clip: (w, d, h, P) => [rb(G, w - G, 0, h, G, d - G), ...(P.flat ? [] : nubs(w, d, h)), ...END(w, d, h, P.end)],
  rounded: (w, d, h, P) => [cy(w / 2, 0, d / 2, w / 2 - 0.02, h, w / 2 - 0.02, 28), ...(P.flat ? [] : nubs(w, d, h)), ...END(w, d, h, P.end)],
  keel: (w, d, h) => [profile([[d - 1, 0], [d - G, 0], [d - G, h], [G, h], [G, h - 0.2], ...Array.from({ length: 9 }, (_, i) => { const a = ((i + 1) / 10) * Math.PI / 2; return [G + (d - 1 - G) * (1 - Math.cos(a)), (h - 0.2) * (1 - Math.sin(a))]; })], G, w - G), ...nubs(w, d, h)],
  dome: (w, d, h) => { const e = h > 1 ? 0.6 : 0.15, l = h > 1 ? w : d, g = profile([[l - G, 0], [G, 0], ...Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI; return [l / 2 - (l / 2 - G) * Math.cos(a), e + (h - e) * Math.sin(a)]; })], G, (h > 1 ? d : w) - G); return [h > 1 ? at(ro(g, 0, Math.PI / 2), 0, 0, d) : g]; },
  hipdown: (w, d, h) => [hull([w - 1, 0, d - 1], [w, 0, d - 1], [w - 1, 0, d], [w, 0, d], [0, h - 0.2, 0], [w, h - 0.2, 0], [0, h - 0.2, d], [0, h, 0], [w, h, 0], [0, h, d], [w, h, d]), ...nubs(w, d, h)],
  valley: (w, d, h) => [hull([0, 0, 0], [w, 0, 0], [0, 0, d], [w, 0, d], [0, 0.2, 0], [w, 0.2, 0], [0, h, d - 1], [w, h, d - 1], [0, h, d], [w, h, d]), hull([0, 0, 0], [w, 0, 0], [0, 0, d], [w, 0, d], [0, 0.2, 0], [0, 0.2, d], [w - 1, h, 0], [w - 1, h, d], [w, h, 0], [w, h, d]), ...nubs(w, d, h, (i, j) => i === w - 1 || j === d - 1)],
  bowed: (w, d, h, P) => { const o = []; for (let i = 0; i < 6; i++) { const a = (i / 5) * Math.PI / 2, z = (d - 0.02) * (1 - Math.cos(a)), y = 0.15 + (h - 0.15) * Math.sin(a), x = w * 0.45 * (1 - Math.sin(a)); for (const q of [P.left ? 0 : w, P.left ? w - x : x]) o.push([q, 0, z], [q, y, z]); } return [hull(...o)]; },
  wedgetile: (w, d, h, P) => { const f = (x) => (P.left ? w - x : x); return [hull([f(0), 0, 0], [f(w), 0, 0], [f(0), 0, d], [f(w), 0, d], [f(0), 0.1, 0], [f(w), 0.1, 0], [f(0), 0.1, d], [f(w), h, d])]; },
  ingot: (w, d, h) => [hull([0, 0, 0], [w, 0, 0], [0, 0, d], [w, 0, d], [0.2, h, 0.2], [w - 0.2, h, 0.2], [0.2, h, d - 0.2], [w - 0.2, h, d - 0.2])],
  gem: () => [cy(0.5, 0, 0.5, 0.18, 0.4, 0.48, 8), cy(0.5, 0.4, 0.5, 0.48, 0.25, 0.25, 8)],
  tyre: (w, d, h, P) => { const R = P.rad, t = P.wide, i = P.inner, n = Math.round(R * 14); return [at(new T.LatheGeometry([[i, 0.06], [R - 0.14, 0], [R - 0.04, 0.1], [R - 0.04, t - 0.1], [R - 0.14, t], [i, t - 0.06], [i, 0.06]].map((q) => new T.Vector2(...q)), 40), w / 2, 0, d / 2), ...Array.from({ length: n }, (_, k) => { const g = new T.BoxGeometry(0.08, t * 0.42, 0.1); g.translate(R - 0.03, t * (k % 2 ? 0.27 : 0.73), 0); return at(ro(g, 0, (k / n) * 2 * Math.PI), w / 2, 0, d / 2); })]; },
  hub: (w, d, h, P) => { const R = P.rad, t = P.wide; return [at(new T.LatheGeometry([[0.12, 0.02], [R * 0.9, 0.02], [R, 0.06], [R, t - 0.04], [R * 0.86, t], [R * 0.8, t - 0.16], [R * 0.3, t - 0.2], [R * 0.26, t - 0.08], [0, t - 0.08]].map((q) => new T.Vector2(...q)), 32), w / 2, 0, d / 2), ...[0, 1, 2, 3, 4].map((k) => { const g = new T.BoxGeometry(R * 0.55, 0.08, 0.12); g.translate(R * 0.53, t - 0.14, 0); return at(ro(g, 0, (k * 2 * Math.PI) / 5), w / 2, 0, d / 2); })]; },
  sides: (w, d, h) => [...SHAPES.box(w, d, h), ...Array.from({ length: w }, (_, i) => i + 0.5).flatMap((x) => (h > 1.5 ? [0.5, 1.5] : [h / 2]).map((y) => at(ro(nub(0, 0, 0), -Math.PI / 2), x, y, G))), at(ro(nub(0, 0, 0), 0, 0, Math.PI / 2), G, h / 2, d / 2)],
  bracket: (w, d, h, P) => { const y = P.up ? 0 : h - P.wall, n = P.wide ?? w, o = (n - w) / 2; return [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h), rb(G - o, w + o - G, y, y + P.wall, -0.2, G), ...Array.from({ length: n * P.wall }, (_, i) => at(ro(nub(0, 0, 0), -Math.PI / 2), (i % n) + 0.5 - o, y + 0.5 + Math.floor(i / n), -0.2))]; },
  hinge: (w, d, h, P) => SHAPES.clip(w, d, h, P),
  turnbase: (w, d, h) => [rb(G, w - G, 0, h - 0.1, G, d - G), cy(1, h - 0.1, 1, 0.8, 0.1, 0.8, 32)],
  turntop: (w, d, h) => [cy(1, 0, 1, 0.97, h, 0.97, 32), ...nubs(w, d, h)],
  hingebase: (w, d, h) => [rb(G, w - G, 0, h - 0.12, G, d - G), ...[[0.05, 0.35], [w - 0.35, w - 0.05]].map(([a, b]) => at(ro(cy(0, 0, 0, 0.2, b - a, 0.2, 18), 0, 0, -Math.PI / 2), a, h - 0.2, 0.3))],
  hingetop: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h), at(ro(cy(0, 0, 0, 0.17, 1.1, 0.17, 18), 0, 0, -Math.PI / 2), w / 2 - 0.55, 0.17, 0.17)],
  holder: (w, d, h) => [rb(G, w - G, 0, h, G, d - G), ...nubs(w, d, h), bx(w / 2 - 0.3, w / 2 + 0.3, 0.02, 0.12, G, d - G), at(ro(cy(0, 0, 0, 0.15, d + 0.9, 0.15, 16), Math.PI / 2), w / 2, 0.25, -0.45)],
  panel: (w, d, h, P) => [rb(G, w - G, 0, 0.16, G, d - G), rb(G, w - G, 0.1, h, d - 0.2, d - G), ...(P.ends ? [rb(w - 0.2, w - G, 0.1, h, G, d - G)] : []), ...(P.ends > 1 ? [rb(G, 0.2, 0.1, h, G, d - G)] : []), ...(h > 1.5 ? Array.from({ length: w }, (_, i) => cy(i + 0.5, h - 0.12, d - 0.5, 0.3, 0.32, 0.3, 24)) : [])],
  pane: (w, d, h) => [rb(0.1, w - 0.1, 0, h, 0.4, 0.55), bx(w - 0.3, w - 0.2, h / 2 - 0.1, h / 2 + 0.1, 0.3, 0.4)],
  fence: (w, d, h) => [bx(G, w - G, 0, 0.16, 0.2, 0.8), bx(G, w - G, h - 0.16, h, 0.3, 0.7), ...Array.from({ length: w * 2 + 1 }, (_, i) => bx(G + (i * (w - 0.13)) / (w * 2), 0.1 + (i * (w - 0.13)) / (w * 2), 0.1, h - 0.1, 0.4, 0.6))],
  gable: (w, d, h) => [profile([[G, 0], [d - G, 0], [d - G, 0.15], [d / 2, h], [G, 0.15]], G, w - G)],
  pyramid: (w, d, h) => [hull([0, 0, 0], [w, 0, 0], [0, 0, d], [w, 0, d], [0, 0.15, 0], [w, 0.15, 0], [0, 0.15, d], [w, 0.15, d], [w / 2, h, d / 2])],
  hip: (w, d, h) => [hull([0, 0, 0], [w, 0, 0], [0, 0, d], [w, 0, d], [0, 0.2, 0], [w, 0.2, 0], [0, 0.2, d], [w - 1, h, d - 1], [w, h, d - 1], [w - 1, h, d], [w, h, d]), nub(w - 0.5, h, d - 0.5)],
  dish: (w, d, h) => [at(new T.LatheGeometry([[0.25, 0], [w * 0.3, 0.06], [w / 2 - 0.05, h * 0.9], [w / 2 - 0.12, h * 0.9], [w * 0.28, 0.14], [0, 0.1]].map((p) => new T.Vector2(...p)), 32), w / 2, 0, d / 2)],
  leaves: (w, d, h) => Array.from({ length: w * d }, (_, i) => [i % w, Math.floor(i / w)]).filter(([i, j]) => (i + j) % 2 === 0 || j % 3 === 1).flatMap(([i, j]) => [cy(i + 0.5, 0, j + 0.5, 0.56, h * 0.6, 0.5, 7), ...((i + j) % 2 ? [] : [nub(i + 0.5, h * 0.6, j + 0.5)])]),
  bar: (w) => [at(ro(cy(0, 0, 0, 0.16, w, 0.16, 16), 0, 0, -Math.PI / 2), 0, 0.2, 0.5)],
  curve: (w, d, h) => [profile([[d - G, 0], [G, 0], ...arc(G, 0.15, d - G, h)], G, w - G)],
  curvestud: (w, d, h) => [profile([[d - G, 0], [G, 0], ...arc(G, 0.3, d - 1, h), [d - 1, h - 0.3], [d - G, h - 0.3]], G, w - G), ...nubs(w, d, h - 0.3, (i, j) => j === d - 1)],
  wedgeL: (w, d, h) => [hull([1, 0, 0], [2, 0, 0], [0, 0, 2], [2, 0, 2], [1, h, 0], [2, h, 0], [1, h, 2], [2, h, 2], [0, 0.2, 2]), ...nubs(w, d, h, (i) => i === 1)],
  wedgeR: (w, d, h) => [hull([0, 0, 0], [1, 0, 0], [0, 0, 2], [2, 0, 2], [0, h, 0], [1, h, 0], [0, h, 2], [1, h, 2], [2, 0.2, 2]), ...nubs(w, d, h, (i) => i === 0)],
  tile: (w, d, h) => [rb(G, w - G, 0.05, h, G, d - G), bx(0.06, w - 0.06, 0, 0.05, 0.06, d - 0.06)],
  roundtile: (w, d, h) => [cy(w / 2, 0, d / 2, w / 2 - 0.02, h, w / 2 - 0.02, 32)],
  grille: (w, d, h) => [bx(G, w - G, 0, 0.12, G, d - G), ...[0, 1, 2, 3, 4].map((i) => bx(0.02 + i * 0.44, 0.2 + i * 0.44, 0.1, h, G, d - G)), bx(G, w - G, 0.1, h, G, 0.14), bx(G, w - G, 0.1, h, 0.86, 1 - G)],
  handletile: (w, d, h) => [bx(G, w - G, 0, h, G, d - G), bx(0.1, 0.3, h, h + 0.6, 0.4, 0.62), bx(1.7, 1.9, h, h + 0.6, 0.4, 0.62), bx(0.1, 1.9, h + 0.5, h + 0.7, 0.4, 0.62)],
  round: (w, d, h, P) => [cy(w / 2, 0, d / 2, w / 2 - 0.1, 0.15, w / 2 - 0.1, 32), cy(w / 2, 0.15, d / 2, w / 2 - G, h - 0.15, w / 2 - G, 32), ...(P?.mid ? [nub(w / 2, h, d / 2)] : nubs(w, d, h, w > 2 ? (i, j) => Math.hypot(i + 0.5 - w / 2, j + 0.5 - d / 2) < w / 2 - 0.4 : undefined))],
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
  const P = PART[id], all = SHAPES[P.draw ?? P.shape](P.w, P.d, P.h * U, P).map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal'].includes(k)) n.deleteAttribute(k); return n; });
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
  const P = PART[a.p], wheel = a.side && P.rad, [w, d] = wheel ? [P.w, P.d] : size(a.p, a.r), [dx, dz] = a.side ? DIR[a.r] : [0, 0];
  const out = wheel ? 0.05 : a.at !== undefined ? -0.3 : -0.5; // Abstand nach außen: Achsende, Winkel, Steinwand
  o.position.set(a.x + w / 2 + dx * out, a.y * U + (wheel ? 0.25 : a.side ? 0.6 : 0), a.z + d / 2 + dz * out);
  if (a.lift || broad(a)) { const t = P.w / 2, q = a.r % 2, e = -0.5 + (a.lift ?? 0) * U; o.position.set(a.x + (q ? 0.5 : t) + dx * e, a.y * U + 0.6 + (P.d - 1) / 2, a.z + (q ? t : 0.5) + dz * e); }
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
export function show(el, pieces, { spin = false, still = false, lift = 0, plate = false, zoom = 1, low = false, road = null, grid = false, view = null } = {}) {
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
    const dir = cam.position.clone().sub(ctl.target); if (!placed) dir.set(...(view ?? [-0.62, low ? 0.36 : plate ? 0.46 : 0.55, -1]));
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
/** Für Sonderteile ohne Foto oder ohne Internet: ein Kästchen in der Farbe des Teils. */
export const blank = (color) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 50"><path d="M9 19 30 9l21 10v17L30 46 9 36z" fill="${(COLORS[color] ?? COLORS.hellgrau)[1]}" stroke="#22262a" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 3" stroke-linejoin="round"/></svg>`);
export function pic(id, color) {
  const P = PART[id];
  if (P.extra) { const f = P.info[2], u = f[color] ?? (P.shape === 'none' && Object.values(f)[0]); return u ? longUrl(u) : draw(id, color); }
  return draw(id, color);
}
/** Gezeichnetes Bild, auch als Ersatz, wenn ein Foto nicht geladen werden kann. */
export function draw(id, color) {
  if (PART[id].shape === 'none' && !PART[id].draw) return blank(color);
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
