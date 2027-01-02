// Sonderteile: alles aus den Sets, wofür die App keine eigene 3D-Form hat. Sie stehen mit Name und Foto
// im Bestand. Mit denen aus special.js kann Steinwerk auch bauen, wenn man es einschaltet. Ihre Nummern beginnen mit „x:“. Daten: public/sets/extra.js.
import { form } from './special.js';
import { PIECES } from './mega.js';
/** Kategorie bei Rebrickable: [deutscher Name, Gruppe in der App]. */
const CATS = {
  1: ['Grundplatte', 'Platten'], 3: ['Dachstein', 'Schrägen'], 4: ['Duplo-Teil', 'Duplo'], 5: ['Besonderer Stein', 'Steine'], 6: ['Keilstein', 'Schrägen'], 7: ['Behälter', 'Andere Sonderteile'], 8: ['Lochstein', 'Lochsteine'], 9: ['Besondere Platte', 'Platten mit Extras'],
  11: ['Stein', 'Steine'], 12: ['Technic-Verbinder', 'Technic'], 13: ['Figur', 'Figuren'], 14: ['Platte', 'Platten'], 15: ['Besondere Fliese', 'Fliesen'], 16: ['Fenster oder Tür', 'Fenster und Türen'], 17: ['Zubehör', 'Andere Sonderteile'], 18: ['Gelenk', 'Gelenke'], 19: ['Fliese', 'Fliesen'], 20: ['Runder Stein', 'Rund'],
  21: ['Runde Platte', 'Rund'], 22: ['Pneumatik-Teil', 'Technic'], 23: ['Wandstück', 'Bögen und Wände'], 24: ['Sonderteil', 'Andere Sonderteile'], 25: ['Technic-Lenkung oder Motor', 'Technic'], 26: ['Technic-Sonderteil', 'Technic'], 27: ['Zubehör für Figuren', 'Figuren-Zubehör'], 28: ['Tier', 'Tiere'], 29: ['Rad oder Reifen', 'Räder und Reifen'], 30: ['Schlauch', 'Andere Sonderteile'],
  31: ['Schnur oder Gummi', 'Andere Sonderteile'], 32: ['Stange, Leiter oder Zaun', 'Pflanzen und Stangen'], 33: ['Felsen', 'Andere Sonderteile'], 34: ['Stütze oder Kranteil', 'Andere Sonderteile'], 35: ['Schiffs- oder Flugzeugteil', 'Fahrzeugteile'], 36: ['Fahrzeugteil', 'Fahrzeugteile'], 37: ['Bogenstein', 'Schrägen'], 38: ['Fahne oder Schild', 'Andere Sonderteile'], 39: ['Magnet', 'Andere Sonderteile'], 40: ['Technic-Verkleidung', 'Technic'],
  41: ['Teil für große Figuren', 'Figuren'], 42: ['Teil aus Belville, Scala oder Fabuland', 'Andere Sonderteile'], 43: ['Znap-Teil', 'Andere Sonderteile'], 44: ['Mechanik-Teil', 'Andere Sonderteile'], 45: ['Elektrik-Teil', 'Elektrik'], 46: ['Technic-Achse', 'Technic'], 47: ['Scheibe oder Rumpfteil', 'Fahrzeugteile'], 48: ['Clikits-Teil', 'Andere Sonderteile'], 49: ['Keilplatte', 'Platten mit Extras'], 50: ['Kleines Modellauto', 'Fahrzeugteile'],
  51: ['Technic-Balken', 'Technic'], 52: ['Zahnrad', 'Technic'], 53: ['Technic-Pin', 'Technic'], 54: ['Technic-Buchse', 'Technic'], 55: ['Besonderer Technic-Balken', 'Technic'], 56: ['Werkzeug', 'Andere Sonderteile'], 57: ['Spielfigur', 'Figuren'], 58: ['Aufkleberbogen', 'Aufkleber'], 59: ['Kopf für Figur', 'Figuren'], 60: ['Oberkörper für Figur', 'Figuren'],
  61: ['Beine für Figur', 'Figuren'], 62: ['Kopf für Minipuppe', 'Figuren'], 63: ['Oberkörper für Minipuppe', 'Figuren'], 64: ['Beine für Minipuppe', 'Figuren'], 65: ['Kopfbedeckung', 'Figuren-Zubehör'], 66: ['Modulex-Teil', 'Andere Sonderteile'], 67: ['Runde Fliese', 'Fliesen'], 68: ['Geschoss oder Abschuss', 'Figuren-Zubehör'], 69: ['Energie-Effekt', 'Figuren-Zubehör'], 70: ['Hüftteil für Figur', 'Figuren-Zubehör'],
  71: ['Umhang oder Halsteil', 'Figuren-Zubehör'], 72: ['Schmuck für Kopfbedeckung', 'Figuren-Zubehör'], 73: ['Waffe oder Werkzeug', 'Figuren-Zubehör'], 74: ['Zubehör für Tiere', 'Tiere'], 75: ['Körperteil, Horn oder Kralle', 'Tiere'], 76: ['Pflanze', 'Pflanzen und Stangen'], 77: ['Fremdteil', 'Andere Sonderteile'], 78: ['Stift- oder Uhrenteil', 'Andere Sonderteile']
};
export const EXTRA_GROUPS = ['Technic', 'Figuren', 'Figuren-Zubehör', 'Tiere', 'Fahrzeugteile', 'Duplo', 'Elektrik', 'Aufkleber', 'MEGA', 'Andere Sonderteile'];
/** Häufige Teile genauer benannt. Der englische Name steht immer dabei. */
const EXACT = [
  [/^Technic Axle Pin/, () => 'Technic-Pin mit Achse'], [/^Technic Axle (\d+(?:\.\d)?)\b(.*)/, (m) => `Technic-Achse ${m[1].replace('.', ',')} lang${/Stop|Stud/.test(m[2]) ? ' mit Kopf' : ''}`],
  [/^Technic Pin Long/, () => 'Technic-Pin lang'], [/^Technic Pin 1\/2/, () => 'Technic-Pin halb'], [/^Technic Pin 3\/4/, () => 'Technic-Pin dreiviertel'], [/^Technic Bush 1\/2/, () => 'Technic-Buchse halb'],
  [/^Technic Beam (\d+) x (\d+)(.*)/, (m) => `Technic-Balken ${m[1]}x${m[2]}${/L-Shape/.test(m[3]) ? ', L-Form' : /T-Shape/.test(m[3]) ? ', T-Form' : ''}${/Thin/.test(m[3]) ? ', dünn' : ''}`],
  [/^Technic Gear.*?(\d+) Tooth/, (m) => `Zahnrad mit ${m[1]} Zähnen`], [/Link Tread|^Technic Link/, () => 'Kettenglied'], [/^Duplo Brick (\d+) x (\d+)/, (m) => `Duplo-Stein ${m[1]}x${m[2]}`], [/^Duplo Plate (\d+) x (\d+)/, (m) => `Duplo-Platte ${m[1]}x${m[2]}`]
];
/** Ein Wort im englischen Namen verrät, was es ist. Nur bei Figuren, Zubehör, Tieren, Pflanzen und Rädern. */
const WORDS = { 29: [['tyre|tire', 'Reifen'], ['wheel cover|hubcap', 'Radkappe'], ['wheel', 'Rad']],
  65: [['hair', 'Haare'], ['helmet', 'Helm'], ['hood', 'Kapuze'], ['cap', 'Kappe'], ['hat', 'Hut'], ['crown|tiara', 'Krone'], ['mask', 'Maske']], 71: [['cape|cloak', 'Umhang'], ['armou?r', 'Rüstung'], ['backpack', 'Rucksack'], ['scabbard', 'Schwerthalter'], ['quiver', 'Köcher']],
  73: [['sword|katana', 'Schwert'], ['shield', 'Schild'], ['axe', 'Axt'], ['knife|dagger', 'Messer'], ['bow', 'Bogen'], ['spear|lance', 'Speer'], ['hammer', 'Hammer'], ['wrench|spanner', 'Schraubenschlüssel'], ['shovel', 'Schaufel'], ['gun|blaster|pistol|rifle', 'Waffe'], ['hilt', 'Griff']],
  27: [['telescope', 'Fernrohr'], ['candle', 'Kerze'], ['candlestick', 'Kerzenständer'], ['cup|mug|goblet', 'Becher'], ['bottle', 'Flasche'], ['camera', 'Kamera'], ['key', 'Schlüssel'], ['bag|handbag', 'Tasche'], ['suitcase|briefcase', 'Koffer'], ['broom', 'Besen'], ['skateboard', 'Skateboard'], ['phone', 'Telefon'], ['microphone', 'Mikrofon'], ['coin', 'Münze'], ['carrot', 'Karotte'], ['banana', 'Banane'], ['apple', 'Apfel'], ['bread|baguette', 'Brot'], ['croissant', 'Croissant'], ['pan', 'Pfanne'], ['ski', 'Ski'], ['handcuffs', 'Handschellen'], ['paddle|oar', 'Paddel']],
  28: [['dog', 'Hund'], ['cat', 'Katze'], ['horse', 'Pferd'], ['bird|parrot|owl', 'Vogel'], ['fish', 'Fisch'], ['snake', 'Schlange'], ['spider', 'Spinne'], ['dragon', 'Drache'], ['rabbit|bunny', 'Hase'], ['frog', 'Frosch'], ['rat|mouse', 'Maus'], ['monkey', 'Affe'], ['shark', 'Hai'], ['crab', 'Krebs'], ['pig', 'Schwein'], ['cow', 'Kuh'], ['bear', 'Bär'], ['dolphin', 'Delfin'], ['chicken', 'Huhn'], ['penguin', 'Pinguin'], ['dinosaur', 'Dinosaurier']],
  75: [['tail', 'Schwanz'], ['wing', 'Flügel'], ['horn|barb|claw|tooth', 'Horn oder Kralle'], ['head', 'Tierkopf']], 76: [['flower', 'Blume'], ['leaves|leaf', 'Blätter'], ['tree', 'Baum'], ['vine', 'Ranke'], ['grass|stem', 'Halm']] };
