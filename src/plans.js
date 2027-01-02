// Große Baupläne. Jeder Plan beschreibt Lagen aus Feldern, der Baukern in
// engine.js legt daraus echte Steine. h: 3 = Steinlage, 1 = Plattenlage.
import { size, feet, solid } from './engine.js';
import { PART } from './catalog.js';
const key = (x, z) => `${x},${z}`;
const xz = (k) => k.split(',').map(Number);
export const rect = (x0, z0, w, d, v, m = new Map()) => { for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) m.set(key(x, z), v); return m; };
export const frame = (x0, z0, w, d, v, m = new Map(), t = 1) => { for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) if (x < x0 + t || z < z0 + t || x >= x0 + w - t || z >= z0 + d - t) m.set(key(x, z), v); return m; };
const cut = (m, x0, z0, w, d) => { for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) m.delete(key(x, z)); return m; };
const R = (role) => ({ role });
/** Nur der Rand eines beliebigen Grundrisses, t Felder dick. */
const shell = (m, t) => { let inner = new Map(m); for (let i = 0; i < t; i++) { const n = new Map(); for (const [k, v] of inner) { const [x, z] = xz(k); if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => inner.has(key(x + a, z + b)))) n.set(k, v); } inner = n; } return new Map([...m].filter(([k]) => !inner.has(k))); };

/** Lässt weg, was zu weit über die Lage darunter hinausragt. */
function reachable(s, y, cells, reach) {
  if (!y) return cells;
  let edge = [...cells.keys()].filter((k) => { const [x, z] = xz(k); return s.stud.has(`${y}:${2 * x + 1}:${2 * z + 1}`); });
  const ok = new Set(edge);
  for (let i = 0; i < reach; i++) { const next = []; for (const k of edge) { const [x, z] = xz(k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = key(x + a, z + b); if (cells.has(n) && !ok.has(n)) { ok.add(n); next.push(n); } } } edge = next; }
  return new Map([...cells].filter(([k]) => ok.has(k)));
}
/** Legt eine Lage und gibt die neue Höhe zurück, 0 heißt gescheitert.
 *  must: Die Fläche soll geschlossen sein. Fehlen Platten, werden es Steine. */
export function* put(s, y, h, cells, must = false) {
  for (const [reach, loss] of must ? [[2, 0], [2, 0], [2, 0]] : [[2, 0.05], [2, 0.12], [2, 0.4], [1, 0.4], [0, 0.4]]) {
    yield;
    const c = reachable(s, y, cells, reach), gone = cells.size - c.size, spare = Math.ceil(cells.size * 0.04);
    if (!c.size) return must ? 0 : y + h;
    if (must && gone > spare) return 0;
    const opt = { join: true, mix: true, drop: must ? spare - gone : Math.ceil(c.size * loss), nodes: 200 + c.size * 2 };
    for (const k of h === 3 || s.idea ? [h] : [1, 3]) { if (s.fill(y, k, c, opt)) return y + k; yield; }
  }
  return 0;
}
/** Platten wachsen Lage für Lage aufeinander zu, bis die Fläche zu ist, dann noch extra geschlossene. */
function* close(s, y, cells, more = 1) {
  for (let i = 0, full = 0; full < more; i++) { const done = reachable(s, y, cells, 2).size >= cells.size * 0.97; if (i > 6 || !(y = yield* put(s, y, 1, cells, done))) return 0; if (done) full++; }
  return y;
}
const count = (s, p) => (s.free ? 99 : Object.keys(s.stock[p] ?? {}).reduce((n, c) => n + s.left(p, c), 0));
/** Setzt ein besonderes Teil fest in eine Lage und nimmt seine Felder heraus. */
export function fix(s, c, ids, x, y, z, role, r = 0, buy = false) {
  const [w, d] = size(ids[0], r), ks = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const k = key(x + i, z + j); if (c.has(k)) ks.push(k); }
  if (ks.length && feet({ p: ids[0], x, y, z, r }).every(([a, b]) => c.has(key((a - 1) / 2, (b - 1) / 2)) && (!y || s.stud.has(`${y}:${a}:${b}`))) && s.extra(ids, x, y, z, role, r, buy)) { ks.forEach((k) => c.delete(k)); return true; }
  return false;
}
/** Echte Räder unter ein Fahrzeug. places: x der Achsen, W: Breite. Gibt zurück, wie viele
 *  Platten hoch der schmale Unterboden sein muss, damit die Reifen frei laufen. 0: keine Räder. */
