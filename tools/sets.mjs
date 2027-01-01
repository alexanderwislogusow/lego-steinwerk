// Macht aus den freien Tabellen von Rebrickable die Set-Listen der App.
// Aufruf: node tools/sets.mjs <Ordner mit *.csv.gz>   Ergebnis: public/sets/00.js … 99.js
// Übernommen wird nur, was der Katalog kennt. Der Rest zählt als „nicht erkannt“.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { PARTS, PART, COLORS } from '../src/catalog.js';

/** Andere Nummern für dasselbe Teil (Formvarianten) und Teile ohne eigene Nummer im Katalog. */
export const ALIAS = {
  4073: '6141', 85861: '6141', 3794: '15573', 3065: '3004', 61678: '11153', 24866: '33291', 60032: '60592', 3684: '98560',
  93606: '88930', 15672: '92946', 15571: '3048', 85080: '3063', 92947: '3941', 6143: '3941', 4150: '14769', 15535: '14769', 60596: '30179', 60623: '60616', 30552: '30553', 3307: '12939', 33303: '3633',
  6191: 'curve4', 10314: 'curve4', 6014: 'wheelS', 42610: 'wheelR', 50944: 'wheelR', 93593: 'wheelR', 93594: 'wheelR', 93595: 'wheelR', 74967: 'wheelE', 30027: 'wheelE', 55981: 'wheelM', 55982: 'wheelM', 56902: 'wheelM', 56903: 'wheelM', 13971: 'wheelM', 30285: 'wheelM',
  6015: 'tyreM', 87697: 'tyreM', 60700: 'tyreM', 56890: 'tyreM', 3641: 'tyreS', 87414: 'tyreS', 3139: 'tyreS', 59895: 'tyreS', 50951: 'tyreR', 92409: 'tyreR', 51011: 'tyreR', 30028: 'tyreE', 3483: 'tyreN', 61254: 'tyreN', 58090: 'tyreL', 92402: 'tyreL', 30391: 'tyreL', 89201: 'tyreL', 6578: 'tyreL', 6157: '4600',
  6091: 'curve2', 6081: 'curve24', 88292: 'arch132', 30000: 'pin22', 6232: 'pin22', 4624: 'rim', 2780: 'pin', 61332: 'pin', 3673: 'pin', 3713: 'bush', 6590: 'bush'
};
/** Farben, bei denen der Farbwert allein in die Irre führt. Nummern von Rebrickable. */
const COLOR = { 0: 'schwarz', 1: 'blau', 2: 'gruen', 4: 'rot', 14: 'gelb', 15: 'weiss', 19: 'beige', 25: 'orange', 27: 'hellgruen', 70: 'braun', 71: 'hellgrau', 72: 'dunkelgrau', 7: 'hellgrau', 8: 'dunkelgrau', 272: 'dunkelblau', 288: 'dunkelgruen', 320: 'dunkelrot', 308: 'dunkelbraun', 28: 'dunkelbeige', 322: 'hellblau', 73: 'mittelblau', 191: 'hellorange', 47: 'tklar', 41: 'tblau', 33: 'tblau', 36: 'trot',
  5: 'rosa', 26: 'rosa', 378: 'gruen', 30: 'lila', 31: 'lila', 321: 'mittelblau', 326: 'dunkelgruen', 379: 'mittelblau', 323: 'hellblau', 158: 'hellgruen', 1136: 'orange', 1103: 'dunkelgrau', 34: 'tklar', 40: 'tklar', 182: 'tklar', 57: 'tklar', 383: 'silber', 80: 'silber', 82: 'gold', 9999: 'hellgrau' };

function* csv(text) {
  let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c !== '"') f += c; else if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); f = ''; yield row; row = []; }
    else f += c;
  }
  if (f || row.length) { row.push(f); yield row; }
}
export function* table(text) { let head; for (const r of csv(text)) if (head) yield Object.fromEntries(head.map((h, i) => [h, r[i]])); else head = r; }

