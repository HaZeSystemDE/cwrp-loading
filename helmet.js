/*
  Drehender Holo-Klonhelm (Phase-1-Form) als Drahtgitter auf <canvas>.
  Bewusst ES5 + Canvas2D (kein WebGL), damit es im Gmod-Browser sicher laeuft.
  HoloHelmet.start(canvas, farbe)  /  HoloHelmet.setProgress(0..1)
*/
(function () {
  'use strict';
  var PI = Math.PI;

  // ---- Helmform: Radius abhaengig von Hoehe y (-1 unten .. 1 oben) und Winkel th (0 = vorn)
  function radius(y, th) {
    var r;
    if (y > 0.15) {                       // Kuppel
      var k = (y - 0.15) / 0.85;
      r = 0.86 * Math.sqrt(Math.max(0, 1 - k * k));
    } else if (y > -0.75) {               // Seiten, leicht bauchig
      r = 0.86 + 0.03 * Math.sin((y + 0.75) / 0.9 * PI);
    } else {                              // Unterkante ausgestellt, hinten staerker (Nackenschutz)
      var back = Math.max(0, -Math.cos(th));
      r = 0.86 + (-0.75 - y) * (0.35 + 0.6 * back);
    }
    // Gesicht vorn flacher und laenger, Hinterkopf runder
    var front = Math.max(0, Math.cos(th));
    if (y < 0.2) r *= 1 + 0.10 * front * front;
    return r;
  }
  function P(th, y, lift) {
    var r = radius(y, th) + (lift || 0);
    return [r * Math.sin(th), y, r * Math.cos(th)];
  }

  // ---- Linien sammeln: jede Linie = Liste von 3D-Punkten, w = Gewicht (Helligkeit)
  var lines = [];
  function add(pts, w) { lines.push({ p: pts, w: w || 1 }); }
  function surf(f, n, lift, w) {          // Kurve im (th, y)-Raum auf die Oberflaeche legen
    var pts = [];
    for (var i = 0; i <= n; i++) { var q = f(i / n); pts.push(P(q[0], q[1], lift)); }
    add(pts, w);
  }

  // Ringe
  var ys = [0.92, 0.78, 0.6, 0.4, 0.15, -0.15, -0.45, -0.75, -0.95];
  ys.forEach(function (y) {
    var face = y < 0.3 && y > -0.85;      // im Gesichtsbereich vorn aussparen
    var a0 = face ? 0.95 : 0, a1 = face ? 2 * PI - 0.95 : 2 * PI;
    surf(function (t) { return [a0 + t * (a1 - a0), y]; }, 72, 0, y === -0.95 ? 1.2 : 0.45);
  });
  // Laengslinien (Gesicht ausgespart, das zeichnen die Details)
  for (var m = 0; m < 20; m++) {
    var th = m / 20 * 2 * PI;
    var front = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) < 0.8;
    (function (th, front) {
      surf(function (t) { return [th, front ? 1 - t * 0.7 : 1 - t * 1.95]; }, 30, 0, 0.35);
    })(th, front);
  }

  // Mittelgrat (Kamm) ueber den Kopf
  // Grat in den Ebenen x = -0.05 / +0.05: von der Stirn ueber den Scheitel bis zum Hinterkopf, leicht abgehoben
  [-0.05, 0.05].forEach(function (o) {
    var pts = [];
    for (var i = 0; i <= 48; i++) {
      var u = i / 48, back = u > 0.5;
      var yy = 0.38 + 0.62 * Math.sin((back ? 1 - u : u) * PI);   // vorn 0.38 -> Scheitel 1 -> hinten 0.38
      var q = P(back ? PI : 0, yy, 0.035);
      pts.push([o, q[1], q[2]]);
    }
    add(pts, 0.9);
  });

  // T-Visier
  var VY1 = 0.26, VY0 = 0.06, VW = 0.82, SW = 0.17, SY = -0.42, L = 0.02;
  surf(function (t) {           // Umriss im Uhrzeigersinn
    var path = [[-VW, VY1], [VW, VY1], [VW, VY0], [SW, VY0], [SW * 0.8, SY], [-SW * 0.8, SY], [-SW, VY0], [-VW, VY0], [-VW, VY1]];
    var seg = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(seg)), f = seg - i;
    return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
  }, 160, L, 2.2);
  // Visier-Fuellung (feine Schraffur)
  for (var h = 0; h < 7; h++) {
    (function (y) { surf(function (t) { return [-VW + 0.02 + t * (2 * VW - 0.04), y]; }, 30, L, 0.8); })(VY0 + (h + 0.5) / 7 * (VY1 - VY0));
  }
  for (var s = 0; s < 12; s++) {
    (function (y) { surf(function (t) { return [-SW * 0.8 + t * SW * 1.6, y]; }, 4, L, 0.8); })(VY0 - (s + 0.5) / 12 * (VY0 - SY));
  }
  // zweite Visier-Kante (Rahmen)
  surf(function (t) {
    var o = 0.05, path = [[-VW - o, VY1 + o], [VW + o, VY1 + o], [VW + o, VY0 - o], [SW + o, VY0 - o], [SW * 0.8 + o, SY - o], [-SW * 0.8 - o, SY - o], [-SW - o, VY0 - o], [-VW - o, VY0 - o], [-VW - o, VY1 + o]];
    var seg = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(seg)), f = seg - i;
    return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
  }, 160, 0.03, 1.1);
  // Brauenwulst
  surf(function (t) { var x = -0.95 + t * 1.9; return [x, 0.34 - 0.05 * x * x]; }, 50, 0.03, 1.4);
  surf(function (t) { var x = -0.9 + t * 1.8; return [x, 0.3 - 0.05 * x * x]; }, 50, 0.025, 0.6);

  // "Frown"-Gitter unter dem Visier + Kinn
  [-1, 1].forEach(function (sd) {
    surf(function (t) { var x = sd * (0.2 + t * 0.55); return [x, -0.5 - 0.35 * t * t]; }, 24, 0.02, 1.6);
    surf(function (t) { var x = sd * (0.22 + t * 0.48); return [x, -0.6 - 0.3 * t * t]; }, 24, 0.02, 0.8);
    for (var g = 0; g < 4; g++) {                  // Luftschlitze
      (function (g) {
        var x = sd * (0.28 + g * 0.11), y0 = -0.53 - 0.35 * Math.pow((Math.abs(x) - 0.2) / 0.55, 2);
        surf(function (t) { return [x, y0 - t * 0.12]; }, 3, 0.02, 0.9);
      })(g);
    }
    // Wangenlinie vom Visier schraeg nach unten
    surf(function (t) { return [sd * (VW - t * 0.1), VY0 - t * 0.55]; }, 14, 0.015, 1);
  });
  surf(function (t) { return [-0.2 + t * 0.4, -0.5]; }, 8, 0.02, 1.2);   // Mittelsteg ueber Mund
  surf(function (t) { return [-0.35 + t * 0.7, -0.9]; }, 16, 0.03, 1);   // Kinnkante

  // Ohrkappen (Kreise seitlich) + Antennenring
  [-1, 1].forEach(function (sd) {
    var cy = -0.12, R = 0.27, x = sd * 0.93;
    for (var ring = 0; ring < 2; ring++) {
      var pts = [], rr = ring ? R * 0.55 : R;
      for (var i = 0; i <= 36; i++) {
        var a = i / 36 * 2 * PI;
        pts.push([x + sd * ring * 0.03, cy + Math.sin(a) * rr, Math.cos(a) * rr * 0.95 - 0.02]);
      }
      add(pts, ring ? 0.9 : 1.6);
    }
    add([[x, cy + R, -0.02], [x, cy + R + 0.12, -0.08]], 0.9);
  });

  // ---- Zeichnen
  var cv, ctx, W, H, col = [79, 195, 255], prog = 0, t0 = Date.now(), flick = 1, glitch = 0;

  function rgba(a, boost) {
    var b = boost || 0;
    return 'rgba(' + Math.min(255, col[0] + b) + ',' + Math.min(255, col[1] + b) + ',' + Math.min(255, col[2] + b) + ',' + a.toFixed(3) + ')';
  }

  function frame() {
    var t = (Date.now() - t0) / 1000;
    var yaw = t * 0.75, pitch = 0.12 + Math.sin(t * 0.6) * 0.05;
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var bob = Math.sin(t * 1.4) * 0.03;
    var S = W * 0.3, F = 3.4, ox = W / 2, oy = H * 0.47;

    // Flackern: gelegentlich kurze Aussetzer / Versatz
    if (Math.random() < 0.012) glitch = 4 + Math.random() * 6;
    if (glitch > 0) { glitch--; flick = 0.55 + Math.random() * 0.3; } else flick += (1 - flick) * 0.2;

    var scanY = 1.1 - ((t * 0.45) % 2.4);           // Scan-Band wandert von oben nach unten
    var fillY = -1 + prog * 2;                       // bis hier ist der Helm "aufgebaut"

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // Linienstuecke nach Helligkeit / Staerke / Scan in "Eimer" sortieren -> wenige stroke()-Aufrufe pro Bild
    var B = {};
    function put(a, thick, boost, x0, y0, x1, y1) {
      var key = Math.round(a * 12) + (thick ? 100 : 0) + (boost ? 1000 : 0);
      (B[key] || (B[key] = [])).push(x0, y0, x1, y1);
    }

    for (var li = 0; li < lines.length; li++) {
      var Ln = lines[li], pts = Ln.p, prev = null;
      for (var i = 0; i < pts.length; i++) {
        var x = pts[i][0], y = pts[i][1] + bob, z = pts[i][2];
        var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;          // Drehung um y
        var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;         // Neigung
        var k = F / (F - z2);
        var px = ox + x1 * S * k, py = oy - y2 * S * k;
        if (glitch > 0 && Math.abs(pts[i][1] - scanY) < 0.15) px += (Math.random() - 0.5) * 10;
        var cur = [px, py, z2, pts[i][1]];
        if (prev) {
          var zm = (prev[2] + cur[2]) / 2, ym = (prev[3] + cur[3]) / 2;
          var depth = 0.18 + 0.82 * Math.max(0, Math.min(1, (zm + 1) / 2));
          var built = ym <= fillY ? 1 : 0.35;
          var scan = Math.max(0, 1 - Math.abs(ym - scanY) / 0.12);
          var a = Math.min(1, (0.16 + 0.22 * Ln.w) * depth * built * flick + scan * 0.5 * depth);
          if (a > 0.02) put(a, Ln.w > 1.3, scan > 0.3, prev[0], prev[1], cur[0], cur[1]);
        }
        prev = cur;
      }
    }

    for (var key in B) {
      var kk = +key, boost = kk >= 1000, thick = (kk % 1000) >= 100, a2 = (kk % 100) / 12, s = B[key];
      ctx.beginPath();
      for (var j = 0; j < s.length; j += 4) { ctx.moveTo(s[j], s[j + 1]); ctx.lineTo(s[j + 2], s[j + 3]); }
      // Glow billig: dieselben Linien breit und schwach, dann duenn und hell
      ctx.strokeStyle = rgba(a2 * 0.22, boost ? 80 : 0); ctx.lineWidth = thick ? 7 : 4.5; ctx.stroke();
      ctx.strokeStyle = rgba(a2, boost ? 80 : 0); ctx.lineWidth = thick ? 2 : 1.2; ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // max. ~30 Bilder/s (Gmod rendert die Seite ohne Grafikkarte)
  var last = 0;
  function loop() {
    var now = Date.now();
    if (now - last >= 33) {
      last = now;
      try { frame(); } catch (e) { var el = document.getElementById('err'); if (el && !loop.err) { loop.err = 1; el.textContent += 'helm: ' + e.message + '   '; } }
    }
    if (window.requestAnimationFrame) window.requestAnimationFrame(loop);
    else if (window.webkitRequestAnimationFrame) window.webkitRequestAnimationFrame(loop);
    else setTimeout(loop, 33);
  }

  window.HoloHelmet = {
    start: function (canvas, hex) {
      cv = canvas; ctx = cv.getContext('2d'); W = cv.width; H = cv.height;
      if (hex && /^#?[0-9a-f]{6}$/i.test(hex)) {
        hex = hex.replace('#', '');
        col = [parseInt(hex.substr(0, 2), 16), parseInt(hex.substr(2, 2), 16), parseInt(hex.substr(4, 2), 16)];
      }
      loop();
    },
    setProgress: function (p) { prog = Math.max(0, Math.min(1, p)); }
  };
})();
