# Mathe-Fußball

Ein Lernspiel für den Browser: Mathematik der 4. Klasse Volksschule (Österreich) als Fußballsaison mit 10 Spieltagen. Gedacht für Tablets im Querformat.

- Läuft ohne Konto und ohne Server. Der Spielstand bleibt auf dem Gerät.
- Läuft nach dem ersten Laden auch offline.
- Alle Aufgaben werden erzeugt und vor dem Anzeigen von einem unabhängigen Löser geprüft.

## Weltenspringer

Ein zweites Spiel aus demselben Stoff liegt im Ordner `weltenspringer/` und erscheint unter dem Pfad `/weltenspringer/`: ein Jump-and-Run ohne Gefahren mit vier Welten.

| Welt | Stoff | Eingabe |
|---|---|---|
| Tintenhöhle | schriftliches Rechnen, Fachbegriffe, Zahlenrätsel | Ziffernblöcke füllen die Kleckse |
| Wolkenwelt | Zahlenstrahl, Runden auf Z, H, T, ZT, Stellenwert, Zahlwort, Nachbarzahlen, Vergleichen, Kopfrechnen | Sprung gegen die Wolke über der richtigen Zahl, sonst Ziffernblöcke |
| Bauwelt | Längenmaße, Umfang, Umkehraufgaben, jeweils mit Sachaufgaben | Ziffernblöcke |
| Marktwelt | Schlussrechnung, Sachaufgaben zu allen vier Grundrechnungsarten und zum Runden | Ziffernblöcke |

- Aufgaben aus dem Fußballspiel (Kleckse, Fachbegriffe, Zahlenstrahl, Runden, Längenmaße, Kopfrechnen, Zahlenrätsel) laufen durch dessen Löser.
- Die eigenen Aufgaben für Wolkenwelt, Bauwelt und Marktwelt stehen in `weltenspringer/src/aufgaben-welt.ts`. Ihr unabhängiger Löser in `loeser-welt.ts` liest nur den Text und prüft jede Aufgabe vor dem Anzeigen.
- Ein Test in `weltenspringer/tests/raum.test.ts` prüft, dass die Pflichträume den ganzen Stoff abdecken, ohne den versteckten Raum.
- `level.ts`: Aufbau der Welten. `physik.ts`: Bewegung, mit den Stellschrauben für das Sprunggefühl in `GEFUEHL`. `raum.ts`: welche Aufgabe in welchem Raum liegt.
- Die Tests spielen jede Strecke mit der echten Physik durch und prüfen, dass Rechenraum, Tropfen und Sterne erreichbar sind.
- Eigener Spielstand je Welt und eigener Offline-Speicher. Das Fußballspiel bleibt davon unberührt.
- `npm run dev:welt` startet den Entwicklungsserver, `npm run build:welt-datei` baut eine einzelne HTML-Datei.

## Entwickeln

```
npm install
npm run dev          # Entwicklungsserver
npm test             # Tests, 1 000 Aufgaben je Generator
npm run build        # fertige Seite in dist/
npm run build:datei  # alles in einer HTML-Datei, dist-datei/index.html
```

## Aufbau

- `src/core/schriftlich.ts`: die vier schriftlichen Rechenarten im Kästchenraster
- `src/core/torchancen.ts`, `papier.ts`, `bericht.ts`: Aufgabengeneratoren
- `src/core/loeser.ts`: unabhängiger Löser, liest nur, was auch am Bildschirm steht
- `src/core/spiel.ts`, `liga.ts`: Spielablauf, Tabelle, Saison
- `src/core/balance.ts`: Chancenzahl und Trefferquoten der Gegner
- `src/ui/`: Darstellung

## Veröffentlichen

Jeder Stand auf `main` wird getestet und über GitHub Pages veröffentlicht. Dafür einmal unter Settings > Pages als Quelle „GitHub Actions“ wählen.

Schulmaterial, Fotos und persönliche Angaben gehören nicht in dieses öffentliche Repository.
