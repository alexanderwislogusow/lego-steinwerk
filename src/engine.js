// Entwirft Modelle aus einem Teilevorrat. Reine Rechnung ohne Anzeige, läuft
// auch in Node. Lage eines Teils: x, z in Noppen, y in Platten, r in
// Vierteldrehungen. Bei Schrägen zeigt die tiefe Seite nach: 0 -z, 1 +x, 2 +z, 3 -x.
import { PARTS, PART, ANY, COLORS, isClear } from './catalog.js';
import { BIG, fix, gear } from './plans.js';
import { FIGURES } from './figures.js';
import { HAND, UPTO, build } from './hand.js';
import { finish, DIR } from './finish.js';
import { adorn } from './adorn.js';

export const size = (p, r) => (r % 2 ? [PART[p].d, PART[p].w] : [PART[p].w, PART[p].d]);
const k2 = (y, x, z) => `${y}:${x}:${z}`;
/** Noppen oben, als Mittelpunkte in halben Noppen. */
export function studs(a) {
  const P = PART[a.p], [w, d] = size(a.p, a.r), out = [];
  if (a.side || P.flat) return out;
  if (P.shape === 'wedgeL' || P.shape === 'wedgeR') { const k = P.shape === 'wedgeL' ? 1 : 0, far = [k, k, 1 - k, 1 - k][a.r]; for (const t of [0, 1]) out.push(a.r % 2 ? [(a.x + t) * 2 + 1, (a.z + far) * 2 + 1] : [(a.x + far) * 2 + 1, (a.z + t) * 2 + 1]); return out; }
  if (P.shape === 'jumper' || (P.shape === 'cone' && P.w > 1)) return [[a.x * 2 + w, a.z * 2 + d]];
  if (!['box', 'round', 'roundhole', 'pinbrick', 'slope', 'window', 'axle', 'cone', 'side', 'side2', 'ribbed', 'masonry', 'log', 'gate', 'inverse', 'curvestud', 'tech', 'pill', 'poly', 'bracket', 'hinge', 'hingetop', 'turntop', 'holder'].includes(P.shape)) return out;
  // Bei den hohen Bogensteinen sitzt die Noppe versenkt, darauf wird nichts gebaut.
  if (P.shape === 'curvestud') return P.h !== 3 ? out : backRow(a);
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    if (P.full && !solid(a.p, a.r, i, j)) continue;
    if (P.shape === 'slope' && (P.d > 2 ? !isBack(a, i, j) : [j === 0, i === w - 1, j === d - 1, i === 0][a.r])) continue;
    out.push([(a.x + i) * 2 + 1, (a.z + j) * 2 + 1]);
  }
  return out;
}
/** Ist Feld i, j des gedrehten Teils eine ganze Noppe groß? Bei Keilplatten fehlen welche. */
export function solid(p, r, i, j) {
  const P = PART[p]; if (!P.full) return true;
  const [x, z] = [[i, j], [j, P.d - 1 - i], [P.w - 1 - i, P.d - 1 - j], [P.w - 1 - j, i]][r % 4];
  return P.full.has(`${x},${z}`);
}
/** Drehung, die das Teil gespiegelt (x umgekehrt) aussehen lässt. -1, wenn es dafür ein anderes Teil bräuchte. */
export function mirrored(p, r) {
  const P = PART[p], [w, d] = size(p, r); if (!P.full) return r % 2 && P.gen !== 'box' ? 4 - r : r;
  for (let q = 0; q < 4; q++) { const s = size(p, q); let same = s[0] === w; for (let i = 0; i < w && same; i++) for (let j = 0; j < d; j++) same &&= solid(p, r, i, j) === solid(p, q, w - 1 - i, j); if (same) return q; }
  return -1;
}
/** Die Reihe an der hohen Seite, gegenüber von a.r. */
const isBack = (a, i, j) => { const [w, d] = size(a.p, a.r); return [j === d - 1, i === 0, j === 0, i === w - 1][a.r]; };
function backRow(a) {
  const [w, d] = size(a.p, a.r), out = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (isBack(a, i, j)) out.push([(a.x + i) * 2 + 1, (a.z + j) * 2 + 1]);
  return out;
}
/** Wo das Teil unten auf Noppen greift. Seitlich angesteckte Teile tun das nicht. */
export function feet(a) {
  const [w, d] = size(a.p, a.r), out = [], P = PART[a.p];
  if (a.side) return out;
  if (P.shape === 'inverse') return backRow(a);
  if (P.shape === 'gate') return [[a.x * 2 + 1, a.z * 2 + 1], [(a.x + w) * 2 - 1, (a.z + d) * 2 - 1]];
  if (P.shape === 'hingetop' || P.shape === 'turntop') return out;
  const e = P.foot ? (w - P.foot) / 2 : 0; // Bäume stehen nur auf den mittleren Noppen
  for (let i = e; i < w - e; i++) for (let j = e; j < d - e; j++) if (solid(a.p, a.r, i, j)) out.push([(a.x + i) * 2 + 1, (a.z + j) * 2 + 1]);
  return out;
}
/** Alle Noppen und alle Anschlüsse eines Teils als Schlüssel. Seitliche Noppen: Feld davor und Richtung. */
function plugs(a) {
  const P = PART[a.p], o = studs(a).map(([x, z]) => k2(a.y + P.h, x, z));
  if (!a.side && (P.shape === 'side' || P.shape === 'side2')) {
    const [w, d] = size(a.p, a.r);
    for (const r of P.shape === 'side2' ? [a.r, (a.r + 2) % 4] : [a.r]) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if ([j === 0, i === w - 1, j === d - 1, i === 0][r]) o.push(`s${r}:${a.y}:${a.x + i + DIR[r][0]}:${a.z + j + DIR[r][1]}`);
  }
  if (P.shape === 'bracket') for (const f of faces(a)) o.push(sideKey(f));
  if (P.shape === 'turnbase' || P.shape === 'hingebase') o.push(joint(a, a.y + P.h));
  if (P.top) o.push(bodyKey(P.top, a, a.y + P.h));
  if (P.shape === 'torso') for (const [x, z] of hands(a)) o.push(`hand:${a.y}:${x}:${z}`);
  if (P.hub || P.shape === 'axle') for (const h of hubs(a)) o.push(hubKey(P.hub ?? 'rim', h));
  if (P.shape === 'hub' && a.side) o.push(hubKey(P.fam, a));
  if (broad(a) && (P.mid || P.shape === 'jumper')) { const t = (P.w - 1) / 2, q = a.r % 2; o.push(liftKey({ lift: 1, r: a.r, y: a.y + (P.d - 1) * 1.25, x: a.x + (q ? 0 : t), z: a.z + (q ? t : 0) })); }
  return o;
}
/** Seitlich angesteckt und breiter als eine Noppe: greift mit der unteren Reihe, x und z sind das erste Feld. */
export const broad = (a) => !!a.side && !a.lift && a.at === undefined && !PART[a.p].rad && PART[a.p].w * PART[a.p].d > 1;
/** Zweite Schicht seitlich: sitzt mitten auf der Noppe eines breiten Teils. lift: wie viele Platten vor der Wand. */
const liftKey = (a) => `l${a.lift}:${a.r}:${a.y}:${a.x}:${a.z}`;
/* Gelenke rasten in der Mitte ihrer gemeinsamen Achse ein, nicht an Noppen. */
function joint(a, y) {
  const [w, d] = size(a.p, a.r); let X = a.x * 2 + w, Z = a.z * 2 + d;
  if (PART[a.p].shape === 'hingetop' && PART[a.p].d > 1) { X += DIR[a.r][0]; Z += DIR[a.r][1]; } // greift nur mit der vorderen Reihe
  return `g${y}:${X}:${Z}:${PART[a.p].shape.startsWith('turn') ? '' : a.r % 2}`;
}
/** Felder vor einem Winkel: [x, z] der Wand und wie viele Platten hoch von wo. */
export function wall(a) {
  const P = PART[a.p], [w, d] = size(a.p, a.r), n = P.wide ?? P.w, off = (n - P.w) / 2, tall = Math.ceil(2.5 * P.wall), out = [];
  for (let t = -off; t < P.w + off; t++) out.push(a.r % 2 ? [a.r === 1 ? a.x + w : a.x - 1, a.z + t] : [a.x + t, a.r === 0 ? a.z - 1 : a.z + d]);
  return { cells: out, y: P.up ? a.y : a.y + 1 - tall, tall };
}
/** Die Noppen an der Wand eines Winkels, als Plätze für seitlich angesteckte Teile. */
export function faces(a) {
  const P = PART[a.p], out = [];
  for (const [x, z] of wall(a).cells) for (let i = 0; i < P.wall; i++) out.push({ x, z, r: a.r, y: P.up ? a.y - 0.25 + 2.5 * i : a.y - 1.75 - 2.5 * i, at: a.y, side: true });
  return out;
}
/** Achsenden eines Radhalters: Punkt und Richtung nach außen. */
export function hubs(a) {
  const P = PART[a.p], [w, d] = size(a.p, a.r);
  return (P.hub === 'pin' ? [0] : [0, 2]).map((k) => { const r = (a.r + k) % 4; return { X: a.x + w / 2 + (DIR[r][0] * P.d) / 2, Z: a.z + d / 2 + (DIR[r][1] * P.d) / 2, y: a.y + (P.hub === 'pin' ? 0.875 : 0), at: a.y, r, side: true }; });
}
/* Figuren: Beine, Oberkörper, Kopf und Haare stecken mittig aufeinander, Werkzeug steckt in der Hand. */
const bodyKey = (on, a, y) => { const [w, d] = size(a.p, a.r); return `${on}:${y}:${a.x * 2 + w}:${a.z * 2 + d}`; };
/** Die Felder vor den beiden Händen. */
export function hands(a) { const [w, d] = size(a.p, a.r); return [0, 1].map((t) => (a.r % 2 ? [a.r === 1 ? a.x + w : a.x - 1, a.z + t] : [a.x + t, a.r === 0 ? a.z - 1 : a.z + d])); }
const sideKey = (a) => `s${a.r}:${a.y}:${a.x}:${a.z}`;
const hubKey = (fam, a) => `w${fam}:${a.r}:${a.y}:${a.X ?? a.x + PART[a.p].w / 2}:${a.Z ?? a.z + PART[a.p].d / 2}`;
const sockets = (a) => { const P = PART[a.p]; return P.on === 'hand' ? [`hand:${a.y}:${a.x}:${a.z}`] : P.deco && P.on ? [bodyKey(P.on, a, a.y)] : P.shape === 'hingetop' || P.shape === 'turntop' ? [joint(a, a.y)] : a.side && P.rad ? [hubKey(P.shape === 'hub' ? P.on ?? 'w' : P.fam, a)] : stand(a); };
/** Der Platz, den ein Teil braucht, als Kästen [x0, x1, y0, y1, z0, z1]. */
export function rooms(a) {
  const P = PART[a.p], [w, d] = size(a.p, a.r), [dx, dz] = DIR[a.r % 4];
  // Streifen vor einem Feld, von Abstand p bis q nach außen
  const strip = (x, z, r, p, q, y0, y1) => { const [ex, ez] = DIR[r], lo = (e) => (e > 0 ? p : e < 0 ? 1 - q : 0), hi = (e) => (e > 0 ? q : e < 0 ? 1 - p : 1); return [x + lo(ex), x + hi(ex), y0, y1, z + lo(ez), z + hi(ez)]; };
  if (a.side && P.rad) { const X = a.x + P.w / 2, Z = a.z + P.d / 2, p = 0.05, q = 0.05 + P.wide, R = P.rad, y = a.y * 0.4 + 0.25, span = (c, e) => (e ? [c + Math.min(e * p, e * q), c + Math.max(e * p, e * q)] : [c - R, c + R]); return [[...span(X, dx), (y - R) / 0.4, (y + R) / 0.4, ...span(Z, dz)]]; }
  if (a.side && a.at !== undefined) return [strip(a.x, a.z, a.r, 0.2, 0.65, a.y + 0.25, a.y + 2.75)];
  if (a.lift || broad(a)) { const l = (a.lift ?? 0) * 0.4, m = a.y + 1.5 + (P.d - 1) * 1.25, R = strip(a.x, a.z, a.r, l, l + P.h * 0.4, m - P.d * 1.25, m + P.d * 1.25); if (a.r % 2) R[5] = a.z + P.w; else R[1] = a.x + P.w; return [R]; }
  if (P.shape === 'gate') { const q = a.r % 2, leg = (t) => (q ? [a.x, a.x + 1, a.y, a.y + P.h, a.z + t, a.z + t + 1] : [a.x + t, a.x + t + 1, a.y, a.y + P.h, a.z, a.z + 1]); return [leg(0), leg(P.w - 1), [a.x, a.x + w, a.y + P.h - 0.875, a.y + P.h, a.z, a.z + d]]; } // unter dem Bogen ist Platz
  const out = [[a.x, a.x + w, a.y, a.y + (a.side ? 3 : P.h), a.z, a.z + d]];
  if (a.side) return out;
  if (P.shape === 'bracket') { const W = wall(a), y0 = P.up ? a.y : a.y + 1 - 2.5 * P.wall; for (const [x, z] of W.cells) out.push(strip(x, z, a.r, 0, 0.2, y0, y0 + 2.5 * P.wall)); }
  if (P.nib !== undefined) out.push(strip(...nib(a), (a.r + P.nib) % 4, 0, 0.42, a.y, a.y + P.h));
  return out;
}
/** Das Feld, in das der Finger einer Gelenkplatte ragt. */
export function nib(a) { const P = PART[a.p], [w, d] = size(a.p, a.r), r = (a.r + P.nib) % 4; return [r === 1 ? a.x + w : r === 3 ? a.x - 1 : a.x, r === 2 ? a.z + d : r === 0 ? a.z - 1 : a.z]; }
const stand = (a) => (a.lift ? [liftKey(a)] : broad(a) ? Array.from({ length: PART[a.p].w }, (_, i) => `s${a.r}:${a.y}:${a.x + (a.r % 2 ? 0 : i)}:${a.z + (a.r % 2 ? i : 0)}`) : a.side ? [`s${a.r}:${a.y}:${a.x}:${a.z}`] : feet(a).map(([x, z]) => k2(a.y, x, z)));
/** Reihenfolge beim Bauen: von unten nach oben, seitlich Angestecktes nach seiner Lage. */
const level = (a) => (a.at ?? a.y) + (a.side ? (PART[a.p].shape === 'tyre' ? 0.75 : 0.5) : 0) + (a.lift ? 0.1 : 0) + (PART[a.p].on === 'hand' ? 0.5 : 0);
/** Wofür ein Teil im Bestand abgezogen wird. */
export const stockColor = (a) => (a.any ? ANY : a.c);