export function gear(s, places, W) {
  const n = places.length, has = (p, k) => count(s, p) >= k, set = (hold, w, t) => (s.stock[hold] || s.free) && has(hold, n) && (!w || has(w, 2 * n)) && has(t, 2 * n), ways = [];
  for (const [w, t] of [['wheelS', 'tyreM'], ['wheelR', 'tyreR'], ['wheelE', 'tyreE']]) {
    if (s.free && w !== 'wheelS') continue;
    if (set('2926', w, t)) ways.push({ hold: '2926', ids: [w, t], d: 4, lift: W > 4 ? 3 : 2 });
    if (W === 4 && set('4600', w, t)) ways.push({ hold: '4600', ids: [w, t], d: 2, lift: w === 'wheelE' ? 2 : 3 });
  }
  if (W === 4 && has('axle', n)) ways.push({ hold: 'axle', ids: s.stock.tyreS && has('tyreS', 2 * n) ? ['tyreS'] : [], d: 2, lift: 2 });
  if (!ways.length) return 0;
  const { hold, ids, d, lift } = ways[(s.rand() * ways.length) | 0];
  places.forEach((x, i) => { const c = s.color(hold, 'reifen'); s.mount(s.add({ p: hold, c: c.c, x: d === 4 && i ? x + 1 : x, y: 0, z: (W - d) / 2, r: 0, ...(c.any && { any: true }) }), ids, 'felge'); });
  return lift;
}
/** Kamerawagen, Reisemobil, Brummel und Knubbel auf echten Rädern, wenn die Vorlage nicht geht. Front bei x = 0.
 *  Gibt true zurück, wenn es geklappt hat. Ohne passende Räder bleibt alles unberührt. */
