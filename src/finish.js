// Feinschliff: Ist das Gerüst fertig, kommen die besonderen Teile dran. Sie
// ersetzen passende Steine (Bögen, Schrägen, Mauersteine) oder sitzen obenauf
// (Fliesen, Blüten) oder seitlich (Lampen, Augen). Das Gerüst bleibt verbunden.
import { PART, PARTS, ANY, COLORS, isClear } from './catalog.js';
import { size, apart, solid, mirrored, wall, faces, nib } from './engine.js';
import { within } from './more.js';

/** Richtungen wie bei den Schrägen: 0 -z, 1 +x, 2 +z, 3 -x. */
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const BOX = Object.fromEntries(PARTS.filter((p) => p.gen === 'box' && p.h === 3 && !p.rare).map((p) => [`${Math.min(p.w, p.d)}x${Math.max(p.w, p.d)}`, p.id]));
// Nach Tiefe in Blickrichtung sortiert. Breite Teile zuerst.
const TOP = { 2: ['30165', '3039', 'curve24', 'curve2', '3040'], 3: ['3297', '6215', '3298', 'curve3', '4286'] };
const UNDER = { 2: ['3660', '3665'], 3: ['3747', '4287'] };
const CURVES = ['88930', '24309', '11153', '50950', '15068', '11477'];
const TILES = ['69729', '87079', '4162', '6636', '26603', '3068', '14769', '2431', '63864', '2412', '3069', '3070', '98138'];
const LAMPS = ['87087', '4070', '47905'];
const SKIN = { 3004: ['98283', '2877', '30136'], 3010: ['30137', '15533'] };
const HOLES = { 3005: ['6541', '73230'], 3004: ['3700', '32000', '32064'], 3010: ['3701'], 3009: ['3894'], 3008: ['3702'] };
const ENDS = { 3023: ['35480'] };
/** Gelenkpaare, die zusammen so groß sind wie ein Stein: [Teil, Platten höher, Noppen weiter]. */
const HINGES = { 3004: [['3937', 0, 0], ['3938', 2, 0]], 3010: [['3831', 0, 0], ['3830', 0, 2]], 3710: [['73983', 0, 0]] };
// Große zuerst. Die hohen mit links und rechts ergeben zusammen einen Flügel.
const WEDGES = ['54384', '54383', '30503', '30565', '41770', '41769', '2419', '51739', '30357', '2450', '43723', '43722', '24299', '24307', '26601'];
const PLATE = Object.fromEntries(PARTS.filter((p) => p.gen === 'box' && p.h === 1).map((p) => [`${Math.min(p.w, p.d)}x${Math.max(p.w, p.d)}`, p.id]));
const BRACKETS = ['99781', '44728', '36841', '2436', '93274', '99780', '99207', '36840'];
const ALL = null; // alle Rollen