const SIZED = new Set([1, 3, 4, 5, 6, 8, 9, 11, 14, 15, 16, 18, 19, 20, 21, 23, 29, 32, 37, 40, 47, 49, 67]);
export function german(en, cat) {
  for (const [r, f] of EXACT) { const m = r.exec(en); if (m) return f(m); }
  let name = CATS[cat]?.[0] ?? CATS[24][0]; for (const [w, d] of WORDS[cat] ?? []) if (new RegExp(`\\b(${w})s?\\b`, 'i').test(en)) { name = d; break; }
  const s = SIZED.has(+cat) && /(\d+(?: \d\/\d)?) x (\d+(?: \d\/\d)?)(?: x (\d+(?: \d\/\d)?(?![\d/])))?/.exec(en); return s ? `${name} ${s.slice(1).filter(Boolean).join('x')}` : name;
}
const clean = (t) => t.replace(/&/g, 'und').replace(/[<>"#\s]+/g, ' ').trim().slice(0, 120);
/** info: [Kategorie, englischer Name, { Farbe: Kurzadresse des Fotos }] */
export function describe(id, info) {
  const en = clean(info[1]), nr = id.slice(2);
  if (Object.hasOwn(PIECES, nr)) { const [name, look] = PIECES[nr]; return { id, group: 'MEGA', name, en: `MEGA ${nr}`, shape: 'none', extra: true, info, ...look }; }
  return { id, nr: /^\d+[a-z]?$/.test(nr) ? nr : undefined, group: (CATS[info[0]] ?? CATS[24])[1], name: german(en, info[0]), en, w: 1, d: 1, h: 1, shape: 'none', extra: true, info, ...form(nr, info[0], info[1]) };
}
export const CDN = 'https://cdn.rebrickable.com/media/parts/';
/** Kurzadresse eines Fotos: e = nach Elementnummer, l = gezeichnet, p = Foto. */
export const shortUrl = (u) => (!u?.startsWith(CDN) ? '' : u.slice(CDN.length).replace(/^elements\/(\w+)\.jpg$/, 'e$1').replace(/^ldraw\/(.*)\.png$/, 'l$1').replace(/^photos\/(.*)\.jpg$/, 'p$1'));
export const longUrl = (s) => CDN + (s.startsWith('elements/') || s.startsWith('ldraw/') || s.startsWith('photos/') ? s : s[0] === 'e' ? `elements/${s.slice(1)}.jpg` : s[0] === 'l' ? `ldraw/${s.slice(1)}.png` : `photos/${s.slice(1)}.jpg`);