const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.replace('#', '').slice(i, i + 2), 16));
export function colorOf({ id, rgb: hex, is_trans }) {
  if (COLOR[id]) return COLOR[id];
  const clear = /^t/i.test(is_trans), a = rgb(hex); let best, far = 1e9;
  for (const [k, [, h]] of Object.entries(COLORS)) {
    if (clear !== ['tklar', 'tblau', 'trot'].includes(k)) continue;
    const b = rgb(h), m = (a[0] + b[0]) / 2, d = (2 + m / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (2 + (255 - m) / 256) * (a[2] - b[2]) ** 2;
    if (d < far) { far = d; best = k; }
  }
  return best;
}

/** Gruppen für alles, was der Katalog nicht kennt. Schlüssel: Kategorie bei Rebrickable. */
const KIND = {}; for (const [k, l] of Object.entries({ T: [8, 12, 17, 22, 25, 26, 40, 44, 46, 51, 52, 53, 54, 55], F: [13, 27, 41, 57, 59, 60, 61, 62, 63, 64, 65, 70, 71, 72, 73], R: [29], N: [28, 33, 74, 75, 76], W: [16, 23, 47], G: [18], S: [30, 31, 32, 38], D: [4], E: [45] })) for (const c of l) KIND[c] = k;

/** t: Tabellen als Text. Gibt { Nummer: [Name, Jahr, Teile, "3001 rot 4,…"] } und die häufigsten unbekannten Teile. */
export function convert(t) {
  const color = Object.fromEntries([...table(t.colors)].map((c) => [c.id, colorOf(c)]));
  const same = new Map(Object.entries(ALIAS)); for (const p of PARTS) if (p.nr) same.set(p.nr, p.id);
  for (const [nr, id] of [...same]) for (const v of 'abcd') if (nr + v !== '3795a') same.set(nr + v, id); // Formvarianten wie 3040b
  const packs = new Set([...table(t.parts)].filter((p) => / Pack\b/.test(p.name)).map((p) => p.part_num));
  // Bedruckte Teile (P) und Formvarianten (M) bauen sich wie das Grundteil.
  const rel = [...table(t.part_relationships)].filter((r) => (r.rel_type === 'P' || r.rel_type === 'M') && !packs.has(r.child_part_num));
  for (let more = true; more;) { more = false; for (const r of rel) { const a = same.get(r.parent_part_num), b = same.get(r.child_part_num); if (a && !b) { same.set(r.child_part_num, a); more = true; } else if (b && !a && r.rel_type === 'M') { same.set(r.parent_part_num, b); more = true; } } }
  const set = new Map(); for (const s of table(t.sets)) if (+s.num_parts) set.set(s.set_num, { s, lots: new Map(), other: new Map(), hold: new Map() });
  const inv = new Map(); for (const i of table(t.inventories)) if (+i.version === 1 && set.has(i.set_num)) inv.set(i.id, set.get(i.set_num));
  const lack = new Map(), group = new Map([...table(t.parts)].map((p) => [p.part_num, KIND[p.part_cat_id] ?? 'X']));
  for (const r of table(t.inventory_parts)) {
    const o = inv.get(r.inventory_id); if (!o || /^t/i.test(r.is_spare)) continue;
    const id = same.get(r.part_num), n = +r.quantity;
    if (r.part_num === '4600') { const c = color[r.color_id] ?? 'hellgrau'; o.hold.set(c, (o.hold.get(c) ?? 0) + n); }
    else if (id) { const k = `${id} ${color[r.color_id] ?? 'hellgrau'}`; o.lots.set(k, (o.lots.get(k) ?? 0) + n); }
    else { o.other.set(r.part_num, (o.other.get(r.part_num) ?? 0) + n); lack.set(r.part_num, (lack.get(r.part_num) ?? 0) + n); }
  }
  // Radhalter 2x2 und zwei kleine Felgen ergeben das fertige Radteil, mit dem die App Autos baut.
  for (const o of set.values()) {
    const rims = [...o.lots].filter(([k]) => k.startsWith('rim ')); let left = Math.floor(rims.reduce((a, [, n]) => a + n, 0) / 2);
    for (const [c, n] of o.hold) {
      const k = Math.min(n, left); if (n > k) o.lots.set(`4600 ${c}`, n - k); if (!k) continue;
      left -= k; o.lots.set(`axle ${c}`, k); let take = 2 * k;
      for (const l of rims) { const m = Math.min(l[1], take); take -= m; l[1] -= m; if (l[1]) o.lots.set(l[0], l[1]); else o.lots.delete(l[0]); }
    }
  }
  const rest = (o) => { const g = {}; for (const [p, n] of o) { const k = group.get(p) ?? 'X'; g[k] = (g[k] ?? 0) + n; } return Object.entries(g).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + n).join(' '); };
  const out = {};
  for (const [num, { s, lots, other }] of set) out[num.replace(/-1$/, '')] = [s.name, +s.year, +s.num_parts, [...lots].map(([k, n]) => `${k} ${n}`).join(','), rest(other)];
  return { sets: out, lack, full: set, same };
}
export const shard = (nr) => (/(\d{1,2})(-\d+)?$/.exec(nr)?.[1] ?? '0').padStart(2, '0');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2], t = {};
  for (const n of ['colors', 'part_relationships', 'sets', 'inventories', 'inventory_parts', 'parts', 'themes']) t[n] = gunzipSync(readFileSync(`${dir}/${n}.csv.gz`)).toString('utf8');
  const { sets, lack, full, same } = convert(t), name = Object.fromEntries([...table(t.parts)].map((p) => [p.part_num, p.name]));
  if (Object.keys(sets).length < 15000) throw Error('Zu wenige Sets, die Tabellen sind wohl unvollständig. Es bleibt alles beim Alten.');
  const files = Array.from({ length: 100 }, () => ({})); for (const k in sets) files[+shard(k)][k] = sets[k];
  rmSync('public/sets', { recursive: true, force: true }); mkdirSync('public/sets', { recursive: true }); let size = 0;
  files.forEach((f, i) => { const s = `export default ${JSON.stringify(f).replace(/\],"/g, '],\n"')};\n`; size += s.length; writeFileSync(`public/sets/${String(i).padStart(2, '0')}.js`, s); });
  // Namen und Themen für die Suche, ohne Sets, aus denen ich kein Teil kenne. Neue zuerst: Nummer, Name, Jahr, Teile, Thema, davon bekannt.
  const th = Object.fromEntries([...table(t.themes)].map((x) => [x.id, x])), path = (id) => { const x = th[id]; return x ? (x.parent_id && th[x.parent_id] ? `${path(x.parent_id)} / ${x.name}` : x.name) : 'Ohne Thema'; }, themes = [];
  const rows = [...full].filter(([, o]) => o.lots.size).map(([num, { s, lots }]) => { const p = path(s.theme_id); let i = themes.indexOf(p); if (i < 0) i = themes.push(p) - 1; return [num.replace(/-1$/, ''), s.name.replace(/\s+/g, ' '), +s.year, +s.num_parts, i, [...lots.values()].reduce((a, b) => a + b, 0)]; }).sort((a, b) => b[2] - a[2]);
  writeFileSync('public/sets/names.js', `export const themes=${JSON.stringify(themes)};\nexport const sets=${JSON.stringify(rows.map((r) => r.join('\t')).join('\n'))};\n`);
  console.log(Object.keys(sets).length, 'Sets,', (size / 1e6).toFixed(1), 'MB');
  console.log('Zuordnung:'); for (const [a, b] of same) if (!/pr\d|pat|ps\d/.test(a)) console.log(' ', a, name[a] ?? '(gibt es nicht)', '->', PART[b].name);
  for (const nr of process.argv.slice(3)) { const { s, lots, other } = full.get(nr + '-1'); const k = [...lots.values()].reduce((a, b) => a + b, 0); console.log(nr, s.name, `${k} von ${s.num_parts} erkannt`); for (const [p, n] of [...other].sort((a, b) => b[1] - a[1])) console.log('  fehlt', n, p, name[p]); }
  console.log('Am häufigsten unbekannt:'); for (const [p, n] of [...lack].sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log('  ', n, p, name[p]);
}