function rng(seed) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

const GEN = { 1: PARTS.filter((p) => p.gen && p.gen !== 'extra' && p.h === 1), 3: PARTS.filter((p) => p.gen && p.gen !== 'extra' && p.h === 3) };

/** Wie verschieden zwei Farben aussehen, 0 bis etwa 1. Durchsichtig passt nicht zu deckend. */
const rgb = (c) => [1, 3, 5].map((i) => parseInt(COLORS[c][1].slice(i, i + 2), 16) / 255);
const gaps = new Map();
export function apart(a, b) {
  const k = a + b; if (gaps.has(k)) return gaps.get(k);
  const A = rgb(a), B = rgb(b), g = Math.hypot(...A.map((v, i) => v - B[i])) / 1.73, mid = (v) => (v[0] + v[1] + v[2]) / 3;
  const tint = Math.hypot(...A.map((v, i) => v - mid(A) - B[i] + mid(B))) / 1.73, d = 0.5 * g + 0.8 * tint + (isClear(a) !== isClear(b) ? 0.4 : 0);
  gaps.set(k, d); return d;
}
/** Eine Baustelle: schon gesetzte Teile, Noppen und verbrauchter Vorrat. */
class Site {
  constructor(stock, scheme, free, rand) { Object.assign(this, { stock, scheme, free, rand, pieces: [], wishes: [], stud: new Map(), used: new Map() }); }
  left(p, c) { return (this.stock[p]?.[c] ?? 0) - (this.used.get(p + '|' + c) ?? 0); }
  /** Beste Farbe für ein Teil: gewünschte, dann ungezählte, dann irgendeine. */
  color(p, role) {
    if (role === 'innen' && !this.free) {
      // Sieht man nicht: Übriges nehmen und die Farben schonen, die außen gebraucht werden.
      let best = null, most = -1e6; for (const c in this.stock[p] ?? {}) { const n = this.left(p, c); if (n <= 0) continue; const v = n + (c !== ANY && this.need?.has(c) ? -1e4 : 0) - (c !== ANY && isClear(c) ? 50 : 0); if (v > most) { most = v; best = c; } }
      if (!best && this.few) return { c: 'hellgrau', q: -6, missing: true };
      return best ? { c: best === ANY ? 'hellgrau' : best, q: most < -5000 ? -3 : 2, ...(best === ANY && { any: true }) } : null;
    }
    const want = this.scheme[role] ?? 'weiss';
    if (this.left(p, want) > 0) return { c: want, q: 3 };
    if (this.left(p, ANY) > 0) return { c: want, any: true, q: 2.5 };
    if (this.few) {
      // Wenig dazukaufen: was fast gleich aussieht, reicht. Sonst kommt das Teil in der richtigen Farbe auf die Liste.
      let own = null, min = 0.08; for (const c in this.stock[p] ?? {}) if (c !== ANY && this.left(p, c) > 0) { const d = apart(c, want); if (d < min) { min = d; own = c; } }
      return own ? { c: own, q: 2 } : { c: want, q: PART[p].w * PART[p].d > 8 ? -11 : -7, missing: true };
    }
    let best = null, most = 0;
    if (this.big) {
      // Große Modelle sollen aus einem Guss wirken: die ähnlichste Farbe, die noch da ist.
      let far = 9;
      for (const c in this.stock[p] ?? {}) { const d = c === ANY || this.left(p, c) <= 0 ? 9 : apart(c, want); if (d < far) { far = d; best = c; } }
      if (best && (far < 0.12 || !this.free)) return { c: best, q: this.pure ? 1 - 16 * far : 1.5 - 4 * far };
      best = null;
    } else
    for (const c in this.stock[p] ?? {}) { const n = this.left(p, c); if (c !== ANY && n > 0 && n + this.rand() - (isClear(c) ? 0.5 : 0) > most) { most = n + this.rand(); best = c; } }
    if (best) return { c: best, q: 0 };
    // Einkaufsvorschläge sollen gängige Teile sein, keine Riesenplatten.
    return this.free ? { c: want, q: PART[p].w * PART[p].d > 16 ? -14 : -6, missing: true } : null;
  }
  add(a) {
    const i = this.pieces.length; this.reg(i, a); return i;
  }
  reg(i, a) {
    const u = a.p + '|' + stockColor(a); this.pieces[i] = a;
    for (const k of plugs(a)) this.stud.set(k, i);
    this.used.set(u, (this.used.get(u) ?? 0) + 1);
  }
  unreg(i) {
    const a = this.pieces[i], u = a.p + '|' + stockColor(a);
    for (const k of plugs(a)) if (this.stud.get(k) === i) this.stud.delete(k);
    this.used.set(u, this.used.get(u) - 1);
  }
  undo(n) { while (this.pieces.length > n) { this.unreg(this.pieces.length - 1); this.pieces.pop(); } }
  /** Welche Teile schon zusammenhängen: eine Gruppennummer je Teil. */
  groups() {
    const g = this.pieces.map((_, i) => i), find = (i) => { while (g[i] !== i) i = g[i] = g[g[i]]; return i; };
    this.pieces.forEach((a, i) => { for (const j of this.held(a)) g[find(i)] = find(j); });
    return g.map((_, i) => find(i));
  }
  /** Steckt Räder und Reifen an alle freien Achsenden von Teil i. */
  mount(i, ids, role) {
    for (const h of hubs(this.pieces[i])) for (const p of ids) { const c = this.color(p, p.startsWith('tyre') ? 'reifen' : role); if (!c) return false; const { X, Z, ...b } = h; this.add({ ...b, p, c: c.c, x: X - PART[p].w / 2, z: Z - PART[p].d / 2, ...(c.any && { any: true }) }); }
    return true;
  }
  held(a) { const s = []; for (const k of sockets(a)) { const i = this.stud.get(k); if (i !== undefined) s.push(i); } return s; }
  /** Setzt ein einzelnes besonderes Teil, wenn es da ist und hält. */
  extra(ids, x, y, z, role, r = 0, buy = false) {
    for (const p of ids) {
      if (!(buy && this.free) && !Object.values(this.stock[p] ?? {}).length) continue;
      const c = this.color(p, role);
      if (!c || (c.missing && !buy)) continue;
      const a = { p, c: c.c, x, y, z, r, o: role, ...(c.any && { any: true }) };
      if (y > 0 && !this.held(a).length) continue;
      this.add(a); return true;
    }
    return false;
  }
  /** Füllt Felder einer Lage lückenlos. cells: Map "x,z" -> { role, dir? } */
  fill(y, h, cells, opt = {}) {
    const start = this.pieces.length, open = new Map(cells), part = opt.join ? this.groups() : null;
    let dropped = 0;
    let nodes = opt.nodes ?? 500;
    const near = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => open.has(`${x + a},${z + b}`)).length;
    /** Alle Teile, die dieses Feld bedecken könnten, mit Bewertung. */
    const options = (cx, cz, bridge = false) => {
      const first = open.get(`${cx},${cz}`), opts = [];
      for (const P of GEN[h]) {
        if (P.id === opt.not || (P.rare && !this.stock[P.id]) || (P.gen === 'alt' && !opt.alt) || (P.gen === 'slope' && (first.dir === undefined || opt.noSlope))) continue;
        if (!this.free && !this.stock[P.id] && !(this.few && !P.rare)) continue;
        const turns = P.gen === 'slope' ? [first.dir] : P.w === P.d ? [0] : [0, 1];
        const cols = {};
        for (const r of turns) {
          const [w, d] = size(P.id, r);
          for (let x = cx - w + 1; x <= cx; x++) cand: for (let z = cz - d + 1; z <= cz; z++) {
            // Verdeckte Felder passen sich jedem Nachbarn an.
            let role = first.role;
            for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const o = open.get(`${x + i},${z + j}`); if (o && role === 'innen') role = o.role; if (!o || (o.role !== role && o.role !== 'innen') || (P.gen === 'slope' && o.dir !== first.dir)) continue cand; }
            if (P.gen === 'slope') { // muss die ganze Tiefe der Schräge treffen
              const [ex, ez] = [[x, z - 1], [x + w, z], [x, z + d], [x - 1, z]][r];
              if (cells.has(`${ex},${ez}`)) continue;
            }
            const a = { p: P.id, x, y, z, r }, on = y ? this.held(a) : [];
            if (y && on.length < Math.ceil((w * d) / 4)) continue;
            if (opt.touch && !feet(a).some(([fx, fz]) => opt.touch.has(`${(fx - 1) / 2},${(fz - 1) / 2}`))) continue;
            if (bridge && new Set(on.map((i) => part[i])).size < 2) continue;
            const col = (cols[role] ??= this.color(P.id, role) ?? false);
            if (!col) continue;
            a.o = role; a.c = col.c; if (col.any) a.any = true;
            const joins = new Set(on).size - 1 + (part ? 5 * (new Set(on.map((i) => part[i])).size - 1) : 0);
            opts.push([w * d * (opt.small ? 0.1 : 0.9) + joins * 1.7 + col.q + (P.gen === 'slope' ? 9 : P.gen === 'alt' ? 4 : 0) + this.rand() * 2.5, a]);
          }
        }
      }
      return opts;
    };
    const step = () => {
      if (!open.size) return true;
      if (nodes-- <= 0) return false;
      let pick, few = 9;
      for (const k of open.keys()) { const [x, z] = k.split(',').map(Number), n = near(x, z) - (part && y && !this.stud.has(k2(y, x * 2 + 1, z * 2 + 1)) ? 5 : 0); if (n < few) { few = n; pick = [x, z]; if (n === (part ? -5 : 0)) break; } }
      const [cx, cz] = pick, first = open.get(`${cx},${cz}`), opts = options(cx, cz);
      if (!opts.length && opt.mix) {
        // Kein Stein mehr: Drei gleiche Platten übereinander sind genauso hoch.
        for (const P of h === 3 ? GEN[1] : []) {
          if (P.gen !== 'box' || P.w * P.d > 8 || !this.stock[P.id] || Object.keys(this.stock[P.id]).reduce((n, c) => n + this.left(P.id, c), 0) < 3) continue;
          for (const r of P.w === P.d ? [0] : [0, 1]) {
            const [w, d] = size(P.id, r);
            for (let x = cx - w + 1; x <= cx; x++) spot: for (let z = cz - d + 1; z <= cz; z++) {
              for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (open.get(`${x + i},${z + j}`)?.role !== first.role) continue spot;
              const a = { p: P.id, x, y, z, r, o: first.role };
              if (!y || this.held(a).length >= Math.ceil((w * d) / 4)) opts.push([w * d + this.rand(), a, true]);
            }
          }
        }
        // Ein freies Randfeld darf notfalls wegbleiben.
        if (!opts.length && y && dropped < (opt.drop ?? 0) && !this.stud.has(k2(y, cx * 2 + 1, cz * 2 + 1))) { dropped++; open.delete(`${cx},${cz}`); if (step()) return true; dropped--; open.set(`${cx},${cz}`, first); return false; }
      }
      opts.sort((a, b) => b[0] - a[0]);
      for (const [, a, pile] of opts.slice(0, 5)) {
        const n = this.pieces.length, [w, d] = size(a.p, a.r), took = [];
        if (pile) for (let i = 0; i < 3; i++) { const c = this.color(a.p, first.role); this.add({ ...a, y: y + i, c: c.c, ...(c.any && { any: true }) }); }
        else this.add(a);
        for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const k = `${a.x + i},${a.z + j}`; took.push([k, open.get(k)]); open.delete(k); }
        if (step()) return true;
        this.undo(n); for (const [k, v] of took) open.set(k, v);
        if (nodes <= 0) return false;
      }
      return false;
    };
    // Zuerst die Steine, die getrennte Gruppen verbinden.
    if (part && y && new Set(part).size > 1) for (let i = 0; i < 10; i++) {
      let best = null;
      for (const k of open.keys()) { const [x, z] = k.split(',').map(Number); if (this.stud.has(k2(y, x * 2 + 1, z * 2 + 1))) for (const o of options(x, z, true)) if (!best || o[0] > best[0]) best = o; }
      if (!best) break;
      const a = best[1], [w, d] = size(a.p, a.r), ids = [...new Set(this.held(a).map((i) => part[i]))];
      part.forEach((g, i) => { if (ids.includes(g)) part[i] = ids[0]; });
      this.add(a); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) open.delete(`${a.x + i},${a.z + j}`);
    }
    if (step()) return true;
    this.undo(start);
    return false;
  }
  /** Steinlage. Fehlen Steine, gehen auch drei Lagen Platten. */
  layer(y, cells, opt) {
    if (!cells.size || this.fill(y, 3, cells, opt)) return true;
    const n = this.pieces.length;
    if (this.fill(y, 1, cells, opt) && this.fill(y + 1, 1, cells, opt) && this.fill(y + 2, 1, cells, opt)) return true;
    this.undo(n);
    return false;
  }
}
const rect = (x0, z0, w, d, v, m = new Map()) => { for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) m.set(`${x},${z}`, v); return m; };
const ring = (W, D, v) => { const m = rect(0, 0, W, D, v); for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) m.delete(`${x},${z}`); return m; };

