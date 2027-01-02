import { MORE } from './more.js';
import { describe } from './extra.js';
import { BUILD } from './special-data.js';
// Alle Teile, die die App kennt. Seltenere stehen in more.js. Maße: w (x) und d (z) in Noppen, h in Platten
// (1 Stein = 3 Platten). nr ist die Nummer, die oft innen im Teil steht.
// gen: was der Generator damit macht. 'box' füllt Flächen, 'alt' nur im
// Totem, 'slope' für Dächer, 'extra' nur an besonderen Stellen. Ohne gen
// kommt das Teil höchstens beim Feinschliff dran (finish.js).
const box = (group, h) => ([w, d, nr, g]) => ({ id: nr, nr, group, name: `${{ 3: 'Stein', 1: 'Platte' }[h]} ${w}x${d}`, w, d, h, shape: 'box', gen: 'box', g });
// Weniger verbreitet: Der Generator nimmt sie nur, wenn sie im Bestand sind.
const rare = (h) => (a) => ({ ...box(h === 3 ? 'Steine' : 'Platten', h)(a), rare: true });
const part = (group, shape) => ([nr, name, w, d, h]) => ({ id: nr, nr, group, name, w, d, h, shape });
const P = [
  ...[[1, 1, '3005', 0.43], [1, 2, '3004', 0.8], [1, 3, '3622'], [1, 4, '3010', 1.6], [1, 6, '3009'], [1, 8, '3008'], [2, 2, '3003', 1.2], [2, 3, '3002'], [2, 4, '3001', 2.3], [2, 6, '2456']].map(box('Steine', 3)),
  ...[[2, 8, '3007']].map(rare(3)),
  ...[['3245', 'Stein 1x2, 2 hoch', 2, 1, 6]].map(part('Steine', 'box')),
  ...[['4070', 'Stein 1x1 mit Scheinwerfer', 1, 1, 3], ['87087', 'Stein 1x1, 1 Noppe seitlich', 1, 1, 3], ['11211', 'Stein 1x2, 2 Noppen seitlich', 2, 1, 3], ['30414', 'Stein 1x4, 4 Noppen seitlich', 4, 1, 3]].map(part('Steine', 'side')),
  ...[['47905', 'Stein 1x1, Noppen auf 2 Seiten', 1, 1, 3]].map(part('Steine', 'side2')),
  ...[['2877', 'Stein 1x2 mit Rillen', 2, 1, 3]].map(part('Steine', 'ribbed')),
  ...[['98283', 'Stein 1x2 Mauerstein', 2, 1, 3]].map(part('Steine', 'masonry')),
  ...[[1, 1, '3024'], [1, 2, '3023'], [1, 3, '3623'], [1, 4, '3710'], [1, 6, '3666'], [1, 8, '3460'], [2, 2, '3022'], [2, 3, '3021'], [2, 4, '3020'], [2, 6, '3795'], [2, 8, '3034'], [4, 4, '3031'], [4, 6, '3032'], [4, 8, '3035'], [6, 6, '3958']].map(box('Platten', 1)),
  ...[[1, 10, '4477'], [1, 12, '60479'], [2, 10, '3832'], [2, 12, '2445'], [3, 3, '11212'], [4, 10, '3030'], [4, 12, '3029'], [6, 8, '3036'], [6, 10, '3033'], [6, 12, '3028']].map(rare(1)),
  { id: '15573', nr: '15573', group: 'Platten', name: 'Platte 1x2 mit Mittelnoppe', w: 2, d: 1, h: 1, shape: 'jumper' },
  { id: '87580', nr: '87580', group: 'Platten', name: 'Platte 2x2 mit Mittelnoppe', w: 2, d: 2, h: 1, shape: 'jumper', gen: 'extra' },
  { id: '60478', nr: '60478', group: 'Platten', name: 'Platte 1x2 mit Griff', w: 2, d: 1, h: 1, shape: 'handleplate' },
  ...[[1, '3040'], [2, '3039'], [3, '3038'], [4, '3037']].map(([w, nr]) => ({ id: nr, nr, group: 'Schrägen', name: `Dachstein 2x${w}`, w, d: 2, h: 3, shape: 'slope', gen: 'slope' })),
  { id: '3045', nr: '3045', group: 'Schrägen', name: 'Dachstein Ecke 2x2', w: 2, d: 2, h: 3, shape: 'corner' },
  { id: '60481', nr: '60481', group: 'Schrägen', name: 'Dachstein hoch 2x1', w: 1, d: 2, h: 6, shape: 'slope' },
  { id: '3665', nr: '3665', group: 'Schrägen', name: 'Dachstein umgekehrt 2x1', w: 1, d: 2, h: 3, shape: 'inverse' },
  { id: '11477', nr: '11477', group: 'Schrägen', name: 'Bogenstein glatt 2x1', w: 1, d: 2, h: 2, shape: 'curve' },
  { id: '15068', nr: '15068', group: 'Schrägen', name: 'Bogenstein glatt 2x2', w: 2, d: 2, h: 2, shape: 'curve' },
  { id: 'curve2', group: 'Schrägen', name: 'Bogenstein mit Noppe, 2 lang', w: 1, d: 2, h: 4, shape: 'curvestud' },
  { id: 'curve3', group: 'Schrägen', name: 'Bogenstein mit Noppe, 3 lang', w: 1, d: 3, h: 4, shape: 'curvestud' },
  { id: 'curve24', group: 'Schrägen', name: 'Bogenstein 2x4 mit 4 Noppen', w: 4, d: 2, h: 4, shape: 'curvestud' },
  ...[['30165', 'Bogenstein 2x2 mit 2 Noppen', 2, 2, 3], ['6215', 'Bogenstein 2x3 mit Noppen', 2, 3, 3]].map(part('Schrägen', 'curvestud')),
  ...[['50950', 'Bogenstein glatt 3x1', 1, 3, 2], ['11153', 'Bogenstein glatt 4x1', 1, 4, 2], ['88930', 'Bogenstein glatt 4x2', 2, 4, 2]].map(part('Schrägen', 'curve')),
  ...[['93273', 'Doppelbogen glatt 4x1', 1, 4, 2]].map(part('Schrägen', 'bow')),
  ...[['54200', 'Kleine Schräge 1x1', 1, 1, 2], ['85984', 'Kleine Schräge 1x2', 2, 1, 2]].map(part('Schrägen', 'cheese')),
  ...[['4286', 'Dachstein flach 3x1', 1, 3, 3], ['3298', 'Dachstein flach 3x2', 2, 3, 3], ['4460', 'Dachstein steil 2x1, 3 hoch', 1, 2, 9], ['98560', 'Dachstein steil 2x2, 3 hoch', 2, 2, 9]].map(part('Schrägen', 'slope')),
  ...[['3660', 'Dachstein umgekehrt 2x2', 2, 2, 3], ['4287', 'Dachstein umgekehrt 3x1', 1, 3, 3], ['3747', 'Dachstein umgekehrt 3x2', 2, 3, 3]].map(part('Schrägen', 'inverse')),
  { id: 'wedgeL', group: 'Schrägen', name: 'Keilstein 2x2 links', w: 2, d: 2, h: 3, shape: 'wedgeL' },
  { id: 'wedgeR', group: 'Schrägen', name: 'Keilstein 2x2 rechts', w: 2, d: 2, h: 3, shape: 'wedgeR' },
  { id: '3070', nr: '3070', group: 'Fliesen', name: 'Fliese 1x1', w: 1, d: 1, h: 1, shape: 'tile' },
  { id: '3069', nr: '3069', group: 'Fliesen', name: 'Fliese 1x2', w: 2, d: 1, h: 1, shape: 'tile' },
  { id: '2431', nr: '2431', group: 'Fliesen', name: 'Fliese 1x4', w: 4, d: 1, h: 1, shape: 'tile' },
  { id: '3068', nr: '3068', group: 'Fliesen', name: 'Fliese 2x2', w: 2, d: 2, h: 1, shape: 'tile' },
  ...[['63864', 'Fliese 1x3', 3, 1, 1], ['6636', 'Fliese 1x6', 6, 1, 1], ['4162', 'Fliese 1x8', 8, 1, 1], ['87079', 'Fliese 2x4', 4, 2, 1]].map(part('Fliesen', 'tile')),
  ...[['14769', 'Fliese 2x2 rund', 2, 2, 1]].map(part('Fliesen', 'roundtile')),
  { id: '98138', nr: '98138', group: 'Fliesen', name: 'Fliese 1x1 rund', w: 1, d: 1, h: 1, shape: 'roundtile' },
  { id: '2412', nr: '2412', group: 'Fliesen', name: 'Gitterfliese 1x2', w: 2, d: 1, h: 1, shape: 'grille' },
  { id: '2432', nr: '2432', group: 'Fliesen', name: 'Fliese 1x2 mit Griff', w: 2, d: 1, h: 1, shape: 'handletile' },
  { id: '3062', nr: '3062', group: 'Rund', name: 'Stein 1x1 rund', w: 1, d: 1, h: 3, shape: 'round', gen: 'extra' },
  { id: '3941', nr: '3941', group: 'Rund', name: 'Stein 2x2 rund', w: 2, d: 2, h: 3, shape: 'round', gen: 'alt' },
  { id: 'round22hole', group: 'Rund', name: 'Stein 2x2 rund mit Loch', w: 2, d: 2, h: 3, shape: 'roundhole', gen: 'alt' },
  { id: '6141', nr: '6141', group: 'Rund', name: 'Platte 1x1 rund', w: 1, d: 1, h: 1, shape: 'round', gen: 'extra' },
  { id: '4032', nr: '4032', group: 'Rund', name: 'Platte 2x2 rund', w: 2, d: 2, h: 1, shape: 'round', gen: 'alt' },
  { id: '4589', nr: '4589', group: 'Rund', name: 'Kegel 1x1', w: 1, d: 1, h: 3, shape: 'cone', gen: 'extra' },
  ...[['3942', 'Kegel 2x2, 2 hoch', 2, 2, 6]].map(part('Rund', 'cone')),
  ...[['30367', 'Kuppel 2x2', 2, 2, 3]].map(part('Rund', 'dome')),
  ...[['33291', 'Blüte 1x1', 1, 1, 1], ['4727', 'Blätter 2x2', 2, 2, 1]].map(part('Rund', 'blossom')),
  { id: '60592', nr: '60592', group: 'Fenster und Türen', name: 'Fensterrahmen 1x2, 2 hoch', w: 2, d: 1, h: 6, shape: 'window', gen: 'extra' },
  ...[['60593', 'Fensterrahmen 1x2, 3 hoch', 2, 1, 9]].map(part('Fenster und Türen', 'window')),
  { id: 'axle', group: 'Räder und Reifen', name: 'Platte 2x2 mit 2 Rädern', w: 2, d: 2, h: 1, shape: 'axle', gen: 'extra' },
  { id: 'rim', group: 'Räder und Reifen', name: 'Kleine Felge', w: 1, d: 1, h: 1, shape: 'rim' },
  { id: '30137', nr: '30137', group: 'Besondere', name: 'Balkenstein 1x4', w: 4, d: 1, h: 3, shape: 'log' },
  ...[['30136', 'Balkenstein 1x2', 2, 1, 3]].map(part('Besondere', 'log')),
  ...[['3659', 'Bogen 1x4', 4, 1, 3]].map(part('Besondere', 'gate')),
  { id: 'pin22', group: 'Besondere', name: 'Stein 2x2 mit Pin', w: 2, d: 2, h: 3, shape: 'pinbrick', gen: 'alt', hub: 'pin' },
  { id: 'arch132', group: 'Besondere', name: 'Bogen 1x3, 2 hoch', w: 3, d: 1, h: 6, shape: 'arch' },
  { id: 'pin', group: 'Besondere', name: 'Technic-Pin', w: 2, d: 1, h: 1, shape: 'pin' },
  { id: 'bush', group: 'Besondere', name: 'Technic-Buchse', w: 1, d: 1, h: 2, shape: 'bush' },
  { id: 'hair', group: 'Besondere', name: 'Haare für Figur', w: 1, d: 1, h: 2, shape: 'hair' },
  { id: 'arm', group: 'Besondere', name: 'Skelett-Arm', w: 1, d: 1, h: 1, shape: 'arm' },
  { id: 'horn', group: 'Besondere', name: 'Horn', w: 1, d: 1, h: 2, shape: 'horn' },
  { id: 'blaster', group: 'Besondere', name: 'Waffe mit Griff', w: 3, d: 1, h: 2, shape: 'blaster' },
  { id: 'flower', group: 'Besondere', name: 'Blatt mit Noppe', w: 1, d: 1, h: 1, shape: 'flower' },
  { id: 'twig', group: 'Besondere', name: 'Zweig', w: 1, d: 1, h: 3, shape: 'twig' }
];
P.push(...MORE);
// Steine und Platten 1xN liegen längs in x, damit alle Maße gleich gedreht sind.
for (const p of P) if (p.shape === 'box' && p.d > p.w) [p.w, p.d] = [p.d, p.w];
export const PARTS = P;
export const PART = Object.fromEntries(P.map((p) => [p.id, p]));
/** Sonderteile, die in diesem Bestand vorkommen. Der Generator kennt nur PARTS. */
export const EXTRAS = [];
export function learn(id, info) {
  if (PART[id]) { for (const c in info[2]) PART[id].info[2][c] ??= info[2][c]; return; }
  EXTRAS.push((PART[id] = describe(id, [info[0], info[1], { ...info[2] }])));
}
for (const nr in BUILD) learn(`x:${nr}`, BUILD[nr]); // damit kann Steinwerk bauen, auch ohne Set
export const GROUPS = [...new Set(P.map((p) => p.group))];

