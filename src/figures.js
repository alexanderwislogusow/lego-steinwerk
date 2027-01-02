// Freie Formen: Ein Modell wird als Körper aus Kugeln, Scheiben und Quadern
// beschrieben, in Lagen von einem Stein Höhe. shape() legt daraus Steine.
// x, z in Noppen, i in Lagen. Vorn ist -z, seitlich gesehene Modelle schauen nach -x.
import { put, wagen } from './plans.js';
import { size, apart } from './engine.js';
import { PARTS, PART, COLORS, isClear } from './catalog.js';
import { bounds } from './idea.js';
const key = (x, z) => `${x},${z}`, xz = (k) => k.split(',').map(Number), UP = 1.2;

class Body {
  constructor() { this.rows = []; this.later = []; this.n = 0; }
  set(x, i, z, role) { this.n++; if (i >= 0) (this.rows[i] ??= new Map()).set(key(x, z), role); }
  has(x, i, z) { return !!this.rows[i]?.has(key(x, z)); }
  /** Quader von Feld bis Feld, Ende nicht mehr dabei. */
  box(x0, x1, i0, i1, z0, z1, role) { for (let i = i0; i < i1; i++) for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) this.set(x, i, z, role); return this; }
  /** Füllt alle Felder im Bereich, für die test(x, h, z) in Noppen wahr ist. */
  fill([x0, x1, h0, h1, z0, z1], test, role) {
    for (let i = Math.max(0, Math.floor(h0 / UP)); i < Math.ceil(h1 / UP); i++) for (let x = Math.floor(x0); x < Math.ceil(x1); x++) for (let z = Math.floor(z0); z < Math.ceil(z1); z++) if (test(x + 0.5, (i + 0.5) * UP, z + 0.5)) this.set(x, i, z, typeof role === 'function' ? role(x + 0.5, (i + 0.5) * UP, z + 0.5) : role);
    return this;
  }
  ball(x, h, z, rx, rh, rz, role, p = 2) { return this.fill([x - rx, x + rx, h - rh, h + rh, z - rz, z + rz], (a, b, c) => Math.abs((a - x) / rx) ** p + Math.abs((b - h) / rh) ** p + Math.abs((c - z) / rz) ** p < 1, role); }
  /** Stehende Scheibe, z von bis. */
  disc(x, h, r, z0, z1, role) { return this.fill([x - r, x + r, h - r, h + r, z0, z1], (a, b) => (a - x) ** 2 + (b - h) ** 2 < r * r, role); }
  /** Strang aus Kugeln, mindestens zwei Felder dick. */
  line([x, h], [u, v], r, q, role) { const m = Math.ceil(Math.hypot(u - x, v - h) * 2); for (let t = 0; t <= m; t++) { const k = r + ((q - r) * t) / m, s = Math.max(k, 1.05); this.ball(x + ((u - x) * t) / m, h + ((v - h) * t) / m, 0, s, s, s, role); } return this; }
  /** Merkt sich Farbtupfer für später, wenn feststeht, was trägt. tint: Farbe oder Funktion der alten. */
  face(x, i, role) { this.later.push([i, (m) => m.filter(([a]) => a === x).sort((a, b) => a[1] - b[1]).slice(0, 1), role]); return this; }
  both(x, i, role) { this.later.push([i, (m) => { const l = m.filter(([a]) => a === x).sort((a, b) => a[1] - b[1]); return l.length ? [l[0], l.at(-1)] : []; }, role]); return this; }
  spot(i, pick, role) { this.later.push([i, pick, role]); return this; }
}
/** Höchstens zwei Noppen Überhang, und nur an Feldern derselben Farbe: sonst hält es nicht. */
function carry(rows) {
  for (let i = 1; i < rows.length; i++) {
    const m = rows[i], low = rows[i - 1], ok = new Set([...m.keys()].filter((k) => low.has(k))); let edge = [...ok];
    for (let r = 0; r < 2; r++) { const next = []; for (const k of edge) { const [x, z] = xz(k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = key(x + a, z + b); if (m.has(n) && !ok.has(n)) { if (m.get(n) !== m.get(k)) continue; ok.add(n); next.push(n); } } } edge = next; }
    for (const k of m.keys()) if (!ok.has(k)) m.delete(k);
    if (!m.size) { rows.length = i; break; }
  }
  return rows;
}
/** Legt alle Lagen. Dicke Körper werden innen hohl, mit Stützen. */
function* shape(s, body, y = 0) {
  const rows = carry(Array.from(body.rows, (m) => m ?? new Map()));
  // Farbtupfer nur dort, wo direkt darunter etwas trägt.
  for (const [i, pick, role] of body.later) { const m = rows[i]; if (m) for (const [x, z] of pick([...m.keys()].map(xz))) { const k = key(x, z); if (m.has(k) && (!i || rows[i - 1].has(k))) m.set(k, role); } }
  for (let i = 0; i < rows.length; i++) {
    const m = rows[i], lo = rows[i - 1], c = new Map();
    const deep = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!m.has(key(x + a, z + b))) return false; return true; };
    const flare = (x, z) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = key(x + a, z + b); if (m.has(k) && !lo.has(k)) return true; } return false; };
    for (const [k, role] of m) {
      const [x, z] = xz(k);
      if (i && lo.has(k) && rows[i + 1]?.has(k) && rows[i + 2]?.has(k) && deep(x, z) && !flare(x, z) && !(((x % 6) + 6) % 6 < 2 && ((z % 6) + 6) % 6 < 2)) continue;
      c.set(k, { role });
    }
    if (!c.size) return 'leer';
    if (!(y = yield* put(s, y, 3, c))) return 'koerper';
  }
  s.top = y;
}
/** Streut kleine Teile auf freie Noppen ab Höhe low. */
function strew(s, rand, low, share, ids, role) {
  const full = new Set(); for (const a of s.pieces) { const [w, d] = size(a.p, a.r); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let h = 0; h < PART[a.p].h; h++) full.add(`${a.x + i},${a.y + h},${a.z + j}`); }
  for (const k of [...s.stud.keys()]) { const [y, a, b] = k.split(':').map(Number), x = (a - 1) / 2, z = (b - 1) / 2; if (y > low && a % 2 && b % 2 && !full.has(`${x},${y},${z}`) && rand() < share) s.extra(ids, x, y, z, role()); }
}

/** Spitze in der Mitte der obersten Lage, ohne Mittelnoppe zwei kleine daneben. */
function tip(s, ids, role) { const y = s.top; if (s.extra(['87580'], -1, y, -1, role)) s.extra(ids, -0.5, y + 1, -0.5, role); else for (const x of [-1, 0]) s.extra(ids, x, y, x, role); }

