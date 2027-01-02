// „großes rotes Motorrad“ verstehen: Modell, Farbe und Größe aus freiem Text.
import { COLORS } from './catalog.js';
export const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
// Wörter in der Grundform. Zusammengesetzte zählen nach ihrem Ende: „Rennauto“ ist ein Auto.
const KINDS = {
  haus: 'haus hauser hauschen hutte gartenhaus house schuppen garage laden', turm: 'turm turme leuchtturm tower', auto: 'auto wagen pkw car flitzer jeep cabrio', totem: 'totem totempfahl saule',
  villa: 'villa hochhaus hotel wohnhaus schule krankenhaus palast', burg: 'burg castle schloss festung ritterburg', lkw: 'lkw feuerwehr lastwagen laster truck lieferwagen feuerwehrauto bus wohnmobil transporter mullauto',
  schiff: 'schiff boot segelschiff segelboot piratenschiff kahn yacht', flugzeug: 'flugzeug flieger jet airplane dusenjet', dino: 'dino dinosaurier saurier brontosaurus langhals trex rex',
  motorrad: 'motorrad motorbike moped bike roller mofa vespa motorroller', blume: 'blume blumchen rose tulpe sonnenblume flower ganseblumchen nelke bluete blute',
  baum: 'baum baumchen tanne tannenbaum weihnachtsbaum christbaum eiche tree apfelbaum fichte', rakete: 'rakete raumschiff weltraumrakete rocket spaceshuttle', roboter: 'roboter robot androide mech',
  pilz: 'pilz pilzchen fliegenpilz gluckspilz mushroom',
  brummel: 'brummel expeditionsmobil expeditionswagen',
  reisemobil: 'reisemobil camper campingbus campingwagen wohnwagen',
  kamerawagen: 'kamerawagen kastenwagen filmwagen kameraauto',
  knubbel: 'knubbel roboterauto roboterwagen roboterfahrzeug robomobil glubschauto',
  hund: 'hund hundchen welpe dog dackel pudel schaferhund wauwau', katze: 'katze katzchen kater cat mieze tiger', herz: 'herz herzchen heart'
};
/** Kann ich nicht, aber etwas Ähnliches. */
const NEAR = { pferd: 'hund', einhorn: 'hund', wolf: 'hund', fuchs: 'hund', kuh: 'hund', schaf: 'hund', lowe: 'katze', hase: 'katze', maus: 'katze', bar: 'katze', panda: 'katze', drache: 'dino', krokodil: 'dino', giraffe: 'dino', elefant: 'dino', traktor: 'auto', bagger: 'lkw', panzer: 'lkw', zug: 'lkw', lok: 'lkw', lokomotive: 'lkw', kran: 'turm', fahrrad: 'motorrad', quad: 'motorrad', hubschrauber: 'flugzeug', helikopter: 'flugzeug', vogel: 'flugzeug', ufo: 'rakete', u: 'schiff', strauss: 'blume', pflanze: 'blume', busch: 'baum', palme: 'baum', kaktus: 'baum', mensch: 'roboter', mann: 'roboter', figur: 'roboter', puppe: 'roboter', stern: 'herz', tier: 'hund', kirche: 'burg', brucke: 'burg', stadt: 'villa' };
/** Was ein Wort sonst noch verrät. */
const HINTS = { rose: { color: 'rot' }, sonnenblume: { color: 'gelb', style: 'sonne' }, ganseblumchen: { color: 'weiss', style: 'sonne' }, tulpe: { style: 'tulpe' }, tanne: { style: 'tanne' }, fichte: { style: 'tanne' }, tannenbaum: { style: 'tanne' }, weihnachtsbaum: { style: 'tanne' }, christbaum: { style: 'tanne' }, eiche: { style: 'laub' }, apfelbaum: { style: 'laub' }, feuerwehrauto: { color: 'rot' }, feuerwehr: { color: 'rot' }, polizeiauto: { color: 'blau' }, taxi: { color: 'gelb' }, tiger: { color: 'orange' } };
const TINTS = { ...Object.fromEntries(Object.entries(COLORS).filter(([c]) => !/^t(klar|blau|rot)$/.test(c)).map(([c, [n]]) => [plain(n), c])), grau: 'hellgrau', pink: 'rosa', violett: 'lila', turkis: 'tuerkis', golden: 'gold', silbern: 'silber', creme: 'beige' };
const SIZE = [/^(klein|winzig|mini|kleinst)/, /^(mittel|normal)/, /^(gross|gros|riesig|riesen|gigantisch|xxl|grosst)/];
const FILL = new Set('ein eine einen einem einer eines t der die das den dem bau baue bauen mir bitte ich will mochte hatte gern gerne mal in aus mit und von fur am auf lego modell farbe'.split(' '));
const OF = new Map(Object.entries(KINDS).flatMap(([k, l]) => l.split(' ').map((w) => [w, k]))); OF.set('taxi', 'auto'); OF.set('polizeiauto', 'auto');
/** Abstand zweier Wörter in Tippfehlern, höchstens max. */
function typos(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i), o = [];
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) q[j] = Math.min(q[j], o[j - 2] + 1); } o = p; p = q; }
  return p[b.length];
}
const forms = (w) => [w, ...['en', 'er', 'es', 'n', 's', 'e'].filter((e) => w.endsWith(e) && w.length - e.length > 2).map((e) => w.slice(0, -e.length))];
export const tint = (w) => { for (const f of [w, ...['es', 'er', 'en', 'em', 'e', 'nes', 'ne', 'ner', 'nen'].filter((e) => w.endsWith(e)).map((e) => w.slice(0, -e.length))]) if (TINTS[f]) return TINTS[f]; return null; };
/** Findet das Modell zu einem Wort: genau, als Wortende, mit Tippfehler. */
function kindOf(w) {
  for (const f of forms(w)) if (OF.has(f)) return [OF.get(f), f];
  for (const f of forms(w)) if (NEAR[f]) return null;
  let best = null; for (const [k, v] of OF) if (k.length > 3) for (const f of forms(w)) if (!(w.endsWith('er') && f === w.slice(0, -2)) && f.endsWith(k) && f.length > k.length + 1 && (!best || k.length > best[1].length)) best = [v, k];
  if (best) return best;
  if (w.length > 4) { let min = w.length > 7 ? 3 : 2; for (const [k, v] of OF) if (k.length > 4 && k[0] === w[0]) { const d = typos(w, k, min); if (d < min) { min = d; best = [v, k]; } } }
  return best;
}
/** Ergebnis: { kind, color, size, style } oder { near } oder { unknown }, leerer Text gibt null. */
export function readWish(text) {
  const words = plain(text.replace(/(hell|dunkel)[\s-]+(?=[a-zäöü])/gi, '$1')).split(' ').filter(Boolean); if (!words.length) return null;
  const out = {}, left = []; let near = null, head = null;
  for (const w of words) {
    const t = tint(w), z = SIZE.findIndex((r) => r.test(w));
    if (t) { out.color ??= t; continue; }
    if (z >= 0 && !kindOf(w)) { out.size ??= z; continue; }
    if (/^[123]$/.test(w)) { out.size ??= w - 1; continue; }
    if (FILL.has(w)) continue;
    const k = kindOf(w);
    if (k) { if (!out.kind) { [out.kind, head] = k; const h = HINTS[w] ?? HINTS[head]; if (h) { if (h.style) out.style = h.style; if (h.color) out.hint = h.color; } } else out.more = true; continue; }
    left.push(w); near ??= forms(w).map((f) => NEAR[f]).find(Boolean) ?? Object.entries(NEAR).find(([n]) => n.length > 3 && w.endsWith(n))?.[1] ?? null;
  }
  if (out.hint) { out.color ??= out.hint; delete out.hint; }
  if (out.kind === 'haus' && out.size === 2) { out.kind = 'villa'; out.size = 0; }
  return out.kind ? out : { ...out, unknown: text.split(/\s+/).find((o) => left.length && plain(o).split(' ').includes(left[0])) ?? left[0] ?? '', ...(near && { near }) };
}