/* ---------- Baupläne ---------- */
const PLANS = {
  haus(s, n, rand) {
    const [W, D, H] = [[6, 4, 4], [8, 6, 4], [12, 8, 5]][n];
    const wall = { role: 'wand' }, body = ring(W, D, wall);
    let y = 0;
    if ((rand() < 0.75 || s.special) && s.fill(0, 1, rect(0, -2, W, D + 2, { role: 'boden' }), { touch: body, nodes: 250 })) y = 1;
    const base = y, door = rand() < 0.5 ? 1 : W - 3;
    const holes = [[door, 0, 0, 3]]; // x, z, von Lage, bis Lage; zwei breit in x
    const sides = [];
    if (W >= 8) holes.push([door === 1 ? W - 3 : 1, 0, 1, 3]);
    if (W >= 12) holes.push([5, 0, 1, 3], [5, D - 1, 1, 3]);
    for (const x of W >= 8 ? [1, W - 3] : [2]) holes.push([x, D - 1, 1, 3]);
    for (const x of [0, W - 1]) sides.push([x, D / 2 - 1, 1, 3]);
    for (let i = 0; i < H; i++) {
      const c = new Map(body);
      for (const [x, z, a, b] of holes) if (i >= a && i < b) { c.delete(`${x},${z}`); c.delete(`${x + 1},${z}`); }
      for (const [x, z, a, b] of sides) if (i >= a && i < b) { c.delete(`${x},${z}`); c.delete(`${x},${z + 1}`); }
      if (!s.layer(y, c)) return 'wand';
      if (i === 1) { for (const [x, z, a] of holes) if (a) s.extra(['60592'], x, y, z, 'fenster'); for (const [x, z] of sides) s.extra(['60592'], x, y, z, 'fenster', 1); }
      if (i === 2) for (const x of [door - 1, door + 2]) s.wishes.push([x, y, 0, 0, ['33291', '6141'], 'rot']);
      y += 3;
    }
    for (let k = 0; k < D / 2 - 1; k++) {
      const c = rect(0, k, W, 2, { role: 'dach', dir: 0 });
      rect(0, D - 2 - k, W, 2, { role: 'dach', dir: 2 }, c);
      for (const x of [0, W - 1]) rect(x, k + 2, 1, Math.max(0, D - 4 - 2 * k), wall, c);
      if (!s.layer(y, c)) return 'dach';
      y += 3;
    }
    if (!s.fill(y, 1, rect(0, D / 2 - 1, W, 2, { role: 'dach' }))) return 'dach';
    const cx = door === 1 ? W - 2 : 1;
    for (let j = 0, t = y + 1; j < 2; j++, t += 3) if (!s.extra(['3062', '3005'], cx, t, D / 2 - 1, 'kamin')) break;
    if (base) for (let x = 0; x < W; x++) if (x !== door && x !== door + 1 && rand() < (s.special ? 0.2 : 0.6)) s.extra(['33291', '6141', '3024'], x, 1, -2 + ((rand() * 2) | 0), 'blume' + (x % 2));
  },
  turm(s, n, rand) {
    const [W, H] = [[4, 5], [6, 7], [6, 11]][n], wall = { role: 'wand' }, body = ring(W, W, wall);
    const mid = W / 2 - 1;
    let y = 0;
    for (let i = 0; i < H; i++) {
      const c = new Map(body);
      if (i < 3) { c.delete(`${mid},0`); c.delete(`${mid + 1},0`); }
      if (i > 3 && i % 3 === 1 && i < H - 1) { c.delete(`${mid},0`); c.delete(`${mid + 1},${W - 1}`); c.delete(`0,${mid}`); c.delete(`${W - 1},${mid + 1}`); }
      if (i === H - 1) for (const k of c.keys()) c.set(k, { role: 'rand' });
      if (!s.layer(y, c)) return 'wand';
      y += 3;
    }
    if (!s.fill(y, 1, rect(0, 0, W, W, { role: 'rand' }))) return 'boden';
    y++;
    const c = new Map(), e = W - 1;
    for (const k of [`0,0`, `0,${e}`, `${e},0`, `${e},${e}`]) c.set(k, wall);
    if (W > 4) for (const i of [2, 3]) for (const k of [`${i},0`, `${i},${e}`, `0,${i}`, `${e},${i}`]) c.set(k, wall);
    if (!s.layer(y, c)) return 'zinnen';
    for (const [x, z] of [[0, 0], [e, 0], [0, e], [e, e]]) s.extra(['4589'], x, y + 3, z, 'dach');
  },
  auto(s, n, rand) {
    const L = [8, 10, 12][n];
    const lift = gear(s, [1, L - 3], 4); let y = lift ? 1 : 0;
    for (let i = 0; i < (lift || 2); i++, y++) { const c = rect(0, 1, L, 2, { role: 'unten' }); if (!i && lift) fix(s, c, ['44301', '44302', '44567'], L - 2, y, 1, 'unten', 2); if (!s.fill(y, 1, c)) return 'boden'; }
    for (let i = 0; i <= (n === 2 ? 1 : 0); i++, y += 3) if (!s.layer(y, i ? rect(L - 1, 3, 1, 1, { role: 'bremse' }, rect(L - 1, 0, 1, 1, { role: 'bremse' }, rect(0, 3, 1, 1, { role: 'licht' }, rect(0, 0, 1, 1, { role: 'licht' }, rect(0, 0, L, 4, { role: 'wand' }))))) : rect(0, 0, L, 4, { role: 'wand' }))) return 'wand';
    if (n < 2) for (const z of [0, 3]) { s.extra(['6141', '3024'], 0, y, z, 'licht'); s.extra(['6141', '3024'], L - 1, y, z, 'bremse'); }
    const a = 2 + (rand() < 0.5 && n ? 1 : 0), b = L - 1;
    const c = rect(a, 0, 2, 4, { role: 'glas', dir: 3 });
    rect(a + 2, 0, b - a - 2, 4, { role: rand() < 0.5 ? 'glas' : 'wand' }, c);
    if (!s.layer(y, c)) return 'kabine';
    y += 3;
    if (!s.fill(y, 1, rect(a + 1, 0, b - a - 1, 4, { role: 'dach' }))) return 'dach';
  },
  totem(s, n, rand) {
    const want = [6, 10, 16][n];
    let y = 0, done = 0, wings = 0;
    const roles = ['wand', 'dach', 'rand', 'blume0', 'blume1'];
    if (!s.layer(0, rect(0, 0, 2, 2, { role: 'wand' }), { small: true })) return 'wand';
    y = 3; done = 1;
    let turned = !s.stock['3680'] || !s.stock['3679'];
    while (done < want) {
      // Ein Drehteller, und der Kopf lässt sich drehen.
      if (!turned && done > want / 2) { turned = true; const k = s.pieces.length; if (s.extra(['3680'], 0, y, 0, 'rand') && s.extra(['3679'], 0, y + 1, 0, 'rand')) { y += 2; continue; } s.undo(k); }
      const role = roles[(rand() * roles.length) | 0];
      if (done > 1 && wings < n + 1 && rand() < 0.45) {
        const c = rect(-1, 0, 2, 2, { role, dir: 3 }); rect(1, 0, 2, 2, { role, dir: 1 }, c);
        if (s.fill(y, 3, c)) { y += 3; done++; wings++; continue; }
      }
      const c = rect(0, 0, 2, 2, { role }), h = rand() < 0.3 ? 1 : 3;
      if (s.fill(y, h, c, { alt: true })) y += h; else if (s.fill(y, 4 - h, c, { alt: true })) y += 4 - h; else break;
      done++;
    }
    if (done < 4) return 'wand';
    if (s.extra(['87580'], 0, y, 0, 'dach')) s.extra(['4589', '3062', '6141'], 0.5, y + 1, 0.5, 'rand');
    else for (const x of [0, 1]) s.extra(['4589', '3062', '6141'], x, y, x, 'rand');
  }
};
Object.assign(PLANS, BIG, FIGURES);
export const KINDS = Object.keys(PLANS).filter((k) => k !== 'idee');
export const isBig = (kind) => kind in BIG || kind in FIGURES;