export function* wagen(s, n, kind) {
  for (const W of n ? [6, 4] : [4]) {
    const L = [10, W === 6 ? 16 : 14, 20][n], lift = gear(s, [1, L - 3], W), high = !lift && W === 4 && pins(s, [1, L - 3]); if (!lift && !high) continue;
    if (yield* kasten(s, n, kind, L, W, high ? 3 : 1, high ? 3 : 1 + lift)) return true;
    s.undo(0); s.bare = true; // Räder wären da: Die Form mit Rädern aus Steinen kommt nur zum Zug, wenn sonst nichts geht
  }
  return false;
}
/** Große Räder an Steinen mit Pin. Sie laufen neben dem Wagen. */
function pins(s, places) {
  const tyre = ['tyreN', 'tyreL'].find((t) => count(s, t) >= 4); if (!tyre || count(s, 'pin22') < 4 || count(s, 'wheelM') < 4) return false;
  for (const x of places) for (const [z, r] of [[0, 0], [2, 2]]) { const c = s.color('pin22', 'dach'); s.mount(s.add({ p: 'pin22', c: c.c, x, y: 0, z, r, ...(c.any && { any: true }) }), ['wheelM', tyre], 'felge'); }
  return true;
}
function* kasten(s, n, kind, L, W, y, low) {
  const film = kind === 'kamerawagen', H = [3, 4, 5][n], C = L - H, e = W - 1, U = R(kind === 'reisemobil' ? 'unten' : 'dach'), wall = R('wand'), top = R(kind === 'reisemobil' ? 'rand' : 'wand'), out = film || kind === 'knubbel' ? 0 : 1;
  const both = (c, x, w, role) => { for (const z of [0, e]) rect(x, z, w, 1, R(role), c); return c; };
  while (y < low) if (!(y = yield* close(s, y, rect(0, 1, L, W - 2, U), 1))) return false;
  if (!(y = yield* close(s, y, rect(0, 0, L, W, U), 1))) return false;
  // Unten: Lampen vorn und hinten. Darauf die Haube und der Kasten bis zu den Fenstern
  const a = frame(0, 0, L, W, wall); both(a, 0, 1, 'licht'); both(a, L - 1, 1, 'bremse'); if (film) both(a, H + 3, 1, 'dach');
  if (!(y = yield* put(s, y, 3, a))) return false;
  const b = rect(0, 0, H, W, wall, frame(H, 0, C, W, wall)); if (film) { both(b, H + 3, 1, 'dach'); both(b, L - 1, 1, 'dach'); }
  if (!(y = yield* put(s, y, 3, b))) return false;
  for (let i = 0; i < (n ? 2 : 1); i++) {
    const c = frame(H, 0, C, W, film ? wall : top); both(c, H, 3, 'glas'); rect(H, 0, 1, W, R('glas'), c);
    if (film) { both(c, H + 3, 1, 'dach'); both(c, L - 1, 1, 'dach'); if (!i) for (let z = 0; z < W; z++) c.set(key(H, z), R((W === 4 ? [1, 0, 0, 1] : [1, 0, 1, 1, 0, 1])[z] ? 'rand' : 'dach')); } // weiße Augen, schwarze Pupillen
    else if (n) both(c, H + 5, 2, 'glas');
    if (!(y = yield* put(s, y, 3, c))) return false;
  }
  if (kind === 'reisemobil' && !(y = yield* put(s, y, 1, frame(H, 0, C, W, R('koffer'))))) return false;
  const d = frame(H - out, 0, C + out, W, top, new Map(), out ? 2 : 1); if (!(y = yield* put(s, y, 3, d))) return false;
  if (!(y = yield* close(s, y, rect(H - out, 0, C + out, W, R('dach' in s.scheme && kind !== 'reisemobil' ? 'dach' : 'rand')), 1))) return false;
  const m = W / 2 - 1;
  if (film) { // Kamera mit Lampen, dahinter das Gitter
    for (const z of [0, e]) s.extra(['98138', '6141'], H, y, z, 'licht');
    for (let x = H + 4; x + 1 < L; x += 2) for (const z of [m, m + 1]) s.extra(['2412'], x, y, z, 'gitter');
    let t = yield* put(s, y, 3, rect(H + 1, m, 2, 2, R('dach'))); if (t && n) t = yield* put(s, t, 3, rect(H, m, 3, 2, R('dach'))); if (t) s.extra(['85984'], H + 1, t, m, 'dach');
  } else if (kind === 'reisemobil') yield* put(s, y, 3, rect(H + 2, m, 2, 2, R('koffer'), rect(L - 3, m, 2, 2, R('rand'))));
  else { // zwei Augen auf dem Dach
    const c = rect(H - out, 0, 2, W, wall); for (let z = 0; z < W; z++) c.set(key(H - out, z), R((W === 4 ? [1, 0, 0, 1] : [1, 0, 1, 1, 0, 1])[z] ? 'rand' : 'auge'));
    if (kind === 'brummel') { rect(H + 3, m, 2, 2, R('kiste'), c); if (L - H > 8) rect(L - 3, m, 2, 2, R('koffer'), c); }
    if (!(yield* put(s, y, 3, c))) return false; yield* put(s, y + 3, 1, rect(H - out, 0, 2, W, wall));
  }
  return true;
}
/** Steiles Satteldach über einem 4x4-Turm. */
function* steep(s, y, x, z) {
  for (let i = 0; i < 4; i++) if (!s.extra(['60481'], x + i, y, z, 'dach', 0, true) || !s.extra(['60481'], x + i, y, z + 2, 'dach', 2, true)) return 0;
  if (!(y = yield* put(s, y + 6, 3, rect(x, z + 1, 4, 2, R('dach'))))) return 0;
  for (const i of [0, 3]) s.extra(['4589'], x + i, y, z + 1, 'rand');
  return y;
}
/** Spitzes Dach über einem Quadrat. */
function* spire(s, y, x, z, w, role) {
  for (let i = 0; w - 2 * i >= 2; i++) { const n = yield* put(s, y, 3, frame(x + i, z + i, w - 2 * i, w - 2 * i, R(role), new Map(), 2)); if (!n) return 0; y = n; }
  s.extra(['4589'], x + w / 2 - 1, y, z + w / 2 - 1, role);
  return y;
}

