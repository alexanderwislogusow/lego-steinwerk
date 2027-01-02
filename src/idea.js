// Der Kopier-Weg: Steinwerk schreibt einen Auftrag für eine KI wie Gemini, die
// antwortet mit einfachen Formen, und daraus wird hier ein Modell.
import { PARTS, COLORS, isClear } from './catalog.js';
import { plain, tint } from './wish.js';

const NAMES = Object.fromEntries(Object.entries(COLORS).filter(([c]) => !isClear(c)).map(([c, [n]]) => [c, plain(n.replace(/ü/g, 'ue'))]));
/** Farben, von denen viel da ist, die häufigste zuerst. */
export function lead(stock) {
  const n = {}; for (const P of PARTS) if (P.gen === 'box') for (const [c, k] of Object.entries(stock[P.id] ?? {})) if (NAMES[c]) n[c] = (n[c] ?? 0) + k * P.w * P.d * P.h;
  const l = Object.entries(n).sort((a, b) => b[1] - a[1]); return l.filter(([, k]) => k > l[0][1] * 0.1).slice(0, 9).map(([c]) => c);
}
export function order(wish, stock = {}) {
  const have = lead(stock);
  return `Entwirf ein Modell für Klemmbausteine: ${wish.trim() || 'das, was auf dem Bild zu sehen ist'}.
Wenn ich ein Bild angehängt habe, nimm es als Vorlage.

Antworte nur mit Text, ohne Bild. Beschreibe das Modell als Liste einfacher Formen in einem einzigen Codeblock, eine Form pro Zeile. Ein Programm liest die Liste, halte dich deshalb genau an diese Schreibweise:

name Pilz
zylinder weiss x=12 z=12 y=0-8 r=3
zylinder rot x=12 z=12 y=7-14 r=8-2
tupfen weiss auf=rot n=9
kugel weiss x=12 y=13 z=8 rx=2 ry=2 rz=2
quader gruen x=6-18 y=0-2 z=6-18
rolle schwarz x=5 y=3 z=4-6 r=3
punkt schwarz x=10 y=5 z=9

Bedeutung:
- x geht von links nach rechts, y vom Boden (0) nach oben, z von vorn (0) nach hinten. Alle Zahlen liegen zwischen 0 und 24.
- quader: Kasten von bis.
- kugel: Mitte x y z und die drei Radien, auch als Ei.
- zylinder: steht senkrecht. r=3 ist gerade, r=8-2 läuft nach oben spitz zu.
- rolle: liegender Zylinder, zum Beispiel ein Rad. Die Achse läuft in die Richtung, bei der du von-bis angibst.
- punkt: ein einzelner Farbtupfer auf der Oberfläche, für Augen, Nase oder Knöpfe.
- tupfen: viele gleiche Flecken, gleichmäßig verteilt auf allem, was die Farbe hinter auf= hat. n ist die Anzahl, 5 bis 13. Nimm das immer für Muster wie beim Fliegenpilz, Marienkäfer oder Osterei und setz solche Flecken nie einzeln als Kugeln.
- Spätere Zeilen übermalen frühere.

So gehst du vor (nicht hinschreiben, nur überlegen):
1. Woran erkennt man das Motiv auf den ersten Blick, und womit könnte man es verwechseln? Mach die Merkmale deutlich, die den Unterschied ausmachen. Beispiele: Katze = runder Kopf, flache Schnauze, kurze spitze Dreiecksohren weit auseinander, langer Schwanz nach oben, Sitzhaltung. Hase = lange Ohren, Stummelschwanz. Hund = lange Schnauze, Schlappohren. Pferd = langer Hals, lange Beine.
2. Stimmen die Proportionen? Der Kopf darf bei Tieren und Figuren groß sein, etwa ein Drittel der Höhe.
3. Lies deine Liste noch einmal und stell dir den Umriss von der Seite und von vorn vor. Korrigiere, was nicht passt.

Regeln:
- Das Modell wird klein gebaut, 24 entspricht oft nur 16 Noppen. Übertreibe, was typisch ist, und lass Kleinkram weg.
- Nutze den Platz aus: Die längste Seite geht von 0 bis 24.
- Alle Formen stecken ein Stück ineinander. Nichts schwebt. Was herunterhängt (Rüssel, Arme, Schwanz), liegt am Körper an oder reicht bis zum Boden.
- Alles ist mindestens 2 dick, Beine und Hälse mindestens 3.
- Das Modell steht von allein. Eine Bodenplatte nur, wenn es sonst umfällt, dann knapp und 1 hoch.
- Man sieht das Modell von vorn und etwas von rechts. Figuren, sitzende Tiere und alles mit Gesicht schauen nach vorn (kleines z): Augen nebeneinander auf der Vorderseite, gleiche Höhe, gleiches z. Nur lange Tiere auf vier Beinen und Fahrzeuge zeigst du von der Seite, Kopf oder Front nach rechts (großes x), Augen an den Kopfseiten.
- Was aus dem Kopf ragt (Ohren, Hörner, Schnabel), ist unten mindestens 4 breit und ragt deutlich heraus. Zwischen zwei Ohren oder zwei Beinen bleiben mindestens 4 frei.
- Wenige Farben: eine Hauptfarbe für den ganzen Körper, dazu eine oder zwei für Einzelheiten.
- 8 bis 30 Formen reichen.
- Erlaubte Farben: ${Object.values(NAMES).join(', ')}.${have.length ? `\n- Am meisten Steine habe ich in: ${have.map((c) => NAMES[c]).join(', ')}. Nimm für große Flächen möglichst diese Farben, wenn sie zum Motiv passen.` : ''}`;
}