/* ---------- Prüfung, unabhängig vom Entwerfen ---------- */
/** Liefert eine Liste von Fehlern. Leer heißt: baubar und stabil verbunden. */
export function check(pieces, stock = null, buy = false) { // buy: Sonderteile dürfen fehlen
  const bad = [], stud = new Map(), group = pieces.map((_, i) => i), use = {};
  const find = (i) => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
  const all = pieces.map(rooms), e = 1e-6, hit = (R, Q) => R[0] < Q[1] - e && Q[0] < R[1] - e && R[2] < Q[3] - e && Q[2] < R[3] - e && R[4] < Q[5] - e && Q[4] < R[5] - e;
  const nest = (a, i, j) => PART[a.p].shape === 'tyre' && a.side && sockets(a).some((k) => stud.get(k) === j); // der Reifen sitzt auf seiner Felge
  pieces.forEach((a, i) => { for (const k of plugs(a)) stud.set(k, i); });
  pieces.forEach((a, i) => {
    for (let j = 0; j < i; j++) if (all[i].some((R) => all[j].some((Q) => hit(R, Q))) && !nest(a, i, j)) bad.push(`Teil ${i} steckt in Teil ${j}`);
    let on = 0;
    for (const k of sockets(a)) { const j = stud.get(k); if (j === undefined) continue; if (j > i) bad.push(`Teil ${i} kommt vor seiner Stütze`); group[find(i)] = find(j); on++; }
    if ((a.y > 0 || a.side) && !on) bad.push(`Teil ${i} schwebt`);
    if (stock && !(buy && PART[a.p].extra)) { const k = a.p + '|' + stockColor(a); use[k] = (use[k] ?? 0) + 1; if (use[k] > (stock[a.p]?.[stockColor(a)] ?? 0)) bad.push(`zu wenig ${k}`); }
  });
  if (new Set(pieces.map((_, i) => find(i))).size > 1) bad.push('zerfällt in mehrere Stücke');
  return bad;
}
/** Was über den Bestand hinaus gebraucht wird: [{ p, c, n }] */
export function missing(pieces, stock) {
  const use = {};
  for (const a of pieces) { const k = a.p + '|' + stockColor(a); use[k] = (use[k] ?? 0) + 1; }
  return Object.entries(use).map(([k, n]) => { const [p, c] = k.split('|'); return { p, c, n: n - (stock[p]?.[c] ?? 0) }; }).filter((m) => m.n > 0);
}