export const ANY = 'egal';
export const COLORS = {
  weiss: ['Weiß', '#f4f4ef'], hellgrau: ['Hellgrau', '#a3a9ab'], dunkelgrau: ['Dunkelgrau', '#5f676b'], schwarz: ['Schwarz', '#22262a'],
  rot: ['Rot', '#cf1f26'], dunkelrot: ['Dunkelrot', '#74151a'], orange: ['Orange', '#f2812b'], gelb: ['Gelb', '#f8cd1e'], hellorange: ['Hellorange', '#f9a81c'],
  hellgruen: ['Hellgrün', '#a7c922'], gruen: ['Grün', '#1f8a43'], dunkelgruen: ['Dunkelgrün', '#17432f'],
  hellblau: ['Hellblau', '#8cbce6'], mittelblau: ['Mittelblau', '#3d8fdb'], blau: ['Blau', '#1750b0'], dunkelblau: ['Dunkelblau', '#16264f'], tuerkis: ['Türkis', '#118f9b'],
  rosa: ['Rosa', '#f09cc4'], lila: ['Lila', '#6f3f9c'], beige: ['Beige', '#dec791'], dunkelbeige: ['Dunkelbeige', '#96875f'],
  hellbraun: ['Hellbraun', '#bd7a48'], braun: ['Braun', '#9c4d1d'], dunkelbraun: ['Dunkelbraun', '#4c2a1d'], gold: ['Gold', '#b5852f'], silber: ['Silber', '#8f979c'],
  tklar: ['Durchsichtig', '#dff0f5'], tblau: ['Durchsichtig blau', '#1c86d8'], trot: ['Durchsichtig rot', '#d6132c']
};
export const isClear = (c) => c[0] === 't' && c !== 'tuerkis';
export const colorName = (c) => (c === ANY ? 'Farbe egal' : COLORS[c][0]);