/* ---------- Blume ---------- */
function* blume(s, n, rand) {
  const b = new Body(), P = [2, 3, 3][n], ph = [2, 2, 3][n], tulip = s.style ? s.style === 'tulpe' : rand() < 0.25, stem = [4, 5, 7][n];
  b.box(-P + 1, P - 1, 0, 1, -P + 1, P - 1, 'topf').box(-P, P, 1, ph, -P, P, 'topf'); if (n) b.box(-P + 1, P - 1, 0, 1, -P, P, 'topf').box(-P, P, 0, 1, -P + 1, P - 1, 'topf');
  b.box(-P, P, ph - 1, ph, -P, P, 'topf');
  const top = ph + stem; b.box(-1, 1, ph, top, -1, 1, 'stiel');
  const lw = n ? 2 : 1, l = ph + 1;
  b.box(1, 2 + lw, l, l + 1, -1, 1, 'stiel').box(2, 3 + lw, l + 1, l + 2, -1, 1, 'stiel'); const k = n ? l + 2 : l;
  b.box(-2 - lw, -1, k, k + 1, -1, 1, 'stiel').box(-3 - lw, -2, k + 1, k + 2, -1, 1, 'stiel');
  if (tulip) {
    const R = [2, 3, 4][n], H = [3, 4, 5][n];
    for (let i = 0; i < H; i++) { const r = Math.min(R, 2 + i); b.box(-r, r, top + i, top + i + 1, -r + (r > 2 ? 1 : 0), r - (r > 2 ? 1 : 0), 'bluete'); if (r > 2) b.box(-r + 1, r - 1, top + i, top + i + 1, -r, r, 'bluete'); }
    const t = top + H, e = R - 1; for (const [x, z] of [[-e, -e], [e - 1, -e], [-e, e - 1], [e - 1, e - 1]]) { b.set(x, t, z, 'bluete'); } if (R > 2) b.box(-1, 1, t, t + 1, -R, -R + 1, 'bluete').box(-1, 1, t, t + 1, R - 1, R, 'bluete');
  } else {
    const R = [4.6, 6, 7.8][n], h = top * UP + R - 0.7, N = 6, far = R * 0.66, r = R * 0.32;
    for (let j = 0; j < N; j++) { const w = -Math.PI / 2 + (j * 2 * Math.PI) / N; b.disc(Math.cos(w) * far, h + Math.sin(w) * far, r, -1, 1, 'bluete'); }
    b.disc(0, h, R * 0.52, -1, 1, 'bluete').disc(0, h, R * 0.34, -1, 1, 'mitte').box(-1, 1, top, top + 1, -1, 1, 'bluete');
  }
  const why = yield* shape(s, b); if (why) return why;
  for (const [x, z] of [[P - 1, -P], [-P, -P], [P - 1, P - 1], [-P, P - 1]]) s.extra(['33291', '6141'], x, ph * 3, z, 'mitte');
}

/* ---------- Baum ---------- */
function* baum(s, n, rand) {
  const b = new Body(), fir = s.style ? s.style === 'tanne' : rand() < 0.35, T = n === 2 ? 2 : 1;
  if (fir) {
    const R = [4, 5, 7][n], up = [2, 2, 3][n]; b.box(-T - 1, T + 1, 0, 1, -T, T, 'stamm').box(-T, T, 0, 1, -T - 1, T + 1, 'stamm').box(-T, T, 0, up, -T, T, 'stamm');
    let i = up;
    // Zweigkränze: breit, schmal, wieder etwas breiter. Der unterste wächst erst aus dem Stamm.
    const plan = []; for (let r = T + 2; r < R; r++) plan.push(r); for (let r = R; r > 1; r--) { plan.push(r, r - 1); if (r > 3) plan.push(r - 2); }
    for (const q of plan) { b.fill([-q, q, i * UP, (i + 1) * UP, -q, q], (x, _, z) => Math.abs(x) + Math.abs(z) < q * 1.55 + 0.2, 'laub'); i++; }
    b.box(-1, 1, i, i + 1, -1, 1, 'laub');
    const why = yield* shape(s, b); if (why) return why;
    tip(s, ['4589', '6141'], 'licht');
    strew(s, rand, up * 3 + 3, 0.25, ['6141', '98138'], () => (rand() < 0.5 ? 'frucht' : 'licht')); // Kugeln
    return;
  }
  const up = [3, 4, 5][n], R = [3.4, 4.6, 6.2][n], h = up * UP + R * 0.72, off = R * 0.42, turn = rand() * 6;
  b.box(-T - 1, T + 1, 0, 1, -T, T, 'stamm').box(-T, T, 0, 1, -T - 1, T + 1, 'stamm').box(-T, T, 0, up, -T, T, 'stamm');
  b.ball(0, h, 0, R, R * 0.85, R, 'laub'); for (let j = 0; j < 3; j++) { const w = turn + j * 2.1, r = R * 0.72; b.ball(Math.cos(w) * off, h + [0, 0.35, 0.6][j] * R, Math.sin(w) * off, r, r * 0.85, r, 'laub'); }
  const why = yield* shape(s, b); if (why) return why;
  if (rand() < 0.6) strew(s, rand, up * 3, 0.14, ['6141', '33291', '98138'], () => 'frucht');
}

/* ---------- Rakete ---------- */
function* rakete(s, n) {
  const b = new Body(), R = [2, 3, 4][n], H = [7, 11, 15][n], F = [3, 4, 6][n], out = [2, 3, 4][n];
  const round = (r, i, role) => b.fill([-r, r, i * UP, (i + 1) * UP, -r, r], (x, _, z) => r < 2.5 || Math.abs(x) + Math.abs(z) < r * 2 - (r > 3 ? 1.6 : 0.6), role);
  round(R - 1, 0, 'unten'); for (let i = 1; i < H; i++) round(R, i, i === F - 1 ? 'dach' : i === 1 || i === H - 2 ? 'rand' : 'wand'); // der Ring hält die Flossen
  for (let i = 0; i < F; i++) { const o = Math.max(1, out - Math.floor((i * out) / F)), a = R, e = R + o; b.box(a, e, i, i + 1, -1, 1, 'dach').box(-e, -a, i, i + 1, -1, 1, 'dach').box(-1, 1, i, i + 1, a, e, 'dach').box(-1, 1, i, i + 1, -e, -a, 'dach'); }
  for (const i of n ? [H - 4, H - 7] : [H - 4]) { if (i < F + 1) continue; for (const x of n === 2 ? [-1, 0] : [-1, 0]) { b.face(x, i, 'glas'); if (n === 2) b.face(x, i + 1, 'glas'); } }
  let i = H; for (let r = R; r >= 1; r--) for (let k = 0; k < (r === 1 ? 1 : n === 2 && r < 4 ? 2 : n ? 1 + (r === 2 ? 1 : 0) : 1); k++) round(r, i++, 'dach');
  const why = yield* shape(s, b); if (why) return why;
  tip(s, ['4589', '3062', '6141'], 'rand');
}

