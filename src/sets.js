// Sets anhand ihrer Nummer. Die Listen liegen in public/sets, nach den letzten zwei Ziffern sortiert.
import { change, PART, COLORS } from './catalog.js';
import { MORE } from './more.js';
/** Hochzählen, wenn neue Teile in den Katalog kommen, dann ergänzen sich eingetragene Sets von selbst. */
const VERSION = 2, NEW = new Set(MORE.map((p) => p.id));
/** „10698“, „10698-1“ oder „Nr. 10 698“ wird zu „10698“. */
export const cleanNr = (t) => { const m = /(\d{2,8})(?:-(\d{1,2}))?$/.exec(t.replace(/\s/g, '')); return m ? m[1] + (m[2] && m[2] !== '1' ? '-' + m[2] : '') : ''; };
export const readLots = (s) => (s ? s.split(',').map((l) => { const [id, c, n] = l.split(' '); return [id, c, +n]; }).filter(([id, c, n]) => PART[id] && COLORS[c] && n > 0) : []);
const REST = { T: 'Technic', F: 'Figuren und Zubehör', R: 'Räder und Reifen', N: 'Tiere und Pflanzen', W: 'Fenster und Wände', G: 'Gelenke', S: 'Stangen und Fahnen', D: 'Duplo', E: 'Elektrik', X: 'Andere Sonderteile' };
/** Was der Katalog nicht kennt, nach Gruppen: „T12 F5“ wird zu [['Technic', 12], ['Figuren und Zubehör', 5]]. */
export const readRest = (t) => (t ? t.split(' ').map((g) => [REST[g[0]] ?? REST.X, +g.slice(1)]) : []);
/** Gibt das Set zurück oder null, wenn es die Nummer nicht gibt. Wirft, wenn die Listen nicht ladbar sind. */
export async function findSet(nr) {
  const f = /(\d{2})(?:-\d+)?$/.exec(nr)[1];
  const all = (await import(/* @vite-ignore */ new URL(`sets/${f}.js`, document.baseURI).href)).default;
  if (!Object.hasOwn(all, nr)) return null;
  const [name, year, count, l, r] = all[nr], lots = readLots(l), rest = readRest(r);
  // Was dann noch fehlt, sind die Figuren: Rebrickable führt sie getrennt.
  const people = count - known({ lots }) - rest.reduce((a, [, n]) => a + n, 0), group = rest.find(([g]) => g === REST.F);
  if (people > 0) { if (group) group[1] += people; else rest.push([REST.F, people]); rest.sort((a, b) => b[1] - a[1]); }
  return { nr, name, year, count, lots, rest, v: VERSION };
}
/** Die App kennt inzwischen mehr Teile: gibt zurück, was in einem früher eingetragenen Set dazukommt. */
export async function fresher(set) {
  if (set.v === VERSION) return null;
  const now = await findSet(set.nr); if (!now) return null;
  return { lots: now.lots.filter(([id]) => NEW.has(id)), rest: now.rest, v: VERSION };
}
export const known = (s) => s.lots.reduce((a, l) => a + l[2], 0);
/** Zählt ein Set dazu (by = 1) oder wieder weg (by = -1). */
export function apply(stock, set, by) { for (const [id, c, n] of set.lots) change(stock, id, c, by * n); }
