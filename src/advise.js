// Welche Sets passen zu den fehlenden Teilen? public/sets/where.js kennt zu jedem Teil die Sets, in denen es steckt.
import { allSets } from './names.js';
let index = null;
async function load() {
  const [{ where }, sets] = await Promise.all([import(/* @vite-ignore */ new URL('sets/where.js', document.baseURI).href), allSets()]), m = new Map();
  for (const l of where.split('\n')) { const i = l.indexOf('\t'); m.set(l.slice(0, i), l.slice(i + 1)); }
  return { where: m, sets };
}
/** Liest eine Zeile: [[Set, Anzahl], …] */
function spots(t) { let at = 0; return t ? t.split(' ').map((w) => { const [d, n] = w.split('.'); at += parseInt(d, 36); return [at, n ? parseInt(n, 36) : 1]; }) : []; }
/** lack: [{ p, c, n }], own: Nummern eingetragener Sets. Wirft, wenn die Listen nicht ladbar sind.
 *  need: fehlende Teile, never: gibt es so in keinem Set, team: Sets, die zusammen am meisten bringen, ones: einzelne Sets. */
export const advise = async (lack, own = []) => { index ??= await load(); return pick(index.sets, index.where, lack, own); };
/** Normale Sets haben drei bis fünf Ziffern. Alles andere sind Werbeartikel und Beilagen, die kaum jemand kaufen kann. */
const shop = (s) => /^\d{3,5}(-\d+)?$/.test(s.nr);
export function pick(sets, where, lack, own = []) {
  const mine = new Set(own), lines = lack.map((l) => ({ ...l, at: spots(where.get(`${l.p} ${l.c}`)).filter(([i]) => shop(sets[i]) && !mine.has(sets[i].nr)) })), need = lack.reduce((a, l) => a + l.n, 0);
  const never = lines.filter((l) => !l.at.length).map(({ at, ...l }) => l), can = lines.filter((l) => l.at.length), by = can.map((l) => new Map(l.at)), now = Math.max(...sets.map((s) => s.year));
  // Große Sets sind teuer, alte schwer zu bekommen. Beides zählt gegen das, was ein Set bringt.
  const cost = (s) => 0.05 * Math.log2(Math.max(s.count, 60) / 60) + Math.max(0, s.count - 900) / 5000 + (now - s.year <= 2 ? 0 : now - s.year <= 6 ? 0.06 : now - s.year <= 12 ? 0.2 : 0.4);
  const gain = (rest) => { const g = new Map(); can.forEach((l, k) => { if (rest[k] > 0) for (const [i, n] of l.at) g.set(i, (g.get(i) ?? 0) + Math.min(n, rest[k])); }); return g; };
  const sum = (r) => r.reduce((a, b) => a + b, 0), less = (rest, i) => rest.map((n, k) => Math.max(0, n - (by[k].get(i) ?? 0))), all = can.map((l) => l.n), total = sum(all);
  const best = (rest) => { const left = sum(rest); return [...gain(rest)].map(([i, g]) => [i, g, g / left - cost(sets[i])]).sort((a, b) => b[2] - a[2] || a[0] - b[0]); };
  const first = total ? best(all) : [], show = (i, left) => ({ ...sets[i], left: left + sum(never.map((l) => l.n)) });
  // Was allein schon alles hat, steht vorn.
  const full = first.filter(([, g]) => g === total), ones = [...full.slice(0, 2), ...first.filter((f) => f[1] < total).sort((a, b) => b[1] / total - cost(sets[b[0]]) * 0.7 - a[1] / total + cost(sets[a[0]]) * 0.7)].slice(0, 5).map(([i, g]) => show(i, total - g));
  let team = null;
  for (const [i] of first.slice(0, 24)) {
    let list = [i], rest = less(all, i);
    while (sum(rest) && list.length < 4) { const b = best(rest).find(([j]) => !list.includes(j)); if (!b) break; list.push(b[0]); rest = less(rest, b[0]); }
    for (const j of [...list]) { const o = list.filter((k) => k !== j), r = o.reduce(less, all); if (o.length && sum(r) <= sum(rest)) { list = o; rest = r; } } // überflüssig geworden
    const left = sum(rest), rate = left / total * 3 + list.reduce((a, k) => a + 0.1 + cost(sets[k]), 0);
    if (!team || rate < team.rate) team = { rate, list, rest, left };
  }
  return { need, never, ones, team: team && { sets: team.list.map((i) => show(i, total - (first.find((f) => f[0] === i)?.[1] ?? 0))), left: team.left + sum(never.map((l) => l.n)), lack: [...can.map((l, k) => ({ p: l.p, c: l.c, n: team.rest[k] })).filter((l) => l.n), ...never] } };
}
