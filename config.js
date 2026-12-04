/*
  CW:RP Ladebildschirm - Einstellungen (diese Datei auf dem Webspace anpassen)
  Team und Spielerzahl kommen automatisch vom Gameserver (Addon sk_loading, F4 > Verwaltung > Ladebildschirm).
*/
window.LOADING_CONFIG = {
  brand: 'MILLENNIUM GAMING',            // oben links (klein)
  serverName: 'Clone Wars Roleplay',     // falls Gmod keinen Namen liefert (z. B. in der Vorschau im Browser)
  accent: '#4fc3ff',                     // Holo-Farbe
  teamTitle: 'TEAM',                     // Ueberschrift ueber den Team-Karten

  // Tipps / Regeln unten (wechseln alle tipSeconds Sekunden)
  tipSeconds: 7,
  tips: [
    'F1 öffnet die Tastenbelegung - jede Taste lässt sich umlegen.',
    'H: Sanität - kurz drücken öffnet die Behandlung, halten die Schnellwahl.',
    'X: Radialmenü - Animationen, Posen, Einheit und Squad.',
    'F4: Kommando-Terminal - Einheit, Fraktion und Akte.',
    'Verletzt? Ein Sanitäter sieht deine Wunden mit dem Med-Scanner.',
    'Bewusstlos: [E] ruft einen Sanitäter, [R] halten zum Aufgeben.',
    'Kein Metagaming: Was du nicht im RP erfahren hast, weißt du nicht.',
    'Probleme? F7 öffnet ein Ticket an das Team.',
  ],

  // Hintergrundmusik (direkter Link zu einer MP3/OGG, leer = keine). Lautstaerke 0-1, wird mit der Gmod-Lautstaerke verrechnet.
  music: { url: ['hier_ist_alles_super.ogg', 'hier_ist_alles_super.mp3'], volume: 0.35 },

  // Diagnose-Kasten rechts (zeigt Link-Daten und Gmod-Meldungen). Wenn alles laeuft: false
  debug: true,
};