/* ---------- Roboter ---------- */
function* roboter(s, n, rand) {
  const b = new Body(), W = [3, 4, 5][n], D = [1, 2, 2][n], LH = [2, 3, 4][n], BH = [3, 4, 5][n], lw = [2, 3, 3][n], t = LH + BH, f = D + 1;
  for (const x of [-W, W - lw]) b.box(x, x + lw, 0, LH, -D, D, 'unten').box(x, x + lw, 0, 1, -f, D, 'rand');
  b.box(-W, W, LH, t, -D, D, 'wand');
  const a = 2, up = [2, 3, 3][n]; // Arme nach oben, so stehen sie von selbst
  b.box(-W - a, W + a, t, t + 1, -D, D, 'wand').box(-W - a, -W, t + 1, t + 1 + up, -1, 1, 'rand').box(W, W + a, t + 1, t + 1 + up, -1, 1, 'rand');
  for (const x of [-W - a, -W - 1, W, W + a - 1]) b.set(x, t + 1 + up, -1, 'dach');
  const h = W - 1, hh = [2, 3, 3][n], q = t + 1;
  b.box(-D, D, q, q + 1, -D, D, 'unten').box(-h, h, q + 1, q + 1 + hh, -D, D, 'wand');
  // Gesicht und Knöpfe auf der Brust
  const e = 2, eye = q + hh; b.face(-e, eye, 'auge').face(e - 1, eye, 'auge'); if (hh > 2) { for (let x = -e; x < e; x++) b.face(x, eye - 1, 'rand'); }
  const mid = LH + BH - 2; b.face(-2, mid, 'licht').face(1, mid, 'licht').face(-1, mid, 'bremse').face(0, mid, 'bremse'); if (n) for (let x = -2; x < 2; x++) b.face(x, mid - 1, 'rand');
  const why = yield* shape(s, b); if (why) return why;
  for (const x of rand() < 0.5 ? [-h, h - 1] : [-1, 0]) if (s.extra(['3062'], x, s.top, 0, 'rand')) s.extra(['4589', '6141'], x, s.top + 3, 0, 'bremse'); else s.extra(['4589', '6141'], x, s.top, 0, 'bremse');
}

/* ---------- Hund, von der Seite, schaut nach -x ---------- */
function* hund(s, n, rand) {
  const q = [0.95, 1.3, 1.7][n], b = new Body(), p = (x, h) => [x * q, h * q], w = Math.max(2, Math.round(2 * q)), L = Math.max(2, Math.round(1.1 * q)), F = 'wand', spots = rand() < 0.6;
  b.line(p(3.5, 5.2), p(9.5, 5), 2.1 * q, 1.9 * q, F);                    // Rumpf
  b.line(p(3, 6), p(1.8, 8.6), 1.7 * q, 1.7 * q, F);                      // Hals
  b.ball(1 * q, 9.6 * q, 0, 2.5 * q, 2.2 * q, Math.max(2.1, 2.3 * q), F, 3);   // Kopf
  b.fill([-2.6 * q, 1, 7.6 * q, 9.3 * q, -w, w], (x, h, z) => x > -2.5 * q && h > 7.6 * q && h < 9.3 * q && Math.abs(z) < Math.max(1, 1.2 * q), 'rand');
  b.line(p(10.6, 6), p(12.4, 9), 1, 0.9, F);                              // Rute
  const leg = Math.ceil((4.6 * q) / UP);
  for (const x of [Math.round(2.4 * q), Math.round(9.4 * q)]) for (const z of [-w, w - L]) b.box(x, x + L, 0, leg, z, z + L, F).box(x, x + L, 0, 1, z, z + L, 'rand');
  const hi = Math.floor((10.2 * q) / UP);
  // Schlappohren und Augen sind umgefärbte Außensteine, daran hält alles.
  for (let i = hi - (n ? 1 : 0); i <= hi; i++) for (let x = Math.round(1.4 * q); x < Math.round(1.4 * q) + 2; x++) b.both(x, i, 'dach');
  b.both(Math.round(-0.7 * q), hi, 'auge').spot(Math.floor((9 * q) / UP), (m) => { const x = Math.min(...m.map(([a]) => a)); return m.filter(([a, z]) => a === x && (z === 0 || z === -1)); }, 'auge');
  if (spots) for (let i = leg; i < (8 * q) / UP; i++) b.spot(i, (m) => m.filter(([x]) => Math.abs(x - 7.5 * q) < (i % 2 ? 1.2 : 1.8) * q), 'dach');
  const why = yield* shape(s, b); if (why) return why;
}

/* ---------- Katze, sitzt und schaut nach vorn ---------- */
function* katze(s, n, rand) {
  const q = [1, 1.35, 1.75][n], b = new Body(), F = 'wand', r = 2.9 * q, stripes = rand() < 0.6;
  b.ball(0, 2.2 * q, 0.6 * q, r, 3.6 * q, 3.2 * q, F).ball(0, 5 * q, 0, 2.3 * q, 3 * q, 2.2 * q, F);
  const head = 8.4 * q, hr = 3.1 * q; b.ball(0, head, -0.5 * q, hr, 2.3 * q, 2.5 * q, F, 3.5);
  const pw = n ? 2 : 1, pz = -Math.round(3.2 * q); b.box(-pw - (n ? 1 : 0), 0, 0, 1, pz, 0, 'rand').box(0, pw + (n ? 1 : 0), 0, 1, pz, 0, 'rand');
  // Schwanz liegt am Boden um die Seite
  const tx = Math.ceil(r); b.box(tx - 1, tx + 1, 0, 1, pz + 1, Math.round(2.4 * q), F).box(tx - 1, tx + 1, 1, 2, pz + 1, pz + 3, 'dach');
  const top = Math.ceil((head + 2.2 * q - 0.35) / UP), rows = b.rows, last = rows.length - 1;
  const hi = Math.floor((head + 0.5 * q) / UP);
  const at = Math.min(last, top);
  // Ohren auf die oberste Kopflage
  const ew = Math.max(...[...rows[last].keys()].map((k) => xz(k)[0] + 1)), wide = n ? 2 : 1;
  for (const d of [-1, 1]) { const x0 = d < 0 ? -ew : ew - wide; b.box(x0, x0 + wide, last + 1, last + 2, -2, 0, F); if (n) b.box(d < 0 ? -ew : ew - 1, d < 0 ? 1 - ew : ew, last + 2, last + 3, -2, n > 1 ? 0 : -1, F); }
  const e = n === 2 ? 2 : 1; b.face(-e - 1, hi, 'pupille').face(e, hi, 'pupille').face(-1, hi - 1, 'nase').face(0, hi - 1, 'nase');
  for (let i = 1; i < Math.floor((5.5 * q) / UP); i++) for (let x = -1; x < 1; x++) b.face(x, i, 'rand'); // heller Bauch
  if (stripes) for (let i = 2; i < at; i += 3) b.spot(i, (m) => m.filter(([, z]) => z > 0), 'dach');
  return yield* shape(s, b);
}

