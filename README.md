# CW:RP Ladebildschirm (Webseite)

Statische Seite ohne PHP, läuft auf jedem Webspace und auf GitHub Pages.
Dieser Ordner gehört **nicht** in `garrysmod/addons` – er wird ins Web hochgeladen.

| Datei | Inhalt |
|---|---|
| `index.html` / `style.css` | Aufbau und Design (Republik-Holo) |
| `helmet.js` | Drehender Holo-Klonhelm (Canvas, kein WebGL) |
| `app.js` | Fortschritt, Ladeschritte, Team-Karten, Tipps, Musik |
| `config.js` | **Hier anpassen:** Name, Farbe, Tipps, Musik-Link |

Danach den Link ingame unter **F4 → Verwaltung → Ladebildschirm** eintragen (Addon `sk_loading`).

## Testen im Browser
`index.html?demo=1` spielt einen Ladevorgang ab. Mit Team-Karten:
`index.html?demo=1&p=23&t=Rex*Admin*ff5050*~Cody*Supporter*4ff0a8*`

## Musik
In `config.js` bei `music.url` einen direkten Link zu einer MP3/OGG eintragen. Die Datei kann mit in diesen Ordner, dann reicht z. B. `'musik.mp3'`. Die Lautstärke wird mit der Gmod-Lautstärke des Spielers verrechnet.

## Ladeschritte
Gmod meldet der Seite nur Status-Texte und Dateizähler. Daraus berechnet die Seite den Fortschritt. Der Balken läuft weich und geht nie rückwärts. Wer keine Dateien herunterladen muss (alles schon im Cache), springt schneller durch.