/** Nachbessern im selben Chat. */
/** Gemini sieht das gebaute Ergebnis und prüft es selbst. */
export const review = (wish, stock, old, name) => `${again(wish, stock, old, name, 'Schau dir das Bild kritisch an. Erkennt jemand, der den Wunsch nicht kennt, sofort das Motiv? Prüfe Umriss, Proportionen, Farben, Gesicht und ob etwas Wichtiges fehlt oder verdeckt ist. Ändere nur, was das Modell wirklich besser macht, und behalte, was gut ist. Mach es nicht größer oder verwinkelter und ergänze keine Bodenplatte. Einzelne Steine in falscher Farbe liegen am Vorrat, nicht an deiner Liste.')}
Nur wenn es nichts zu verbessern gibt, antworte stattdessen mit dem einen Wort: passt`;
/** Nachbessern in einem Zug: mit Auftrag, alter Liste und Bild. */
export const again = (wish, stock, old, name, note) => `${order(wish, stock)}

So sah dein letzter Entwurf aus, das Bild zeigt das gebaute Ergebnis:
${old}

${better(name, note)}`;
export const better = (name, note) => `Die Steine sind gebaut, aber ${name ? `„${name}“` : 'das Modell'} passt noch nicht. Wenn ein Bildschirmfoto dabei ist, zeigt es das Ergebnis.
${note.trim() ? `Das soll anders werden: ${note.trim()}` : 'Man erkennt das Motiv nicht gut genug.'}
Vergleiche Umriss und Proportionen mit dem echten Vorbild und ändere, was nicht stimmt, ruhig deutlich. Schreib dann die vollständige Liste neu, genau in derselben Schreibweise, in einem einzigen Codeblock und ohne Bild.`;