/* ---------- Herz auf einem Sockel ---------- */
function* herz(s, n) {
  const b = new Body(), R = [4, 5, 6.8][n], d = n === 2 ? 2 : 1, h = R * 1.08 + UP;
  b.box(-3, 3, 0, 1, -2, 2, 'unten').box(-1, 1, 1, 2, -d, d, 'wand');
  b.fill([-R * 1.3, R * 1.3, UP, h + R * 1.4, -d, d], (x, y) => { const a = x / R, c = (y - h) / R; return (a * a + c * c - 1) ** 3 - a * a * c ** 3 <= 0; }, 'wand');
  const why = yield* shape(s, b); if (why) return why;
  for (const x of [-3, 2]) for (const z of [-2, 1]) s.extra(['33291', '6141'], x, 3, z, 'rand');
}

/* ---------- Motorrad, Räder aus Steinen, schaut nach -x ---------- */
function* motorrad(s, n) {
  const b = new Body(), R = [2.6, 3.2, 4.4][n], L = [15, 18, 24][n], W = Math.floor((2 * R) / UP + 0.49), x1 = Math.round(R), x2 = L - x1, g0 = x1 + Math.ceil(R) + 0, g1 = x2 - Math.ceil(R);
  const t = n === 2 ? 2 : 1, tyre = (x) => b.disc(x, R, R, -1, 1, 'reifen').disc(x, R, R - [1.3, 1.3, 1.9][n], -1, 1, 'felge');
  tyre(x1); tyre(x2);
  b.box(g0, g1, 0, W, -1 - t, 1 + t, 'unten'); // Motor, trägt und steht selbst
  for (let i = 2; i < W - 1; i += 2) for (let x = g0; x < g1; x++) for (const z of [-1 - t, t]) b.set(x, i, z, 'felge');
  b.box(g0, g1 + 2, 1, 2, t, t + 1, 'felge'); // Auspuff
  b.box(x1 + 1, L - 1, W, W + 1, -1, 1, 'wand').box(g0, g1, W, W + 1, -1 - t, 1 + t, 'wand');        // Rahmen und Schutzblech
  b.box(x1 - 1, x1 + 1, W, W + 1, -1, 1, 'wand');
  const seat = Math.round((g0 + g1) / 2) + 1, tank = x1 + 3;
  b.box(tank, seat, W + 1, W + (n ? 3 : 2), -1, 1, 'wand'); if (n) b.box(tank, seat, W + 1, W + 2, -2, 2, 'wand');
  b.box(seat, x2 + 1, W + 1, W + 2, -1, 1, 'sitz').box(x2 + 1, x2 + 2, W + 1, W + 2, -1, 1, 'bremse');
  b.box(x1, x1 + 2, W + 1, W + 3, -1, 1, 'rand').box(x1 - 1, x1, W + 1, W + 2, -1, 1, 'licht');
  const H = [3, 3, 4][n]; b.box(x1, x1 + 2, W + 3, W + 4, -H, H, 'reifen').box(x1, x1 + 1, W + 4, W + 5, -1, 1, 'glas');
  return yield* shape(s, b);
}
/* ---------- Freie Idee aus dem Kopier-Weg ---------- */
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Formen in Felder umrechnen. Die längste Seite bekommt span Noppen. */
/** Viele gleiche kleine Kugeln auf einer runden Form sind Tupfen gemeint: Sie werden ein gleichmäßiges Muster. */
function dotted(parts) {
  const sets = {}; for (const g of parts) if (!g.spots && (g.kind === 'kugel' || g.kind === 'punkt') && (g.kind === 'punkt' || Math.max(...g.r) <= 3.5)) (sets[g.c] ??= []).push(g);
  for (const [c, l] of Object.entries(sets)) {
    if (l.length < 5) continue;
    const hosts = parts.filter((h) => h.c !== c && (h.kind === 'kugel' || h.kind === 'zylinder')).map((h) => [h, bounds(h)]);
    // Unten sitzende Kugeln sind Füße oder Räder, die bleiben, wo sie sind.
    const under = (g) => hosts.find(([, b]) => g.x[0] >= b[0] - 1 && g.x[0] <= b[1] + 1 && g.z[0] >= b[4] - 1 && g.z[0] <= b[5] + 1 && g.y[0] >= b[2] + (b[3] - b[2]) * 0.15 && g.y[0] <= b[3] + 1)?.[0].c;
    const on = l.map(under), n = {}; for (const h of on) if (h) n[h] = (n[h] ?? 0) + 1; const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (!top || n[top] < 5 || n[top] < l.length * 0.7) continue;
    const gone = new Set(l.filter((_, i) => on[i])); parts = [...parts.filter((g) => !gone.has(g)), { ...l[0], kind: 'punkt', spots: n[top], on: top }];
  }
  return parts;
}
/** Malt gleich große Tupfen auf: einer oben, darunter versetzte Kränze. */
function spot(rows, far, { c, on, spots }) {
  if (!on) { const n = {}; for (const m of rows) for (const q of m.values()) if (q !== c) n[q] = (n[q] ?? 0) + 1; on = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; }
  const all = []; rows.forEach((m, i) => m.forEach((q, k) => q === on && all.push([...xz(k), i]))); if (all.length < 12) return;
  const ends = (j) => { const l = all.map((p) => p[j]), a = Math.min(...l), b = Math.max(...l) + 1; return [(a + b) / 2, (b - a) / 2, a, b]; }, [cx, rx] = ends(0), [cz, rz] = ends(1), [, , lo, hi] = ends(2), n = []; for (const p of all) n[p[2]] = (n[p[2]] ?? 0) + 1;
  // Gemessen wird von der breitesten Lage aus, bei einer Kugel also von der Mitte.
  const mid = n.reduce((b, q, i) => (q > (n[b] ?? 0) ? i : b), lo), small = Math.min(rx, rz) < 9.5, dot = Math.min(rx, rz) * 0.26, open = (i, x, z) => !rows[i]?.has(key(x, z)), at = [], done = [];
  const face = (x, z, i) => SIDES.some(([p, q]) => open(i, x + p, z + q)), add = (x, z, i, cells) => { const v = [(x - cx) / rx, (i + 0.5 - mid) / (i < mid ? mid - lo + 0.5 : hi - mid), (z - cz) / rz], l = Math.hypot(...v) || 1; at.push({ v: v.map((q) => q / l), p: [x, z, (i + 0.5) * UP], cells }); };
  for (const [x, z, i] of all) {
    if (!small) { if (!far[i].get(key(x, z)) && (face(x, z, i) || open(i + 1, x, z))) add(x + 0.5, z + 0.5, i); continue; }
    const cells = [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]]; if (cells.some(([a, b]) => rows[i].get(key(a, b)) !== on) || cells.filter(([a, b]) => far[i].get(key(a, b))).length > 2) continue;
    if (cells.filter(([a, b]) => face(a, b, i)).length > 1 || cells.every(([a, b]) => open(i + 1, a, b))) add(x + 1, z + 1, i, cells.map(([a, b]) => [a, b, i]));
  }
  const ring = (k, up, turn) => Array.from({ length: k }, (_, j) => { const w = (j / k) * 2 * Math.PI + turn; return [Math.cos(w) * Math.cos(up), Math.sin(up), Math.sin(w) * Math.cos(up)]; }), P = Math.PI;
  const want = [[0, 1, 0], ...(spots <= 5 ? ring(4, 0.55, P / 4) : [...ring(4, 0.8, 0), ...(spots <= 9 && !(small && Math.min(rx, rz) >= 6.5) ? ring(4, 0.15, P / 4) : ring(8, 0.1, P / 8))]), ...(mid - lo > (hi - lo) * 0.3 && spots > 5 ? ring(4, -0.6, 0) : [])], gap = small ? 2.7 : dot * 2 + 0.8;
  for (const w of want) {
    let best = null, min = 0.42; for (const q of at) { const e = Math.hypot(...q.v.map((v, j) => v - w[j])); if (e < min - 1e-9 && done.every((d) => Math.hypot(...d.map((v, j) => v - q.p[j])) > gap)) { min = e; best = q; } }
    if (!best) continue; done.push(best.p);
    for (const [x, z, i] of best.cells ?? all.filter(([x, z, i]) => !far[i].get(key(x, z)) && Math.hypot(x + 0.5 - best.p[0], z + 0.5 - best.p[1], (i + 0.5) * UP - best.p[2]) < dot)) rows[i].set(key(x, z), c);
  }
}
function voxels(parts, span) {
  parts = dotted(parts); const marks = parts.filter((g) => g.spots); parts = parts.filter((g) => !g.spots);
  const B = parts.filter((g) => g.kind !== 'punkt').map(bounds), lo = (k) => Math.min(...B.map((b) => b[k])), hi = (k) => Math.max(...B.map((b) => b[k]));
  const x0 = lo(0), x1 = hi(1), y0 = lo(2), z0 = lo(4), z1 = hi(5), f = span / Math.max(x1 - x0, hi(3) - y0, z1 - z0, 1), b = new Body(), dots = [];
  // Im Bild liegt kleines x rechts, in der Beschreibung links.
  const X = (x) => ((x0 + x1) / 2 - x) * f, Y = (y) => (y - y0) * f, Z = (z) => (z - (z0 + z1) / 2) * f, cut = (a, c) => { const p = Math.round(a), q = Math.round(c); return q > p ? [p, q] : [Math.floor((a + c) / 2), Math.floor((a + c) / 2) + 1]; };
  for (const g of parts) {
    const x = X(g.x[0]), y = Y(g.y[0]), z = Z(g.z[0]), had = b.n;
    if (g.kind === 'punkt') { dots.push([x, y / UP, z, g.c]); continue; }
    if (g.kind === 'quader') { const [a, c] = cut(X(g.x[1]), X(g.x[0])), [h, i] = cut(Y(g.y[0]) / UP, Y(g.y[1]) / UP), [d, e] = cut(Z(g.z[0]), Z(g.z[1])); b.box(a, c, h, i, d, e, g.c); continue; }
    const thin = (r) => Math.max(r * f, 0.8);
    if (g.kind === 'kugel') b.ball(x, y, z, thin(g.r[0]), thin(g.r[1]), thin(g.r[2]), g.c);
    if (g.kind === 'zylinder') { const [h, i] = cut(Y(g.y[0]) / UP, Y(g.y[1]) / UP), r = (k) => Math.max((g.r[0] + ((g.r[1] - g.r[0]) * (k + 0.5)) / (i - h)) * f, 0.72); for (let k = 0; k < i - h; k++) b.fill([x - r(k), x + r(k), (h + k) * UP + 0.01, (h + k + 1) * UP - 0.01, z - r(k), z + r(k)], (a, _, c) => (a - x) ** 2 + (c - z) ** 2 < r(k) ** 2, g.c); }
    if (g.kind === 'rolle') {
      const r = thin(Math.max(...g.r)), [a, c] = g.axis === 'z' ? cut(Z(g.z[0]), Z(g.z[1])) : cut(X(g.x[1]), X(g.x[0]));
      if (g.axis === 'z') b.disc(x, y, r, a, c, g.c); else if (g.axis === 'x') b.fill([a, c, y - r, y + r, z - r, z + r], (_, h, d) => (h - y) ** 2 + (d - z) ** 2 < r * r, g.c); else b.ball(x, (Y(g.y[0]) + Y(g.y[1])) / 2, z, r, Math.max((Y(g.y[1]) - Y(g.y[0])) / 2, 0.7), r, g.c, 8);
    }
    if (b.n === had) b.set(Math.floor(x), Math.max(0, Math.floor(y / UP)), Math.floor(z), g.c);
  }
  return { rows: Array.from(b.rows, (m) => m ?? new Map()), dots, marks };
}
/** Rückt lose Stücke an den Hauptkörper heran: erst nach unten, sonst zur Seite. */
function gather(rows) {
  const all = new Map(); rows.forEach((m, i) => m.forEach((c, k) => all.set(`${k},${i}`, c)));
  const cut = (k) => k.split(',').map(Number), near = ([x, z, i]) => [[x + 1, z, i], [x - 1, z, i], [x, z + 1, i], [x, z - 1, i], [x, z, i + 1], [x, z, i - 1]], seen = new Set(), groups = [];
  for (const k of all.keys()) { if (seen.has(k)) continue; const g = [cut(k)]; seen.add(k); for (const p of g) for (const q of near(p)) { const n = q.join(); if (all.has(n) && !seen.has(n)) { seen.add(n); g.push(q); } } groups.push(g); }
  groups.sort((a, b) => b.length - a.length); const main = new Map(groups.shift()?.map((p) => [p.join(), all.get(p.join())]));
  const tries = []; for (let d = 0; d < 5; d++) for (let a = -d; a <= d; a++) for (let c = -d; c <= d; c++) for (let u = -d; u <= d; u++) if (Math.abs(a) + Math.abs(c) + Math.abs(u) === d) tries.push([a, c, u, d + (u > 0 ? 0.5 : 0) + (a || c ? 0.3 : 0)]);
  tries.sort((a, b) => a[3] - b[3]);
  for (const g of groups) for (const [a, c, u] of tries) {
    const to = g.map(([x, z, i]) => [x + a, z + c, i + u]); if (to.some((p) => p[2] < 0) || !to.some((p) => near(p).some((q) => main.has(q.join())))) continue;
    g.forEach((p, j) => { const k = to[j].join(); if (!main.has(k)) main.set(k, all.get(p.join())); }); break;
  }
  const out = []; for (const [k, c] of main) { const [x, z, i] = cut(k); (out[i] ??= new Map()).set(key(x, z), c); }
  const l = Array.from(out, (m) => m ?? new Map()); while (l.length && !l[0].size) l.shift(); return l;
}
/** Wie weit jedes Feld vom Halt darunter weg ist. Mehr als sechs trägt auch in Platten nicht. */
function bear(rows) {
  const far = [new Map([...(rows[0]?.keys() ?? [])].map((k) => [k, 0]))];
  for (let i = 1; i < rows.length; i++) {
    const m = rows[i], low = rows[i - 1], d = new Map(); let edge = [...m.keys()].filter((k) => low.has(k)); const lent = new Set(); edge.forEach((k) => d.set(k, 0));
    for (let r = 1; r <= 6; r++) {
      const next = [];
      for (const same of [true, false]) for (const k of edge) { const [x, z] = xz(k); for (const [a, b] of SIDES) {
        const n = key(x + a, z + b); if (!m.has(n) || d.has(n) || (m.get(n) === m.get(k)) !== same) continue;
        // Andere Farbe: Das tragende Feld nimmt sie an, sonst gäbe es keinen gemeinsamen Stein.
        if (!same) { if (r === 1 && !lent.has(k)) m.set(k, m.get(n)); else m.set(n, m.get(k)); }
        lent.add(k); d.set(n, r); next.push(n);
      } }
      edge = next;
    }
    for (const k of m.keys()) if (!d.has(k)) m.delete(k);
    far.push(d); if (!m.size) { rows.length = i; break; }
  }
  return far;
}
/** Was frei herunterhängt, wird bis zum Boden verlängert, wenn nur wenig fehlt: ein Rüssel, ein Arm. */
function prop(rows) {
  const held = rows.map((m) => new Map(m)); bear(held);
  for (let i = 1; i < rows.length; i++) for (const [k, c] of rows[i]) {
    if (held[i]?.has(k) || rows[i - 1].has(k)) continue;
    let j = i - 1; while (j >= 0 && !rows[j].has(k)) j--;
    if (i - 1 - j <= Math.max(2, rows.length * 0.2)) for (let q = j + 1; q < i; q++) rows[q].set(k, c);
  }
  return rows;
}
/** Steht es ohne Bodenplatte? Der Schwerpunkt muss sicher über der Standfläche liegen. */
function stands(rows) {
  let x = 0, z = 0, n = 0; rows.forEach((m, i) => { if (i) for (const k of m.keys()) { const [a, b] = xz(k); x += a + 0.5; z += b + 0.5; n++; } }); if (!n || !rows[1]?.size) return false;
  const f = [...rows[1].keys()].map(xz), in1 = (v, j) => v / n - Math.min(...f.map((p) => p[j])) > 0.9 && Math.max(...f.map((p) => p[j])) + 1 - v / n > 0.9; return in1(x, 0) && in1(z, 1);
}
/** Glättet Stufen mit Schrägsteinen: außen schräg, hinten unter der nächsten Lage eingeklemmt. */
const SLOPES = [['3037', 4], ['3038', 3], ['3039', 2], ['3040', 1]].filter(([p]) => PARTS.some((q) => q.id === p));
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function smooth(s, i, y, rows, far, solid) {
  const m = rows[i], up = rows[i + 1]; if (!up) return;
  const fits = (x, z, r) => { const k = key(x, z), [dx, dz] = DIRS[r], b = key(x - dx, z - dz), role = m.get(k); return solid.has(k) && solid.has(b) && role === m.get(b) && !far[i].get(k) && !far[i].get(b) && !up.has(k) && up.has(b) && !m.has(key(x + dx, z + dz)) && !SIDES.some(([p, q]) => far[i].get(key(x + p, z + q))) ? role : null; };
  const had = s.pieces.length, all = new Map(solid), steps = [...solid.keys()].filter((k) => [0, 1, 2, 3].some((r) => fits(...xz(k), r))); let done = 0;
  for (const [p, w] of SLOPES) for (const k of [...solid.keys()]) for (let r = 0; r < 4; r++) {
    const [x, z] = xz(k), side = r % 2 ? [0, 1] : [1, 0], role = fits(x, z, r); if (!role) continue;
    let ok = true; for (let t = 1; ok && t < w; t++) ok = fits(x + side[0] * t, z + side[1] * t, r) === role; if (!ok) continue;
    const c = s.color(p, role); if (!c || (s.few && c.missing) || (!s.free && apart(c.c, s.scheme[role] ?? role) > 0.12)) continue;
    const a = { p, c: c.c, x: r === 1 ? x - 1 : x, y, z: r === 2 ? z - 1 : z, r, o: role, ...(c.any && { any: true }) }; if (y && !s.held(a).length) continue;
    s.add(a); for (let t = 0; t < w; t++) { const X = x + side[0] * t, Z = z + side[1] * t; solid.delete(key(X, Z)); solid.delete(key(X - DIRS[r][0], Z - DIRS[r][1])); }
    done += w; break;
  }
  // Nur einzelne Schrägen sähen zackig aus: entweder rundherum oder gar nicht.
  if (!s.free && done < steps.length * 0.7) { s.undo(had); solid.clear(); for (const [k, v] of all) solid.set(k, v); }
}
function* idee(s, n) {
  const { rows: raw, dots, marks } = voxels(s.idea, [11, 16, 23][n] - (s.less = s.free ? 0 : (s.seed % (s.few ? 2 : 4)) * (n + 1))), total = raw.reduce((a, m) => a + m.size, 0), rows = prop(gather(raw)), far = bear(rows);
  if (!rows.length) return 'leer';
  s.kept = rows.reduce((a, m) => a + m.size, 0) / (total || 1);
  for (const g of marks) { spot(rows, far, g); s.spotted = true; }
  for (const [x, h, z, c] of dots) {
    let best = null, min = 9;
    rows.forEach((m, i) => { for (const k of m.keys()) { const [a, b] = xz(k), e = Math.hypot(a + 0.5 - x, (i + 0.5 - h) * UP, b + 0.5 - z); if (e < min && !far[i].get(k) && SIDES.some(([p, q]) => !m.has(key(a + p, b + q)))) { min = e; best = [m, k]; } } });
    if (best) best[0].set(best[1], c);
  }
  // Die Bodenplatte läuft unter den Beinen durch, statt von ihnen zerschnitten zu werden.
  const bare = rows[0] && [...rows[0].keys()].filter((k) => !rows[1]?.has(k)).map((k) => rows[0].get(k));
  if (bare?.length > rows[0].size * 0.25) { const n = {}; for (const c of bare) n[c] = (n[c] ?? 0) + 1; const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; for (const k of rows[0].keys()) if (rows[1]?.has(k)) rows[0].set(k, top);
    // Eine Farbe für die ganze Platte: die gewünschte, sonst die, von der die meisten flachen Steine da sind.
    const area = {}; for (const P of PARTS) if (P.gen === 'box' && P.h === 1) for (const [c, q] of Object.entries(s.stock[P.id] ?? {})) if (COLORS[c] && !isClear(c)) area[c] = (area[c] ?? 0) + q * P.w * P.d;
    const most = Object.keys(area).sort((a, b) => area[b] - area[a])[0], need = rows[0].size * 2.5;
    // Aus eigenen Steinen wird eine Platte meist bunt. Steht das Modell auch so, bleibt sie weg.
    if (!s.free && stands(rows)) { for (const k of [...rows[0].keys()]) { if (rows[1].has(k)) rows[0].set(k, rows[1].get(k)); else rows[0].delete(k); } }
    else { s.base = true; s.scheme.platte = s.free || !most || (area[top] ?? 0) >= need || area[most] < (area[top] ?? 0) * 1.3 ? top : most; for (const k of rows[0].keys()) if (rows[0].get(k) === top) rows[0].set(k, 'platte'); }
  }
  s.need = new Set(rows.flatMap((m) => [...new Set(m.values())].map((r) => s.scheme[r] ?? r)));
  let y = 0;
  for (let i = 0; i < rows.length; i++) {
    const m = rows[i], lo = rows[i - 1], wide = [...m.keys()].filter((k) => far[i].get(k) > 2).map(xz), flat = !i && [...m.keys()].filter((k) => !rows[1]?.has(k)).length > m.size * 0.25, solid = new Map(), plates = [new Map(), new Map(), new Map()];
    const deep = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!m.has(key(x + a, z + b))) return false; return true; };
    const flare = (x, z) => { for (const up of [0, 1]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = key(x + a, z + b); if (rows[i + up]?.has(k) && !rows[i + up - 1]?.has(k)) return true; } return false; };
    for (const [k, role] of m) {
      const [x, z] = xz(k), d = far[i].get(k);
      // Weite Überhänge wachsen in drei Plattenlagen nach außen.
      // Eine flache Bodenlage auch, sonst hielte sie nicht zusammen.
      if (flat || wide.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - z)) <= (d ? 3 : 4))) { for (let q = Math.max(0, Math.ceil(d / 2) - 1); q < 3; q++) plates[q].set(k, { role }); continue; }
      if (i && lo.has(k) && rows[i + 1]?.get(k) === role && rows[i + 2]?.get(k) === role && deep(x, z) && !flare(x, z) && !(((x % 6) + 6) % 6 < 2 && ((z % 6) + 6) % 6 < 2)) continue;
      const seen = s.free || !rows[i + 1]?.has(k) || (i && !lo.has(k)) || SIDES.some(([p, q]) => !m.has(key(x + p, z + q)));
      solid.set(k, { role: seen ? role : 'innen' });
    }
    if (s.even && !(s.base && !i)) smooth(s, i, y, rows, far, solid);
    if (solid.size && !(yield* put(s, y, 3, solid))) return 'koerper';
    const had = s.pieces.length; let ok = true; for (let q = 0; ok && q < 3; q++) if (plates[q].size) ok = !!(yield* put(s, y + q, 1, plates[q]));
    // Zu wenig Platten: Dann eben Steine, mit kürzerem Überhang.
    if (!ok) { s.undo(had); const c = new Map([...plates[2]].filter(([k]) => far[i].get(k) < 3)); if (c.size && !(yield* put(s, y, 3, c))) return 'platten'; }
    y += 3;
  }
  s.top = y;
}