/* ---------- Burg ---------- */
function* burg(s, n, rand) {
  const [W, D, T, H] = [[16, 12, 4, 3], [20, 16, 4, 4], [26, 20, 6, 5]][n], up = H + 2 + (rand() < 0.5 ? 1 : 0), wall = R('wand');
  const towers = [[0, 0], [W - T, 0], [0, D - T], [W - T, D - T]], g = W / 2 - 1, KW = [6, 8, 10][n], kx = (W - KW) / 2, kz = D - KW, KH = up + [1, 1, 3][n];
  let y = 0;
  const gate = n ? [[g - 5, 4], [g + 3, 4]] : []; // zwei kleine Türme neben dem Tor
  for (let i = 0; i < KH; i++) {
    const c = new Map();
    if (i < H) { frame(0, 0, W, D, wall, c); cut(c, kx + 1, D - 1, KW - 2, 1); }
    if (i === H) { for (const z of [0]) for (let x = T; x < W - T; x++) if ((x >> 1) % 2 === 0) c.set(key(x, z), wall); for (const x of [0, W - 1]) for (let z = T; z < D - T; z++) if ((z >> 1) % 2 === 0) c.set(key(x, z), wall); }
    if (i < up) for (const [x, z] of towers) { cut(c, x, z, T, T); frame(x, z, T, T, wall, c); if (i > 1 && i % 3 === 2) cut(c, x + T / 2 - 1, z ? z + T - 1 : z, 1, 1); }
    if (i < H + 1) for (const [x, d] of gate) { cut(c, x, 0, 3, d); frame(x, 0, 3, d, wall, c); }
    cut(c, kx, kz, KW, KW); frame(kx, kz, KW, KW, R(i === KH - 1 ? 'rand' : 'wand'), c);
    if (i < 2 || (n === 2 && i < 3)) cut(c, g, 0, 2, 1); // Tor
    if (i < 2) cut(c, g, kz, 2, 1);
    if (i > 2 && i % 3 === 0 && i < KH - 1) { cut(c, kx + 1, kz, 1, 1); cut(c, kx + KW - 2, kz, 1, 1); }
    if (i === up - 1) for (const [x, z] of towers) for (const k of frame(x, z, T, T, 0).keys()) if (c.has(k)) c.set(k, R('rand'));
    if (i === (n === 2 ? 3 : 2)) fix(s, c, ['3659'], g - 1, y, 0, 'wand');
    if (i === 2) fix(s, c, ['3659'], g - 1, y, kz, 'wand');
    if (i === (n === 2 ? 4 : 3) && i < H) fix(s, c, ['30414'], g - 1, y, 0, 'schild');
    if (!(y = yield* put(s, y, 3, c))) return 'wand';
    if (i === up - 1) for (const [x, z] of towers) {
      // Turmdächer wachsen neben dem Bergfried hoch.
      const t = yield* put(s, y, 1, rect(x, z, T, T, R('rand')), true); if (!t) return 'turm';
      if (!(yield* (T === 4 && count(s, '60481') >= (z ? 8 : 16 - (x ? 8 : 0)) ? steep(s, t, x, z) : spire(s, t, x, z, T, 'dach')))) return 'dach';
    }
  }
  const t = yield* put(s, y, 1, frame(kx, kz, KW, KW, R('rand'), new Map(), 3)); if (!t) return 'bergfried';
  const c = new Map(); for (const k of frame(kx, kz, KW, KW, 0).keys()) { const [x, z] = xz(k), a = x - kx, b = z - kz, e = KW - 1; if ([a, b].every((v) => v < 2 || v > e - 2) || (((a >> 1) % 2 === 0 && (b === 0 || b === e)) || ((b >> 1) % 2 === 0 && (a === 0 || a === e)))) c.set(k, wall); }
  const u = yield* put(s, t, 3, c); if (!u) return;
  for (const [x, z] of [[kx, kz], [kx + KW - 1, kz], [kx, D - 1], [kx + KW - 1, D - 1]]) s.extra(['4589', '6141'], x, u, z, 'dach');
}

