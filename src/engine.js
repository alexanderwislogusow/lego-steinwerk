// Entwirft Modelle aus einem Teilevorrat. Reine Rechnung ohne Anzeige, läuft
// auch in Node. Lage eines Teils: x, z in Noppen, y in Platten, r in
// Vierteldrehungen. Bei Schrägen zeigt die tiefe Seite nach: 0 -z, 1 +x, 2 +z, 3 -x.
import { PARTS, PART, ANY, isClear } from './catalog.js';

export const size = (p, r) => (r % 2 ? [PART[p].d, PART[p].w] : [PART[p].w, PART[p].d]);
const k2 = (y, x, z) => `${y}:${x}:${z}`;
/** Noppen oben, als Mittelpunkte in halben Noppen. */
export function studs(a) {
  const P = PART[a.p], [w, d] = size(a.p, a.r), out = [];
  if (P.shape === 'jumper') return [[a.x * 2 + w, a.z * 2 + d]];
  if (!['box', 'round', 'roundhole', 'pinbrick', 'slope', 'window', 'axle', 'cone'].includes(P.shape)) return out;
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    if (P.shape === 'slope' && [j === 0, i === w - 1, j === d - 1, i === 0][a.r]) continue;
    out.push([(a.x + i) * 2 + 1, (a.z + j) * 2 + 1]);
  }
  return out;
}
export function feet(a) {
  const [w, d] = size(a.p, a.r), out = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) out.push([(a.x + i) * 2 + 1, (a.z + j) * 2 + 1]);
  return out;
}
/** Wofür ein Teil im Bestand abgezogen wird. */
export const stockColor = (a) => (a.any ? ANY : a.c);

function rng(seed) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

const GEN = { 1: PARTS.filter((p) => p.gen && p.gen !== 'extra' && p.h === 1), 3: PARTS.filter((p) => p.gen && p.gen !== 'extra' && p.h === 3) };