/* ---------- Farben ---------- */
const LOOKS = [
  { wand: 'weiss', dach: 'rot', rand: 'hellgrau', unten: 'dunkelgrau' }, { wand: 'gelb', dach: 'blau', rand: 'weiss', unten: 'schwarz' },
  { wand: 'beige', dach: 'dunkelrot', rand: 'dunkelbeige', unten: 'dunkelbraun' }, { wand: 'hellgrau', dach: 'dunkelblau', rand: 'dunkelgrau', unten: 'schwarz' },
  { wand: 'rot', dach: 'schwarz', rand: 'weiss', unten: 'dunkelgrau' }, { wand: 'mittelblau', dach: 'orange', rand: 'weiss', unten: 'dunkelgrau' }, { wand: 'rosa', dach: 'lila', rand: 'weiss', unten: 'hellgrau' }
];
// Für die großen Modelle eigene Farbwelten, wenn die Farben frei sind.
const KIND_LOOKS = {
  burg: [{ wand: 'hellgrau', dach: 'dunkelrot', rand: 'dunkelgrau' }, { wand: 'beige', dach: 'blau', rand: 'dunkelbeige' }, { wand: 'dunkelgrau', dach: 'dunkelblau', rand: 'hellgrau' }],
  villa: [{ wand: 'beige', dach: 'dunkelrot', rand: 'weiss' }, { wand: 'gelb', dach: 'blau', rand: 'weiss' }, { wand: 'weiss', dach: 'rot', rand: 'hellgrau' }, { wand: 'mittelblau', dach: 'dunkelgrau', rand: 'weiss' }],
  lkw: [{ wand: 'rot', rand: 'weiss', dach: 'rot', unten: 'dunkelgrau' }, { wand: 'blau', rand: 'hellgrau', dach: 'gelb', unten: 'schwarz' }, { wand: 'gelb', rand: 'weiss', dach: 'blau', unten: 'dunkelgrau' }],
  schiff: [{ rand: 'gelb', dach: 'rot' }, { rand: 'rot', dach: 'gelb' }, { rand: 'dunkelbraun', dach: 'schwarz' }],
  flugzeug: [{ wand: 'weiss', rand: 'hellgrau', dach: 'blau', unten: 'dunkelgrau' }, { wand: 'gelb', rand: 'weiss', dach: 'rot', unten: 'schwarz' }, { wand: 'rot', rand: 'weiss', dach: 'dunkelblau', unten: 'dunkelgrau' }],
  dino: [{ wand: 'gruen', dach: 'hellgruen' }, { wand: 'mittelblau', dach: 'orange' }, { wand: 'orange', dach: 'dunkelbraun' }, { wand: 'lila', dach: 'rosa' }]
};
// Feste Farbwelten für die freien Formen. Genommen wird, wofür viele Steine da sind.
const PAINT = {
  motorrad: ['rot', 'blau', 'gelb', 'gruen', 'schwarz', 'orange'].map((c) => ({ wand: c, rand: 'hellgrau', unten: 'dunkelgrau', sitz: c === 'schwarz' ? 'dunkelbraun' : 'schwarz' })),
  blume: [['rot', 'gelb'], ['gelb', 'braun'], ['rosa', 'gelb'], ['lila', 'gelb'], ['orange', 'dunkelbraun'], ['weiss', 'gelb'], ['hellblau', 'weiss'], ['blau', 'gelb']].map(([bluete, mitte]) => ({ bluete, mitte, stiel: 'gruen', topf: bluete === 'orange' ? 'weiss' : 'hellbraun' })),
  baum: [{ laub: 'gruen', frucht: 'rot' }, { laub: 'hellgruen', frucht: 'rot' }, { laub: 'dunkelgruen', frucht: 'gelb' }].map((c) => ({ stamm: 'braun', ...c })),
  rakete: [['weiss', 'rot', 'hellgrau'], ['rot', 'weiss', 'gelb'], ['hellgrau', 'blau', 'weiss'], ['blau', 'gelb', 'weiss'], ['gelb', 'rot', 'blau']].map(([wand, dach, rand]) => ({ wand, dach, rand, unten: 'dunkelgrau' })),
  roboter: [['hellgrau', 'rot', 'dunkelgrau'], ['blau', 'gelb', 'hellgrau'], ['rot', 'gelb', 'hellgrau'], ['gelb', 'blau', 'dunkelgrau'], ['hellgruen', 'orange', 'dunkelgrau']].map(([wand, dach, rand]) => ({ wand, dach, rand, unten: 'dunkelgrau' })),
  hund: [['hellbraun', 'dunkelbraun', 'weiss'], ['braun', 'dunkelbraun', 'beige'], ['weiss', 'braun', 'beige'], ['beige', 'braun', 'weiss'], ['schwarz', 'hellbraun', 'hellbraun']].map(([wand, dach, rand]) => ({ wand, dach, rand })),
  katze: [['orange', 'hellbraun', 'weiss'], ['hellgrau', 'dunkelgrau', 'weiss'], ['weiss', 'hellgrau', 'beige'], ['schwarz', 'dunkelgrau', 'weiss'], ['beige', 'braun', 'weiss']].map(([wand, dach, rand]) => ({ wand, dach, rand, pupille: 'hellgruen', nase: 'rosa' })),
  pilz: [{ wand: 'rot', rand: 'weiss', gras: 'gruen', innen: 'rot' }],
  knubbel: [['gelb', 'blau'], ['orange', 'dunkelblau'], ['hellblau', 'rot']].map(([wand, dach]) => ({ wand, dach, rand: 'weiss', glas: wand === 'hellblau' ? 'dunkelgrau' : 'hellblau', licht: 'weiss', innen: wand })),
  brummel: [['orange', 'dunkelblau'], ['gelb', 'blau']].map(([wand, dach]) => ({ wand, dach, rand: 'weiss', glas: 'hellblau', licht: 'weiss', innen: wand, kiste: 'hellbraun', koffer: 'rot' })),
  kamerawagen: [{ wand: 'hellgruen', dach: 'schwarz', rand: 'weiss', gitter: 'dunkelgrau', innen: 'dunkelgrau', licht: 'tklar', bremse: 'trot', felge: 'schwarz', glas: 'schwarz' }],
  reisemobil: [['mittelblau', 'rot'], ['rot', 'gelb'], ['blau', 'orange']].map(([wand, koffer]) => ({ wand, koffer, rand: 'weiss', unten: 'dunkelgrau', glas: 'hellblau', innen: wand })),
  herz: [{ wand: 'rot', rand: 'rosa', unten: 'weiss' }]
};
/** Welche Rolle die Hauptfarbe trägt, wenn sich jemand eine Farbe wünscht. */
const MAIN = { blume: 'bluete', baum: 'laub', schiff: 'rumpf' };
function look(stock, rand, kind, wish) {
  if (kind === 'idee') return Object.fromEntries(Object.keys(COLORS).map((c) => [c, c]));
  const s = colors(stock, rand, kind); if (!wish) return s;
  const role = MAIN[kind] ?? 'wand', was = s[role]; s[role] = wish;
  for (const r of ['dach', 'mitte', 'stiel', 'topf', 'stamm', 'sitz', 'deck', 'segel']) if (s[r] === wish && r !== role) s[r] = r === 'stiel' ? 'dunkelgruen' : was !== wish ? was : wish === 'weiss' ? 'rot' : 'weiss';
  return s;
}
function colors(stock, rand, kind) {
  const s = { boden: 'gruen', fenster: 'weiss', kamin: 'dunkelgrau', blume0: 'rot', blume1: 'gelb', glas: 'hellblau', reifen: 'schwarz', licht: 'gelb', bremse: 'rot', gelaender: 'weiss', rumpf: 'braun', deck: 'beige', mast: 'dunkelbraun', segel: 'weiss', auge: 'schwarz', felge: 'hellgrau', ...LOOKS[(rand() * LOOKS.length) | 0], ...(KIND_LOOKS[kind] && KIND_LOOKS[kind][(rand() * KIND_LOOKS[kind].length) | 0]) };
  if (PAINT[kind]) {
    const have = {}; for (const P of PARTS) if (P.gen === 'box') for (const [c, k] of Object.entries(stock[P.id] ?? {})) have[c] = (have[c] ?? 0) + k * P.w * P.d * P.h;
    const lead = MAIN[kind] ?? 'wand', most = Math.max(1, ...PAINT[kind].map((p) => have[p[lead]] ?? 0));
    return Object.assign(s, PAINT[kind].map((p) => [p, ((have[p[lead]] ?? 0) / most + 0.15) * (0.3 + rand())]).sort((a, b) => b[1] - a[1])[0][0]);
  }
  // Hauptfarben danach wählen, wovon wirklich viel da ist.
  const many = (test) => { const n = {}; for (const P of PARTS) if (test(P)) for (const [c, k] of Object.entries(stock[P.id] ?? {})) if (c !== ANY && !isClear(c)) n[c] = (n[c] ?? 0) + k * P.w * P.d; return Object.entries(n).sort((a, b) => b[1] * (0.6 + rand() * 0.4) - a[1] * (0.6 + rand() * 0.4)); };
  const w = many((P) => P.gen === 'box' && P.h === 3)[0], d = many((P) => P.gen === 'slope').find(([c]) => c !== w?.[0]);
  if (w?.[1] >= 24) s.wand = w[0];
  if (d?.[1] >= 12) s.dach = d[0];
  if (kind === 'auto' && s.dach === s.wand) s.dach = 'weiss';
  return s;
}

