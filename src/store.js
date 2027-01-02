// Alles, was sich das Gerät merkt.
import { readList, change, learn, EXTRAS, PART } from './catalog.js';
import start from './start.js';
const KEY = 'steinwerk.v1';
export const store = { stock: {}, open: [], saved: [], sound: true, weight: {}, sets: [], deep: false, extra: {}, special: '' };
/** Übernimmt eine Liste in den Bestand, Unsicheres kommt zu den Fragen. */
export function take(items) {
  for (const i of items) if (i.ids.length > 1) store.open.push(i); else change(store.stock, i.ids[0], i.color, i.n);
}
let old = null;
try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* ohne Speicher geht es auch */ }
if (old) {
  Object.assign(store, old); for (const id in store.extra) learn(id, store.extra[id]);
  for (const id of [...Object.keys(store.stock), ...store.sets.flatMap((s) => s.lots.map((l) => l[0])), ...store.saved.flatMap((m) => m.pieces.map((a) => a.p))]) if (!PART[id]) learn(id, [24, id.replace(/^x:/, ''), {}]);
} else take(readList(start).items);
export function save() {
  const used = new Set([...store.sets.flatMap((s) => s.lots.map((l) => l[0])), ...store.saved.flatMap((m) => m.pieces.map((a) => a.p))]); store.extra = Object.fromEntries(EXTRAS.filter((p) => store.stock[p.id] || used.has(p.id)).map((p) => [p.id, p.info]));
  try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch { return false; }
}
