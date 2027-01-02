// Sets nach Name oder Thema suchen. Die Liste liegt in public/sets/names.js und wird erst beim Suchen geladen.
const plain = (t) => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Die Namen sind englisch, gesucht wird auch auf Deutsch.
const WORDS = { drache: 'dragon', drachen: 'dragon', haus: 'house home', baumhaus: 'treehouse tree', auto: 'car', rennauto: 'race racer', rennwagen: 'race racer', schiff: 'ship boat', boot: 'boat ship', flugzeug: 'plane airplane jet', hubschrauber: 'helicopter', polizei: 'police', feuerwehr: 'fire', krankenhaus: 'hospital', schule: 'school', pferd: 'horse', pferde: 'horse', hund: 'dog puppy', hunde: 'dog puppy', katze: 'cat kitty', katzen: 'cat kitty', tier: 'animal pet', tiere: 'animal pet', tierarzt: 'vet', burg: 'castle', schloss: 'castle', tempel: 'temple', kloster: 'monastery', roboter: 'robot mech', motorrad: 'motorcycle bike', lkw: 'truck', laster: 'truck', lastwagen: 'truck', zug: 'train', bahnhof: 'station', hoehle: 'cave', mine: 'mine', dorf: 'village', bauernhof: 'farm', schlange: 'snake serpent', spinne: 'spider', biene: 'bee', bienen: 'bee', schwein: 'pig', wueste: 'desert', dschungel: 'jungle', wald: 'forest', strand: 'beach', insel: 'island', cafe: 'cafe', baeckerei: 'bakery', eisdiele: 'ice', laden: 'shop store', festung: 'fortress', turm: 'tower', wohnwagen: 'camper caravan', wohnmobil: 'camper', adventskalender: 'advent', achterbahn: 'coaster', hai: 'shark', pirat: 'pirate', piraten: 'pirate', ritter: 'knight castle', weltraum: 'space', rakete: 'rocket', traktor: 'tractor', bagger: 'excavator digger', kran: 'crane', hotel: 'hotel', schwimmbad: 'pool', delfin: 'dolphin', huhn: 'chicken', hase: 'rabbit bunny', panda: 'panda', fuchs: 'fox', stadt: 'city' };
const SKIP = new Set(['lego', 'set', 'der', 'die', 'das', 'mit', 'und', 'von', 'vom', 'the']);
import { megaList } from './mega.js';
let list = null;
const MEGA = megaList.map((s) => ({ ...s, year: 0, known: s.count, theme: 'MEGA', text: ` ${plain(s.name)} mega ${s.words} ${s.nr.toLowerCase()} ` }));
/** Alle Sets von LEGO in der Reihenfolge der Datei. */
export const allSets = async () => (list ??= await load());
async function load() {
  const m = await import(/* @vite-ignore */ new URL('sets/names.js', document.baseURI).href), t = m.themes.map(plain);
  return m.sets.split('\n').map((l) => { const [nr, name, year, count, i, known] = l.split('\t'); return { nr, name, year: +year, count: +count, known: +known, theme: m.themes[i].split(' / ').slice(0, 2).join(', '), text: ` ${plain(name)} ${t[i]} ${year} ${nr.toLowerCase()} ` }; });
}
/** Alle Sets, auf die jedes Wort passt. Neue zuerst, fast leere ganz hinten. Wirft, wenn die Liste nicht ladbar ist. */
export async function searchSets(q) {
  const all = [...MEGA, ...(await allSets())];
  const words = plain(q).split(' ').filter((w) => w && !SKIP.has(w)); if (!words.length) return [];
  const has = (s, w) => s.text.includes(' ' + w);
  return all.filter((s) => words.every((w) => has(s, w) || (Object.hasOwn(WORDS, w) && WORDS[w].split(' ').some((x) => has(s, x))))).sort((a, b) => (a.known < 25) - (b.known < 25) || !a.year - !b.year || b.year - a.year || b.count - a.count);
}