/** Zum Nachsehen beim Testen: bekommt den Grund, warum ein Versuch scheitert. */
let trace = null;
export const setTrace = (f) => (trace = f);
// Diese Modelle werden gespiegelt, damit Bug und Kopf auf dem Bild nach vorn zeigen.
const FLIP = new Set(['schiff', 'dino']);
/** Ein Versuch, in Häppchen. null, wenn es mit diesem Zufall nicht klappt. */
function* tryOnce({ kind, size: n, stock, free, seed, color, style, idea, special }) {
  // free: true nimmt jede Farbe, 'few' eigene Steine und kauft nur das Nötigste dazu.
  // Haus, Turm, Auto und Totem dürfen bunt sein und kommen schon so mit fast nur eigenen Steinen aus.
  const few = free === 'few' && (isBig(kind) || kind in FIGURES); free = free === 'few' ? !few : free;
  const rand = rng(seed), s = new Site(stock, look(stock, rand, kind, color), !!free, rand); s.few = few; s.style = style; s.seed = seed; s.idea = idea; s.special = special; s.even = !!idea && seed % 4 !== 3; // jeder vierte Versuch ohne Schrägen, falls sie nicht halten
  s.pure = kind in FIGURES; // bei kleinen Formen zählt die Farbe mehr als große Steine
  s.big = isBig(kind); s.flip = FLIP.has(kind);
  // Klein gibt es manches von Hand entworfen. Fehlen dafür Steine, springt die freie Form ein.
  let hand = kind in HAND && n <= (UPTO[kind] ?? 0) && !style; if (hand) { const no = build(s, kind, rand, apart); if (no) { trace?.(no, s); s.undo(0); hand = false; } }
  const run = hand ? null : PLANS[kind](s, n, rand);
  const why = run?.next ? yield* run : run;
  if (why) { trace?.(why, s); return null; }
  yield;
  if (!hand && !s.spotted) yield* finish(s, kind); // Bögen würden Tupfen zudecken
  yield;
  if (special) { adorn(s, kind, n, special); yield; }
  // Was am Ende nicht am großen Ganzen hängt, bleibt weg, wenn es nur Zierde ist.
  const g = isBig(kind) ? s.groups() : null, count = {};
  if (g) for (const i of g) count[i] = (count[i] ?? 0) + 1;
  const main = g && +Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  if (g && count[main] < g.length * (s.idea ? 0.75 : 0.9)) { trace?.('lose ' + Object.values(count).sort((a, b) => b - a).slice(0, 4), s); return null; }
  const pieces = s.pieces.map((a, i) => [a, i]).filter(([, i]) => !g || g[i] === main).sort(([a, i], [b, j]) => level(a) - level(b) || i - j).map(([{ o, ...a }]) => (FLIP.has(kind) ? { ...a, x: -a.x - size(a.p, a.r)[0], r: mirrored(a.p, a.r) } : a));
  const bad = check(pieces, free || few ? null : stock, special === 'all');
  if (special === 'mine' && missing(pieces, stock).some((m) => PART[m.p].extra)) return null;
  if (bad.length) { trace?.(bad, s); return null; }
  // Wie weit die Farben im Schnitt vom Wunsch weg sind, nach Fläche.
  let off = 0, area = 0; if (s.pure) for (const a of s.pieces) if (s.scheme[a.o]) { const k = PART[a.p].w * PART[a.p].d * Math.min(3, PART[a.p].h); const d = apart(a.c, s.scheme[a.o]); off += k * (d + (s.idea && d > 0.03 ? 0.25 : 0)); area += k; /* jede falsche Farbe fällt auf */ }
  return { kind, size: n, seed, pieces, ...(few && { buy: missing(pieces, stock).reduce((a, m) => a + (PART[m.p].extra ? 0 : m.n), 0) }), ...(s.pure && { off: off / (area || 1) + (s.bare ? 1 : 0) + (s.idea ? 1 - count[main] / g.length + [0, 0.02, 0.05, 0.14][(s.less ?? 0) / (n + 1)] : 0) }), ...(s.kept && { kept: (s.kept * count[main]) / g.length }) };
}
export function attempt(req) { const g = tryOnce(req); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** Bis zu want verschiedene Entwürfe. Gibt zwischendurch die Bedienung frei. */
export async function generate(req, { ms = 2500, want = 3, stop = () => false } = {}) {
  // Bei freien Formen mehr Entwürfe machen und die farblich besten nehmen.
  const out = [], end = performance.now() + ms, soon = performance.now() + 4000, few = req.free === 'few', pool = few ? (isBig(req.kind) ? want : 24) : want > 1 && req.kind in FIGURES ? want * (req.idea && !req.free ? 10 : 5) : want;
  let run = null, seed = req.seed ?? (Math.random() * 2 ** 31) | 0;
  while (out.length < pool && performance.now() < (out.length < want ? end : Math.min(end, soon)) && !stop()) {
    const until = performance.now() + 25;
    while (performance.now() < until && out.length < pool) { run ??= tryOnce({ ...req, seed: seed++ }); const r = run.next(); if (r.done) { run = null; if (r.value) out.push(r.value); } }
    await new Promise((r) => setTimeout(r));
  }
  // Beim Dazukaufen zählt zuerst, wie wenig gekauft werden muss.
  const rate = (m) => (few ? (m.buy ?? missing(m.pieces, req.stock).reduce((a, l) => a + l.n, 0)) / m.pieces.length : 0) + (m.off ?? 0);
  return out.sort((a, b) => rate(a) - rate(b)).slice(0, want).map(({ off, buy, ...m }) => (m.kind === 'idee' ? { ...m, off } : m));
}

/* ---------- Anleitung ---------- */
/** Teilt in Schritte auf: Lage für Lage, Nachbarn zusammen. */
export function steps(pieces, most = 6) {
  const out = [], rows = new Map();
  pieces.forEach((a, i) => { const l = level(a); if (!rows.has(l)) rows.set(l, []); rows.get(l).push(i); });
  for (const [, row] of [...rows].sort((a, b) => a[0] - b[0])) {
    const mid = (i) => { const a = pieces[i], [w, d] = size(a.p, a.r); return [a.x + w / 2, a.z + d / 2]; };
    const todo = [...row].sort((a, b) => mid(a)[1] - mid(b)[1] || mid(a)[0] - mid(b)[0]), order = [todo.shift()];
    while (todo.length) { const [x, z] = mid(order.at(-1)); todo.sort((a, b) => Math.hypot(mid(a)[0] - x, mid(a)[1] - z) - Math.hypot(mid(b)[0] - x, mid(b)[1] - z)); order.push(todo.shift()); }
    const parts = Math.ceil(order.length / most);
    for (let i = 0; i < parts; i++) out.push(order.slice(Math.round((i * order.length) / parts), Math.round(((i + 1) * order.length) / parts)));
  }
  return out;
}

/* ---------- „Hab ich nicht“ ---------- */
const JOINT = /^(hingebase|hingetop|turnbase|turntop)$/;
/** Was ohne dieses Teil keinen Halt mehr hat: Angestecktes und die andere Gelenkhälfte. */
function partners(pieces, gone) {
  const out = [], own = new Set(plugs(gone).concat(JOINT.test(PART[gone.p].shape) ? sockets(gone) : []));
  for (const a of pieces) if (a !== gone && (a.side || JOINT.test(PART[a.p].shape)) && [...sockets(a), ...(/base$/.test(PART[a.p].shape) ? [joint(a, a.y + PART[a.p].h)] : [])].some((k) => own.has(k))) { out.push(a); if (a.side) for (const b of pieces) if (b.side && b !== a && sockets(b).some((k) => plugs(a).includes(k))) out.push(b); }
  return out;
}
/** Nimmt Figuren und Gegenstände mit weg, die sonst in der Luft hingen. */
function shed(list) {
  for (;;) { const stud = new Set(list.flatMap(plugs)), next = list.filter((a) => !PART[a.p].deco || a.y <= 0 || sockets(a).some((k) => stud.has(k))); if (next.length === list.length) return list; list = next; }
}
/** Ersetzt ein Teil durch eine andere Farbe oder mehrere kleinere Teile.
 *  Der Bestand muss schon berichtigt sein. null, wenn nichts passt. */
export function replace(pieces, index, stock) {
  const gone = pieces[index], P = PART[gone.p], rest = pieces.filter((_, i) => i !== index);
  const s = new Site(stock, { x: gone.c }, false, rng(7));
  for (const a of rest) s.add(a);
  const n = s.pieces.length, ok = () => {
    const neu = s.pieces.slice(n), all = [...pieces.slice(0, index), ...neu, ...pieces.slice(index + 1)];
    // Teile auf gleicher Stelle, aber höherer Lage kommen später dran.
    const sorted = all.map((a, i) => [a, i]).sort(([a, i], [b, j]) => level(a) - level(b) || i - j).map(([a]) => a);
    for (const a of neu) delete a.o; // die alten Teile bleiben dieselben Objekte, daran hängt die Anleitung
    return check(sorted).length || neu.some((a) => missing(sorted, stock).some((m) => m.p === a.p && m.c === stockColor(a))) ? null : { pieces: sorted, added: neu };
  };
  const same = s.color(gone.p, 'x');
  if (same) { const { any, ...b } = gone; s.add({ ...b, c: same.c, ...(same.any && { any: true }) }); const r = ok(); if (r) return r; s.undo(n); }
  // Zierteile, auf denen nichts sitzt, dürfen notfalls fehlen.
  const loose = [gone, ...partners(pieces, gone)], others = shed(pieces.filter((a) => !loose.includes(a)));
  const skip = () => (check(others).length ? null : { pieces: others, added: [] });
  if (P.deco) return skip();
  // Ein Gelenk ohne seine andere Hälfte hilft nicht: beide raus, dafür ein Stein oder Platten.
  if (JOINT.test(P.shape)) {
    const t = new Site(stock, { x: gone.c }, false, rng(7)), m = others.length, base = loose.reduce((a, b) => (b.y < a.y ? b : a)), [w, d] = size(base.p, base.r), c = rect(base.x, base.z, w, d, { role: 'x' });
    for (const a of others) t.add(a);
    if (loose.length === 2 && (PART[base.p].h === 2 ? t.layer(base.y, c, { nodes: 200 }) : t.fill(base.y, 1, c, { nodes: 200 }) && t.fill(base.y + 1, 1, c, { nodes: 200 }))) {
      const neu = t.pieces.slice(m), all = t.pieces.map((a, i) => [a, i]).sort(([a, i], [b, j]) => level(a) - level(b) || i - j).map(([a]) => a); for (const a of neu) delete a.o;
      if (!check(all).length) return { pieces: all, added: neu };
    }
    return skip();
  }
  if (gone.side || (P.h !== 1 && P.h !== 3)) return skip();
  const [w, d] = size(gone.p, gone.r), c = rect(gone.x, gone.z, w, d, { role: 'x', ...(P.gen === 'slope' && { dir: gone.r }) });
  const tries = [{}, { noSlope: true }];
  if (['3941', 'pin22', 'round22hole', '4032'].includes(gone.p)) tries.unshift({ alt: true });
  for (const o of tries) for (let i = 0; i < 12; i++) {
    const opt = { ...o, not: gone.p, nodes: 200 };
    if (P.h === 3 ? s.layer(gone.y, c, opt) : s.fill(gone.y, 1, c, opt)) { const r = ok(); if (r) return r; }
    s.undo(n);
  }
  return skip();
}
