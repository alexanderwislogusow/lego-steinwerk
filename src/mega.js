// Sets von MEGA. Rebrickable kennt sie nicht, die Mengen stammen von der Teileseite im Bauheft.
// Gleiche Grundformen zählen als normale Bausteine. Alles andere ist ein Sonderteil „x:AM…“: gezählt und gezeichnet, aber nicht verbaut.
const arc = (cx, cz, r, from, to) => Array.from({ length: 9 }, (_, i) => { const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
const poly = (w, d, pts, on, h = 1) => ({ draw: 'poly', w, d, h, poly: pts, full: new Set(on) });
const clip = (w, d, end) => ({ draw: 'clip', w, d, h: 1, end });
const sh = (draw, w, d, h, more) => ({ draw, w, d, h, ...more });
/** Nummer: [Name, Bild] */
export const PIECES = {
  AM75313: ['Gebogene Spitze mit Stift', sh('horn', 1, 1, 2)], AM79425: ['Kleine Kralle', sh('claw', 1, 1, 1)], AM80181: ['Spitze mit Stift', sh('spike', 1, 1, 2)], AM76558: ['Runder Stein 1x1, flach', sh('round', 1, 1, 2)],
  AM76204: ['Zunge, Fliese 1x1 halbrund', { ...poly(1, 1, [[0, 1], [0, 0.5], ...arc(0.5, 0.5, 0.5, 180, 360), [1, 1]], []), flat: true }], AM17003: ['Stift mit Ring', sh('pin', 2, 1, 1)], AM78275: ['Runder Stein 1x1 mit Kerbe', sh('round', 1, 1, 3)], AM78291: ['Gelenkkugel mit Stift', sh('ballpin', 2, 1, 1)],
  AM76058: ['Platte 1x1 mit Rohr', clip(1, 1, 'tube')], AM78289: ['Gelenkpfanne mit Kugel', sh('cupball', 2, 1, 1)], AM78296: ['Gelenkpfanne mit Stift', sh('cuppin', 2, 1, 1)], AM79377: ['Platte 1x1 mit Gelenkkugel', clip(1, 1, 'ball')],
  AM79590: ['Platte 1x1 mit Noppe seitlich', clip(1, 1, 'nub')], AM79665: ['Fliese 1x1 mit Noppe seitlich', { ...clip(1, 1, 'nub'), flat: true }], AM19900: ['Klammer mit 2 Greifern', { ...clip(2, 1, 'two'), flat: true }], AM79070: ['Platte 1x2 mit 2 Noppen seitlich', clip(2, 1, 'nubs')], AM17131: ['Kleiner Keil', sh('wedgetile', 2, 1, 2)],
  AM72002: ['Stufenplatte 1x2', sh('step', 2, 1, 2)], AM19165: ['Bogenstein mit Mittelnoppe', sh('saddle', 3, 1, 2)], AM18665: ['Keilplatte mit 2 Noppen links', poly(2, 2, [[0, 0], [2, 0], [2, 1], [0, 2]], ['0,0', '1,0'])], AM18666: ['Keilplatte mit 2 Noppen rechts', poly(2, 2, [[0, 0], [2, 0], [2, 2], [0, 1]], ['0,0', '1,0'])],
  AM78486: ['Bogenstein glatt, flach', sh('curve', 1, 3, 2)], AM17788: ['Bogenstein glatt, hoch', sh('curve', 1, 3, 3)], AM78281: ['Gelenkstein 1x2 mit Schlitz', sh('slot', 2, 1, 3)], AM03017: ['Bogenstein 1x2, oben rund', sh('dome', 2, 1, 3)],
  AM04322: ['Viertelbogen-Platte mit 2 Noppen', poly(3, 3, [...arc(0, 0, 3, 0, 90), ...arc(0, 0, 2, 90, 0)], ['2,0', '0,2'])], 'AS-GWY77-05': ['Pokéball', sh('globe', 2, 2, 5)], AM74060: ['Schräge mit 3 Noppen rundum', sh('saddle', 3, 1, 3)],
  AM76525: ['Runde Ecke, flach', sh('petal', 2, 2, 2)], AM80799: ['Runde Ecke, mittel', sh('petal', 2, 2, 3)], AM80634: ['Runde Ecke, hoch', sh('petal', 2, 2, 5)], AM78381: ['Flamme am Schwanz', sh('flame', 1, 1, 4)], AM04321: ['Ecke umgekehrt, 3 Noppen', sh('hipdown', 2, 2, 3)], AM04320: ['Runde Ecke mit Noppe', sh('cone', 2, 2, 3)],
  AM80143: ['Platte 1x3 mit Noppen unten', sh('box', 3, 1, 1)], AM78412: ['Platte 1x2 mit 2 Gelenkkugeln', clip(2, 1, 'balls')], AM80765: ['Platte 1x2 mit Klammer am Ende', clip(2, 1, 'endclip')], AM77465: ['Platte 2x3, eine Ecke fehlt', poly(3, 2, [[0, 0], [3, 0], [3, 2], [1, 2], [1, 1], [0, 1]], ['0,0', '1,0', '2,0', '1,1', '2,1'])],
  AM07230: ['Bogenstein glatt, lang', sh('curve', 1, 4, 3)], AM08481: ['Bogenstein glatt, steil', sh('curve', 1, 2, 6)], AM18776: ['Runder Keil rechts mit Noppe', sh('wedgeR', 2, 2, 3)], AM18775: ['Runder Keil links mit Noppe', sh('wedgeL', 2, 2, 3)],
  AM03323: ['Platte 2x4, runde Ecke links', poly(4, 2, [[0, 0], [4, 0], [4, 2], ...arc(2, 0, 2, 90, 180)], ['0,0', '1,0', '2,0', '3,0', '1,1', '2,1', '3,1'])], AM03324: ['Platte 2x4, runde Ecke rechts', poly(4, 2, [[0, 0], ...arc(2, 0, 2, 0, 90), [0, 2]], ['0,0', '1,0', '2,0', '3,0', '0,1', '1,1', '2,1'])],
  AM81154: ['Arm mit Gelenk', sh('elbow', 1, 1, 4)], 'AS-GWY77-02': ['Unterkiefer', sh('jaw', 2, 3, 1)], 'AS-GWY77-01': ['Kopf von Glurak', sh('beak', 2, 3, 4)], AM78388: ['Feuerstrahl', sh('leaves', 1, 5, 1)], AM77466: ['Gebogene Stange für den Flügel', sh('rod', 6, 1, 1)], 'AS-GWY77-04': ['Flügel links', sh('wing', 6, 3, 1)], 'AS-GWY77-03': ['Flügel rechts', sh('wing', 6, 3, 1)]
};
/** Nummer: [Name, Teile, Suchwörter, Liste wie in public/sets] */
const SETS = {
  GWY77: ['Charizard (Glurak)', 222, 'glurak dracaufeu charizard pokemon', `x:AM75313 orange 2,x:AM79425 weiss 12,x:AM80181 orange 2,6141 orange 14,x:AM76558 orange 2,x:AM76204 rosa 1,x:AM17003 orange 2,x:AM78275 orange 6,87087 rot 4,x:AM78291 orange 7,
x:AM76058 orange 2,x:AM78289 orange 1,x:AM78296 orange 5,x:AM79377 orange 5,x:AM79590 orange 2,x:AM79665 orange 1,x:AM19900 orange 2,35480 orange 2,x:AM79070 orange 4,x:AM17131 orange 2,3069 orange 3,
3023 orange 17,3023 beige 6,14417 orange 4,14704 orange 2,x:AM72002 orange 2,x:AM19165 orange 6,x:AM18665 orange 2,x:AM18666 orange 2,x:AM78486 orange 5,x:AM17788 beige 9,
x:AM78281 orange 4,x:AM03017 orange 4,3665 orange 2,x:AM04322 orange 2,x:AM04322 beige 3,2420 orange 2,x:AS-GWY77-05 weiss 1,11211 orange 4,x:AM74060 orange 2,4032 weiss 1,
3022 rot 1,3022 orange 6,3022 beige 2,x:AM76525 orange 4,x:AM80799 beige 4,x:AM78381 tklar 1,x:AM04321 orange 2,x:AM04320 orange 2,3623 orange 11,x:AM80143 orange 3,
x:AM78412 orange 1,x:AM80765 orange 1,x:AM77465 rot 1,3710 orange 1,x:AM07230 orange 3,x:AM08481 orange 2,x:AM80634 orange 2,x:AM18776 orange 1,x:AM18775 orange 1,x:AM03323 orange 1,
x:AM03324 orange 1,x:AM81154 orange 2,x:AS-GWY77-02 orange 1,x:AS-GWY77-01 orange 1,x:AM78388 tklar 2,x:AM77466 orange 2,x:AS-GWY77-04 tuerkis 1,x:AS-GWY77-03 tuerkis 1`]
};
/** „gwy 77“ wird zu „GWY77“, alles andere zu „“. */
export const megaNr = (t) => { const m = /^(?:mega\s+)?([a-z]{3})[\s-]?(\d{2})$/i.exec(t.trim()); return m ? m[1].toUpperCase() + m[2] : ''; };
export const megaSet = (nr) => { if (!Object.hasOwn(SETS, nr)) return null; const [name, count, , l] = SETS[nr]; return { name, count, lots: l.split(',').map((x) => { const [id, c, n] = x.trim().split(' '); return [id, c, +n]; }) }; };
export const megaList = Object.entries(SETS).map(([nr, [name, count, words]]) => ({ nr, name, count, words }));
