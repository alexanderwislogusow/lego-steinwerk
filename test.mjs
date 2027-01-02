import { attempt, check, steps, replace, missing, KINDS, isBig, stockColor } from './src/engine.js';
import { readList, change, PARTS, PART, writeList, ANY } from './src/catalog.js';
import start from './src/start.js';
const load = (t) => { const s = {}, l = readList(t); if (l.bad.length) throw Error(l.bad); for (const i of l.items) change(s, i.ids[0], i.color, i.n); return s; };
const box = (k) => { const s = {}; for (const P of PARTS) if (P.gen) { const n = Math.ceil((P.gen === 'box' ? 40 : 12) * k / Math.sqrt(P.w * P.d)); for (const c of ['rot', 'weiss', 'blau', 'egal']) change(s, P.id, c, n); } return s; };
const few = { 3001: { egal: 60 }, 3003: { egal: 40 }, 3004: { egal: 60 }, 3010: { egal: 30 }, 3005: { egal: 20 }, 3020: { egal: 30 }, 3022: { egal: 20 } };
// Die Kiste und dazu von jedem seltenen Teil ein paar, damit Winkel, Gelenke, Keilplatten und Räder drankommen.
function special() { const s = box(1); for (const P of PARTS) if (!P.gen) for (const c of ['rot', 'weiss', 'egal']) change(s, P.id, c, 8); return s; }
const stocks = { foto: load(start), kiste: box(1), klein: box(0.25), nurSteine: few, sonder: special(), leer: {} };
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
      const r = replace(m.pieces, i, s2); if (r) { repOk++; if (m.pieces.filter((b) => !r.pieces.includes(b)).length > 9) fail('Ersatz kopiert alte Teile'); for (const e of check(r.pieces, s2)) fail('Ersatz', name, kind, e); } }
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
  // Winkel: die Fliese sitzt an der Wand des Winkels. Wand und Fliese brauchen Platz davor.
  const base = [t('3005', 0, 0, 0), t('3005', 0, 3, 0)], arm = t('36841', 0, 6, 0, 0), tag = t('98138', 0, 4.25, -1, 0, { side: true, at: 6 });
  good('Winkel', ...base, arm, tag); wrong('Fliese ohne Winkel', ...base, tag); wrong('Winkel vor einem Stein', t('3004', 0, 0, -1, 1), t('3004', 0, 3, -1, 1), t('36841', 0, 6, 0, 0));
  // Gelenke greifen nur ineinander, nicht an Noppen
  good('Drehteller', t('3003', 0, 0, 0), t('3680', 0, 3, 0), t('3679', 0, 4, 0), t('3003', 0, 5, 0)); wrong('Drehteller ohne Oberteil', t('3003', 0, 0, 0), t('3680', 0, 3, 0), t('3003', 0, 4, 0)); wrong('Oberteil ohne Teller', t('3003', 0, 0, 0), t('3679', 0, 3, 0));
  good('Klappe', t('3022', 0, 0, 0), t('3937', 0, 1, 0), t('6134', 0, 3, 0)); wrong('Klappe falsch herum', t('3022', 0, 0, 0), t('3937', 0, 1, 0), t('6134', 0, 3, 0, 2));
  // Keilplatte: an der fehlenden Ecke ist keine Noppe
  good('Keilplatte', t('3003', 0, 0, 0), t('26601', 0, 3, 0), t('3005', 0, 4, 0)); wrong('Keilplatte an der Ecke', t('3003', 0, 0, 0), t('26601', 0, 3, 0), t('3005', 1, 4, 0));
  // Räder: erst das Rad auf den Halter, dann der passende Reifen
  const on = (p) => ({ p, c: 'schwarz', x: 0.5 - PART[p].w / 2, y: 0, z: 0 - PART[p].d / 2, r: 0, side: true, at: 0 });
  good('Rad', t('2926', 0, 0, 0), on('wheelS'), on('tyreM')); wrong('Reifen ohne Rad', t('2926', 0, 0, 0), on('tyreM')); wrong('falscher Reifen', t('2926', 0, 0, 0), on('wheelS'), on('tyreS')); wrong('Stein im Reifen', t('2926', 0, 0, 0), t('3003', 0, 1, -1), t('3005', 0, 0, -1), on('wheelS'), on('tyreM'));
  // Großes Rad am Pin, breites Teil an zwei seitlichen Noppen, darauf mittig die Pupille
  const pin = (p) => ({ p, c: 'schwarz', x: -PART[p].w / 2, y: 0.875, z: 1 - PART[p].d / 2, r: 3, side: true, at: 0 }), eye = t('18674', 0, 0, -1, 0, { side: true }), dot = t('98138', 0.5, 1.25, -1, 0, { side: true, lift: 1 });
  good('Rad am Pin', t('pin22', 0, 0, 0, 3), pin('wheelM'), pin('tyreL')); wrong('Rad auf der Seite ohne Pin', t('pin22', 0, 0, 0, 1), pin('wheelM')); wrong('Stein im großen Reifen', t('pin22', 0, 0, 0, 3), t('3005', -1, 0, 0), pin('wheelM'), pin('tyreL'));
  good('Auge', t('11211', 0, 0, 0), eye, dot); wrong('Pupille ohne Auge', t('11211', 0, 0, 0), dot); wrong('Auge an glatter Wand', t('3004', 0, 0, 0), eye); wrong('Stein im Auge', t('11211', 0, 0, 0), t('3004', 0, 0, -1), eye);
  if (!attempt({ kind: 'kamerawagen', size: 1, stock: {}, free: true, seed: 3 })?.pieces.some((a) => a.p === 'tyreL')) fail('Kamerawagen ohne Vorlage');
  // Aus beiden Kisten müssen die Sonderteile auch wirklich vorkommen.
  const { readLots, apply } = await import('./src/sets.js'), stock = {}; for (const nr of ['10698', '10696']) apply(stock, { lots: readLots((await import(`./public/sets/${nr.slice(-2)}.js`)).default[nr][3]) }, 1);
  for (const [kind, least] of [['haus', 5], ['auto', 3], ['burg', 25], ['villa', 20], ['lkw', 30], ['schiff', 15], ['flugzeug', 40], ['dino', 35]]) { const m = attempt({ kind, size: 1, stock, seed: 77 }) ?? attempt({ kind, size: 1, stock, seed: 78 }), n = m?.pieces.filter((a) => !PARTS.find((p) => p.id === a.p).gen).length ?? 0; if (n < least) fail('kaum Sonderteile', kind, n); }
}
/* Mit genug Auswahl kommen Keilplatten, Winkel, Gelenke und Reifen wirklich vor. */
for (const [kind, test] of [['flugzeug', (P) => P.full], ['turm', (P) => P.shape === 'bracket'], ['schiff', (P) => P.shape === 'turntop'], ['lkw', (P) => P.shape === 'tyre'], ['auto', (P) => P.shape === 'tyre'], ['villa', (P) => /^hinge/.test(P.shape)]]) {
  let m; for (let i = 1; !m && i < 15; i++) m = attempt({ kind, size: 1, stock: stocks.sonder, seed: i * 31 }); if (!m?.pieces.some((a) => test(PART[a.p]))) fail('Sonderteil fehlt in', kind);
}
/* Wünsche als Text */
{
  const { readWish } = await import('./src/wish.js');
  for (const [t, ...want] of [['mottorad', 'motorrad'], ['großes rotes Motorrad', 'motorrad', 'rot', 2], ['Rennauto', 'auto'], ['Häuser', 'haus'], ['großes Haus', 'villa'], ['kleine gelbe Tulpe', 'blume', 'gelb', 0], ['hell blaue Rakete', 'rakete', 'hellblau'], ['Rosen', 'blume', 'rot'], ['rosa Blumen', 'blume', 'rosa'], ['Hundehütte', 'haus'], ['brauner Hund', 'hund', 'braun'], ['T-Rex', 'dino'], ['Einhorn'], ['Vater'], ['Hamburger'], ['Autobahn'], ['rot', undefined, 'rot']]) {
    const w = readWish(t); if (w.kind !== want[0] || w.color !== want[1] || w.size !== want[2] && t !== 'großes Haus') fail('Wunsch', t, JSON.stringify(w));
  }
  if (readWish(' ') !== null || readWish('Pferd').near !== 'hund') fail('Wunsch leer');
  // Die gewünschte Farbe muss auch im Modell vorherrschen.
  for (const kind of KINDS) { let m; for (let i = 1; !m && i < 15; i++) m = attempt({ kind, size: 1, stock: {}, free: true, color: 'lila', seed: i * 31 }); const n = m?.pieces.filter((a) => a.c === 'lila').length ?? 0; if (n < m?.pieces.length * 0.08) fail('Farbe', kind, n, m?.pieces.length); }
}
/* Kopier-Weg: Antworten einer KI lesen und bauen */
{
  const { readIdea, order } = await import('./src/idea.js');
  const IDEAS = {
    einhorn: 'Hier ist es:\n```\nname Einhorn\nquader gruen x=3-20 y=0-1 z=7-17\nquader weiss x=5-8 y=1-8 z=8-11\nquader weiss x=5-8 y=1-8 z=13-16\nquader weiss x=14-17 y=1-8 z=8-11\nquader weiss x=14-17 y=1-8 z=13-16\nkugel weiss x=11 y=10 z=12 rx=7 ry=4 rz=4\nkugel weiss x=17 y=14 z=12 rx=3 ry=5 rz=3\nkugel weiss x=20 y=18 z=12 rx=4 ry=3 rz=3\nzylinder gelb x=19 z=12 y=20-25 r=1.5-0.5\npunkt schwarz x=21 y=19 z=9\n```\nViel Spaß!',
    hubschrauber: 'quader dunkelgrau x=8-20 y=0-1 z=6-8\nquader dunkelgrau x=8-20 y=0-1 z=16-18\nquader dunkelgrau x=11-13 y=1-4 z=6-18\nquader dunkelgrau x=16-18 y=1-4 z=6-18\nkugel rot x=15 y=8 z=12 rx=7 ry=5 rz=5\nquader rot x=0-10 y=8-10 z=11-13\nquader dunkelgrau x=14-16 y=12-15 z=11-13\nquader schwarz x=3-27 y=15-16 z=11-13\nquader schwarz x=14-16 y=15-16 z=2-22',
    traktor: '* rolle schwarz x=6 y=6 z=2-5 r=6\n* rolle schwarz x=6 y=6 z=15-18 r=6\n* rolle schwarz x=19 y=4 z=3-6 r=4\n* rolle schwarz x=19 y=4 z=14-17 r=4\n* quader dunkelgrau x=4-21 y=4-7 z=5-15\n* quader grün x=10–23 y=7–12 z=6–14'
  };
  const parts = (t) => readIdea(t).parts;
  // Listen in Noppen und Platten: Das Fahrzeug bleibt länger als hoch, die Räder stehen quer.
  { const l = parts('rolle schwarz x=1 y=0 z=3 r=2\nrolle schwarz x=6 y=0 z=3 r=2\nrolle schwarz x=1 y=0 z=11 r=2\nrolle schwarz x=6 y=0 z=11 r=2\nquader schwarz x=1-6 y=0-2 z=3-12\nquader hellgruen x=1-6 y=3-15 z=1-14\nquader schwarz x=1-6 y=16-24 z=4-13');
    if (l.some((g) => g.kind === 'rolle' && g.axis !== 'x')) fail('Räder liegen quer'); if (Math.max(...l.map((g) => g.y[1])) > 14) fail('Fahrzeug zu hoch');
    const g = parts('rolle schwarz x=4 y=3 z=2-4 r=3\nrolle schwarz x=20 y=3 z=2-4 r=3\nrolle schwarz x=4 y=3 z=10-12 r=3\nrolle schwarz x=20 y=3 z=10-12 r=3\nquader rot x=0-24 y=3-8 z=2-12\nquader rot x=6-18 y=8-13 z=2-12\nquader blau x=7-17 y=9-12 z=1-3');
    if (g.some((a) => a.kind === 'rolle' && a.axis !== 'z') || g[4].y[1] !== 8) fail('Auto fälschlich umgerechnet'); }
  // Wenig dazukaufen: richtige Farben, aber deutlich weniger auf der Liste als bei freier Wahl.
  { let few = 0, all = 0; const want = 'zylinder weiss x=12 z=12 y=0-10 r=4\nkugel rot x=12 y=14 z=12 rx=11 ry=8 rz=11';
    const lack = (m) => missing(m.pieces, stocks.kiste).reduce((a, l) => a + l.n, 0);
    for (const kind of ['idee', 'katze', 'hund', 'pilz', 'blume', 'haus', 'auto']) for (const seed of [1, 2, 3, 4]) {
      const req = { kind, size: 0, stock: stocks.kiste, seed, ...(kind === 'idee' && { idea: parts(want) }) }, a = attempt({ ...req, free: 'few' }), b = attempt({ ...req, free: true });
      if (a) for (const e of check(a.pieces)) fail('Dazukaufen', kind, e); if (a && b) { few += lack(a); all += lack(b); }
      const l = attempt({ ...req, stock: {}, free: 'few' }); if (l) for (const e of check(l.pieces)) fail('Dazukaufen leer', kind, e);
    }
    console.log('Dazukaufen', few, 'statt', all); if (!few || few > all * 0.75) fail('Dazukaufen spart nicht', few, all); }
  // Tupfen: als eigenes Wort und aus vielen einzelnen Kugeln, immer gleich groß.
  const cap = 'zylinder weiss x=12 z=12 y=0-8 r=3\nkugel rot x=12 y=13 z=12 rx=11 ry=8 rz=11\n', balls = [[12, 21, 12], [7, 17, 6], [17, 18, 7], [4, 13, 12], [20, 13, 13], [12, 15, 4]].map(([x, y, z], i) => `kugel weiss x=${x} y=${y} z=${z} r=${1.5 + (i % 3) * 0.7}`).join('\n');
  if (parts('tupfen weiß auf=rot n=9')[0]?.spots !== 9 || parts('tupfen weiss auf=rot n=9')[0].on !== 'rot' || parts('Tupfen blau')[0]?.c !== 'blau') fail('Tupfen lesen');
  for (const t of ['tupfen weiss auf=rot n=9', balls]) for (const size of [0, 1, 2]) for (const [st, fr] of [[{}, true], [stocks?.kiste ?? {}, false]]) {
    const m = attempt({ kind: 'idee', idea: parts(cap + t), size, stock: st, free: fr, seed: 5 }); if (!m) { if (fr) fail('Tupfen baut nicht', size); continue; }
    for (const e of check(m.pieces, fr ? null : st)) fail('Tupfen', e);
    if (fr && size < 2) { const l = m.pieces.filter((p) => p.c === 'weiss' && p.y > m.pieces.reduce((a, q) => Math.max(a, q.y), 0) * 0.45); if (l.length < 5) fail('Zu wenig Tupfen', size, l.length); }
  }
  if (readIdea(IDEAS.einhorn).name !== 'Einhorn' || parts(IDEAS.einhorn).length !== 10 || parts(IDEAS.traktor).at(-1).c !== 'gruen') fail('Idee lesen');
  if (parts(order('Hund')).length || parts(order('Hund', stocks.kiste)).length || parts(order('Hund') + '\n' + IDEAS.einhorn).length !== 10 || parts('Das kann ich leider nicht.').length) fail('Auftrag in der Antwort');
  for (const [k, t] of Object.entries(IDEAS)) for (const size of [0, 1, 2]) for (const free of [true, false]) {
    const stock = free ? {} : stocks.kiste; let ok = 0;
    for (let seed = 1; seed < 4; seed++) { const m = attempt({ kind: 'idee', idea: parts(t), size, stock, free, seed: seed * 77 }); if (!m) continue; ok++; if (m.kept < 0.7) fail('Idee verliert zu viel', k, size, m.kept); for (const e of check(m.pieces, free ? null : stock)) fail('Idee', k, e); if (steps(m.pieces).flat().length !== m.pieces.length) fail('Idee Schritte'); }
    if (free && !ok) fail('Idee geht nicht', k, size);
  }
  // Auch Unsinn darf nicht abstürzen, und was entsteht, muss halten.
  let r = 7; const rnd = (n) => (r = (r * 48271) % 2147483647) % n;
  for (let i = 0; i < 60; i++) {
    const l = Array.from({ length: 1 + rnd(9) }, () => { const v = () => rnd(30) - 3, c = ['rot', 'weiss', 'blau', 'quark'][rnd(4)]; return [`quader ${c} x=${v()}-${v()} y=${v()}-${v()} z=${v()}-${v()}`, `kugel ${c} x=${v()} y=${v()} z=${v()} rx=${rnd(9)} ry=${rnd(9)} rz=${rnd(9)}`, `zylinder ${c} x=${v()} z=${v()} y=${v()}-${v()} r=${rnd(8)}-${rnd(8)}`, `rolle ${c} x=${v()} y=${v()} z=${v()}-${v()} r=${rnd(8)}`, `punkt ${c} x=${v()} y=${v()} z=${v()}`][rnd(5)]; }).join('\n'), p = parts(l);
    if (!p.some((g) => g.kind !== 'punkt')) continue;
    const m = attempt({ kind: 'idee', idea: p, size: rnd(2), stock: {}, free: true, seed: i + 1 }); if (m) for (const e of check(m.pieces)) fail('Idee Zufall', e);
  }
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
/* Sets nach Namen suchen: jede gefundene Nummer muss es geben. */
{
  globalThis.document = { baseURI: new URL('./public/', import.meta.url).href };
  const { searchSets } = await import('./src/names.js'), { findSet } = await import('./src/sets.js');
  for (const [q, nr] of [['Ninjago', '70670'], ['drache ninjago', '71753'], ['10698', '10698'], ['Polizei 2022', '60316'], ['millennium falcon', '75192']]) {
    const l = await searchSets(q); if (!l.some((x) => x.nr === nr)) fail('Suche', q, l.length);
    for (const x of l.slice(0, 5)) if ((await findSet(x.nr))?.name.replace(/\s+/g, ' ') !== x.name) fail('Suche findet falsches Set', x.nr);
  }
  if ((await searchSets('lego set')).length || (await searchSets('qqqq')).length) fail('Suche findet zu viel');
}
/* Katalog: keine Nummer doppelt. Alte Sets bekommen nur neue Teile dazu, und das nur einmal. */
{
  if (new Set(PARTS.map((p) => p.id)).size !== PARTS.length) fail('Teil doppelt im Katalog');
  const { fresher, readLots, findSet, boxed, apply } = await import('./src/sets.js'), { MORE } = await import('./src/more.js'), fresh = new Set(MORE.map((p) => p.id));
  globalThis.document = { baseURI: new URL('./public/', import.meta.url).href };
  const all = (await findSet('10698')).lots, sum = (l) => l.reduce((a, b) => a + b[2], 0), old = readLots((await import('./public/sets/98.js')).default['10698'][3]).filter((l) => !fresh.has(l[0]));
  const f = await fresher({ nr: '10698', lots: old }), g = await fresher({ nr: '10698', v: 2, lots: [...old, ['wheelS', 'rot', 3]] });
  if (sum(f.lots) !== sum(all) || sum(f.more) !== sum(all) - sum(old) || await fresher({ nr: '10698', v: f.v, lots: [] })) fail('altes Set ergänzen');
  if (!g.more.some((l) => l[0] === 'wheelS' && l[2] === -3) || g.lots.some((l) => l[0] === 'wheelS' && l[1] === 'rot') || !g.lots.some((l) => l[0] === '2926')) fail('Räder umsortieren');
  // Sonderteile: jedes Teil im Karton zählt, auch die der Figuren, und der Generator stört sich nicht daran.
  for (const [nr, n] of [['71788', 64], ['10698', 790], ['10696', 484], ['42083', 3600], ['75192', 7541]]) { const q = await findSet(nr); if (!q || q.count > boxed(q) || q.count < n - 5) fail('Set nicht vollständig', nr, q?.count, q && boxed(q)); for (const [id] of q.lots) if (!PART[id]?.name || !PART[id].group) fail('Teil ohne Namen', id); }
  const bike = await findSet('71788'), box = {}; apply(box, bike, 1); const text = writeList(box), odd = bike.lots.find((l) => l[0].startsWith('x:'))[0], name = PART[odd].name;
  delete PART[odd]; if (JSON.stringify(load(text)) !== JSON.stringify(box) || PART[odd]?.name !== name) fail('Liste mit Sonderteilen');
  const half = await fresher({ nr: '71788', v: 3, lots: readLots((await import('./public/sets/88.js')).default['71788'][3]) }); if (sum(half.lots) !== 64) fail('Sonderteile nachtragen', sum(half.lots));
  if (!attempt({ kind: 'haus', size: 0, stock: { ...stocks.kiste, ...box }, seed: 5 })) fail('Haus mit Sonderteilen');
  apply(box, bike, -1); if (Object.keys(box).length) fail('Sonderteile entfernen');
}
/* Bauen mit Sonderteilen: aus, nur eigene, alle */
{
  const { findSet, apply } = await import('./src/sets.js'), own = {}; for (const nr of ['71788', '71741']) apply(own, await findSet(nr), 1);
  const stock = { ...stocks.kiste, ...Object.fromEntries(Object.entries(own).filter(([id]) => PART[id].extra)) }, odd = (m) => m.pieces.filter((a) => PART[a.p].extra), men = (m) => m.pieces.filter((a) => PART[a.p].shape === 'legs').length;
  for (const kind of kinds) for (const size of [0, 1, 2]) for (const special of ['', 'mine', 'all']) for (const [st, free] of [[stock, false], [stock, true], [{}, true]]) {
    let m; for (let i = 1; !m && i < 12; i++) m = attempt({ kind, size, stock: st, free, special, seed: i * 31 }); if (!m) { if (free && kind !== 'totem') fail('Sonderteile: geht nicht', kind, size, special); continue; }
    for (const e of check(m.pieces, free ? null : st, special === 'all')) fail('Sonderteile', kind, special, e);
    const buy = missing(m.pieces, st).filter((l) => PART[l.p].extra).length, n = odd(m).length;
    if (special !== 'all' && buy) fail('Sonderteile kaufen ohne Auftrag', kind, special); if ((!special || (special === 'mine' && st !== stock)) && n) fail('Sonderteile trotz Nein', kind); if (!free && missing(m.pieces, st).some((l) => !PART[l.p].extra)) fail('normale Teile fehlen', kind);
    if (size === 1 && special === 'all' && ['haus', 'villa', 'burg', 'auto', 'schiff'].includes(kind) && !men(m)) fail('keine Figur', kind);
    for (const a of odd(m).slice(0, 6)) { const s2 = structuredClone(st); delete s2[a.p]; const r = replace(m.pieces, m.pieces.indexOf(a), s2); if (r) for (const e of check(r.pieces)) fail('Ersatz Sonderteil', kind, e); else if (PART[a.p].deco) fail('Sonderteil nicht weglassbar', kind, a.p); }
  }
  const t = (p, x, y, z, r = 0) => ({ p, c: 'rot', x, y, z, r }), man = [t('3022', 0, 0, 0), t('x:970c22', 0, 1, 1), t('x:973c22h01', 0, 6, 1), t('x:3626b', 0.5, 10, 1), t('x:4485', 0.5, 13, 1), t('x:3837', 0, 6, 0)];
  if (check(man).length) fail('Figur', check(man)); for (const i of [1, 2, 3]) if (!check(man.filter((_, j) => j !== i)).length) fail('Figur ohne Mittelteil'); if (!check([...man.slice(0, 5), t('x:3837', 0, 6, 2)]).length) fail('Werkzeug hinter dem Rücken'); if (!check([...man, t('3005', 0, 7, 1)]).length) fail('Stein in der Figur');
  if (check([t('3022', 0, 0, 0), t('x:3470', -1, 1, -1)]).length) fail('Baum'); if (!check([t('3022', 0, 0, 0), t('x:3470', 1, 1, 0)]).length) fail('Baum neben der Mitte');
}
/* Sets von MEGA */
{
  const { findSet, boxed, fresher } = await import('./src/sets.js'), { megaNr, megaList, PIECES } = await import('./src/mega.js');
  for (const [t, n] of [['gwy 77', 'GWY77'], ['MEGA HKT19', 'HKT19'], ['10698', ''], ['Ninjago', ''], ['abc123', '']]) if (megaNr(t) !== n) fail('MEGA-Nummer', t, megaNr(t));
  for (const m of megaList) { const s = await findSet(m.nr); if (boxed(s) !== m.count) fail('MEGA unvollständig', m.nr, boxed(s)); for (const [id, c, n] of s.lots) if (!PART[id] || !(n > 0) || !readList(`1 ${c} ${id}`).items.length || (id.startsWith('x:') && !PIECES[id.slice(2)])) fail('MEGA-Teil', id, c); if (await fresher({ ...s }) !== null) fail('MEGA doppelt'); const st = {}; for (const [id, c, n] of s.lots) change(st, id, c, n); if (JSON.stringify(load(writeList(st))) !== JSON.stringify(st)) fail('MEGA Liste'); }
  if (await findSet('HKT99')) fail('MEGA erfunden');
}
{ // Die Wagen nehmen echte Räder, sobald vier passende mit Haltern da sind, und sonst Steine
  const real = (m) => m.pieces.filter((a) => PART[a.p].rad).length + 2 * m.pieces.filter((a) => a.p === 'axle').length, gears = { halter: { 4600: 2, wheelE: 4, tyreE: 4 }, breit: { 2926: 2, wheelS: 4, tyreM: 4 }, achse: { axle: 2 }, pin: { pin22: 4, wheelM: 4, tyreN: 4 } };
  const plain = (add) => { const s = structuredClone(stocks.kiste); for (const P of PARTS) if (['pin22', 'axle', '2926', '4600'].includes(P.id) || P.rad) delete s[P.id]; for (const [p, n] of Object.entries(add)) change(s, p, 'schwarz', n); return s; };
  for (const kind of ['kamerawagen', 'reisemobil', 'brummel', 'knubbel'].filter((k) => kinds.includes(k))) for (const size of [0, 1, 2]) {
    for (const [name, add] of Object.entries(gears)) { const stock = plain(add); let ok = 0; for (let seed = 1; seed <= 8; seed++) { const m = attempt({ kind, size, stock, seed: seed * 53 }); if (m && real(m) >= 4) { ok++; for (const e of check(m.pieces, stock)) fail('Räder', e); } } if (ok < 6) fail('keine echten Räder', kind, size, name, ok); }
    let ok = 0; for (let seed = 1; seed <= 8; seed++) { const m = attempt({ kind, size, stock: plain({}), seed: seed * 53 }); if (m) ok++; if (m && real(m)) fail('Räder aus dem Nichts'); } if (!ok) fail('ohne Räder geht nichts', kind, size);
  }
}
{ // Passende Sets: gezählt wird gegen die echten Listen
  const { pick } = await import('./src/advise.js'), { where } = await import('./public/sets/where.js'), { allSets } = await import('./src/names.js'), { findSet, apply } = await import('./src/sets.js');
  const sets = await allSets(), map = new Map(where.split('\n').map((l) => { const i = l.indexOf('\t'); return [l.slice(0, i), l.slice(i + 1)]; }));
  for (const [kind, stock] of [['haus', {}], ['burg', stocks.foto], ['reisemobil', {}]]) {
    const m = attempt({ kind, size: 0, stock, free: true, seed: 31 }) ?? attempt({ kind, size: 0, stock, free: true, seed: 62 }), lack = missing(m.pieces, stock), n = lack.reduce((a, l) => a + l.n, 0), a = pick(sets, map, lack);
    const after = async (list) => { const s = structuredClone(stock); for (const x of list) apply(s, await findSet(x.nr), 1); return missing(m.pieces, s).reduce((q, l) => q + l.n, 0); };
    if (a.need !== n || !a.team) fail('Empfehlung fehlt', kind); if (await after(a.team.sets) !== a.team.left || a.team.lack.reduce((q, l) => q + l.n, 0) !== a.team.left) fail('zusammen falsch gezählt', kind, a.team.left); for (const s of a.ones) if (await after([s]) !== s.left) fail('einzeln falsch gezählt', kind, s.nr);
    const own = a.team.sets[0].nr, b = pick(sets, map, lack, [own]); if ([...(b.team?.sets ?? []), ...b.ones].some((s) => s.nr === own)) fail('schlägt ein eigenes Set vor');
  }
  if (pick(sets, map, [{ p: '3001', c: 'gibtsnicht', n: 2 }]).team) fail('Set für ein Teil, das es nicht gibt');
}
console.log('Fehler:', bad); if (bad) process.exit(1);
