// Von Hand entworfene Modelle: Jeder Stein hat seinen Platz. Ein Schritt nennt die Rolle
// (Farbe) und mehrere Möglichkeiten, von der schönsten zur einfachsten. Jede Möglichkeit
// ist eine Liste von Teilen [Nummer, x, y, z, Drehung, 'side']. Ein ? vor der Rolle heißt: Zierde.
// Vorn ist -z, kleines x liegt auf den Bildern rechts.
const row = (x, y, z, n, h = 3) => { // gerade Reihe von n Noppen entlang x, mit Ersatz aus kürzeren Steinen
  const B = h === 3 ? { 1: '3005', 2: '3004', 3: '3622', 4: '3010', 6: '3009', 8: '3008' } : { 1: '3024', 2: '3023', 3: '3623', 4: '3710', 6: '3666', 8: '3460' };
  const cut = { 1: [[1]], 2: [[2], [1, 1]], 3: [[3], [2, 1], [1, 2], [1, 1, 1]], 4: [[4], [2, 2], [3, 1], [1, 3], [1, 2, 1]], 5: [[3, 2], [4, 1], [2, 3], [2, 2, 1]], 6: [[6], [4, 2], [2, 4], [3, 3], [2, 2, 2], [1, 4, 1]], 7: [[3, 4], [6, 1], [2, 3, 2], [2, 2, 2, 1]], 8: [[8], [4, 4], [6, 2], [2, 4, 2], [2, 2, 2, 2]] }[n];
  return cut.map((l) => { let a = x; return l.map((k) => { const t = [B[k], a, y, z, 0]; a += k; return t; }); });
};
const col = (x, y, z, n, h = 3) => row(0, y, 0, n, h).map((l) => l.map(([p, a, b]) => [p, x, b, z + a, 1])); // dasselbe entlang z
/** Zwei Noppen tiefes Feld entlang x. */
const slab = (x, y, z, n, h = 3) => {
  const B = h === 3 ? { 2: '3003', 3: '3002', 4: '3001', 6: '2456', 8: '3007' } : { 2: '3022', 3: '3021', 4: '3020', 6: '3795', 8: '3034' };
  const cut = { 2: [[2]], 3: [[3]], 4: [[4], [2, 2]], 5: [[3, 2], [2, 3]], 6: [[6], [4, 2], [2, 4], [3, 3], [2, 2, 2]], 8: [[8], [4, 4], [6, 2], [2, 4, 2], [2, 2, 2, 2]] }[n];
  const wide = cut.map((l) => { let a = x; return l.map((k) => { const t = [B[k], a, y, z, 0]; a += k; return t; }); });
  const upright = Array.from({ length: n }, (_, i) => [h === 3 ? '3004' : '3023', x + i, y, z, 1]); // lauter schmale, quer gelegt
  return [...wide, upright, ...row(x, y, z, n, h).slice(0, 3).map((l, i, all) => [...l, ...row(x, y, z + 1, n, h)[(i + 1) % all.length]])];
};
const slabZ = (x, y, z, n, h = 3) => slab(0, y, 0, n, h).map((l) => l.map(([p, a, b, c, r]) => [p, x + c, b, z + a, r ? 0 : 1]));