/* ---------- Großes Haus mit mehreren Stockwerken ---------- */
function* villa(s, n, rand) {
  const [W, D, F] = [[10, 8, 2], [14, 8, 3], [18, 10, 4]][n], wall = R('wand'), left = rand() < 0.5, AW = n ? 6 : 0, ax = left ? -AW : W, AD = D - 2;
  const door = left ? W - 4 : 2, wins = []; for (let x = 1; x <= W - 3; x += 4) wins.push(x); if (W - 3 - wins.at(-1) > 1) wins.push(W - 3);
  const bx = W / 2 - 3; let y = 0;
  for (let f = 0; f < F; f++) {
    const tall = [];
    for (let i = 0; i < 4; i++) {
      const c = frame(0, 0, W, D, wall), open = i === 1 || i === 2, glass = [];
      if (f === 0 && AW) { frame(ax, 2, AW, AD, wall, c); if (i < 3) cut(c, ax + 1, 2, 4, 1); }
      const annex = (x) => f === 0 && AW && x === (left ? 0 : W - 1);
      for (const x of wins) { if (!(f === 0 && Math.abs(x - door) < 3) && open) { cut(c, x, 0, 2, 1); glass.push([x, 0, 0]); } if (open) { cut(c, x, D - 1, 2, 1); glass.push([x, D - 1, 0]); } }
      if (f === 0 && i < 3) cut(c, door, 0, 2, 1);
      for (const x of [0, W - 1]) if (open && !annex(x)) { cut(c, x, D / 2 - 1, 1, 2); glass.push([x, D / 2 - 1, 1]); }
      if (open && i === 1) for (let k = 0; k < wins.length - 1; k++) for (const z of [0, D - 1]) if (wins[k + 1] - wins[k] === 4 && c.has(key(wins[k] + 2, z)) && c.has(key(wins[k] + 3, z)) && (f || z || Math.abs(wins[k] + 2 - door) > 3)) tall.push([wins[k] + 2, z]);
      if (i === 1) for (const t of tall) t[2] = fix(s, c, ['3245'], t[0], y, t[1], 'wand');
      if (i === 2) for (const [x, z, on] of tall) if (on) cut(c, x, z, 2, 1);
      if (i === 3) {
        if (!f) { fix(s, c, ['30414'], door - 1, y, 0, 'schild'); }
        if (f < F - 1) for (const x of [bx, bx + 5]) fix(s, c, ['3665'], x, y, -1, 'rand', 0, true);
      }
      if (!f && i === 2) for (const x of [door - 1, door + 2]) s.wishes.push([x, y, 0, 0, ['33291', '6141'], 'rot']);
      const at = y; if (!(y = yield* put(s, y, 3, c))) return 'wand';
      if (i === 1) for (const [x, z, r] of glass) s.extra(['60592'], x, at, z, 'fenster', r, true);
    }
    if (f < F - 1) { // Sims, darüber Balkon und Dachterrasse
      const c = frame(0, 0, W, D, R('rand'), new Map(), 2), deck = f === 0 && AW; if (deck) rect(ax, 2, AW, AD, R('rand'), c);
      rect(bx, -2, 6, 2, R('rand'), c);
      if (!(y = yield* put(s, y, 1, c))) return 'decke';
      const rail = frame(bx, -2, 6, 2, R('gelaender')); cut(rail, bx + 1, -1, 4, 1); cut(rail, bx, 0, 6, 1);
      if (s.extra(['3633'], bx + 1, y, -2, 'gelaender')) cut(rail, bx + 1, -2, 4, 1);
      // Brüstungen gehören zur nächsten Lage, stehen aber frei und werden einzeln gesetzt.
      for (const k of rail.keys()) { const [x, z] = xz(k); if (z === -1) continue; s.extra(['3062', '3005', '6141'], x, y, z, 'gelaender'); }
      if (deck) for (let z = 2; z < 2 + AD; z += 2) s.extra(['3062', '3005', '6141'], left ? ax : ax + AW - 1, y, z, 'gelaender');
    }
  }
  for (let k = 0; k < D / 2 - 1; k++) {
    const c = rect(0, k, W, 2, { role: 'dach', dir: 0 }); rect(0, D - 2 - k, W, 2, { role: 'dach', dir: 2 }, c);
    for (const x of [0, W - 1]) rect(x, k + 2, 1, Math.max(0, D - 4 - 2 * k), wall, c);
    if (!(y = yield* put(s, y, 3, c, true))) return 'dach';
  }
  if (!(y = yield* put(s, y, 1, rect(0, D / 2 - 1, W, 2, R('dach')), true))) return 'first';
  for (let j = 0, t = y; j < 2; j++, t += 3) { const cx = left ? 1 : W - 3; if (!(yield* put(s, t, 3, rect(cx, D / 2 - 1, 2, 2, R('kamin')), true))) break; }
}

