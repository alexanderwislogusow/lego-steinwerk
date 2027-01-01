// Alles, was sich das Gerät merkt.
import { readList, change } from './catalog.js';
import start from './start.js';
const KEY = 'steinwerk.v1';
export const store = { stock: {}, open: [], saved: [], sound: true, weight: {}, sets: [], deep: false };
/** Übernimmt eine Liste in den Bestand, Unsicheres kommt zu den Fragen. */
export function take(items) {
  for (const i of items) if (i.ids.length > 1) store.open.push(i); else change(store.stock, i.ids[0], i.color, i.n);
}
let old = null;
try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* ohne Speicher geht es auch */ }
if (old) Object.assign(store, old); else take(readList(start).items);
export function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch { return false; } }
