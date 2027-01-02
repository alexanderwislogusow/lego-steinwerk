// Sonderteile, mit denen Steinwerk bauen kann: Form, Maße und wo sie Halt finden. Wer wohin kommt, steht in adorn.js.
// Maße wie im Katalog: w, d in Noppen, h in Platten. foot: nur die mittleren Noppen halten (Bäume).
// on/top: Steckverbindung bei Figuren, Beine > Oberkörper > Kopf > Haare, dazu die Hand.
const thing = (name, shape, w, d, h, tags, c, more) => ({ name, shape, w, d, h, tags, c, deco: true, ...more });
const tool = (name, h, c) => ({ name, shape: 'tool', w: 1, d: 1, h, on: 'hand', c, deco: true });
const wear = (name, shape, c) => ({ name, shape, w: 1, d: 1, h: 2, on: 'hat', c, deco: true });
/** Teile mit fester Nummer. tags: wozu sie passen. c: übliche Farbe beim Dazukaufen. */
export const THINGS = {
  3470: thing('Obstbaum', 'tree', 4, 4, 18, 'garten', 'gruen', { foot: 2 }), 3471: thing('Große Tanne', 'pine', 4, 4, 20, 'garten', 'gruen', { foot: 2 }), 2435: thing('Kleine Tanne', 'pine', 2, 2, 12, 'garten', 'gruen'), 6064: thing('Busch', 'bush', 2, 2, 12, 'garten', 'gruen'),
  6255: thing('Pflanze mit 3 Blättern', 'sprout', 1, 1, 2, 'garten tier', 'gruen'), 30176: thing('Bambusblätter', 'sprout', 1, 1, 2, 'garten tier', 'gruen'), 71752: thing('Strohballen', 'bale', 2, 2, 2, 'garten last', 'beige'),
  33320: thing('Frosch', 'frog', 1, 1, 2, 'garten tier', 'gruen'), 2546: thing('Papagei', 'bird', 1, 1, 4, 'garten tier schiff', 'rot'), 33121: thing('Krebs', 'crab', 1, 1, 2, 'tier schiff', 'rot'),
  4079: thing('Stuhl', 'chair', 2, 2, 5, 'haus', 'braun'), '4079b': thing('Stuhl', 'chair', 2, 2, 5, 'haus', 'braun'), '4345a': thing('Briefkasten', 'crate', 2, 2, 6, 'haus', 'rot'), '4345b': thing('Briefkasten', 'crate', 2, 2, 6, 'haus', 'rot'), 61780: thing('Kiste 2x2', 'crate', 2, 2, 6, 'last schiff', 'braun'), 30150: thing('Kiste 3x4', 'crate', 4, 3, 5, 'last schiff', 'braun'),
  2489: thing('Fass', 'barrel', 2, 2, 6, 'last schiff burg haus', 'braun'), 95343: thing('Eimer', 'bucket', 1, 1, 3, 'haus garten', 'hellgrau'), 2343: thing('Kelch', 'goblet', 1, 1, 3, 'burg haus', 'gold'), 3899: thing('Tasse', 'cup', 1, 1, 2, 'haus', 'weiss'), 95228: thing('Flasche', 'bottle', 1, 1, 4, 'haus schiff', 'tklar'),
  50943: thing('Lufteinlass', 'scoop', 2, 2, 3, 'auto technik', 'hellgrau'), '3829c01': thing('Lenkrad mit Ständer', 'wheelstand', 2, 1, 5, 'auto schiff', 'hellgrau'), '4599a': thing('Wasserhahn', 'tap', 1, 1, 3, 'technik', 'hellgrau'), '4599b': thing('Wasserhahn', 'tap', 1, 1, 3, 'technik', 'hellgrau'), '298c02': thing('Hebel', 'lever', 1, 1, 4, 'auto technik', 'hellgrau'),
  15470: thing('Sahnehäubchen', 'swirl', 1, 1, 2, 'tier', 'weiss'), 53119: thing('Häufchen', 'swirl', 1, 1, 2, 'tier', 'braun'), 85975: thing('Kleiner Hut', 'fez', 1, 1, 2, 'tier', 'rot'), 64644: thing('Fernrohr', 'scope', 1, 1, 5, 'burg schiff technik', 'schwarz'), 43888: thing('Hohe Säule', 'pillar', 1, 1, 18, 'burg', 'hellgrau'),
  98100: thing('Kegelstumpf 2x2', 'stump', 2, 2, 3, 'technik burg', 'hellgrau'), '30151a': thing('Glaskuppel', 'jar', 2, 2, 5, 'technik', 'tklar'), '30151b': thing('Glaskuppel', 'jar', 2, 2, 5, 'technik', 'tklar'), 15332: thing('Geländer 1x4', 'rail', 4, 1, 6, 'haus burg schiff garten', 'weiss'), 30055: thing('Geländer 1x4', 'rail', 4, 1, 6, 'haus burg schiff garten', 'weiss'),
  21459: tool('Schwert', 7, 'silber'), 3847: tool('Kurzes Schwert', 6, 'hellgrau'), 4497: tool('Speer', 12, 'braun'), 3835: tool('Axt', 7, 'schwarz'), 3837: tool('Schaufel', 8, 'schwarz'), 4522: tool('Hammer', 5, 'schwarz'), 4006: tool('Schraubenschlüssel', 5, 'dunkelgrau'), 3836: tool('Besen', 9, 'braun'), 4528: tool('Pfanne', 4, 'schwarz'),
  3901: wear('Kurze Haare', 'hair2', 'braun'), 6093: wear('Haare mit Zopf', 'hair2', 'schwarz'), 4485: wear('Kappe', 'cap', 'rot'), 3833: wear('Bauhelm', 'cap', 'gelb'), 3878: wear('Zylinder', 'tophat', 'schwarz'),
  '3626b': { name: 'Kopf für Figur', shape: 'head', w: 1, d: 1, h: 3, on: 'neck', top: 'hat', c: 'gelb', deco: true },
  ...Object.fromEntries(['973c22h01', '973c28h01', '973c31h01'].map((n, i) => [n, { shape: 'torso', w: 2, d: 1, h: 4, on: 'hip', top: 'neck', c: ['rot', 'blau', 'gruen'][i], deco: true }])),
  ...Object.fromEntries(['970c03', '970c22', '970c28'].map((n, i) => [n, { shape: 'legs', w: 2, d: 1, h: 5, top: 'hip', c: ['schwarz', 'rot', 'blau'][i], deco: true }])),
  // Gleich große Steine und Platten mit Löchern: Sie ersetzen ihr glattes Gegenstück.
  3709: { name: 'Lochplatte 2x4', shape: 'box', w: 4, d: 2, h: 1, like: '3020' }, 32001: { name: 'Lochplatte 2x6', shape: 'box', w: 6, d: 2, h: 1, like: '3795' }, 3738: { name: 'Lochplatte 2x8', shape: 'box', w: 8, d: 2, h: 1, like: '3034' }, 90258: { name: 'Stein 2x2 mit Rillen', shape: 'box', w: 2, d: 2, h: 3, like: '3003' }, 17485: { name: 'Runder Stein 2x2 mit Pinlöchern', shape: 'round', w: 2, d: 2, h: 3, like: '3941' }
};
const HATS = [['hair', 'hair2'], ['top hat', 'tophat'], ['helmet', 'helm'], ['cap|hat|hood|crown|beanie|wrap', 'cap']];
const TOOLS = [['spear|pike|lance|staff|trident|halberd', 12], ['sword|katana|cutlass|scimitar|rapier', 7], ['pickaxe|axe|battleaxe', 7], ['shovel|broom', 8], ['hammer|mallet|wrench|spanner|knife|dagger', 5]];
const find = (list, en) => list.find(([w]) => new RegExp(`\\b(${w})\\b`, 'i').test(en))?.[1];
/** Form eines Sonderteils oder null, wenn ich damit nicht bauen kann. nr ohne „x:“, cat und en von Rebrickable. */
export function form(nr, cat, en) {
  const base = nr.replace(/(pr|pat|ps)\d.*$/, ''); cat = +cat;
  if (Object.hasOwn(THINGS, base)) { const { name, ...f } = THINGS[base]; return { ...f, ...(name && { name }) }; }
  if (/minidoll|duplo/i.test(en)) return null;
  const like = (k) => { const { name, c, tags, ...f } = THINGS[k]; return f; };
  if (cat === 59 && /^3626[abc]?$/.test(base)) return like('3626b');
  if (cat === 60 && /^973[a-z]\d/.test(nr)) return like('973c22h01');
  if (cat === 61 && /^970[a-z]\d/.test(nr)) return like('970c03');
  if (cat === 65) { const shape = find(HATS, en); return shape ? { ...like('3901'), shape } : null; }
  if (cat === 73 && /^(Weapon|Tool|Equipment)\b/.test(en) && !/hilt|blade only|holder/i.test(en)) { const h = find(TOOLS, en); return h ? { ...like('21459'), h } : null; }
  return null;
}