const SHAPES = [['quader', /quader|wurfel|kasten|block|box|cube/], ['zylinder', /zylinder|kegel|cylinder|cone|saule/], ['kugel', /kugel|ellipsoid|sphere|ball|\bei\b/], ['rolle', /rolle|\brad\b|wheel|disc|scheibe/], ['punkt', /punkt|dot|point|auge/]];
const OTHER = { white: 'weiss', black: 'schwarz', red: 'rot', green: 'gruen', yellow: 'gelb', blue: 'blau', pink: 'rosa', purple: 'lila', brown: 'braun', gray: 'hellgrau', grey: 'hellgrau', magenta: 'rosa', cyan: 'hellblau', ocker: 'dunkelbeige', hautfarbe: 'beige' };
const NUM = '-?\\d+(?:[.,]\\d+)?', PAIR = new RegExp(`(?<![a-z])(x|y|z|rx|ry|rz|r|h)\\s*[=:]\\s*(${NUM})(?:\\s*(?:-|–|—|\\.\\.+|bis|to)\\s*(${NUM}))?`, 'g');
const num = (t) => Math.max(-60, Math.min(90, parseFloat(t.replace(',', '.'))));
/** Liest die Antwort. Alles, was keine Form ist, wird überlesen. { name, parts, bad } */
export function readIdea(text) {
  const parts = [], bad = []; let name = '';
  // Wer den ganzen Chat kopiert, hat den Auftrag samt Beispiel mit dabei.
  const end = Math.max(text.lastIndexOf('Erlaubte Farben:'), text.lastIndexOf('Am meisten Steine habe ich in:')); if (end >= 0) text = text.slice(text.indexOf('\n', end) < 0 ? text.length : text.indexOf('\n', end));
  for (const raw of text.slice(0, 60000).split(/\r?\n|;/)) {
    const line = raw.replace(/(#|\/\/).*/, '').replace(/^[\s>*•`\-\d.)]+(?=[a-zäöü])/i, '').trim(), low = line.toLowerCase(), word = plain(line);
    const n = /^name\b\s*[:=]?\s*(.+)$/i.exec(line); if (n) { name ||= n[1].replace(/[*`"„“]/g, '').trim().slice(0, 40); continue; }
    // Ein Muster aus gleichen Flecken. Es zählt als punkt, weil es keinen eigenen Körper hat.
    if (/^(tupfen|flecken|dots|spots)\b/.test(word)) {
      const on = /auf\s*[=:]?\s*([a-zäöüß]+)/.exec(low)?.[1], hue = (w) => tint(w.replace(/ue/, 'u')) ?? tint(w) ?? OTHER[w], c = plain(low.replace(/auf\s*[=:]?\s*[a-zäöüß]+/, '')).split(' ').slice(1).map(hue).find(Boolean);
      if (c && parts.length < 250) parts.push({ kind: 'punkt', c, spots: +(/\b(?:n|anzahl)\s*[=:]\s*(\d+)/.exec(low)?.[1] ?? 9), on: on ? hue(plain(on)) : undefined, x: [12, 12], y: [12, 12], z: [12, 12] }); else bad.push(line); continue;
    }
    const first = word.split(' ').slice(0, 1).join(' '), kind = SHAPES.find(([, r]) => r.test(first))?.[0]; if (!kind || !/[=:]\s*-?\d/.test(low)) continue;
    const v = {}; for (const [, k, a, b] of low.matchAll(PAIR)) v[k] = b === undefined ? [num(a), num(a)] : [num(a), num(b)];
    const c = word.split(' ').slice(1).map((w) => tint(w.replace(/ue/, 'u')) ?? tint(w) ?? OTHER[w]).find(Boolean), g = { kind, c: c ?? 'hellgrau' };
    for (const k of ['x', 'y', 'z']) if (v[k]) g[k] = kind === 'zylinder' && k === 'y' ? v[k] : [...v[k]].sort((a, b) => a - b);
    const mid = (k) => (g[k][0] + g[k][1]) / 2, flat = (k) => g[k][0] === g[k][1];
    if (!g.x || !g.y || !g.z) { bad.push(line); continue; }
    if (kind === 'kugel') { const r = v.r?.[0]; g.r = ['x', 'y', 'z'].map((k) => Math.abs(v['r' + k]?.[0] ?? (flat(k) ? r ?? 0 : (g[k][1] - g[k][0]) / 2))); if (g.r.some((q) => !q)) { bad.push(line); continue; } }
    if (kind === 'quader' && v.h && flat('y')) g.y[1] += v.h[0];
    if (kind === 'zylinder') { if (v.h && flat('y')) g.y[1] += v.h[0]; g.r = v.r ?? (v.rx && [v.rx[0], v.rx[0]]); if (!g.r || flat('y')) { bad.push(line); continue; } if (g.y[0] > g.y[1]) { g.y.reverse(); g.r = [...g.r].reverse(); } g.r = g.r.map(Math.abs); }
    if (kind === 'rolle') { g.axis = ['x', 'y', 'z'].filter((k) => !flat(k)).sort((a, b) => g[a][1] - g[a][0] - g[b][1] + g[b][0])[0] ?? 'z'; if (!v.r) { bad.push(line); continue; } g.r = [Math.abs(v.r[0]), Math.abs(v.r[1])]; if (flat(g.axis)) { g.thin = true; g[g.axis][0]--; g[g.axis][1]++; } }
    if (kind !== 'quader') for (const k of ['x', 'y', 'z']) if (!(kind === 'zylinder' && k === 'y') && !(kind === 'rolle' && k === g.axis)) g[k] = [mid(k), mid(k)];
    if (parts.length < 250) parts.push(g);
  }
  return { name, parts: bricks(parts), bad };
}
/** Manche Listen zählen Noppen und Platten statt gleicher Maße: Ein Fahrzeug wäre dann höher als lang. Das wird umgerechnet. */
function bricks(parts) {
  const wheels = parts.filter((g) => g.kind === 'rolle'), body = parts.filter((g) => g.kind === 'quader'); if (wheels.length < 4 || body.length < 3) return parts;
  const wide = (l, k) => Math.max(...l.map((g) => g[k][1])) - Math.min(...l.map((g) => g[k][0])), mid = (g, k) => (g[k][0] + g[k][1]) / 2;
  const side = wide(body, 'x') < wide(body, 'z') ? 'x' : 'z', far = side === 'x' ? 'z' : 'x';
  // Räder ohne Breite stehen quer zur Fahrtrichtung.
  for (const g of wheels) if (g.thin && g.axis !== side) { const a = mid(g, side), b = mid(g, far); g[side] = [a - 1, a + 1]; g[far] = [b, b]; g.axis = side; }
  if (wide(body, 'y') < wide(body, far) * 1.2) return parts;
  return parts.map((g) => {
    const o = { ...g, y: g.y.map((v) => v * 0.4) };
    if (g.kind === 'quader') { o.y = [g.y[0] * 0.4, (g.y[1] + 1) * 0.4]; for (const k of ['x', 'z']) o[k] = [g[k][0] - 0.5, g[k][1] + 0.5]; }
    if (g.kind === 'kugel') o.r = [g.r[0], g.r[1] * 0.4, g.r[2]];
    if (g.kind === 'rolle') { const r = Math.min(...g.r, 1.4); o.r = [r, r]; o.y = [r, r]; }
    if (g.kind === 'zylinder') o.r = g.r.map((r) => Math.max(0.5, r - 0.5));
    return o;
  });
}
/** Äußere Maße einer Form: [x0, x1, y0, y1, z0, z1] */
export function bounds(g) {
  if (g.kind === 'quader' || g.kind === 'punkt') return [...g.x, ...g.y, ...g.z];
  const r = g.kind === 'kugel' ? g.r : Array(3).fill(Math.max(...g.r)), fix = g.kind === 'zylinder' ? 'y' : g.kind === 'rolle' ? g.axis : '';
  return ['x', 'y', 'z'].flatMap((k, i) => (k === fix ? g[k] : [g[k][0] - r[i], g[k][0] + r[i]]));
}