// Was bei welchem Modell passiert. buy: darf auch auf die Einkaufsliste.
const JOBS = {
  haus: { wedge: ['boden'], hinge: ['wand'], skin: ['wand'], tiles: ['dach'] },
  turm: { bracket: { on: ['wand', 'rand'], dirs: [0, 1, 2, 3], ids: ['98138', '33291', '6141'], color: 'dach', most: 4 }, hinge: ['wand'], skin: ['wand'] },
  auto: { bracket: { on: ['wand'], dirs: [3, 1], ids: ['98138', '6141', '3070'], color: 'licht', most: 2 }, hinge: ['wand'], curves: ['wand'], cheese: ['wand'], tiles: ['wand', 'dach'] },
  burg: { wedge: ['rand'], bracket: { on: ['wand', 'rand'], dirs: [0, 1, 2, 3], ids: ['98138', '33291', '6141', '3070'], color: 'dach', most: 6 }, turret: ['rand'], hatch: ['rand'], hinge: ['wand'], skin: ['wand', 'rand'], holes: ['wand'], cheese: ['dach'] },
  villa: { wedge: ['rand'], bracket: { on: ['rand'], dirs: [0, 1, 3], ids: ['33291', '98138', '6141'], color: 'blume0', most: 5 }, hatch: ['rand'], hinge: ['wand'], garden: ['rand'], skin: ['wand'], tiles: ['dach'] },
  lkw: { wedge: ['dach', 'wand'], bracket: { on: ['wand', 'dach', 'rand'], dirs: [3, 1], ids: ['98138', '6141', '3070'], color: 'licht', most: 3 }, turret: ['wand', 'rand'], beacon: true, hinge: ['rand', 'wand'], holes: ['unten', 'rand'], ends: ['unten'], top: ['wand'], topDirs: [3], curves: ['wand'], cheese: ['wand'], tiles: ['dach', 'rand', 'wand', 'unten'], buy: ['top'] },
  schiff: { wedge: ['deck', 'rand'], bracket: { on: ['rumpf', 'rand', 'deck'], dirs: [0, 2, 1, 3], ids: ['98138', '6141', '33291', '3070'], color: 'dach', most: 8 }, turret: ['deck'], hatch: ['deck'], hinge: ['rumpf'], under: ['rumpf', 'rand'], skin: ['rumpf'], holes: ['rumpf'], buy: ['under'] },
  flugzeug: { wedge: ['rand', 'wand'], bracket: { on: ['unten', 'rand', 'dach'], dirs: [3], ids: ['98138', '6141', '3070'], color: 'rand', most: 6 }, hinge: ['wand'], holes: ['wand', 'unten'], ends: ['rand'], under: ['wand'], top: ['wand', 'glas', 'dach'], topDirs: [3], bow: ['wand'], sides: ['wand'], curves: ALL, cheese: ['rand', 'unten', 'dach'], tiles: ALL, buy: ['wedge', 'top', 'under', 'bow', 'sides'] },
  motorrad: { top: ['wand'], topDirs: [1, 3], curves: ['wand', 'sitz'], cheese: ['wand', 'rand'], tiles: ['sitz'], buy: ['top'] },
  blume: { under: ['bluete', 'topf'], underDirs: [1, 3], top: ['bluete'], topDirs: [1, 3], curves: ['stiel'], buy: ['under', 'top'] },
  baum: { under: ['laub'], top: ['laub'], curves: ['laub'], cheese: ['laub', 'stamm'] },
  rakete: { bracket: { on: ['wand', 'rand'], dirs: [0, 1, 3], ids: ['98138', '6141'], color: 'rand', most: 3 }, top: ['dach'], curves: ['dach'], cheese: ['dach'], skin: ['wand'], buy: ['top'] },
  roboter: { turret: ['wand'], curves: ['rand'], cheese: ['rand'], hinge: ['rand'], tiles: ['wand'], holes: ['unten', 'rand'] },
  hund: { under: ['wand'], top: ['wand', 'rand'], curves: ['wand', 'dach'], cheese: ['wand', 'rand'], buy: ['top', 'under'] },
  katze: { under: ['wand'], top: ['wand', 'dach'], curves: ['wand', 'rand'], cheese: ['wand', 'dach', 'rand'], buy: ['top', 'under'] },
  herz: { under: ['wand'], underDirs: [1, 3], top: ['wand'], topDirs: [1, 3], curves: ['wand'], tiles: ['unten'], buy: ['top', 'under'] },
  idee: { under: ALL, top: ALL, curves: ALL, buy: ['top', 'under'] },
  dino: { hinge: ['wand', 'dach'], under: ['wand', 'dach'], top: ['wand', 'dach'], curves: ALL, cheese: ALL, buy: ['top', 'under'] }
};

