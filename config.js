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

  // Hintergrundmusik. Einfach einen YouTube-Link eintragen (Video, youtu.be, Shorts oder Playlist; "&t=90" = ab Sekunde 90),
  // oder einen direkten Link zu einer MP3/OGG. Mehrere Eintraege: YouTube zuerst, MP3/OGG als Ersatz, falls YouTube nicht laedt
  // (z. B. alter Gmod-Browser oder Video darf nicht eingebettet werden). '' = keine Musik.
  // Lautstaerke 0-1, wird mit der Gmod-Lautstaerke des Spielers verrechnet.
  music: {
    url: [
      'http://45.146.253.232/assets/loading/hier_ist_alles_super.mp3',   // <- YouTube-Link hier zwischen die Anfuehrungszeichen, z. B. 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
      'musik.mp3'
    ],
    volume: 0.35,
  },

  // Diagnose-Kasten rechts (zeigt Link-Daten und Gmod-Meldungen). Wenn alles laeuft: false
  debug: true,
};