/* ---------- Bestand: { Teil: { Farbe: Anzahl } } ---------- */
export const total = (stock, id) => Object.values(stock[id] ?? {}).reduce((a, b) => a + b, 0);
export const totalAll = (stock) => Object.keys(stock).reduce((a, id) => a + total(stock, id), 0);
export function change(stock, id, color, by) {
  const s = (stock[id] ??= {});
  const n = Math.min(9999, Math.max(0, Math.round((s[color] ?? 0) + by)));
  if (n) s[color] = n; else delete s[color];
  if (!Object.keys(s).length) delete stock[id];
  return n;
}

/* ---------- Listen: „3 rot 3001“, unsicher: „1 rot 3045|60481“ ---------- */
const byName = Object.fromEntries(Object.entries(COLORS).flatMap(([k, [n]]) => [[k, k], [n.toLowerCase().replace(/ /g, '-'), k]]));
byName[ANY] = ANY;
export function readList(text) {
  const items = [], bad = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const m = /^(\d{1,4})\s*[x×]?\s+(\S+)\s+(\S+)$/.exec(line);
    const color = m && byName[m[2].toLowerCase()], ids = m?.[3].split('|');
    // Sonderteile bringen ihren Namen hinter dem # mit: „2 gelb x:3626c # 59 Minifig Head“
    if (color && ids.length === 1 && /^x:\S/.test(ids[0]) && !PART[ids[0]]) { const k = /#\s*(\d+)\s+(.+)$/.exec(raw); learn(ids[0], [k ? +k[1] : 24, k ? k[2].trim() : ids[0].slice(2), {}]); }
    if (!m || !+m[1] || !color || !ids.every((i) => Object.hasOwn(PART, i))) { bad.push(line); continue; }
    items.push({ n: +m[1], color, ids });
  }
  return { items, bad };
}
export const writeList = (stock, open = []) => ['# Steinwerk-Teileliste',
  ...Object.entries(stock).flatMap(([id, cs]) => Object.entries(cs).map(([c, n]) => `${n} ${c} ${id}${PART[id].extra ? ` # ${PART[id].info[0]} ${PART[id].en}` : ''}`)),
  ...open.map((o) => `${o.n} ${o.color} ${o.ids.join('|')}`)].join('\n');
