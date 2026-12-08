/*
  CW:RP Ladebildschirm - Logik (ES5, laeuft auch im aelteren Gmod-Chromium)
  Gmod ruft: GameDetails, SetFilesTotal, SetFilesNeeded, DownloadingFile, SetStatusChanged
  URL-Parameter (setzt das Addon sk_loading):  ?t=Name*Titel*Farbe*AvatarHash~...  &p=Spieler  &demo=1 (Vorschau)
  Jeder Teil laeuft fuer sich (safe): ein Fehler in einem Teil legt den Rest nicht lahm.
*/
(function () {
  var C = window.LOADING_CONFIG || {};
  function $(id) { return document.getElementById(id); }
  function txt(id, v) { var e = $(id); if (e) e.textContent = v; }
  function safe(name, fn) {
    try { fn(); } catch (e) { var el = $('err'); if (el) el.textContent += name + ': ' + (e && e.message || e) + '   '; }
  }

  // ---------- Diagnose (config.js: debug: true) - zeigt, was von Gmod und aus dem Link ankommt
  var VERSION = '2026-12-08b', DBG = [], gmodCalls = 0, MUSIC = '-';
  function paintDbg() {
    if (!C.debug) return;
    var el = $('dbg');
    if (!el) { el = document.createElement('div'); el.id = 'dbg'; document.body.appendChild(el); }
    el.textContent = 'Ladeseite ' + VERSION + '  |  Gmod-Aufrufe: ' + gmodCalls + '  |  Browser: ' + (navigator.userAgent.match(/Chrome\/[\d.]+|Awesomium[\/\d.]*/) || ['?'])[0]
      + '\nMUSIK: ' + MUSIC + '\n' + DBG.join('\n');
  }
  function dbg(line) {
    if (!C.debug) return;
    if (/^Musik/.test(line)) MUSIC = line.replace(/^Musik( \(YouTube\))?: /, '') + '  (' + new Date().toLocaleTimeString() + ')';
    if (DBG[DBG.length - 1] === line) { paintDbg(); return; }   // gleiche Meldung nicht stapeln
    DBG.push(line); if (DBG.length > 9) DBG.shift();
    paintDbg();
  }
  function gm(name, args) {
    gmodCalls++;
    var a = []; for (var i = 0; i < args.length; i++) a.push(String(args[i]).substr(0, 60));
    dbg(name + '(' + a.join(', ') + ')');
  }

  // ---------- Zustand Fortschritt
  var STEPS = [  // [Muster im Gmod-Status, Fortschritt ab, deutscher Text]
    [/retrieving server info|connecting/i, 0.02, 'Verbinde mit dem Server'],
    [/sending client info/i, 0.05, 'Sende Spielerdaten'],
    [/workshop|mounting/i, 0.10, 'Lade Workshop-Inhalte'],
    [/download/i, 0.12, 'Lade Dateien herunter'],
    [/lua|client info sent/i, 0.82, 'Lade Skripte'],
    [/parsing game info/i, 0.86, 'Werte Spieldaten aus'],
    [/starting lua/i, 0.88, 'Starte Skripte'],
    [/precach|loading resources|loading textures/i, 0.92, 'Lade Modelle und Texturen'],
    [/spawn|sending signon|client info/i, 0.97, 'Melde dich zum Dienst']
  ];
  var target = 0.01, shown = 0, filesTotal = 0, filesNeeded = -1, lastStep = -1;
  var maxPlayers = 0, curPlayers = NaN, gmodVol = 1, music = null;

  function raise(v) { if (v > target) target = Math.min(0.995, v); }
  function fileFrac() {
    if (filesTotal <= 0 || filesNeeded < 0) return;     // erst rechnen, wenn beide Werte da sind
    var done = Math.max(0, filesTotal - filesNeeded) / filesTotal;
    raise(0.12 + done * 0.68);                          // Downloads fuellen 12 % .. 80 %
  }
  function showPlayers() {
    if (isNaN(curPlayers) && !maxPlayers) return;
    txt('players', (isNaN(curPlayers) ? '?' : curPlayers) + (maxPlayers ? ' / ' + maxPlayers : ''));
  }
  var ytPlayer = null;
  function volNow() { return Math.max(0, Math.min(1, ((C.music && C.music.volume) || 0.35) * gmodVol)); }
  function setVol() {
    if (music) music.volume = volNow();
    if (ytPlayer && ytPlayer.setVolume) { try { ytPlayer.setVolume(Math.round(volNow() * 100)); } catch (e) {} }
  }

  // ---------- Gmod-Schnittstelle: zuerst anlegen, damit kein Aufruf verloren geht
  window.GameDetails = function (servername, serverurl, mapname, maxplayers, steamid, gamemode, volume) {
    gm('GameDetails', arguments);
    if (servername) txt('server', servername);
    if (mapname) txt('map', mapname);
    maxPlayers = parseInt(maxplayers, 10) || 0; showPlayers();
    if (volume !== undefined && volume !== null && !isNaN(parseFloat(volume))) { gmodVol = parseFloat(volume); setVol(); }
    raise(0.03);
  };
  window.SetFilesTotal = function (n) { gm('SetFilesTotal', arguments); filesTotal = parseInt(n, 10) || 0; fileFrac(); };
  window.SetFilesNeeded = function (n) { gm('SetFilesNeeded', arguments); filesNeeded = parseInt(n, 10) || 0; fileFrac(); };
  window.DownloadingFile = function (file) {
    gm('DownloadingFile', arguments);
    raise(0.12);
    txt('file', String(file || '').replace(/^.*[\\\/]/, '').substr(0, 90) || ' ');
    if (lastStep < 3) { lastStep = 3; txt('status', STEPS[3][2] + ' …'); }
  };
  window.SetStatusChanged = function (status) {
    gm('SetStatusChanged', arguments);
    status = String(status || '');
    for (var i = 0; i < STEPS.length; i++) {
      if (STEPS[i][0].test(status)) {
        raise(STEPS[i][1]);
        if (i >= lastStep) { lastStep = i; txt('status', STEPS[i][2] + ' …'); }
        if (i !== 3) txt('file', status.substr(0, 90));
        return;
      }
    }
    txt('file', status.substr(0, 90));                  // unbekannter Status: nur klein anzeigen
  };

  // ---------- Helm sofort starten
  safe('helm', function () { if (window.HoloHelmet) window.HoloHelmet.start($('helmet'), C.accent); });

  // ---------- Fortschrittsbalken (weich, nie rueckwaerts)
  // Ersatz, falls Gmod keine/kaum Meldungen schickt: Zeit-Fortschritt, naehert sich langsam 90 %
  var startT = Date.now();
  setInterval(function () {
    raise(0.9 * (1 - Math.exp(-(Date.now() - startT) / 45000)));
    var cap = Math.min(0.995, target + 0.04);           // langsames Weiterkriechen, damit es nie "steht"
    if (shown < target) shown += Math.max(0.002, (target - shown) * 0.08);
    else if (shown < cap) shown += 0.0004;
    if (shown > 1) shown = 1;
    $('fill').style.width = (shown * 100).toFixed(2) + '%';
    txt('pct', Math.floor(shown * 100) + ' %');
    if (window.HoloHelmet) window.HoloHelmet.setProgress(shown);
  }, 40);

  // ---------- URL-Parameter
  var Q = {};
  safe('url', function () {
    var parts = (location.search || '').replace(/^\?/, '').split('&');
    for (var n = 0; n < parts.length; n++) {
      var kv = parts[n];
      if (!kv) continue;
      var i = kv.indexOf('='), k = i < 0 ? kv : kv.substr(0, i), v = i < 0 ? '' : kv.substr(i + 1);
      try { Q[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { Q[k] = v; }
    }
    curPlayers = Q.p ? parseInt(Q.p, 10) : NaN;
  });

  // ---------- Grunddaten
  safe('kopf', function () {
    if (C.accent && document.documentElement.style.setProperty) document.documentElement.style.setProperty('--holo', C.accent);
    if (C.brand) txt('brand', C.brand);
    if (C.serverName) txt('server', C.serverName);
    txt('teamtitle', C.teamTitle || 'TEAM');
    showPlayers();
  });

  // ---------- Tipps
  safe('tipps', function () {
    var tips = (C.tips || []).slice(), el = $('tip'), i = Math.floor(Math.random() * Math.max(1, tips.length));
    if (!tips.length) { el.parentNode.style.display = 'none'; return; }
    el.textContent = tips[i];
    setInterval(function () {
      el.className = 'tip out';
      setTimeout(function () { i = (i + 1) % tips.length; el.textContent = tips[i]; el.className = 'tip'; }, 500);
    }, Math.max(3, C.tipSeconds || 7) * 1000);
  });

  // ---------- Team-Karten
  safe('team', function () {
    if (!Q.t) return;
    var box = $('team'), n = 0, list = Q.t.split('~');
    for (var k = 0; k < list.length; k++) {
      var f = list[k].split('*'), name = (f[0] || '').replace(/^\s+|\s+$/g, '');
      if (!name) continue;
      var title = f[1] || '', color = /^[0-9a-f]{6}$/i.test(f[2] || '') ? '#' + f[2] : '', hash = /^[0-9a-f]{40}$/i.test(f[3] || '') ? f[3].toLowerCase() : '';
      var card = document.createElement('div'); card.className = 'card';
      if (color) { card.style.borderLeftColor = color; if (card.style.setProperty) card.style.setProperty('--c', color); }
      card.style.animationDelay = (0.15 + n * 0.08) + 's';
      var av = document.createElement('div'); av.className = 'av';
      av.textContent = name.charAt(0).toUpperCase();
      if (color) { av.style.borderColor = color; av.style.color = color; }
      if (hash) (function (av, src) {
        var img = new Image();
        img.onload = function () { av.textContent = ''; av.style.backgroundImage = 'url(' + src + ')'; };
        img.src = src;
      })(av, 'https://avatars.steamstatic.com/' + hash + '_medium.jpg');
      var info = document.createElement('div');
      var nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = name;
      info.appendChild(nm);
      if (title) { var rl = document.createElement('div'); rl.className = 'rl'; rl.textContent = title; if (color) rl.style.color = color; info.appendChild(rl); }
      card.appendChild(av); card.appendChild(info); box.appendChild(card); n++;
    }
    if (n) { var w = $('teamwrap'); w.hidden = false; w.style.display = 'block'; }
  });
  dbg('Link-Parameter: ' + (location.search || '(keine)').substr(0, 160) + (location.search.length > 160 ? ' …' : '') +
      '  [' + location.search.length + ' Zeichen, Team-Einträge: ' + (Q.t ? Q.t.split('~').length : 0) + ']');

  // ---------- Musik
  // url darf ein Name/Link oder eine Liste sein. YouTube-Links (Video, youtu.be, Shorts, Playlist, mit t=) laufen ueber den
  // YouTube-Player (unsichtbar, Schleife); MP3/OGG direkt. Mehrere Eintraege: YouTube zuerst, MP3/OGG als Ersatz.
  function ytInfo(u) {
    u = String(u || '');
    var m = u.match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/i);
    var list = u.match(/[?&]list=([\w-]+)/);
    if (!m && !list) return null;
    var t = u.match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)s?/);
    var start = t ? (parseInt(t[1] || 0, 10) * 3600 + parseInt(t[2] || 0, 10) * 60 + parseInt(t[3] || 0, 10)) : 0;
    return { id: m ? m[1] : null, list: list ? list[1] : null, start: start };
  }
  // YT-Fehlercodes -> Hinweis
  var YTERR = { 2: 'ungueltiger Link', 5: 'Video laesst sich im Browser von Gmod nicht abspielen', 100: 'Video nicht gefunden oder privat',
    101: 'Einbetten vom Ersteller verboten', 150: 'Einbetten vom Ersteller verboten', 153: 'YouTube verlangt eine Herkunftsangabe (Seite per https aufrufen)' };
  function playYouTube(info, onFail) {
    var failed = false, ok = false, stuckSince = 0, lastT = -1, sameFor = 0;
    function fail(why, force) {
      if (failed || (ok && !force)) return;
      failed = true;
      dbg('Musik (YouTube): ' + why + (onFail ? ' - nehme Ersatz-Datei' : ''));
      try { if (ytPlayer && ytPlayer.stopVideo) ytPlayer.stopVideo(); } catch (x) {}   // nicht doppelt spielen
      if (onFail) onFail();
    }
    var box = document.createElement('div');
    box.id = 'ytmusic';
    // mind. 200x200 (sonst spielt YouTube nicht); IM Bild, aber hinter allem und fast durchsichtig -
    // Chromium haelt Videos ausserhalb des sichtbaren Bereichs gern an
    box.style.cssText = 'position:fixed;right:0;bottom:0;width:200px;height:200px;opacity:0.01;pointer-events:none;z-index:-1';
    document.body.appendChild(box);
    var vars = { autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, start: info.start || 0 };
    if (/^https?:/.test(location.protocol)) vars.origin = location.protocol + '//' + location.host;
    // Playlist: YouTube-Schleife. Einzelnes Video: eigene Schleife (loop+playlist bleibt am Ende oft haengen, Zustand -1)
    if (info.list) { vars.listType = 'playlist'; vars.list = info.list; vars.loop = 1; }
    var lastRestart = 0;
    function restart() {
      if (Date.now() - lastRestart < 5000) return;   // nicht dauernd neu laden
      lastRestart = Date.now();
      try {
        if (info.list) { ytPlayer.playVideoAt(0); return; }
        if (ytPlayer.getPlayerState() === 0) { ytPlayer.seekTo(info.start || 0, true); ytPlayer.playVideo(); }
        else ytPlayer.loadVideoById({ videoId: info.id, startSeconds: info.start || 0 });
        setVol();
      } catch (x) {}
    }
    window.onYouTubeIframeAPIReady = function () {
      try {
        ytPlayer = new YT.Player('ytmusic', {
          width: 200, height: 200, videoId: info.id || undefined, playerVars: vars,
          events: {
            onReady: function (e) { setVol(); try { e.target.unMute(); e.target.playVideo(); } catch (x) {} dbg('Musik (YouTube): geladen, starte … (' + Math.round(volNow() * 100) + ' %)'); },
            onStateChange: function (e) {
              if (e.data === 1 && !ok) { ok = true; setVol(); dbg('Musik (YouTube): spielt'); }
              if (e.data === 0) { dbg('Musik (YouTube): Ende - von vorn'); restart(); }
            },
            onError: function (e) { fail('Fehler ' + e.data + ' (' + (YTERR[e.data] || 'unbekannt') + ')'); }
          }
        });
      } catch (x) { fail('Player startet nicht (' + x.message + ')'); }
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function () { fail('YouTube nicht erreichbar'); };
    document.head.appendChild(s);
    // Autoplay-Sperre: immer wieder anstossen; nach 15 s ohne Ton -> Ersatz (alter Gmod-Browser kann YouTube oft nicht)
    var tries = setInterval(function () {
      if (ok || failed) { clearInterval(tries); return; }
      try { if (ytPlayer && ytPlayer.playVideo) ytPlayer.playVideo(); } catch (x) {}
    }, 1500);
    function kick() { try { if (!ok && ytPlayer && ytPlayer.playVideo) ytPlayer.playVideo(); } catch (x) {} }
    document.addEventListener('mousedown', kick);
    document.addEventListener('keydown', kick);
    setTimeout(function () { if (!ok) fail('spielt nach 15 s nicht (Browser zu alt, Autoplay gesperrt oder Video auf fremden Seiten gesperrt)'); }, 15000);
    // Waechter: pausiert/haengt die Musik, wieder anstossen; steht sie 20 s still -> Ersatz-Datei
    setInterval(function () {
      if (!ok || failed || !ytPlayer || !ytPlayer.getPlayerState) return;
      var st, t;
      try { st = ytPlayer.getPlayerState(); t = ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : 0; } catch (x) { return; }
      var moving = st === 1 && t !== lastT;
      if (st === 1 && t === lastT) sameFor += 2; else sameFor = 0;
      lastT = t;
      if (moving) {
        stuckSince = 0;
        var muted = false;
        try { muted = ytPlayer.isMuted && ytPlayer.isMuted(); if (muted) ytPlayer.unMute(); } catch (x) {}
        var du = 0; try { du = ytPlayer.getDuration(); } catch (x) {}
        MUSIC = 'YouTube spielt ' + Math.round(t) + ' / ' + Math.round(du) + ' s, Lautstaerke ' + (ytPlayer.getVolume ? ytPlayer.getVolume() : '?') + (muted ? ' (war stumm)' : '');
        paintDbg();
        return;
      }
      if (!stuckSince) { stuckSince = Date.now(); dbg('Musik (YouTube): angehalten (Zustand ' + st + ' bei ' + Math.round(t) + ' s) - starte neu …'); }
      var dur = 0;
      try { dur = ytPlayer.getDuration ? ytPlayer.getDuration() : 0; } catch (x) {}
      // am Ende stehen geblieben (Zustand 0/-1/5) -> Schleife neu; sonst einfach weiterspielen
      if (st === 0 || ((st === -1 || st === 5) && (dur <= 0 || t >= dur - 2)) || Date.now() - stuckSince > 6000) restart();
      else { try { ytPlayer.unMute(); ytPlayer.playVideo(); } catch (x) {} }
      if (Date.now() - stuckSince > 20000) fail('bleibt nach ' + Math.round(t) + ' s stehen (Video wird auf fremden Seiten vermutlich gesperrt - anderen Upload/Link nehmen)', true);
    }, 2000);
  }

  safe('musik', function () {
    var urls = C.music && C.music.url;
    if (!urls) { dbg('Musik: keine eingetragen'); return; }
    if (typeof urls === 'string') urls = [urls];
    var yt = null, files = [];
    for (var i = 0; i < urls.length; i++) {
      var inf = ytInfo(urls[i]);
      if (inf && !yt) yt = inf; else if (!inf && urls[i]) files.push(urls[i]);
    }
    urls = files;
    music = $('music');
    var idx = 0, playing = false, started = false;
    function startFiles() {
      if (started) return;
      started = true;
      if (!urls.length) { dbg('Musik: keine Ersatz-Datei (MP3/OGG) eingetragen'); return; }
      setInterval(tryPlay, 1500);
      document.addEventListener('mousedown', tryPlay);
      document.addEventListener('keydown', tryPlay);
      load();
    }
    function load() {
      if (idx >= urls.length) { dbg('Musik: keine Datei abspielbar - Name/Gross-Kleinschreibung pruefen oder OGG nehmen'); return; }
      music.src = urls[idx]; setVol();
      dbg('Musik: lade ' + urls[idx] + ' (Lautstaerke ' + Math.round(music.volume * 100) + ' %)');
      tryPlay();
    }
    function tryPlay() {
      if (playing) return;
      try {
        var p = music.play();
        if (p && p.then) p.then(function () {}, function (e) { dbg('Musik: blockiert (' + (e && e.name || e) + ') - neuer Versuch …'); });
      } catch (e) { dbg('Musik: ' + e.message); }
    }
    music.addEventListener('playing', function () { playing = true; dbg('Musik: spielt (' + urls[idx] + ', ' + Math.round(music.volume * 100) + ' %)'); });
    music.addEventListener('error', function () { if (!started) return; dbg('Musik: Fehler bei ' + urls[idx] + ' (Datei fehlt oder Format nicht unterstuetzt)'); idx++; load(); });
    // YouTube zuerst (MP3/OGG nur als Ersatz), sonst direkt die Dateien; Autoplay-Sperre: wiederholt versuchen
    if (yt) { dbg('Musik: YouTube ' + (yt.list ? 'Playlist ' + yt.list : yt.id) + (yt.start ? ' ab ' + yt.start + ' s' : '')); playYouTube(yt, startFiles); }
    else startFiles();
  });

  // ---------- Vorschau im Browser (?demo=1): spielt einen Ladevorgang durch
  safe('demo', function () {
    if (!Q.demo) return;
    window.GameDetails(C.serverName || 'Clone Wars Roleplay', '', 'rp_venator_v3', 64, '', 'darkrp', 1, 'de');
    if (isNaN(curPlayers)) { curPlayers = 23; showPlayers(); }
    var seq = ['Retrieving server info', 'Sending client info', 'Mounting Addons'], k = 0;
    var rest = ['Client info sent', 'Starting Lua', 'Loading resources', 'Sending signon'];
    var iv = setInterval(function () {
      if (k < seq.length) { window.SetStatusChanged(seq[k++]); return; }
      if (k === seq.length) { window.SetFilesTotal(120); window.SetFilesNeeded(120); k++; return; }
      if (filesNeeded > 0) { window.SetFilesNeeded(filesNeeded - 6); window.DownloadingFile('materials/models/clone/phase1_helmet_' + filesNeeded + '.vtf'); return; }
      if (k - seq.length - 1 < rest.length) { window.SetStatusChanged(rest[k - seq.length - 1]); k++; } else clearInterval(iv);
    }, 450);
  });
})();
