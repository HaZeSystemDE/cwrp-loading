# CW:RP Ladebildschirm (Webseite)

Statische Seite ohne PHP, läuft auf jedem Webspace und auf GitHub Pages.
Dieser Ordner gehört **nicht** in `garrysmod/addons` – er wird ins Web hochgeladen.

| Datei | Inhalt |
|---|---|
| `index.html` / `style.css` | Aufbau und Design (Republik-Holo) |
| `helmet.js` | Drehender Holo-Klonhelm (Canvas, kein WebGL) |
| `app.js` | Fortschritt, Ladeschritte, Team-Karten, Tipps, Musik |
| `config.js` | **Hier anpassen:** Name, Farbe, Tipps, Musik-Link |

## Hochladen
**GitHub Pages**
1. Auf github.com ein neues öffentliches Repository anlegen, z. B. `cwrp-loading`.
2. Die Dateien dieses Ordners hochladen ("Add file → Upload files").
3. Settings → Pages → Source "Deploy from a branch", Branch `main`, Ordner `/ (root)` → Save.
4. Nach etwa einer Minute ist die Seite erreichbar unter `https://<github-name>.github.io/cwrp-loading/`.

**Eigener Webspace:** Dateien per FTP in einen Ordner laden, z. B. `https://deine-domain.de/loading/`.

Danach den Link ingame unter **F4 → Verwaltung → Ladebildschirm** eintragen (Addon `sk_loading`).

## Testen im Browser
`index.html?demo=1` spielt einen Ladevorgang ab. Mit Team-Karten:
`index.html?demo=1&p=23&t=Rex*Admin*ff5050*~Cody*Supporter*4ff0a8*`

## Musik
In `config.js` bei `music.url` eintragen:
- **YouTube-Link** (Video, `youtu.be`, Shorts, Playlist; `&t=90` = ab Sekunde 90). Läuft unsichtbar über den YouTube-Player in Schleife.
- oder einen direkten Link zu einer **MP3/OGG**. Die Datei kann mit in diesen Ordner, dann reicht z. B. `'musik.mp3'`.

Stehen beide drin, läuft YouTube und die MP3/OGG ist der Ersatz – z. B. wenn ein Spieler noch den alten Gmod-Browser hat, das Video nicht eingebettet werden darf (Fehler 101/150) oder YouTube nach 15 s nicht spielt. Mit `debug: true` steht der Grund im Diagnose-Kasten. Die Lautstärke wird mit der Gmod-Lautstärke des Spielers verrechnet. Nach Änderungen in `index.html` die `?v=` hochzählen (Gmod-Cache).

## Ladeschritte
Gmod meldet der Seite nur Status-Texte und Dateizähler. Daraus berechnet die Seite den Fortschritt. Der Balken läuft weich und geht nie rückwärts. Wer keine Dateien herunterladen muss (alles schon im Cache), springt schneller durch.