function katze(rand) {
  const H = 11, out = [
    ['rand', ...col(0, 0, 0, 2, 1)], ['rand', ...col(3, 0, 0, 2, 1)], ['rand', ...col(0, 0, 4, 3, 1)], ['rand', ...col(3, 0, 4, 3, 1)],
    ['wand', ...row(0, 1, 1, 1)], ['wand', ...row(3, 1, 1, 1)], ['wand', ...col(0, 1, 5, 2)], ['wand', ...col(3, 1, 5, 2)],
    ['wand', ...slabZ(0, 4, 1, 6, 1)], ['wand', ...slabZ(2, 4, 1, 6, 1)],
    // Brust mit hellem Latz, Rücken, Po
    ['wand', ...row(0, 5, 1, 1)], ['rand', ...row(1, 5, 1, 2)], ['wand', ...row(3, 5, 1, 1)], ['wand', ...row(0, 5, 2, 4)], ['wand', ...slab(0, 5, 3, 4)], ['wand', ...slab(0, 5, 5, 4)],
    ['wand', ...row(0, 8, 1, 1)], ['rand', ...row(1, 8, 1, 2)], ['wand', ...row(3, 8, 1, 1)], ['wand', ...row(0, 8, 2, 4)],
    ['?dach', [['85984', 0, 8, 4, 0], ['85984', 2, 8, 4, 0]], ...row(0, 8, 4, 4, 1)],
    ['?wand', [['15068', 0, 8, 5, 2]], [['11477', 0, 8, 5, 2], ['11477', 1, 8, 5, 2]], [['3039', 0, 8, 5, 2]], [['3040', 0, 8, 5, 2], ['3040', 1, 8, 5, 2]], ...slab(0, 8, 5, 2, 1)],
    ['?wand', [['11477', 3, 8, 5, 2]], [['3040', 3, 8, 5, 2]], ...col(3, 8, 5, 2, 1)],
    // Schwanz
    ['wand', [['3665', 2, 8, 6, 2]], [['3023', 2, 8, 6, 1], ['3024', 2, 9, 7, 0], ['3024', 2, 10, 7, 0]], [['3004', 2, 8, 6, 1]]], ['wand', ...row(2, 11, 7, 1)], ['dach', ...row(2, 14, 7, 1)], ['wand', ...row(2, 17, 7, 1)], ['?rand', [['54200', 2, 20, 7, 2]], [['3024', 2, 20, 7, 0]]],
    // Kopf: Kinn, Schnauze und Wangen, Augen, Stirn
    ['wand', [['3032', -1, H, -1, 0]], [['3031', -1, H, -1, 0], ['3020', 3, H, -1, 1]], [['3795', -1, H, -1, 0], ['3795', -1, H, 1, 0]], ...slab(-1, H, -1, 6, 1).map((l) => [...l, ...slab(-1, H, 1, 6, 1)[0]])],
    ['rand', [['3003', 1, H + 1, -2, 0]], [['3004', 1, H + 1, -2, 1], ['3004', 2, H + 1, -2, 1]]], ['wand', ...row(-1, H + 1, -1, 2)], ['wand', ...row(3, H + 1, -1, 2)], ['wand', ...slab(-1, H + 1, 0, 6)], ['wand', ...row(-1, H + 1, 2, 6)],
    ['?nase', [['85984', 1, H + 4, -2, 0]], [['54200', 1, H + 4, -2, 0], ['54200', 2, H + 4, -2, 0]], [['3069', 1, H + 4, -2, 0]], ...row(1, H + 4, -2, 2, 1)],
    ['wand', ...row(-1, H + 4, -1, 1)], ['wand', ...row(4, H + 4, -1, 1)], ['wand', ...row(1, H + 4, -1, 2)],
    ...[0, 3].flatMap((x) => [['auge', [['87087', x, H + 4, -1, 0, 'wand'], ['98138', x, H + 4, -2, 0, 'side']], [['87087', x, H + 4, -1, 0, 'wand'], ['6141', x, H + 4, -2, 0, 'side']], [['47905', x, H + 4, -1, 0, 'wand'], ['98138', x, H + 4, -2, 0, 'side']], [['4070', x, H + 4, -1, 0, 'wand'], ['98138', x, H + 4, -2, 0, 'side']], ...row(x, H + 4, -1, 1)]]),
    ['wand', ...slab(-1, H + 4, 0, 6).slice(1), ...slab(-1, H + 4, 0, 6)], ['wand', ...row(-1, H + 4, 2, 6).slice(1)],
    ['wand', [['3032', -1, H + 7, -1, 0]], [['3031', 1, H + 7, -1, 0], ['3020', -1, H + 7, -1, 1]], [['3020', -1, H + 7, -1, 1], ['3020', 1, H + 7, -1, 1], ['3020', 3, H + 7, -1, 1]], ...slabZ(-1, H + 7, -1, 4, 1).map((l) => [...l, ...slabZ(1, H + 7, -1, 4, 1)[0], ...slabZ(3, H + 7, -1, 4, 1)[0]])],
    // Ohren: außen hoch, innen schräg
    ['wand', [['3040', -1, H + 8, 0, 1]], [['3004', -1, H + 8, 0, 0]]], ['wand', [['3040', 3, H + 8, 0, 3]], [['3004', 3, H + 8, 0, 0]]],
    ['?wand', [['54200', -1, H + 11, 0, 1]], [['3024', -1, H + 11, 0, 0]]], ['?wand', [['54200', 4, H + 11, 0, 3]], [['3024', 4, H + 11, 0, 0]]],
    ['?dach', [['15068', 1, H + 8, -1, 0]], [['11477', 1, H + 8, -1, 0], ['11477', 2, H + 8, -1, 0]], ...slab(1, H + 8, -1, 2, 1)]
  ];
  for (const x of [-1, 1, 3]) out.push(['?wand', [['15068', x, H + 8, 1, 2]], [['11477', x, H + 8, 1, 2], ['11477', x + 1, H + 8, 1, 2]]]);
  for (const x of [-1, 3]) out.push(['?wand', [['85984', x, H + 8, -1, 0]], [['54200', x, H + 8, -1, 0], ['54200', x + 1, H + 8, -1, 0]]]);
  return out;
}
function hund(rand) {
  const H = 11, out = [
    ['rand', ...col(0, 0, 0, 2, 1)], ['rand', ...col(3, 0, 0, 2, 1)], ['rand', ...col(0, 0, 5, 3, 1)], ['rand', ...col(3, 0, 5, 3, 1)],
    ['wand', ...row(0, 1, 1, 1)], ['wand', ...row(3, 1, 1, 1)], ['wand', ...col(0, 1, 6, 2)], ['wand', ...col(3, 1, 6, 2)],
    ['wand', ...col(0, 4, 1, 1, 1)], ['wand', ...col(3, 4, 1, 1, 1)], ['wand', ...row(1, 5, 1, 2, 1)], // hält die Brust zusammen
  ]; out.length = 8;
  out.push(
    ['wand', ...slabZ(0, 4, 1, 4, 1)], ['wand', ...slabZ(2, 4, 1, 4, 1)], ['wand', ...slab(0, 4, 5, 4, 1)], ['wand', ...row(0, 4, 7, 4, 1)],
    ['wand', ...row(0, 5, 1, 1)], ['rand', ...row(1, 5, 1, 2)], ['wand', ...row(3, 5, 1, 1)], ['wand', ...row(0, 5, 2, 4)], ['wand', ...col(0, 5, 3, 4)], ['wand', ...col(3, 5, 3, 4)], ['wand', ...slabZ(1, 5, 3, 4)], ['wand', ...row(0, 5, 7, 4)],
    ['wand', ...row(0, 8, 1, 1)], ['rand', ...row(1, 8, 1, 2)], ['wand', ...row(3, 8, 1, 1)], ['wand', ...row(0, 8, 2, 4)],
    ['dach', ...slab(0, 8, 4, 4, 1)], ['?wand', ...row(0, 8, 3, 4, 1)],
    ['?wand', [['15068', 0, 8, 6, 2]], [['11477', 0, 8, 6, 2], ['11477', 1, 8, 6, 2]], [['3039', 0, 8, 6, 2]], [['3040', 0, 8, 6, 2], ['3040', 1, 8, 6, 2]], ...slab(0, 8, 6, 2, 1)], ['?wand', [['11477', 3, 8, 6, 2]], [['3040', 3, 8, 6, 2]], ...col(3, 8, 6, 2, 1)],
    // Schwanz, nach hinten oben
    ['wand', [['3665', 2, 8, 7, 2]], [['3004', 2, 8, 7, 1]]], ['wand', ...row(2, 11, 8, 1)], ['?rand', [['54200', 2, 14, 8, 2]], [['3024', 2, 14, 8, 0]]],
    // Kopf mit langer Schnauze und hängenden Ohren
    ['wand', [['3031', 0, H, -1, 0]], ...slabZ(0, H, -1, 4, 1).map((l) => [...l, ...slabZ(2, H, -1, 4, 1)[0]])],
    ['dach', ...slab(-1, H + 1, 0, 6, 1)], ['wand', ...row(0, H + 1, -1, 4, 1)], ['wand', ...row(0, H + 1, 2, 4, 1)],
    ['rand', ...slabZ(1, H + 2, -3, 4)], ['wand', ...row(0, H + 2, -1, 1)], ['wand', ...row(3, H + 2, -1, 1)], ['wand', ...col(0, H + 2, 0, 2)], ['wand', ...col(3, H + 2, 0, 2)], ['wand', ...row(1, H + 2, 1, 2)], ['wand', ...row(0, H + 2, 2, 4)],
    ['?auge', [['85984', 1, H + 5, -3, 0]], [['3069', 1, H + 5, -3, 0]], [['54200', 1, H + 5, -3, 0], ['54200', 2, H + 5, -3, 0]], ...row(1, H + 5, -3, 2, 1)], ['?rand', [['3069', 1, H + 5, -2, 0]], ...row(1, H + 5, -2, 2, 1)],
    ...[0, 3].map((x) => ['auge', [['87087', x, H + 5, -1, 0, 'wand'], ['98138', x, H + 5, -2, 0, 'side']], [['87087', x, H + 5, -1, 0, 'wand'], ['6141', x, H + 5, -2, 0, 'side']], ...row(x, H + 5, -1, 1)]),
    ['wand', ...row(1, H + 5, -1, 2)], ['wand', ...slab(0, H + 5, 0, 4)], ['wand', ...row(0, H + 5, 2, 4)]);
  for (const x of [-1, 4]) out.push(['dach', ...col(x, H + 2, 0, 2)], ['dach', ...col(x, H + 5, 0, 2)], ['?dach', [['85984', x, H + 8, 0, x < 0 ? 3 : 1]], [['54200', x, H + 8, 0, x < 0 ? 3 : 1], ['54200', x, H + 8, 1, x < 0 ? 3 : 1]], ...col(x, H + 8, 0, 2, 1)]);
  out.push(['wand', [['3031', 0, H + 8, -1, 0]], ...slabZ(0, H + 8, -1, 4, 1).map((l) => [...l, ...slabZ(2, H + 8, -1, 4, 1)[0]])]);
  const spot = rand() < 0.5 ? 0 : 2;
  for (const x of [0, 2]) for (const [z, r] of [[-1, 0], [1, 2]]) out.push([x === spot && !r ? '?dach' : '?wand', [['15068', x, H + 9, z, r]], [['11477', x, H + 9, z, r], ['11477', x + 1, H + 9, z, r]], [['3039', x, H + 9, z, r]], ...slab(x, H + 9, z, 2, 1)]);
  return out;
}
/** Offene Blüte auf rundem Stiel, im Topf mit Rand. Mitte bei x = z = 0. */
function blume() {
  const out = [['topf', ...slab(-2, 0, -1, 4)], ['topf', ...row(-1, 0, -2, 2)], ['topf', ...row(-1, 0, 1, 2)],
    ['topf', ...slabZ(-2, 3, -2, 4)], ['topf', ...slabZ(0, 3, -2, 4)],
    ['topf', ...row(-2, 6, -2, 4)], ['topf', ...row(-2, 6, 1, 4)], ['topf', ...col(-2, 6, -1, 2)], ['topf', ...col(1, 6, -1, 2)]], t = (y, h = 3) => out.push(['stiel', ...(h === 3 ? [[['3941', -1, y, -1, 0]], [['3003', -1, y, -1, 0]], ...slab(-1, y, -1, 2)] : [[['4032', -1, y, -1, 0]], ...slab(-1, y, -1, 2, 1)])]);
  // Rand in zwei Lagen verzahnt
  out.push(['?topf', [['2431', -2, 9, -2, 0]], ...row(-2, 9, -2, 4, 1)], ['?topf', [['2431', -2, 9, 1, 0]], ...row(-2, 9, 1, 4, 1)]);
  t(6); t(9); t(12);
  // Zwei Blätter, versetzt
  out.push(['stiel', [['3020', -1, 15, -1, 0]], ...slab(-1, 15, -1, 4, 1)], ['?stiel', [['54200', 2, 16, -1, 1], ['54200', 2, 16, 0, 1]], [['85984', 2, 16, -1, 1]]], ['stiel', [['3020', -3, 16, -1, 0]], ...slab(-3, 16, -1, 4, 1)].slice(0, 9), ['?stiel', [['54200', -3, 17, -1, 3], ['54200', -3, 17, 0, 3]], [['85984', -3, 17, -1, 3]]]);
  t(17); t(20);
  const B = 23;
  // Kelch: ein Kreuz aus Platten, darauf aufgestellte Blütenblätter
  out.push(['bluete', ...slab(-3, B, -1, 6, 1)], ['bluete', ...slabZ(-1, B + 1, -3, 6, 1)]);
  for (const [x, z, r] of [[-3, -1, 1], [2, -1, 3]]) out.push(['bluete', ...col(x, B + 1, z, 2)], ['?bluete', [['85984', x, B + 4, z, r]], [['54200', x, B + 4, z, r], ['54200', x, B + 4, z + 1, r]], ...col(x, B + 4, z, 2, 1)]);
  for (const [z, r] of [[-3, 2], [2, 0]]) out.push(['bluete', ...row(-1, B + 2, z, 2)], ['?bluete', [['85984', -1, B + 5, z, r]], [['54200', -1, B + 5, z, r], ['54200', 0, B + 5, z, r]], ...row(-1, B + 5, z, 2, 1)]);
  for (const x of [-2, 1]) out.push(['bluete', ...col(x, B + 1, -1, 2)]);
  for (const x of [-2, 1]) for (const z of [-2, 1]) out.push(['?bluete', [['3005', x, B + 4, z, 0]]]);
  out.push(['mitte', [['3941', -1, B + 2, -1, 0]], ...slab(-1, B + 2, -1, 2)], ['?mitte', [['14769', -1, B + 5, -1, 0]], [['4032', -1, B + 5, -1, 0]], ...slab(-1, B + 5, -1, 2, 1)]);
  return out;
}
/** Fliegenpilz: runder Hut mit Rand, schräger Schulter und gleichmäßigen Tupfen. */
function pilz() {
  const ring = (y, slope) => { // Achteck aus sechs mal sechs Noppen, jedes Teil greift nach innen
    const o = [], one = (x, z, r, c) => o.push([c, ...(slope ? [[['3040', x, y, z, r]]] : []), ...(r % 2 ? row(x, y, z, 2) : col(x, y, z, 2))]), two = (x, z, r, c) => o.push([c, ...(slope ? [[['3039', x, y, z, r]], [['3040', x, y, z, r], ['3040', x + (r % 2 ? 0 : 1), y, z + (r % 2 ? 1 : 0), r]]] : []), ...slab(x, y, z, 2)]);
    const front = slope ? 'wand' : 'rand', side = slope ? 'rand' : 'wand';
    for (const [z, r] of [[0, 0], [4, 2]]) { one(1, z, r, 'wand'); two(2, z, r, front); one(4, z, r, 'wand'); }
    two(0, 2, 3, side); two(4, 2, 1, side); o.push(['innen', ...slab(2, y, 2, 2)]); return o;
  };
  const full = (y) => [[['3031', 1, y, 1, 0]], ...slabZ(1, y, 1, 4, 1).map((l) => [...l, ...slabZ(3, y, 1, 4, 1)[0]])];
  return [['gras', ...full(0)], ...[1, 4].map((y) => ['rand', [['3941', 2, y, 2, 0]], ...slab(2, y, 2, 2)]), ['rand', ...full(7)], ...ring(8, false), ...ring(11, true), ['wand', ...slabZ(1, 14, 1, 4, 1)], ['wand', ...slabZ(3, 14, 1, 4, 1)], ['rand', [['14769', 2, 15, 2, 0]], [['4032', 2, 15, 2, 0]], [['3069', 2, 15, 2, 0], ['3069', 2, 15, 3, 0]], ...slab(2, 15, 2, 2, 1)]];
}
const AXLES = (z, b) => ['reifen', ...[['wheelS', 'tyreM'], ['wheelR', 'tyreR'], ['wheelE', 'tyreE']].map((w) => [['2926', 0, 0, z, 1], ['*', ...w]]), ...['3941', '3003'].map((p) => [[p, -1, 0, b, 0], [p, 3, 0, b, 0], ['3003', 1, 0, b, 0]])];
const LIGHT = (x, z, r, role) => [role, ...[['87087', '98138'], ['87087', '6141'], ['4070', '98138']].map(([b, t]) => [[b, x, 5, z, r, 'wand'], [t, x, 5, r ? z + 1 : z - 1, r, 'side']]), ...row(x, 5, z, 1)];
/** Zwei Froschaugen auf einem Dach: weiß, innen die Pupille, darüber ein Lid. */
const EYES = (y, z) => [[-1, 0], [3, 3]].flatMap(([x, p]) => [
  ['auge', ...[['87087', '98138'], ['87087', '6141'], ['4070', '98138']].map(([b, t]) => [[b, p, y, z, 0, 'rand'], [t, p, y, z - 1, 0, 'side']]), ...row(p, y, z, 1)],
  ['rand', ...row(p === x ? x + 1 : x, y, z, 1)], ['wand', ...row(x, y, z + 1, 2)], ['rand', ...row(x, y + 3, z, 2, 1)], ['wand', ...row(x, y + 3, z + 1, 2, 1)],
  ['?wand', [['15068', x, y + 4, z, 0]], [['11477', x, y + 4, z, 0], ['11477', x + 1, y + 4, z, 0]], ...slab(x, y + 4, z, 2, 1)]]);