/* ---------- Lastwagen ---------- */
function* lkw(s, n) {
  const [L, W, H] = [[16, 4, 4], [24, 6, 5], [34, 6, 6]][n], C = [5, 6, 7][n], U = R('unten'); let y = 0;
  const places = n === 0 ? [1, 9, 12] : n === 1 ? [1, 13, 18] : [1, 9, 23, 28];
  const lift = gear(s, places, W);
  if (lift) y = 1;
  else { const c = new Map(), d = W === 6 ? 2 : 1; for (const x of places) for (const z of [0, W - d]) rect(x, z, W === 6 ? 3 : 2, d, R('reifen'), c); if (!(y = yield* put(s, 0, 3, c))) return 'rad'; }
  const floor = lift ? rect(0, 1, L, W - 2, U) : rect(0, 0, L, W, U), low = y + (lift || 1);
  while (y < low) if (!(y = yield* close(s, y, floor, 1))) return 'boden';
  const deck = rect(0, 0, L, W, U); fix(s, deck, ['44301', '44302'], L - 2, y, W / 2, 'unten', 2); // Anhängerkupplung
  if (!(y = yield* close(s, y, deck, 1))) return 'boden';
  const roofAt = [4, 4, 5][n]; let t = y;
  for (let i = 0; i < Math.max(H + 1, roofAt + 1); i++) {
    const c = new Map(), at = t, last = i === H;
    if (i < roofAt - 1) {
      frame(0, 0, C, W, R('wand'), c);
      if (i >= 1 && i < roofAt - 1) { rect(0, 1, 1, W - 2, R('glas'), c); if (i === 1 || n === 2) for (const z of [0, W - 1]) rect(1, z, 2, 1, R('glas'), c); }
      if (i === 0) for (const z of [0, W - 1]) c.set(key(0, z), R('licht'));
    } else if (i === roofAt - 1) rect(0, 0, C, W, R('wand'), c);
    if (!last && i < H) frame(C + 1, 0, L - C - 1, W, R(i === (H >> 1) ? 'dach' : 'rand'), c);
    if (c.size && !(t = yield* put(s, t, 3, c))) return 'aufbau';
    // Windabweiser auf dem Fahrerhaus, sonst zwei Lampen
    if (i === roofAt - 1) { if (n && count(s, '60481') >= W) for (let z = 0; z < W; z++) s.extra(['60481'], C - 2, at + 3, z, 'wand', 3, true); s.extra(['6141'], 1, at + 3, 0, 'licht'); s.extra(['6141'], 1, at + 3, W - 1, 'licht'); }
    if (i === H - 1) { const u = yield* put(s, t, 1, rect(C + 1, 0, L - C - 1, W, R('rand')), true); if (!u || !(yield* put(s, u, 1, frame(C + 1, 0, L - C - 1, W, R('dach'))))) return 'dach'; break; }
  }
}

/* ---------- Segelschiff ---------- */
function* schiff(s, n) {
  const [L, W, H] = [[18, 6, 2], [28, 8, 3], [38, 10, 4]][n]; let y = 0;
  // Grundriss mit spitzem Bug (rechts). g: wie weit die Lage schon ausgestellt ist.
  const plan = (g, v) => { const m = new Map(), inset = Math.max(0, 1 - g), nose = W / 2 + 1, e = L - 2 + Math.min(g, 2); for (let x = inset; x < e; x++) { const q = e - 1 - x, half = Math.min(W / 2 - inset, q < nose ? 1 + Math.floor((q * (W / 2 - 1)) / (nose - 1)) : 99); rect(x, W / 2 - half, 1, 2 * half, v, m); } return m; };
  for (let i = 0; i < H; i++) { const m = plan(i, R(i === H - 1 ? 'rand' : 'rumpf')); if (!(y = yield* put(s, y, 3, shell(m, i === H - 1 ? Math.max(1, W / 2 - 2) : i < 2 ? 2 : 1)))) return 'rumpf'; }
  const top = plan(H, R('deck')); if (!(y = yield* close(s, y, top))) return 'deck';
  const masts = [[11], [11, 19], [12, 20, 28]][n], cw = [4, 6, 7][n], ch = n ? 3 : 2, tall = [6, 8, 10][n], m0 = W / 2 - 1;
  for (let i = 0; i < tall + 2; i++) {
    const c = new Map(), inside = (k) => top.has(k);
    if (i === 0) for (const [k] of shell(top, 1)) { const [x] = xz(k); if (x > cw && (x >> 1) % 2 === 0) c.set(k, R('rumpf')); }
    if (i < ch) { for (const [k] of frame(0, 0, cw, W, 0)) if (inside(k)) c.set(k, R('rumpf')); if (i === 0) cut(c, cw - 1, m0, 1, 2); if (i === 1) for (const z of [1, W - 2]) { cut(c, 0, z, 1, 1); c.set(key(0, z), R('glas')); } }
    if (i === ch) { for (const z of [0, W - 1]) for (const x of [0, cw - 1]) c.set(key(x, z), R('rumpf')); }
    masts.forEach((mx, j) => {
      const high = tall - (n && j !== 1 ? 1 : 0);
      if (i < high + 1) rect(mx, m0, 2, 2, R('mast'), c);
      if (i >= 2 && i < high) { const wide = Math.min(W / 2 + 1 - (i > high - 3 ? 1 : 0), 1 + 2 * (i - 1)); rect(mx, W / 2 - wide, 1, 2 * wide, R('segel'), c); }
      if (i === high + 1) { cut(c, mx, m0, 2, 2); rect(mx, m0, 2, 1, R('dach'), c); }
    });
    const at = y; if (!(y = yield* put(s, y, 3, c))) return 'mast';
    if (i === ch - 1) { const u = [...frame(0, 0, cw, W, R('deck'), new Map(), 2)]; for (const p of u.filter(([k]) => { const [x, z] = xz(k); return z > 0 && z < W - 1 && x > 0 && x < cw - 1; })) s.extra(['3024'], xz(p[0])[0], at + 3, xz(p[0])[1], 'deck'); }
  }
}

