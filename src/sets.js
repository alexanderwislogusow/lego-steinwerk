// Sets anhand ihrer Nummer. Die Listen liegen in public/sets, nach den letzten zwei Ziffern sortiert.
import { change, PART, COLORS, learn } from './catalog.js';
import { MORE } from './more.js';
import { megaSet } from './mega.js';
/** Hochzählen, wenn neue Teile in den Katalog kommen, dann ergänzen sich eingetragene Sets von selbst. */
const VERSION = 4, SINCE = new Map(MORE.map((p) => [p.id, p.since ?? 2])), WHEELS = ['wheelS', 'tyreS', 'tyreM'];
/** „10698“, „10698-1“ oder „Nr. 10 698“ wird zu „10698“. */
export const cleanNr = (t) => { const m = /(\d{2,8})(?:-(\d{1,2}))?$/.exec(t.replace(/\s/g, '')); return m ? m[1] + (m[2] && m[2] !== '1' ? '-' + m[2] : '') : ''; };
export const readLots = (s) => (s ? s.split(',').map((l) => { const [id, c, n] = l.split(' '); return [id, c, +n]; }).filter(([id, c, n]) => PART[id] && COLORS[c] && n > 0) : []);
/** Name und Foto aller Sonderteile. Groß, deshalb erst beim ersten Set geladen. */
let extra = null;
const loadExtra = () => (extra ??= import(/* @vite-ignore */ new URL('sets/extra.js', document.baseURI).href).then((m) => ({ parts: m.parts.split('\n'), kinds: m.kinds.split('\n') })).catch((e) => { extra = null; throw e; }));
async function readExtra(t) {
  if (!t) return [];
  const x = await loadExtra(), sum = new Map();
  for (const l of t.split(',')) {
    const [k, n] = l.split(' '), [i, c, img] = x.kinds[parseInt(k, 36)].split('\t'), [nr, cat, name] = x.parts[parseInt(i, 36)].split('\t'), id = `x:${nr}`;
    learn(id, [+cat, name, img ? { [c]: img } : {}]); sum.set(`${id} ${c}`, (sum.get(`${id} ${c}`) ?? 0) + +n);
  }
  return [...sum].map(([k, n]) => [...k.split(' '), n]);
}
/** Gleiche Teile in gleicher Farbe zusammenzählen. */
function merge(lots) { const m = new Map(); for (const [id, c, n] of lots) m.set(`${id} ${c}`, (m.get(`${id} ${c}`) ?? 0) + n); return [...m].filter(([, n]) => n).map(([k, n]) => [...k.split(' '), n]); }
async function open(nr) {
  const mega = megaSet(nr); if (mega) { for (const [id] of mega.lots) if (id.startsWith('x:')) learn(id, [24, `MEGA ${id.slice(2)}`, {}]); return { set: { nr, ...mega, v: VERSION }, lots: mega.lots, late: [] }; }
  const f = /(\d{2})(?:-\d+)?$/.exec(nr)[1];
  const all = (await import(/* @vite-ignore */ new URL(`sets/${f}.js`, document.baseURI).href)).default;
  if (!Object.hasOwn(all, nr)) return null;
  const [name, year, count, l, x, g] = all[nr], lots = readLots(l), late = [...readLots(g), ...(await readExtra(x))]; // late: kennt die App erst seit Stand 4
  return { set: { nr, name, year, count, lots: merge([...lots, ...late]), v: VERSION }, lots, late };
}
/** Gibt das Set zurück oder null, wenn es die Nummer nicht gibt. Wirft, wenn die Listen nicht ladbar sind. */
export const findSet = async (nr) => (await open(nr))?.set ?? null;
/** Die App kennt inzwischen mehr Teile: gibt zurück, was in einem früher eingetragenen Set dazukommt. */
export async function fresher(set) {
  if (set.v === VERSION) return null;
  const now = await open(set.nr); if (!now) return null;
  const was = set.v ?? 1, more = [...now.lots.filter(([id]) => SINCE.get(id) > was), ...now.late];
  // Räder waren in Stand 2 gröber sortiert. Was jetzt genauer heißt, kommt beim alten Namen wieder weg.
  const keep = set.lots.map(([id, c, n]) => [id, c, was === 2 && WHEELS.includes(id) ? Math.min(n, now.lots.find((l) => l[0] === id && l[1] === c)?.[2] ?? 0) : n]);
  const less = set.lots.map(([id, c, n], i) => [id, c, keep[i][2] - n]).filter((l) => l[2]);
  return { more: [...more, ...less], lots: merge([...keep, ...more]), v: VERSION };
}
/** Teile im Karton: Ein fertiges Radteil steht für Halter und zwei Felgen. */
export const boxed = (s) => s.lots.reduce((a, l) => a + l[2] * (l[0] === 'axle' ? 3 : 1), 0);
export const known = (s) => s.lots.reduce((a, l) => a + l[2], 0);
/** Zählt ein Set dazu (by = 1) oder wieder weg (by = -1). */
export function apply(stock, set, by) { for (const [id, c, n] of set.lots) change(stock, id, c, by * n); }