/** Fliegenpilz. Klein gibt es ihn von Hand entworfen, größer aus denselben Formen wie eigene Ideen. */
function* pilz(s, n) {
  const g = (kind, c, x, y, z, more) => ({ kind, c, x, y, z, ...more }), m = [12, 12];
  s.idea = [g('zylinder', 'rand', m, [0, 12], m, { r: [4, 2.8] }), g('kugel', 'wand', m, [13, 13], m, { r: [11, 7.5, 11] }), g('zylinder', 'rand', m, [5, 10], m, { r: [3, 3] }), g('punkt', 'rand', m, m, m, { spots: 9, on: 'wand' })];
  s.even = s.seed % 4 !== 3; return yield* idee(s, n);
}
/** Knubbel, der Roboterwagen, in größer. */
function* knubbel(s, n) {
  if (yield* wagen(s, n, 'knubbel')) return;
  const g = (kind, c, x, y, z, more) => ({ kind, c, x, y, z, ...more }), m = (v) => [v, v], q = (c, x, y, z) => g('quader', c, x, y, z), wheel = (x, z, c, r) => g('rolle', c, x, m(3.5), m(z), { axis: 'x', r: [r, r] });
  s.idea = [q('dach', [3, 21], [3, 6], [0, 24]), q('wand', [3, 21], [6, 11], [0, 24]), q('wand', [3, 21], [11, 16], [6, 24]), q('glas', [5, 19], [11, 15], [6, 7]), q('glas', [3, 21], [11, 15], [8, 14]),
    ...[5, 19].flatMap((z) => [wheel([1, 23], z, 'reifen', 3.5), wheel([0, 1], z, 'felge', 1.7), wheel([23, 24], z, 'felge', 1.7)]),
    ...[[3, 10], [14, 21]].flatMap(([a, b]) => [q('rand', [a, b], [16, 22], [7, 9]), q('wand', [a, b], [16, 23], [9, 12]), q('wand', [a, b], [22, 24], [7, 12])]), q('auge', [7, 10], [17, 20], [6.9, 7.9]), q('auge', [14, 17], [17, 20], [6.9, 7.9]),
    q('auge', [9, 15], [7, 9], [0, 1]), q('licht', [3, 6], [7, 10], [0, 1]), q('licht', [18, 21], [7, 10], [0, 1]), q('bremse', [3, 6], [7, 10], [23, 24]), q('bremse', [18, 21], [7, 10], [23, 24]), q('dach', [11, 13], [16, 22], [17, 19]), q('bremse', [11, 13], [22, 24], [17, 19])];
  return yield* idee(s, n);
}
/** Brummel, das Reisemobil, als freie Form für groß oder wenn für die Vorlage Steine fehlen. */
function* brummel(s, n) {
  if (yield* wagen(s, n, 'brummel')) return;
  const g = (kind, c, x, y, z, more) => ({ kind, c, x, y, z, ...more }), m = (v) => [v, v], q = (c, x, y, z) => g('quader', c, x, y, z), wheel = (x, z, c, r) => g('rolle', c, x, m(2.6), m(z), { axis: 'x', r: [r, r] });
  s.idea = [q('dach', [7, 17], [2, 4], [0, 24]), q('wand', [7, 17], [4, 8], [0, 24]), q('wand', [7, 17], [8, 13], [6, 24]), q('wand', [7, 17], [13, 16], [12, 24]), q('wand', [9, 15], [16, 17], [12, 24]), q('dach', [7, 17], [9, 10.5], [12, 24]), q('glas', [8.5, 15.5], [9, 12.5], [6, 7]), q('glas', [7, 17], [9, 12.5], [8, 11]),
    ...[4, 19].flatMap((z) => [wheel([6, 18], z, 'reifen', 2.6), wheel([5, 6], z, 'felge', 1.3), wheel([18, 19], z, 'felge', 1.3)]),
    ...[[7, 11], [13, 17]].flatMap(([a, b]) => [q('rand', [a, b], [13, 17], [6, 8]), q('wand', [a, b], [13, 18], [8, 10])]), q('auge', [9, 11], [14, 16], [5.9, 6.9]), q('auge', [13, 15], [14, 16], [5.9, 6.9]),
    q('auge', [9, 15], [5, 6.5], [0, 1]), q('licht', [7, 9], [5, 7], [0, 1]), q('licht', [15, 17], [5, 7], [0, 1]), q('bremse', [7, 9], [5, 7], [23, 24]), q('bremse', [15, 17], [5, 7], [23, 24]), q('kiste', [10, 14], [17, 19], [14, 17]), q('koffer', [10, 14], [17, 19], [19, 22])];
  return yield* idee(s, n);
}
/** Dasselbe Reisemobil als freie Form, für groß oder wenn für die Vorlage Steine fehlen. */
function* reisemobil(s, n) {
  if (yield* wagen(s, n, 'reisemobil')) return;
  const m = (v) => [v, v], q = (c, x, y, z) => ({ kind: 'quader', c, x, y, z }), wheel = (x, z, c, r) => ({ kind: 'rolle', c, x, y: m(1.1), z: m(z), axis: 'x', r: [r, r] });
  s.idea = [q('unten', [0, 6], [1, 2], [0, 14]), q('wand', [0, 6], [2, 4.2], [0, 14]), q('wand', [0, 6], [4.2, 4.6], [2, 14]), q('unten', [2, 4], [2, 3.2], [0, 1]), q('rand', [0, 2], [2, 3.4], [0, 1]), q('rand', [4, 6], [2, 3.4], [0, 1]), q('auge', [1, 2], [2.2, 3.2], [-0.1, 0.6]), q('auge', [4, 5], [2.2, 3.2], [-0.1, 0.6]),
    ...[2.5, 10.5].flatMap((z) => [wheel([-0.4, 6.4], z, 'reifen', 1.2), wheel([-0.5, 0], z, 'felge', 0.6), wheel([6, 6.5], z, 'felge', 0.6)]),
    q('rand', [0, 6], [5, 7.6], [4, 14]), q('koffer', [0, 6], [4.6, 5], [4, 14]), q('glas', [1, 5], [5, 7.2], [4, 5]), q('glas', [0, 6], [5, 7.2], [5, 7]), q('glas', [0, 6], [6, 7.2], [9, 12]), q('glas', [1, 5], [6, 7.2], [13, 14]),
    q('wand', [2, 6], [7.6, 8.8], [6, 13]), q('glas', [2, 6], [7.6, 8.8], [9, 11]), q('rand', [2, 6], [8.8, 9.2], [6, 13]), q('koffer', [0, 1.6], [7.6, 8.2], [5, 13]), q('bremse', [0, 1], [2.2, 3.2], [13, 14]), q('bremse', [5, 6], [2.2, 3.2], [13, 14])];
  return yield* idee(s, n);
}
/** Der Kamerawagen als freie Form, wenn für die Vorlage Steine fehlen. */
function* kamerawagen(s, n) {
  if (yield* wagen(s, n, 'kamerawagen')) return;
  const k = (v) => v.map((a) => a * 1.34), m = (v) => [v, v], q = (c, x, y, z) => ({ kind: 'quader', c, x: k(x), y: k(y), z: k(z) }), wheel = (x, z, c, r) => ({ kind: 'rolle', c, x: k(x), y: k(m(1.7)), z: k(m(z)), axis: 'x', r: k([r, r]) });
  s.idea = [q('dach', [0, 6], [1.2, 2], [0, 15]), q('wand', [0, 6], [2, 4.4], [0, 15]), q('wand', [0, 6], [4.4, 7.4], [4, 15]), q('wand', [0, 6], [7.4, 8], [3, 16]), q('wand', [0, 6], [6, 8], [15, 16]), q('dach', [0, 6], [8, 8.6], [3, 16]),
    q('dach', [0, 6], [4.4, 7.4], [4, 5]), q('dach', [0, 6], [5, 7.2], [5, 6.5]), q('rand', [1, 3], [5, 6.8], [3.9, 4.9]), q('rand', [3, 5], [5, 6.8], [3.9, 4.9]), q('dach', [1.6, 2.6], [5.4, 6.3], [3.8, 4.8]), q('dach', [3.4, 4.4], [5.4, 6.3], [3.8, 4.8]),
    q('dach', [0, 6], [2, 7.4], [7.5, 8.2]), q('dach', [0, 6], [2, 7.4], [14, 14.8]), q('dach', [2, 4], [4.4, 4.8], [1, 3]), q('dach', [2.5, 3.5], [3, 4], [-0.2, 0.6]),
    ...[2.5, 11.5].flatMap((z) => [wheel([-0.4, 6.4], z, 'reifen', 1.6), wheel([-0.5, 0], z, 'felge', 0.9), wheel([6, 6.5], z, 'felge', 0.9)]),
    q('dach', [1.5, 4.5], [8.6, 9.6], [4, 5.5]), q('rand', [0.5, 1.5], [8.6, 9.6], [4, 5]), q('rand', [4.5, 5.5], [8.6, 9.6], [4, 5]), q('dach', [2, 4], [9.6, 11], [4.5, 6]), q('gitter', [1, 5], [8.6, 9], [7, 13])];
  return yield* idee(s, n);
}
export const FIGURES = { pilz, knubbel, brummel, reisemobil, kamerawagen, motorrad, blume, baum, rakete, roboter, hund, katze, herz, idee };