/* ---------- Flugzeug ---------- */
function* flugzeug(s, n) {
  const [L, S, K] = [[18, 6, 4], [26, 9, 6], [36, 13, 8]][n], a = Math.round(L * 0.36), w = R('wand'); let y = 0;
  const body = (from, to, v, slim = 0) => { const m = new Map(); for (let x = from; x < to; x++) { const near = Math.min(x - from, 9); const in_ = Math.max(slim, near < 1 ? 1 : 0); rect(x, in_, 1, 4 - 2 * in_, v, m); } return m; };
  // Mit Keilplatten 2x2 wird die Vorderkante der Flügel schräg: je zwei Reihen gleich tief, vorne außen die Keilplatte.
  const slant = ['24299', '24307', '26601'].filter((p) => count(s, p) && s.stock[p]), pair = slant.length > 0, tips = [];
  if (pair) for (let q = 0; q + 1 < S; q += 2) for (const [z, out] of [[-2 - q, 0], [4 + q, 1]]) {
    const x = a + Math.floor(q * 0.6), turn = (p) => [0, 1, 2, 3].find((r) => !solid(p, r, 0, out) && [[0, 1 - out], [1, 0], [1, 1]].every(([i, j]) => solid(p, r, i, j)));
    tips.push({ x, z, out, fit: slant.map((p) => [p, turn(p)]).filter(([, r]) => r !== undefined) });
  }
  const wings = (m, v) => { for (let k = 0; k < S; k++) { const q = pair ? k - (k % 2) : k, x0 = a + Math.floor(q * 0.6), len = Math.max(2, K - Math.floor((q * (K - 2)) / S)); rect(x0, -1 - k, len, 1, v, m); rect(x0, 4 + k, len, 1, v, m); } return m; };
  for (let i = 0; i < 2; i++) { const m = wings(body(1, L - 3, R('wand')), R('rand')); for (const [k, v] of m) { const [x] = xz(k); if (v.role === 'wand' && x >= a && x < a + K) m.set(k, R('rand')); }
    for (const t of tips) { const k = key(t.x, t.z + t.out); if (!i) { if (t.fit.some(([p]) => count(s, p) > tips.indexOf(t))) { t.on = true; m.delete(k); } } else if (t.on) { m.set(k, R('rand')); if (!t.fit.some(([p, r]) => fix(s, m, [p], t.x, y, t.z, 'rand', r))) m.delete(k); } }
    if (!(y = yield* put(s, y, 1, m))) return 'fluegel'; }
  // Triebwerke auf den Flügeln
  const eng = new Map(); for (const k of n === 2 ? [3, 8] : [3]) { const x0 = a + Math.floor(k * 0.6); rect(x0, -2 - k, 3, 2, R('unten'), eng); rect(x0, 4 + k, 3, 2, R('unten'), eng); }
  const H = [3, 3, 4][n], end = L;
  for (let i = 0; i < H; i++) {
    const top = i === H - 1, m = body(top ? 3 : i ? 0 : 0, Math.min(end, L - 2 + i), R('wand'));
    let c = top ? m : shell(m, 1);
    if (i === H - 2) { for (const k of c.keys()) { const [x] = xz(k); if (x > 4 && x < L - 6 && x % 3) c.set(k, R('glas')); } for (const x of [0, 1, 2]) for (let z = 0; z < 4; z++) if (c.has(key(x, z))) c.set(key(x, z), R('glas')); }
    if (i === 0) c = new Map([...c, ...eng]);
    if (i === 1 && H === 4) { for (const k of c.keys()) c.set(k, R('dach')); }
    if (!(y = yield* put(s, y, 3, c))) return 'rumpf';
  }
  // Leitwerk
  const tail = rect(L - 4, -2 - (n ? 1 : 0), 3, 8 + (n ? 2 : 0), R('rand')); rect(5, 1, L - 9, 2, w, tail);
  if (!(y = yield* put(s, y, 1, tail))) return 'leitwerk';
  s.extra(['98560'], L - 7 - n, y, 1, 'dach', 3, true);
  for (let i = 0, f = 4 + n; i < f; i++) { const len = Math.max(2, 4 + n - i); if (!(y = yield* put(s, y, 3, rect(L - len + Math.floor(i / 2) - (i ? 0 : 1), 1, len, 2, R(i === f - 2 ? 'rand' : 'dach'))))) return 'flosse'; }
}