export function* finish(s, kind) {
  const job = JOBS[kind]; if (!job) return;
  const L = s.pieces, occ = new Map(), id = (x, y, z) => `${x},${y},${z}`, mix = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = (s.rand() * (i + 1)) | 0; [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const cells = (a) => { if (a.at !== undefined) return []; const [w, d] = size(a.p, a.r), h = a.side ? 3 : PART[a.p].h, o = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) o.push(id(a.x + i, a.y + k, a.z + j)); if (PART[a.p].shape === 'bracket') { const W = wall(a); for (const [x, z] of W.cells) for (let k = 0; k < W.tall; k++) o.push(id(x, W.y + k, z)); } if (PART[a.p].nib !== undefined) { const [x, z] = nib(a); o.push(id(x, a.y, z)); } return o; };
  const free = (x, y, z, h = 1) => { for (let k = 0; k < h; k++) if (occ.has(id(x, y + k, z))) return false; return true; };
  const mark = (a, i) => cells(a).forEach((c) => occ.set(c, i)), wipe = (a) => cells(a).forEach((c) => occ.delete(c));
  const want = (test, a) => !(s.base && a.y < 3) && (test === ALL || test.includes(a.o)); // Bodenplatten eigener Ideen bleiben flach
  L.forEach(mark);

  /** Passende Farbe: gewünscht, ungezählt, ähnlichste. Zum Kaufen nur die gewünschte. */
  const tint = (p, c, buy, far = 0.6) => {
    if (s.left(p, c) > 0) return { c };
    if (s.left(p, ANY) > 0) return { c, any: true };
    let best = null, min = s.few ? 0.08 : s.free ? 0.12 : s.pure ? Math.min(far, 0.2) : far;
    for (const k in s.stock[p] ?? {}) if (k !== ANY && COLORS[k] && s.left(p, k) > 0 && isClear(k) === isClear(c)) { const d = apart(k, c); if (d < min) { min = d; best = k; } }
    return best ? { c: best } : s.free && buy ? { c } : null;
  };
  /** Setzt ein Teil dazu, wenn Platz ist und es hält. */
  const put = (t, col, i = -1) => {
    const a = { ...t, c: col.c, ...(col.any && { any: true }) };
    if (cells(a).some((c) => occ.has(c)) || (a.y > 0 && !s.held(a).length)) return false;
    if (i < 0) i = s.add(a); else s.reg(i, a);
    mark(a, i); return true;
  };
  /** Tauscht Teil i gegen eine Liste anderer. Geht etwas schief, bleibt alles beim Alten. */
  const trade = (i, list, { buy = false, far, strict = false } = {}) => {
    const old = L[i], n = L.length, loose = list.length > 1 || strict ? new Set(s.groups()).size : 0;
    s.unreg(i); wipe(old); let done = 0;
    for (const t of list) { const { c, ...b } = t, col = tint(b.p, c ?? old.c, buy || PART[b.p].gen === 'box', far); if (!col || !put({ o: old.o, ...b }, col, done ? -1 : i)) break; done++; }
    if (done === list.length && (!loose || new Set(s.groups()).size <= loose)) return true;
    while (L.length > n) { wipe(L.at(-1)); s.undo(L.length - 1); }
    if (done) { wipe(L[i]); s.unreg(i); }
    s.reg(i, old); mark(old, i); return false;
  };

  /* ---------- Steine gegen Schrägen und Bögen tauschen ---------- */
  const shape = (roles, kinds, below, dirs, buy) => {
    for (const i of mix(L.keys())) {
      const a = L[i], P = PART[a.p]; if (P.gen !== 'box' || P.h !== 3 || a.side || !want(roles, a) || (below && !a.y)) continue;
      const [w, d] = size(a.p, a.r);
      dir: for (const r of mix(dirs)) {
        const deep = r % 2 ? w : d, wide = r % 2 ? d : w; if (deep < 2) continue;
        // t quer, q von der Außenkante nach innen
        const spot = (t, q) => (r === 0 ? [a.x + t, a.z + q] : r === 2 ? [a.x + t, a.z + d - 1 - q] : r === 1 ? [a.x + w - 1 - q, a.z + t] : [a.x + q, a.z + t]);
        for (let t = 0; t < wide; t++) { const [x, z] = spot(t, 0); if (!free(x + DIR[r][0], a.y, z + DIR[r][1], 3)) continue dir; }
        for (const k of deep === 3 ? [3, 2] : [2, 3]) {
          const rest = deep - k; if (rest < 0) continue;
          const ok = (t, q) => { const [x, z] = spot(t, q); return below ? free(x, a.y - 1, z) : free(x, a.y + 3, z); };
          let clear = true; for (let t = 0; t < wide; t++) for (let q = 0; q < k - 1; q++) clear &&= ok(t, q);
          if (!clear) continue;
          const back = BOX[`${Math.min(rest, wide)}x${Math.max(rest, wide)}`]; if (rest && !back) continue;
          const list = [], set = (p, t, q, len, n) => { const e = [spot(t, q), spot(t + n - 1, q + len - 1)]; list.push({ p, x: Math.min(e[0][0], e[1][0]), z: Math.min(e[0][1], e[1][1]), y: a.y, r: PART[p].gen === 'box' ? ((r % 2 ? len : n) >= (r % 2 ? n : len) ? 0 : 1) : r }); };
          let t = 0;
          while (t < wide) {
            const p = kinds[k].find((p) => { const Q = PART[p]; if (t + Q.w > wide || !tint(p, a.c, buy && Q.h === 3)) return false; if (Q.h > 3) for (let j = 0; j < Q.w; j++) for (let q = 0; q < k; q++) if (!ok(t + j, q)) return false; return true; });
            if (!p) break; set(p, t, 0, k, PART[p].w); t += PART[p].w;
          }
          if (t < wide) continue;
          if (rest) set(back, 0, k, rest, wide);
          if (trade(i, list, { buy })) break dir;
        }
      }
    }
  };

  /* ---------- Teile obenauf ---------- */
  const open = (roles) => { const m = new Map(); for (const [k, i] of s.stud) { if (/^[a-z]/.test(k)) continue; const [y, x, z] = k.split(':').map(Number); if (x % 2 && z % 2 && want(roles, L[i]) && free((x - 1) / 2, y, (z - 1) / 2, 2)) m.set(id((x - 1) / 2, y, (z - 1) / 2), i); } return m; };
  const lay = (m, p, x, y, z, r, buy) => {
    const [w, d] = size(p, r), ks = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const k = id(x + i, y, z + j); if (!m.has(k)) return false; ks.push(k); }
    const under = L[m.get(ks[0])], c = tint(p, under.c, buy); if (!c || !put({ p, x, y, z, r, o: 'zier' }, c)) return false;
    ks.forEach((k) => m.delete(k)); return true;
  };
  /** Teile mit einer tiefen Seite: außen nichts, dahinter etwas. */
  const edges = (roles, parts, strict) => {
    const m = open(roles);
    for (const p of parts) for (const k of mix(m.keys())) { const [x, y, z] = k.split(',').map(Number); if (m.has(k)) for (const r of mix([0, 1, 2, 3])) {
      const [w, d] = size(p, r), [dx, dz] = DIR[r], deep = PART[p].d, x0 = r === 1 ? x - w + 1 : x, z0 = r === 2 ? z - d + 1 : z;
      let good = true;
      for (let t = 0; t < PART[p].w && good; t++) { const X = r % 2 ? x : x + t, Z = r % 2 ? z + t : z, bx = X - dx * deep, bz = Z - dz * deep; good = free(X + dx, y, Z + dz, 2) && !m.has(id(X + dx, y, Z + dz)) && (!strict || !free(bx, y, bz) || m.has(id(bx, y, bz))); }
      if (good && lay(m, p, x0, y, z0, r, false)) break;
    } }
  };
  const tiles = (roles) => { const m = open(roles); for (const p of TILES) for (const k of [...m.keys()]) { const [x, y, z] = k.split(',').map(Number); if (m.has(k)) for (const r of PART[p].w === PART[p].d ? [0] : mix([0, 1])) if (lay(m, p, x, y, z, r, false)) break; } };
  const bows = (roles, buy) => {
    const m = open(roles); if (!buy && Object.values(s.stock['93273'] ?? {}).reduce((a, b) => a + b, 0) < 4) return;
    for (const k of [...m.keys()].sort((a, b) => parseInt(a) - parseInt(b))) { const [x, y, z] = k.split(',').map(Number); if (m.has(k) && free(x, y, z - 1) && free(x, y, z + 4) && !m.has(id(x, y, z - 1)) && !m.has(id(x, y, z + 4))) lay(m, '93273', x, y, z, 0, buy); }
  };
  const garden = (roles) => {
    const m = open(roles); let n = 0;
    for (const p of ['4727', '33291', '32607']) for (const k of mix(m.keys())) { const [x, y, z] = k.split(',').map(Number); if (!m.has(k) || n > 11) continue; const [w, d] = size(p, 0); let all = true; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) all &&= m.has(id(x + i, y, z + j)); const c = all && ['gruen', 'hellgruen', 'rot', 'gelb', 'rosa', 'weiss'].map((c) => tint(p, c, false)).find(Boolean); if (c && put({ p, x, y, z, r: 0, o: 'zier' }, c)) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) m.delete(id(x + i, y, z + j)); n++; } }
  };

  /* ---------- Keilplatten, Winkel, Gelenke ---------- */
  const gone = new Set(), full = (k) => occ.has(k) && !gone.has(k);
  /** Schrägt freie Ecken von Plattenflächen ab. Von oben nach unten, damit beide Lagen eines Flügels mitgehen. */
  const trim = (roles, buy) => {
    const parts = WEDGES.filter((p) => s.stock[p] || (buy && s.free && /^(4176|4177|4372)/.test(p))); if (!parts.length) return;
    let n = 0; for (const i of mix(L.keys()).sort((a, b) => L[b].y - L[a].y)) {
      const a = L[i]; if (PART[a.p].gen !== 'box' || PART[a.p].h !== 1 || !want(roles, a) || n > 23) continue;
      const [w, d] = size(a.p, a.r);
      part: for (const p of parts) for (const r of mix([0, 1, 2, 3])) {
        const [pw, pd] = size(p, r); if (pw > w || pd > d || (s.flip && mirrored(p, r) < 0) || !tint(p, a.c, buy, 0.35)) continue;
        spot: for (const [ox, oz] of [...new Set([[0, 0], [w - pw, 0], [0, d - pd], [w - pw, d - pd]].map(String))].map((t) => t.split(',').map(Number))) {
          const cut = [], x0 = a.x + ox, z0 = a.z + oz;
          for (let u = 0; u < pw; u++) for (let v = 0; v < pd; v++) { if (solid(p, r, u, v)) continue; const x = x0 + u, z = z0 + v; if (full(id(x, a.y + 1, z))) continue spot; for (const [dx, dz] of DIR) { const X = u + dx, Z = v + dz; if ((X < 0 || Z < 0 || X >= pw || Z >= pd) && !flush(p, r, u + 0.5 + dx * 0.48, v + 0.5 + dz * 0.48) && full(id(x + dx, a.y, z + dz))) continue spot; } cut.push(id(x, a.y, z)); }
          const list = [{ p, x: x0, y: a.y, z: z0, r }];
          // Was vom alten Teil übrig ist: ein Streifen daneben über die ganze Tiefe und einer davor oder dahinter.
          let fits = true; for (const [n, e, x, z] of [[w - pw, d, ox ? a.x : a.x + pw, a.z], [pw, d - pd, x0, oz ? a.z : a.z + pd]]) if (n && e) { const q = PLATE[`${Math.min(n, e)}x${Math.max(n, e)}`]; if (q) list.push({ p: q, x, z, y: a.y, r: PART[q].w === n ? 0 : 1 }); else fits = false; }
          if (!fits) continue;
          if (cut.length && trade(i, list, { buy, far: 0.35, strict: true })) { cut.forEach((k) => gone.add(k)); n++; break part; }
        }
      }
    }
  };
  /** Gehört dieser Punkt des gedrehten Teils noch zum Grundriss? Dann schließt es dort bündig an. */
  const flush = (p, r, x, z) => { const P = PART[p]; return within(P.poly, ...[[x, z], [z, P.d - x], [P.w - x, P.d - z], [P.w - z, x]][r]); };
  /** Freie Noppen, aber nur am Hauptteil: Loses fällt am Ende weg, da lohnt kein Schmuck. */
  const firm = (roles) => { const g = s.groups(), n = {}; for (const i of g) n[i] = (n[i] ?? 0) + 1; const main = +Object.keys(n).sort((a, b) => n[b] - n[a])[0], m = open(roles); for (const [k, i] of m) if (g[i] !== main) m.delete(k); return m; };
  /** Winkel auf freie Randnoppen, daran Schilde, Blumen oder Lichter. */
  const brackets = ({ on, dirs, ids, color, most }) => {
    const have = BRACKETS.filter((p) => s.stock[p]); if (!have.length) return;
    const m = firm(on); let n = 0;
    for (const k of mix(m.keys())) { if (n >= most) return; if (!m.has(k)) continue; const [x, y, z] = k.split(',').map(Number);
      spot: for (const p of mix(have)) for (const r of mix(dirs)) {
        const [w, d] = size(p, r), a = { p, x, y, z, r, o: 'zier' }, W = wall(a), ks = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) ks.push(id(x + i, y, z + j));
        const [dx, dz] = DIR[r]; if (W.y < 0 || !ks.every((q) => m.has(q)) || !W.cells.every(([X, Z]) => free(X, W.y, Z, W.tall))) continue;
        // Hinter der Wand soll etwas sein, sonst baumelt sie.
        if (!PART[p].up && !ks.every((q) => { const [X, , Z] = q.split(',').map(Number); return Array.from({ length: W.tall - 1 }, (_, j) => occ.has(id(X, y - 1 - j, Z))).every(Boolean); })) continue;
        const c = tint(p, L[m.get(k)].c, false), hue = color === 'licht' && r === 1 ? 'bremse' : color; if (!c || !ids.some((q) => tint(q, s.scheme[hue], false))) continue;
        const from = L.length; if (!put(a, c)) continue;
        let hung = 0; for (const f of faces(a)) for (const q of ids) { const e = tint(q, s.scheme[hue], false); if (e && put({ ...f, p: q, o: 'zier' }, e)) { hung++; break; } }
        if (!hung) { while (L.length > from) { wipe(L.at(-1)); s.undo(L.length - 1); } continue; }
        ks.forEach((q) => m.delete(q)); n++; break spot;
      } }
  };
  /** Drehteller mit etwas obendrauf: drehbares Rundumlicht oder Ausguck. */
  const turret = (roles, beacon) => {
    if (!s.stock['3680'] || !s.stock['3679']) return; const m = firm(roles);
    for (const k of mix(m.keys())) { const [x, y, z] = k.split(',').map(Number); if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([i, j]) => m.has(id(x + i, y, z + j)) && free(x + i, y, z + j, 6))) continue;
      const from = L.length, c = tint('3680', L[m.get(k)].c, false), e = tint('3679', L[m.get(k)].c, false); if (!c || !e) return;
      if (put({ p: '3680', x, y, z, r: 0, o: 'zier' }, c) && put({ p: '3679', x, y: y + 1, z, r: 0, o: 'zier' }, e)) for (const q of beacon ? ['30367', '3941', '4032'] : ['3942', '3941', '30367', '3003']) { const t = PART[q] && tint(q, s.scheme[beacon ? 'bremse' : 'dach'], false); if (t && put({ p: q, x, y: y + 2, z, r: 0, o: 'zier' }, t)) return; }
      while (L.length > from) { wipe(L.at(-1)); s.undo(L.length - 1); } return; }
  };
  /** Klappe: unten der Gelenkstein, darüber die Gelenkplatte zum Hochklappen. */
  const hatch = (roles) => {
    if (!s.stock['3937'] || !s.stock['6134']) return; const m = firm(roles);
    for (const k of mix(m.keys())) for (const r of mix([0, 1, 2, 3])) { const [x, y, z] = k.split(',').map(Number), from = L.length, at = [[0, 0], [0, 0], [0, 1], [0, 0]][r], X = x + (r === 1 ? 1 : 0), Z = z + at[1];
      const c = tint('3937', L[m.get(k)].c, false), e = tint('6134', L[m.get(k)].c, false); if (!c || !e) return;
      if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([i, j]) => m.has(id(x + i, y, z + j)) && free(x + i, y, z + j, 3))) continue;
      if (put({ p: '3937', x: X, y, z: Z, r, o: 'zier' }, c) && put({ p: '6134', x, y: y + 2, z, r, o: 'zier' }, e)) return;
      while (L.length > from) { wipe(L.at(-1)); s.undo(L.length - 1); } }
  };
  /** Tauscht Steine gegen gleich große Gelenke. Oben freie zuerst, dort sieht man sie. */
  const hinges = (roles) => {
    if (!s.stock['3938'] && !s.stock['3830'] && !s.stock['73983']) return; let n = 0;
    const top = (a) => { const [w, d] = size(a.p, a.r); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (!free(a.x + i, a.y + PART[a.p].h, a.z + j)) return 1; return 0; };
    for (const i of mix(L.keys()).filter((i) => HINGES[L[i].p] && !L[i].side && want(roles, L[i])).sort((a, b) => top(L[a]) - top(L[b]))) { const a = L[i], list = HINGES[a.p]; if (n > 2) return;
      if (list.every(([p]) => tint(p, a.c, false, 0.35)) && trade(i, list.map(([p, up, on]) => ({ p, x: a.x + (a.r % 2 ? 0 : on), y: a.y + up, z: a.z + (a.r % 2 ? on : 0), r: a.r })), { far: 0.35, strict: true })) n++; }
  };

  /* ---------- Seitlich angesteckt ---------- */
  /** Hängt an jede seitliche Noppe von Teil i etwas an. */
  const hang = (i, ids, color, buy) => { const a = L[i], [w, d] = size(a.p, a.r); for (const r of PART[a.p].shape === 'side2' ? [a.r, (a.r + 2) % 4] : [a.r]) for (let t = 0; t < PART[a.p].w; t++) { const x = r % 2 ? (r === 1 ? a.x + w : a.x - 1) : a.x + t, z = r % 2 ? a.z + t : r === 0 ? a.z - 1 : a.z + d; for (const p of ids) { const c = tint(p, color, buy); if (c && put({ p, x, y: a.y, z, r, side: true, o: 'zier' }, c)) break; } } };
  /** Macht aus der Stelle x, y, z in einer Wand einen Stein mit Noppe nach r. */
  const lamp = (x, y, z, r, ids, color, buy) => {
    const i = occ.get(id(x, y, z)); if (i === undefined || !free(x + DIR[r][0], y, z + DIR[r][1], 3)) return;
    const a = L[i], P = PART[a.p], [w, d] = size(a.p, a.r), body = ['licht', 'bremse', 'auge'].includes(a.o) ? s.scheme.wand : a.c;
    if (P.gen !== 'box' || P.h !== 3 || a.y !== y || (r % 2 ? w : d) !== 1 || !ids.some((p) => tint(p, color, buy))) return;
    const p = LAMPS.find((p) => tint(p, body, false)) ?? (buy && s.free ? LAMPS[0] : null); if (!p) return;
    const t = r % 2 ? z - a.z : x - a.x, len = Math.max(w, d), list = [{ p, x, y, z, r, c: body }];
    for (const [from, n] of [[0, t], [t + 1, len - t - 1]]) if (n) { const q = BOX[`1x${n}`]; if (!q) return; list.push({ p: q, x: r % 2 ? x : a.x + from, z: r % 2 ? a.z + from : z, y, r: r % 2 ? 1 : 0 }); }
    if (trade(i, list, { buy })) hang(i, ids, color, buy);
  };
  for (const [i, a] of [...L.entries()]) {
    if (a.o === 'schild' && ['side', 'side2'].includes(PART[a.p].shape)) hang(i, ['33291', '98138', '6141'], s.scheme.dach, false);
    if (!['licht', 'bremse', 'auge'].includes(a.o) || a.p !== '3005') continue;
    const r = a.o === 'licht' ? 3 : a.o === 'bremse' ? 1 : [0, 2].find((r) => free(a.x, a.y, a.z + DIR[r][1], 3)); if (r !== undefined) lamp(a.x, a.y, a.z, r, ['98138', '6141'], s.scheme[a.o], true);
  }
  for (const [x, y, z, r, ids, color] of s.wishes) lamp(x, y, z, r, ids, color, false);
  yield;
  const buys = (k) => !!job.buy?.includes(k);
  if (job.wedge) { trim(job.wedge, buys('wedge')); yield; }
  if (job.turret) turret(job.turret, job.beacon);
  if (job.hatch) hatch(job.hatch);
  if (job.bracket) { brackets(job.bracket); yield; }
  if (job.under) { shape(job.under, UNDER, true, job.underDirs ?? [0, 1, 2, 3], buys('under')); yield; }
  if (job.top) { shape(job.top, TOP, false, job.topDirs ?? [0, 1, 2, 3], buys('top')); yield; }
  if (job.bow) bows(job.bow, buys('bow'));
  if (job.sides) { shape(job.sides, TOP, false, [0, 2], buys('sides')); yield; }
  if (job.garden) garden(job.garden);
  if ('curves' in job) edges(job.curves, CURVES, true);
  if ('cheese' in job) edges(job.cheese, ['85984', '54200'], false);
  yield;
  if ('tiles' in job) tiles(job.tiles);
  const dress = (roles, map) => { if (roles) for (const i of mix(L.keys())) { const a = L[i]; if (want(roles, a) && map[a.p]) { const p = map[a.p].find((p) => tint(p, a.c, false, 0.35)); if (p) trade(i, [{ p, x: a.x, y: a.y, z: a.z, r: a.r }], { far: 0.35 }); } } };
  if (job.hinge) hinges(job.hinge);
  dress(job.skin, SKIN); dress(job.holes, HOLES); dress(job.ends, ENDS);
}
