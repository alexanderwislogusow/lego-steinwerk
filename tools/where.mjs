// Dreht die Setlisten um: public/sets/where.js sagt zu jedem baubaren Teil, in welchen Sets es steckt.
// Aufruf nach tools/sets.mjs: node tools/where.mjs
import fs from 'node:fs';
import { readLots } from '../src/sets.js';
import { THINGS } from '../src/special.js';
const dir = new URL('../public/sets/', import.meta.url), names = (await import(new URL('names.js', dir).href)).sets.split('\n').map((l) => l.split('\t')[0]), at = new Map(names.map((nr, i) => [nr, i]));
const extra = await import(new URL('extra.js', dir).href), nrs = extra.parts.split('\n').map((l) => l.split('\t')[0]), kinds = extra.kinds.split('\n').map((l) => { const [i, c] = l.split('\t'), nr = nrs[parseInt(i, 36)]; return Object.hasOwn(THINGS, nr) ? [`x:${nr}`, c] : null; });
const by = new Map();
for (const f of fs.readdirSync(dir).filter((f) => /^\d\d\.js$/.test(f))) {
  const all = (await import(new URL(f, dir).href)).default;
  for (const nr in all) {
    const i = at.get(nr); if (i === undefined) continue;
    const odd = (all[nr][4] || '').split(',').filter(Boolean).map((l) => l.split(' ')).filter(([k]) => kinds[parseInt(k, 36)]).map(([k, n]) => [...kinds[parseInt(k, 36)], +n]);
    const sum = new Map(); for (const [id, c, n] of [...readLots(all[nr][3]), ...readLots(all[nr][5]), ...odd]) sum.set(`${id} ${c}`, (sum.get(`${id} ${c}`) ?? 0) + n);
    for (const [k, n] of sum) { if (!by.has(k)) by.set(k, []); by.get(k).push([i, n]); }
  }
}
// Je Zeile: Teil, Farbe, dann Abstand zum vorigen Set und Anzahl, beides zur Basis 36. Anzahl 1 bleibt weg.
const text = [...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, l]) => { let last = 0; return `${k}\t${l.sort((a, b) => a[0] - b[0]).map(([i, n]) => { const t = (i - last).toString(36) + (n > 1 ? `.${n.toString(36)}` : ''); last = i; return t; }).join(' ')}`; }).join('\n');
fs.writeFileSync(new URL('where.js', dir), `export const where=\`${text}\`;\n`);
console.log(by.size, 'Zeilen', names.length, 'Sets', Math.round(text.length / 1024), 'KB');