/* ---------- Langhals-Dinosaurier ---------- */
function* dino(s, n, rand) {
  const q = [0.85, 1.15, 1.45][n], balls = [], line = (a, b, ra, rb) => { const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let i = 0; i <= m; i++) { const t = i / m; balls.push([(a[0] + (b[0] - a[0]) * t) * q, (a[1] + (b[1] - a[1]) * t) * q, (ra + (rb - ra) * t) * q]); } };
  // x nach vorn, Höhe in Noppen; Schwanz bis zum Boden, Bauch, Hals, Kopf
  line([-16, 0.6], [-9, 1.5], 0.9, 1.8); line([-9, 1.5], [-5, 5.5], 1.8, 2.7); line([-5, 6], [3, 6.3], 3, 3);
  line([3, 7], [6.5, 11], 2.2, 1.35); line([6.5, 11], [7.5, 15], 1.35, 1.15); line([7.5, 15.6], [10.2, 15.3], 1.35, 1.05);
  const top = Math.ceil((17.2 * q) / 1.2), x0 = Math.floor(-16 * q), x1 = Math.ceil(12 * q), leg = Math.max(2, Math.round(1.7 * q)), zw = Math.ceil(3 * q), role = R('wand'), all = [];
  for (let i = 0; i < top; i++) {
    const m = new Map(), h = (i + 0.5) * 1.2;
    for (let x = x0; x < x1; x++) for (let z = 0; z < zw; z++) if (balls.some(([bx, by, r]) => (x + 0.5 - bx) ** 2 + (h - by) ** 2 + (z + 0.5) ** 2 < Math.max(r, 1.02) ** 2)) { m.set(key(x, z), role); m.set(key(x, -1 - z), role); }
    if (h < 6 * q) for (const lx of [Math.round(-5.5 * q), Math.round(2 * q)]) for (const lz of [zw - leg, -zw]) rect(lx, lz, leg, leg, role, m);
    all.push(m);
  }
  const spots = rand() < 0.5; let y = 0; const headY = Math.floor((15.8 * q) / 1.2), headX = Math.round(9 * q);
  for (let i = 0; i < top; i++) {
    const c = new Map(), m = all[i], lo = all[i - 1], hi = all[i + 1];
    // Wo der Körper nach außen wächst, bleibt er innen massiv, sonst hängt der Rand in der Luft.
    const flare = (x, z) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = key(x + a, z + b); if (m.has(k) && !lo.has(k)) return true; } return false; };
    for (const [k] of m) {
      const [x, z] = xz(k), deep = (r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!m.has(key(x + a, z + b))) return false; return true; };
      if (i && lo.has(k) && hi?.has(k) && all[i + 2]?.has(k) && deep(1) && !flare(x, z) && !(((x % 6) + 6) % 6 < 2 && (z === 0 || z === -1))) continue;
      c.set(k, R(!hi?.has(k) && Math.abs(z + 0.5) < 2 && i > 1 ? 'dach' : spots && deep(0) && ((x >> 1) * 7 + (z >> 1) * 3 + i * 5) % 11 === 0 ? 'dach' : 'wand'));
    }
    if (i === headY) { const zs = [...m.keys()].map(xz).filter(([x]) => x === headX).map(([, z]) => z); for (const z of [Math.min(...zs), Math.max(...zs)]) if (Number.isFinite(z)) c.set(key(headX, z), R('auge')); }
    if (!(y = yield* put(s, y, 3, c))) return 'koerper';
  }
  // Zacken, wo oben eine freie Noppe ist
  const spine = new Map();
  for (const k of s.stud.keys()) { const [yy, x, z] = k.split(':').map(Number); if (z === 1 || z === -1) { const o = spine.get(x); if (!o || o < yy) spine.set(x, yy); } }
  for (const [x, yy] of spine) if (((x - 1) / 2) % 2 === 0) s.extra(['4589', '6141'], (x - 1) / 2, yy, 0, 'dach');
}
export const BIG = { burg, villa, lkw, schiff, flugzeug, dino };
