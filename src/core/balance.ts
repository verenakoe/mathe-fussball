/** Alle Stellschrauben der Spielbalance an einer Stelle. */
export const BALANCE = {
  /** Eigene Torchancen pro Spiel. */
  chancen: 5,
  /** Zusätzliche Chance bei Heimvorteil. */
  heimvorteil: 1,
  /** Chancen des Gegners je Stärke 1 bis 5. */
  gegnerChancen: [2, 3, 3, 4, 5],
  /** Trefferquote des Gegners je Stärke 1 bis 5. */
  gegnerQuote: [0.35, 0.42, 0.5, 0.58, 0.66],
  /** Aufschlag auf die Trefferquote in der Rückrunde. */
  rueckrunde: 0.1,
  /** Torerwartung in simulierten Partien. */
  simTore: 1.4,
  simStaerke: 0.28,
  simHeim: 0.2,
  simMaxTore: 6,
  zuschauer: [1800, 9900] as const,
};
