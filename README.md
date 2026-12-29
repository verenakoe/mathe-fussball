# Mathe-Fußball

Ein Lernspiel für den Browser: Mathematik der 4. Klasse Volksschule (Österreich) als Fußballsaison mit 10 Spieltagen. Gedacht für Tablets im Querformat.

- Läuft ohne Konto und ohne Server. Der Spielstand bleibt auf dem Gerät.
- Läuft nach dem ersten Laden auch offline.
- Alle Aufgaben werden erzeugt und vor dem Anzeigen von einem unabhängigen Löser geprüft.

## Weltenspringer (Prototyp)

Ein zweites Spiel aus demselben Stoff liegt im Ordner `weltenspringer/` und erscheint unter dem Pfad `/weltenspringer/`: ein Jump-and-Run ohne Gefahren. Fertig ist die erste Welt, die Tintenhöhle mit schriftlichem Rechnen.

- Die Aufgaben kommen aus den Generatoren des Fußballspiels und laufen durch denselben Löser.
- `weltenspringer/src/level.ts`: Aufbau der Höhle. `physik.ts`: Bewegung, mit den Stellschrauben für das Sprunggefühl in `GEFUEHL`.
- Die Tests spielen jede Strecke mit der echten Physik durch und prüfen, dass Rechenraum, Tropfen und Sterne erreichbar sind.
- Eigener Spielstand und eigener Offline-Speicher. Das Fußballspiel bleibt davon unberührt.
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
