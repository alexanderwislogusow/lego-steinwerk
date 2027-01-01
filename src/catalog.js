// Alle Teile, die die App kennt. Maße: w (x) und d (z) in Noppen, h in Platten
// (1 Stein = 3 Platten). nr ist die Nummer, die oft innen im Teil steht.
// gen: was der Generator damit macht. 'box' füllt Flächen, 'alt' nur im
// Totem, 'slope' für Dächer, 'extra' nur an besonderen Stellen, sonst wird
// das Teil bloß gezählt.
const box = (group, h) => ([w, d, nr, g]) => ({ id: nr, nr, group, name: `${{ 3: 'Stein', 1: 'Platte' }[h]} ${w}x${d}`, w, d, h, shape: 'box', gen: 'box', g });
const P = [
  ...[[1, 1, '3005', 0.43], [1, 2, '3004', 0.8], [1, 3, '3622'], [1, 4, '3010', 1.6], [1, 6, '3009'], [1, 8, '3008'], [2, 2, '3003', 1.2], [2, 3, '3002'], [2, 4, '3001', 2.3], [2, 6, '2456']].map(box('Steine', 3)),
  ...[[1, 1, '3024'], [1, 2, '3023'], [1, 3, '3623'], [1, 4, '3710'], [1, 6, '3666'], [1, 8, '3460'], [2, 2, '3022'], [2, 3, '3021'], [2, 4, '3020'], [2, 6, '3795'], [2, 8, '3034'], [4, 4, '3031'], [4, 6, '3032'], [4, 8, '3035'], [6, 6, '3958']].map(box('Platten', 1)),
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
  { id: 'wedgeL', group: 'Schrägen', name: 'Keilstein 2x2 links', w: 2, d: 2, h: 3, shape: 'wedgeL' },
  { id: 'wedgeR', group: 'Schrägen', name: 'Keilstein 2x2 rechts', w: 2, d: 2, h: 3, shape: 'wedgeR' },
  { id: '3070', nr: '3070', group: 'Fliesen', name: 'Fliese 1x1', w: 1, d: 1, h: 1, shape: 'tile' },
  { id: '3069', nr: '3069', group: 'Fliesen', name: 'Fliese 1x2', w: 2, d: 1, h: 1, shape: 'tile' },
  { id: '2431', nr: '2431', group: 'Fliesen', name: 'Fliese 1x4', w: 4, d: 1, h: 1, shape: 'tile' },
  { id: '3068', nr: '3068', group: 'Fliesen', name: 'Fliese 2x2', w: 2, d: 2, h: 1, shape: 'tile' },
  { id: '98138', nr: '98138', group: 'Fliesen', name: 'Fliese 1x1 rund', w: 1, d: 1, h: 1, shape: 'roundtile' },
  { id: '2412', nr: '2412', group: 'Fliesen', name: 'Gitterfliese 1x2', w: 2, d: 1, h: 1, shape: 'grille' },
  { id: '2432', nr: '2432', group: 'Fliesen', name: 'Fliese 1x2 mit Griff', w: 2, d: 1, h: 1, shape: 'handletile' },
  { id: '3062', nr: '3062', group: 'Rund', name: 'Stein 1x1 rund', w: 1, d: 1, h: 3, shape: 'round', gen: 'extra' },
  { id: '3941', nr: '3941', group: 'Rund', name: 'Stein 2x2 rund', w: 2, d: 2, h: 3, shape: 'round', gen: 'alt' },
  { id: 'round22hole', group: 'Rund', name: 'Stein 2x2 rund mit Loch', w: 2, d: 2, h: 3, shape: 'roundhole', gen: 'alt' },
  { id: '6141', nr: '6141', group: 'Rund', name: 'Platte 1x1 rund', w: 1, d: 1, h: 1, shape: 'round', gen: 'extra' },
  { id: '4032', nr: '4032', group: 'Rund', name: 'Platte 2x2 rund', w: 2, d: 2, h: 1, shape: 'round', gen: 'alt' },
  { id: '4589', nr: '4589', group: 'Rund', name: 'Kegel 1x1', w: 1, d: 1, h: 3, shape: 'cone', gen: 'extra' },
  { id: '60592', nr: '60592', group: 'Fenster und Räder', name: 'Fensterrahmen 1x2, 2 hoch', w: 2, d: 1, h: 6, shape: 'window', gen: 'extra' },
  { id: 'axle', group: 'Fenster und Räder', name: 'Platte 2x2 mit 2 Rädern', w: 2, d: 2, h: 1, shape: 'axle', gen: 'extra' },
  { id: 'rim', group: 'Fenster und Räder', name: 'Kleine Felge', w: 1, d: 1, h: 1, shape: 'rim' },
  { id: '30137', nr: '30137', group: 'Besondere', name: 'Balkenstein 1x4', w: 4, d: 1, h: 3, shape: 'log' },
  { id: 'pin22', group: 'Besondere', name: 'Stein 2x2 mit Pin', w: 2, d: 2, h: 3, shape: 'pinbrick', gen: 'alt' },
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
// Steine und Platten 1xN liegen längs in x, damit alle Maße gleich gedreht sind.
for (const p of P) if (p.shape === 'box' && p.d > p.w) [p.w, p.d] = [p.d, p.w];
export const PARTS = P;
export const PART = Object.fromEntries(P.map((p) => [p.id, p]));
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
    if (!m || !+m[1] || !color || !ids.every((i) => Object.hasOwn(PART, i))) { bad.push(line); continue; }
    items.push({ n: +m[1], color, ids });
  }
  return { items, bad };
}
export const writeList = (stock, open = []) => ['# Steinwerk-Teileliste',
  ...Object.entries(stock).flatMap(([id, cs]) => Object.entries(cs).map(([c, n]) => `${n} ${c} ${id}`)),
  ...open.map((o) => `${o.n} ${o.color} ${o.ids.join('|')}`)].join('\n');
