// Sonderteile aufs fertige Modell: Figuren, Tiere, Pflanzen und Gegenstände. Jedes sitzt auf freien Noppen unter offenem Himmel.
// mode: 'mine' nimmt nur, was im Bestand ist, 'all' schreibt Fehlendes auf die Liste.
import { PART, ANY, COLORS } from './catalog.js';
import { size, rooms, feet, hands, apart } from './engine.js';
import { THINGS } from './special.js';

/** Was zu welchem Modell passt. Der Rest darf bei eigenen Teilen auch, kommt aber später dran. */
const TASTE = { haus: 'garten haus', villa: 'garten haus', turm: 'burg', burg: 'burg', schiff: 'schiff', auto: 'auto', lkw: 'last auto', motorrad: 'auto', reisemobil: 'last', kamerawagen: 'technik', rakete: 'technik', roboter: 'technik', flugzeug: 'auto technik' };
const LOW = new Set(['haus', 'villa', 'burg', 'baum', 'pilz', 'blume']); // hier stehen Figuren lieber unten als auf dem Dach
export function adorn(s, kind, n, mode) {
  const mix = (l) => l.map((v) => [s.rand(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]), id = (x, z) => `${x},${z}`;
  if (mode === 'mine') swap(s);
  const top = new Map(), cover = (a) => { for (const [x0, x1, , y1, z0, z1] of rooms(a)) for (let x = Math.floor(x0 + 1e-6); x < x1 - 1e-6; x++) for (let z = Math.floor(z0 + 1e-6); z < z1 - 1e-6; z++) top.set(id(x, z), Math.max(top.get(id(x, z)) ?? 0, y1)); };
  s.pieces.forEach(cover);
  // Nur aufs fest verbundene Hauptstück. Ein Sonderteil soll nie lose Hälften zusammenhalten.
  const g = s.groups(), count = {}; for (const i of g) count[i] = (count[i] ?? 0) + 1; const main = +Object.keys(count).sort((a, b) => count[b] - count[a])[0], firm = (k) => g[s.stud.get(k)] === main;
  /** Eigene Farbe zuerst, sonst eine, in der es das Teil wirklich gibt. */
  const tint = (p) => {
    const own = mix(Object.keys(s.stock[p] ?? {}).filter((c) => s.left(p, c) > 0))[0], real = Object.keys(PART[p].info[2]).filter((c) => COLORS[c]), usual = real.includes(PART[p].c) ? PART[p].c : real[0] ?? 'hellgrau';
    return own === ANY ? { c: usual, any: true } : own ? { c: own } : mode === 'all' ? { c: usual } : null;
  };
  const owned = Object.keys(s.stock).filter((p) => PART[p]?.deco && Object.keys(s.stock[p]).some((c) => s.left(p, c) > 0)), known = mode === 'all' ? Object.keys(THINGS).map((k) => `x:${k}`).filter((p) => PART[p]?.deco) : [];
  const pick = (test) => { const o = mix(owned.filter((p) => test(PART[p]))).filter((p) => tint(p)); return [...o, ...mix(known.filter((p) => test(PART[p]) && !o.includes(p)))]; };
  const put = (a) => { const c = tint(a.p); if (!c) return false; s.add({ ...a, o: 'zier', ...c }); return true; };
  /** Passt es dort hin? Alle Füße auf Noppen, darüber und daneben nichts im Weg. */
  const fits = (a) => { const [w, d] = size(a.p, a.r); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if ((top.get(id(a.x + i, a.z + j)) ?? 0) > a.y) return false; return feet(a).every(([x, z]) => firm(`${a.y}:${x}:${z}`)); };
  const spots = () => [...s.stud.keys()].filter((k) => !/^[a-z]/.test(k) && firm(k)).map((k) => k.split(':').map(Number)).filter(([y, x, z]) => y > 0 && x % 2 && z % 2).map(([y, x, z]) => [(x - 1) / 2, y, (z - 1) / 2]).filter(([x, y, z]) => (top.get(id(x, z)) ?? 0) <= y);
  const rank = (low) => spots().map((p) => [(low ? p[1] : -p[1]) + s.rand() * 8 + p[2] * 0.3, p]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  /** Setzt das Teil an die erste Stelle, die passt. Große Teile brauchen ihre Mitte über der Noppe. */
  const place = (p, turns, low, ok = () => true) => {
    const e = PART[p].foot ? (PART[p].w - PART[p].foot) / 2 : 0;
    for (const [x, y, z] of rank(low)) for (const r of turns) { const a = { p, x: x - e, y, z: z - e, r }; if (fits(a) && ok(a)) return a; }
    return null;
  };
  const front = s.flip ? 1 : 3, low = LOW.has(kind), roof = Math.max(...top.values()) * 0.6; // auf Hausdächern stehen keine Stühle

  /* ---------- Figuren ---------- */
  for (let i = 0; i < (mode === 'all' ? [1, 2, 3] : [2, 3, 5])[n]; i++) {
    const [legs] = pick((P) => P.shape === 'legs'), [torso] = pick((P) => P.shape === 'torso'), [head] = pick((P) => P.shape === 'head'); if (!legs || !torso || !head) break;
    const a = place(legs, mix([0, 0, front]), low); if (!a) break;
    const [w, d] = size(legs, a.r), from = s.pieces.length, body = { p: torso, x: a.x, y: a.y + 5, z: a.z, r: a.r };
    put(a); put(body); put({ p: head, x: a.x + (w - 1) / 2, y: a.y + 9, z: a.z + (d - 1) / 2, r: a.r });
    const [hat] = pick((P) => P.on === 'hat'); if (hat) put({ p: hat, x: a.x + (w - 1) / 2, y: a.y + 12, z: a.z + (d - 1) / 2, r: a.r });
    const [gear] = s.rand() < 0.75 ? pick((P) => P.on === 'hand') : [], [x, z] = mix(hands(body))[0]; if (gear && (top.get(id(x, z)) ?? 0) <= body.y) put({ p: gear, x, y: body.y, z, r: a.r });
    s.pieces.slice(from).forEach(cover);
  }
  /* ---------- Gegenstände, Tiere, Pflanzen ---------- */
  const taste = (TASTE[kind] ?? 'tier').split(' '), suits = (P) => taste.some((t) => P.tags?.split(' ').includes(t)), seen = {};
  let list = pick((P) => P.tags && suits(P)); if (mode === 'mine') list.push(...pick((P) => P.tags && !suits(P)).slice(0, 3));
  for (let left = (mode === 'all' ? [3, 5, 8] : [4, 8, 14])[n], turn = 0; left > 0 && turn < 3; turn++) for (const p of list) {
    if (left <= 0) break; const P = PART[p]; if ((seen[P.shape] ?? 0) > turn) continue;
    const a = place(p, P.w === P.d ? [0] : mix([0, 1]), low || !!P.foot, (a) => !['haus', 'villa'].includes(kind) || a.y <= roof); if (!a || !put(a)) continue;
    cover(s.pieces.at(-1)); seen[P.shape] = (seen[P.shape] ?? 0) + 1; left--;
  }
}
/** Lochplatten und Ähnliches an die Stelle ihrer glatten Gegenstücke. */
function swap(s) {
  const like = {}; for (const p in s.stock) if (PART[p]?.like) (like[PART[p].like] ??= []).push(p);
  s.pieces.forEach((a, i) => { if (a.side) return; for (const p of like[a.p] ?? []) { const c = Object.keys(s.stock[p]).filter((c) => c !== ANY && s.left(p, c) > 0).sort((x, y) => apart(x, a.c) - apart(y, a.c))[0]; if (c && apart(c, a.c) < 0.08) { const { any, ...b } = a; s.unreg(i); s.reg(i, { ...b, p, c }); return; } } });
}
