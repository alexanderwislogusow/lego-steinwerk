# Steinwerk

Eine Android-App für Klemmbausteine: eigene Steine eintragen, Modelle daraus entwerfen lassen, in 3D ansehen und Schritt für Schritt nachbauen.

Privates Fan-Projekt. LEGO ist eine Marke der LEGO Gruppe, die dieses Projekt weder unterstützt noch autorisiert hat.

## Auf dem Tablet installieren

1. Rechts unter **Releases** die neueste Version öffnen und `steinwerk.apk` antippen.
2. Android fragt, ob der Browser Apps installieren darf. Erlauben, dann installieren.

Danach aktualisiert sich die App selbst: Sie lädt neue Versionen im Hintergrund und installiert sie, sobald man sie verlässt (ab Android 12, darunter per Knopf auf dem Startbild). Beim ersten Mal fragt Android, ob Steinwerk Apps installieren darf.

Dafür braucht das Repository das Secret `KEYSTORE_B64` mit dem festen Signierschlüssel (Alias und Passwort `steinwerk`). Der Workflow „Gerätetest“ prüft Start und Selbst-Update im Simulator.

## Sets

Unter „Meine Steine“ lassen sich ganze Sets über Nummer, Name oder Thema eintragen. Die Teilelisten in `public/sets` stammen aus den [freien Tabellen von Rebrickable](https://rebrickable.com/downloads/). Neu erzeugen: `themes`, `colors`, `parts`, `part_relationships`, `sets`, `inventories`, `inventory_parts` und `inventory_minifigs` als `.csv.gz` in einen Ordner laden, dann `node tools/sets.mjs <Ordner> 10698`. Was der Katalog nicht kennt, landet als Sonderteil mit Name und Foto in `public/sets/extra.js` (siehe `src/extra.js`): Es zählt zum Bestand. Mit den Teilen aus `src/special.js` (Figuren, Tiere, Pflanzen, Zubehör) baut Steinwerk auch, wenn man es beim Entwerfen einschaltet: `src/adorn.js` setzt sie auf das fertige Modell. Nach Änderungen am Katalog muss es neu laufen.

## Steine eintragen

- Farbe wählen und bei jedem Teil +1, +5 oder +20 antippen.
- Große Mengen wiegen: Teil antippen, Gewicht eingeben.
- Liste einlesen: eine Zeile pro Teil, `Anzahl Farbe Nummer`, zum Beispiel `12 rot 3001`. Ist ein Teil unklar, stehen mehrere Nummern da (`1 rot 3045|60481`) und die App fragt nach. Farben und Nummern stehen in `src/catalog.js`.

## Aufbau

- `src/catalog.js` Teile, Farben, Listen, `src/more.js` seltenere Teile. Kommen Teile dazu, in `src/sets.js` `VERSION` hochzählen, dann ergänzen sich eingetragene Sets von selbst
- `src/engine.js` Baupläne, Generator, Prüfung, Schritte, Ersatzteile
- `src/plans.js` große Baupläne: Burg, großes Haus, Lastwagen, Segelschiff, Flugzeug, Dinosaurier
- `src/figures.js` freie Formen: Motorrad, Blume, Baum, Rakete, Roboter, Hund, Katze, Herz
- `src/hand.js` von Hand entworfene kleine Modelle (Katze, Hund, Blume, Fliegenpilz, Knubbel, Brummel, Reisemobil, Kamerawagen): jeder Stein hat seinen Platz und festgelegten Ersatz
- `src/gemini.js` direkte Verbindung zu Gemini mit eigenem Schlüssel, nur in der Android-App; danach sieht Gemini das gebaute Modell und bessert einmal nach
- `src/idea.js` Kopier-Weg für eigene Ideen: schreibt den Auftrag für Gemini und liest die Antwort (Formen mit Farbe und Maß)
- `src/wish.js` versteht Wünsche als Text („großes rotes Motorrad“): Modell, Farbe, Größe
- `src/finish.js` Feinschliff mit besonderen Teilen: Bögen, Schrägen, Fliesen, Blumen, seitlich angesteckte Lampen
- `src/view.js` 3D-Formen und Anzeige
- `src/main.js` Oberfläche
- `src/start.js` Startbestand von den Testfotos

```
npm ci
npm test
npm run build
```

`node test.mjs burg,dino` prüft nur einzelne Modellarten.

Verwendet three.js (MIT) und die Schrift Rubik (SIL Open Font License).

Sets von MEGA stehen in `src/mega.js`. Die Mengen stammen von der Teileseite im Bauheft, die Bilder der Teile sind selbst gezeichnet.

## Passende Sets

Fehlen einem Modell Teile, schlägt `src/advise.js` Sets vor, einzeln und zusammen (höchstens vier). Grundlage ist `public/sets/where.js`: zu jedem baubaren Teil in jeder Farbe die Sets, in denen es steckt. Die Datei entsteht mit `node tools/where.mjs`, nach `tools/sets.mjs` läuft das von selbst.
