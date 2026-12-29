# Mathe-Fußball

Ein Lernspiel für den Browser: Mathematik der 4. Klasse Volksschule (Österreich) als Fußballsaison mit 10 Spieltagen. Gedacht für Tablets im Querformat.

- Läuft ohne Konto und ohne Server. Der Spielstand bleibt auf dem Gerät.
- Läuft nach dem ersten Laden auch offline.
- Alle Aufgaben werden erzeugt und vor dem Anzeigen von einem unabhängigen Löser geprüft.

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

## Schwesterspiel

Der Weltenspringer, ein Jump-and-Run aus demselben Stoff, liegt im eigenen Repository [weltenspringer](https://github.com/verenakoe/weltenspringer).
