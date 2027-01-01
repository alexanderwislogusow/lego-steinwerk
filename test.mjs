import { attempt, check, steps, replace, missing, KINDS, isBig, stockColor } from './src/engine.js';
import { readList, change, PARTS, writeList, ANY } from './src/catalog.js';
import start from './src/start.js';
const load = (t) => { const s = {}, l = readList(t); if (l.bad.length) throw Error(l.bad); for (const i of l.items) change(s, i.ids[0], i.color, i.n); return s; };
const box = (k) => { const s = {}; for (const P of PARTS) if (P.gen) { const n = Math.ceil((P.gen === 'box' ? 40 : 12) * k / Math.sqrt(P.w * P.d)); for (const c of ['rot', 'weiss', 'blau', 'egal']) change(s, P.id, c, n); } return s; };
const few = { 3001: { egal: 60 }, 3003: { egal: 40 }, 3004: { egal: 60 }, 3010: { egal: 30 }, 3005: { egal: 20 }, 3020: { egal: 30 }, 3022: { egal: 20 } };
const stocks = { foto: load(start), kiste: box(1), klein: box(0.25), nurSteine: few, leer: {} };
const kinds = process.argv[2]?.split(',') ?? KINDS; // z. B. node test.mjs burg,dino
let bad = 0; const fail = (...a) => { bad++; if (bad < 15) console.log('FEHLER', ...a); };
for (const [name, stock] of Object.entries(stocks)) for (const kind of kinds) for (const size of [0, 1, 2]) for (const free of [false, true]) {
  const t = performance.now(), N = isBig(kind) ? 6 : 30; let ok = 0, sum = 0, rep = 0, repOk = 0;
  for (let seed = 1; seed <= N; seed++) {
    const m = attempt({ kind, size, stock, free, seed: seed * 101 });
    if (!m) continue;
    ok++; sum += m.pieces.length;
    for (const e of check(m.pieces, free ? null : stock)) fail(name, kind, size, e);
    if (!free && missing(m.pieces, stock).length) fail('fehlt doch');
    const st = steps(m.pieces);
    if (st.flat().sort((a, b) => a - b).some((v, i) => v !== i) || st.flat().length !== m.pieces.length) fail('Schritte unvollständig');
    const again = st.flat().map((i) => m.pieces[i]); for (const e of check(again)) fail('Schrittfolge', e);
    if (!free) { const i = (seed * 7) % m.pieces.length, a = m.pieces[i], s2 = structuredClone(stock), c = stockColor(a);
      const used = m.pieces.filter((b) => b.p === a.p && stockColor(b) === c).length;
      change(s2, a.p, c, used - 1 - s2[a.p][c]); rep++;
      const r = replace(m.pieces, i, s2); if (r) { repOk++; if (m.pieces.filter((b) => !r.pieces.includes(b)).length !== 1) fail('Ersatz kopiert alte Teile'); for (const e of check(r.pieces, s2)) fail('Ersatz', name, kind, e); } }
  }
  console.log(name.padEnd(10), kind.padEnd(8), size, free ? 'frei' : 'nur ', `ok ${ok}/${N}`, 'Teile', ok ? Math.round(sum / ok) : '-', rep ? `Ersatz ${repOk}/${rep}` : '', Math.round((performance.now() - t) / N) + 'ms');
  if (free && !ok && !(kind === 'totem')) fail('frei geht nicht', name, kind, size);
}
const a = load(start); if (JSON.stringify(load(writeList(a))) !== JSON.stringify(a)) fail('Liste rundreise');
if (!check([{ p: '3001', c: 'rot', x: 0, y: 0, z: 0, r: 0 }, { p: '3001', c: 'rot', x: 9, y: 0, z: 0, r: 0 }]).length) fail('Prüfung zu lasch');
if (!check([{ p: '3001', c: 'rot', x: 0, y: 0, z: 0, r: 0 }, { p: '3001', c: 'rot', x: 1, y: 2, z: 0, r: 0 }]).length) fail('Prüfung zu lasch');
/* Sonderteile: seitlich nur an einer seitlichen Noppe, Überhang greift nur innen, auf Fliesen hält nichts */
{
  const t = (p, x, y, z, r = 0, more) => ({ p, c: 'rot', x, y, z, r, ...more }), good = (n, ...l) => { const e = check(l); if (e.length) fail(n, e); }, wrong = (n, ...l) => { if (!check(l).length) fail('Prüfung zu lasch:', n); };
  const lamp = (r, x, z) => t('98138', x, 0, z, r, { side: true });
  good('Lampe', t('87087', 0, 0, 0, 3), lamp(3, -1, 0)); wrong('Lampe auf falscher Seite', t('87087', 0, 0, 0, 1), lamp(3, -1, 0)); wrong('Lampe an glatter Wand', t('3005', 0, 0, 0), lamp(3, -1, 0));
  good('Lampen auf zwei Seiten', t('47905', 0, 0, 0, 0), lamp(0, 0, -1), lamp(2, 0, 1)); wrong('Lampe vor ihrem Stein', lamp(3, -1, 0), t('87087', 0, 0, 0, 3));
  good('umgekehrt', t('3005', 0, 0, 1), t('3665', 0, 3, 0, 0), t('3005', 0, 6, 0)); wrong('umgekehrt falsch herum', t('3005', 0, 0, 0), t('3665', 0, 3, 0, 0));
  wrong('Stein auf Fliese', t('3001', 0, 0, 0), t('3068', 0, 3, 0), t('3003', 0, 4, 0)); good('Tor', t('3005', 0, 0, 0), t('3005', 3, 0, 0), t('3659', 0, 3, 0)); wrong('Tor nur in der Mitte', t('3004', 1, 0, 0), t('3659', 0, 3, 0));
  // Aus beiden Kisten müssen die Sonderteile auch wirklich vorkommen.
  const { readLots, apply } = await import('./src/sets.js'), stock = {}; for (const nr of ['10698', '10696']) apply(stock, { lots: readLots((await import(`./public/sets/${nr.slice(-2)}.js`)).default[nr][3]) }, 1);
  for (const [kind, least] of [['haus', 5], ['auto', 3], ['burg', 25], ['villa', 20], ['lkw', 30], ['schiff', 15], ['flugzeug', 40], ['dino', 35]]) { const m = attempt({ kind, size: 1, stock, seed: 77 }) ?? attempt({ kind, size: 1, stock, seed: 78 }), n = m?.pieces.filter((a) => !PARTS.find((p) => p.id === a.p).gen).length ?? 0; if (n < least) fail('kaum Sonderteile', kind, n); }
}
/* Sets */
{
  const { cleanNr, readLots, known, apply } = await import('./src/sets.js');
  for (const [a, b] of [['10698', '10698'], ['10698-1', '10698'], ['Nr. 10 698', '10698'], ['375-2', '375-2'], ['abc', ''], ['', '']]) if (cleanNr(a) !== b) fail('Setnummer', a, cleanNr(a));
  for (const [nr, count, min] of [['10698', 790, 745], ['10696', 484, 450]]) {
    const s = (await import(`./public/sets/${nr.slice(-2)}.js`)).default[nr], lots = readLots(s[3]), stock = load(start), before = JSON.stringify(stock);
    if (s[2] !== count || known({ lots }) < min || known({ lots }) > count || lots.length !== s[3].split(',').length) fail('Set', nr, known({ lots }));
    apply(stock, { lots }, 1); if (!attempt({ kind: 'haus', size: 0, stock, seed: 5 })) fail('Haus aus Set', nr);
    apply(stock, { lots }, -1); if (Object.entries(JSON.parse(before)).some(([id, c]) => Object.entries(c).some(([k, n]) => stock[id]?.[k] !== n)) || Object.keys(stock).length !== Object.keys(JSON.parse(before)).length) fail('Set entfernen', nr);
  }
}
/* Katalog: keine Nummer doppelt. Alte Sets bekommen nur neue Teile dazu, und das nur einmal. */
{
  if (new Set(PARTS.map((p) => p.id)).size !== PARTS.length) fail('Teil doppelt im Katalog');
  const { fresher, readLots, readRest } = await import('./src/sets.js'), { MORE } = await import('./src/more.js'), fresh = new Set(MORE.map((p) => p.id));
  globalThis.document = { baseURI: new URL('./public/', import.meta.url).href };
  const f = await fresher({ nr: '10698' }), all = readLots((await import('./public/sets/98.js')).default['10698'][3]);
  if (f.lots.length !== all.filter((l) => fresh.has(l[0])).length || !f.lots.length || await fresher({ nr: '10698', v: f.v })) fail('altes Set ergänzen');
  if (JSON.stringify(readRest('T12 F5')) !== '[["Technic",12],["Figuren und Zubehör",5]]' || readRest(undefined).length) fail('Rest lesen');
}
console.log('Fehler:', bad); if (bad) process.exit(1);
