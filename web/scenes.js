/* One animation per NFL team, played on the turn screen when that team is rolled. In NBA mode web/nba/scenes.js swaps in its own teams.
   A scene moves props (pictures in web/props) and the team's logo. Every frame is
   [x, y, size, turn in degrees, opacity, time from 0 to 1]; the last four can be left out.
   go() measures x and y in half-screens from the logo, near() and logo() in units of two thirds of the logo's width. All props are drawn facing left. */
(typeof window !== 'undefined' ? window : globalThis).FNG_SCENES = (function () {
  'use strict';
  var PROPS = ['gbrand', 'powder', 'scope', 'swell', 'toonbuffalo', 'toonbull', 'tooncrow', 'toondolphin', 'tooneagle', 'toonfalcon', 'toonjaguar', 'toonredbird'];
  var OUT = 'cubic-bezier(.1,.7,.3,1)';
  // When each logo lands, in milliseconds. Every scene plays on a black screen until then; the team's color opens out from
  // the logo, the name follows NAME later, and the scene ends AFTER later.
  var NAME = 150, AFTER = 800;
  var LAND = { ARI: 1560, ATL: 1500, BAL: 1980, BUF: 2100, CAR: 2000, CHI: 1740, CIN: 1560, CLE: 1560, DAL: 1760, DEN: 1720, DET: 1820, GB: 1780, HOU: 1340, IND: 1800, JAX: 1700, KC: 2060, LA: 1560, LAC: 1760, LV: 1600, MIA: 1700, MIN: 1560, NE: 1740, NO: 2060, NYG: 1760, NYJ: 1480, PHI: 1640, PIT: 1600, SEA: 1760, SF: 1760, TB: 1800, TEN: 2400, WAS: 1200 };
  // Turn and mirror a left-facing prop so it points along a direction.
  function aim(dx, dy) { var a = Math.atan2(dy, dx) * 57.3; return dx > 0 ? { turn: a, flip: true } : { turn: a - (a > 0 ? 180 : -180), flip: false }; }
  function times2(n, fn) { var a = []; times(n, function (i, t) { a.push(fn(i, t)); }); return a; }
  function times(n, fn) { for (var i = 0; i < n; i++) fn(i, i / (n - 1), i % 2 ? 1 : -1); }
  /* ---------------- shared pieces, also used by web/nba/scenes.js ---------------- */
  // A drawing that covers the whole screen and is redone every frame, for scenes with more pieces than the page could move one by one.
  // draw(c, ms, W, H, y) works in near() units with the logo's middle at 0, 0. W and H are half the screen, and y is its middle.
  function film(k, ms, draw, o) {
    var q = Math.min(1.5, devicePixelRatio || 1), w = innerWidth, h = innerHeight + 24, el = document.createElement('canvas'), c, last = -1;
    el.style.cssText = 'opacity:0;width:' + w + 'px;height:' + h + 'px;left:' + -w / 2 + 'px;top:' + (-k.top - 12) + 'px'; // 24px extra, as shake() moves the screen
    k.stage(el, o && o.under);
    var clock = el.animate([{ opacity: 1 }, { opacity: 1 }], ms);
    (function tick() {
      if (!el.isConnected) return;
      requestAnimationFrame(tick);
      var t = clock.currentTime;
      if (t === null || t === last || t >= ms) return;
      if (!c) { el.width = w * q; el.height = h * q; c = el.getContext('2d'); }
      last = t; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height);
      c.setTransform(q * k.unit, 0, 0, q * k.unit, el.width / 2, (k.top + 12) * q);
      draw(c, t, w / 2 / k.unit, innerHeight / 2 / k.unit, (innerHeight / 2 - k.top) / k.unit);
    })();
  }
  var IMG = {};
  function img(name) { var i = IMG[name]; if (!i) { i = IMG[name] = new Image(); i.src = 'web/props/' + name + '.webp'; if (i.decode) i.decode().catch(function () {}); } return i; }
  // Draws frame f of n from a picture, w units wide, turned in radians. flip mirrors it.
  function put(c, i, n, f, x, y, w, turn, alpha, flip) {
    var iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height; if (!iw || alpha <= 0) return; // i can be a canvas too
    var fw = iw / n, h = w * ih / fw;
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); if (flip) c.scale(-1, 1); if (alpha < 1) c.globalAlpha *= alpha;
    c.drawImage(i, fw * Math.floor(f), 0, fw, ih, -w / 2, -h / 2, w, h); c.restore();
  }
  function flat(i, color) { // the same picture as one solid shape, black unless told otherwise
    if (!i.naturalWidth) return null;
    var d = document.createElement('canvas'), x = d.getContext('2d'); d.width = i.naturalWidth; d.height = i.naturalHeight;
    x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color || '#000'; x.fillRect(0, 0, d.width, d.height); return d;
  }
  // One single reveal. A bright screen waits behind the scene with the logo on it, and melts into the team's page from "melt" on.
  // The logo makes one move, from "scale" to its real size, so nothing lands a second time.
  function reveal(k, from, melt, colors, scale, ms, o) {
    var el = document.createElement('div'), end = melt + 380; o = o || {};
    el.style.cssText = 'left:' + -innerWidth / 2 + 'px;top:' + (-k.top - 12) + 'px;width:' + innerWidth + 'px;height:' + (innerHeight + 24) + 'px;background:radial-gradient(circle farthest-corner at 50% ' + (k.top + 12) + 'px,' + colors + ')';
    k.still(); k.stage(el, true);
    el.animate([{ opacity: 0 }, { opacity: 0, offset: from / end }, { opacity: 1, offset: from / end }, { opacity: 1, offset: melt / end }, { opacity: 0 }], { duration: end, fill: 'both' });
    k.logo([[0, 0, scale, 0, 0], [0, 0, scale, 0, o.fade ? 0 : 1, 0.001], [0, 0, 1, 0, 1]], ms, o.at || from, o.ease || 'cubic-bezier(.15,.75,.3,1)');
  }
  function on(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); } // how far t is from a to b, 0 to 1
  function out(p) { return 1 - Math.pow(1 - p, 3); }
  function rnd(i) { var v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); } // the same "random" number every time

  // For the flat cartoon scenes: the whole screen in one color or gradient, the fade up from black, a shape from points, and one from an SVG path.
  function full(c, W, H, m, color) { c.fillStyle = color; c.fillRect(-W - 0.3, m - H - 0.4, W * 2 + 0.6, H * 2 + 0.8); }
  function sky(c, W, H, m, stops) { var g = c.createLinearGradient(0, m - H, 0, m + H); stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); }); full(c, W, H, m, g); }
  function wake(c, t, W, H, m) { if (t >= 130) return; c.globalAlpha = 1 - t / 130; full(c, W, H, m, '#000'); c.globalAlpha = 1; }
  function poly(c, color, p) { c.fillStyle = color; c.beginPath(); p.forEach(function (v, i) { c[i ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.closePath(); c.fill(); }
  var PATHS = {};
  function path(c, color, d) { c.fillStyle = color; c.fill(PATHS[d] = PATHS[d] || new Path2D(d)); }
  function dot(c, color, x, y, rx, ry, turn) { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry === undefined ? rx : ry, turn || 0, 0, 7); c.fill(); }
  function limb(c, color, p, w) { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(function (v, i) { c[i ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.stroke(); }
  function mix(a, b, p) { return a + (b - a) * p; }
  function ease(p) { return p * p * (3 - 2 * p); }

  /* ---------------- the teams ---------------- */
  var SCENES = {
    // cardinals pour in from all sides and circle in a whirlwind of red feathers, the feathers close over the screen like a camera's shutter, turn, and open on the logo
    ARI: function (k) {
      var land = 1560, shut = 1010, bird = img('toonredbird'), reds = ['#97233f', '#c8102e', '#e8384f'];
      // a feather pointing left, its tip at 0, 0, l long and about a third of w wide
      function plume(c, col, l, w) { c.save(); c.scale(l, w); path(c, '#2b0610', 'M-.03 0C.08 -.19 .5 -.235 1.1 -.19L1.1 .19C.5 .235 .08 .19 -.03 0Z'); path(c, col, 'M0 0C.1 -.16 .5 -.2 1.1 -.16L1.1 .16C.5 .2 .1 .16 0 0Z'); path(c, '#2b0610', 'M.12 -.008L1.1 -.014L1.1 .014L.12 .008Z'); path(c, '#2b0610', 'M.45 -.2L.5 -.05L.53 -.2ZM.68 .2L.64 .04L.75 .2Z'); c.restore(); }
      // a loose one, pointed at both ends
      function loose(c, col, l) { c.scale(l, l); path(c, '#2b0610', 'M-.05 0C.12 -.25 .62 -.27 .98 -.06L1.28 -.03L1.28 .03L.98 .06C.62 .27 .12 .25 -.05 0Z'); path(c, col, 'M.02 0C.17 -.19 .6 -.21 .93 -.02L.93 .02C.6 .21 .17 .19 .02 0Z'); path(c, '#2b0610', 'M.2 -.012L1.1 -.018L1.1 .018L.2 .012Z'); }
      reveal(k, shut, land + 40, '#fff,#ffe1e4 32%,#ef5a6e 72%,#97233f', 0.86, 460, { at: shut + 110 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, a, r, p, D = Math.hypot(W, H + Math.abs(m)) + 0.3, s = Math.min(1, W / 2.4), g;
        if (t < shut) {
          full(c, W, H, m, '#ffc53d'); for (i = 0; i < 10; i++) { a = i * 0.6283 + t / 1300; poly(c, '#ffd66e', [[0, 0], [Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a + 0.31) * 12, Math.sin(a + 0.31) * 12]]); }
          // loose feathers in the wind, then the birds, all winding inwards
          for (i = 0; i < 44; i++) { p = on(t, 20 + (i % 11) * 26, 820 + i % 7 * 30); if (!p) continue; a = i * 2.4 + p * 5.2; r = mix(D + 0.6, 0.35 + rnd(i) * 1.3, out(p)); c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a + 1.9 + p * 3); loose(c, reds[i % 3], (0.4 + rnd(i + 4) * 0.35) * s); c.restore(); }
          for (i = 0; i < 11; i++) { p = on(t, 30 + i * 18, 900); if (!p) continue; a = i * 0.5712 + p * 4.4; r = mix(D + 1.6, i % 2 ? 1.15 : 1.75, out(p)) * mix(1, s, p); put(c, bird, 6, (t / 55 + i * 1.7) % 6, Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? 1.15 : 1.5) * s, a + 1.75, 1, true); }
        }
        // the shutter: three rings of big feathers with their tips to the middle
        g = t < shut ? mix(D + 0.8, -0.45, ease(on(t, 560, shut - 40))) : mix(-0.45, D + 0.8, Math.pow(on(t, shut + 30, land), 1.35));
        if (t > 560 && g + 2.6 < D) { c.strokeStyle = '#97233f'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, g + 6.6, 0, 7); c.stroke(); }
        if (t > 560) for (j = 0; j < 3; j++) { r = g + j * 0.62; if (r > D) continue; for (i = 0; i < 14; i++) { a = (i + j * 0.36) * 0.4488 + t / 620; c.save(); c.rotate(a); c.translate(r, 0); c.rotate(0.22); plume(c, reds[(j + i % 2) % 3], j < 2 ? 2.6 : 9, Math.max(1.8, 1.8 * (r + 1.2))); c.restore(); } }

        wake(c, t, W, H, m);
      });
      k.shake(shut - 30);
    },
    // black falcons tear past fast and slash the red screen open, the logo already showing through the scratches; then giant talons come down, dig in and pull the whole screen up and away
    ATL: function (k) {
      var land = 1500, grab = 900, lift = 970, bird = img('toonfalcon'), shade, cuts = [[110, 0.72], [290, 2.42], [470, 0.12]]; // when each pass starts, and its angle
      // a foot hanging from the top of the screen, its ankle at 0, 0. g closes it, 0 to 1
      function foot(c, g) {
        [['#000', 0.36, 0], ['#33343b', 0.2, 1]].forEach(function (l) {
          limb(c, l[0], [[0, -9], [0, 0]], l[1] * 1.15);
          [-1, 1, -0.36, 0.36].forEach(function (a) {
            var x = a * (0.86 - g * 0.12), y = 0.42 - Math.abs(a) * 0.3, X = a * (1.3 - g * 0.5), Y = 0.86 - Math.abs(a) * 0.22;
            if (!l[2]) { c.save(); c.translate(X, Y); c.rotate(a * (g * 0.8 - 0.2)); path(c, '#000', 'M-.2 -.06C-.2 .3 -.1 .62 0 .84C.1 .62 .2 .3 .2 -.06Z'); path(c, '#c3c9cd', 'M-.13 0C-.13 .28 -.06 .5 0 .66C.06 .5 .13 .28 .13 0Z'); c.restore(); }
            limb(c, l[0], [[0, 0], [x, y], [X, Y]], l[1]);
          });
        });
      }
      // three long tears side by side, open from 0 to p of their length
      function tears(c, p, w, R) { for (var i = -1; i < 2; i++) { var x0 = -R, x1 = -R + p * 2 * R, y = i * 0.66, j, n = 14; c.beginPath(); c.moveTo(x0, y); for (j = 1; j < n; j++) c.lineTo(mix(x0, x1, j / n), y - w * Math.sin(j / n * 3.14) * (j % 2 ? 1 : 0.72)); c.lineTo(x1, y); for (j = n - 1; j > 0; j--) c.lineTo(mix(x0, x1, j / n), y + w * Math.sin(j / n * 3.14) * (j % 2 ? 0.72 : 1)); c.closePath(); c.fill(); } }
      reveal(k, 60, land + 40, '#fff,#ffdce1 32%,#ea5a72 72%,#a71930', 0.95, 1200, { at: 60, ease: 'ease-in-out' });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, p = on(t, lift, land - 20), dip = Math.sin(on(t, grab, lift) * 3.14) * 0.16, up = Math.pow(p, 1.7) * (H * 2 + 3), s = Math.min(1, W / 2.5), R = Math.hypot(W, H) + 1, n = 26, close = on(t, grab - 80, grab);
        // the screen, with a ragged bottom edge that shows once it is pulled up
        function sheet(o) { c.beginPath(); c.moveTo(-W - 0.4, m - H - 0.9); c.lineTo(W + 0.4, m - H - 0.9); for (i = n; i >= 0; i--) { var x = -W - 0.4 + i * (W * 2 + 0.8) / n; c.lineTo(x, m + H + 0.45 + o + (i % 2 ? 0.16 : -0.1) + rnd(i) * 0.16 + Math.abs(Math.abs(x) / W - 0.46) * p * 1.3); } c.closePath(); }
        c.save(); c.translate(0, dip - up); c.rotate(Math.sin(p * 5) * 0.03);
        sheet(0.12); c.fillStyle = '#fff'; c.fill(); sheet(0); c.save(); c.clip(); full(c, W, H + 0.6, m, '#a71930'); for (i = -4; i < 5; i++) poly(c, '#b82039', [[i * 1.7 - 0.5, m + H + 0.9], [i * 1.7 + 0.35, m + H + 0.9], [i * 1.7 + 1.75, m - H - 0.9], [i * 1.7 + 0.9, m - H - 0.9]]); c.restore();
        // the slashes go right across the logo: white torn edges, with holes inside
        ['source-over', 'destination-out'].forEach(function (mode, q) { c.globalCompositeOperation = mode; c.fillStyle = '#fff'; cuts.forEach(function (u) { var v = on(t, u[0], u[0] + 160); if (!v) return; c.save(); c.rotate(u[1]); tears(c, v, (q ? 0.2 : 0.26) * Math.max(0.8, s), R); c.restore(); }); }); c.globalCompositeOperation = 'source-over';
        var fall = Math.pow(on(t, 680, grab), 1.7); if (fall) [-1, 1].forEach(function (d) { c.save(); c.translate(d * W * 0.56, mix(m - H - 2.4, m - H * 0.3, fall)); c.scale(s * 1.25, s * 1.25); foot(c, close); c.restore(); });
        c.restore();
        shade = shade || flat(bird);
        cuts.forEach(function (u) { var v = on(t, u[0] - 80, u[0] + 220); if (!shade || !v || v === 1) return; var d = mix(-R - 2.6, R + 3, v), left = Math.cos(u[1]) < 0; put(c, shade, 6, t / 45 % 6, Math.cos(u[1]) * d, Math.sin(u[1]) * d, 4.6 * s, left ? u[1] - 3.142 : u[1], 1, !left); });
        wake(c, t, W, H, m);
      });
      cuts.forEach(function (u) { k.shake(u[0] + 60); }); k.shake(grab); k.shake(grab + 80);
    },
    // a raven no bigger than the rest rises from the bottom into the middle, opens its eyes and glares purple at you; ravens pour in from every side until only the eyes are left in the dark, and then the swarm bursts apart on the logo
    BAL: function (k) {
      var land = 1980, glare = 500, dark = 1190, burst = 1340, bird = img('tooncrow'), shade, lit, ink = '#07030f', edge = '#3b2388', flock = times2(140, function (i) { var u = i / 139; return { a: i * 2.39996, r: Math.sqrt(rnd(i + 3)), s: 0.42 + Math.pow(rnd(i + 200), 2) * 1.1 + u * 0.45, at: 640 + Math.pow(u, 0.6) * 330, f: rnd(i + 90) * 6 }; });
      // one wing: its shoulder at 0, 0, reaching out to the right, l long; its feathers hang down. fold 1 is shut, 0 is spread
      function wing(c, l, fold, flap) {
        for (var q = 0; q < 2; q++) for (var i = 8; i >= 0; i--) { var f = i / 8, a = mix(mix(1.35, -0.42, f), 1.5, fold) + flap * (0.4 + f * 0.6), r = l * mix(0.62, 1, Math.sin(f * 1.7)) * mix(1, 0.72, fold), w = 0.15 * l; c.save(); c.translate(l * 0.1 * f, l * 0.02); c.rotate(a); c.fillStyle = q ? ink : edge; c.beginPath(); c.moveTo(0, -w * 0.7); c.quadraticCurveTo(r * 0.6, -w * 1.15, r * (q ? 0.985 : 1.01), q ? 0 : 0.01); c.quadraticCurveTo(r * 0.75, w * 0.9, 0, w * 0.9); c.closePath(); c.fill(); c.restore(); }
      }
      reveal(k, dark, land + 40, '#fff,#ebe2ff 32%,#8a6bd6 72%,#241773', 0.86, 460, { at: burst + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var D = Math.hypot(W, H + Math.abs(m)) + 0.3, s = Math.min(1.15, W / 1.9), g = Math.pow(on(t, burst, land), 1.5), R = g * (D + 1.2), up = out(on(t, 30, glare)), open = out(on(t, glare, glare + 90)), lean = ease(on(t, glare, glare + 160)), z = 0.33 * s * (1 + 0.12 * lean), y = mix(m + H + 0.8 * s, 0.14 * s, up); shade = shade || flat(bird, ink); lit = lit || flat(bird, '#1d0f45');
        if (t < dark + 20) {
          sky(c, W, H, m, ['#1a0d40', '#4a2fa0', '#b99cf0']); dot(c, 'rgba(240,230,255,.25)', 0, 0, 1.42 * s); dot(c, '#f3ecff', 0, 0, 1.15 * s);
          // the first one: three beats of its wings on the way up, then it holds them spread
          c.save(); c.translate(0, y - Math.sin(on(t, 30, glare) * 18.85) * 0.05); c.scale(z, z);
          [-1, 1].forEach(function (d) { c.save(); c.scale(d, 1); c.translate(0.2, -0.38); wing(c, 1.75, 0.12, Math.sin(on(t, 30, glare) * 18.85) * 0.5 * (1 - up * 0.6) + Math.sin(t / 130) * 0.03); c.restore(); });
          path(c, ink, 'M-.2 -.5C-.27 -.1 -.2 .45 0 .72C.2 .45 .27 -.1 .2 -.5Z'); for (var i = -2; i < 3; i++) poly(c, ink, [[i * 0.07 - 0.07, 0.5], [i * 0.07 + 0.07, 0.5], [i * 0.17 + 0.04, 1.15], [i * 0.17 - 0.04, 1.15]]);
          c.translate(0, -0.42); c.scale(1.2, 1.2); c.translate(0, 0.42); path(c, ink, 'M-.32 -.3L-.36 -.52L-.27 -.5C-.3 -.86 -.16 -1 0 -1C.16 -1 .3 -.86 .27 -.5L.36 -.52L.32 -.3Z'); path(c, edge, 'M-.1 -.72C-.06 -.8 .06 -.8 .1 -.72L.02 -.32L-.02 -.32Z'); path(c, ink, 'M-.012 -.76L.012 -.76L.01 -.36L-.01 -.36Z'); c.restore();
          c.globalAlpha = on(t, dark - 170, dark); full(c, W, H, m, ink); c.globalAlpha = 1;
        } else full(c, W, H, m, ink);
        if (t >= burst) { c.globalCompositeOperation = 'destination-out'; dot(c, '#000', 0, 0, R + 0.5 * Math.min(1, g * 8)); c.globalCompositeOperation = 'source-over'; }
        if (shade) flock.forEach(function (b, i) {
          var u = on(t, b.at, b.at + 420), a, r, x, y, h, turn = 0.0021 * (t - b.at) * (1.1 - b.r * 0.5); if (!u) return; a = b.a + turn;
          if (t < burst) { r = mix(D + 1.6, 0.25 + b.r * D, out(u)); h = a + 1.571 + (1 - u) * 1.3; } else { a = b.a + 0.0021 * (burst - b.at) * (1.1 - b.r * 0.5) + g * 0.5; r = mix(0.25 + b.r * D, R + rnd(i + 40) * 0.75, Math.min(1, g * 5)); h = a + 1.571 - Math.min(1, g * 6) * 1.35; }
          x = Math.cos(a) * r; y = Math.sin(a) * r; if (Math.abs(x) > W + 1 || Math.abs(y - m) > H + 1) return; var left = Math.cos(h) < 0; put(c, i % 3 ? shade : lit, 6, (t / 38 + b.f) % 6, x, y, b.s * s * (1.35 + g * 1.2), left ? h - 3.1416 : h, 1, !left);
        });
        // its eyes, over everything: they snap open, narrow and slanted, and stay when the rest has gone dark
        var shut = 1 - on(t, burst, burst + 60); if (open && shut) { c.save(); c.translate(0, y - (0.42 + 0.31 * 1.2) * z); c.scale(z * 1.2, z * 1.2); [-1, 1].forEach(function (d) { c.save(); c.scale(d, 1); c.translate(0.115, 0.02); c.rotate(0.1); c.scale(1, 1.15 * Math.max(0.02, open * shut)); path(c, '#a02dff', 'M-.09 .045C-.04 -.05 .08 -.13 .15 -.13C.15 -.01 .04 .08 -.09 .045Z'); path(c, '#ecd2ff', 'M-.04 .025C0 -.03 .06 -.07 .1 -.07C.09 0 .03 .04 -.04 .025Z'); c.restore(); }); c.restore(); }
        wake(c, t, W, H, m);
      });
      k.shake(glare + 30); k.shake(dark - 40); k.shake(burst + 30); k.shake(burst + 130);
    },
    // a stampede: the ground shakes and a herd of shadow buffalo thunders across, every row closer, bigger and darker than the one behind it, and then the biggest buffalo of all charges into the side of the picture and shoves the whole thing off the screen; the logo is behind it
    BUF: function (k) {
      var land = 2100, ram = 1290, bull = img('toonbuffalo'), shades, cols = ['#3a66b8', '#2752a2', '#18408c', '#0d2f72', '#072255', '#00153a'], from = [40, 200, 370, 530, 680], fast = [7, 8.4, 10.5, 13.5, 16];
      // the nearest run as a pack: how far each is behind the first, in widths, and how far down the screen
      var pack = [[0, 0.02], [0.42, 0.3], [0.5, -0.2], [0.95, 0.12], [1.12, 0.42], [1.2, -0.14], [1.6, 0.24]];
      reveal(k, ram - 40, land + 40, '#fff,#e3ecfb 32%,#6f9be6 72%,#00338d', 0.86, 460, { at: ram + 260 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, u, x, s = Math.min(1, W / 2), hy = m - H * 0.12, far = 0.75 * s, big = Math.max(2.7 * s, H * 1.25), wide = (W * 2 + 2) / 7.5; shades = shades || (bull.naturalWidth && cols.map(function (q) { return flat(bull, q); }));
        var lead = -W - big * 0.55 + (t - 700) / (1500 - 700) * (W * 2 + big * 2.75), huge = Math.max(3.9 * s, H * 1.75), push = t < ram ? 0 : 0.16 * out(on(t, ram, ram + 130)) + Math.pow(on(t, ram + 60, land - 20), 1.75) * (W * 2 + huge * 1.05), bx = -W + push - huge * 0.4 - Math.pow(1 - on(t, ram - 260, ram), 1) * (huge + 0.4);
        // everything up to here is one picture, and it slides when it is pushed
        c.save(); c.translate(push, 0); if (push) { c.beginPath(); c.rect(-W, m - H - 1, W * 2 + 1, H * 2 + 2); c.clip(); }
        function one(n, i, x, y, w) { if (shades && x > -W - w * 0.6 && x < W + w * 0.6) put(c, shades[n], 8, (t / 41 + i * 2.7) % 8, x, y - Math.abs(Math.sin(t / 72 + i * 1.9)) * 0.045 * w, w, Math.sin(t / 72 + i) * 0.04, 1, true); }
        if (push < W * 2) {
          sky(c, W, H, m, ['#1d4fb0', '#7fa9ea', '#f3dcc4']); dot(c, 'rgba(255,250,240,.35)', W * 0.35, hy - 0.5, 0.95 * s); dot(c, '#fffaf0', W * 0.35, hy - 0.5, 0.75 * s);
          for (i = 0; i < 9; i++) { var X = (i / 8 * 2 - 1) * W; poly(c, '#6f97da', [[X - W * 0.24, hy + 0.05], [X + (rnd(i) - 0.5) * 0.3, hy - 0.25 - rnd(i + 4) * 0.4], [X + W * 0.24, hy + 0.05]]); } c.fillStyle = '#c4d6f3'; c.fillRect(-W - 0.3, hy, W * 2 + 0.6, H * 3);
          for (i = 0; i < 16; i++) { var q = Math.pow(i / 15, 1.8); limb(c, '#a9c1ea', [[(rnd(i) * 2 - 1) * W, hy + 0.12 + q * H * 1.1], [(rnd(i) * 2 - 1) * W + 0.3 + q, hy + 0.12 + q * H * 1.1]], 0.03 + q * 0.05); }
          from.forEach(function (at, n) {
            var w = far * Math.pow(big / far, n / 5.5), y = mix(hy, m, (w - far) / (big - far)) - 0.1 * w, first = -W - w * 0.6 + (t - at) / 1000 * fast[n] * wide, cnt = Math.ceil(W * 2 / (w * 0.62)) + 3;
            for (j = cnt; j >= 0; j--) one(n, j + n * 3, first - j * w * (0.62 + rnd(j + n * 9) * 0.16), y + (rnd(j + n * 5) - 0.5) * 0.16 * w, w);
            for (j = 0; j < 20; j++) { var u = (t / 420 + rnd(j + n * 22)) % 1, x = first - w * 0.35 - rnd(j + 60) * (W * 2 + w) - u * 0.4; if (x > -W - w * 0.3 && x < W + w * 0.3) dot(c, n % 2 ? '#eef4fd' : '#dfe9fa', x, y + w * 0.33 - u * 0.12 * w, (0.05 + 0.1 * Math.sin(u * 3.14)) * w); }
          });
        }
        if (t > 700 && t < 1560) {
          pack.slice().sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p, i) { var w = big * (0.92 + p[1] * 0.45), x = lead - p[0] * big, y = m + p[1] * H * 1.15; one(5, i * 3, x, y, w); for (j = 0; j < 7; j++) { u = (t / 300 + rnd(j + i * 7)) % 1; dot(c, j % 2 ? '#fff' : '#cfdef6', x - w * (0.1 + u * 0.5), y + w * 0.31 - u * 0.1 * w, w * 0.075 * Math.sin(u * 3.14)); } });
        }
        c.restore();
        // the giant, its head against the edge, and the snow it ploughs up
        if (t > ram - 270) { var w = -W + push; if (push) limb(c, '#fff', times2(15, function (i, v) { return [w + (rnd(i) - 0.5) * 0.12, m - H - 0.2 + v * (H * 2 + 0.4)]; }), 0.1);
          if (shades) put(c, shades[5], 8, (t / 46) % 8, bx, m + 0.12 * H - Math.abs(Math.sin(t / 80)) * 0.05 * huge, huge, 0.07 * on(t, ram - 60, ram + 60), 1, true);
          for (i = 0; i < 34; i++) { u = (t / 340 + rnd(i)) % 1; dot(c, i % 3 ? '#fff' : '#cfdef6', bx + huge * (0.45 - rnd(i + 4) * 0.75 - u * 0.25), m + H * 0.12 + huge * (0.36 - u * 0.16 * rnd(i + 9)), huge * 0.07 * Math.sin(u * 3.14) * (0.6 + rnd(i + 2) * 0.7)); }
          u = on(t, ram, ram + 280); if (u && u < 1) for (i = 0; i < 16; i++) dot(c, '#fff', w + (0.2 + rnd(i) * 1.1) * u, m + (rnd(i + 5) * 2 - 1) * H * 0.7 - Math.sin(u * 3) * 0.2, 0.13 * (1 - u)); }
        wake(c, t, W, H, m);
      });
      [240, 400, 560, 700, 830, 960, 1090, ram, ram + 60, ram + 130, ram + 300].forEach(k.shake);
    },
    // a shadow panther runs up to the edge of a cliff in front of a huge blue moon and roars; the roar puts the moon out, an eclipse, a burning blue ring, which opens on the logo
    CAR: function (k) {
      var land = 2000, edge = 660, roar = 860, total = 1400, open = 1480, ink = '#02060c';
      // the panther facing right, its paws at y = 0, about 1.9 long with its tail. r: how far its head is up and its mouth open. v: 1 at full gallop, 0 standing; ph: where it is in its stride
      function panther(c, r, t, eye, v, ph) {
        c.translate(0, -Math.abs(Math.sin(ph / 2)) * 0.1 * v); c.rotate(Math.sin(ph) * 0.05 * v);
        var run = v; limb(c, ink, times2(11, function (i, v) { return [-0.78 - v * 0.62, -0.68 + Math.sin(v * 3.1) * 0.34 * (1 - run * 0.7) - v * v * mix(0.36, 0.05, run) + Math.sin(t / 110 + v * 3) * 0.04 * v]; }), 0.09);
        // hip, knee and paw of each leg standing, where it is in the stride, and whether it is a hind leg; galloping, the paw swings round under the hip
        [[[-0.5, -0.46], [-0.28, -0.27], [-0.42, -0.06], 2.5, 1], [[0.54, -0.55], [0.7, -0.32], [0.68, -0.06], 0.7, 0], [[-0.56, -0.44], [-0.5, -0.29], [-0.68, -0.06], 3.1, 1], [[0.38, -0.6], [0.4, -0.3], [0.38, -0.06], 0, 0]].forEach(function (l) {
          var a = ph + l[3], fx = mix(l[2][0], l[0][0] + 0.06 + Math.cos(a) * 0.42, v), fy = mix(l[2][1], -0.06 - Math.max(0, -Math.sin(a)) * 0.26, v), kx = mix(l[1][0], (l[0][0] + fx) / 2 + (l[4] ? 0.12 : 0.05), v), ky = mix(l[1][1], (l[0][1] + fy) / 2, v), P = [l[0], [kx, ky]];
          if (l[4]) P.push([mix(kx, fx, 0.75) - 0.1, mix(ky, fy, 0.5)]); P.push([fx, fy]); limb(c, ink, P, 0.145); limb(c, ink, P.slice(0, 2), 0.22); dot(c, ink, fx + 0.055, fy + 0.005, 0.125, 0.06);
        });
        dot(c, ink, -0.6, -0.57, 0.27, 0.28);
        path(c, ink, 'M-.86 -.58C-.86 -.8 -.7 -.88 -.52 -.86C-.3 -.84 -.14 -.77 .06 -.79C.2 -.81 .3 -.92 .44 -.95L.74 -1.1L.92 -.76C.82 -.62 .72 -.5 .62 -.4C.4 -.33 .1 -.38 -.1 -.42C-.3 -.46 -.45 -.36 -.62 -.36Z');
        c.save(); c.translate(mix(0.78, 0.86, v), mix(-0.92, -0.8, v)); c.rotate(0.12 - r * 0.5 + v * 0.1); c.scale(1.12, 1.12);
        c.save(); c.translate(0.04, 0.05); c.rotate(Math.max(0, r) * 0.72); path(c, ink, 'M-.16 -.06L.12 -.02L.27 -.02C.32 .01 .3 .08 .24 .1L.02 .14L-.14 .12Z'); path(c, ink, 'M.21 0L.25 -.08L.27 0Z'); c.restore();
        dot(c, ink, -0.03, -0.23, 0.075); path(c, ink, 'M-.18 .16C-.22 -.1 -.08 -.25 .08 -.25C.17 -.25 .23 -.2 .27 -.15L.38 -.11C.43 -.08 .43 0 .39 .03L.36 .04L.335 .14L.3 .04L.12 .06L0 .18Z');
        c.globalAlpha *= eye; path(c, '#5cc8ff', 'M.14 -.13L.25 -.1C.21 -.055 .16 -.07 .14 -.13Z'); c.restore();
      }
      reveal(k, total, land + 40, '#fff,#d6f1ff 32%,#46b8f0 72%,#0085ca', 0.86, 460, { at: open + 100 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.1, W / 1.75), r = 1.36 * s, gy = 0.72 * s, cover = ease(on(t, 960, total)), g = Math.pow(on(t, open, land), 1.6), D = Math.hypot(W, H + Math.abs(m)) + 0.8, R = g * D, burn = ease(on(t, total - 40, total + 160)), z = 1.02 * s, mouth = ease(on(t, roar - 40, roar + 140)) * (1 - ease(on(t, total - 60, total + 60))); 
        sky(c, W, H, m, ['#021526', '#053c63', '#0a6ea6']); for (i = 0; i < 40; i++) dot(c, '#cfeeff', (rnd(i) * 2 - 1) * W, m + (rnd(i + 60) * 1.5 - 1) * H, 0.012 + rnd(i + 20) * 0.016);
        dot(c, 'rgba(120,205,255,.16)', 0, 0, r * 1.45); dot(c, 'rgba(150,220,255,.22)', 0, 0, r * 1.2); c.globalAlpha = Math.pow(cover, 2) * 0.86; full(c, W, H, m, ink); c.globalAlpha = 1;
        if (cover < 1) { dot(c, '#e4f6ff', 0, 0, r); [[-0.4, -0.35, 0.2], [0.55, 0.2, 0.2], [0.2, -0.6, 0.12], [-0.6, 0.2, 0.13]].forEach(function (q) { dot(c, '#c3e8fb', q[0] * r, q[1] * r, q[2] * r); });
          // the roar goes out over the moon, and the shadow comes after it
          c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); if (mouth) for (i = 0; i < 4; i++) { var v = (t - roar) / 520 - i * 0.25; if (v < 0) continue; v %= 1; c.globalAlpha = (1 - v) * mouth; c.strokeStyle = '#0085ca'; c.lineWidth = 0.05 + v * 0.08; c.lineCap = 'round'; c.beginPath(); c.arc(0.95 * z, gy - 1.05 * z, (0.35 + v * 1.9) * s, -1.15, 0.2); c.stroke(); } c.globalAlpha = 1; dot(c, ink, (cover - 1) * r * 2.1, 0, r * 1.02); c.restore(); }
        // the ring of fire round it
        if (burn) { [['#0085ca', 0.36, 0], ['#5cc8ff', 0.2, 1], ['#fff', 0.07, 2]].forEach(function (l) { var rr = Math.max(r, R), P = times2(72, function (i) { var a = i * 0.08727, q = rr + burn * (l[1] * (i % 2 ? 0.35 : 0.75 + 0.5 * Math.sin(i * 1.9 + t / 70 + l[2])) + 0.03) * (1 + g * 2); return [Math.cos(a) * q, Math.sin(a) * q]; }); poly(c, l[0], P); }); if (R < r) dot(c, ink, 0, 0, r); }
        // the cliff, and the panther: a run from the left, a stop right on the edge, a breath, and the roar
        if (R < r) {
          c.fillStyle = ink; c.beginPath(); c.moveTo(-W - 0.4, m + H + 1); c.lineTo(-W - 0.4, gy + 0.22 * s); c.quadraticCurveTo(-1.4 * s, gy + 0.16 * s, -0.7 * s, gy); c.lineTo(0.62 * s, gy); c.lineTo(0.5 * s, gy + 0.16 * s); c.lineTo(0.56 * s, gy + 0.34 * s); c.lineTo(0.28 * s, gy + 0.62 * s); c.lineTo(0.34 * s, gy + 0.95 * s); c.lineTo(0.08 * s, gy + 1.5 * s); c.lineTo(0.12 * s, m + H + 1); c.fill();
          var run = on(t, 0, edge), x = mix(-W - 1.4 * s, -0.22 * s, 1 - Math.pow(1 - run, 1.9)), gallop = 1 - ease(on(run, 0.45, 1));
          c.save(); c.translate(x, gy + 0.01 + (1 - run) * 0.14 * s); c.scale(z, z * (1 - 0.05 * Math.sin(on(t, edge - 60, roar - 20) * 3.14))); if (mouth) c.translate(Math.sin(t / 12) * 0.006 * mouth, 0); panther(c, mouth - 0.35 * Math.sin(on(t, edge - 60, roar) * 3.14), t, 1 - on(cover, 0.75, 0.95), gallop, (x + 0.22 * s) / z * 3.4); c.restore();
        }
        if (R) { if (R < r) dot(c, '#5cc8ff', 0, 0, Math.min(r, R + 0.08)); c.globalCompositeOperation = 'destination-out'; dot(c, '#000', 0, 0, R); c.globalCompositeOperation = 'source-over'; }
        wake(c, t, W, H, m);
      });
      [roar + 40, roar + 170, roar + 300, open, open + 90].forEach(k.shake);
    },
    // a rush through a dark pine forest towards a huge orange sun, a shadow bear stands up in front of it, facing you, throws its head back and roars at the sky, and the last pines close in and part on the logo
    CHI: function (k) {
      var land = 1740, shut = 1310, navy = '#0b162a', wood = [];
      times(44, function (i) { wood.push({ x: (i % 2 ? 1 : -1) * (1.5 + rnd(i) * 3.4), z: 1.2 + i * 0.24, h: 4 + rnd(i + 7) * 1.8 }); });
      // a pine, h tall, its foot at x, y
      function pine(c, color, x, y, h) { var i, w = h * 0.23, n = 7, p = [[x, y - h]]; for (i = 1; i <= n; i++) { p.push([x + w * i / n * (0.8 + i * 0.03), y - h + h * 0.92 * i / n]); if (i < n) p.push([x + w * i / n * 0.45, y - h + h * 0.92 * i / n - h * 0.015]); } p.push([x + h * 0.025, y - h * 0.08], [x + h * 0.025, y]); for (i = p.length - 1; i > 0; i--) p.push([2 * x - p[i][0], p[i][1]]); poly(c, color, p); }
      // the bear from the front, its feet at x, y. up: 0 on all fours, 1 standing 2.1 tall. r: how far its head is thrown back
      function bear(c, x, y, s, up, r) {
        c.save(); c.translate(x, y); c.scale(s, s); var h = mix(0.75, 1.42, up); // where the shoulders are
        [-1, 1].forEach(function (d) {
          limb(c, navy, [[d * 0.26, -0.55], [d * 0.33, -0.12]], 0.4); dot(c, navy, d * 0.37, -0.07, 0.24, 0.1);
          var ex = d * mix(0.62, 0.74, r), ey = -h + 0.42, px = d * mix(0.44, 0.6 + r * 0.12, up), py = mix(-0.12, -0.62 + r * 0.04, up);
          limb(c, navy, [[d * 0.36, -h + 0.08], [ex, ey]], 0.36); limb(c, navy, [[ex, ey], [px, py]], 0.29); dot(c, navy, px, py, 0.185, 0.175);
          for (var i = -2; i < 3; i++) { var a = 1.571 + i * 0.36, n = 0.16; poly(c, navy, [[px + Math.cos(a - 0.22) * n, py + Math.sin(a - 0.22) * n], [px + Math.cos(a) * 0.27, py + Math.sin(a) * 0.27], [px + Math.cos(a + 0.22) * n, py + Math.sin(a + 0.22) * n]]); }
        });
        c.save(); c.scale(1, h / 1.42); path(c, navy, 'M-.5 -1.3C-.4 -1.52 -.2 -1.58 0 -1.58C.2 -1.58 .4 -1.52 .5 -1.3C.62 -1 .66 -.7 .6 -.46C.52 -.2 .25 -.14 0 -.14C-.25 -.14 -.52 -.2 -.6 -.46C-.66 -.7 -.62 -1 -.5 -1.3Z'); c.restore();
        // the head, from the front: as it goes back, the ears drop behind it and the nose comes up past the top of it
        c.translate(0, -h - 0.3 - r * 0.06 + (1 - up) * 0.06); limb(c, navy, [[0, 0.5], [0, 0.05]], 0.7);
        [-1, 1].forEach(function (d) { dot(c, navy, d * mix(0.34, 0.41, r), mix(-0.3, -0.17, r), 0.14); });
        path(c, navy, 'M0 -.42C.26 -.42 .42 -.26 .44 -.04C.54 .06 .52 .12 .56 .2C.48 .22 .5 .3 .46 .36C.38 .36 .34 .42 .26 .44L-.26 .44C-.34 .42 -.38 .36 -.46 .36C-.5 .3 -.48 .22 -.56 .2C-.52 .12 -.54 .06 -.44 -.04C-.42 -.26 -.26 -.42 0 -.42Z');
        c.translate(0, -r * 0.46); path(c, navy, 'M-.21 .2C-.22 -.02 -.17 -.13 0 -.13C.17 -.13 .22 -.02 .21 .2L.3 .5L-.3 .5Z'); dot(c, navy, 0, -0.1, 0.11, 0.07); c.restore();
      }
      reveal(k, shut, land + 40, '#fff,#ffe0cc 35%,#ff8a4a 75%,#c83803', 0.86, 460, { at: shut + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, x, q, run = (t / 1000) * 2.6 + Math.pow(t / 1000, 3) * 0.9, hy = m + H * 0.42, f = 1.6, sun = Math.min(1.6, W * 0.9), roar = ease(on(t, 820, 930)), gone = Math.pow(on(t, shut + 20, land), 1.4), close = out(on(t, 1080, shut));
        if (t < shut) {
          sky(c, W, H, m, ['#8f2300', '#e35205', '#ffa04d']); dot(c, '#ff7a24', 0, hy - 0.75, sun * 1.3); dot(c, '#ffd9a0', 0, hy - 0.75, sun * 1.08); dot(c, '#fff3dc', 0, hy - 0.75, sun);
          if (roar) for (i = 0; i < 3; i++) { q = (t / 360 + i / 3) % 1; c.globalAlpha = roar * (1 - q); c.strokeStyle = '#c83803'; c.lineWidth = 0.1; c.lineCap = 'round'; c.beginPath(); c.arc(0, hy - 1.75, 0.35 + q * 1.9, -2.5, -0.64); c.stroke(); } c.globalAlpha = 1;
          for (i = -9; i < 10; i++) if (Math.abs(i) > 1) pine(c, '#7a2408', i * 0.46 + rnd(i + 9) * 0.2, hy + 0.06, 1.5 + rnd(i + 20) * 0.9);
          poly(c, navy, [[-W - 0.3, hy + 0.14], [-1.2, hy], [1.2, hy], [W + 0.3, hy + 0.14], [W + 0.3, m + H + 0.5], [-W - 0.3, m + H + 0.5]]);
          // it comes up over the ridge on all fours, then stands
          bear(c, Math.sin(t / 95) * 0.03 * (1 - on(t, 420, 520)) + (roar === 1 ? Math.sin(t / 14) * 0.008 : 0), hy + 0.06 + (1 - out(on(t, 110, 430))) * 1.3, 0.7 + 0.12 * on(t, 110, 1200), ease(on(t, 470, 760)), roar);
          c.fillStyle = navy; c.fillRect(-1.3, hy - 0.1, 2.6, H * 2);
          wood.map(function (w) { return { w: w, z: w.z - run }; }).filter(function (w) { return w.z > 0.3; }).sort(function (a, b) { return b.z - a.z; }).forEach(function (w) { q = f / w.z; x = w.w.x * q; if (Math.abs(x) < W + q && w.z < 6) pine(c, w.z > 3.4 ? '#4a1c14' : w.z > 2 ? '#23192a' : navy, x, hy + q * 0.62, w.w.h * q * 0.62); });
        }
        // two walls of pines meet in the middle and part again
        if (t > 1080) [-1, 1].forEach(function (d) { x = d * (W + 2.6) * (t < shut ? 1 - close : gone); c.save(); c.translate(x, 0); c.scale(d, 1); c.fillStyle = navy; c.fillRect(0.6, m - H - 0.5, W * 2 + 4, H * 2 + 1); for (i = 0; i < 4; i++) pine(c, navy, [0.55, 0.95, 0.45, 1.2][i], m + H * [1.1, 0.25, -0.25, 1.4][i] + (i === 0 ? 0.2 : 0), H * [1.3, 1.5, 1.4, 2.4][i]); c.restore(); });
        if (t > 1080 && t < shut + 20 && close > 0.97) full(c, W, H, m, navy);
        wake(c, t, W, H, m);
      });
      k.shake(740); k.shake(900); k.shake(1000); k.shake(shut);
    },
    // black tiger stripes whip in from both sides until the orange is gone, then all of them rip back out at once and the logo is there
    CIN: function (k) {
      var land = 1560, rip = 1230;
      reveal(k, rip - 60, land + 40, '#fff,#ffe1d0 32%,#ff8f5c 70%,#fb4f14', 0.86, 420, { at: rip + 10 });
      film(k, land + 60, function (c, t, W, H, m) {
        var N = Math.max(7, Math.round(H * 3.4)), step = H * 2 / (N - 1), i, j, d, open = on(t, rip, rip + 150), shut = Math.pow(on(t, 960, rip - 60), 1.6) * (1 - 1.25 * open), gone = Math.pow(on(t, rip + 40, land + 40), 1.6), walk = Math.sin(t / 150) * 0.1;
        if (t < rip - 50) {
          full(c, W, H, m, '#fb4f14');
          // lighter fur down the middle, in tufts
          for (d = -1; d < 2; d += 2) for (j = 0; j < 2; j++) { c.fillStyle = ['#ff6e2e', '#ff9a55'][j]; c.beginPath(); c.moveTo(0, m - H - 0.5); for (i = 0; i <= 22; i++) { var y = m - H - 0.3 + i * (H * 2 + 0.6) / 22, w = W * (0.62 - j * 0.3) + Math.sin(i * 0.8 + t / 170) * 0.12; c.lineTo(d * w, y); c.lineTo(d * (w + 0.28), y + 0.16); } c.lineTo(0, m + H + 0.5); c.fill(); }
        }
        // the stripes: thick at the edge of the screen, bent, ragged, and ending in a point past the middle
        for (var layer = 0; layer < 2; layer++) for (i = -2; i <= N; i++) for (d = -1; d < 2; d += 2) { // the same on both sides, like a real tiger's back
          var id = i + layer * 40, T = 110 + layer * 360 + ((i + 2) * 3 % (N + 3)) * 42, p = on(t, T, T + 230); if (!p) continue;
          p = out(p); var reach = W * ((layer ? 0.5 : 0.8) + rnd(id + 50) * 0.16 + Math.max(0, shut) * 0.9) * p, y = m - H + (i + layer * 0.5) * step + walk, th = Math.max(0, step * ((layer ? 0.22 : 0.42) + shut * 0.75) * (0.85 + rnd(id + 9) * 0.3)), bend = 0.35 + (rnd(id + 70) - 0.5) * 0.3, X = d * (W + 0.3 + gone * (W * 1.9 + 0.6)), up = [], lo = [];
          for (j = 0; j <= 14; j++) { var q = j / 14, x = X - d * q * (reach + 0.3), yy = y + bend * q * q - 0.09 * Math.sin(q * 5 + t / 190), e = th * (0.62 + 0.38 * Math.sin(q * 4.2 + id * 2)) * Math.pow(1 - q, 0.6); up.push([x, yy - e]); if (j === 3 || j === 7) up.push([x - d * 0.2, yy - e - th * 0.3]); lo.unshift([x + d * 0.07, yy + e]); }
          poly(c, '#0a0503', up.concat(lo));
        }
        if (t > rip - 120 && t < rip) { c.globalAlpha = on(t, rip - 120, rip - 60); full(c, W, H, m, '#0a0503'); c.globalAlpha = 1; }
        // orange tufts torn loose
        if (gone) for (i = 0; i < 44; i++) { p = on(t, rip, rip + 260 + rnd(i) * 160); if (p >= 1) continue; d = i % 2 ? 1 : -1; c.save(); c.translate(d * (0.2 + out(p) * (W + 0.5) * (0.4 + rnd(i + 3))), m + (rnd(i + 8) - 0.5) * H * 2 + p * p * 0.6); c.rotate(p * 5 * d + i); poly(c, i % 3 ? '#fb4f14' : '#0a0503', [[-0.2, 0], [0, -0.06], [0.24, 0.02], [0, 0.06]]); c.restore(); }
        wake(c, t, W, H, m);
      });
      [320, 560, 800, 1000].forEach(k.shake); k.shake(rip); k.shake(rip + 90);
    },
    // the Dawg Pound: a furious dog behind a wooden fence. Every time it slams the boards they snap and splinter, its head comes further through, and then it blows the whole fence to pieces and jumps over you
    CLE: function (k) {
      var land = 1560, hits = [330, 530, 720, 950], last = hits[3], ink = '#170b04', wood = ['#6b3a1a', '#7d4520', '#5f3216'], left = [[1, 1, 1, 1, 1], [0.72, 0.93, 1, 1, 1], [0.42, 0.6, 0.9, 1, 1], [0.12, 0.26, 0.52, 0.84, 1]];
      reveal(k, last - 20, land + 40, '#fff,#ffeadd 32%,#ff8d4f 72%,#d63a00', 0.86, 460, { at: last + 60 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, n = Math.max(7, Math.round(W * 2 / 0.72)), s = Math.min(1.15, W / 1.6), top = m + H * 0.02, bottom = m + H + 0.1, tall = bottom - top, bump = 0, lvl = 0, up = out(on(t, 60, 260)), leap = Math.pow(on(t, last - 30, last + 260), 1.5); if (n % 2 === 0) n++; var w = (W * 2 + 0.3) / n, mid = (n - 1) / 2;
        hits.forEach(function (h, q) { if (t >= h) lvl = q + 1; bump = Math.max(bump, Math.sin(Math.pow(on(t, h - 45, h + 130), 0.55) * 3.14)); });
        // a broken piece of board, r long, with split ends
        function piece(col, x, y, r, b, turn, seed) { c.save(); c.translate(x, y); c.rotate(turn); var P = [[-b, -r], [-b * 0.4, -r - b * (0.5 + rnd(seed))], [-b * 0.1, -r + b * 0.3], [b * 0.5, -r - b * (0.3 + rnd(seed + 1) * 0.9)], [b, -r + b * 0.2], [b, r], [b * 0.45, r + b * (0.4 + rnd(seed + 2))], [b * 0.1, r - b * 0.2], [-b * 0.5, r + b * (0.4 + rnd(seed + 3) * 0.8)], [-b, r - b * 0.1]]; poly(c, col, P); c.strokeStyle = ink; c.lineWidth = Math.min(0.09, b * 0.3); c.lineJoin = 'round'; c.stroke(); limb(c, 'rgba(255,200,140,.3)', [[-b * 0.6, -r * 0.8], [-b * 0.6, r * 0.8]], b * 0.18); c.restore(); }
        c.globalAlpha = 1 - on(t, last, last + 90);
        if (t < last + 90) { sky(c, W, H, m, ['#b93400', '#ff6a1f', '#ffc27a']); dot(c, 'rgba(255,233,196,.3)', 0, top - 0.35 * s, 1.65 * s); dot(c, '#ffe9c4', 0, top - 0.35 * s, 1.35 * s); } c.globalAlpha = 1;
        // the dog, front on: ears, a wide head, heavy jowls, burning eyes, and a bark with every hit
        if (leap < 1) {
          var bark = Math.max(bump, lvl > 2 ? 0.75 : 0.1), z = s * (1 + 0.1 * Math.max(0, lvl - 1) + bump * 0.14) * (1 + leap * 4.2); c.save(); c.translate(Math.sin(t / 19) * 0.018 * (lvl > 0 ? 1 : 0), top + (-0.45 + [0, 0.12, 0.34, 0.55, 0.55][lvl]) * s + (1 - up) * 2.2 * s - leap * (H + 6.5) * 0.9); c.rotate([0, -0.08, 0.09, -0.05, 0][lvl]); c.scale(z, z);
          path(c, ink, 'M-1.3 2.6C-1.25 1.1 -1 .72 -.7 .5L.7 .5C1 .72 1.25 1.1 1.3 2.6Z'); path(c, ink, 'M0 -.92C.3 -.92 .5 -.86 .62 -.72C.82 -.5 .84 -.2 .92 .1C1 .5 .82 .8 .5 .82C.3 .88 -.3 .88 -.5 .82C-.82 .8 -1 .5 -.92 .1C-.84 -.2 -.82 -.5 -.62 -.72C-.5 -.86 -.3 -.92 0 -.92Z');
          path(c, ink, 'M-.36 -.84C-.44 -1.04 -.62 -1.14 -.8 -1.06C-.96 -.98 -1.08 -.78 -1.12 -.5C-1 -.46 -.88 -.52 -.8 -.6L-.6 -.6ZM.36 -.84C.44 -1.04 .62 -1.14 .8 -1.06C.96 -.98 1.08 -.78 1.12 -.5C1 -.46 .88 -.52 .8 -.6L.6 -.6Z');
          c.save(); c.translate(0, 0.2); c.scale(1, bark); path(c, ink, 'M-.66 0L.66 0C.7 .5 .5 .98 0 .98C-.5 .98 -.7 .5 -.66 0Z'); path(c, '#a3200a', 'M-.5 .04C-.3 -.04 .3 -.04 .5 .04C.52 .5 .36 .82 0 .82C-.36 .82 -.52 .5 -.5 .04Z'); path(c, '#ff7a5a', 'M-.24 .78C-.26 .52 .26 .52 .24 .78C.1 .84 -.1 .84 -.24 .78Z'); path(c, '#fff3dc', 'M-.46 .02L-.36 .36L-.25 0ZM.46 .02L.36 .36L.25 0ZM-.2 -.01L-.13 .15L-.05 -.01ZM.2 -.01L.13 .15L.05 -.01ZM-.36 .72L-.29 .42L-.2 .78ZM.36 .72L.29 .42L.2 .78Z'); c.restore();
          path(c, '#ff5a0a', 'M-.56 -.54L-.14 -.3C-.18 -.12 -.46 -.14 -.56 -.54ZM.56 -.54L.14 -.3C.18 -.12 .46 -.14 .56 -.54Z'); path(c, '#ffe08a', 'M-.42 -.4L-.24 -.29C-.27 -.2 -.38 -.24 -.42 -.4ZM.42 -.4L.24 -.29C.27 -.2 .38 -.24 .42 -.4Z'); path(c, '#6b2a08', 'M-.2 -.1C-.12 -.18 .12 -.18 .2 -.1C.18 .04 .08 .1 0 .12C-.08 .1 -.18 .04 -.2 -.1Z'); c.restore();
        }
        // the boards that still stand, shorter and more ragged after every hit
        if (t < last) for (i = 0; i < n; i++) {
          var dist = Math.min(4, Math.abs(i - mid)), f = left[lvl][dist], x = -W - 0.15 + (i + 0.5) * w, b = w / 2 - 0.02, y = bottom - tall * f + (rnd(i + 8) - 0.5) * 0.1, near = Math.max(0, 1 - dist / 4), whole = f === 1; c.save(); c.translate(x + (x < 0 ? -1 : 1) * near * bump * 0.07, bottom); c.rotate((x < -0.01 ? -1 : 1) * near * lvl * 0.035 + (rnd(i + 3) - 0.5) * 0.2 * bump * near); c.translate(0, -bottom);
          var P = whole ? [[-b, bottom + 0.6], [-b, y + 0.24], [0, y], [b, y + 0.24], [b, bottom + 0.6]] : [[-b, bottom + 0.6], [-b, y + rnd(i + lvl) * 0.3], [-b * 0.55, y - 0.22], [-b * 0.3, y + 0.16], [0, y - 0.1 - rnd(i + lvl * 3) * 0.25], [b * 0.35, y + 0.2], [b * 0.7, y - 0.12], [b, y + rnd(i + lvl * 5) * 0.3], [b, bottom + 0.6]];
          poly(c, wood[i % 3], P); c.strokeStyle = ink; c.lineWidth = 0.06; c.lineJoin = 'round'; c.stroke(); limb(c, 'rgba(23,11,4,.4)', [[w * 0.12, y + 0.45], [w * 0.16, y + 0.9], [w * 0.1, bottom]], 0.03); if (!whole) limb(c, ink, [[-b * 0.2, y + 0.18], [-b * 0.05, y + 0.42], [-b * 0.22, y + 0.66]], 0.035); [bottom - 0.45, y + 0.5].forEach(function (Y) { if (Y < bottom - 0.2) [-1, 1].forEach(function (e) { dot(c, ink, e * w * 0.24, Y, 0.04); }); }); c.restore();
        }
        // what each hit breaks off, thrown at you; the last hit throws everything
        hits.forEach(function (h, q) { var cnt = q === 3 ? 46 : 9 + q * 4; for (j = 0; j < cnt; j++) { var id = q * 50 + j, u = on(t, h, h + (q === 3 ? 380 : 420) + rnd(id) * 130); if (!u || u === 1) continue; var x0 = q === 3 ? (rnd(id + 4) * 2 - 1) * W : (rnd(id + 4) - 0.5) * (1 + q) * 1.1, y0 = q === 3 ? top + rnd(id + 7) * tall : top + rnd(id + 7) * 0.7, a = Math.atan2(y0 - 0.2 - 0.3 * rnd(id), x0 + 0.01) - (q === 3 ? 0 : 0.5 * (x0 > 0 ? 1 : -1)), r = Math.pow(u, 1.15) * (W + H + 1.5) * (q === 3 ? 1.05 : 0.7), zz = (0.35 + rnd(id + 9) * 0.65) * (1 + u * (q === 3 ? 2.6 : 1.7)); piece(wood[j % 3], x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.9 + u * u * 0.9, 0.3 * zz, 0.13 * zz, rnd(id + 2) * 6 + u * (rnd(id + 6) - 0.5) * 14, id); } });
        wake(c, t, W, H, m);
      });
      hits.forEach(k.shake); k.shake(last + 70); k.shake(last + 150);
    },
    // a white star runs for it; the lasso catches it and hauls it back to the middle, and white rings swirl in round it until it spins open into the Cowboys star
    DAL: function (k) {
      var land = 1760, T = 1190, C = 0.56, open = 1400, ink = '#020d22', edge = innerWidth / 2 / k.unit, f = Math.min(edge - 0.5, 2.6);
      var way = [[edge + 0.8, -0.9], [f * 0.5, 0.5], [-f * 0.1, 0.95], [-f * 0.75, 0.3], [-f * 0.5, -0.9], [f * 0.35, -0.95], [f * 0.5, 0.1], [-f * 0.35, 0.75], [-f * 0.95, 0.15]];
      function at(t) { // a smooth line through the points above
        var s = Math.max(0, Math.min(0.9999, t)) * (way.length - 1), i = Math.floor(s), q = s - i, p = [i - 1, i, i + 1, i + 2].map(function (n) { return way[Math.max(0, Math.min(way.length - 1, n))]; });
        return [0, 1].map(function (c) { return 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * q + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * q * q + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * q * q * q); });
      }
      // where the star is: free until C, then dragged in three hard pulls, fighting back in between
      function star(t) {
        if (t < C) { var p = at(t / C); return [p[0], p[1] - Math.abs(Math.sin(t * 26)) * 0.12]; }
        var s = (t - C) / (0.96 - C), e = Math.min(1, s), pull = e === 1 ? 1 : (Math.floor(e * 3) + Math.pow(e * 3 % 1, 0.45) - 0.12 * Math.sin((e * 3 % 1) * 3.14)) / 3;
        return [way[8][0] * (1 - pull), way[8][1] * (1 - pull) + (pull < 1 ? Math.sin(s * 40) * 0.05 : 0)];
      }
      function loop(t) { if (t >= C) return star(t).concat(Math.max(0.62, 1 - (t - C) * 9)); var q = t / C, p = at(q - 0.2 * Math.pow(1 - q, 0.6)), h = Math.pow(1 - q, 0.7); return [p[0], p[1] - 0.75 * h, 1.25 + 0.35 * h]; }
      function points(x, y, r, turn) { return times2(10, function (i) { var a = turn + i * 0.62832, q = i % 2 ? r * 0.4 : r; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }); }
      function shape(c, col, x, y, r, turn, line) { poly(c, col, points(x, y, r, turn)); if (line) { c.strokeStyle = line; c.lineWidth = Math.min(0.09, r * 0.16); c.lineJoin = 'round'; c.stroke(); } }
      reveal(k, open - 20, land + 40, '#fff,#eef2f8 32%,#8aa3cc 72%,#003594', 0.86, 460, { at: open + 50 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, u = on(t, 40, 40 + T), p = star(u), l = loop(u), g = Math.pow(on(t, open, land), 1.6), D = Math.hypot(W, H + Math.abs(m)) + 0.5, tilt = u < C ? Math.sin(u * 60) * 0.16 : -0.1, rx = l[2] * 1.05, ry = l[2] * 0.42, ly = l[1] + 0.1, th = 0.085, spin = u < C ? -u * 19 : -10.7 + Math.sin(u * 70) * 0.28 * (1 - on(u, 0.9, 0.96)), whirl = on(t, 1150, land - 60), turn = -10.7 * (1 - on(t, 1150, 1240)) + Math.pow(whirl, 1.3) * 12.566, size = 0.62 + on(t, 1150, open) * 0.2;
        sky(c, W, H, m, ['#041e42', '#0b3a86', '#2f6bc4']); [2.6, 1.75].forEach(function (r, i) { shape(c, i ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.05)', 0, 0, r * Math.min(1.2, W / 2.2), 0); });
        // one half of the loop: 0 the back, 1 the front, so that the star is inside it
        function rope(half) { [[ink, 1.9], ['#d9b97a', 1]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = th * q[1]; c.lineCap = 'round'; c.beginPath(); c.ellipse(l[0], ly, rx, ry, tilt, half ? 0 : 3.1416, half ? 3.1416 : 6.2832); c.stroke(); }); c.setLineDash([th, th * 1.5]); c.lineCap = 'butt'; c.strokeStyle = '#a8844a'; c.lineWidth = th * 0.5; c.beginPath(); c.ellipse(l[0], ly, rx, ry, tilt, half ? 0 : 3.1416, half ? 3.1416 : 6.2832); c.stroke(); c.setLineDash([]); }
        var held = t < 1230; if (held) rope(0);
        // flat streaks behind it, then the star
        if (u > 0.01 && u < C) for (i = 5; i > 0; i--) { var q = star(Math.max(0, u - i * 0.013)); dot(c, ['#fff', '#cfe0ff', '#9dbcf0', '#6d97de', '#467bcf'][i - 1], q[0], q[1], 0.3 - i * 0.045); }
        if (t < open) shape(c, '#fff', p[0], p[1], size, t < 1150 ? spin : turn, ink);
        if (held) { // the front of the loop, its knot, and the rope off to the right: slack while it chases, tight once it has caught
          rope(1); var kx = l[0] + Math.cos(tilt) * rx, ky = ly + Math.sin(tilt) * rx, ex = W + 0.7, ey = 1.1, slack = u < C ? 0.7 + Math.sin(u * 30) * 0.3 : 0; [[ink, 1.9], ['#d9b97a', 1]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = th * q[1]; c.lineCap = 'round'; c.beginPath(); c.moveTo(kx, ky); c.quadraticCurveTo((kx + ex) / 2, (ky + ey) / 2 + slack, ex, ey); c.stroke(); }); dot(c, ink, kx, ky, th * 1.7); dot(c, '#d9b97a', kx, ky, th * 1.15);
        }
        // the star spins open as a window onto the logo
        if (t >= open) { var R = size + g * D * 2.7; [[ink, 0.42], ['#fff', 0.28]].forEach(function (q) { shape(c, q[0], 0, 0, R + q[1] * (0.3 + g * 3), turn); }); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = on(t, open, open + 110); shape(c, '#000', 0, 0, R, turn); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
        // the swirl: nine white rings, each a long tail that grows into a fat head, wind down round it, with dashes pulled in between them
        for (i = 0; i < 9; i++) { var v = on(t, 1130 + i * 20, 1690 + i * 12), r = (2.9 - i * 0.235) * (v < 0.3 ? mix(1.35, 1.15, v / 0.3) : v < 0.75 ? mix(1.15, 0.72, (v - 0.3) / 0.45) : mix(0.72, 0.1, (v - 0.75) / 0.25)), a = i * 1.693 + Math.pow(v, 1.5) * 20.6, A = [], B = []; if (!v || v === 1) continue; c.globalAlpha = Math.min(1, v * 5, (1 - v) * 5); for (j = 0; j <= 44; j++) { var e = j / 44, b = a + e * 3.9, w = r * 0.034 * Math.pow(e, 1.3) * (j === 44 ? 0.4 : 1) + 0.004; A.push([Math.cos(b) * (r + w), Math.sin(b) * (r + w)]); B.unshift([Math.cos(b) * (r - w), Math.sin(b) * (r - w)]); } poly(c, '#fff', A.concat(B)); }
        for (i = 0; i < 26; i++) { v = on(t, 1170 + i * 11, 1600 + i * 7); if (!v || v === 1) continue; a = i * 0.77 + v * 3; r = (2 + i % 4 * 0.4) * (1 - v * v); c.globalAlpha = Math.sin(v * 3.14); limb(c, '#fff', [[Math.cos(a) * r, Math.sin(a) * r * 0.8], [Math.cos(a - 0.13) * (r + 0.05), Math.sin(a - 0.13) * (r + 0.05) * 0.8]], 0.035); } c.globalAlpha = 1;
        wake(c, t, W, H, m);
      });
      [C, C + 0.13, C + 0.27].forEach(function (q) { k.shake(40 + T * q); });
    },
    // stars come out over the Rockies and join up into a wild horse; it wakes on a summit, rears right up, and stamps so hard that the blow rolls out over the whole sky with the logo inside it
    DEN: function (k) {
      var land = 1720, lit = 620, hit = 1240, orange = '#fb4f14', stars = times2(70, function (i) { return [rnd(i) * 2 - 1, rnd(i + 80) * 1.5 - 1, 0.012 + rnd(i + 30) * 0.02]; });
      var BODY = 'M-.78 -.3C-.5 -.42 -.1 -.3 .3 -.42C.44 -.52 .6 -.78 .78 -1C.88 -1.14 1.04 -1.2 1.2 -1.12C1.34 -1.02 1.5 -.84 1.64 -.7C1.72 -.6 1.68 -.46 1.56 -.46C1.44 -.46 1.36 -.54 1.26 -.56C1.14 -.56 1.1 -.44 1.04 -.28C.98 -.1 .94 .02 .84 .14C.64 .32 .3 .26 0 .2C-.3 .16 -.46 .3 -.72 .24C-1.04 .16 -1.08 -.18 -.78 -.3ZM.98 -1.06L1 -1.36L1.16 -1.08Z';
      // where the knees and hooves are. stand: 0 mid stride like the stars, 1 on all fours. r: how far it has reared, which turns the body by r * 0.95, so the back legs turn against it; the front ones paw the air
      function legs(stand, r, t) { return [[0.62, 0.08, 0.99, 0.94, 0.12, 0.02], [-0.68, 0.02, -0.43, -0.78, -0.3, 0.12], [0.54, 0.1, 0.48, -0.84, 0, -0.06], [-0.78, 0.02, 0.05, -0.3, -0.1, 0.2]].map(function (l, i) { var b = i % 2, paw = Math.sin(t / 55 + i * 1.6), a = mix(mix(l[2], l[4], stand), b ? -0.95 + (i > 1 ? 0.42 : 0.1) : 1.25 + paw * 0.4, r), e = mix(mix(l[3], l[5], stand), b ? -0.95 + (i > 1 ? -0.12 : -0.3) : -0.35 + paw * 0.55, r), kx = l[0] + Math.sin(a) * 0.46, ky = l[1] + Math.cos(a) * 0.46; return [[l[0], l[1]], [kx, ky], [kx + Math.sin(e) * 0.46, ky + Math.cos(e) * 0.46], b]; }); }
      // the horse as one shape, o fatter all round; its mane and tail stream back
      function horse(c, col, L, t, o) {
        c.strokeStyle = col; c.lineJoin = 'round'; c.lineWidth = o * 2; path(c, col, BODY); if (o) c.stroke(PATHS[BODY]);
        L.forEach(function (l) { limb(c, col, [l[0], l[1]], (l[3] ? 0.25 : 0.2) + o * 2); limb(c, col, [l[1], l[2]], 0.09 + o * 2); dot(c, col, l[2][0] + 0.02, l[2][1], 0.065 + o, 0.05 + o); });
        for (var i = 0; i < 8; i++) { var tail = i > 5, x = tail ? -0.86 : mix(1.02, 0.36, i / 5), y = tail ? -0.2 + (i - 6) * 0.1 : mix(-1.12, -0.46, i / 5), l = tail ? 1.05 - (i - 6) * 0.25 : 0.62 + rnd(i) * 0.2, s = Math.sin(t / 70 + i) * 0.08; c.fillStyle = col; c.beginPath(); c.moveTo(x + 0.05 + o, y - 0.1 - o); c.quadraticCurveTo(x - l * 0.5, y - 0.22 + s - o, x - l - o * 2, y - (tail ? -0.15 : 0.02) + s); c.quadraticCurveTo(x - l * 0.45, y + 0.02 + s + o, x - 0.02, y + 0.14 + o); c.closePath(); c.fill(); }
      }
      function spark(c, x, y, R) { poly(c, '#fff', times2(8, function (a) { var q = R * (a % 2 ? 0.36 : 1.25); return [x + Math.sin(a * 0.7854) * q, y - Math.cos(a * 0.7854) * q]; })); }
      reveal(k, lit, land + 40, '#fff,#ffe6da 30%,#ff9561 72%,#fb4f14', 0.86, 460, { at: hit + 110 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.12, W / 1.95), wake1 = on(t, lit, lit + 130), drop = ease(on(t, lit, lit + 220)), r = ease(on(t, 760, 1010)) * (1 - Math.pow(on(t, hit - 110, hit), 1.7)), gy = m + H * 0.76, z = mix(s, Math.min(s * 1.2, (gy - m + H) / 3.5), drop), L = legs(drop, r, t), g = Math.pow(on(t, hit, land - 20), 1.45), D = Math.hypot(W * 1.1, H * 1.6 + Math.abs(m)) + 0.6;
        // it stands on its back legs, so it turns round its hip
        var hx = mix(-1.1, -0.8, drop) * z, hy = mix(m - H * 0.2 + 0.27 * s, gy - 0.97 * z, drop) + Math.sin(r * 3.14) * 0.05 * z, foot = [hx + 1.36 * z, gy];
        sky(c, W, H, m, ['#050d20', '#0a2343', '#1f4a86', '#3f6fb0']); stars.forEach(function (q, i) { dot(c, '#fff', q[0] * W, m + q[1] * H, q[2] * (0.8 + 0.4 * Math.sin(t / 120 + i))); });
        // the Rockies, and the summit in front
        [['#27508a', 0.62, 1.0, 7, 3], ['#122f5c', 0.82, 0.8, 9, 14]].forEach(function (l, n) { var P = [[-W - 0.4, m + H + 0.6]]; for (i = 0; i <= l[3]; i++) { var X = -W - 0.4 + i * (W * 2 + 0.8) / l[3], hh = l[2] * (0.45 + rnd(i + l[4]) * 0.75); P.push([X, m + H * l[1] - hh], [X + (W * 2 + 0.8) / l[3] / 2, m + H * l[1] - hh * 0.35]); if (!n) poly(c, '#fff', [[X - 0.15, m + H * l[1] - hh + 0.2], [X, m + H * l[1] - hh], [X + 0.14, m + H * l[1] - hh + 0.2], [X + 0.04, m + H * l[1] - hh + 0.15], [X - 0.04, m + H * l[1] - hh + 0.24]]); } P.push([W + 0.4, m + H + 0.6]); poly(c, l[0], P); });
        poly(c, '#050d20', [[-3.4 * s, m + H + 0.6], [-2.6 * s, gy + 0.75], [-2.1 * s, gy + 0.6], [-1.75 * s, gy + 0.04], [1.5 * s, gy + 0.04], [1.95 * s, gy + 0.3], [2.5 * s, gy + 0.4], [3.5 * s, m + H + 0.6]]); poly(c, '#dfeaff', [[-1.75 * s, gy + 0.04], [1.5 * s, gy + 0.04], [1.72 * s, gy + 0.27], [1.3 * s, gy + 0.17], [0.9 * s, gy + 0.32], [0.4 * s, gy + 0.16], [-0.2 * s, gy + 0.3], [-0.8 * s, gy + 0.15], [-1.3 * s, gy + 0.33], [-1.9 * s, gy + 0.27]]);
        c.save(); c.translate(hx, hy); c.rotate(-0.95 * r); c.scale(z, z); c.translate(0.72, -0.02);
        if (wake1) { c.globalAlpha = wake1; horse(c, orange, L, t, 0.075); horse(c, '#ffd0a8', L, t, 0.025); c.globalCompositeOperation = 'destination-out'; horse(c, '#000', L, t, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } // awake: an orange edge and light inside
        if (wake1 < 1) { // the constellation: each star pops, then a line runs to the next one
          c.globalAlpha = 1 - wake1; var runs = [[[1.62, -0.52], [1.2, -1.1], [1, -1.34], [0.8, -0.98], [0.3, -0.42], [-0.3, -0.34], [-0.82, -0.26], [-1.3, -0.3], [-1.8, -0.05]], [[1.62, -0.52], [1.24, -0.56], [0.9, 0.05], [0.58, 0.14], [0, 0.2], [-0.72, 0.1], [-0.82, -0.26]], [[0.9, 0.05], L[0][1], L[0][2]], [[0.58, 0.14], L[2][1], L[2][2]], [[-0.72, 0.1], L[1][1], L[1][2]], [[-0.72, 0.1], L[3][1], L[3][2]]];
          runs.forEach(function (q, n) { var at = 70 + (n > 1 ? 260 : n * 40), step = n > 1 ? 80 : 48; q.forEach(function (p, j) { var u = on(t, at + j * step, at + j * step + 70), v = on(t, at + j * step, at + (j + 1) * step); if (q[j + 1] && v) limb(c, orange, [p, [mix(p[0], q[j + 1][0], v), mix(p[1], q[j + 1][1], v)]], 0.028); if (u) spark(c, p[0], p[1], (0.075 + 0.05 * Math.sin(u * 3.14)) * u); }); }); c.globalAlpha = 1;
        }
        c.restore();
        // the stamp: a ring of light from under its hooves that takes the whole sky, with stars thrown ahead of it
        if (t > hit) {
          var R = 0.12 + g * D; [[orange, 0.5], ['#ffd0a8', 0.24]].forEach(function (q) { dot(c, q[0], foot[0], foot[1], R + q[1] * Math.min(1, g * 9 + 0.3)); }); c.globalCompositeOperation = 'destination-out'; dot(c, '#000', foot[0], foot[1], R); c.globalCompositeOperation = 'source-over';
          for (i = 0; i < 34; i++) { var a = i * 2.4, q = out(on(t, hit, hit + 420)) * (1.4 + rnd(i) * 2.2) + g * D; if (q > 0.1) spark(c, foot[0] + Math.cos(a) * q, foot[1] + Math.sin(a) * q, 0.09 + rnd(i + 9) * 0.13); }
        }
        wake(c, t, W, H, m);
      });
      k.shake(1000); k.shake(hit); k.shake(hit + 90); k.shake(hit + 190);
    },
    // a shadow lion looks straight at you out of the dark; its mane grows, lock after lock, until it is all over the screen, it roars, and you go in through its mouth, where the logo is
    DET: function (k) {
      var land = 1820, roar = 860, open = 1200, ink = '#010d17', cols = [ink, '#00456e', '#0076b6', '#003353', '#0a8fd8', '#00558a', '#012a45', '#0076b6'];
      // one ring of locks, r long, all curling the same way
      function ring(c, color, r, n, turn) { var i, a, w = 3.1416 / n; c.fillStyle = color; c.strokeStyle = ink; c.lineWidth = 0.05; c.lineJoin = 'round'; c.beginPath(); for (i = 0; i < n; i++) { a = turn + i * 2 * w; c[i ? 'lineTo' : 'moveTo'](Math.cos(a - w) * r * 0.72, Math.sin(a - w) * r * 0.72); c.quadraticCurveTo(Math.cos(a - w * 0.7) * r * 0.97, Math.sin(a - w * 0.7) * r * 0.97, Math.cos(a + w * 0.35) * r * 1.14, Math.sin(a + w * 0.35) * r * 1.14); c.quadraticCurveTo(Math.cos(a + w * 0.6) * r * 0.9, Math.sin(a + w * 0.6) * r * 0.9, Math.cos(a + w) * r * 0.72, Math.sin(a + w) * r * 0.72); } c.closePath(); c.fill(); c.stroke(); }
      reveal(k, open - 80, land + 40, '#fff,#dbf0fb 32%,#4aaee0 72%,#0076b6', 0.86, 460, { at: open + 120 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, p, D = Math.hypot(W, H + Math.abs(m)) + 0.6, s = Math.min(1.15, W / 1.75), o = out(on(t, roar, roar + 130)), breath = Math.sin(on(t, roar - 230, roar) * 3.14), go = on(t, open, land), z = Math.pow(30, Math.pow(go, 1.7)), hole = out(on(t, open - 60, open + 240)), buzz = o * Math.sin(t / 12) * 0.014, n = 8, R0 = 0.95 * s;
        if (z > 28) return;
        full(c, W, H, m, ink); c.save(); c.scale(z, z); c.translate(0, mix(0, -(m * 0.3 + 0.75 * s * 1.1), ease(on(t, open - 160, open + 200))));
        // the mane, back to front; the roar pushes every lock out
        for (i = n - 1; i >= 0; i--) { p = out(on(t, 110 + i * 78, 560 + i * 78)); if (p) { var r = (R0 + i / (n - 1) * (D + 0.4 - R0)) * p * (1 + o * 0.13 - breath * 0.05) * (1 + (t > roar && t < open ? Math.sin(t / 17 + i) * 0.008 : 0)); if (r * 0.72 * z < 60) ring(c, cols[i], r, 13 + i * 2, i * 0.4 + Math.sin(t / 260 + i) * 0.05); } }
        // the face: one black shape with ears, two white slits, and when it roars, a mouth
          p = out(on(t, 0, 380)) * s * (1 + o * 0.1 - breath * 0.05); c.save(); c.translate(buzz, m * 0.3); c.scale(p, p);
          [-1, 1].forEach(function (d) { dot(c, ink, d * 0.62, -0.7, 0.25); dot(c, '#00456e', d * 0.62, -0.69, 0.13); });
          c.save(); c.translate(0, o * 0.26); path(c, ink, 'M-.52 .1C-.5 .7 -.34 1.02 -.12 1.06L0 1.2L.12 1.06C.34 1.02 .5 .7 .52 .1Z'); c.restore();
          path(c, ink, 'M0 -.98C.4 -.98 .74 -.74 .8 -.36C.86 -.08 .74 .2 .58 .4C.44 .62 .2 .72 0 .72C-.2 .72 -.44 .62 -.58 .4C-.74 .2 -.86 -.08 -.8 -.36C-.74 -.74 -.4 -.98 0 -.98Z');
          if (o) { c.save(); c.translate(0, 0.36); c.scale(1, o); path(c, '#0076b6', 'M-.34 0C-.2 -.09 .2 -.09 .34 0C.38 .4 .24 .74 0 .74C-.24 .74 -.38 .4 -.34 0Z'); path(c, '#fff', 'M-.31 0L-.16 -.04L-.21 .3ZM.31 0L.16 -.04L.21 .3ZM-.23 .6L-.11 .7L-.16 .42ZM.23 .6L.11 .7L.16 .42Z');
            // the light at the back of its throat, between the teeth, opens on the logo
            if (hole) { c.globalCompositeOperation = 'destination-out'; dot(c, '#000', 0, 0.39, 0.27 * hole, 0.3 * hole); c.globalCompositeOperation = 'source-over'; path(c, '#fff', 'M-.31 0L-.16 -.04L-.21 .3ZM.31 0L.16 -.04L.21 .3Z'); } c.restore(); }
          var see = out(on(t, 200, 330)); if (see) [-1, 1].forEach(function (d) { c.save(); c.scale(d, 1); c.translate(0.36, -0.2); c.scale(1, see); path(c, '#fff', 'M-.24 .13C-.1 -.06 .1 -.17 .27 -.19C.22 .02 .04 .17 -.24 .13Z'); c.restore(); });
          path(c, '#00456e', 'M-.17 .12C-.08 .07 .08 .07 .17 .12C.15 .22 .06 .26 0 .31C-.06 .26 -.15 .22 -.17 .12Z'); c.restore(); c.restore();
        wake(c, t, W, H, m);
      });
      [roar, roar + 110, roar + 220, open].forEach(k.shake);
    },
    // a wall of cheese: a big knife runs round and carves the oval and the G out of it, then the cheese cracks and its wedges tumble away from the logo
    GB: function (k) {
      var land = 1780, from = 190, done = 1010, crack = 1130, pic = img('gbrand'), G, edge, ink = '#5a2f00', cheese = '#ffc229';
      var holes = times2(46, function (i) { return [rnd(i) * 2 - 1, rnd(i + 50) * 2 - 1, 0.07 + Math.pow(rnd(i + 90), 2) * 0.34]; });
      reveal(k, done, land + 40, '#fff,#e9f3ec 32%,#5f9a78 72%,#203731', 1, 200, { at: done });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, size = k.size / k.unit, big = Math.min(2.15, (W * 2 - 0.3) / size, (H * 2 - 0.6) / size / 0.655), z = mix(big, 1, ease(on(t, done - 10, crack + 40))), w = size * z, rx = w / 2, ry = rx * 0.655, p = ease(on(t, from, done)) * 0.85 + on(t, from, done) * 0.15, a0 = -1.2, a = a0 + p * 6.2832, D = Math.hypot(W, H + Math.abs(m)) + 0.5, g = Math.pow(on(t, crack + 20, land), 1.55), n = 9, cy = m * (1 - ease(on(t, done - 10, crack + 40))) * 0.6;
        G = G || flat(pic, cheese); edge = edge || flat(pic, ink);
        function wall(way) { // way: only the holes near this wedge
          full(c, W + 2, H + 2, m, cheese); holes.forEach(function (h) { var x = h[0] * (W + 0.1), y = m + h[1] * H, q = Math.hypot(x / (rx + h[2]), (y - cy) / (ry + h[2])); if (q < 1.12 || way !== undefined && x * Math.cos(way) + y * Math.sin(way) < Math.hypot(x, y) * 0.75 - h[2]) return; dot(c, '#d98a0c', x, y, h[2]); dot(c, '#eda31a', x + h[2] * 0.1, y + h[2] * 0.13, h[2] * 0.84); }); c.fillStyle = '#ffdc6e'; c.fillRect(-W - 1, m - H - 0.5, W * 2 + 2, 0.62);
        }
        // the carving: everything the knife has passed is cut deep, only the G still stands up
        function carving() {
          if (!p) return; c.save(); c.translate(0, cy); if (p < 1) { c.beginPath(); c.moveTo(0, 0); for (var j = 0; j <= 40; j++) { var b = a0 + (a - a0) * j / 40; c.lineTo(Math.cos(b) * 9, Math.sin(b) * 9 * 0.655); } c.closePath(); c.clip(); }
          dot(c, ink, 0, 0, rx * 1.035, ry * 1.05); dot(c, '#8f4f04', 0, 0, rx, ry); c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.clip(); dot(c, '#b96c08', 0.02 * w, 0.045 * w, rx, ry); if (G) { put(c, edge, 1, 0, 0.012 * w, 0.028 * w, w, 0, 1); put(c, G, 1, 0, 0, 0, w, 0, 1); } c.restore(); c.restore();
        }
        if (t < crack + 20) { wall(); carving(); }
        else for (i = 0; i < n; i++) { // wedges
          var b0 = i / n * 6.2832 + 0.2 + rnd(i) * 0.25, b1 = (i + 1) / n * 6.2832 + 0.2 + rnd((i + 1) % n) * 0.25, mid = (b0 + b1) / 2, r = g * (D + 2.6); c.save(); c.translate(Math.cos(mid) * r, Math.sin(mid) * r + g * g * 0.8); c.translate(Math.cos(mid) * 2, Math.sin(mid) * 2); c.rotate((rnd(i + 4) - 0.5) * 1.8 * g); c.translate(-Math.cos(mid) * 2, -Math.sin(mid) * 2);
          function wedge() { c.beginPath(); c.moveTo(0, 0); for (var j = 0; j <= 6; j++) { var b = mix(b0, b1, j / 6); c.lineTo(Math.cos(b) * (D + 1.5), Math.sin(b) * (D + 1.5)); } c.closePath(); }
          c.save(); wedge(); c.clip(); wall(mid); c.restore(); wedge(); c.strokeStyle = ink; c.lineWidth = 0.05 + g * 0.05; c.lineJoin = 'round'; c.stroke(); c.restore();
        }
        // the cracks run out from the carving
        var q = on(t, crack - 70, crack + 20); if (q && t < crack + 20) for (i = 0; i < n; i++) { var b2 = i / n * 6.2832 + 0.2 + rnd(i) * 0.25; limb(c, ink, times2(7, function (j, v) { var r = mix(0.9 * rx, D + 0.5, v * q); return [Math.cos(b2) * r - (j % 2 ? 0.05 : -0.05) * Math.sin(b2), cy + Math.sin(b2) * r + (j % 2 ? 0.05 : -0.05) * Math.cos(b2)]; }), 0.05); }
        // the window onto the logo itself, which is exactly where the carving was
        var see = on(t, done + 60, crack + 40); if (see && t < crack + 20) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = see * see; dot(c, '#000', 0, cy, rx * 1.01, ry * 1.01); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
        // curls of cheese fly off the blade
        for (i = 0; i < 34; i++) { var at0 = from + i / 34 * (done - from), u = on(t, at0, Math.min(at0 + 420, crack + 60)); if (!u || u === 1) continue; var pa = a0 + (ease(on(at0, from, done)) * 0.85 + on(at0, from, done) * 0.15) * 6.2832, x = Math.cos(pa) * rx + Math.cos(pa + 0.6) * u * 1.3 * (0.5 + rnd(i)), y = cy + Math.sin(pa) * ry + Math.sin(pa + 0.6) * u * 0.9 - Math.sin(u * 3.14) * 0.35 + u * u * 1.6; c.save(); c.translate(x, y); c.rotate(i + u * 9); c.strokeStyle = ink; c.lineWidth = 0.13; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 0.11 + rnd(i + 6) * 0.08, 0, 3.9); c.stroke(); c.strokeStyle = i % 2 ? '#ffe28a' : '#ffd04a'; c.lineWidth = 0.075; c.stroke(); c.restore(); }
        // the knife: its tip on the cut, its handle off towards you at the lower right
        var inn = out(on(t, 30, from)), away = Math.pow(on(t, done, done + 170), 1.6); if (away < 1) {
          c.save(); c.translate(mix(W + 1.5, Math.cos(a) * rx, inn) + away * (W + 3), mix(m + H, cy + Math.sin(a) * ry, inn) + away * 2); c.rotate(0.62 + Math.sin(a) * 0.16 + Math.sin(t / 28) * 0.025); c.scale(Math.min(1, W / 2.4) * 1.15, Math.min(1, W / 2.4) * 1.15);
          var blade = 'M0 0C.35 -.34 .9 -.46 1.5 -.46L2.5 -.46L2.5 .12L.5 .12C.3 .12 .12 .08 0 0Z'; c.save(); c.lineJoin = 'round'; path(c, '#22323a', blade); c.strokeStyle = '#22323a'; c.lineWidth = 0.1; c.stroke(PATHS[blade]); path(c, '#e6edf0', blade); path(c, '#b3c1c8', 'M0 0C.12 .08 .3 .12 .5 .12L2.5 .12L2.5 -.06L.7 -.06C.4 -.06 .2 -.04 0 0Z'); limb(c, '#0f231c', [[2.55, -0.17], [4.4, -0.17]], 0.6); limb(c, '#2a5c48', [[2.55, -0.17], [4.4, -0.17]], 0.44); [2.85, 3.4, 3.95].forEach(function (x) { dot(c, '#ffb612', x, -0.17, 0.07); }); c.restore(); c.restore();
        }
        wake(c, t, W, H, m);
      });
      k.shake(from); k.shake(crack); k.shake(crack + 80);
    },
    // a red cape across the whole screen, a bull's shadow behind it: it comes fast, hits the cape with its horns, and the cloth is ripped into strips that fly off every way
    HOU: function (k) {
      var land = 1340, rip = 640, run = img('toonbull'), shade, reds = ['#a71930', '#c4213c', '#8c1026'], N = 22, n = 8;
      reveal(k, rip, land + 40, '#fff,#eef4f7 32%,#7fa3b6 72%,#0b3a53', 0.86, 460, { at: rip + 130 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, y, hit = on(t, rip - 50, rip) * (1 - on(t, rip, rip + 160)), tear = on(t, rip - 20, rip + 130), top = m - H - 0.7, tall = H * 2 + 1.4; shade = shade || flat(run, '#4d0512');
        function side(q, j) { if (q === 0) return -W - 1; if (q === n) return W + 1; return -W + W * 2 * q / n + (rnd(q * 31 + j) - 0.5) * 0.34 + Math.sin(j * 0.7 + q * 2) * 0.12; }
        function cape() {
          full(c, W + 0.6, H + 0.3, m, reds[0]);
          for (i = 0; i < 11; i++) { var A = [], B = []; for (j = 0; j <= 14; j++) { var v = j / 14; y = top + v * tall; var X = mix(-W - 0.4, W + 0.4, i / 10); X += Math.sin(v * 3.2 + t / 150 + i * 0.9) * 0.16 * (0.4 + v) + X * Math.exp(-X * X * 0.5 - y * y * 0.5) * hit * 0.9; var w = W * 2 / 11 * (0.24 + 0.13 * Math.sin(v * 4 + i * 2 + t / 190)); A.push([X - w, y]); B.unshift([X + w * (i % 2 ? 1.2 : 0.5), y]); } poly(c, reds[1 + i % 2], A.concat(B)); }
          if (shade) { var p = on(t, 30, rip + 40), z = Math.min(1.1, W / 2.2) * (0.4 + 4.8 * Math.pow(p, 1.9)); c.globalAlpha = 0.88 * on(t, 30, 130); put(c, shade, 8, t / 34 % 8, Math.sin(t / 90) * 0.05 * z, mix(m + 0.1, 0.2, p) + z * 0.12, z * 1.3, 0, 1); c.globalAlpha = 1; }
        }
        if (tear === 0) cape();
        else for (var q = 0; q < n; q++) {
          // a strip: the middle ones go first, up or down, the outer ones swing off to their side
          var f = (q + 0.5) / n * 2 - 1, d = f < 0 ? -1 : 1, g = Math.pow(on(t, rip + 50 + Math.abs(f) * 90, rip + 520 + Math.abs(f) * 160), 1.7), v2 = q % 2 ? 1 : -1; if (g === 1) continue;
          c.save(); c.translate(d * g * (Math.abs(f) * 2.2 + 1.1) * W, v2 * g * (1 - Math.abs(f) * 0.6) * (H * 2 + 2.6)); c.translate(f * W, m); c.rotate(d * v2 * g * 0.9); c.scale(1 + g * 0.7, 1 + g * 0.7); c.translate(-f * W, -m);
          c.beginPath(); for (j = 0; j <= N; j++) c.lineTo(side(q, j) + Math.sin(j * 0.5 + t / 60) * g * 0.16, top + j * tall / N); for (j = N; j >= 0; j--) c.lineTo(side(q + 1, j) + Math.sin(j * 0.5 + t / 60) * g * 0.16, top + j * tall / N); c.closePath(); c.save(); c.clip(); cape(); c.restore();
          // its torn edges, opening from the horns outwards, with threads
          [q, q + 1].forEach(function (e, s2) { if (e === 0 || e === n) return; var P = []; for (j = 0; j <= N; j++) if (Math.abs(j / N * 2 - 1) <= tear * 1.05) P.push([side(e, j) + Math.sin(j * 0.5 + t / 60) * g * 0.16, top + j * tall / N]); if (P.length < 2) return; limb(c, '#4d0512', P, 0.12); limb(c, '#ff9aa8', P, 0.055); if (g) P.forEach(function (o, j) { if (j % 2) limb(c, '#ff9aa8', [o, [o[0] + (s2 ? 1 : -1) * (0.1 + rnd(j + e * 9) * 0.2), o[1] + 0.09]], 0.025); }); }); c.restore();
        }
        for (i = 0; i < 26; i++) { var u = on(t, rip, rip + 380 + i * 9); if (!u || u === 1) continue; var a = i * 2.4, r = Math.pow(u, 0.85) * (W + 2.5) * (0.6 + rnd(i) * 0.5), b = 0.07 + rnd(i + 3) * 0.1 + u * 0.25; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r * 0.8); c.rotate(i + u * 9); poly(c, reds[i % 3], [[-b * 1.5, -b * 0.5], [-b * 0.2, -b * 0.9], [b * 1.6, -b * 0.3], [b * 0.5, b * 0.2], [b * 0.9, b * 0.8], [-b * 0.9, b * 0.6]]); c.restore(); }
        wake(c, t, W, H, m);
      });
      [180, 290, 390, 480, 560, rip, rip + 80].forEach(k.shake);
    },
    // the first herd in one solid color: an uneven bunch of horses gallops round a bend out of a low white moon and on past you, until the last one fills the screen; the back of the herd runs by and the logo is in the gap
    IND: function (k) {
      var land = 1800, shut = 1280, blue = '#002c5f', herd = [];
      // the middle one runs at the back; the ones in front pass you on both sides first
      herd.push({ x: 0, z: 0, ph: 0 }); times(24, function (i) { herd.push({ x: [-1.15, 2.1, -2.5, -1.6, 1.2, 3.4, -3.3, 1.7, -1.05, 2.8, -2][i % 11] * (0.95 + rnd(i) * 0.2), z: -4.7 + i * 0.2 + (rnd(i + 40) - 0.5) * 0.5, ph: rnd(i) * 6, look: [0, 1, -1, 0, -1, 1, 1][i % 7] }); });
      // one horse coming straight at you, 2.7 tall, its hooves at 0, 0. look: 0 straight at you, 1 to the side it runs on, -1 the other way
      function horse(c, x, y, s, ph, d, look) {
        var v = Math.sin(ph + 1) * 0.07;
        c.save(); c.translate(x, y - Math.abs(Math.sin(ph / 2)) * 0.2 * s); c.scale(d * s, s);
        [-1, 1].forEach(function (e) { var u = Math.max(0, Math.sin(ph + e + 2.6)); limb(c, blue, [[e * 0.18, -1], [e * 0.32, -0.64 - u * 0.1], [e * 0.28, -0.14 - u * 0.25]], 0.11); });
        // the front legs: one reaches down while the other folds up
        [-1, 1].forEach(function (e) { var u = ease((Math.sin(ph + (e > 0 ? 0 : 3.14)) + 1) / 2), kx = e * (0.22 + 0.1 * u), ky = -0.52 - 0.32 * u, hx = e * (0.2 - 0.02 * u), hy = -0.1 - 0.38 * u; limb(c, blue, [[e * 0.2, -1], [kx, ky]], 0.18); limb(c, blue, [[kx, ky], [hx, hy]], 0.1); poly(c, blue, [[hx - 0.06, hy - 0.02], [hx + 0.06, hy - 0.02], [hx + 0.09, hy + 0.11], [hx - 0.09, hy + 0.11]]); });
        path(c, blue, 'M-.34 -1.3C-.42 -1 -.32 -.66 0 -.64C.32 -.66 .42 -1 .34 -1.3Z');
        c.translate(0, Math.sin(ph) * 0.06);
        c.translate(0, 0.24); // the neck, then the long head in front of it: ears up, wide at the eyes, narrow at the nose
        path(c, blue, 'M-.37 -1.05C-.38 -1.36 -.3 -1.52 -.2 -1.72L-.1 -2.2L.1 -2.2L.2 -1.72C.3 -1.52 .38 -1.36 .37 -1.05Z');
        if (look) { c.translate(0, -1.9); c.rotate(Math.sin(ph) * 0.08); c.translate(0, 1.9); if (look < 0) c.scale(-1, 1); // the head from the side: ears, forehead, long nose, jaw, and the mane down the back of the neck
          path(c, blue, 'M-.16 -2.9L-.02 -2.68C.12 -2.72 .22 -2.62 .32 -2.48L.76 -2.04C.88 -1.92 .86 -1.76 .74 -1.74C.62 -1.7 .54 -1.76 .46 -1.84C.36 -1.9 .28 -1.92 .22 -1.86C.24 -1.66 .3 -1.5 .36 -1.3L-.3 -1.3C-.34 -1.7 -.34 -2.2 -.24 -2.56Z'); path(c, blue, 'M-.02 -2.66L.08 -2.92L.16 -2.62Z');
          c.fillStyle = blue; c.beginPath(); c.moveTo(-0.08, -2.74); [[-0.46, -2.72 + v], [-0.28, -2.46], [-0.62, -2.34 - v], [-0.32, -2.1], [-0.64, -1.94 + v], [-0.32, -1.72], [-0.54, -1.52 - v], [-0.28, -1.36]].forEach(function (p, i) { if (i % 2) c.lineTo(p[0], p[1]); else c.quadraticCurveTo(p[0] + 0.24, p[1] - 0.06, p[0], p[1]); }); c.lineTo(0, -1.3); c.fill(); c.restore(); return; }
        path(c, blue, 'M0 -2.72C.13 -2.72 .22 -2.62 .23 -2.46C.23 -2.2 .12 -2 .11 -1.8C.17 -1.72 .17 -1.5 0 -1.5C-.17 -1.5 -.17 -1.72 -.11 -1.8C-.12 -2 -.23 -2.2 -.23 -2.46C-.22 -2.62 -.13 -2.72 0 -2.72Z');
        path(c, blue, 'M-.19 -2.58C-.23 -2.72 -.2 -2.84 -.15 -2.93C-.08 -2.86 -.04 -2.76 -.04 -2.66ZM.19 -2.58C.23 -2.72 .2 -2.84 .15 -2.93C.08 -2.86 .04 -2.76 .04 -2.66Z');
        // its mane blows out to one side, so the long face stays clear on the other
        c.fillStyle = blue; c.beginPath(); c.moveTo(0, -2.7); [[-0.42, -2.78 + v], [-0.27, -2.54], [-0.54, -2.5 - v], [-0.3, -2.26], [-0.56, -2.16 + v], [-0.28, -1.96], [-0.5, -1.82 - v], [-0.26, -1.64]].forEach(function (p, i) { if (i % 2) c.lineTo(p[0], p[1]); else c.quadraticCurveTo(p[0] + 0.24, p[1] - 0.06, p[0], p[1]); }); c.lineTo(0, -1.5); c.fill();
        c.restore();
      }
      reveal(k, shut, land + 40, '#fff,#dfeafa 35%,#6ea3e6 75%,#0a4a9c', 0.86, 460, { at: shut + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, q, x, y, hy = m + H * 0.06, f = 1.5, near = 0.26 + 9.4 * Math.pow(1 - on(t, 0, shut), 1.2), gone = Math.pow(on(t, shut + 20, land), 1.2), s = H / 2.1, side = Math.min(0.62, W * 0.4);
        if (t < shut) {
          sky(c, W, H, m, ['#3f86d8', '#9cc8f7', '#e9f2fd', '#c9def7', '#8fb9ea']); dot(c, '#fff', side, hy - 0.5, Math.min(1.3, W * 0.8));
          for (i = 0; i < 9; i++) { x = (i - 4) * W * 0.27; poly(c, '#8fb9ea', [[x - 0.9, hy + 0.05], [x + (rnd(i) - 0.5) * 0.5, hy - 0.3 - rnd(i + 4) * 0.4], [x + 0.9, hy + 0.05]]); }
          c.fillStyle = '#b9d5f5'; c.fillRect(-W - 0.3, hy, W * 2 + 0.6, H * 2);
          for (i = 0; i < 22; i++) { q = f / (0.35 + (i * 0.45 + near * 1.6) % 9.9); c.fillStyle = '#a5c7ef'; c.fillRect(-W - 0.3, hy + 0.95 * q, W * 2 + 0.6, 0.08 * q); }
          herd.map(function (h) { return { h: h, z: h.z + near }; }).filter(function (o) { return o.z > 0.24; }).sort(function (a, b) { return b.z - a.z; }).forEach(function (o, n) {
            q = f / o.z; x = o.h.x * q + side * ease(on(o.z, 0.6, 5)); y = hy + 0.95 * q; if (Math.abs(x) > W + q) return;
            // dust between the rows keeps every horse apart from the ones behind it
            for (i = 0; i < 7; i++) dot(c, i % 2 ? '#f3f8ff' : '#d5e6fa', x + (i / 6 - 0.5) * q * 1.5, y - rnd(i + n) * 0.3 * q, q * (0.15 + 0.13 * rnd(i * 7 + n + Math.floor(t / 90))));
            horse(c, x, y, q * 0.8, t / 60 + o.h.ph, x < -0.01 ? -1 : 1, o.h.look);
          });
          c.globalAlpha = on(t, shut - 60, shut - 10); full(c, W, H, m, blue); c.globalAlpha = 1;
        } else [-1, 1].forEach(function (d) {
          // the back of the herd runs by on both sides of you
          var go = d > 0 ? Math.pow(on(t, shut + 20, land - 110), 1.2) : gone; x = d * (go * (W + 1.5 * s) - 0.35 * s); q = s * (1 + gone * 0.5); c.fillStyle = blue; c.fillRect(d > 0 ? x + 0.35 * q : x - 0.35 * q - W * 2 - 5, m - H - 0.5, W * 2 + 5, H * 2 + 1);
          for (i = 0; i < 6; i++) horse(c, x + d * (0.1 + rnd(i + d * 5 + 9) * 0.55) * q, m - H + (i + (d > 0 ? 1.1 : 0.65)) * 0.86 * q, q * 0.8, t / 60 + i * 2 + d, d, [0, 1, -1][(i + (d > 0 ? 0 : 2)) % 3]);
        });
        wake(c, t, W, H, m);
      });
      [420, 640, 820, 970, 1100, 1210].forEach(k.shake);
    },
    // yellow eyes open in a dark jungle and shadow jaguars bolt across the moon; the biggest one drags its spots over the whole screen, and another runs back and takes them off the logo
    JAX: function (k) {
      var land = 1700, from = 620, past = 1000, back = 1160, cat = img('toonjaguar'), shade, ink = '#00161a', eyes = [[-0.8, -0.6, 1], [0.76, -0.66, 0.9], [0.86, 0.3, 1.2], [-0.62, 0.62, 1.1], [0.3, 0.72, 0.9], [-0.9, 0.12, 0.8]], spots = [];
      for (var i = -7; i < 8; i++) for (var j = -7; j < 8; j++) spots.push([(i + (j % 2 ? 0.5 : 0)) * 0.86 + (rnd(i * 13 + j + 90) - 0.5) * 0.26, j * 0.7 + (rnd(i + j * 17 + 200) - 0.5) * 0.22, 0.29 + rnd(i * 3 + j + 50) * 0.09, i * 7 + j * 3 + 100]);
      reveal(k, back - 60, land + 40, '#fff,#d8f3f2 32%,#3fa9ae 72%,#006778', 0.86, 460, { at: back + 120 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, p, x, y, s = Math.min(1, W / 2.5), w = 3.9 * s, lead = mix(-W - w * 0.6, W + w * 0.9, on(t, from, past)), home = mix(W + w * 0.7, -W - w * 1.5, on(t, back, land)), r = 1.4 * Math.min(1, W / 1.7); shade = shade || flat(cat, ink);
        if (t < back) {
          sky(c, W, H, m, ['#003a42', '#00808c', '#3fc0bd']); dot(c, 'rgba(255,240,190,.2)', 0, 0, r * 1.22); dot(c, '#fff3cf', 0, 0, r);
          // jungle: three layers of big leaves from the top and the bottom
          [['#00616b', 0.95, 11, 3], ['#003f48', 0.75, 9, 21], [ink, 0.6, 8, 47]].forEach(function (l, n) {
            for (i = 0; i < l[2] * 2; i++) { var top = i % 2, X = -W + (i / (l[2] * 2 - 1)) * W * 2, a = (top ? 3.14 : 0) + (rnd(i + l[3]) - 0.5) * 1.1 + Math.sin(t / 400 + i) * 0.04, h = l[1] * H * (0.5 + rnd(i + l[3] + 9) * 0.5); c.save(); c.translate(X, top ? m - H - 0.1 - n * 0.1 : m + H + 0.1 + n * 0.1); c.rotate(a); c.scale(h * 0.62, h); path(c, l[0], 'M0 0C-.34 -.3 -.3 -.75 0 -1C.3 -.75 .34 -.3 0 0Z'); c.restore(); }
            // between the layers they run past the moon, each one nearer than the last
            [[150, 520, 1.5, 0.1], [240, 640, 1.8, 0.2], [330, 700, 2.6, 0.34]].forEach(function (q, e) { if (e !== n) return; p = on(t, q[0], q[1]); var d = e === 1 ? 1 : -1; if (shade && p && p < 1) put(c, shade, 8, (t / 40 + q[0]) % 8, d * mix(-W - q[2] * 0.6, W + q[2] * 0.6, p), H * q[3], q[2] * s, 0, 1, d > 0); });
          });
          // the eyes: slits that slant down to the middle, sharp at both ends
          eyes.forEach(function (e, n) { p = out(on(t, 40 + n * 50, 150 + n * 50)); if (!p) return; var r = 0.2 * e[2] * s; x = e[0] * W; y = m + e[1] * H; dot(c, ink, x, y + r * 0.2, r * 2.7, r * 2.2 * p); [-1, 1].forEach(function (d) { dot(c, ink, x + d * r * 1.9, y - r * 1.55 * p, r * 0.5, r * 0.5 * p); c.save(); c.translate(x + d * r * 1.25, y); c.scale(d * r, r * p); path(c, '#ffd23f', 'M-1 .42L1.1 -.62C1.02 .1 .5 .62 -.1 .6C-.5 .6 -.8 .52 -1 .42Z'); path(c, ink, 'M.16 -.16L.34 -.25C.4 .1 .34 .4 .24 .58C.12 .4 .1 .1 .16 -.16Z'); c.restore(); }); });
        }
        // the coat: it grows out behind the one that runs to the right, and shrinks away behind the one that runs back
        if (t > from) {
          var grow = spots.map(function (q) { return t < back ? out(on(lead - w * 0.1 - q[0] - Math.abs(q[1]) * 0.35, 0, 1.7)) : 1 - ease(on(q[0] - home - w * 0.05 - Math.abs(q[1]) * 0.35, 0, 1.9)); });
          function each(col, fn) { c.fillStyle = col; c.beginPath(); spots.forEach(function (q, n) { if (grow[n] && Math.abs(q[0]) < W + 0.9 && Math.abs(q[1] - m) < H + 0.9) fn(q, grow[n]); }); c.fill(); }
          function spot(x, y, a, b, turn) { c.moveTo(x + Math.cos(turn) * a, y + Math.sin(turn) * a); c.ellipse(x, y, Math.max(0.001, a), Math.max(0.001, b), turn, 0, 6.2832); }
          each('#f2a71b', function (q, u) { spot(q[0], q[1], u * 0.72, u * 0.66, 0); });
          each('#cf7d10', function (q, u) { spot(q[0], q[1], u * q[2] * 0.8, u * q[2] * 0.72, rnd(q[3]) * 3); });
          // each rosette: four or five uneven black patches in a broken ring, and a dot in some
          each('#1a1206', function (q, u) { var n = 4 + (rnd(q[3] + 1) > 0.5 ? 1 : 0), z = q[2] * u; for (var e = 0; e < n; e++) { var a = rnd(q[3]) * 6 + e * 6.2832 / n + (rnd(q[3] + e) - 0.5) * 0.35; spot(q[0] + Math.cos(a) * z * 0.92, q[1] + Math.sin(a) * z * 0.84, z * (0.42 + rnd(q[3] + e * 3) * 0.16), z * (0.22 + rnd(q[3] + e * 5) * 0.1), a + 1.571); } if (rnd(q[3] + 7) > 0.45) spot(q[0] + z * 0.1, q[1], z * 0.15, z * 0.12, 0); });
          if (t < past) put(c, cat, 8, t / 42 % 8, lead, m * 0.3 + 0.05, w, 0, 1, true); else if (t > back) put(c, cat, 8, t / 42 % 8, home, m * 0.3 + 0.05, w, 0, 1);
        }
        wake(c, t, W, H, m);
      });
      [400, 740, 880, 1290, 1440].forEach(k.shake);
    },
    // a cartoon twister in ribbons of red and gold spins down out of the clouds, zips right and left across a Kansas sunset, then comes at you until it is wider than the screen; there every ribbon of it parts in the middle, the same on both sides
    KC: function (k) {
      var land = 2060, all = 1540, ink = '#1a0509', reds = ['#e31837', '#b3102a', '#ffb81c', '#c91530', '#8f0c20'];
      reveal(k, all, land + 40, '#fff,#fde3e6 32%,#ef6076 72%,#c8102e', 0.86, 460, { at: all + 120 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, v, x, y, w, gy = m + H * 0.72, near = Math.pow(ease(on(t, 880, all - 40)), 1.5), form = ease(on(t, 20, 380)), s0 = Math.min(1, W / 2.2), s = s0 * 0.9 + near * Math.max(5.5 * s0, W * 2.6), h = Math.max(3.1 * s, H * 1.8), cx = zip(t), base = mix(gy, m + H + h * 0.46, near), n = 26, split = t > all;
        function zip(t) { return W * (0.62 * ease(on(t, 380, 570)) - 1.24 * ease(on(t, 590, 810)) + 0.62 * ease(on(t, 830, 1020))); }
        if (!split) {
          sky(c, W, H, m, ['#4a0a18', '#c8323c', '#ffb14a']); dot(c, '#ffe2a0', -W * 0.45, gy - 0.35, 0.75);
          [0, 1, 2].forEach(function (r) { for (i = 0; i < 8; i++) dot(c, ['#2a0710', '#3d0a17', '#5c0f20'][2 - r], (i / 7 * 2 - 1) * (W + 0.3) + Math.sin(t / 500 + i + r) * 0.1, m - H + 0.75 - r * 0.33 - 0.1, 0.62 + rnd(i + r * 9) * 0.25); });
          c.fillStyle = ink; c.fillRect(-W - 0.3, gy, W * 2 + 0.6, H * 2); for (i = 0; i < 40; i++) { x = (i / 39 * 2 - 1) * W; limb(c, ink, [[x, gy + 0.05], [x + 0.06 + 0.05 * Math.sin(t / 70 + i), gy - 0.16 - rnd(i) * 0.12]], 0.035); }
        }
        // the ribbons, from the tip up; the top trails behind the tip. Up close they stop swaying, so that both sides are the same
        for (i = 0; i < n; i++) { v = i / (n - 1); w = (0.1 + 1.45 * Math.pow(v, 1.5)) * s * mix(0.25, 1, form); x = zip(t - v * 70) + (Math.sin(v * 4.2 - t / 85) * 0.16 * (1.2 - v * 0.6) + v * 0.25) * s * Math.pow(1 - near, 1.5); y = base - h * (1 - (1 - v) * form); var ry = h / n * 1.25 + w * 0.13; if (split) {
            // the same ribbon in two halves with pointed ends, running off to the sides; the ones in the middle of the screen go first
            if (Math.abs(y - m) > H + ry + 0.1) continue; var late = Math.abs(y) / H * 90, g = Math.pow(on(t, all + late, land - 100 + late), 1.7), o = g * (W + 2.4); if (g === 1) continue;
            [-1, 1].forEach(function (e) { [[ink, 0.06], [reds[i % 5], 0]].forEach(function (l) { var A = [], B = []; for (j = 0; j <= 18; j++) { v = j / 18 * Math.min(w, W + 0.8); var q = Math.sqrt(Math.max(0, 1 - v * v / w / w)) * mix(1, Math.min(1, v / 1.9), Math.min(1, g * 25)); A.push([e * (v + o - (g ? 0 : 0.02)), y - (ry + l[1]) * q]); B.unshift([e * (v + o - (g ? 0 : 0.02)), y + (ry + l[1]) * q]); } poly(c, l[0], A.concat(B)); }); }); continue;
          }
          dot(c, ink, x, y, w + 0.045, ry + 0.045); dot(c, reds[i % 5], x, y, w, ry); c.strokeStyle = 'rgba(255,240,220,.65)'; c.lineWidth = 0.035 * Math.sqrt(s); c.lineCap = 'round'; var a = t / 60 + i * 1.9; if (Math.sin(a) > -0.3) { c.beginPath(); c.ellipse(x, y, w * 0.86, ry * 0.62, 0, 0.5 + a % 1.4, 1.1 + a % 1.4); c.stroke(); } }
        if (!split) {
          var dust = on(t, 300, 420) * (1 - on(near, 0.25, 0.7)); for (i = 0; i < 12; i++) dot(c, i % 2 ? '#7a3a22' : '#a65a30', cx + Math.sin(t / 90 + i * 2) * (0.5 + rnd(i) * 0.4) * s, base + 0.02 - rnd(i + 5) * 0.2 * s, (0.13 + rnd(i) * 0.12) * s * dust);
          // what it has picked up goes round it: a house, a cow, arrowheads and planks
          for (i = 0; i < 9; i++) { a = t / 170 + i * 0.7; v = 0.2 + (i * 0.37 % 1) * 0.7; w = (0.5 + 1.35 * v) * s; if (Math.sin(a) < -0.15) continue; c.save(); c.translate(cx + Math.cos(a) * w + v * 0.25 * s, base - v * h + Math.sin(a) * 0.2 * s); c.rotate(t / 200 + i); c.scale(s * 0.75 * dust, s * 0.75 * dust); if (i === 0) { poly(c, ink, [[-0.28, -0.1], [0, -0.38], [0.28, -0.1], [0.22, -0.1], [0.22, 0.25], [-0.22, 0.25], [-0.22, -0.1]]); poly(c, '#ffb81c', [[-0.06, 0], [0.06, 0], [0.06, 0.12], [-0.06, 0.12]]); } else if (i === 4) { path(c, ink, 'M-.4 -.16L.28 -.18L.34 -.3L.4 -.2L.56 -.14L.54 .02L.36 .02L.3 .12L.28 .38L.2 .38L.18 .16L-.22 .16L-.24 .38L-.32 .38L-.36 .06L-.46 .2L-.44 -.08Z'); } else if (i % 2) poly(c, ink, [[0.34, 0], [-0.1, -0.2], [-0.04, -0.09], [-0.3, -0.13], [-0.22, 0], [-0.3, 0.13], [-0.04, 0.09], [-0.1, 0.2]]); else poly(c, ink, [[-0.34, -0.05], [0.34, -0.07], [0.32, 0.06], [-0.32, 0.05]]); c.restore(); }
        }
        c.globalAlpha = 1; wake(c, t, W, H, m);
      });
      [400, 600, 840, 1180, 1340, 1460, all + 40].forEach(k.shake);
    },
    // two shadow rams with huge golden horns charge in and clash, back off and clash again harder; the screen splits down the middle and each takes its half away with it
    LA: function (k) {
      var land = 1560, first = 330, hit = 760, split = 880, navy = '#00133b', gold = '#ffd100', horn = [];
      times(40, function (i, t) { var a = -0.62 - t * 5.7, r = 0.86 - 0.56 * t, w = 0.32 * Math.pow(1 - t, 0.75) * (0.5 + 0.5 * ease(on(t, 0, 0.16))) + 0.015; horn.push([-0.62 + Math.cos(a) * r, 0 + Math.sin(a) * r * 1.02, Math.cos(a), Math.sin(a), w]); });
      // a ram facing right as one dark shape, its forehead at 0, 0. bow tips its head down
      function ram(c, bow) {
        c.save(); c.translate(-0.35, 0.4); path(c, navy, 'M-.2 -.75C-1.2 -1.35 -2.6 -1.45 -7 -1.35L-7 6L-1.9 6C-1.6 3.2 -1 1.9 -.2 .72Z'); c.rotate(bow);
        path(c, navy, 'M-.66 -.4C-.4 -.92 .2 -.86 .46 -.48L1.06 .4C1.18 .6 1.12 .84 .9 .87C.7 .9 .58 .74 .42 .62C.2 .6 0 .74 -.2 1L-.8 .9Z'); path(c, '#fff', 'M.24 -.12L.62 .1C.52 .24 .32 .18 .24 -.12Z');
        [[navy, 0.09], [gold, 0]].forEach(function (l) { var A = [], B = []; horn.forEach(function (h) { A.push([h[0] + h[2] * (h[4] + l[1]), h[1] + h[3] * (h[4] + l[1])]); B.unshift([h[0] - h[2] * (h[4] + l[1]), h[1] - h[3] * (h[4] + l[1])]); }); poly(c, l[0], A.concat(B)); });
        // ridges, and the wool of the forehead over the root of the horn, so that it grows out of the head
        horn.forEach(function (h, i) { if (i % 4 === 2 && i < 34) limb(c, '#c99a00', [[h[0] + h[2] * h[4] * 0.8, h[1] + h[3] * h[4] * 0.8], [h[0] - h[2] * h[4] * 0.8, h[1] - h[3] * h[4] * 0.8]], 0.045); });
        [[0.02, -0.78, 0.13], [0.16, -0.66, 0.19], [0.27, -0.48, 0.2], [0.24, -0.3, 0.17], [0.08, -0.26, 0.14]].forEach(function (q) { dot(c, navy, q[0], q[1], q[2]); });
        c.restore();
      }
      reveal(k, hit - 20, land + 40, '#fff,#fff6cf 30%,#6f9bf0 72%,#003594', 0.86, 460, { at: split });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.1, W * 0.5) * mix(1, 1.18, ease(on(t, hit, split))), g = Math.pow(on(t, split, land), 1.5), x, n = 18, zig = [], cy = m * 0.4 + 0.1, meet = 0.3 * s, far = Math.max(0.62 * W, 1.15 * s);
        // straight in at full speed, thrown back, and in again; their heads stay locked together, shaking, until the screen gives way
        x = t < first ? mix(W + 1.9, meet, Math.pow(on(t, 0, first), 1.15)) : t < 600 ? mix(meet, far, out(on(t, first + 30, 600))) : mix(far, meet, Math.pow(on(t, 600, hit), 2));
        for (i = 0; i <= n; i++) zig.push([(i % 2 ? 0.3 : -0.3) * (0.7 + rnd(i) * 0.6), m - H - 0.4 + i * (H * 2 + 0.8) / n]);
        [-1, 1].forEach(function (d) {
          c.save(); c.translate(d * g * (W + 1.6), 0); c.rotate(d * g * 0.12);
          c.beginPath(); c.moveTo(d * (W + 1), m - H - 0.8); zig.forEach(function (q) { c.lineTo(t < hit ? 0 : q[0] * on(t, hit, hit + 60), q[1]); }); c.lineTo(d * (W + 1), m + H + 0.8); c.closePath(); c.save(); c.clip(); full(c, W + 1, H + 1, m, '#2f6fe4'); dot(c, '#5b93f5', 0, cy, Math.min(1.9, W * 1.1)); c.restore();
          c.save(); c.translate(d * (x + (t > hit && t < split ? Math.abs(Math.sin(t / 16)) * 0.05 : 0)), cy + (t < hit ? Math.sin(t / 55) * 0.05 : 0)); c.scale(-d * s, s); ram(c, (t < first ? mix(0.3, 0.72, on(t, 120, first - 40)) : 0.72 - Math.sin(on(t, first + 30, hit - 30) * 3.14) * 0.6) - g * 0.6); c.restore(); c.restore();
        });
        // the crashes
        [first, hit].forEach(function (h) { var p = on(t, h - 10, h + 170), P = []; if (!p || p === 1) return; for (i = 0; i < 20; i++) { var r = (0.4 + out(p) * (h === hit ? 1.9 : 1.2)) * (i % 2 ? 1 : 0.55) * (1 - p * p); P.push([Math.cos(i * 0.3142) * r, cy + Math.sin(i * 0.3142) * r]); } poly(c, '#fff', P); for (i = 0; i < 14; i++) { var a = i * 0.449 + 0.2, d = out(p) * (1.3 + rnd(i) * 1.6); limb(c, gold, [[Math.cos(a) * d, cy + Math.sin(a) * d], [Math.cos(a) * (d + 0.3 * (1 - p)), cy + Math.sin(a) * (d + 0.3 * (1 - p))]], 0.08); } });
        wake(c, t, W, H, m);
      });
      k.shake(first); k.shake(hit); k.shake(hit + 80); k.shake(split);
    },
    // a dead black room: a giant plug swings in from one side and a socket from the other, the plug pulls back and jams home, and lightning bursts out of it, bolt after bolt, until it is all over the screen and tears open on the logo
    LAC: function (k) {
      var land = 1760, jam = 640, lit = 1300, gold = '#ffc20e', blue = '#0080c6', ink = '#02101f';
      reveal(k, jam, land + 40, '#fff,#e3f4fd 32%,#55b8ea 72%,#0080c6', 0.86, 460, { at: lit + 40 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.15, W / 2.3), g = Math.pow(on(t, lit, land - 20), 1.55), D = Math.hypot(W, H + Math.abs(m)) + 0.8, inn = out(on(t, 20, 300)), pull = Math.sin(on(t, 330, 560) * 1.571), gap = t < 560 ? mix(W + 2.6, 0.55 * s, inn) + pull * 0.55 * s : mix(1.1 * s, 0, Math.pow(on(t, 560, jam), 1.8)), live = on(t, jam, jam + 200), storm = on(t, jam, lit), sag = Math.sin(t / 260) * 0.12, buzz = t > jam ? Math.sin(t / 9) * 0.014 : 0;
        full(c, W, H, m, '#04182e'); if (storm) { dot(c, 'rgba(0,128,198,.45)', 0, 0, storm * D * 1.25); dot(c, 'rgba(85,184,234,.5)', 0, 0, Math.pow(storm, 1.6) * D); }
        // the cords: thick, sagging, off both sides; the current runs along them
        [-1, 1].forEach(function (d) {
          var x = d * (gap + 1.28 * s), P = []; for (i = 0; i <= 18; i++) { var v = i / 18; P.push([x + d * v * (W + 1.2), Math.sin(v * 5) * 0.55 * s * (1 - pull * 0.4) + sag * Math.sin(v * 3.14) + buzz]); }
          limb(c, ink, P, 0.36 * s); limb(c, blue, P, 0.24 * s); if (live) { var q = P.slice(0, 2 + Math.floor(live * 17)); limb(c, gold, q, 0.2 * s); limb(c, '#fff6cf', q.map(function (e, i) { return [e[0], e[1] + (i % 2 ? 0.06 : -0.06) * Math.sin(t / 25 + i)]; }), 0.07 * s); }
        });
        // the plug on the left, the socket on the right
        c.save(); c.translate(-gap + buzz, buzz); c.scale(s, s); [-0.24, 0.24].forEach(function (y) { [[ink, 0.05], [t > jam ? gold : '#c9d6e2', 0]].forEach(function (l) { c.fillStyle = l[0]; c.fillRect(-0.12, y - 0.075 - l[1], 0.5 + l[1], 0.15 + l[1] * 2); }); });
        [[ink, 0.07], [t > jam ? '#ffd64a' : blue, 0]].forEach(function (l) { c.fillStyle = l[0]; c.strokeStyle = l[0]; c.lineWidth = l[1] * 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-0.04, -0.56); c.lineTo(-0.5, -0.56); c.bezierCurveTo(-0.9, -0.56, -1, -0.24, -1.36, -0.2); c.lineTo(-1.36, 0.2); c.bezierCurveTo(-1, 0.24, -0.9, 0.56, -0.5, 0.56); c.lineTo(-0.04, 0.56); c.closePath(); c.fill(); if (l[1]) c.stroke(); });
        path(c, t > jam ? '#fff' : gold, 'M-.3 -.34L-.62 .06L-.46 .06L-.56 .36L-.2 -.06L-.38 -.06Z'); c.restore();
        c.save(); c.translate(gap + buzz, buzz); c.scale(s, s); [[ink, 0.07], [t > jam ? '#ffd64a' : '#e8f1f8', 0]].forEach(function (l) { c.fillStyle = l[0]; c.strokeStyle = l[0]; c.lineWidth = l[1] * 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0.04, -0.66); c.lineTo(0.7, -0.66); c.bezierCurveTo(1, -0.62, 1.04, -0.24, 1.36, -0.2); c.lineTo(1.36, 0.2); c.bezierCurveTo(1.04, 0.24, 1, 0.62, 0.7, 0.66); c.lineTo(0.04, 0.66); c.closePath(); c.fill(); if (l[1]) c.stroke(); }); [-0.24, 0.24].forEach(function (y) { c.fillStyle = ink; c.fillRect(0.04, y - 0.1, 0.44, 0.2); }); limb(c, 'rgba(2,16,31,.25)', [[0.66, -0.5], [0.66, 0.5]], 0.06); c.restore();
        // the storm: a new bolt every 20 ms, out of where they met and to the edge of the screen, each with forks; every one jumps to a new shape now and then
        if (t > jam) for (i = 0; i < 30; i++) {
          var at = jam + i * 20, u = on(t, at, at + 110); if (!u) break; var a = i * 2.4 + 0.3, far = (i < 5 ? 1.7 * s : D + 0.6) * u, jag = i * 31 + Math.floor((t + i * 37) / 100) * 7, fat = (0.7 + rnd(i) * 0.6) * (0.8 + storm * 0.9) * s, B = times2(9, function (j, v) { var r = (0.25 + v * 0.75) * far, o = j && j < 8 ? (rnd(jag + j) - 0.5) * Math.min(0.85, far * 0.3) * (0.4 + v) : 0; return [Math.cos(a) * r - Math.sin(a) * o, Math.sin(a) * r + Math.cos(a) * o]; });
          var forks = [3, 5, 6].map(function (j, n) { var e = a + (n % 2 ? 0.75 : -0.75), l = far * 0.16, p = B[j]; return [p, [p[0] + Math.cos(e) * l, p[1] + Math.sin(e) * l], [p[0] + Math.cos(e - 0.5) * l * 1.7, p[1] + Math.sin(e - 0.5) * l * 1.7], [p[0] + Math.cos(e) * l * 2.6, p[1] + Math.sin(e) * l * 2.6]]; });
          c.lineJoin = 'miter'; [[ink, 0.2], [i % 3 ? gold : '#fff', 0.11], [i % 3 ? '#fff6cf' : '#fff', 0.04]].forEach(function (l) { limb(c, l[0], B, l[1] * fat); forks.forEach(function (f) { limb(c, l[0], f, l[1] * fat * 0.6); }); });
        }
        // the light: a star with jagged points that opens over everything
        if (g) [[ink, 0.5], [gold, 0.34], ['#fff', 0.13], [0, 0]].forEach(function (l) { if (!l[0]) c.globalCompositeOperation = 'destination-out'; c.fillStyle = l[0] || '#000'; c.beginPath(); for (i = 0; i <= 28; i++) { var a = i * 0.2244 + g * 0.5, r = g * D * (i % 2 ? 1.75 : 1.08) + l[1] * Math.min(1, g * 5) * (i % 2 ? 1.5 : 1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.globalCompositeOperation = 'source-over'; });
        wake(c, t, W, H, m);
      });
      [jam, jam + 110, jam + 240, jam + 370, jam + 500, lit, lit + 90].forEach(k.shake);
    },
    // raiders leap in fast from every angle, and every slash cuts another piece off the black sail, until the last one splits what is left and the logo is all there is
    LV: function (k) {
      // each slash: when, the side of the sail it cuts off (an angle), how far out (0 is the middle), and which way the raider goes
      var land = 1600, cuts = [[170, -0.75, 0.62, 1], [310, 2.45, 0.6, -1], [440, 3.75, 0.56, 1], [550, 0.7, 0.55, -1], [660, -1.45, 0.42, 1], [760, 1.75, 0.4, -1], [860, 0.1, 0.36, 1], [960, 3.05, 0.34, -1], [1090, -0.95, 0, 1]];
      function sail(c, W, H, m, t) {
        full(c, W + 1, H + 1, m, '#0b0c0e');
        for (var i = -5; i <= 5; i++) { var x = i * 0.95, b = Math.sin(t / 240 + i * 0.7) * 0.16; c.strokeStyle = i % 2 ? '#24272b' : '#33373c'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x, m - H - 1); c.quadraticCurveTo(x + b + i * 0.12, m, x, m + H + 1); c.stroke(); }
        [-0.55, 0.55].forEach(function (y) { c.setLineDash([0.12, 0.1]); c.strokeStyle = '#4a4f55'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-W - 1, m + y * H); c.quadraticCurveTo(0, m + y * H + 0.25 + Math.sin(t / 240) * 0.1, W + 1, m + y * H); c.stroke(); }); c.setLineDash([]);
      }
      // one raider leaping to the right, one fist up at 0, 0. a turns the sword arm
      function raider(c, a) {
        [['#000', 0.09], ['#c3c9cd', 0]].forEach(function (l) {
          var e = l[1], C = l[0];
          limb(c, C, [[0, -0.05], [0.04, 0.42]], 0.12 + e); limb(c, C, [[-0.02, 0.5], [-0.14, 0.92]], 0.26 + e); // arm, body
          limb(c, C, [[-0.1, 0.95], [0.24, 1.1], [0.1, 1.45]], 0.13 + e); limb(c, C, [[-0.16, 0.95], [-0.34, 1.28], [-0.68, 1.36]], 0.13 + e); // legs
          c.lineWidth = e; c.lineJoin = 'round'; c.strokeStyle = C; path(c, C, 'M-.1 .46C-.4 .7 -.62 .8 -.95 .78C-.75 .95 -.8 1 -.92 1.1C-.6 1.12 -.3 1.08 .02 .98Z'); // coat
          dot(c, C, 0.16, 0.26, 0.13 + e / 2); path(c, C, e ? 'M-.18 .24C-.08 -.02 .1 -.06 .2 .02C.32 .06 .42 .14 .48 .22C.3 .24 0 .3 -.18 .24Z' : 'M-.13 .2C-.05 .03 .1 0 .2 .06C.3 .1 .36 .14 .42 .19C.28 .19 0 .24 -.13 .2Z');
          c.save(); c.translate(0.02, 0.5); c.rotate(a); limb(c, C, [[0, 0], [0.42, 0]], 0.11 + e); c.translate(0.45, 0); if (e) limb(c, C, [[0, -0.12], [0, 0.12]], 0.1); path(c, e ? '#000' : '#fff', e ? 'M-.03 -.08C.5 -.1 .9 -.02 1.24 .24C.8 .16 .4 .14 -.03 .1Z' : 'M.02 -.04C.5 -.05 .82 .02 1.08 .15C.78 .1 .4 .08 .02 .05Z'); c.restore();
        });
        limb(c, '#000', [[0.1, 0.27], [0.27, 0.23]], 0.05); // eye patch
      }
      reveal(k, 200, land + 40, '#fff,#eef1f3 35%,#b9c0c5 75%,#8a9299', 0.86, 380, { at: 950 });
      film(k, land + 60, function (c, t, W, H, m) {
        var s = Math.max(0.9, Math.min(1.15, W / 2.4)), R = Math.hypot(W, H) + 0.5, left = [[-W - 0.4, m - H - 0.5], [W + 0.4, m - H - 0.5], [W + 0.4, m + H + 0.5], [-W - 0.4, m + H + 0.5]], off = [];
        function side(p, nx, ny, d, e) { var o = []; p.forEach(function (v, i) { var w = p[(i + 1) % p.length], a = e * (v[0] * nx + (v[1] - m) * ny - d), b = e * (w[0] * nx + (w[1] - m) * ny - d); if (a >= 0) o.push(v); if (a * b < 0) o.push([v[0] + (w[0] - v[0]) * a / (a - b), v[1] + (w[1] - v[1]) * a / (a - b)]); }); return o; }
        function piece(p) { c.beginPath(); p.forEach(function (v, i) { c[i ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.closePath(); c.save(); c.strokeStyle = '#8f979d'; c.lineWidth = 0.08; c.stroke(); c.clip(); sail(c, W, H, m, t); c.restore(); }
        cuts.forEach(function (q, n) {
          if (t < q[0]) return; var nx = Math.cos(q[1]), ny = Math.sin(q[1]), d = q[2] * (Math.abs(nx) * W + Math.abs(ny) * H);
          off.push([side(left, nx, ny, d, 1), nx, ny, t - q[0], n]); left = side(left, nx, ny, d, -1); if (n === cuts.length - 1) { off.push([left, -nx, -ny, t - q[0], n + 1]); left = []; }
        });
        if (left.length > 2) piece(left);
        // the pieces already cut off drop away
        off.forEach(function (o) {
          var p = o[0], x = 0, y = 0, u = o[3] / 460; if (p.length < 3 || u > 1.3) return; p.forEach(function (v) { x += v[0] / p.length; y += v[1] / p.length; });
          c.save(); c.translate(x + o[1] * u * 1.5, y + o[2] * u * 0.7 + u * u * (H * 1.7 + 1.2)); c.rotate((o[4] % 2 ? 1 : -1) * u * (0.5 + rnd(o[4]) * 0.7)); c.translate(-x, -y); piece(p); c.restore();
        });
        // a white flash of steel along the cut, then the raider who made it
        cuts.forEach(function (q) {
          var u = (t - q[0]) / 170, nx = Math.cos(q[1]), ny = Math.sin(q[1]), d = q[2] * (Math.abs(nx) * W + Math.abs(ny) * H), g = q[3] * (-ny > 0 ? 1 : -1), dx = -ny * g, dy = nx * g, p = on(t, q[0] - 170, q[0] + 210), z, x, y, f;
          if (u > -0.4 && u < 1) { c.save(); c.translate(nx * d, m + ny * d); c.rotate(Math.atan2(dy, dx)); c.fillStyle = '#fff'; z = Math.min(1, (u + 0.4) / 0.5); x = mix(-R, R, on(u, 0.1, 1)); y = mix(-R, R, z); c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo((x + y) / 2, -0.11, y, 0); c.quadraticCurveTo((x + y) / 2, 0.11, x, 0); c.fill(); c.restore(); }
          if (!p || p === 1) return; f = dx < 0 ? -1 : 1; z = mix(-R - 1.2, R + 1.4, p); x = nx * d + dx * z; y = m + ny * d + dy * z - 0.62 * s;

          c.save(); c.translate(x, y); c.scale(f * s * 0.92, s * 0.92); c.rotate(Math.max(-0.7, Math.min(0.7, Math.atan2(dy, Math.abs(dx)) * 0.6)) - 0.25); raider(c, mix(-1.7, 0.8, ease(on(p, 0.25, 0.6)))); c.restore();
        });
        wake(c, t, W, H, m);
      });
      k.shake(1100);
    },
    // a pod of shadow dolphins leaps past a low sun, each in its own time and height, one the other way, and the splash of the last and biggest one covers the screen and runs down off the logo
    MIA: function (k) {
      var land = 1700, cover = 1190, fish = img('toondolphin'), shade, pod = [[30, 600, 1.1, 0.5, 0.3, 0, -0.15, 0.55], [150, 680, 1.45, 1.05, 0.32, 0, -0.75, 0.2], [330, 600, 1.25, 0.65, 0.34, 0, 0.1, 0.95], [430, 700, 1.9, 1.45, 0.42, 1, 0.85, -0.35], [640, 620, 1.7, 0.7, 0.44, 1, -0.95, -0.1], [740, 680, 3.3, 1.9, 0.5, 2, -0.95, 0.8]]; // when, for how long, how long the dolphin is, how high, where it meets the sea, behind which wave, from where to where
      reveal(k, cover, land + 40, '#fff,#d9f6f6 32%,#5cc8cc 72%,#008e97', 0.86, 480, { at: cover + 120 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1, W / 2.7), sea = m + H * 0.4, R = Math.min(1.55, W * 0.95), p;
        function waves(y, col, amp, len, speed, foam) { [0, 1].forEach(function (q) { if (q && !foam) return; c.fillStyle = q ? col : foam || col; c.beginPath(); c.moveTo(-W - 0.4, m + H + 0.6); for (i = 0; i <= 44; i++) { var X = -W - 0.4 + i * (W * 2 + 0.8) / 44; c.lineTo(X, y + (q ? 0.09 : 0) - amp * Math.pow(Math.abs(Math.sin(X * len + t / speed)), 1.4)); } c.lineTo(W + 0.4, m + H + 0.6); c.fill(); }); }
        shade = shade || flat(fish, '#04282e');
        function leap(q) {
          p = on(t, q[0], q[0] + q[1]); if (!p || p === 1) return; var base = m + H * q[4] + 0.5 * s, w = q[2] * s, d = q[7] > q[6] ? 1 : -1, wide = Math.min(W * 0.95, 2.4 * s), a = q[6] * wide;
            var x = mix(a, q[7] * wide, p), y = base - Math.sin(p * 3.1416) * (q[3] * s + H * 0.32), v = Math.cos(p * 3.1416) * 1.05;
            if (shade) put(c, shade, 5, Math.min(4, p * 5), x, y, w, d * -v, 1, d > 0);
            // drops
            for (i = 0; i < 7; i++) { var u = on(p, 0.02 + i * 0.02, 0.4 + i * 0.05); if (u && u < 1) dot(c, i % 2 ? '#fff' : '#bfeef0', a + d * (rnd(i) - 0.35) * 1.3 * u * s, base - 0.4 - Math.sin(u * 3.14) * (0.5 + rnd(i + 3) * 0.9) * s, 0.06 * s * (1 + rnd(i + 6))); }
        }
        if (t < cover) {
          sky(c, W, H, m, ['#fc4c02', '#ff8a3c', '#ffd08a']);
          var up = (1 - out(on(t, 0, 500))) * 1.2, sx = W * 0.36; dot(c, 'rgba(255,214,140,.35)', sx, up, R * 1.42); dot(c, '#ffb14a', sx, up, R * 1.14); dot(c, '#fff0c2', sx, up, R); [[-0.62, -0.62, 0.5], [0.72, -0.78, 0.36], [-0.2, -0.86, 0.3]].forEach(function (q) { [-0.7, 0, 0.75].forEach(function (e, j) { dot(c, 'rgba(255,240,205,.75)', q[0] * W + e * q[2] + t / 9000, m + q[1] * H - (j === 1 ? 0.06 : 0), q[2] * 0.75, q[2] * 0.2); }); });
          waves(sea, '#5cc8cc', 0.12, 2.1, 330); pod.forEach(function (q) { if (!q[5]) leap(q); }); waves(m + H * 0.52, '#1fa9b0', 0.16, 1.7, -290, '#c9f2f2'); pod.forEach(function (q) { if (q[5] === 1) leap(q); }); waves(m + H * 0.7, '#008e97', 0.2, 1.3, 260, '#c9f2f2'); pod.forEach(function (q) { if (q[5] === 2) leap(q); });
        }
        // the wave comes up over everything, then runs down
        if (t > 760) { var g = Math.pow(on(t, cover + 30, land), 1.35), rise = ease(on(t, 860, cover)); p = t < cover ? mix(m + H * 0.9, m - H - 0.6, rise) : mix(m - H - 0.6, m + H + 0.8, g); waves(p + 0.0, '#006a73', 0.3 + 0.2 * Math.sin(Math.max(rise * (t < cover), g) * 3.14), 1.15, -170, '#f2fdfd'); waves(p + 0.34, '#005058', 0.24, 1.5, 200, '#7fd8db'); waves(p + 0.75, '#003f48', 0.24, 1.2, -240, '#1fa9b0'); for (var b = 1; b < 9; b++) waves(p + 0.75 + b * 0.62, b % 2 ? '#005058' : '#003f48', 0.22, 1.1 + (b % 3) * 0.25, b % 2 ? 210 : -230, b % 2 ? '#1fa9b0' : '#0c7a82');
          for (i = 0; i < 26; i++) { var X = (rnd(i) * 2 - 1) * W; dot(c, i % 3 ? '#f2fdfd' : '#7fd8db', X, p - 0.15 - rnd(i + 9) * 0.6 * Math.abs(Math.sin(t / 130 + i)), 0.05 + rnd(i + 5) * 0.09); } }
        wake(c, t, W, H, m);
      });
      k.shake(cover - 60);
    },
    // a cartoon Gjallarhorn swings up and turns until its bell points straight at you, takes a breath and blows, and rings of gold and purple roll out over the whole screen, the last one with the logo inside
    MIN: function (k) {
      var land = 1560, blow = 800, open = 1130, ink = '#1b0a33', gold = '#ffc62f', N = 84;
      // its middle line, u from 0 (the bell, at 0, 0) to 1 (the mouthpiece): how far behind the bell, how far down, and how thick
      function mid(u) { return [2.75 * u, 1.25 * Math.sqrt(Math.max(0, u)) * Math.sin(u * 2.5) - 1.5 * u * u * u, 0.075 + 0.62 * Math.pow(1 - u, 1.55)]; }
      // turn: 0 its side, 1.57 its bell faces you. fat: how much the bell swells
      function horn(c, turn, fat) {
        var S = [], i, cs = Math.cos(turn), sn = Math.sin(turn);
        for (i = N; i >= 0; i--) { var u = i / N, p = mid(u), q = mid(u + 0.01), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l * cs, dy = (q[1] - p[1]) / l, nz = Math.abs((q[0] - p[0]) / l * sn), z = 1 / (1 + p[0] * sn * 0.16), r = p[2] * (1 + fat * Math.pow(1 - u, 4)) * z; S.push([p[0] * cs * z, p[1] * z, Math.max(0.05, r * nz), r, Math.atan2(dy, dx), u]); }
        function pass(fn) { S.forEach(function (v) { var o = fn(v[5]); if (o) { var a = v[4], e = v[3] * (o[2] || 0); dot(c, o[0], v[0] + Math.sin(a) * e, v[1] - Math.cos(a) * e, Math.max(0.05, v[2] * o[1]) + (o[3] || 0), v[3] * o[1] + (o[3] || 0), a); } }); }
        // which color each stretch is
        function band(u) { return u < 0.07 ? 1 : u > 0.2 && u < 0.235 ? 1 : u >= 0.235 && u < 0.38 ? 2 : u >= 0.38 && u < 0.415 ? 1 : u > 0.62 && u < 0.68 ? 1 : u > 0.88 ? 1 : 0; }
        // the strap
        [[ink, 0.17], [gold, 0.08]].forEach(function (l) { c.strokeStyle = l[0]; c.lineWidth = l[1]; c.lineCap = 'round'; c.beginPath(); var a = S[Math.round(N * 0.68)], b = S[Math.round(N * 0.34)]; c.moveTo(a[0], a[1] + a[3] * 0.8); c.bezierCurveTo(a[0], a[1] + 1.1, b[0], b[1] + 1.3, b[0], b[1] + b[3] * 0.6); c.stroke(); });
        pass(function () { return [ink, 1, 0, 0.08]; });
        S.forEach(function (v) { var b = band(v[5]), cut = [0.07, 0.2, 0.235, 0.38, 0.415, 0.62, 0.68, 0.88].some(function (e) { return Math.abs(v[5] - e) < 0.0065; }), cols = cut ? [ink, ink, ink] : [['#e2c99a', '#f7ead0', '#fffaf0'], ['#e09a10', gold, '#ffe9a0'], ['#4f2683', '#7b45c4', '#a577e6']][b], a = v[4]; [[0, 1], [0.16, 0.82], [0.5, 0.22]].forEach(function (l, n) { var e = v[3] * l[0]; dot(c, cols[n], v[0] + Math.sin(a) * e, v[1] - Math.cos(a) * e, Math.max(0.045, v[2] * l[1]), v[3] * l[1], a); }); });
        // the bell's mouth
        var v = S[N], R = v[3], mz = v[2]; [[ink, 0.12], [gold, 0.05], ['#e09a10', -0.03], [ink, -0.08], ['#2c1052', -0.14], ['#4f2683', -0.3]].forEach(function (l, n) { dot(c, l[0], 0, n === 5 ? 0.06 * sn : 0, Math.max(0.02, mz * (R + l[1]) / R + (l[1] > 0 ? 0.05 : 0)), R + l[1], v[4]); });
      }
      reveal(k, open, land + 40, '#fff,#ece0fb 32%,#9a68d8 72%,#4f2683', 0.86, 420, { at: open + 60 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.15, W * 0.55), D = Math.hypot(W, H + Math.abs(m)) + 0.4, up = out(on(t, 50, 420)), face = ease(on(t, 330, 690)), puff = ease(on(t, 640, 760)) * (1 - ease(on(t, 760, 810))), go = on(t, blow, blow + 50), q, r, z;
        full(c, W, H, m, '#4f2683'); for (i = 0; i < 12; i++) { var a = i * 0.5236 + t / 3200; poly(c, '#5f3299', [[0, 0], [Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a + 0.26) * 12, Math.sin(a + 0.26) * 12]]); }
        z = s * mix(1, 1.75, face) * (1 - puff * 0.1) * (1 + go * 0.06 * (1 + Math.sin(t / 16)));
        c.save(); c.translate(mix(-1.25 * s, 0, face), mix(m - 0.35 * s, 0, face) + (1 - up) * (H + 2.2)); c.rotate((1 - up) * -0.5 + (1 - face) * -0.1 + go * Math.sin(t / 13) * 0.02); c.scale(z, z); horn(c, mix(0.42, 1.571, face), go * 0.12 - puff * 0.1); c.restore();
        // the rings: straight out of the bell, each one filled; the last is the way through
        for (i = 0; i < 7; i++) {
          q = on(t, blow + i * 55, blow + i * 55 + 430); if (!q) continue; r = 0.35 * z + Math.pow(q, 1.6) * (D + 0.5); c.beginPath();
          if (i === 6) { c.globalCompositeOperation = 'destination-out'; dot(c, '#000', 0, 0, r); c.globalCompositeOperation = 'source-over'; } else { dot(c, ink, 0, 0, r + 0.07); dot(c, [gold, '#7b45c4', '#fff3cf'][i % 3], 0, 0, r); }
        }
        wake(c, t, W, H, m);
      });
      [blow, blow + 110, blow + 220, blow + 330].forEach(k.shake);
    },
    // shadow minutemen march up over a hill against the stripes of a flag, raise their muskets and fire, and the smoke rolls over you and clears on the logo
    NE: function (k) {
      var land = 1740, aim = 640, fire = 800, shut = 1240, navy = '#04152c', puffs = [];
      times(64, function (i) { puffs.push({ a: rnd(i) * 6.28, r: Math.sqrt((i + 0.5) / 64), z: rnd(i + 80) }); });
      // a minuteman, 1.75 tall, his feet at x, y. d: the side he aims to, up: how far his musket is raised, st: his step
      function man(c, x, y, s, d, up, st) {
        c.save(); c.translate(x, y); c.scale(d * s, s);
        [-1, 1].forEach(function (e) { var l = Math.max(0, st * e) * 0.16; limb(c, navy, [[e * 0.08, -0.62], [e * 0.1 + l * 0.4, -0.32 - l * 0.5], [e * 0.1, -0.03 - l]], 0.13); limb(c, navy, [[e * 0.1, -0.03 - l], [e * 0.1 + 0.08, -0.03 - l]], 0.09); });
        path(c, navy, 'M-.19 -1.22C-.1 -1.28 .1 -1.28 .19 -1.22L.17 -.8L.31 -.36L.06 -.44L0 -.56L-.06 -.44L-.31 -.36L-.17 -.8Z'); dot(c, navy, 0, -1.38, 0.115, 0.135);
        path(c, navy, 'M-.31 -1.5C-.2 -1.52 -.14 -1.66 0 -1.67C.14 -1.66 .2 -1.52 .31 -1.5C.2 -1.38 -.2 -1.38 -.31 -1.5Z'); c.strokeStyle = '#fff'; c.lineWidth = 0.045; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-0.13, -1.2); c.lineTo(0.13, -0.82); c.moveTo(0.13, -1.2); c.lineTo(-0.13, -0.82); c.stroke();
        // the musket: carried upright on the shoulder, then up and out
        c.save(); c.translate(mix(0.2, 0.16, up), mix(-0.86, -1.08, up)); c.rotate(mix(-1.5, -0.95, up)); limb(c, navy, [[-0.32, 0.03], [0, 0]], 0.1); limb(c, navy, [[0, 0], [0.98, 0]], 0.045); limb(c, navy, [[0.95, -0.03], [1.2, -0.03]], 0.02); c.restore();
        limb(c, navy, [[0.16, -1.14], [0.3, -0.94], [mix(0.2, 0.2, up), mix(-0.86, -1.1, up)]], 0.09); limb(c, navy, [[-0.16, -1.14], [mix(-0.24, 0.02, up), -0.92], [mix(-0.16, 0.34, up), mix(-0.68, -1.3, up)]], 0.09); c.restore();
      }
      reveal(k, shut, land + 40, '#fff,#e9eef6 32%,#7d9cc9 72%,#002244', 0.86, 460, { at: shut + 120 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, a, x, y, p, hy = m + H * 0.52, D = Math.hypot(W, H) + 0.4, s = Math.min(1.15, H * 0.55), gap = 1.35 * s, n = Math.ceil(W / gap) + 1, come = out(on(t, 60, 600)), up = ease(on(t, aim, aim + 120)), gone = Math.pow(on(t, shut + 40, land), 1.3), st = t < 600 ? Math.sin(t / 62) : 0;
        function hill(X) { return hy + X * X * 0.028; }
        if (t < shut) {
          // the sky is the stripes of a waving flag
          full(c, W, H, m, '#fff'); c.strokeStyle = '#c8102e'; c.lineWidth = H * 0.16; for (i = 0; i < 7; i++) { c.beginPath(); for (a = 0; a <= 24; a++) { x = -W - 0.4 + a * (W * 2 + 0.8) / 24; c.lineTo(x, m - H * 1.02 + i * H * 0.32 + Math.sin(x * 1.1 - t / 210) * 0.16); } c.stroke(); }
          // two rows, all in step: the back one stands higher up the hill
          for (j = 0; j < 2; j++) {
            for (i = -n; i <= n; i++) { x = (i + (j ? 0 : 0.5)) * gap; if (Math.abs(x) > W + 0.5) continue; y = hill(x) + (j ? 0.2 : -0.12) * s + (1 - come) * 2.2 * s - Math.abs(st) * 0.04; man(c, x, y, s * (j ? 1 : 0.86), x < 0 ? -1 : 1, up, st * (i % 2 ? 1 : -1)); }
            c.fillStyle = j ? navy : '#17365f'; c.beginPath(); c.moveTo(-W - 0.3, m + H + 0.5); for (i = 0; i <= 24; i++) { x = -W - 0.3 + i * (W * 2 + 0.6) / 24; c.lineTo(x, hill(x) + (j ? 0.16 : -0.16) * s); } c.lineTo(W + 0.3, m + H + 0.5); c.fill();
          }
          // the volley, from the middle out
          for (j = 0; j < 2; j++) for (i = -n; i <= n; i++) {
            x = (i + (j ? 0 : 0.5)) * gap; if (Math.abs(x) > W + 0.5) continue; p = t - fire - Math.abs(x) / W * 150 - j * 45; if (p < 0) continue; var d = x < 0 ? -1 : 1, q = s * (j ? 1 : 0.86), mx = x + d * 0.8 * q, my = hill(x) + (j ? 0.2 : -0.12) * s - 2.0 * q;
            for (a = 0; a < 4; a++) { var e = out(on(p, a * 25, 420 + a * 40)); dot(c, a % 2 ? '#dfe5ee' : '#f4f6fa', mx + d * e * (0.15 + a * 0.13), my - e * a * 0.16, e * (0.34 - a * 0.03) + 0.001); }
            if (p < 90) { c.save(); c.translate(mx, my); c.rotate(i); var P = []; for (a = 0; a < 16; a++) { var r = (a % 2 ? 0.1 : 0.34) * (1 - p / 180); P.push([Math.cos(a * 0.3927) * r, Math.sin(a * 0.3927) * r]); } poly(c, '#ffb612', P); c.restore(); }
          }
        }
        // the smoke comes at you, then parts
        if (t > fire + 110) {
          p = on(t, fire + 110, shut); if (p === 1 && !gone) full(c, W, H, m, '#f4f6fa');
          // each puff starts at the line of muskets
          puffs.forEach(function (f, n) { var e = out(on(p, f.z * 0.4, 1)), R = f.r * D * 1.02 + gone * (D + 1.8), X = Math.cos(f.a) * R; if (e) dot(c, ['#f4f6fa', '#dfe5ee', '#ffffff', '#cbd4e1'][n % 4], X * mix(0.8, 1, e), mix(hill(X) - 1.9 * s, m * 0.5 + Math.sin(f.a) * R, e), e * (1.05 - gone * 0.25)); });
        }
        wake(c, t, W, H, m);
      });
      k.shake(fire + 40); k.shake(fire + 160);
    },
    // a white stairway builds itself up through golden clouds, step after step, and you climb it; right up to the gates of heaven; two knocks shake them, the third throws them open, light pours out, and you go through it to the logo
    NO: function (k) {
      var land = 2060, top = 960, knocks = [1010, 1150], open = 1300, gold = '#d3bc8d', lit = '#f3e3bd', dim = '#b3965a', ink = '#7d6230', mist, f = 1.35, STEPS = 8, puffs = [];
      times(24, function (i) { var e = i % 2 ? 1 : -1; puffs.push([e * (2 + rnd(i) * 1.4), 0.1 + rnd(i + 9) * 1.5, 0.6 + i * 0.32, 0.55 + rnd(i + 4) * 0.35]); });
      // a fleur-de-lis, about 1 tall, its middle at 0, 0
      function lily(c, col) { path(c, col, 'M0 -.55C.16 -.34 .2 -.18 .1 .06L.05 .14L-.05 .14L-.1 .06C-.2 -.18 -.16 -.34 0 -.55Z'); path(c, col, 'M.1 .12C.12 -.1 .28 -.26 .42 -.16C.54 -.06 .46 .12 .33 .08C.4 .02 .34 -.06 .27 0C.2 .06 .2 .1 .19 .14ZM-.1 .12C-.12 -.1 -.28 -.26 -.42 -.16C-.54 -.06 -.46 .12 -.33 .08C-.4 .02 -.34 -.06 -.27 0C-.2 .06 -.2 .1 -.19 .14Z'); path(c, col, 'M-.25 .14L.25 .14L.25 .22L-.25 .22ZM-.06 .22L.06 .22L.12 .4L0 .5L-.12 .4ZM.1 .22C.12 .34 .24 .36 .28 .28L.2 .22ZM-.1 .22C-.12 .34 -.24 .36 -.28 .28L-.2 .22Z'); }
      // a ball of light that fades to nothing at its edge, painted once; clouds and glows are made of it
      function soft() { var d = document.createElement('canvas'), x = d.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); d.width = d.height = 256; g.addColorStop(0, 'rgba(255,243,214,.85)'); g.addColorStop(0.35, 'rgba(255,232,186,.5)'); g.addColorStop(0.7, 'rgba(244,208,140,.14)'); g.addColorStop(1, 'rgba(240,200,130,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return d; }
      function cloud(c, x, y, r) { [[-0.9, 0, 0.95], [-0.35, -0.25, 1.2], [0.4, -0.15, 1.1], [0.95, 0.06, 0.9], [0, 0.15, 1.2]].forEach(function (q) { var R = q[2] * r * 1.15; c.drawImage(mist, x + q[0] * r - R, y + q[1] * r - R * 0.7, R * 2, R * 1.4); }); }
      // how many steps are climbed: each one is a push and a rest
      function climbed(t) { var u = on(t, 60, top) * STEPS, w = Math.floor(u); return w + ease(Math.min(1, (u - w) * 1.35)); }
      reveal(k, 300, land + 40, '#fff,#fffaf0 34%,#f6e6bd 72%,#e0c587', 0.8, 640, { at: open + 230, ease: 'cubic-bezier(.3,.1,.3,1)' });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, n, up = climbed(t), end = f / (1.25 * Math.max(W / 0.95, H + Math.abs(m))), near = 1.12, start = near + STEPS * 0.5, thru = on(t, open + 60, land), d = t < open + 60 ? start - up * 0.5 : near * Math.pow(end / near, Math.pow(thru, 1.4)), S = f / d, sw = out(on(t, open, open + 260)) + knocks.reduce(function (a, q) { var u = on(t, q, q + 130); return a + Math.sin(u * 3.1416) * (1 - u) * 0.09; }, 0), part = out(on(t, 60, 520)), bob = Math.abs(Math.sin(up * 3.1416)) * 0.05 * (1 - on(t, top, top + 60));
        c.save(); c.translate(0, bob); sky(c, W, H, m, ['#0d0904', '#3a2a10', '#8a6a30', '#c9a662']); mist = mist || soft();
        c.globalAlpha = 0.95; c.drawImage(mist, -5.2 * S, -5.4 * S, 10.4 * S, 10.4 * S); c.drawImage(mist, -2.6 * S, -2.9 * S, 5.2 * S, 5.2 * S); c.globalAlpha = 1; cloud(c, -2 * S, 1 * S, 1.1 * S); cloud(c, 2 * S, 1 * S, 1.1 * S);
        // the gate, its middle at 0, 0: behind it the light, then two leaves on their hinges, then the pillars
        c.save(); c.scale(S, S);
        function arch() { c.beginPath(); c.moveTo(-1, 1.02); c.lineTo(-1, -0.75); c.bezierCurveTo(-1, -1.75, 1, -1.75, 1, -0.75); c.lineTo(1, 1.02); c.closePath(); }
        c.globalCompositeOperation = 'destination-out'; arch(); c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1 - on(sw, 0, 0.4); if (sw < 0.4) { c.fillStyle = '#fff8e6'; arch(); c.fill(); } c.globalAlpha = 1;
        c.save(); arch(); c.clip();
        if (sw < 1) [-1, 1].forEach(function (e) {
          c.save(); c.translate(e, 0); c.transform(Math.max(0.001, Math.cos(sw * 1.5)), e * sw * 0.1, 0, 1 - sw * 0.14, 0, 0); c.translate(-e, 0);
          function bar(x, y, w, h) { c.fillStyle = ink; c.fillRect(x - 0.02, y - 0.02, w + 0.04, h + 0.04); c.fillStyle = gold; c.fillRect(x, y, w, h); }
          c.fillStyle = '#fffaf0'; c.fillRect(e > 0 ? 0 : -1, -1.7, 1, 2.72); for (i = 0; i < 6; i++) bar(e * (0.04 + i * 0.19) - 0.025, -1.6 + i * i * 0.022, 0.05, 2.7);
          [-0.6, 0.45, 0.92].forEach(function (y) { bar(e > 0 ? 0 : -1, y, 1, 0.08); });
          dot(c, ink, e * 0.5, -0.05, 0.36); dot(c, gold, e * 0.5, -0.05, 0.335); dot(c, '#fff8e6', e * 0.5, -0.05, 0.27); c.save(); c.translate(e * 0.5, -0.05); c.scale(0.46, 0.46); lily(c, ink); c.restore(); c.restore();
        });
        c.restore(); c.strokeStyle = ink; c.lineWidth = 0.2; arch(); c.stroke(); c.strokeStyle = gold; c.lineWidth = 0.14; c.stroke(); c.strokeStyle = lit; c.lineWidth = 0.04; c.stroke();
        [-1, 1].forEach(function (e) { poly(c, ink, [[e * 1.02, -0.95], [e * 1.46, -0.95], [e * 1.46, 1.1], [e * 1.02, 1.1]]); poly(c, '#fffaf0', [[e * 1.06, -0.9], [e * 1.42, -0.9], [e * 1.42, 1.1], [e * 1.06, 1.1]]); poly(c, '#e6cd94', [[e * 1.3, -0.9], [e * 1.42, -0.9], [e * 1.42, 1.1], [e * 1.3, 1.1]]); poly(c, ink, [[e * 0.96, -1.1], [e * 1.52, -1.1], [e * 1.52, -0.9], [e * 0.96, -0.9]]); poly(c, gold, [[e * 1, -1.06], [e * 1.48, -1.06], [e * 1.48, -0.94], [e * 1, -0.94]]); c.save(); c.translate(e * 1.24, -1.42); c.scale(0.66, 0.66); lily(c, ink); c.scale(0.86, 0.86); lily(c, gold); c.restore(); });
        c.save(); c.translate(0, -1.86); lily(c, ink); c.scale(0.88, 0.88); lily(c, gold); c.restore(); c.restore();
        // light through the gap as the gates part, out over the stairs and towards you
        if (sw && thru < 0.5) { c.save(); c.scale(S, S); c.globalAlpha = Math.min(1, sw * 3) * (1 - thru * 2) * 0.6; for (i = 0; i < 9; i++) { var b = 0.35 + i * 0.305 + Math.sin(t / 300 + i) * 0.03, w = 0.09 * sw, l = 7 * out(sw); poly(c, '#fff', [[-0.9 * sw, 1.02], [0.9 * sw, 1.02], [Math.cos(b - w) * -l, 1.02 + Math.sin(b - w) * l], [Math.cos(b + w) * -l, 1.02 + Math.sin(b + w) * l]]); } c.restore(); c.globalAlpha = 1; }
        // the stairs, from the gate down to you, one step for each step climbed
        for (n = 0; n < 24; n++) { var z = d - n * 0.5, z2 = z + 0.5, laid = out(on(t, 40 + (12 - n) * 48, 230 + (12 - n) * 48)), y = 1.02 + n * 0.24 + (1 - laid) * 0.8, q = f / z, q2 = f / z2; if (z < 0.12) break; if (!laid) continue; c.globalAlpha = Math.min(1, laid * 1.6); if (n) poly(c, n % 2 ? '#fffdf6' : '#fff6e0', [[-1.5 * q2, y * q2], [1.5 * q2, y * q2], [1.5 * q, y * q], [-1.5 * q, y * q]]); poly(c, '#e3c98c', [[-1.5 * q, y * q], [1.5 * q, y * q], [1.5 * q, (y + 0.24) * q], [-1.5 * q, (y + 0.24) * q]]); poly(c, dim, [[-1.5 * q, (y + 0.2) * q], [1.5 * q, (y + 0.2) * q], [1.5 * q, (y + 0.24) * q], [-1.5 * q, (y + 0.24) * q]]); limb(c, laid < 1 ? '#fff' : lit, [[-1.5 * q, y * q], [1.5 * q, y * q]], (laid < 1 ? 0.09 : 0.03) * q); } c.globalAlpha = 1;
        // clouds along the stairs; they start in the middle and part, and drift off once the gates open
        var away = ease(on(t, 720, 1040));
        puffs.slice().reverse().forEach(function (u) { var z = u[2] - (start - d); if (z < 0.25 || away === 1) return; var q = f / z; cloud(c, (u[0] * mix(0.3, 1, part) + (u[0] < 0 ? -4 : 4) * away) * q, (1 + (d - z) * 0.48 + u[1] * 0.5 - (1 - part) * 0.7) * q, u[3] * q * mix(1.4, 1, part)); });
        [-1, 1].forEach(function (e) { for (i = 0; i < 3; i++) cloud(c, e * mix(0.5 + i * 0.9, W + 1.6 + i * 0.4, part) + e * away * 3, m + (i - 1) * H * 0.75, 1.5); });
        c.restore(); wake(c, t, W, H, m);
      });
    },
    // a shadow giant walks up behind the New York skyline, every step makes the buildings jump, then he reaches out and the shadow of his hand closes over the screen; the fingers slide off it and the logo is there
    NYG: function (k) {
      var land = 1760, steps = [230, 500, 770], lift = 800, stamp = 1220, up = 1235, ink = '#050b26', city = [];
      times(2, function (r) { times(26, function (i) { city.push({ r: r, x: (i / 25 * 2 - 1) * 1.08, w: 0.2 + rnd(i + r * 30) * 0.16, h: (r ? 0.5 : 0.9) + rnd(i + 7 + r * 30) * (r ? 0.7 : 0.75), top: Math.floor(rnd(i + 50 + r * 9) * 3), s: i + r * 40 }); }); });
      // the giant from the front, his feet at 0, 0, 2.5 tall. a is the stride, l is how far his arm is up
      function giant(c, a, l) {
        [-1, 1].forEach(function (e) { var u = Math.max(0, Math.sin(a + (e > 0 ? 3.14 : 0))) * (1 - l), r = e > 0 ? l : 0, kx = e * 0.24, ky = -0.52 - u * 0.4, fy = -0.05 - u * 0.62; limb(c, ink, [[e * 0.17, -1.05], [kx, ky]], 0.3); limb(c, ink, [[kx, ky], [e * 0.23, fy]], 0.22); dot(c, ink, e * 0.25, fy, 0.19, 0.11); limb(c, ink, [[e * 0.46, -1.68], [e * mix(0.72, 0.9, r), mix(-1.24, -1.62, r) + u * 0.05], [e * mix(0.62, 0.62, r), mix(-0.8, -1.5, r) - u * 0.12]], 0.23 + r * 0.08); dot(c, ink, e * 0.61, mix(-0.75, -1.45, r) - u * 0.12, 0.15 + r * 0.14); });
        path(c, ink, 'M-.3 -.92L.3 -.92C.34 -1.2 .48 -1.4 .58 -1.66C.54 -1.92 .3 -1.95 0 -1.95C-.3 -1.95 -.54 -1.92 -.58 -1.66C-.48 -1.4 -.34 -1.2 -.3 -.92Z'); dot(c, ink, 0, -2.15, 0.22, 0.27); [-1, 1].forEach(function (e) { path(c, '#ff4a5a', e < 0 ? 'M-.13 -2.2L-.03 -2.15C-.05 -2.1 -.11 -2.12 -.13 -2.2Z' : 'M.13 -2.2L.03 -2.15C.05 -2.1 .11 -2.12 .13 -2.2Z'); });
      }
      reveal(k, stamp, land + 40, '#fff,#e6ebfa 32%,#6f86cf 72%,#0b2265', 0.86, 460, { at: up + 110 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1, W / 1.5), p = on(t, 0, lift), hop = 0, base = m + H + 0.05, g = ease(on(t, up - 20, land + 10)), l = ease(on(t, lift, lift + 170)), come = Math.pow(ease(on(t, lift + 60, stamp + 60)), 2.4);
        steps.forEach(function (q) { var u = on(t, q, q + 200); hop = Math.max(hop, Math.sin(u * 3.14)); });
        if (t < stamp) {
          sky(c, W, H, m, ['#0a1440', '#2a3f9a', '#ff8f7a']); var R = Math.min(1.5, W * 0.85); dot(c, 'rgba(255,240,220,.2)', 0, m - H * 0.15, R * 1.2); dot(c, '#fff0dc', 0, m - H * 0.15, R);
          var z = s * mix(1, 1.62, p); c.save(); c.translate(Math.sin(t / 172 + 1.4) * 0.1 * s, base - 0.1 + (1 - out(on(t, 0, 260))) * 1.2); c.scale(z, z); c.rotate(Math.sin(t / 172 + 1.4) * 0.03); giant(c, t / 86 + 0.5, l); c.restore();
          city.forEach(function (b) { var x = b.x * W, w = b.w * mix(0.75, 1, on(W, 1.6, 3.4)), h = b.h * (0.8 + H * 0.1), j = hop * (0.1 + rnd(b.s) * 0.14), y = base - h - j, col = b.r ? ink : '#132766'; c.fillStyle = col; c.fillRect(x - w, y, w * 2, h + j + 0.5); if (b.top === 1) poly(c, col, [[x - w * 0.6, y + 0.02], [x, y - 0.34], [x + w * 0.6, y + 0.02]]); if (b.top === 2) { c.fillRect(x - w * 0.55, y - 0.14, w * 1.1, 0.2); limb(c, col, [[x, y], [x, y - 0.42]], 0.035); } c.fillStyle = b.r ? '#ffd36b' : '#7f95e0'; for (i = 0; i < 12; i++) if (rnd(b.s * 13 + i) > 0.5) c.fillRect(x - w * 0.62 + i % 3 * w * 0.48, y + 0.12 + (i / 3 | 0) * 0.19, w * 0.24, 0.09); });
        }
        // his open hand, one black shape: it comes over you with the fingers spread, closes on the screen, and slides down off it
        if (t > lift + 60) {
          var big = Math.max((W + 0.5) / 0.42, (H + 0.6) / 0.44), q = t < up ? mix(0.35, big, come) : big * mix(1, 0.42, g), curl = ease(on(t, stamp - 200, up + 60)), sx = 0.62 * s * 1.62 * (1 - on(come, 0, 0.5)) + g * 0.35 * s, sy = t < up ? mix(base - 2.4 * s, m, ease(on(come, 0, 0.6))) : m + g * (H * 1.1 + big * 0.75);
          c.save(); c.translate(sx, sy); c.rotate((1 - come) * 0.3 - g * 0.22); c.scale(q, q); c.fillStyle = ink;
          // each finger: its root on the palm, which way it points, and how long it is; it bends more towards the tip as it grabs
          c.globalAlpha = on(t, lift + 60, lift + 130);
          [[-0.34, -0.3, -0.36, 0.82], [-0.12, -0.38, -0.11, 0.98], [0.12, -0.37, 0.12, 0.93], [0.34, -0.26, 0.36, 0.74], [-0.36, 0.2, -1.02, 0.78]].forEach(function (f, n) {
            var a = f[2] * (1 + 0.1 * Math.sin(t / 90 + n) * (1 - come)), x = f[0], y = f[1], A = [], B = [], r, b; for (i = 0; i <= 24; i++) { var v = i / 24; r = (n === 4 ? 0.155 : 0.135) * (1 - 0.3 * v) + 0.008 * Math.cos(v * 12.6); b = a * (1 - curl * v * 1.1); A.push([x - Math.cos(b) * r, y - Math.sin(b) * r]); B.unshift([x + Math.cos(b) * r, y + Math.sin(b) * r]); if (i < 24) { x += Math.sin(b) * f[3] / 24; y -= Math.cos(b) * f[3] / 24; } }
            poly(c, ink, A.concat(times2(13, function (j, v) { var e = b + 3.1416 + v * 3.1416; return [x + Math.cos(e) * r, y + Math.sin(e) * r]; }), B));
          });
          var arm = 0.6 + 3 * on(come, 0.02, 0.3); c.beginPath(); c.moveTo(-0.47, -0.3); c.bezierCurveTo(-0.3, -0.5, 0.3, -0.5, 0.47, -0.26); c.bezierCurveTo(0.56, 0.1, 0.42, 0.4, 0.3, 0.62); c.lineTo(0.42, arm); c.lineTo(-0.3, arm); c.lineTo(-0.27, 0.62); c.bezierCurveTo(-0.46, 0.42, -0.56, 0.1, -0.47, -0.3); c.fill();
          c.globalAlpha = 1; c.restore();
        }
        // dust as he pulls it away
        if (t > stamp) for (i = 0; i < 18; i++) { var v = on(t, up - 20, up + 400), e = i % 2 ? 1 : -1; if (!v || v === 1) break; dot(c, i % 3 ? '#dfe5f8' : '#fff', e * (0.3 + rnd(i) * W + v * 1.5), m + H + 0.1 - Math.sin(v * 3.14) * 0.55 * rnd(i + 5), (0.2 + rnd(i + 2) * 0.35) * (1 - v)); }
        wake(c, t, W, H, m);
      });
      steps.forEach(k.shake); k.shake(stamp); k.shake(stamp + 90);
    },
    // shadow jets scream out of a green dusk straight at you and roar past on both sides, then the last one breaks the sound barrier right in front of you and the logo is inside the boom
    NYJ: function (k) {
      var land = 1480, boom1 = 960, ink = '#04130c', jets = [[60, -0.9, 0.5], [190, 0.95, 0.35], [330, -0.75, -0.75], [440, 0.8, -0.65], [540, -1.1, 0.1]];
      // a fighter from the front, its nose at 0, 0, about 3 wide
      function jet1(c, burn) { path(c, ink, 'M-1.5 .1L-.3 -.1L-.2 -.2L.2 -.2L.3 -.1L1.5 .1L1.5 .15L.3 .13L.24 .2L-.24 .2L-.3 .13L-1.5 .15Z'); path(c, ink, 'M-.24 -.12L-.5 -.68L-.42 -.68L-.12 -.16ZM.24 -.12L.5 -.68L.42 -.68L.12 -.16Z'); dot(c, ink, 0, -0.08, 0.2, 0.26); [-1, 1].forEach(function (e) { dot(c, ink, e * 0.3, 0.05, 0.15, 0.13); dot(c, burn, e * 0.3, 0.05, 0.075, 0.065); limb(c, ink, [[e * 1.5, -0.02], [e * 1.5, 0.24]], 0.06); limb(c, ink, [[e * 0.85, 0.1], [e * 0.85, 0.26]], 0.05); dot(c, ink, e * 0.85, 0.28, 0.07); }); path(c, '#bff5d6', 'M-.1 -.2C-.07 -.3 .07 -.3 .1 -.2C.06 -.15 -.06 -.15 -.1 -.2Z'); }
      reveal(k, boom1, land + 40, '#fff,#dff5e8 32%,#5fbd8a 72%,#125740', 0.86, 460, { at: boom1 + 60 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, D = Math.hypot(W, H + Math.abs(m)) + 0.4, s = Math.min(1, W / 2.2), g = Math.pow(on(t, boom1, land - 20), 1.5), R = g * D * 1.05, q, z, x, y;
        sky(c, W, H, m, ['#0b3a29', '#1f8a5c', '#9fe6b0', '#f4ffd9']); dot(c, '#fbffe9', 0, m + H * 0.32, 0.9); dot(c, 'rgba(251,255,233,.3)', 0, m + H * 0.32, 1.25);
        // clouds in flat bars that stream past
        for (i = 0; i < 14; i++) { var v = (t / 900 + rnd(i)) % 1, e = i % 2 ? 1 : -1; z = 0.15 + v * v * 2.2; x = e * (0.5 + rnd(i + 20)) * z * 2.4; y = (rnd(i + 40) - 0.45) * z * 2.2; c.globalAlpha = Math.min(1, v * 4) * 0.5; [[0, 0, 0.42, 0.09], [0.25, 0.1, 0.4, 0.08], [-0.2, -0.09, 0.28, 0.07]].forEach(function (b) { limb(c, '#eafff0', [[x + (b[0] - b[2]) * z, y + b[1] * z], [x + (b[0] + b[2]) * z, y + b[1] * z]], b[3] * z * 1.6); }); } c.globalAlpha = 1;
        c.fillStyle = '#0b3a29'; c.fillRect(-W - 0.3, m + H * 0.78, W * 2 + 0.6, H); for (i = 0; i < 12; i++) dot(c, '#0b3a29', (i / 11 * 2 - 1) * W, m + H * 0.82, 0.45, 0.13 + rnd(i) * 0.12);
        jets.forEach(function (j, n) {
          q = on(t, j[0], j[0] + 430); if (!q || q === 1) return; z = 0.05 + Math.pow(q, 3.2) * 3.4 * s; var far = Math.pow(q, 3); x = j[1] * (0.35 + far * (W + 2.2) * 0.9); y = j[2] * (0.3 + far * (H + 1)); c.save(); c.translate(x, y); c.rotate(j[1] * (0.25 + q * 0.5)); c.scale(z, z); jet1(c, '#ff9a3c'); c.restore();
        });
        // the last one, dead ahead
        q = on(t, 520, boom1 + 40); if (q && t < boom1 + 130) { z = 0.04 + Math.pow(q, 2.6) * 1.15 * s; c.save(); c.globalAlpha = 1 - on(t, boom1 + 20, boom1 + 130); c.translate(Math.sin(t / 60) * 0.02, Math.sin(t / 45) * 0.02); c.rotate(Math.sin(t / 130) * 0.12 * (1 - q)); c.scale(z, z); jet1(c, '#ff9a3c'); c.restore();
          // the air piles up around it just before
          var pile = on(t, boom1 - 200, boom1); if (pile && t < boom1) { c.globalAlpha = pile; for (i = 0; i < 22; i++) { var a2 = i * 0.2856 + t / 300, rr = (1.15 - pile * 0.35) * s * (0.95 + rnd(i) * 0.12); dot(c, i % 2 ? '#fff' : '#d4f5e0', Math.cos(a2) * rr, Math.sin(a2) * rr * 0.8, (0.24 + rnd(i + 5) * 0.08) * s * pile); } c.globalAlpha = 1; } }
        // the boom: a fat ring of cloud that opens over the whole screen
        if (t >= boom1) { for (var l = 0; l < 2; l++) for (i = 0; i < 26; i++) { var b2 = i * 0.24166 + l * 0.12; dot(c, l ? '#fff' : '#b9ead0', Math.cos(b2) * (R + 0.55 - l * 0.2), Math.sin(b2) * (R + 0.55 - l * 0.2), (0.42 + rnd(i) * 0.22) * (0.8 + g * 1.4)); } c.globalCompositeOperation = 'destination-out'; c.globalAlpha = on(t, boom1, boom1 + 130); c.beginPath(); for (i = 0; i <= 52; i++) { var b3 = i * 0.12083; c.lineTo(Math.cos(b3) * (R + 0.35 + 0.06 * Math.sin(i * 1.5708 * 2 + 1)), Math.sin(b3) * (R + 0.35 + 0.06 * Math.sin(i * 1.5708 * 2 + 1))); } c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
        wake(c, t, W, H, m);
      });
      [430, 580, 720, 830].forEach(k.shake); k.shake(boom1); k.shake(boom1 + 90);
    },
    // the Liberty Bell in bronze swings across a clear bright sky; each ring cracks it more, the third splits the bell and the whole screen, and shadow eagles pour out past you with the logo behind them
    PHI: function (k) {
      var land = 1640, rings = [330, 650, 970], split = 1040, bird = img('tooneagle'), shade, ink = '#01191d';
      reveal(k, rings[2], land + 40, '#fff,#e3f1f0 32%,#5f9c9b 72%,#004c54', 0.86, 460, { at: split + 40 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.12, W / 1.55), n = 13, g = Math.pow(on(t, split, land - 20), 1.55), last = 0, zig = [], swing; shade = shade || flat(bird, ink);
        // it hangs from above and swings; it strikes at the end of each swing, and at the third stops in the middle
        swing = t < rings[2] ? Math.cos((t - rings[0]) / 320 * 3.1416) * 0.36 * (t < rings[0] ? out(on(t, 0, 260)) : t > rings[1] ? 1 - ease(on(t, rings[1], rings[2])) : 1) : 0;
        if (t > rings[1] && t < rings[2]) swing = -0.36 * (1 - ease(on(t, rings[1], rings[2])));
        swing *= Math.min(1, W * 0.55 / ((H + 1.35 - m) * 0.36)); // a long rope on a tall screen would swing it off the sides
        var drop = (1 - out(on(t, 0, 300))) * (H * 2 + 1), py = m - H - 1.1 - drop, len = H + 1.35 - m;
        rings.forEach(function (r) { last = Math.max(last, on(t, r, r + 30) * (1 - on(t, r, r + 260))); });
        for (i = 0; i <= n; i++) zig.push([(rnd(i + 3) - 0.5) * 0.45 + (i % 2 ? 0.08 : -0.08), m - H - 0.3 + i * (H * 2 + 0.6) / n]);
        function scene() {
          sky(c, W, H, m, ['#1f9a98', '#6fcabd', '#dff6ec']); dot(c, 'rgba(255,255,255,.35)', 0, 0, 1.95 * s); dot(c, '#fff', 0, 0, 1.65 * s);
          for (i = 0; i < 6; i++) { var X = ((rnd(i) * 2 - 1) * (W + 1) + t / 2600 + W + 1.5) % (W * 2 + 3) - W - 1.5, Y = m + (i / 5 * 1.7 - 0.85) * H; [[-0.4, 0.06, 0.2], [0, -0.08, 0.3], [0.42, 0.05, 0.22]].forEach(function (q) { dot(c, '#f4fffb', X + q[0], Y + q[1], q[2]); }); c.fillStyle = '#f4fffb'; c.fillRect(X - 0.42, Y + 0.02, 0.86, 0.24); }
          rings.forEach(function (r) { for (i = 0; i < 2; i++) { var u = on(t, r + i * 70, r + 420 + i * 70); if (u && u < 1) { c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 0.09; c.beginPath(); c.arc(0, 0.2, (0.9 + u * 2.6) * s, 0, 7); c.stroke(); } } }); c.globalAlpha = 1;
          // the bell
          c.save(); c.translate(0, py); c.rotate(swing + last * Math.sin(t / 11) * 0.012); limb(c, ink, [[0, -1], [0, len - 1.25 * s]], 0.14 * s); c.translate(0, len); c.scale(s, s);
          c.save(); c.rotate(-swing * 0.8); limb(c, ink, [[0, -0.2], [0, 1.02]], 0.1); dot(c, ink, 0, 1.06, 0.17); c.restore();
          poly(c, ink, [[-0.75, -1.2], [0.75, -1.2], [0.62, -0.98], [-0.62, -0.98]]); [[ink, 0.07], ['#c98f45', 0]].forEach(function (l) { c.fillStyle = c.strokeStyle = l[0]; c.lineWidth = l[1] * 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-0.38, -0.94); c.quadraticCurveTo(0, -1.12, 0.38, -0.94); c.bezierCurveTo(0.62, -0.4, 0.56, 0.4, 1.02, 0.84); c.lineTo(1.02, 0.96); c.lineTo(-1.02, 0.96); c.lineTo(-1.02, 0.84); c.bezierCurveTo(-0.56, 0.4, -0.62, -0.4, -0.38, -0.94); c.closePath(); c.fill(); if (l[1]) c.stroke(); });
          path(c, '#efc685', 'M-.3 -.88C-.48 -.3 -.42 .4 -.8 .82L-.6 .82C-.28 .4 -.34 -.3 -.16 -.92Z'); [[-0.62, 0.45], [-0.5, 0.49], [0.5, 0.71], [0.62, 0.79]].forEach(function (q) { limb(c, ink, [[-q[1], q[0]], [q[1], q[0]]], 0.03); });
          // the crack, further with every ring
          var far = Math.max(on(t, rings[0], rings[0] + 60) * 0.35, on(t, rings[1], rings[1] + 60) * 0.7, on(t, rings[2], rings[2] + 60)), P = [[0.02, 0.98], [0.12, 0.7], [-0.06, 0.45], [0.1, 0.15], [-0.05, -0.15], [0.08, -0.45], [-0.03, -0.75], [0.03, -1.05]], cut = P.slice(0, 1 + Math.ceil(far * 7)); if (far) { limb(c, ink, cut, 0.09); if (far > 0.6) limb(c, '#fff6cf', cut, 0.035); } c.restore();
        }
        if (t < split) scene();
        else [-1, 1].forEach(function (d) { c.save(); c.translate(d * g * (W + 0.8), 0); c.rotate(d * g * 0.1); c.beginPath(); c.moveTo(d * (W + 2), m - H - 1); c.lineTo(zig[0][0], m - H - 1); zig.forEach(function (q) { c.lineTo(q[0] - d * 0.01, q[1]); }); c.lineTo(zig[n][0], m + H + 1); c.lineTo(d * (W + 2), m + H + 1); c.closePath(); c.clip(); scene(); c.beginPath(); zig.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.strokeStyle = '#fff'; c.lineWidth = 0.12; c.stroke(); c.restore(); });
        // the eagles; one is drawn too small to see from the start, so that the first real one doesn't cost a slow frame
        if (shade && t < split) put(c, shade, 6, 0, 0, 0, 0.01, 0, 0.01);
        if (shade && t > split) for (i = 0; i < 9; i++) { var u = on(t, split - 20 + i * 24, split + 330 + i * 28); if (!u || u === 1) continue; var e = i % 2 ? 1 : -1, a = [-0.75, 0.15, 0.55, -0.35, -0.1, 0.7, -0.95, -0.6, 0.35][i], r = Math.pow(u, 1.2 + rnd(i) * 0.5) * (W + 3); put(c, shade, 6, (t / 45 + i) % 6, e * Math.cos(a) * r, Math.sin(a) * r * 0.85, (0.5 + u * 3.2) * s, e * a * 0.6, 1, e > 0); }
        wake(c, t, W, H, m);
      });
      rings.forEach(k.shake); k.shake(split + 60);
    },
    // a huge shadow hammer pounds a glowing bar of steel: each blow throws out one of the stars of the logo, yellow, then red, then blue, and the last one keeps growing until the logo stands in it
    PIT: function (k) {
      var land = 1600, hits = [330, 640, 960], cols = ['#ffb612', '#c60c30', '#00539b'], ink = '#0c0c0e';
      // the star with four long points and hollow sides
      function star(c, x, y, r, turn) { c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); c.moveTo(0, -r); for (var i = 1; i < 5; i++) { var a = i * 1.5708, b = a - 0.7854; c.quadraticCurveTo(Math.sin(b) * r * 0.24, -Math.cos(b) * r * 0.24, Math.sin(a) * r, -Math.cos(a) * r); } c.closePath(); c.restore(); }
      reveal(k, hits[2], land + 40, '#fff,#f4f4f4 32%,#bfc3c8 72%,#6b7077', 0.86, 460, { at: hits[2] + 130 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.1, W / 1.7), y = 0.35, D = Math.hypot(W, H + Math.abs(m)) + 0.5, g = Math.pow(on(t, hits[2] + 40, land), 1.6), n = hits.filter(function (h) { return t >= h; }).length, flat1 = 1 - n * 0.2, jolt = 0, h, u;
        hits.forEach(function (q) { jolt = Math.max(jolt, 1 - on(t, q, q + 150) - (t < q ? 1 : 0)); });
        if (g < 0.95) {
          sky(c, W, H, m, ['#1a1a1d', '#3a2a20', '#b04a12']); dot(c, 'rgba(255,140,40,.25)', 0, y, 2.4 * s); dot(c, 'rgba(255,170,60,.35)', 0, y, 1.6 * s);
          // the mill behind: chimneys, a saw-toothed roof, beams
          [[-0.85, 1.5], [-0.66, 1.9], [0.7, 1.7], [0.9, 1.3]].forEach(function (q, i) { var x = q[0] * W; poly(c, '#241a16', [[x - 0.16, m + H], [x - 0.12, m + H - q[1] * H * 0.75], [x + 0.12, m + H - q[1] * H * 0.75], [x + 0.16, m + H]]); for (var j = 0; j < 4; j++) dot(c, '#33241d', x + j * 0.13 + Math.sin(t / 300 + j) * 0.04, m + H - q[1] * H * 0.75 - 0.2 - j * 0.26, 0.17 + j * 0.05); }); var roof = [[-W - 0.4, m + H + 0.4]]; for (i = 0; i < 9; i++) roof.push([-W - 0.4 + i * (W * 2 + 0.8) / 9, m + H * 0.45], [-W - 0.4 + (i + 1) * (W * 2 + 0.8) / 9, m + H * 0.45 - 0.45]); roof.push([W + 0.4, m + H + 0.4]); poly(c, '#1b1412', roof);
          // the anvil and the hot bar on it, flatter after every blow
          c.save(); c.translate(0, y + jolt * 0.05); c.scale(s, s); path(c, ink, 'M-1.5 .1L1.15 .1C1.12 .42 .8 .5 .5 .56L.42 1C.5 1.2 .8 1.3 .86 1.5L-.86 1.5C-.8 1.3 -.5 1.2 -.42 1L-.5 .56C-.9 .52 -1.3 .4 -1.5 .1Z'); c.fillStyle = ink; c.fillRect(-1.05, 1.45, 2.1, 6);
          var bw = 0.62 + n * 0.17, bh = 0.4 * flat1; [[ink, 0.05], ['#ff6a12', 0]].forEach(function (l) { limb(c, l[0], [[-bw + 0.1, 0.08 - bh / 2], [bw - 0.1, 0.08 - bh / 2]], bh + l[1] * 2); }); limb(c, '#ffd24a', [[-bw + 0.16, 0.05 - bh * 0.62], [bw - 0.16, 0.05 - bh * 0.62]], bh * 0.35); c.restore();
          // the hammer: up, a wait, then down hard
          h = 1; hits.forEach(function (q, j) { var from = j ? hits[j - 1] : 0; if (t >= from && t <= q) { u = on(t, from + (j ? 60 : 0), q); h = u < 0.6 ? (j ? out(u / 0.6) : 1) : 1 - Math.pow((u - 0.6) / 0.4, 2.2); } }); if (t > hits[2]) h = 0;
          if (t < 200) h += (1 - out(on(t, 0, 200))) * 0.8;
          c.save(); c.translate(0, y - bh * s + 0.06 * s); c.translate(3.2 * s, 0.1 * s); c.rotate(h * 0.75); c.translate(-3.2 * s, -0.1 * s); c.scale(s, s); limb(c, '#5a3216', [[0.2, -0.5], [6, -0.34]], 0.24); limb(c, ink, [[3, -0.42], [6, -0.34]], 0.34); [[ink, 0.06], ['#2b2d33', 0]].forEach(function (l) { var e = l[1]; poly(c, l[0], [[-0.5 - e, 0.04 + e], [-0.5 - e, -0.22], [-0.38 - e, -0.3], [-0.38 - e, -0.8], [-0.5 - e, -0.88], [-0.5 - e, -1.1 - e], [0.5 + e, -1.1 - e], [0.5 + e, -0.88], [0.38 + e, -0.8], [0.38 + e, -0.3], [0.5 + e, -0.22], [0.5 + e, 0.04 + e]]); }); poly(c, '#5b6069', [[-0.38, -0.8], [-0.24, -0.8], [-0.24, -0.3], [-0.38, -0.3]]); c.restore();
        }
        // the stars that fly out, the first two past you
        [0, 1].forEach(function (j) { u = on(t, hits[j], hits[j] + 420); if (!u || u === 1) return; var x = (j ? 1 : -1) * Math.pow(u, 1.3) * (W + 1.6), yy = y - Math.sin(u * 2.2) * 1.5 * s, r = (0.35 + u * 1.6) * s; star(c, x, yy, r * 1.14, u * 3); c.fillStyle = ink; c.fill(); star(c, x, yy, r, u * 3); c.fillStyle = cols[j]; c.fill(); });
        // sparks
        hits.forEach(function (q, j) { for (i = 0; i < 16; i++) { u = on(t, q, q + 260 + i * 12); if (!u || u === 1) continue; var a = -3.05 + i / 15 * 2.96, r = out(u) * (1.2 + rnd(i + j * 16) * 1.6) * s, x = Math.cos(a) * r, yy = y + Math.sin(a) * r * 0.8 + u * u * 0.9; limb(c, i % 2 ? '#ffd24a' : '#ff8a2a', [[x, yy], [x + Math.cos(a) * 0.2 * (1 - u), yy + Math.sin(a) * 0.2 * (1 - u)]], 0.05); } });
        // the third star opens: ink, blue, red, yellow, and the light inside
        if (t > hits[2]) { var R = out(on(t, hits[2], hits[2] + 120)) * 0.75 * s + g * D * 5.5, cy = mix(y - 0.2, 0, ease(on(t, hits[2], hits[2] + 200))); [[ink, 0.62], [cols[2], 0.52], [cols[1], 0.34], [cols[0], 0.17], [0, 0]].forEach(function (l) { star(c, 0, cy, R + l[1] * (0.7 + g * 9), 0); if (!l[0]) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = on(t, hits[2] + 40, hits[2] + 160); } c.fillStyle = l[0] || '#000'; c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }); }
        wake(c, t, W, H, m);
      });
      hits.forEach(k.shake); k.shake(hits[2] + 90);
    },
    // the 12s: a shadow crowd jumps in the stands while the giant 12 flag goes up behind them; the flag billows out over the whole screen, and is whipped away from the logo
    SEA: function (k) {
      var land = 1760, wide = 1120, off = 1230, navy = '#002244', green = '#69be28', dark = '#000f20', cloth;
      // the flag, painted once
      function flag() {
        var d = document.createElement('canvas'), x = d.getContext('2d'); d.width = 960; d.height = 600; x.fillStyle = navy; x.fillRect(0, 0, 960, 600); x.fillStyle = green; x.fillRect(0, 0, 960, 44); x.fillRect(0, 556, 960, 44);
        [[green, 34], ['#fff', 0]].forEach(function (l) { x.fillStyle = x.strokeStyle = l[0]; x.lineWidth = l[1]; x.lineJoin = 'miter'; [[[230, 200], [330, 120], [400, 120], [400, 480], [300, 480], [300, 246], [230, 290]], [[460, 230], [460, 190], [530, 120], [670, 120], [740, 190], [740, 270], [580, 394], [740, 394], [740, 480], [460, 480], [460, 390], [640, 246], [640, 222], [622, 206], [578, 206], [560, 222], [560, 250], [460, 250]]].forEach(function (P) { x.beginPath(); P.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); if (l[1]) x.stroke(); x.fill(); }); }); return d;
      }
      reveal(k, wide, land + 40, '#fff,#eefbe4 30%,#7fb2d8 72%,#002244', 0.86, 460, { at: off + 130 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, r, s = Math.min(1, W / 2.1), up = out(on(t, 80, 560)), come = Math.pow(on(t, 640, wide), 1.9), g = Math.pow(on(t, off, land), 1.5), fw = 1.75 * s, fh = fw * 0.625, bigH = Math.max(H + 1.2, (W + 0.9) * 0.625), hw = mix(fw, bigH / 0.625, come), hh = mix(fh, bigH, come), n = 56; cloth = cloth || flag();
        if (t < wide) {
          sky(c, W, H, m, ['#00101f', '#013a6b', '#69be28']);
          // floodlights
          [-1, 1].forEach(function (e) { var x = e * W * 0.82, y = m - H * 0.62; limb(c, dark, [[x, y], [x, m + H]], 0.09); poly(c, 'rgba(230,255,210,.14)', [[x - 0.35, y], [x + 0.35, y], [x - e * W * 1.1 + 1.1, m + H], [x - e * W * 1.1 - 1.1, m + H]]); c.fillStyle = dark; c.fillRect(x - 0.42, y - 0.34, 0.84, 0.5); for (i = 0; i < 8; i++) dot(c, '#f4ffe6', x - 0.3 + i % 4 * 0.2, y - 0.2 + (i >> 2) * 0.22, 0.075); });
        }
        // the flag in slices: each one rides the wave, and the ones on the way down are darker
        function edge(i) { var late = 1 - i / n; return -hw + i * hw * 2 / n + Math.pow(on(t, off + late * 170, land - 60 + late * 60), 1.6) * (hw * 2 + W + 2); }
        var cy = mix(mix(m + H + fh, m - H * 0.16, up), m, come), amp = mix(0.13, 0.3, come) * (1 + g * 2.5);
        if (t < wide) { limb(c, dark, [[-fw - 0.06, m - H * 0.16 - fh - 0.25], [-fw - 0.06, m + H]], 0.1); dot(c, green, -fw - 0.06, m - H * 0.16 - fh - 0.3, 0.11); }
        for (i = 0; i < n; i++) {
          var v = i / (n - 1), late = 1 - v, go = Math.pow(on(t, off + late * 170, land - 60 + late * 60), 1.6), ph = v * 8 - t / 85, free = mix(Math.min(1, v * 3), 1, come), x0 = edge(i), sw = edge(i + 1) - x0 + 0.02, wave = amp * free * (1 + go * 3), y0 = cy + Math.sin(ph) * wave - go * 1.2; if (sw < 0.021 || x0 > W + 0.6 || x0 < -W - 0.6 - sw) continue;
          c.save(); c.transform(1, Math.cos(ph) * wave * 8 / n / Math.max(0.02, sw), 0, 1, x0, y0); c.drawImage(cloth, i * 960 / n, 0, 960 / n, 600, 0, -hh, sw, hh * 2); r = Math.cos(ph) * free; if (Math.abs(r) > 0.15) { c.fillStyle = r > 0 ? 'rgba(0,8,20,' + r * 0.32 + ')' : 'rgba(255,255,255,' + -r * 0.13 + ')'; c.fillRect(0, -hh, sw, hh * 2); } c.restore();
        }
        // the crowd, three rows of heads and arms, all jumping
        if (t < wide) for (r = 0; r < 3; r++) { var cnt = Math.ceil(W * 2 / (0.42 + r * 0.1)) + 1, col = ['#02305a', '#001f3d', dark][r], by = m + H * (0.52 + r * 0.2) + come * 2.4; c.fillStyle = col; c.fillRect(-W - 0.4, by + 0.25, W * 2 + 0.8, H + 1); for (i = 0; i < cnt; i++) { var x = -W + (i + (r % 2) * 0.5) * (0.42 + r * 0.1), q = 0.8 + r * 0.22, hop = Math.abs(Math.sin(t / 95 + rnd(i + r * 40) * 1.2 + r)) * 0.17 * q, y = by - hop, arm = rnd(i + r * 17); dot(c, col, x, y, 0.13 * q, 0.15 * q); limb(c, col, [[x, y + 0.3 * q], [x, y + 0.9]], 0.32 * q); [-1, 1].forEach(function (e) { if (arm > 0.72 && e > 0) return; limb(c, col, [[x + e * 0.12 * q, y + 0.24 * q], [x + e * 0.24 * q, y - 0.04 * q], [x + e * (0.17 + Math.sin(t / 95 + i) * 0.04) * q, y - 0.36 * q]], 0.085 * q); }); } }
        wake(c, t, W, H, m);
      });
      [200, 500, 800].forEach(k.shake); k.shake(off);
    },
    // through the twisting tunnels of a gold mine into the daylight at the far end, which fills the screen, and the logo comes out of the white
    SF: function (k) {
      var land = 1760, down = 1590, L = 15.02, f = 1.25;
      // how far in you are: one steady speed, easing off just before the way out so the daylight grows evenly
      function far(t) { var a = 1000, left = 3.4; return L + 0.4 - (t < a ? left + (L + 0.4 - left) * (1 - t / a) : left * Math.exp(-(t - a) * (L + 0.4 - left) / a / left)); }
      function bend(z) { return Math.sin(z * 0.52) * 1.5 * Math.pow(on(z, L, 3), 0.8); }
      film(k, down, function (c, t, W, H, m) {
        var i, j, z, q, x, y, run = far(t), g = Math.max(1, H / 2.1), D = Math.hypot(W, H), glow;
        full(c, W, H, m, '#fff'); c.save(); c.rotate((bend(run + 1.4) - bend(run)) * -0.09);
        function at(Z) { return (bend(Z) - bend(run)) * f / Math.max(0.2, Z - run); }
        // the rock, cut out like paper: each layer has a hole you ride through, the far ones lit by the way out
        for (i = 19; i >= 0; i--) {
          z = 0.5 + i * 0.78; if (z - run < 0.12) continue; q = f / (z - run); x = at(z); y = 0;
          var d = on(z - run, 0, 8.5), col = ['#1d0a08', '#3a120d', '#5e1c12', '#8a2c14', '#b9501a', '#e58a2a', '#ffbf4a'][Math.min(6, Math.floor(d * 7))];
          c.fillStyle = col; c.beginPath(); c.rect(-W - 1.6, m - H - 1.6, W * 2 + 3.2, H * 2 + 3.2);
          for (j = 0; j < 14; j++) { var a = -j * 0.4488, r = 1 + (rnd(i * 14 + j) - 0.5) * 0.22; c[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.4 * q, y + Math.sin(a) * r * 1.12 * g * q); } c.closePath(); c.fill('evenodd');
          // gold in the walls
          for (j = 0; j < 5; j++) { a = rnd(i * 5 + j) * 6.28; r = 1.32 + rnd(i + j * 3) * 0.5; var gx = x + Math.cos(a) * r * 1.4 * q, gy = y + Math.sin(a) * r * 1.12 * g * q, s = (0.07 + rnd(j + i) * 0.07) * q; poly(c, '#ffc02e', [[gx - s, gy], [gx - s * 0.3, gy - s], [gx + s, gy - s * 0.4], [gx + s * 0.7, gy + s * 0.7], [gx - s * 0.5, gy + s * 0.8]]); poly(c, '#fff0b0', [[gx - s * 0.4, gy - s * 0.2], [gx - s * 0.1, gy - s * 0.7], [gx + s * 0.4, gy - s * 0.4]]); }
          // a timber frame every other layer
          if (i % 2) { var w = 1.12 * q, top = y - 0.92 * g * q, bot = y + 0.98 * g * q, b = 0.11 * q; [['#1a0705', 0.035 * q], [d < 0.35 ? '#8a5527' : '#c07a35', 0]].forEach(function (l) { c.fillStyle = l[0]; [-1, 1].forEach(function (e) { c.fillRect(x + e * w - b - l[1], top - l[1], (b + l[1]) * 2, bot - top + l[1] * 2); }); c.fillRect(x - w * 1.18 - l[1], top - b - l[1], w * 2.36 + l[1] * 2, b * 2 + l[1] * 2); }); }
        }
        c.restore();
        // the daylight swallows everything
        q = 1.75 * f / (L + 0.4 - run); q *= 1 + on(t, 1350, down - 40) * 2; x = (bend(L + 0.4) - bend(run)) * f / (L + 0.4 - run); glow = c.createRadialGradient(x, 0, 0, x, 0, q); glow.addColorStop(0, '#fff'); glow.addColorStop(0.4, '#fff'); glow.addColorStop(1, 'rgba(255,255,255,0)'); full(c, W, H, m, glow);
        wake(c, t, W, H, m);
      });
      reveal(k, down - 30, land + 170, '#fff,#fff', 0.78, 420, { at: land - 90, fade: true, ease: 'ease-out' });
    },
    // a pirate ship sails into the sunset, the kraken's arms rise round it, more of them close in from every side until the screen is black, then they all let go of the logo
    TB: function (k) {
      var land = 1800, dark = 1240, ink = '#140808';
      // one arm, from its thick end at x, y, heading a, len long and w thick, curling by curl at the end
      function arm(c, x, y, a, len, w, curl, t, far) {
        var i, n = 18, L = [], R = [], C = [], h, u, r; if (len < 0.05) return;
        for (i = 0; i <= n; i++) { u = i / n; h = a + curl * u * u * u + Math.sin(u * 4.2 - t / 135 + a * 3) * 0.3 * u; r = w * Math.pow(1 - u, 0.72) * 0.5 + 0.012; L.push([x - Math.sin(h) * r, y + Math.cos(h) * r]); R.unshift([x + Math.sin(h) * r, y - Math.cos(h) * r]); C.push([x, y, h, r]); x += Math.cos(h) * len / n; y += Math.sin(h) * len / n; }
        c.strokeStyle = far || '#ff7900'; c.lineJoin = 'round'; c.lineWidth = far ? 0.02 : 0.05; c.beginPath(); L.concat(R).forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.stroke(); c.fillStyle = ink; c.fill();
        var d = curl > 0 ? 1 : -1; C.forEach(function (p, i) { if (i < 1 || p[3] < 0.03) return; var X = p[0] - Math.sin(p[2]) * p[3] * 0.55 * d, Y = p[1] + Math.cos(p[2]) * p[3] * 0.55 * d; dot(c, '#d50a0a', X, Y, p[3] * 0.3, p[3] * 0.26, p[2]); dot(c, '#ff9a6b', X, Y, p[3] * 0.13, p[3] * 0.11, p[2]); });
      }
      reveal(k, dark, land + 40, '#fff,#ffe3d6 32%,#ff7a55 70%,#d50a0a', 0.86, 460, { at: dark + 110 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, y, a, D = Math.hypot(W, H) + 0.4, s = Math.min(1, W / 2.3), sea = m + H * 0.4, sink = on(t, 860, dark), x = mix(-W - 2.4, 0, out(on(t, 40, 640))), grab = ease(on(t, 480, 820)), back = Math.pow(on(t, dark + 30, land), 1.35);
        if (t < dark) {
          sky(c, W, H, m, ['#4a0508', '#c4161c', '#ff8a3c']); dot(c, '#ffb057', 0, sea - 0.35, 1.45 * s); dot(c, '#ffe0a3', 0, sea - 0.35, 1.2 * s);
          for (i = 0; i < 5; i++) { a = (i - 2) * 0.72; arm(c, a * s + (i - 2) * 0.12, sea + 0.75, -1.571 + (i - 2) * 0.09, (2.5 + rnd(i) * 0.9) * s * grab, 0.42 * s, (i < 2 ? 1 : i === 2 ? 2 : -1) * 2.9, t + i * 90, '#ff7900'); }
          // the ship
          c.save(); c.translate(x, sea + 0.1 + sink * sink * 2.6); c.rotate(Math.sin(t / 160) * 0.05 + sink * 0.5); c.scale(s, s);
          path(c, ink, 'M-1.35 -.62L-.95 -.6L-.9 -.28L.85 -.28L1.35 -.5C1.25 0 1.05 .3 .8 .45L-1.05 .45C-1.25 .2 -1.35 -.1 -1.35 -.62Z'); limb(c, ink, [[1.1, -0.38], [1.75, -0.72]], 0.06);
          [[-0.62, 1.5, 0.42], [0.02, 1.95, 0.52], [0.62, 1.45, 0.4]].forEach(function (q) { limb(c, ink, [[q[0], -0.3], [q[0], -0.3 - q[1]]], 0.06); [0.42, 0.78].forEach(function (v, j) { var w = q[2] * (1 - j * 0.25), Y = -0.3 - q[1] * v, h = q[1] * 0.3; c.fillStyle = ink; c.beginPath(); c.moveTo(q[0] - w, Y - h / 2); c.lineTo(q[0] + w, Y - h / 2); c.quadraticCurveTo(q[0] + w + 0.16, Y, q[0] + w * 1.08, Y + h / 2); c.lineTo(q[0] - w * 0.92, Y + h / 2); c.quadraticCurveTo(q[0] - w + 0.16, Y, q[0] - w, Y - h / 2); c.fill(); }); });
          poly(c, '#d50a0a', [[0.02, -2.25], [0.55, -2.18 + Math.sin(t / 60) * 0.04], [0.42, -2.06], [0.56, -1.94 + Math.sin(t / 60) * 0.04], [0.02, -1.98]]); c.restore();
          for (i = 2; i < 5; i++) arm(c, (i - 3) * 1.25 * s, sea + 0.95, -1.571 - (i - 3) * 0.2, 2.3 * s * grab, 0.5 * s, (i === 3 ? -1 : 3 - i) * 3.6, t + i * 200, '#ff7900');
          for (i = 0; i < 4; i++) { c.fillStyle = ['#7a0f12', '#5a0b0e', '#3d080a', ink][i]; y = sea + 0.3 + i * i * 0.1 + i * 0.22; c.beginPath(); c.moveTo(-W - 0.3, m + H + 0.5); for (j = -12; j <= 12; j++) c.lineTo(j * W / 11, y + Math.sin(j * 1.15 + t / 160 * (i % 2 ? 1 : -1) + i) * 0.07); c.lineTo(W + 0.3, m + H + 0.5); c.fill(); }
        }
        // ink fills the gaps while the arms are closed, and opens again from the middle
        if (t > 1010 && t < dark) { c.fillStyle = ink; c.beginPath(); c.rect(-W - 0.3, m - H - 0.4, W * 2 + 0.6, H * 2 + 0.8); a = (1 - ease(on(t, 1010, dark - 20))) * D * 1.05; c.ellipse(0, m, a, a, 0, 0, 7); c.fill('evenodd'); }
        if (t >= dark) { c.fillStyle = ink; c.beginPath(); c.rect(-W - 0.3, m - H - 0.4, W * 2 + 0.6, H * 2 + 0.8); a = back * (D + 0.8); for (i = 0; i <= 60; i++) { j = i * 0.10472; y = a * (1 + 0.12 * Math.sin(j * 7 + t / 110)); c[i ? 'lineTo' : 'moveTo'](Math.cos(j) * y, m * (1 - back) + Math.sin(j) * y); } c.fill('evenodd'); }
        for (i = 0; i < 14; i++) { a = i * 0.4488 + 0.15; j = i * 5 % 14 * 22; y = t < dark ? out(on(t, 700 + j, 1010 + j)) : 1 - back * 1.05; if (y > 0) arm(c, Math.cos(a) * D, m + Math.sin(a) * D, a + 3.1416, y * D * 1.25, 1.25, (i % 2 ? 1 : -1) * 2.4, t + i * 70); }
        wake(c, t, W, H, m);
      });
      k.shake(520); k.shake(860); k.shake(1180);
    },
    // a shadow fist punches up through the ground with a sword in it, fire runs up the blade in flat tongues, spreads over the whole screen, and burns off upwards to leave the logo
    TEN: function (k) {
      var land = 2400, up = 420, clang1 = 1080, lit = 1200, full1 = 1860, off = 1940, ink = '#0a1428', fire = ['#c8102e', '#ff5a1f', '#ff9a2a', '#ffd45a'];
      reveal(k, full1, land + 40, '#fff,#e6f1fc 32%,#7db4e6 72%,#0c2340', 0.86, 460, { at: off + 130 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, s = Math.min(0.95, W / 1.6), ground = m + H * 0.62, rise = out(on(t, up, up + 260)), y = mix(ground + 4.6 * s, ground - 0.35 * s, rise), burn = on(t, lit, lit + 420), grow = ease(on(t, 1480, full1)), g = Math.pow(on(t, off, land), 1.5), quake = t < up + 200 ? Math.sin(t / 17) * 0.02 : 0, u;
        // a row of flames: tops at height yy, a tall; if low is given its underside is ragged too
        function flames(col, yy, a, w, ph, low) { var n = Math.ceil((W + 0.6) / w), P; c.fillStyle = col; c.beginPath(); c.moveTo(-n * w, low === undefined ? m + H + 1 : low); for (j = -n; j < n; j++) { var q = 0.55 + 0.45 * Math.sin(ph + j * 2.4 + t / 95), x = j * w; c.quadraticCurveTo(x + w * 0.05, yy + a * 0.1, x + w * (0.5 + 0.16 * Math.sin(ph + j + t / 130)), yy - a * q); c.quadraticCurveTo(x + w * 0.62, yy + a * 0.25, x + w, yy + a * 0.35); } if (low === undefined) c.lineTo(n * w, m + H + 1); else for (j = n; j > -n; j--) { P = j * w; c.quadraticCurveTo(P - w * 0.1, low + a * 0.1, P - w * 0.5, low + a * (0.3 + 0.5 * rnd(j + 20))); c.quadraticCurveTo(P - w * 0.7, low - a * 0.1, P - w, low); } c.closePath(); c.fill(); }
        if (t < full1 + 20) {
          sky(c, W, H, m, ['#0c2340', '#2f69ab', '#a9d0f2']); u = Math.min(1.35, W * 0.8); dot(c, 'rgba(234,245,255,.25)', 0, m - H * 0.2, u * 1.2); dot(c, '#eaf5ff', 0, m - H * 0.2, u);
          for (i = -5; i < 6; i++) poly(c, '#214a7c', [[i * W * 0.24 - W * 0.22, ground + 0.1], [i * W * 0.24, ground - 0.5 - rnd(i + 6) * 0.6], [i * W * 0.24 + W * 0.22, ground + 0.1]]);
          c.save(); c.translate(quake, 0);
          // the sword, then the fist round its grip and the arm under it
          c.save(); c.translate(0, y); c.scale(s, s);
          if (burn) [[0, 0.78], [1, 0.6], [2, 0.42], [3, 0.26]].forEach(function (l) { var top = -0.95 - burn * 2.7, A = [], B = []; for (j = 0; j <= 30; j++) { var v = j / 30, wob = Math.sin(v * 7 - t / 70 + l[0]) * 0.12 * v, w = l[1] * Math.pow(1 - v, 0.7) * (0.8 + 0.2 * Math.sin(v * 13 - t / 50 + l[0] * 2)) * Math.min(1, burn * 4), Y = -0.85 + (top + 0.85) * v * (1 - l[0] * 0.07); A.push([-w + wob, Y]); B.unshift([w + wob, Y]); } poly(c, fire[l[0]], A.concat(B)); });
          [[ink, 0.06], ['#d5e6f5', 0]].forEach(function (l) { var e = l[1]; poly(c, l[0], [[-0.14 - e, -0.8], [-0.12 - e, -2.45], [0, -2.8 - e * 2], [0.12 + e, -2.45], [0.14 + e, -0.8]]); }); poly(c, '#8fb6d9', [[0, -0.8], [0, -2.8], [0.12, -2.45], [0.14, -0.8]]);
          limb(c, ink, [[-0.62, -0.8], [0.62, -0.8]], 0.26); limb(c, '#c8102e', [[-0.62, -0.8], [0.62, -0.8]], 0.15); 
          // the arm and the fist, one shadow with four knuckles down its side; only thin lines for the fingers and the thumb across them
          path(c, ink, 'M-.4 -.52C-.3 -.68 .26 -.7 .4 -.62C.53 -.57 .53 -.43 .46 -.39C.55 -.34 .55 -.2 .47 -.16C.54 -.11 .53 .03 .45 .06C.5 .11 .47 .25 .37 .28C.31 .4 .3 .5 .32 .62L.66 5L-.66 5L-.34 .62C-.34 .46 -.43 .32 -.48 .12C-.55 -.14 -.53 -.36 -.4 -.52Z');
          c.strokeStyle = '#4b92db'; c.lineWidth = 0.03; c.lineCap = 'round'; c.stroke(new Path2D('M.4 -.385C.3 -.375 .24 -.38 .17 -.385M.41 -.16C.3 -.15 .16 -.15 .06 -.15M.39 .06C.26 .07 .08 .06 -.05 .05M-.14 .24C-.1 .06 .02 -.08 .12 -.22C.2 -.34 .1 -.46 -.03 -.39C-.17 -.31 -.26 -.22 -.38 -.2')); c.restore();
          // the ground: it cracks, bulges and breaks open
          var swell = on(t, 120, up) * 0.28 * (1 - rise * 0.4); c.fillStyle = ink; c.beginPath(); c.moveTo(-W - 0.5, m + H + 0.6); c.lineTo(-W - 0.5, ground); c.lineTo(-1.5 * s, ground); if (rise) { [[-0.95, -0.2], [-0.85, -0.42], [-0.62, -0.1], [0.62, -0.12], [0.8, -0.46], [0.98, -0.16]].forEach(function (q) { c.lineTo(q[0] * s, ground + q[1] * s); }); } else c.quadraticCurveTo(0, ground - swell * 2, 1.5 * s, ground); c.lineTo(1.5 * s, ground); c.lineTo(W + 0.5, ground); c.lineTo(W + 0.5, m + H + 0.6); c.fill();
          [[-1, 0.9], [1, 0.8], [-1, 0.35], [1, 0.3]].forEach(function (q, n) { u = on(t, 80 + n * 70, 380 + n * 60); if (u) limb(c, '#4b92db', times2(6, function (j, v) { return [q[0] * v * u * (1.1 + n * 0.35) * s, ground + 0.12 + v * u * q[1] * 0.7 + (j % 2 ? 0.05 : -0.05)]; }), 0.035); });
          // rocks thrown up
          u = on(t, up, up + 760); if (u && u < 1) for (i = 0; i < 18; i++) { var e = i % 2 ? 1 : -1, x = e * (0.3 + u * (0.6 + rnd(i) * 2.6)) * s, Y = ground - Math.sin(Math.min(1, u * (1 + rnd(i + 3) * 0.4)) * 3.14) * (0.9 + rnd(i + 7) * 2) * s, r = 0.09 + rnd(i + 11) * 0.17; c.save(); c.translate(x, Y); c.rotate(i + u * 6 * e); poly(c, i % 3 ? ink : '#214a7c', [[-r, -r * 0.4], [-r * 0.2, -r], [r * 0.9, -r * 0.5], [r * 0.8, r * 0.6], [-r * 0.4, r * 0.9]]); c.restore(); }
          // a glint as the sword locks, and then it catches fire
          u = on(t, clang1 - 40, clang1 + 170); if (u && u < 1) { c.save(); c.translate(0, y - 2.4 * s); c.rotate(u); var gl = Math.sin(u * 3.14) * 0.75 * s; poly(c, '#fff', times2(8, function (i) { var a = i * 0.7854, q = i % 2 ? gl * 0.16 : gl; return [Math.sin(a) * q, -Math.cos(a) * q]; })); c.restore(); } c.restore();
        }
        // the fire takes the whole screen from below, then burns off at the top
        if (grow) [0, 1, 2, 3, 2, 1, 2, 3, 1].forEach(function (f, l) { var top = mix(m + H + 1, m - H - 1.2, grow) + l * H * 0.3 - g * 1.2, low = t < off ? undefined : m + H + 1.3 - Math.pow(on(t, off, land), 1.4) * (H * 2 + 3.2) - (l % 4) * 0.12; if (low === undefined || top < low - 0.9) flames(fire[f], top, 0.95, 0.85 - l % 3 * 0.09, l * 1.7, low); });
        for (i = 0; i < 24; i++) { u = (t / 620 + rnd(i)) % 1; if (t > lit + 200 && g < 0.9) dot(c, i % 2 ? '#ffd45a' : '#ff9a2a', (rnd(i + 30) * 2 - 1) * W * (0.25 + 0.75 * grow) + Math.sin(t / 130 + i) * 0.08, m + H - u * (H * 2 + 0.3), 0.035 * (1 - u) + 0.012); }
        wake(c, t, W, H, m);
      });
      [60, 210, 350, up + 40, up + 160, clang1].forEach(k.shake);
    },
    // a steel radar scope picks up a target, locks on, and the glass bursts to show what it found
    WAS: function (k) {
      var R = 900, gold = '#FFB612', G = R * 0.8, small = Math.min(1, innerHeight / (R * k.zoom) * 1.05, innerWidth / (R * k.zoom) * 1.15);
      k.near(k.pic('scope', R, R), 0, [[0, 0, 0.3, -30, 0], [0, 0, small, 0, 1, 0.16], [0, 0, small, 0, 1, 0.995], [0, 0, small, 0, 0]], 1000, 60, { under: true, ease: 'ease-out' });
      k.near(k.box(G, G, 'border-radius:50%;background:conic-gradient(transparent 0 68%,rgba(255,150,18,.1) 72%,rgba(255,205,90,.8) 99.4%,#fff 100%)'), 0, [[0, 0, small, -90, 0], [0, 0, small, -40, 1, 0.08], [0, 0, small, 590, 1, 0.98], [0, 0, small, 600, 0]], 910, 150, { under: true, ease: 'linear' });
      [[-1.3, -0.8, 260], [1.1, -1.1, 360], [1.5, 0.7, 480], [-0.9, 1.2, 600], [-1.5, 0.4, 700]].forEach(function (b) { k.near(k.box(60, 60, 'border-radius:50%;background:radial-gradient(closest-side,#fffbe6 18%,rgba(255,190,40,.8) 34%,rgba(255,140,0,.25) 65%,transparent)'), 0, [[b[0] * small, b[1] * small, 0.2, 0, 0], [b[0] * small, b[1] * small, 1.5, 0, 1, 0.15], [b[0] * small, b[1] * small, 1, 0, 0.7, 0.5], [b[0] * small, b[1] * small, 1, 0, 0]], Math.min(700, 1050 - b[2]), b[2]); });
      k.near(k.box(150, 150, 'border-radius:50%;background:radial-gradient(closest-side,#fff 22%,rgba(255,190,40,.9) 34%,rgba(255,120,0,.3) 62%,transparent)'), 0, [[0, 0, 0, 0], [0, 0, 1.2, 0, 1, 0.25], [0, 0, 0.7, 0, 1, 0.5], [0, 0, 1.4, 0, 1, 0.8], [0, 0, 4, 0, 0]], 560, 480);
      // the lock: four steel corners spin in, blink twice
      times(4, function (i) {
        var x = i % 2 ? 1 : -1, y = i > 1 ? 1 : -1, c = k.box(92, 92, 'filter:drop-shadow(0 0 9px ' + gold + ')');
        c.appendChild(k.box(92, 92, 'margin:0;background:linear-gradient(135deg,#fff,#ffd978 40%,#a8740c);clip-path:polygon(' + [[0, 0], [100, 0], [100, 16], [16, 16], [16, 100], [0, 100]].map(function (p) { return (x < 0 ? p[0] : 100 - p[0]) + '% ' + (y < 0 ? p[1] : 100 - p[1]) + '%'; }).join() + ')'));
        k.near(c, 0, [[x * 2.6, y * 1.7, 1.3, x * y * 60, 0], [x * 0.72, y * 0.72, 1, 0, 1, 0.35], [x * 0.78, y * 0.78, 1, 0, 0.2, 0.42], [x * 0.72, y * 0.72, 1, 0, 1, 0.49], [x * 0.78, y * 0.78, 1, 0, 0.2, 0.56], [x * 0.72, y * 0.72, 1, 0, 1, 0.63], [x * 1.05, y * 0.95, 1, 0, 1, 0.8], [x * 1.9, y * 1.5, 1.2, 0, 0]], 1050, 520);
      });
      // it blows apart in wedges
      times(9, function (i) {
        var a = i * 0.698, b = a + 0.698, m = (a + b) / 2, p = k.pic('scope', R, R), at = function (q, r) { return 50 + Math.cos(q) * r + '% ' + (50 + Math.sin(q) * r) + '%'; }; p.style.clipPath = 'polygon(' + [at(m, 6 + i % 3 * 5), at(a, 34), at(a - 0.05, 72), at(b - 0.05, 72), at(b, 34)].join() + ')';
        k.near(p, 0, [[0, 0, small, 0, 1], [Math.cos(m) * 1.6, Math.sin(m) * 1.4, small * 1.15, (i % 2 ? 1 : -1) * 24, 1, 0.4], [Math.cos(m) * 4.6, Math.sin(m) * 3.6 + 1.4, small * 1.4, (i % 2 ? 1 : -1) * 70, 0]], 720, 1045, { ease: OUT, gone: true });
      });
      times(26, function (i) { var a = i * 0.2417, r = 1.3 + i % 4 * 0.6, s = 14 + i % 3 * 12; k.near(k.box(s, s * 1.6, 'background:linear-gradient(130deg,rgba(255,255,255,.95),rgba(255,190,90,.35) 45%,rgba(120,20,20,.8));clip-path:polygon(' + (i % 2 ? '40% 0,100% 60%,0 100%' : '0 10%,100% 0,60% 100%') + ')'), 0, [[Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.6, a * 57], [Math.cos(a) * r, Math.sin(a) * r * 0.8, 1, a * 57 + 200, 1, 0.45], [Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.8 + 1.5, 0.9, a * 57 + 420, 0]], 850, 1050, { ease: OUT, gone: true }); });
      k.flash(1050); k.shake(1080);
      k.logo([[0, 0, 0.7, 0, 0], [0, 0, 0.8, 0, 1, 0.2], [0, 0]], 420, 1040, OUT);
    }
  };

  var pics = {}, baked = {}, PIC = /web\/props\/(\w+)\.webp/;
  function preload() { PROPS.forEach(function (p) { if (!pics[p]) { pics[p] = new Image(); pics[p].src = 'web/props/' + p + '.webp'; } }); }

  // The browser redoes a CSS filter on every frame. So a tinted picture is swapped for one that is already that color.
  // Glows stay as they are, since they reach outside the picture. Safari can't filter a canvas, so there everything stays.
  function tinted(el) {
    var f = el.style.filter, pic = el.tagName === 'IMG' ? el : el.querySelector(':scope>img'), m = PIC.exec(pic ? pic.src : el.style.backgroundImage), src = m && pics[m[1]];
    if (!src || !src.naturalWidth || !f || /drop-shadow|none/.test(f)) return null;
    f = f.replace(/blur\(([\d.]+)px\)/, function (all, px) { return 'blur(' + (px * src.naturalHeight / parseFloat(el.style.height)).toFixed(1) + 'px)'; });
    return { el: el, pic: pic, src: src, filter: f, key: m[1] + f };
  }
  function tints() { return [].concat.apply([], [].slice.call(arguments).map(function (s) { return [].slice.call(s.querySelectorAll('[style*="filter"]')).map(tinted).filter(Boolean); })); }

  // Makes a team's tinted pictures ahead of its scene, by building the scene off the page. Resolves when they are ready.
  function prepare(team) {
    var box = document.createElement('div'), panel = box.appendChild(document.createElement('div')), layer = document.createElement('div'), logo = panel.appendChild(document.createElement('div'));
    // It isn't on the page, so say where the real logo will be
    logo.getBoundingClientRect = function () { var w = Math.min(280, innerHeight * 0.36, innerWidth * 0.48); return { left: (innerWidth - w) / 2, top: innerHeight * 0.2, width: w }; };
    preload(); play(team, layer, logo, panel);
    layer.querySelectorAll('*').forEach(function (el) { var m = PIC.exec(el.src || el.style.backgroundImage); if (m && pics[m[1]]) pics[m[1]].decode().catch(function () {}); });
    return tints(layer, panel).reduce(function (last, t) {
      return last.then(function () {
        if (baked[t.key]) return;
        var c = document.createElement('canvas'), x = c.getContext('2d'); if (!('filter' in x)) return;
        c.width = t.src.naturalWidth; c.height = t.src.naturalHeight; x.filter = t.filter; x.drawImage(t.src, 0, 0);
        return new Promise(function (done) { c.toBlob(function (b) { var i = pics[t.key] = new Image(); i.src = baked[t.key] = URL.createObjectURL(b); i.onload = i.onerror = done; }); });
      });
    }, Promise.resolve());
  }

  // Plays a team's scene around its logo. Everything it adds sits in layer, so emptying layer cleans up.
  function play(team, layer, logo, panel) {
    var box = logo.getBoundingClientRect(), W = innerWidth / 2, H = innerHeight / 2, L = box.width, U = L * 0.68;
    var zoom = Math.max(0.5, Math.min(1, innerWidth / 900));
    var stage = document.createElement('div'); stage.className = 'stage';
    stage.style.left = box.left + L / 2 + 'px'; stage.style.top = box.top + L / 2 + 'px'; layer.replaceChildren(stage);
    function frames(list, ux, uy, o) {
      return list.map(function (f) {
        var s = f[2] === undefined ? 1 : f[2], x = (o.mirror ? -f[0] : f[0]) * ux;
        var out = { transform: 'translate(' + x + 'px,' + f[1] * uy + 'px) rotate(' + (f[3] || 0) + 'deg) scale(' + (o.flip ? -s : s) + ',' + s + ')', opacity: (f[4] === undefined ? 1 : f[4]) * (o.fade || 1) };
        if (f[5] !== undefined) out.offset = f[5];
        return out;
      });
    }
    // Same as stage but under the logo
    var under = document.createElement('div'); under.className = 'stage'; under.style.left = under.style.top = '50%'; logo.parentNode.insertBefore(under, logo);
    var land = LAND[team], far = 2.2 * Math.hypot(innerWidth, innerHeight), dark = document.createElement('div'), iris = document.createElement('div');
    dark.style.cssText = iris.style.cssText = 'width:' + far + 'px;height:' + far + 'px;margin:' + -far / 2 + 'px';
    dark.style.background = '#020405'; iris.style.background = 'var(--bg)'; iris.style.borderRadius = '50%'; iris.style.boxShadow = 'inset 0 0 0 40px var(--turf)';
    under.append(dark, iris); panel.style.setProperty('--name', land + NAME + 'ms');
    dark.animate([{ opacity: 1 }, { opacity: 1, offset: 0.999 }, { opacity: 0 }], { duration: land + 456, fill: 'both' });
    iris.animate([{ transform: 'scale(0)', opacity: 1, easing: 'ease-out' }, { transform: 'scale(1)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 0 }], { duration: 760, delay: land, fill: 'both' });
    // Until the black lifts nobody can see the page behind, so don't blur it or fade its colors. Both are redone on every frame.
    var sharp = { backdropFilter: 'none', webkitBackdropFilter: 'none' }, root = document.documentElement.style;
    panel.parentNode.animate([sharp, sharp], land + 456);
    if (panel.isConnected) { root.transition = 'none'; requestAnimationFrame(function () { requestAnimationFrame(function () { root.transition = ''; }); }); }
    function move(ux, uy) {
      return function (prop, size, list, ms, delay, o) {
        o = o || {};
        var el = typeof prop === 'string' ? picture(prop) : prop;
        if (size) { el.style.width = el.style.height = size * zoom + 'px'; el.style.margin = -size * zoom / 2 + 'px'; }
        if (o.flap) { // wings beat inside the moving wrapper
          var bird = el; el = k.box(0, 0, ''); bird.style.position = 'absolute'; el.appendChild(bird);
          bird.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.55)' }], { duration: o.flap, iterations: 40, direction: 'alternate', easing: 'ease-in-out' });
        }
        (o.under ? under : stage).appendChild(el);
        // 'backwards' parks a prop on its first frame, which is off screen or invisible, until its turn
        el.animate(frames(list, ux, uy, o), { duration: ms, delay: delay, easing: o.ease || 'ease-in-out', fill: o.gone ? 'none' : 'both' });
        if (o.gone) el.style.opacity = 0;
      };
    }
    function picture(name, filter) { var i = document.createElement('img'); i.src = 'web/props/' + name + '.webp'; i.alt = ''; i.style.objectFit = 'contain'; i.style.filter = filter || ''; return i; }
    var hits = []; // when it shakes, for the music
    var k = {
      aspect: W / H, go: move(W, H), near: move(U, U),
      box: function (w, h, css) { var d = document.createElement('div'); d.style.cssText = 'box-sizing:border-box;width:' + w * zoom + 'px;height:' + h * zoom + 'px;margin:' + -h * zoom / 2 + 'px ' + -w * zoom / 2 + 'px;' + css; return d; },
      silver: function (n) { return picture(n, 'grayscale(1) brightness(1.35)'); },
      black: function (n) { return picture(n, 'grayscale(1) brightness(0.4) drop-shadow(0 0 12px var(--turf))'); },
      tint: function (n) { return picture(n, 'grayscale(1) brightness(5)'); }, // black props would vanish on dark colors
      paint: function (n, filter) { return picture(n, filter); },
      // A picture that isn't square, w by h
      pic: function (name, w, h) { return k.box(w, h, 'background:url(web/props/' + name + '.webp) 50% 50%/100% 100% no-repeat'); },
      // A moving picture: n frames side by side in one file, w by h. ms is one loop, or one single play if it starts at a time.
      // With ms 0 it holds still on frame number start.
      sprite: function (name, n, w, h, ms, css, start) {
        var out = k.box(0, 0, ''), win = k.box(w, h, 'position:absolute;overflow:hidden;' + (css || '')), i = picture(name);
        i.style.cssText = 'filter:none;object-fit:fill;display:block;width:' + n * 100 + '%;height:100%;max-width:none;transform:translateX(' + (ms ? 0 : -100 * start / n) + '%)'; win.appendChild(i); out.appendChild(win);
        if (ms) i.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], { duration: ms, delay: start || 0, easing: 'steps(' + n + ')', iterations: start === undefined ? 40 : 1, fill: start === undefined ? 'none' : 'backwards' });
        if (start !== undefined && ms) { win.style.opacity = 0; win.animate([{ opacity: 1 }, { opacity: 1 }], { duration: ms, delay: start }); }
        return out;
      },
      // The same, but in any order: list is [frame, when it shows] in milliseconds.
      seq: function (name, n, w, h, list) {
        var out = k.sprite(name, n, w, h, 0, '', 0), end = list[list.length - 1][1] + 1;
        out.firstChild.firstChild.animate(list.concat([[list[list.length - 1][0], end]]).map(function (p) { return { transform: 'translateX(' + -100 * p[0] / n + '%)', offset: p[1] / end, easing: 'steps(1)' }; }), { duration: end, fill: 'both' });
        return out;
      },
      // The same, but it plays once and stays on the last frame.
      hold: function (name, n, w, h, ms, start) {
        var out = k.sprite(name, n, w, h, 0, '', 0);
        out.firstChild.firstChild.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + -100 * (n - 1) / n + '%)' }], { duration: ms, delay: start, easing: 'steps(' + (n - 1) + ')', fill: 'both' });
        return out;
      },
      // A heaving sea that rises, stays and drains away. Each layer is [how far down, size, brightness, in front of the logo]. Returns where its surface is.
      swell: function (layers, tint, delay, ms) {
        var low = (innerHeight - k.top) / U, w = Math.max(innerWidth * 1.35, 1500 * zoom) / zoom, h = w / 3.42, y0 = low - h * zoom / U * 0.72;
        layers.forEach(function (l, n) {
          var d = k.pic('swell', w, h), f = []; d.style.marginTop = 0; d.style.transformOrigin = '50% 0'; d.style.filter = tint + ' brightness(' + l[2] + ')';
          times(15, function (i, t) { var up = Math.min(1, t / 0.26, Math.max(0, (1 - t) / 0.28)); f.push([Math.sin(t * 5 + n * 2) * 0.3, y0 + l[0] + (1 - up * up * (3 - 2 * up)) * 4 + Math.sin(t * 10 + n * 1.7) * 0.1 * (n + 1), l[1], Math.sin(t * 10 + n * 1.7 + 1) * 2, i && i < 14 ? 1 : 0]); });
          k.near(d, 0, f, ms, delay, { under: !l[3], ease: 'linear' });
        });
        return y0 + 0.5;
      },
      // Water thrown up from a point
      spray: function (x, y, size, delay) {
        times(8, function (i, t) { var a = -2.6 + t * 2.06, r = size * (0.7 + i % 3 * 0.35), w = 120 * size; k.near(k.sprite('powder', 2, w, w * 0.91, 0, 'opacity:.7', i % 2), 0, [[x, y + 0.3, 0.2, i * 50, 0], [x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.9, 1, i * 50 + 40, 0.75, 0.4], [x + Math.cos(a) * r, y + 0.4, 1.4, i * 50 + 90, 0]], 560, delay + i % 3 * 20, { ease: 'ease-out' }); });
        times(18, function (i, t) { var a = -2.75 + t * 2.36, r = size * (1 + i % 4 * 0.35), s = 7 + i % 3 * 5; k.near(k.box(s, s * 1.5, 'border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,rgba(170,225,245,.75) 45%,rgba(40,110,150,.5))'), 0, [[x, y + 0.2, 0.5, a * 57 + 90], [x + Math.cos(a) * r * 0.65, y + Math.sin(a) * r * 1.6, 1, a * 57 + 90, 1, 0.42], [x + Math.cos(a) * r * 1.1, y + 0.8, 0.8, 180, 0.6]], 800, delay + i % 4 * 20, { ease: 'ease-out', gone: true }); });
      },
      // For what frames can't say: any element with plain browser keyframes. x and y are in near() units.
      raw: function (el, x, y, list, ms, delay, o) {
        o = o || {}; el.style.left = x * U + 'px'; el.style.top = y * U + 'px'; (o.under ? under : stage).appendChild(el);
        el.animate(list, { duration: ms, delay: delay, easing: o.ease || 'linear', fill: 'both' });
      },
      // For scenes that end with the logo already in place: the team's page is simply there behind them, with no circle opening onto it.
      still: function () { var end = land + 760, there = { transform: 'none', opacity: 1 }, not = { transform: 'none', opacity: 0 }; iris.style.borderRadius = 0; iris.style.boxShadow = 'none'; iris.animate([not, Object.assign({ offset: land / end }, not), Object.assign({ offset: land / end }, there), Object.assign({ offset: (land + 460) / end }, there), not], { duration: end, fill: 'both' }); },
      stage: function (el, low) { (low ? under : stage).appendChild(el); }, // puts it in as it is, over the logo or under it
      mark: logo, unit: U, zoom: zoom, size: L, top: box.top + L / 2, // top: how far the logo's middle is from the top of the screen
      logo: function (list, ms, delay, ease) { logo.animate(frames(list, U, U, {}), { duration: ms, delay: delay, easing: ease || 'ease-in-out', fill: 'both' }); },
      ring: function (delay, thick) { k.near(k.box(L / zoom, L / zoom, 'border:' + thick + 'px solid var(--turf);border-radius:50%'), 0, [[0, 0, 0.6, 0, 0], [0, 0, 1.2, 0, 1, 0.2], [0, 0, 5, 0, 0]], 750, delay, { ease: OUT }); },
      shake: function (delay) { hits.push(delay); panel.animate([0, -9, 8, -5, 4, 0].map(function (y) { return { transform: 'translateY(' + y + 'px)' }; }), { duration: 260, delay: delay }); },
      flash: function (delay) { var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0'; layer.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 0.45 }, { opacity: 0 }], { duration: 350, delay: delay }); }
    };
    SCENES[team](k);
    tints(stage, under).forEach(function (t) {
      if (!baked[t.key]) return;
      if (t.pic) t.pic.src = baked[t.key]; else t.el.style.backgroundImage = 'url(' + baked[t.key] + ')';
      t.el.style.filter = 'none';
    });
    return hits;
  }
  return { LAND: LAND, AFTER: AFTER, SCENES: SCENES, PROPS: PROPS, times: times, aim: aim, preload: preload, prepare: prepare, play: play, film: film, img: img, put: put, flat: flat, reveal: reveal, on: on, out: out, rnd: rnd };
})();
if (typeof module !== 'undefined') module.exports = globalThis.FNG_SCENES;
