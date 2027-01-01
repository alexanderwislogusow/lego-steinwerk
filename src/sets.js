// Sets anhand ihrer Nummer. Die Listen liegen in public/sets, nach den letzten zwei Ziffern sortiert.
import { change, PART, COLORS } from './catalog.js';
/** „10698“, „10698-1“ oder „Nr. 10 698“ wird zu „10698“. */
export const cleanNr = (t) => { const m = /(\d{2,8})(?:-(\d{1,2}))?$/.exec(t.replace(/\s/g, '')); return m ? m[1] + (m[2] && m[2] !== '1' ? '-' + m[2] : '') : ''; };
export const readLots = (s) => (s ? s.split(',').map((l) => { const [id, c, n] = l.split(' '); return [id, c, +n]; }).filter(([id, c, n]) => PART[id] && COLORS[c] && n > 0) : []);
/** Gibt das Set zurück oder null, wenn es die Nummer nicht gibt. Wirft, wenn die Listen nicht ladbar sind. */
export async function findSet(nr) {
  const f = /(\d{2})(?:-\d+)?$/.exec(nr)[1];
  const all = (await import(/* @vite-ignore */ new URL(`sets/${f}.js`, document.baseURI).href)).default;
  if (!Object.hasOwn(all, nr)) return null;
  const [name, year, count, lots] = all[nr];
  return { nr, name, year, count, lots: readLots(lots) };
}
export const known = (s) => s.lots.reduce((a, l) => a + l[2], 0);
/** Zählt ein Set dazu (by = 1) oder wieder weg (by = -1). */
export function apply(stock, set, by) { for (const [id, c, n] of set.lots) change(stock, id, c, by * n); }