/** Eine Baustelle: schon gesetzte Teile, Noppen und verbrauchter Vorrat. */
class Site {
  constructor(stock, scheme, free, rand) { Object.assign(this, { stock, scheme, free, rand, pieces: [], stud: new Map(), used: new Map() }); }
  left(p, c) { return (this.stock[p]?.[c] ?? 0) - (this.used.get(p + '|' + c) ?? 0); }
  /** Beste Farbe für ein Teil: gewünschte, dann ungezählte, dann irgendeine. */
  color(p, role) {
    const want = this.scheme[role] ?? 'weiss';
    if (this.left(p, want) > 0) return { c: want, q: 3 };
    if (this.left(p, ANY) > 0) return { c: want, any: true, q: 2.5 };
    let best = null, most = 0;
    for (const c in this.stock[p] ?? {}) { const n = this.left(p, c); if (c !== ANY && n > 0 && n + this.rand() - (isClear(c) ? 0.5 : 0) > most) { most = n + this.rand(); best = c; } }
    if (best) return { c: best, q: 0 };
    // Einkaufsvorschläge sollen gängige Teile sein, keine Riesenplatten.
    return this.free ? { c: want, q: PART[p].w * PART[p].d > 16 ? -14 : -6, missing: true } : null;
  }
  add(a) {
    const i = this.pieces.push(a) - 1, top = a.y + PART[a.p].h, u = a.p + '|' + stockColor(a);
    for (const [x, z] of studs(a)) this.stud.set(k2(top, x, z), i);
    this.used.set(u, (this.used.get(u) ?? 0) + 1);
  }
  undo(n) {
    while (this.pieces.length > n) {
      const a = this.pieces.pop(), u = a.p + '|' + stockColor(a);
      for (const [x, z] of studs(a)) this.stud.delete(k2(a.y + PART[a.p].h, x, z));
      this.used.set(u, this.used.get(u) - 1);
    }
  }
  held(a) { const s = []; for (const [x, z] of feet(a)) { const i = this.stud.get(k2(a.y, x, z)); if (i !== undefined) s.push(i); } return s; }
  /** Setzt ein einzelnes besonderes Teil, wenn es da ist und hält. */
  extra(ids, x, y, z, role, r = 0) {
    for (const p of ids) {
      if (!Object.values(this.stock[p] ?? {}).length) continue;
      const c = this.color(p, role);
      if (!c || c.missing) continue;
      const a = { p, c: c.c, x, y, z, r, ...(c.any && { any: true }) };
      if (y > 0 && !this.held(a).length) continue;
      this.add(a); return true;
    }
    return false;
  }
  /** Füllt Felder einer Lage lückenlos. cells: Map "x,z" -> { role, dir? } */
  fill(y, h, cells, opt = {}) {
    const start = this.pieces.length, open = new Map(cells);
    let nodes = opt.nodes ?? 500;
    const near = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => open.has(`${x + a},${z + b}`)).length;
    const step = () => {
      if (!open.size) return true;
      if (nodes-- <= 0) return false;
      let pick, few = 9;
      for (const k of open.keys()) { const [x, z] = k.split(',').map(Number), n = near(x, z); if (n < few) { few = n; pick = [x, z]; if (!n) break; } }
      const [cx, cz] = pick, first = open.get(`${cx},${cz}`), opts = [];
      for (const P of GEN[h]) {
        if (P.id === opt.not || (P.rare && !this.stock[P.id]) || (P.gen === 'alt' && !opt.alt) || (P.gen === 'slope' && (first.dir === undefined || opt.noSlope))) continue;
        if (!this.free && !this.stock[P.id]) continue;
        const turns = P.gen === 'slope' ? [first.dir] : P.w === P.d ? [0] : [0, 1];
        let col;
        for (const r of turns) {
          const [w, d] = size(P.id, r);
          for (let x = cx - w + 1; x <= cx; x++) cand: for (let z = cz - d + 1; z <= cz; z++) {
            for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const o = open.get(`${x + i},${z + j}`); if (!o || o.role !== first.role || (P.gen === 'slope' && o.dir !== first.dir)) continue cand; }
            if (P.gen === 'slope') { // muss die ganze Tiefe der Schräge treffen
              const [ex, ez] = [[x, z - 1], [x + w, z], [x, z + d], [x - 1, z]][r];
              if (cells.has(`${ex},${ez}`)) continue;
            }
            const a = { p: P.id, x, y, z, r }, on = y ? this.held(a) : [];
            if (y && on.length < Math.ceil((w * d) / 4)) continue;
            if (opt.touch && !feet(a).some(([fx, fz]) => opt.touch.has(`${(fx - 1) / 2},${(fz - 1) / 2}`))) continue;
            col ??= this.color(P.id, first.role) ?? false;
            if (!col) break cand;
            a.c = col.c; if (col.any) a.any = true;
            const joins = new Set(on).size - 1;
            opts.push([w * d * (opt.small ? 0.1 : 0.9) + joins * 1.7 + col.q + (P.gen === 'slope' ? 9 : P.gen === 'alt' ? 4 : 0) + this.rand() * 2.5, a]);
          }
        }
      }
      opts.sort((a, b) => b[0] - a[0]);
      for (const [, a] of opts.slice(0, 5)) {
        const n = this.pieces.length, [w, d] = size(a.p, a.r), took = [];
        this.add(a);
        for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const k = `${a.x + i},${a.z + j}`; took.push([k, open.get(k)]); open.delete(k); }
        if (step()) return true;
        this.undo(n); for (const [k, v] of took) open.set(k, v);
        if (nodes <= 0) return false;
      }
      return false;
    };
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
    if (rand() < 0.75 && s.fill(0, 1, rect(0, -2, W, D + 2, { role: 'boden' }), { touch: body, nodes: 250 })) y = 1;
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
    if (base) for (let x = 0; x < W; x++) if (x !== door && x !== door + 1 && rand() < 0.6) s.extra(['6141', '3024'], x, 1, -2 + ((rand() * 2) | 0), 'blume' + (x % 2));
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
    let y = 0;
    if (s.left('axle', ANY) + Object.keys(s.stock.axle ?? {}).reduce((a, c) => a + (c === ANY ? 0 : s.left('axle', c)), 0) >= 2 || s.free) {
      for (const x of [1, L - 3]) { const c = s.color('axle', 'reifen'); s.add({ p: 'axle', c: c.c, x, y: 0, z: 1, r: 0, ...(c.any && { any: true }) }); }
      y = 1;
    }
    for (let i = 0; i < 2; i++, y++) if (!s.fill(y, 1, rect(0, 1, L, 2, { role: 'unten' }))) return 'boden';
    for (let i = 0; i <= (n === 2 ? 1 : 0); i++, y += 3) if (!s.layer(y, rect(0, 0, L, 4, { role: 'wand' }))) return 'wand';
    for (const z of [0, 3]) { s.extra(['6141', '3024'], 0, y, z, 'licht'); s.extra(['6141', '3024'], L - 1, y, z, 'bremse'); }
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
    while (done < want) {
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
export const KINDS = Object.keys(PLANS);

/* ---------- Prüfung, unabhängig vom Entwerfen ---------- */
/** Liefert eine Liste von Fehlern. Leer heißt: baubar und stabil verbunden. */
export function check(pieces, stock = null) {
  const bad = [], stud = new Map(), group = pieces.map((_, i) => i), use = {};
  const find = (i) => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
  const room = (a) => { const [w, d] = size(a.p, a.r); return [a.x, a.x + w, a.y, a.y + PART[a.p].h, a.z, a.z + d]; };
  const rooms = pieces.map(room);
  pieces.forEach((a, i) => { for (const [x, z] of studs(a)) stud.set(k2(a.y + PART[a.p].h, x, z), i); });
  pieces.forEach((a, i) => {
    const R = rooms[i];
    for (let j = 0; j < i; j++) { const Q = rooms[j]; if (R[0] < Q[1] && Q[0] < R[1] && R[2] < Q[3] && Q[2] < R[3] && R[4] < Q[5] && Q[4] < R[5]) bad.push(`Teil ${i} steckt in Teil ${j}`); }
    let on = 0;
    for (const [x, z] of feet(a)) { const j = stud.get(k2(a.y, x, z)); if (j === undefined) continue; if (j > i) bad.push(`Teil ${i} kommt vor seiner Stütze`); group[find(i)] = find(j); on++; }
    if (a.y > 0 && !on) bad.push(`Teil ${i} schwebt`);
    if (stock) { const k = a.p + '|' + stockColor(a); use[k] = (use[k] ?? 0) + 1; if (use[k] > (stock[a.p]?.[stockColor(a)] ?? 0)) bad.push(`zu wenig ${k}`); }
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
function look(stock, rand, kind) {
  const s = { boden: 'gruen', fenster: 'weiss', kamin: 'dunkelgrau', blume0: 'rot', blume1: 'gelb', glas: 'hellblau', reifen: 'schwarz', licht: 'gelb', bremse: 'rot', ...LOOKS[(rand() * LOOKS.length) | 0] };
  // Hauptfarben danach wählen, wovon wirklich viel da ist.
  const many = (test) => { const n = {}; for (const P of PARTS) if (test(P)) for (const [c, k] of Object.entries(stock[P.id] ?? {})) if (c !== ANY && !isClear(c)) n[c] = (n[c] ?? 0) + k * P.w * P.d; return Object.entries(n).sort((a, b) => b[1] * (0.6 + rand() * 0.4) - a[1] * (0.6 + rand() * 0.4)); };
  const w = many((P) => P.gen === 'box' && P.h === 3)[0], d = many((P) => P.gen === 'slope').find(([c]) => c !== w?.[0]);
  if (w?.[1] >= 24) s.wand = w[0];
  if (d?.[1] >= 12) s.dach = d[0];
  if (kind === 'auto' && s.dach === s.wand) s.dach = 'weiss';
  return s;
}

/** Ein Versuch. null, wenn es mit diesem Zufall nicht klappt. */
export function attempt({ kind, size: n, stock, free, seed }) {
  const rand = rng(seed), s = new Site(stock, look(stock, rand, kind), !!free, rand);
  if (PLANS[kind](s, n, rand)) return null;
  const pieces = s.pieces.map((a, i) => [a, i]).sort(([a, i], [b, j]) => a.y - b.y || i - j).map(([a]) => a);
  return check(pieces, free ? null : stock).length ? null : { kind, size: n, seed, pieces };
}
/** Bis zu want verschiedene Entwürfe. Gibt zwischendurch die Bedienung frei. */
export async function generate(req, { ms = 2500, want = 3, stop = () => false } = {}) {
  const out = [], end = performance.now() + ms;
  let seed = req.seed ?? (Math.random() * 2 ** 31) | 0;
  while (out.length < want && performance.now() < end && !stop()) {
    const until = performance.now() + 25;
    while (performance.now() < until && out.length < want) { const m = attempt({ ...req, seed: seed++ }); if (m) out.push(m); }
    await new Promise((r) => setTimeout(r));
  }
  return out;
}

/* ---------- Anleitung ---------- */
/** Teilt in Schritte auf: Lage für Lage, Nachbarn zusammen. */
export function steps(pieces, most = 6) {
  const out = [], rows = new Map();
  pieces.forEach((a, i) => { if (!rows.has(a.y)) rows.set(a.y, []); rows.get(a.y).push(i); });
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
/** Ersetzt ein Teil durch eine andere Farbe oder mehrere kleinere Teile.
 *  Der Bestand muss schon berichtigt sein. null, wenn nichts passt. */
export function replace(pieces, index, stock) {
  const gone = pieces[index], P = PART[gone.p], rest = pieces.filter((_, i) => i !== index);
  const s = new Site(stock, { x: gone.c }, false, rng(7));
  for (const a of rest) s.add(a);
  const n = s.pieces.length, ok = () => {
    const neu = s.pieces.slice(n), all = [...pieces.slice(0, index), ...neu, ...pieces.slice(index + 1)];
    // Teile auf gleicher Stelle, aber höherer Lage kommen später dran.
    const sorted = all.map((a, i) => [a, i]).sort(([a, i], [b, j]) => a.y - b.y || i - j).map(([a]) => a);
    return check(sorted).length || neu.some((a) => missing(sorted, stock).some((m) => m.p === a.p && m.c === stockColor(a))) ? null : { pieces: sorted, added: neu };
  };
  const same = s.color(gone.p, 'x');
  if (same) { const { any, ...b } = gone; s.add({ ...b, c: same.c, ...(same.any && { any: true }) }); const r = ok(); if (r) return r; s.undo(n); }
  if (P.h !== 1 && P.h !== 3) return null;
  const [w, d] = size(gone.p, gone.r), c = rect(gone.x, gone.z, w, d, { role: 'x', ...(P.gen === 'slope' && { dir: gone.r }) });
  const tries = [{}, { noSlope: true }];
  if (['3941', 'pin22', 'round22hole', '4032'].includes(gone.p)) tries.unshift({ alt: true });
  for (const o of tries) for (let i = 0; i < 12; i++) {
    const opt = { ...o, not: gone.p, nodes: 200 };
    if (P.h === 3 ? s.layer(gone.y, c, opt) : s.fill(gone.y, 1, c, opt)) { const r = ok(); if (r) return r; }
    s.undo(n);
  }
  return null;
}