/** Brummel, das Reisemobil: lange runde Haube, hoher Wohnaufbau mit rundem Dach, Gepäck und Hecktür. Eigene Figur. */
function brummel() {
  const out = [AXLES(2, 1), AXLES(12, 12)], w = (role, ...ways) => out.push([role, ...ways]), sides = (role, y, z, n) => { for (const x of [-1, 4]) w(role, ...col(x, y, z, n)); };
  for (const [z, n] of [[1, 6], [9, 6]]) for (const x of [0, 2]) w('innen', ...slabZ(x, 1, z, n));
  for (let z = 0; z < 16; z += 2) w('dach', ...slab(-1, 4, z, 6, 1));
  // Unterste Lage: Lichter, Kühlergrill als Mund, Seiten, Hecktür
  out.push(LIGHT(-1, 0, 0, 'licht'), LIGHT(4, 0, 0, 'licht')); w('auge', ...row(0, 5, 0, 4)); w('wand', ...slab(-1, 5, 1, 6)); w('innen', ...row(0, 5, 4, 4)); w('innen', ...row(0, 5, 8, 4));
  sides('wand', 5, 3, 6); sides('wand', 5, 9, 6); out.push(LIGHT(-1, 15, 2, 'bremse'), LIGHT(4, 15, 2, 'bremse')); for (const x of [0, 3]) w('wand', ...row(x, 5, 15, 1)); w('dach', ...row(1, 5, 15, 2));
  // Haube
  for (const x of [-1, 1, 3]) w('?wand', [['15068', x, 8, 0, 0]], [['11477', x, 8, 0, 0], ['11477', x + 1, 8, 0, 0]], [['3039', x, 8, 0, 0]], ...slab(x, 8, 0, 2, 1));
  w('wand', ...slab(-1, 8, 2, 6, 1)); w('wand', ...slab(-1, 9, 2, 6, 1));
  // Fahrerhaus und Aufbau
  w('wand', ...row(-1, 8, 4, 6)); sides('wand', 8, 5, 6); sides('wand', 8, 11, 5); w('innen', ...row(0, 8, 8, 4)); for (const x of [0, 3]) w('wand', ...row(x, 8, 15, 1)); w('dach', ...row(1, 8, 15, 2));
  for (const y of [11, 14]) { sides('wand', y, 4, 1); w('glas', ...row(0, y, 4, 4)); sides('glas', y, 5, 2); sides('wand', y, 7, 1); w('innen', ...row(0, y, 8, 4)); }
  sides('dach', 11, 8, 4); sides('dach', 11, 12, 3); for (const x of [-1, 3]) w('dach', ...row(x, 11, 15, 2)); w('dach', ...row(1, 11, 15, 2));
  sides('wand', 14, 8, 2); sides('glas', 14, 10, 2); sides('wand', 14, 12, 4); for (const x of [0, 3]) w('wand', ...row(x, 14, 15, 1)); w('glas', ...row(1, 14, 15, 2));
  for (const z of [4, 6]) w('dach', ...slab(-1, 17, z, 6, 1));
  w('wand', ...row(0, 17, 8, 4)); sides('wand', 17, 8, 3); sides('wand', 17, 11, 4); w('wand', ...row(-1, 17, 15, 6));
  out.push(...EYES(18, 4));
  // Rundes Dach, oben Kisten und Antenne
  for (let z = 8; z < 16; z += 2) w('wand', ...slab(-1, 20, z, 6, 1));
  for (let z = 8; z < 16; z += 2) for (const [x, r] of [[-1, 3], [3, 1]]) w('?wand', [['15068', x, 21, z, r]], [['11477', x, 21, z, r], ['11477', x, 21, z + 1, r]], [['3039', x, 21, z, r]], ...slab(x, 21, z, 2, 1));
  w('dach', ...slabZ(1, 21, 8, 6, 1)); w('dach', ...slab(1, 21, 14, 2, 1));
  w('?kiste', ...slab(1, 22, 8, 2)); w('?rand', ...slab(1, 22, 11, 2, 1)); w('?koffer', ...slab(1, 23, 11, 2));
  w('?reifen', [['4032', 1, 22, 14, 0]], ...slab(1, 22, 14, 2, 1)); w('?dach', [['3062', 1, 23, 14, 0]], [['3005', 1, 23, 14, 0]]); w('?dach', [['3062', 1, 26, 14, 0]], [['3005', 1, 26, 14, 0]]); w('?bremse', [['4589', 1, 29, 14, 0]], [['6141', 1, 29, 14, 0]], [['3024', 1, 29, 14, 0]]);
  return out;
}
/** Knubbel, der Roboterwagen: breit und rund, Froschaugen auf dem Dach, Antenne dahinter. Eigene Figur. */
function knubbel() {
  const out = [], sets = [['wheelS', 'tyreM'], ['wheelR', 'tyreR'], ['wheelE', 'tyreE']];
  for (const z of [1, 6]) out.push(['reifen', ...sets.map((w) => [['2926', 0, 0, z, 1], ['*', ...w]]), ...(z === 1 ? [0] : [5]).flatMap((b) => [[['3941', -1, 0, b, 0], ['3941', 3, 0, b, 0], ['3003', 1, 0, b, 0]], [['3003', -1, 0, b, 0], ['3003', 3, 0, b, 0], ['3003', 1, 0, b, 0]]])]);
  const light = (x, z, r, role) => [role, ...[['87087', '98138'], ['87087', '6141'], ['4070', '98138']].map(([b, t]) => [[b, x, 5, z, r, 'wand'], [t, x, 5, r ? z + 1 : z - 1, r, 'side']]), ...row(x, 5, z, 1)];
  out.push(['innen', ...slabZ(0, 1, 1, 6)], ['innen', ...slabZ(2, 1, 1, 6)]);
  for (const z of [0, 2, 4, 6]) out.push(['dach', ...slab(-1, 4, z, 6, 1)]);
  // Front mit Lichtern und Mund, Seiten, Heck
  out.push(light(-1, 0, 0, 'licht'), light(4, 0, 0, 'licht'), ['wand', ...row(0, 5, 0, 1)], ['auge', ...row(1, 5, 0, 2)], ['wand', ...row(3, 5, 0, 1)], ['wand', ...slab(-1, 5, 1, 6)],
    ['wand', ...col(-1, 5, 3, 4)], ['wand', ...col(4, 5, 3, 4)], light(-1, 7, 2, 'bremse'), light(4, 7, 2, 'bremse'), ['wand', ...row(0, 5, 7, 4)]);
  for (const x of [-1, 1, 3]) out.push(['?wand', [['15068', x, 8, 0, 0]], [['11477', x, 8, 0, 0], ['11477', x + 1, 8, 0, 0]], [['3039', x, 8, 0, 0]], ...slab(x, 8, 0, 2, 1)]);
  // Kabine: Scheibe vorn und an den Seiten
  out.push(['wand', ...row(-1, 8, 2, 1)], ['glas', ...row(0, 8, 2, 4)], ['wand', ...row(4, 8, 2, 1)]);
  for (const x of [-1, 4]) out.push(['glas', ...col(x, 8, 3, 2)], ['wand', ...col(x, 8, 5, 2)]);
  out.push(['wand', ...row(-1, 8, 7, 6)]);
  for (const z of [2, 4, 6]) out.push(['wand', ...slab(-1, 11, z, 6, 1)]);
  // Froschaugen: weiß, innen die Pupille, darüber ein Lid
  for (const [x, p] of [[-1, 0], [3, 3]]) out.push(
    ['auge', [['87087', p, 12, 2, 0, 'rand'], ['98138', p, 12, 1, 0, 'side']], [['87087', p, 12, 2, 0, 'rand'], ['6141', p, 12, 1, 0, 'side']], [['4070', p, 12, 2, 0, 'rand'], ['98138', p, 12, 1, 0, 'side']], ...row(p, 12, 2, 1)],
    ['rand', ...row(p === x ? x + 1 : x, 12, 2, 1)], ['wand', ...row(x, 12, 3, 2)], ['rand', ...row(x, 15, 2, 2, 1)], ['wand', ...row(x, 15, 3, 2, 1)],
    ['?wand', [['15068', x, 16, 2, 0]], [['11477', x, 16, 2, 0], ['11477', x + 1, 16, 2, 0]], ...slab(x, 16, 2, 2, 1)]);
  // Rundes Heck, Antenne
  for (const x of [-1, 1, 3]) out.push(['?wand', [['15068', x, 12, 6, 2]], [['11477', x, 12, 6, 2], ['11477', x + 1, 12, 6, 2]], [['3039', x, 12, 6, 2]], ...slab(x, 12, 6, 2, 1)]);
  out.push(['?dach', [['4032', 1, 12, 4, 0]], ...slab(1, 12, 4, 2, 1)], ['?dach', [['3062', 1, 13, 4, 0]], [['3005', 1, 13, 4, 0]]], ['?dach', [['3062', 1, 16, 4, 0]], [['3005', 1, 16, 4, 0]]], ['?bremse', [['4589', 1, 19, 4, 0]], [['6141', 1, 19, 4, 0]], [['3024', 1, 19, 4, 0]]]);
  return out;
}
/** Reisemobil mit Aufstelldach: zweifarbig, Scheinwerfer als Augen, Brett auf dem Dach. Eigene Figur. */
function reisemobil() {
  const out = [AXLES(2, 1), AXLES(10, 10)], w = (role, ...ways) => out.push([role, ...ways]), sides = (role, y, z, n) => { for (const x of [-1, 4]) w(role, ...col(x, y, z, n)); };
  for (const [z, n] of [[1, 6], [7, 6]]) for (const x of [0, 2]) w('innen', ...slabZ(x, 1, z, n));
  for (let z = 0; z < 14; z += 2) w('unten', ...slab(-1, 4, z, 6, 1));
  // Gesicht: zwei Scheinwerfer mit Pupille, dazwischen der Grill
  for (const [x, p] of [[-1, 0], [4, 3]]) { w('rand', ...row(x, 5, 0, 1)); w('auge', ...[['87087', '98138'], ['87087', '6141'], ['4070', '98138']].map(([b, t]) => [[b, p, 5, 0, 0, 'rand'], [t, p, 5, -1, 0, 'side']]), ...row(p, 5, 0, 1)); }
  w('unten', ...row(1, 5, 0, 2)); w('wand', ...slab(-1, 5, 1, 6)); w('innen', ...row(0, 5, 4, 4)); w('innen', ...row(0, 5, 8, 4));
  sides('wand', 5, 3, 6); sides('wand', 5, 9, 4); out.push(LIGHT(-1, 13, 2, 'bremse'), LIGHT(4, 13, 2, 'bremse')); w('wand', ...row(0, 5, 13, 4));
  // Runde Haube, darüber ein durchgehender Zierstreifen
  for (const x of [-1, 1, 3]) w('?wand', [['15068', x, 8, 0, 0]], [['11477', x, 8, 0, 0], ['11477', x + 1, 8, 0, 0]], [['3039', x, 8, 0, 0]], ...slab(x, 8, 0, 2, 1));
  w('wand', ...slab(-1, 8, 2, 6, 1)); w('wand', ...slab(-1, 9, 2, 6, 1));
  w('wand', ...row(-1, 8, 4, 6)); sides('wand', 8, 5, 4); sides('wand', 8, 9, 5); w('innen', ...row(0, 8, 8, 4)); w('wand', ...row(0, 8, 13, 4));
  w('koffer', ...slab(-1, 11, 4, 6, 1)); for (const x of [-1, 4]) w('koffer', ...col(x, 11, 6, 6, 1)); w('innen', ...row(0, 11, 8, 4, 1)); w('koffer', ...slab(-1, 11, 12, 6, 1));
  // Oben hell, mit Scheiben ringsum
  for (const y of [12, 15]) { sides('rand', y, 4, 1); w('glas', ...row(0, y, 4, 4)); sides('glas', y, 5, 2); sides('rand', y, 7, 2); w('innen', ...row(0, y, 8, 4)); sides(y === 12 ? 'rand' : 'glas', y, 9, 3); sides('rand', y, 12, 2); w(y === 12 ? 'rand' : 'glas', ...row(0, y, 13, 4)); }
  for (let z = 4; z < 14; z += 2) w('rand', ...slab(-1, 18, z, 6, 1));
  // Aufstelldach, vorn schräg, und daneben das Brett
  for (const x of [1, 3]) w('?wand', [['3039', x, 19, 5, 0]], [['3040', x, 19, 5, 0], ['3040', x + 1, 19, 5, 0]], ...slab(x, 19, 5, 2, 1));
  w('wand', ...slab(1, 19, 7, 4)); w('glas', ...slab(1, 19, 9, 4)); w('wand', ...slab(1, 19, 11, 4));
  for (const x of [1, 3]) w('rand', ...slabZ(x, 22, 7, 6, 1));
  for (const z of [7, 9, 11]) for (const x of [1, 3]) w('?rand', [['3068', x, 23, z, 0]], [['3069', x, 23, z, 0], ['3069', x, 23, z + 1, 0]]);
  w('koffer', ...slabZ(-1, 19, 5, 4, 1)); w('koffer', ...slabZ(-1, 19, 9, 4, 1)); w('koffer', ...slabZ(-1, 20, 7, 4, 1));
  for (const [z, r] of [[5, 0], [11, 2]]) w('?koffer', [['15068', -1, 20, z, r]], [['11477', -1, 20, z, r], ['11477', 0, 20, z, r]], ...slab(-1, 20, z, 2, 1));
  return out;
}
/** Kamerawagen nach einem Bild: Kastenwagen mit Augen in der Frontscheibe, Radkästen, Lampen, Gitter und Kamera auf dem Dach. */
function kamerawagen() {
  const out = [], w = (role, ...ways) => out.push([role, ...ways]), both = (f) => { for (const x of [0, 7]) f(x, x ? 1 : 3); };
  const long = (role, y, z, n, h) => both((x) => w(role, ...col(x, y, z, n, h))), tile = (role, x, y, z, n) => w(role, [[{ 1: '3070', 2: '3069', 4: '2431' }[n], x, y, z, 0]], ...row(x, y, z, n, 1));
  const tileZ = (role, x, y, z) => w(role, [['3069', x, y, z, 1]], ...col(x, y, z, 2, 1));
  // Fahrgestell: Räder auf Steinen mit Pin, darüber durchgehende Platten
  for (const z of [2, 13]) for (const [x, r] of [[2, 3], [4, 1]]) w('dach', [['pin22', x, 0, z, r], ['*', 'wheelM', 'tyreL']]);
  w('dach', ...slab(2, 0, 7, 4)); w('dach', ...slab(2, 0, 10, 4));
  for (const x of [2, 4]) for (const [z, n] of x === 2 ? [[-1, 8], [7, 3], [10, 8]] : [[-1, 6], [5, 4], [9, 5], [14, 4]]) w('dach', ...slabZ(x, 3, z, n, 1));
  w('wand', ...slab(0, 4, -1, 8, 1)); for (const z of [1, 3, 12, 14]) w('dach', ...slab(2, 4, z, 4, 1));
  for (const z of [5, 7, 9]) w('dach', ...slab(0, 4, z, 8, 1)); w('dach', ...row(0, 4, 11, 8, 1)); w('dach', ...slab(0, 4, 16, 8, 1));
  // Stoßstange, Radkästen, Schweller, Rücklichter
  w('wand', ...row(0, 5, -1, 8)); w('innen', ...slab(2, 5, 1, 4)); w('innen', ...slab(2, 5, 7, 4)); w('innen', ...slab(2, 5, 13, 4));
  for (const z of [0, 11]) both((x) => w('dach', [['3455', x, 5, z, 1]]));
  long('wand', 5, 6, 3); long('dach', 5, 9, 1); long('wand', 5, 10, 1);
  both((x) => w('bremse', [['87087', x, 5, 17, 2, 'wand'], ['98138', x, 5, 18, 2, 'side']], [['87087', x, 5, 17, 2, 'wand'], ['6141', x, 5, 18, 2, 'side']], ...row(x, 5, 17, 1))); w('wand', ...row(1, 5, 17, 6));
  for (const z of [-1, 1, 3, 5, 7, 10, 12, 14, 16]) w('wand', ...slab(0, 8, z, 8, 1)); w('dach', ...row(0, 8, 9, 8, 1));
  // Trittkante mit zwei Hupen
  for (const x of [0, 4]) tile('wand', x, 9, -1, 4);
  both((x) => { w('wand', ...row(x, 9, 0, 1, 1)); w('dach', [['87087', x, 10, 0, 0, 'wand'], ['3062', x, 10, -1, 0, 'side']], [['87087', x, 10, 0, 0, 'wand'], ['6141', x, 10, -1, 0, 'side']], ...row(x, 10, 0, 1)); w('?wand', [['3070', x, 13, 0, 0]]); tileZ('wand', x, 9, 1); tile('wand', x ? 6 : 1, 9, 0, 1); });
  // Haube: vorn schmal mit Nase, nach hinten breiter
  w('wand', ...row(2, 9, 0, 4)); w('wand', ...row(2, 12, 0, 1)); w('wand', ...row(5, 12, 0, 1));
  w('dach', [['11211', 3, 12, 0, 0, 'wand'], ['15573', 3, 12, -1, 0, 'side', 'wand'], ['98138', 3.5, 12, -1, 0, 'lift']], ...row(3, 12, 0, 2));
  for (const y of [9, 12]) {
    // Schräge Flanken aus je drei Keilplatten, sonst aus Keilsteinen oder gestuft
    for (const [p, q, x, z] of [['24299', 'wedgeL', 1, 1], ['24307', 'wedgeR', 5, 1], ['24299', 'wedgeL', 0, 3], ['24307', 'wedgeR', 6, 3]]) w('wand', [0, 1, 2].map((i) => [p, x, y + i, z, 0]), [[q, x, y, z, 0]], ...(z === 1 ? col(x === 1 ? 2 : 5, y, z, 2) : slabZ(x, y, z, 2)));
    w('innen', ...slab(3, y, 1, 2)); w('innen', ...slab(2, y, 3, 4));
    w('innen', ...row(1, y, 5, 6)); long('wand', y, 5, y === 12 ? 3 : 4);
  }
  both((x, r) => w('wand', [['87087', x, 12, 8, r], ['98138', x ? 8 : -1, 12, 8, r, 'side']], ...row(x, 12, 8, 1))); // Türgriff
  tile('wand', 2, 15, 0, 4); w('wand', ...slab(3, 15, 1, 2, 1)); w('dach', [['14769', 3, 16, 1, 0]], [['4032', 3, 16, 1, 0]], ...slab(3, 16, 1, 2, 1));
  for (const x of [2, 5]) { tileZ('wand', x, 15, 1); w('wand', ...row(x, 15, 3, 1, 1)); } for (const x of [1, 6]) tile('wand', x, 15, 3, 1); tile('wand', 3, 15, 3, 2);
  tile('wand', 1, 15, 4, 2); tile('wand', 5, 15, 4, 2); tile('wand', 3, 15, 4, 2);
  // Aufbau unten, schwarzer Streifen hinter der Tür und ganz hinten
  for (const y of [9, 12]) { w('dach', ...row(0, y, 9, 8).slice(y === 9 ? 0 : 1)); long('wand', y, 10, 7); long('dach', y, 17, 1); w('wand', ...row(1, y, 17, 6)); }
  w('innen', ...row(1, 15, 5, 6, 1)); long('wand', 15, 4, 2, 1);
  both((x) => w('dach', [['3023', x ? 7 : -1, 15, 6, 0], ['3005', x ? 8 : -1, 16, 6, 0], ['3070', x ? 8 : -1, 19, 6, 0]], [['3023', x ? 7 : -1, 15, 6, 0], ['3005', x ? 8 : -1, 16, 6, 0]], ...row(x, 15, 6, 1, 1))); // Spiegel
  long('wand', 15, 7, 2, 1); w('dach', ...row(0, 15, 9, 8, 1)); long('wand', 15, 10, 7, 1); long('dach', 15, 17, 1, 1); w('wand', ...row(1, 15, 17, 6, 1));
  // Frontscheibe: außen schräg, in der Mitte die Augen
  both((x) => w('dach', [['4460', x, 16, 4, 0]], ...row(x, 16, 5, 1).map((l) => [...l, ['3005', x, 19, 5, 0], ['3005', x, 22, 5, 0]])));
  w('dach', ...row(1, 16, 5, 2, 1)); w('rand', ...row(3, 16, 5, 2, 1)); w('dach', ...row(5, 16, 5, 2, 1)); // der Mund ist eine weiße Linie
  w('dach', ...row(1, 17, 5, 1)); w('dach', ...row(6, 17, 5, 1));
  for (const x of [2, 4]) w('rand', ...['18674', '4032'].map((p) => [['11211', x, 17, 5, 0, 'dach'], [p, x, 17, 4, 0, 'side'], ...(p === '18674' ? [['98138', x + 0.5, 18.25, 4, 0, 'lift', 'dach']] : [])]), ...row(x, 17, 5, 2));
  w('dach', ...row(1, 20, 5, 6)); w('dach', ...row(1, 23, 5, 1, 1)); w('rand', ...row(2, 23, 5, 1, 1)); w('dach', ...row(3, 23, 5, 2, 1)); w('rand', ...row(5, 23, 5, 1, 1)); w('dach', ...row(6, 23, 5, 1, 1)); w('dach', ...row(1, 24, 5, 6, 1));
  // Seitenfenster, Türsäule, Trennwand
  both((x, r) => w('dach', [['60593', x, 16, 6, r]], ...col(x, 16, 6, 2).map((l) => [...l, ...col(x, 19, 6, 2)[0], ...col(x, 22, 6, 2)[0]])));
  for (const [i, y] of [16, 19, 22].entries()) { long('wand', y, 8, 1); w('dach', ...row(0, y, 9, 8).slice(i % 2)); long('wand', y, 10, 6); }
  // Heck mit Kasten, der hinten übersteht
  long('wand', 16, 16, 1); long('dach', 16, 17, 1); w('wand', ...row(1, 16, 17, 6));
  w('wand', [['3032', 1, 19, 16, 0]], [['3020', 1, 19, 16, 1], ['3020', 3, 19, 16, 1], ['3020', 5, 19, 16, 1]]); long('wand', 19, 16, 1, 1); long('dach', 19, 17, 1, 1);
  long('wand', 20, 16, 1); long('dach', 20, 17, 1); w('innen', ...row(1, 20, 17, 6)); w('wand', ...slab(0, 20, 18, 8));
  for (const y of [23, 24]) { long('wand', y, 16, 1, 1); long('dach', y, 17, 1, 1); w('innen', ...row(1, y, 17, 6, 1)); w('wand', ...slab(0, y, 18, 8, 1).slice(y - 23)); }
  // Dach
  for (const z of [4, 6, 10, 12, 14, 16, 18]) w('wand', ...slab(0, 25, z, 8, 1)); w('wand', ...row(0, 25, 8, 8, 1)); w('dach', ...row(0, 25, 9, 8, 1));
  for (const x of [0, 4]) for (const z of [4, 12]) w('dach', [['3035', x, 26, z, 1]], [['3031', x, 26, z, 0], ['3031', x, 26, z + 4, 0]], [0, 2].flatMap((a) => [0, 4].map((b) => ['3020', x + a, 26, z + b, 1])));
  for (const x of [0, 4]) tile('dach', x, 27, 4, 4);
  w('dach', ...slab(1, 27, 5, 6, 1));
  for (const x of [1, 6]) w('licht', ...['98138', '6141'].map((p) => [['87087', x, 28, 5, 0, 'dach'], [p, x, 28, 4, 0, 'side']]), ...row(x, 28, 5, 1));
  w('dach', [['3701', 2, 28, 5, 0]], ...row(2, 28, 5, 4)); w('dach', ...row(2, 28, 6, 4)); tile('dach', 2, 31, 5, 4);
  // Kamera
  w('dach', [['4032', 3, 31, 6, 0]], ...slab(3, 31, 6, 2, 1));
  w('gitter', [['11211', 3, 32, 6, 0, 'dach'], ['15573', 3, 32, 5, 0, 'side', 'dach'], ['98138', 3.5, 32, 5, 0, 'lift']], ...row(3, 32, 6, 2));
  w('dach', ...row(3, 32, 7, 2)); w('?dach', [['85984', 3, 35, 6, 0]]); w('?dach', [['60478', 3, 35, 7, 2]]);
  // Lüftungsgitter in zwei Bahnen, hinten glatt
  for (const x of [1, 2, 5, 6]) for (const z of [8, 10, 12, 14]) w('?gitter', [['2412', x, 27, z, 1]], [['3069', x, 27, z, 1]]);
  for (const x of [0, 2, 4, 6]) for (const z of [16, 18]) w('?dach', [['3068', x, 27, z, 0]], [['3069', x, 27, z, 0], ['3069', x, 27, z + 1, 0]]);
  return out;
}
export const HAND = { katze, hund, blume, pilz, knubbel, brummel, reisemobil, kamerawagen };
/** Bis zu welcher Größe die Vorlage gilt. */
export const UPTO = { brummel: 1, reisemobil: 1, kamerawagen: 2 };
/** Setzt eine Vorlage. Nimmt für jeden Schritt die Möglichkeit, deren Farben am besten passen. */
export function build(s, kind, rand, apart) {
  for (const [name, ...ways] of HAND[kind](rand)) {
    const maybe = name[0] === '?', role = maybe ? name.slice(1) : name; let best = null, min = 9;
    for (const [i, way] of ways.entries()) {
      const n = s.pieces.length; let ok = true, bad = 0, buy = 0;
      for (const [p, x, y, z, r, more, tint] of way) {
        if (p === '*') { // Räder und Reifen an den Halter davor
          const k = s.pieces.length; if (!s.mount(k - 1, [x, y], 'felge') || (!s.free && !s.few && s.pieces.slice(k).some((a) => s.left(a.p, a.c) < 0))) { ok = false; break; }
          if (s.few) buy += s.pieces.slice(k).filter((a) => s.left(a.p, a.c) < 0).length; continue;
        }
        const o = tint ?? (more && more !== 'side' && more !== 'lift' ? more : role), c = s.stock[p] || s.free || s.few ? s.color(p, o) : null;
        if (!c) { ok = false; break; }
        const a = { p, c: c.c, x, y, z, r, o, ...(c.any && { any: true }), ...(more === 'side' && { side: true }), ...(more === 'lift' && { side: true, lift: 1 }) };
        if ((y > 0 || a.side) && !s.held(a).length) { ok = false; break; }
        if (c.missing && s.few) buy++;
        bad = Math.max(bad, apart(c.c, s.scheme[o] ?? 'weiss')); s.add(a);
      }
      const cost = bad * (s.free ? 0 : 1) + i * 0.012 + buy * 0.08;
      if (ok && cost < min && !(maybe && bad > 0.16)) { min = cost; best = s.pieces.slice(n); }
      s.undo(n);
    }
    if (best) for (const a of best) s.add(a); else if (!maybe) return `hand ${name} ${JSON.stringify(ways[0])}`;
  }
  return null;
}
