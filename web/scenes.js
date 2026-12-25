/* One animation per NFL team, played on the turn screen when that team is rolled. In NBA mode web/nba/scenes.js swaps in its own teams.
   A scene moves props (pictures in web/props) and the team's logo. Every frame is
   [x, y, size, turn in degrees, opacity, time from 0 to 1]; the last four can be left out.
   go() measures x and y in half-screens from the logo, near() and logo() in units of two thirds of the logo's width. All props are drawn facing left. */
(typeof window !== 'undefined' ? window : globalThis).FNG_SCENES = (function () {
  'use strict';
  var PROPS = ['baldeagle', 'bighorn', 'blade', 'branch', 'breach', 'buffalo', 'charge', 'claws', 'cloth', 'cord', 'crow', 'eddy', 'falcon', 'fangs', 'fighter', 'fireball', 'flask', 'gate', 'gbrand', 'gjallar', 'glare', 'goldleaf', 'goldpan', 'grizzly', 'hoof', 'iron', 'jaguar', 'jettop', 'ladle', 'lasso', 'lava', 'leather', 'molten', 'moon', 'nugget', 'oldbell', 'oldglory', 'perch', 'plume', 'powder', 'puff', 'redbird', 'rift', 'rock', 'rubble', 'scope', 'shards', 'silverlion', 'sledge', 'storm', 'strike1', 'strike2', 'swell', 'tigerface', 'titanfire', 'titanfist', 'titanlit', 'toonbuffalo', 'toonbull', 'tooncrow', 'toondolphin', 'toonfalcon', 'toonjaguar', 'toonredbird', 'twister', 'whitestar', 'workboot'];
  var IN = 'cubic-bezier(.5,0,.9,.5)', OUT = 'cubic-bezier(.1,.7,.3,1)', POP = 'cubic-bezier(.2,1.6,.4,1)';
  // When each logo lands, in milliseconds. Every scene plays on a black screen until then; the team's color opens out from
  // the logo, the name follows NAME later, and the scene ends AFTER later.
  var NAME = 150, AFTER = 800;
  var LAND = { ARI: 1560, ATL: 1500, BAL: 1640, BUF: 1440, CAR: 1500, CHI: 1740, CIN: 1560, CLE: 1510, DAL: 1700, DEN: 1700, DET: 1620, GB: 1450, HOU: 1640, IND: 1800, JAX: 1620, KC: 1530, LA: 1560, LAC: 1090, LV: 1600, MIA: 1700, MIN: 1560, NE: 1740, NO: 1420, NYG: 1320, NYJ: 1170, PHI: 1240, PIT: 1330, SEA: 1360, SF: 1760, TB: 1800, TEN: 2400, WAS: 1200 };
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
    // black falcons tear past fast, one after the other, slashing the red screen, then two giant feet of talons rake it from top to bottom, and the scratches spread until nothing is left but the logo
    ATL: function (k) {
      var land = 1500, rake = 760, bird = img('toonfalcon'), shade, cuts = [[130, 0.72], [330, 2.42], [520, 0.2]]; // when each pass starts, and its angle
      // a foot, its ankle at 0, 0 and its claw tips 0.75 apart. g closes it, 0 to 1
      function foot(c, g) {
        [['#000', 0.36, 0], ['#33343b', 0.2, 1]].forEach(function (l) {
          limb(c, l[0], [[0, -9], [0, 0]], l[1] * 1.15);
          [-1, 1, -0.33, 0.33].forEach(function (a) {
            var x = a * 0.86, y = 0.42 - Math.abs(a) * 0.3, X = a * 1.14, Y = 0.86 - Math.abs(a) * 0.22;
            if (!l[2]) { c.save(); c.translate(X, Y); c.rotate(a * (g * 0.3 - 0.2)); path(c, '#000', 'M-.2 -.06C-.2 .3 -.1 .62 0 .84C.1 .62 .2 .3 .2 -.06Z'); path(c, '#c3c9cd', 'M-.13 0C-.13 .28 -.06 .5 0 .66C.06 .5 .13 .28 .13 0Z'); c.restore(); }
            limb(c, l[0], [[0, 0], [x, y], [X, Y]], l[1]);
          });
        });
      }
      // one tear along the x axis from x0 to x1, w wide on each side
      function tear(c, x0, x1, y, w) { var j, n = 14; c.beginPath(); c.moveTo(x0, y); for (j = 1; j < n; j++) c.lineTo(mix(x0, x1, j / n), y - w * Math.pow(Math.sin(j / n * 3.14), 0.6) * (j % 2 ? 1 : 0.72)); c.lineTo(x1, y); for (j = n - 1; j > 0; j--) c.lineTo(mix(x0, x1, j / n), y + w * Math.pow(Math.sin(j / n * 3.14), 0.6) * (j % 2 ? 0.72 : 1)); c.closePath(); c.fill(); }
      reveal(k, 100, land + 40, '#fff,#ffdce1 32%,#ea5a72 72%,#a71930', 0.86, 460, { at: rake + 260 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, p, s = Math.min(1, W / 2.5), R = Math.hypot(W, H) + 1, fs = W / 4 / 0.76, g = Math.pow(on(t, rake + 170, land), 1.7), y = mix(m - H - 2.2 * fs, m + H + 2.6 * fs, Math.pow(on(t, rake - 90, rake + 330), 1.25));
        full(c, W, H, m, '#a71930'); for (i = -4; i < 5; i++) poly(c, '#b82039', [[i * 1.7 - 0.5, m + H + 0.9], [i * 1.7 + 0.35, m + H + 0.9], [i * 1.7 + 1.75, m - H - 0.9], [i * 1.7 + 0.9, m - H - 0.9]]);
        // all the white edges first, then all the holes
        ['source-over', 'destination-out'].forEach(function (mode, q) {
          c.globalCompositeOperation = mode; c.fillStyle = '#fff';
          cuts.forEach(function (u) { p = on(t, u[0], u[0] + 170); if (!p) return; c.save(); c.translate(0, m); c.rotate(u[1]); for (i = -1; i < 2; i++) tear(c, -R, -R + p * 2 * R, i * 0.62, (q ? 0.1 : 0.15) * s + g * 0.5); c.restore(); });
          if (t > rake - 90) for (i = 0; i < 8; i++) { var X = (i - 3.5) * W / 4, tip = Math.min(y + 1.4 * fs, m + H + 1.5); if (tip < m - H) continue; c.save(); c.translate(X, 0); c.rotate(1.5708); tear(c, m - H - 1.5, tip, 0, (q ? 0.075 : 0.13) * fs + g * W * 0.24); c.restore(); }
        });
        c.globalCompositeOperation = 'source-over';
        if (t > rake - 90 && y < m + H + 2.5 * fs) [-1, 1].forEach(function (d) { c.save(); c.translate(d * W / 2, y); c.scale(fs, fs); foot(c, 1); c.restore(); });
        shade = shade || flat(bird);
        cuts.forEach(function (u) { p = on(t, u[0] - 80, u[0] + 230); if (!shade || !p || p === 1) return; var d = mix(-R - 2.6, R + 3, p), left = Math.cos(u[1]) < 0; put(c, shade, 6, t / 45 % 6, Math.cos(u[1]) * d, m + Math.sin(u[1]) * d, 4.6 * s, left ? u[1] - 3.142 : u[1], 1, !left); });
        wake(c, t, W, H, m);
      });
      cuts.forEach(function (u) { k.shake(u[0] + 60); }); k.shake(rake + 20); k.shake(rake + 130);
    },
    // black ravens wait on a dead branch in front of a huge moon, the whole flock takes off at you until the screen is black with wings, and they scatter off the logo, right where the moon was
    BAL: function (k) {
      var land = 1640, up = 600, shut = 1160, ink = '#0a0414', bird = img('tooncrow'), shade, sit = [-0.92, -0.73, -0.55, -0.38, -0.2, 0.06, 0.24, 0.42, 0.62, 0.85];
      // a raven sitting, facing right, its feet at 0, 0. nod turns its head
      function raven(c, x, y, s, d, nod) {
        c.save(); c.translate(x, y); c.scale(d * s, s); limb(c, ink, [[-0.04, -0.2], [-0.02, 0]], 0.04); limb(c, ink, [[0.08, -0.2], [0.1, 0]], 0.04);
        path(c, ink, 'M-.7 .06L-.32 -.3C-.22 -.56 0 -.72 .2 -.72L.38 -.6C.42 -.4 .36 -.2 .18 -.1C.02 -.02 -.2 -.04 -.34 -.08L-.62 .16Z');
        c.translate(0.26, -0.68); c.rotate(nod); path(c, ink, 'M-.16 .12C-.2 -.1 -.06 -.24 .1 -.22C.18 -.21 .24 -.17 .28 -.12L.58 0L.26 .02C.24 .12 .16 .2 .06 .22Z'); dot(c, '#fff', 0.13, -0.09, 0.028); c.restore();
      }
      reveal(k, shut, land + 40, '#fff,#ebe2ff 32%,#8a6bd6 72%,#241773', 0.86, 460, { at: shut + 100 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, x, y, p, a, r, s = Math.min(0.85, W / 2.7), D = Math.hypot(W, H + Math.abs(m)) + 0.4, R = Math.min(1.75, W * 0.98), by = m + H * 0.34, g;
        function bough(X) { return by + Math.sin(X * 1.1 + 0.4) * 0.12 + X * 0.03; }
        shade = shade || flat(bird, ink);
        if (t < shut) {
          sky(c, W, H, m, ['#170a35', '#3d2388', '#8d6fd8']); dot(c, 'rgba(230,215,255,.25)', 0, 0, R * 1.2); dot(c, '#f2eaff', 0, 0, R); [[-0.45, -0.4, 0.2], [0.4, -0.5, 0.14], [0.45, 0.2, 0.22], [-0.15, 0.15, 0.1]].forEach(function (q) { dot(c, '#dccdf7', q[0] * R, q[1] * R, q[2] * R); });
          for (i = 0; i < 4; i++) { x = ((i * 0.7 + t / 4200) % 2.6 - 1.3) * W; y = m - H * 0.6 + i * H * 0.3; [0, 0.45, -0.5].forEach(function (d, n) { dot(c, 'rgba(61,35,136,.55)', x + d, y + n * 0.03, 0.6 - n * 0.1, 0.07); }); }
          // the branch, with bare twigs
          r = Math.sin(on(t, up, up + 260) * 9) * 0.05 * (1 - on(t, up, up + 260)); c.save(); c.translate(0, r); c.fillStyle = ink; c.beginPath(); for (i = 0; i <= 24; i++) { x = -W - 0.3 + i * (W * 2 + 0.6) / 24; c.lineTo(x, bough(x)); } for (i = 24; i >= 0; i--) { x = -W - 0.3 + i * (W * 2 + 0.6) / 24; c.lineTo(x, bough(x) + 0.17 + 0.05 * Math.sin(x * 3.3) + (x / W + 1) * 0.05); } c.fill();
          for (i = 0; i < 9; i++) { x = (-0.95 + i * 0.235) * W; y = bough(x) + 0.12; var d = i % 2 ? 1 : -1, l = 0.6 + rnd(i) * 0.6; limb(c, ink, [[x, y], [x + d * 0.22 * l, y + 0.4 * l], [x + d * 0.12 * l, y + 0.8 * l]], 0.055); limb(c, ink, [[x + d * 0.22 * l, y + 0.4 * l], [x + d * 0.5 * l, y + 0.62 * l]], 0.035); if (i % 3 === 0) limb(c, ink, [[x, y], [x - d * 0.3, y - 0.45], [x - d * 0.22, y - 0.8]], 0.04); } c.restore();
          sit.forEach(function (f, n) { var go = up + Math.abs(f) * 110; if (t > go || W < 2.2 && n % 2) return; p = out(on(t, 20 + n * 22, 300 + n * 22)); x = f * W; raven(c, x + (1 - p) * (f < 0 ? -1 : 1) * 0.4, bough(x) + 0.03 - (1 - p) * 0.9 * (n % 2), s * (0.8 + rnd(n) * 0.35), x < 0 ? 1 : -1, Math.sin(t / 130 + n * 2) * 0.14); });
          // up they go, bigger and bigger
          for (i = 0; i < 10; i++) { var go = up + Math.abs(sit[i]) * 110; p = on(t, go, go + 470); if (!p || !shade) continue; x = sit[i] * W * (1 + p * 0.6); y = bough(sit[i] * W) - 0.35 - p * (0.9 + rnd(i + 2) * 0.9) * H; put(c, shade, 6, (t / 42 + i) % 6, x, y, (1.1 + p * p * 2) * s, 0.6 * (x < 0 ? 1 : -1), 1, x > 0); }
          // and the rest of the flock pours out of the moon, past you on every side
          for (i = 0; i < 40; i++) { p = on(t, up - 40 + rnd(i + 5) * 320, up + 250 + rnd(i + 5) * 320); if (!p || !shade) continue; a = i * 2.4; r = 0.15 + Math.pow(p, 2.2) * D * (0.35 + rnd(i) * 0.6); x = Math.cos(a) * r; put(c, shade, 6, (t / 42 + i) % 6, x, Math.sin(a) * r * 0.9 - 0.1, (0.12 + Math.pow(p, 2.2) * (3 + rnd(i + 9) * 2)) * s, 0.35 * (x < 0 ? 1 : -1), 1, x > 0); }
          c.globalAlpha = on(t, shut - 110, shut - 10); full(c, W, H, m, ink); c.globalAlpha = 1;
        } else {
          // they scatter: black with a hole that grows, wings all along its edge
          g = Math.pow(on(t, shut + 20, land), 1.3) * (D + 1.9); c.fillStyle = ink; c.beginPath(); c.rect(-W - 0.3, m - H - 0.4, W * 2 + 0.6, H * 2 + 0.8); c.moveTo(g, 0); c.arc(0, 0, g, 0, 6.2832, true); c.fill();
          if (shade) for (i = 0; i < 26; i++) { a = i * 0.2417 + rnd(i) * 0.2; r = g - 0.15 + rnd(i + 3) * 0.5; x = Math.cos(a) * r; y = Math.sin(a) * r; if (r > D + 1.4) continue; put(c, shade, 6, (t / 42 + i * 1.3) % 6, x, y, (0.7 + Math.min(1.5, g * 0.8)) * (0.8 + rnd(i + 6) * 0.5), a, on(g, 0.1, 0.4), true); }
        }
        wake(c, t, W, H, m);
      });
      k.shake(up + 30); k.shake(shut - 120);
    },
    // Bills fans know this one: a folding table waits in the snow, a buffalo drops out of the sky onto it, and the snow it blasts up covers the screen and clears on the logo
    BUF: function (k) {
      var land = 1440, hit = 640, blue = '#00338d', shade, bull = img('toonbuffalo'), puffs = times2(64, function (i) { return [i * 2.4 + rnd(i) * 0.4, 0.3 + rnd(i + 9) * 0.7, 0.5 + rnd(i + 30) * 0.5]; });
      reveal(k, hit, land + 40, '#fff,#e3ecfb 32%,#6f9be6 72%,#00338d', 0.86, 460, { at: hit + 400 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, x, y, s = Math.min(1.15, W * 0.55), D = Math.hypot(W, H + Math.abs(m)) + 0.4, floor = m + H * 0.62, top = floor - 1.05 * s, fall = Math.pow(on(t, 200, hit), 1.7), after = on(t, hit, hit + 260), by = mix(m - H - 2 * s, top - 0.62 * s, fall) + after * 1.05 * s, g = Math.pow(on(t, hit + 310, land), 1.3), hop = Math.abs(Math.sin(t / 85));
        shade = shade || flat(bull, blue);
        if (t < hit + 330) {
          sky(c, W, H, m, ['#5f93e0', '#a3c4f3', '#e3edfb']);
          // the stadium's lights, and fans jumping behind the table
          [-1, 1].forEach(function (d) { x = d * W * 0.78; c.fillStyle = '#0a2558'; c.fillRect(x - 0.05, m - H * 0.62, 0.1, H * 2); c.fillRect(x - 0.5, m - H * 0.8, 1, 0.42); for (i = 0; i < 8; i++) dot(c, '#fff6cf', x - 0.36 + i % 4 * 0.24, m - H * 0.8 + 0.12 + (i > 3) * 0.19, 0.08); });
          for (var r = 0; r < 2; r++) for (i = -9; i < 10; i++) { var n = i + 20 + r * 40, h = Math.abs(Math.sin(t / 95 + rnd(n) * 6)) * 0.2 * s, col = r ? '#4f82d2' : '#7ba5e6'; x = (i + r * 0.5) * 0.52 * s; y = floor - (r ? 0.62 : 1) * s - h; c.fillStyle = col; c.fillRect(x - 0.17 * s, y, 0.34 * s, 3); dot(c, col, x, y - 0.12 * s, 0.17 * s); if (rnd(n) > 0.35) [-1, 1].forEach(function (d) { limb(c, col, [[x + d * 0.13 * s, y + 0.1 * s], [x + d * 0.25 * s, y - 0.2 * s], [x + d * 0.2 * s, y - 0.5 * s]], 0.09 * s); }); }
          c.fillStyle = '#dbe7f8'; c.beginPath(); c.ellipse(0, floor + 0.6, W * 1.5, 0.95, 0, 0, 7); c.fill(); c.fillRect(-W - 0.3, floor + 0.5, W * 2 + 0.6, H * 2); c.fillStyle = '#f7faff'; c.beginPath(); c.ellipse(0, floor + 0.95, W * 1.6, 0.9, 0, 0, 7); c.fill(); c.fillRect(-W - 0.3, floor + 0.9, W * 2 + 0.6, H * 2);
          // its shadow on the table and snow, wider as it gets close
          dot(c, 'rgba(0,30,80,.28)', 0, floor + 0.08, (0.4 + fall * 1.5) * s, 0.12 * s);
          // the table, in two halves that fold in the middle when it is hit
          var bend = out(on(t, hit, hit + 130)) * 0.95, dy = bend * 0.72 * s;
          [-1, 1].forEach(function (d) { c.save(); c.translate(0, top + dy); c.scale(d * s, s); c.rotate(-bend * 0.62); limb(c, '#0a2558', [[1.25, 0.05], [1.32, 1.05]], 0.1); limb(c, '#0a2558', [[1.0, 0.05], [0.94, 1.05]], 0.1); poly(c, '#0a2558', [[-0.02, -0.12], [1.68, -0.12], [1.68, 0.14], [-0.02, 0.14]]); poly(c, '#fff', [[0, -0.07], [1.63, -0.07], [1.63, 0.03], [0, 0.03]]); poly(c, '#b9cdec', [[0, 0.03], [1.63, 0.03], [1.63, 0.09], [0, 0.09]]); c.restore(); });
          // the buffalo, belly first
          if (shade && t > 200) { c.save(); c.translate(0, by); c.rotate(mix(-0.35, 0, fall)); for (i = -2; i < 3; i++) if (t < hit) limb(c, 'rgba(255,255,255,.75)', [[i * 0.62 * s, -1.0 * s - rnd(i + 5) * 0.3], [i * 0.62 * s, -1.9 * s - rnd(i + 8) * 0.8]], 0.05); put(c, shade, 8, 4, 0, 0, 3.4 * s, 0, 1, true); c.scale(3.4 * s, 3.4 * s); path(c, '#c60c30', 'M.3 -.1C.1 -.16 -.2 -.13 -.62 -.17L-.55 -.13L-.7 -.115L-.52 -.085L-.64 -.06C-.2 -.06 .1 -.07 .3 -.1Z'); path(c, '#fff', 'M.29 -.115C.3 -.16 .33 -.19 .365 -.2C.36 -.15 .37 -.11 .34 -.08Z'); dot(c, '#fff', 0.385, -0.02, 0.012); c.restore(); }
          for (i = 0; i < 46; i++) dot(c, '#fff', (rnd(i) * 2 - 1) * W + Math.sin(t / 300 + i) * 0.1, m - H + (rnd(i + 60) * 2 * H + t / 700) % (H * 2), 0.025 + rnd(i + 7) * 0.03);
        }
        // the blast: balls of snow thrown outwards; when they cover everything a hole opens in the middle
        if (t > hit) {
          var b = out(on(t, hit, hit + 330)), cy = mix(top, 0, b); if (t >= hit + 300) full(c, W, H, m, '#eef4fd');
          puffs.forEach(function (q, n) { var d = b * q[1] * (D + 0.5) * (1 + g), R = (0.25 + b * 0.95) * q[2] * (1 + g * 0.4); dot(c, ['#ffffff', '#eef4fd', '#c9dbf5'][n % 3], Math.cos(q[0]) * d, cy + Math.sin(q[0]) * d, R); });
          if (g) { c.globalCompositeOperation = 'destination-out'; var hole = g * (D + 1.2); dot(c, '#000', 0, 0, hole); for (i = 0; i < 18; i++) { var a = i * 0.349; dot(c, '#000', Math.cos(a) * hole, Math.sin(a) * hole, hole * (0.17 + rnd(i) * 0.1)); } c.globalCompositeOperation = 'source-over'; }
          // pieces of the table fly at you
          for (i = 0; i < 9; i++) { var u = on(t, hit, hit + 620), aa = i * 0.7 + 3.4, d2 = u * (D + 2.2); if (u === 1) continue; c.save(); c.translate(Math.cos(aa) * d2, mix(top, 0, u) + Math.sin(aa) * d2); c.rotate(i + u * (i % 2 ? 7 : -6)); var z = (0.35 + u * 1.3) * s; c.scale(z, z); if (i % 3 === 2) limb(c, '#0a2558', [[-0.6, 0], [0.6, 0]], 0.12); else { poly(c, '#0a2558', [[-0.6, -0.2], [0.35, -0.24], [0.55, -0.05], [0.4, 0.05], [0.6, 0.22], [-0.6, 0.22]]); poly(c, '#fff', [[-0.54, -0.14], [0.32, -0.18], [0.46, -0.05], [0.31, 0.05], [0.47, 0.15], [-0.54, 0.15]]); } c.restore(); }
        }
        wake(c, t, W, H, m);
      });
      k.shake(hit); k.shake(hit + 90); k.shake(hit + 180);
    },
    // blue eyes open behind a waterfall, a black panther pushes through and lunges at you until there is only black and its two eyes, and the eyes open wide on the logo
    CAR: function (k) {
      var land = 1500, ink = '#05080d', edge = '#0f3a5c', glow = '#7fdcff', EYE = 'M.14 .08L.58 -.2C.56 .02 .36 .16 .14 .08Z';
      // from the front, its nose near 0, 0.3. about 2 wide at the shoulders
      function panther(c, lit, reach) {
        path(c, ink, 'M0 .2C-.4 .1 -.7 -.16 -1.02 -.12C-1.34 -.04 -1.36 .4 -1.4 .9C-1.44 1.4 -1.3 2 -1.3 4L1.3 4C1.3 2 1.44 1.4 1.4 .9C1.36 .4 1.34 -.04 1.02 -.12C.7 -.16 .4 .1 0 .2Z');
        path(c, edge, 'M-1.3 .2C-1.24 0 -1.12 -.08 -.96 -.06C-1.1 0 -1.2 .08 -1.3 .2ZM1.3 .2C1.24 0 1.12 -.08 .96 -.06C1.1 0 1.2 .08 1.3 .2Z');
        [-1, 1].forEach(function (d) { limb(c, ink, [[d * 0.95, 0.4], [d * (1 + reach * 0.35), 1.1 - reach * 0.4], [d * (0.8 + reach * 0.75), 1.9 - reach * 1.5]], 0.5); dot(c, ink, d * (0.8 + reach * 0.75), 1.95 - reach * 1.5, 0.36, 0.3); });
        [-1, 1].forEach(function (d) { c.save(); c.scale(d, 1); path(c, ink, 'M.26 -.4C.36 -.66 .56 -.8 .74 -.76C.82 -.56 .78 -.3 .62 -.1Z'); path(c, edge, 'M.48 -.44C.54 -.58 .62 -.66 .7 -.66C.73 -.54 .7 -.4 .62 -.28Z'); c.restore(); });
        path(c, ink, 'M0 -.5C.3 -.52 .58 -.44 .7 -.14C.78 .06 .72 .24 .54 .34C.42 .42 .36 .62 .24 .74C.12 .82 -.12 .82 -.24 .74C-.36 .62 -.42 .42 -.54 .34C-.72 .24 -.78 .06 -.7 -.14C-.58 -.44 -.3 -.52 0 -.5Z');
        path(c, edge, 'M-.14 .42L.14 .42L.05 .54L-.05 .54ZM-.1 -.3L-.03 .3L-.09 .32ZM.1 -.3L.03 .3L.09 .32Z');
        [-1, 1].forEach(function (d) { c.save(); c.scale(d, Math.max(0.03, lit)); path(c, glow, EYE); c.restore(); });
      }
      reveal(k, 950, land + 40, '#fff,#d6f1ff 32%,#46b8f0 72%,#0085ca', 0.86, 460, { at: 1130 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, x, y, push = ease(on(t, 330, 700)), jump = on(t, 740, 1010), near1 = Math.min(1, W / 2.2), z = near1 * (0.72 + push * 0.28 + 3 * Math.pow(jump, 2.4)), lit = on(t, 130, 230), py = mix(m + 0.25 * (1 - push), 0, jump), over = Math.pow(on(t, 1010, land), 1.5);
        if (t < 1010) {
          full(c, W, H, m, '#04263f'); var part = push * 1.15 * Math.min(1, W / 2.2);
          function cat() { c.save(); c.translate(Math.sin(t / 120) * 0.03 * (1 - jump), py); c.scale(z, z); panther(c, lit, ease(on(t, 740, 900))); c.restore(); }
          // deep water, the panther still behind it, then the falls in front, which part round its head
          for (i = 0; i < 9; i++) { x = -W + (i + 0.5) * W * 2 / 9; c.fillStyle = i % 2 ? '#0a4a76' : '#073757'; c.fillRect(x - W / 9 - 0.02, m - H - 0.4, W * 2 / 9 + 0.04, H * 2 + 0.8); }
          var n = Math.round(W * 7);
          for (i = 0; i < n; i++) {
            var f = (i + 0.5) / n * 2 - 1, w = W / n * (1.1 + rnd(i) * 0.5), bx = f * W, A = [], B = [], fall = t / 1000 * (3.4 + rnd(i + 3) * 1.6), col = ['#0085ca', '#1b9fe0', '#0072b0', '#5cc4f2'][i % 4];
            for (j = 0; j <= 10; j++) { y = m - H - 0.4 + j * (H * 2 + 0.8) / 10; var near = ease(on(y, py - 1.5, py - 0.5)), away = (f < 0 ? -1 : 1) * part * near * Math.max(0, 1 - Math.abs(bx) / 2.8); A.push([bx + away - w, y]); B.unshift([bx + away + w, y]); }
            poly(c, col, A.concat(B));
            // white streaks run down each band
            for (j = 0; j < 2; j++) { y = m - H - 1 + (fall + rnd(i + j * 31) * (H * 2 + 2)) % (H * 2 + 2); near = ease(on(y, py - 1.5, py - 0.5)); x = bx + (f < 0 ? -1 : 1) * part * near * Math.max(0, 1 - Math.abs(bx) / 2.8); limb(c, 'rgba(225,246,255,.85)', [[x, y], [x, y + 0.35 + rnd(i) * 0.4]], 0.035); }
          }
          if (push < 0.55) { c.globalAlpha = 0.6 * on(t, 60, 330) + 0.4 * on(push, 0.3, 0.55); cat(); c.globalAlpha = 1; }
          else { for (i = 0; i < 20; i++) { var a = 3.14 + i / 19 * 3.14; dot(c, i % 2 ? '#fff' : '#bfe9fb', Math.cos(a) * z * (1.05 + 0.12 * Math.sin(t / 50 + i * 2)), py + 0.1 + Math.sin(a) * z * (0.95 + 0.12 * Math.sin(t / 60 + i)), 0.09 + rnd(i) * 0.1); } cat(); }
          for (i = 0; i < 24; i++) dot(c, i % 3 ? '#e4f6fe' : '#9fdcf7', (i / 23 * 2 - 1) * W, m + H - 0.05 + Math.sin(t / 70 + i * 2) * 0.1, 0.24 + rnd(i) * 0.2);
          if (t > 950) { c.globalAlpha = on(t, 950, 1000); full(c, W, H, m, ink); c.globalAlpha = 1; c.save(); c.translate(0, py); [-1, 1].forEach(function (d) { c.save(); c.scale(d * z, z); path(c, glow, EYE); c.restore(); }); c.restore(); }
        } else {
          // only its eyes are left, and they grow until they are the whole screen
          full(c, W, H, m, ink); z = 4 * near1;
          ['source-over', 'destination-out'].forEach(function (mode, q) { c.globalCompositeOperation = mode; c.globalAlpha = q ? on(over, 0, 0.04) : 1; [-1, 1].forEach(function (d) { var u = 1 + over * (Math.hypot(W, H) * 5 + 5) / near1 / 2; c.save(); c.scale(d * z, z); c.translate(0.36, 0); c.scale(u, u); c.translate(-0.36, 0); path(c, glow, EYE); c.restore(); }); });
          c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
        }
        wake(c, t, W, H, m);
      });
      k.shake(480); k.shake(760); k.shake(1000);
    },
    // a rush through a dark pine forest towards a huge orange sun, a shadow bear stands up in front of it, facing you, and throws its head back to roar, and the last pines close in and part on the logo
    CHI: function (k) {
      var land = 1740, shut = 1310, navy = '#0b162a', wood = [];
      times(44, function (i) { wood.push({ x: (i % 2 ? 1 : -1) * (1.5 + rnd(i) * 3.4), z: 1.2 + i * 0.24, h: 4 + rnd(i + 7) * 1.8 }); });
      // a pine, h tall, its foot at x, y
      function pine(c, color, x, y, h) { var i, w = h * 0.23, n = 7, p = [[x, y - h]]; for (i = 1; i <= n; i++) { p.push([x + w * i / n * (0.8 + i * 0.03), y - h + h * 0.92 * i / n]); if (i < n) p.push([x + w * i / n * 0.45, y - h + h * 0.92 * i / n - h * 0.015]); } p.push([x + h * 0.025, y - h * 0.08], [x + h * 0.025, y]); for (i = p.length - 1; i > 0; i--) p.push([2 * x - p[i][0], p[i][1]]); poly(c, color, p); }
      // the bear from the front, its feet at x, y. up: 0 on all fours, 1 standing 2.1 tall. r: how far its head is thrown back to roar
      function bear(c, x, y, s, up, r) {
        c.save(); c.translate(x, y); c.scale(s, s); var h = mix(0.75, 1.42, up); // where the shoulders are
        [-1, 1].forEach(function (d) {
          limb(c, navy, [[d * 0.26, -0.55], [d * 0.33, -0.12]], 0.4); dot(c, navy, d * 0.37, -0.07, 0.24, 0.1);
          var ex = d * mix(0.62, 0.74, r), ey = -h + 0.42, px = d * mix(0.44, 0.6 + r * 0.12, up), py = mix(-0.12, -0.62 + r * 0.04, up);
          limb(c, navy, [[d * 0.36, -h + 0.08], [ex, ey]], 0.36); limb(c, navy, [[ex, ey], [px, py]], 0.29); dot(c, navy, px, py, 0.185, 0.175);
          for (var i = -2; i < 3; i++) { var a = 1.571 + i * 0.36, n = 0.16; poly(c, navy, [[px + Math.cos(a - 0.22) * n, py + Math.sin(a - 0.22) * n], [px + Math.cos(a) * 0.27, py + Math.sin(a) * 0.27], [px + Math.cos(a + 0.22) * n, py + Math.sin(a + 0.22) * n]]); }
        });
        c.save(); c.scale(1, h / 1.42); path(c, navy, 'M-.5 -1.3C-.4 -1.52 -.2 -1.58 0 -1.58C.2 -1.58 .4 -1.52 .5 -1.3C.62 -1 .66 -.7 .6 -.46C.52 -.2 .25 -.14 0 -.14C-.25 -.14 -.52 -.2 -.6 -.46C-.66 -.7 -.62 -1 -.5 -1.3Z'); c.restore();
        // the head: from the front at first, then it turns to the side and up, and the jaws open
        c.translate(0, -h - 0.33); limb(c, navy, [[0, 0.5], [r * 0.06, 0.05]], 0.62);
        if (r < 1) { c.save(); c.scale(1 - r, 1); [-1, 1].forEach(function (d) { dot(c, navy, d * 0.27, -0.25, 0.13); }); path(c, navy, 'M0 -.34C.24 -.34 .37 -.18 .37 .02C.4 .14 .42 .22 .5 .34L-.5 .34C-.42 .22 -.4 .14 -.37 .02C-.37 -.18 -.24 -.34 0 -.34Z'); c.restore(); }
        if (r) { c.save(); c.translate(0.04, -0.06); c.rotate(-0.72 * r); c.scale(r * 1.12, 1.12); dot(c, navy, -0.24, -0.3, 0.125); path(c, navy, 'M-.44 .14C-.48 -.26 -.18 -.46 .1 -.43C.25 -.41 .33 -.32 .39 -.24L.57 -.24C.7 -.23 .74 -.1 .66 -.02L.6 0L.56 .1L.51 .02L.36 .05L.26 .13L.4 .24L.45 .15L.5 .27C.57 .34 .52 .45 .42 .45L.18 .46C-.02 .54 -.38 .44 -.44 .14Z'); c.restore(); } c.restore();
      }
      reveal(k, shut, land + 40, '#fff,#ffe0cc 35%,#ff8a4a 75%,#c83803', 0.86, 460, { at: shut + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, x, q, run = (t / 1000) * 2.6 + Math.pow(t / 1000, 3) * 0.9, hy = m + H * 0.42, f = 1.6, sun = Math.min(1.6, W * 0.9), roar = ease(on(t, 820, 930)), gone = Math.pow(on(t, shut + 20, land), 1.4), close = out(on(t, 1080, shut));
        if (t < shut) {
          sky(c, W, H, m, ['#8f2300', '#e35205', '#ffa04d']); dot(c, '#ff7a24', 0, hy - 0.75, sun * 1.3); dot(c, '#ffd9a0', 0, hy - 0.75, sun * 1.08); dot(c, '#fff3dc', 0, hy - 0.75, sun);
          if (roar) for (i = 0; i < 3; i++) { q = (t / 360 + i / 3) % 1; c.globalAlpha = roar * (1 - q); c.strokeStyle = '#ff7a24'; c.lineWidth = 0.06; c.beginPath(); c.arc(0.42, hy - 1.72, 0.3 + q * 1.5, -1.6, -0.1); c.stroke(); } c.globalAlpha = 1;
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
    // Cleveland steel: a ladle fills the mould with molten metal, the mould splits, and the orange helmet comes out glowing
    CLE: function (k) {
      var z = k.zoom, L = k.size * 1.3, me = 'url(web/logos/CLE.webp) 50% 50%/contain no-repeat', M = Math.min(820, innerWidth / z * 0.98), top = -k.top / k.unit, lipY = Math.max(top + 1.15, -1.5), m = z / k.unit, split = 1290;
      function shaped(css) { var d = document.createElement('div'); d.style.cssText = 'width:' + L + 'px;height:' + L + 'px;margin:' + -L / 2 + 'px;-webkit-mask:' + me + ';mask:' + me + ';' + css; return d; }
      k.near(k.box(1500, 1300, 'border-radius:50%;background:radial-gradient(closest-side,rgba(255,110,10,.7),rgba(160,40,0,.3) 50%,transparent)'), 0, [[0, -1, 0.5, 0, 0], [0, -0.8, 0.7, 0, 0.5, 0.2], [0, -0.3, 1, 0, 0.8, 0.5], [0, 0, 1.4, 0, 1, 0.85], [0, 0, 1.8, 0, 0]], 1650, 0, { under: true });
      times(4, function (i, t, s) { k.near(k.paint('puff', 'sepia(1) hue-rotate(-20deg) brightness(.38)'), 640, [[s * 2.2, 1.2 - t * 2, 1, i * 50, 0], [s * 1.9, 1 - t * 2, 1.2, i * 50 + 10, 0.9, 0.3], [s * 1.5, 0.7 - t * 2, 1.4, i * 50 + 25, 0]], 1450, i * 20, { under: true }); });
      // the mould, in two halves that will come apart
      [-1, 1].forEach(function (s) {
        var d = k.pic('flask', M, M * 0.8); d.style.clipPath = s < 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)'; d.style.backgroundSize = '100% 100%';
        k.near(d, 0, [[0, 0.1, 1, 0, 0], [0, 0, 1, 0, 1, 0.13], [0, 0, 1, 0, 1, 0.77], [s * 0.05, 0, 1, s * 0.6, 1, 0.8], [s * 0.05, 0, 1, s * 0.6, 1, 0.83], [s * 2.2, 0.35, 1.05, s * 16, 1, 0.94], [s * 3.4, 1.2, 1.1, s * 30, 0]], split / 0.8, 0, { under: true });
      });
      // the hollow, then the metal rising in it
      var hole = shaped('background:radial-gradient(#0a0503,#1c0f08)'); k.raw(hole, 0, 0, [{ opacity: 0 }, { opacity: 1, offset: 0.13 }, { opacity: 1, offset: 0.99 }, { opacity: 0 }], split, 0);
      var steel = shaped('background:url(web/props/molten.webp) 0 0/' + 300 * z + 'px'), glow = document.createElement('div'); glow.style.cssText = 'width:0;height:0'; glow.appendChild(steel);
      // A window slides up while the metal behind it stays put, so the browser paints it only once
      var pane = document.createElement('div'), metal = document.createElement('div'); pane.style.cssText = 'position:absolute;overflow:hidden;width:' + L * 1.6 + 'px;height:' + L * 1.6 + 'px;margin:' + -L * 0.8 + 'px';
      metal.style.cssText = 'position:absolute;left:50%;top:50%;filter:drop-shadow(0 0 14px #ff8a1e) drop-shadow(0 0 44px rgba(255,90,0,.9))'; metal.appendChild(steel); pane.appendChild(metal); glow.appendChild(pane);
      [[pane, 1], [metal, -1]].forEach(function (p) { p[0].animate([1.22, 0.3].map(function (y) { return { transform: 'translateY(' + p[1] * y * L + 'px)' }; }), { duration: 590, delay: 430, fill: 'both' }); });
      k.raw(glow, 0, 0, [{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], 1230, 420);
      // the ladle swings in, tips about its lip, pours, and leaves
      var S = 0.74, ld = k.pic('ladle', 640 * S, 700 * S); ld.style.margin = -302 * S * z + 'px 0 0 ' + -92 * S * z + 'px'; ld.style.transformOrigin = 92 / 6.4 + '% ' + 302 / 7 + '%';
      k.raw(ld, 0.02, lipY, [{ transform: 'translate(120%,-60%) rotate(6deg)', opacity: 1 }, { transform: 'translate(4%,-3%) rotate(-4deg)', offset: 0.2, easing: 'ease-in-out' }, { transform: 'rotate(-40deg)', offset: 0.33 }, { transform: 'rotate(-64deg)', offset: 0.89, easing: 'ease-in' }, { transform: 'translate(20%,-10%) rotate(-10deg)', offset: 0.94 }, { transform: 'translate(120%,-90%) rotate(0deg)', opacity: 1 }], 1400, 0, { ease: 'ease-out' });
      var drop = (0.42 - lipY) / m, st = k.box(46, drop, 'margin-top:0;background:linear-gradient(90deg,rgba(255,90,0,.9),rgba(255,235,150,.35) 45%,rgba(255,90,0,.9)),url(web/props/molten.webp) 50% 0/' + 170 * z + 'px;border-radius:26px 26px 14px 14px;filter:drop-shadow(0 0 16px #ff7a10);clip-path:polygon(8% 0,92% 0,74% 100%,26% 100%)');
      st.animate([{ backgroundPosition: '0 0,50% 0' }, { backgroundPosition: '0 0,50% ' + 1360 * z + 'px' }], { duration: 900, delay: 350 });
      // the last of it drops into the mould before the ladle swings away
      k.raw(st, -0.0, lipY + 0.03, [{ transform: 'translateY(0) scaleY(0)' }, { transform: 'translateY(0) scaleY(1)', offset: 0.12 }, { transform: 'translateY(0) scaleY(1)', offset: 0.81, easing: 'ease-in' }, { transform: 'translateY(100%) scaleY(0)' }], 630, 390); st.style.transformOrigin = '50% 0';
      times(46, function (i) { var a = -2.9 + (i * 0.618 % 1) * 2.66, r = 0.7 + i % 5 * 0.36, s = 5 + i % 3 * 4; k.near(k.box(s, s, 'border-radius:50%;background:#fff0b0;box-shadow:0 0 12px 3px #ff7a10'), 0, [[0, 0.1, 1, 0], [Math.cos(a) * r, 0.05 + Math.sin(a) * r * 0.9, 1, 0, 1, 0.45], [Math.cos(a) * r * 1.5, 1.3, 0.3, 0, 0]], 520, 450 + i * 12.5, { gone: true, ease: 'ease-out' }); });
      [470, 700, 930].forEach(k.shake);
      // it cracks open: steam, sparks, and the casting cooling from white to orange
      k.shake(split - 40); k.shake(split + 60); k.flash(split - 20);
      k.near(k.box(26, M * 0.8, 'background:linear-gradient(90deg,transparent,#fff6c8 45% 55%,transparent);box-shadow:0 0 50px 16px rgba(255,130,20,.8)'), 0, [[0, 0, 0.2, 0, 0], [0, 0, 1, 0, 1, 0.5], [0, 0, 1.5, 0, 0]], 260, split - 120);
      times(11, function (i, t, s) { k.near(k.paint('puff', 'brightness(1.25)'), 360, [[s * 0.2, 0.7 - t * 1.1, 0.3, i * 50, 0], [s * (0.9 + i % 4 * 0.35), 0.5 - t * 1.4, 1.1, i * 50 + 30, 0.85, 0.35], [s * (1.7 + i % 4 * 0.6), 0.1 - t * 2, 2, i * 50 + 70, 0]], 720, split - 10 + i * 13, { ease: OUT }); });
      times(26, function (i) { var a = i * 0.2417, r = 1.5 + i % 4 * 0.5; k.near(k.box(5, 26, 'border-radius:9px;background:#ffe2a0;box-shadow:0 0 12px #ff7a10'), 0, [[0, 0, 1, a * 57.3 + 90], [Math.cos(a) * r, Math.sin(a) * r * 0.8, 1, a * 57.3 + 90, 1, 0.5], [Math.cos(a) * r * 1.3, Math.sin(a) * r + 0.7, 0.4, a * 57.3 + 160, 0]], 560, split, { gone: true, ease: OUT }); });
      k.logo([[0, 0, 1.3, 0, 0], [0, 0, 1.3, 0, 0, 0.1], [0, 0, 1.42, 0, 1, 0.45], [0, 0, 0.96, 0, 1, 0.8], [0, 0]], 520, split - 10); k.ring(split + 170, 14);
    },
    // a white star runs for it; the lasso catches it, hauls it back to the middle, and a white swirl spins it into the Cowboys star
    DAL: function (k) {
      var u = k.unit, z = k.zoom, edge = innerWidth / 2 / u, f = Math.min(edge - 0.5, 2.6), T = 1240, N = 75, C = 0.56;
      var way = [[edge + 0.8, -0.9], [f * 0.5, 0.5], [-f * 0.1, 0.95], [-f * 0.75, 0.3], [-f * 0.5, -0.9], [f * 0.35, -0.95], [f * 0.5, 0.1], [-f * 0.35, 0.75], [-f * 0.95, 0.15]];
      function at(t) { // a smooth line through the points above
        var s = Math.max(0, Math.min(0.9999, t)) * (way.length - 1), i = Math.floor(s), q = s - i, p = [i - 1, i, i + 1, i + 2].map(function (n) { return way[Math.max(0, Math.min(way.length - 1, n))]; });
        return [0, 1].map(function (c) { return 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * q + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * q * q + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * q * q * q); });
      }
      // where the star is: free until C, then dragged in three hard pulls, fighting back in between
      function star(t) {
        if (t < C) { var p = at(t / C); return [p[0], p[1] - Math.abs(Math.sin(t * 26)) * 0.12]; }
        var s = (t - C) / (0.96 - C), e = Math.min(1, s), pull = Math.min(1, (Math.floor(e * 3) + Math.pow(e * 3 % 1, 0.45) - 0.12 * Math.sin((e * 3 % 1) * 3.14)) / 3); if (e >= 1) pull = 1;
        return [way[8][0] * (1 - pull), way[8][1] * (1 - pull) + (pull < 1 ? Math.sin(s * 40) * 0.05 : 0)];
      }
      function loop(t) { if (t >= C) return star(t).concat(1); var q = t / C, p = at(q - 0.2 * Math.pow(1 - q, 0.6)), h = Math.pow(1 - q, 0.7); return [p[0], p[1] - 0.75 * h, 1.25 + 0.35 * h]; }
      function half(clip) { var d = k.box(0, 0, ''), p = k.pic('lasso', 290, 173); p.style.position = 'absolute'; p.style.clipPath = clip; d.appendChild(p); return d; }
      function run(fn) { return times2(N, function (i, t) { return fn(t, i); }); }
      var ring = run(function (t, i) { var p = loop(t), c = t < C ? 1 : Math.max(0.62, 1 - (t - C) * 9); return [p[0], p[1] + 0.05, p[2] * c, t < C ? Math.sin(t * 60) * 9 : -6, i ? 1 : 0]; });
      k.near(half('inset(0 0 50% 0)'), 0, ring, T, 60, { ease: 'linear', gone: true });
      times(6, function (g) { // the star and the streak behind it
        var s = k.box(0, 0, 'filter:' + (g ? 'blur(' + g * 1.5 + 'px)' : 'drop-shadow(0 0 18px rgba(190,215,255,.9))')), p = k.pic('whitestar', 165, 165); p.style.position = 'absolute'; s.appendChild(p);
        k.near(s, 0, run(function (t) { var p = star(t - g * 0.014); return [p[0], p[1], 1 - g * 0.08, t < C ? -t * 1100 : -616 + Math.sin(t * 70) * 16, g ? 0.34 - g * 0.05 : 1]; }), T, 60, { ease: 'linear', gone: true });
      });
      k.near(half('inset(50% 0 0 0)'), 0, ring, T, 60, { ease: 'linear', gone: true });
      // the rope runs off screen to the right, slack while it chases, tight once it has caught
      var rope = k.box(3000, 13, 'margin:' + -6 * z + 'px 0 0 0;transform-origin:0 50%;background:url(web/props/cord.webp) 0 50%/' + 52 * z + 'px 100% repeat-x');
      k.raw(rope, 0, 0, run(function (t, i) { var p = loop(t), w = ring[i][2] * 128 * z, x = p[0] * u + w, y = (p[1] + 0.12) * u; return { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + Math.atan2(1.1 * u - y + (t < C ? Math.sin(t * 30) * 60 : 0), (edge + 0.7) * u - x) + 'rad)', opacity: i && t < 0.97 ? 1 : 0 }; }), T, 60);
      k.shake(60 + T * C); k.shake(60 + T * (C + 0.13)); k.shake(60 + T * (C + 0.27));
      // the white swirl
      times(9, function (i) {
        var d = 760 - i * 62, r = k.box(d, d, 'border-radius:50%;background:conic-gradient(from ' + i * 97 + 'deg,transparent 0 30%,rgba(255,255,255,.15) 45%,#fff 88%,transparent 89%);-webkit-mask:radial-gradient(closest-side,transparent ' + (93 - i) + '%,#000 ' + (94 - i) + '% 99%,transparent);mask:radial-gradient(closest-side,transparent ' + (93 - i) + '%,#000 ' + (94 - i) + '% 99%,transparent);filter:drop-shadow(0 0 7px #fff)');
        k.near(r, 0, [[0, 0, 1.35, 0, 0], [0, 0, 1.15, 330, 1, 0.3], [0, 0, 0.7, 800, 1, 0.75], [0, 0, 0.12, 1180, 0]], 640, 1130 + i * 20, { ease: 'ease-in', gone: true });
      });
      times(26, function (i) { var a = i * 0.77, r = 2 + i % 4 * 0.4; k.near(k.box(4, 34, 'border-radius:9px;background:#fff;box-shadow:0 0 8px #cfe0ff'), 0, [[Math.cos(a) * r, Math.sin(a) * r * 0.7, 1, a * 57.3, 0], [Math.cos(a + 1.4) * r * 0.6, Math.sin(a + 1.4) * r * 0.5, 1, a * 57.3 + 80, 1, 0.5], [Math.cos(a + 3) * 0.1, Math.sin(a + 3) * 0.1, 0.4, a * 57.3 + 170, 0]], 470, 1170 + i * 12, { ease: 'ease-in' }); });
      k.logo([[0, 0, 0.55, -1080, 0], [0, 0, 0.6, -700, 1, 0.3], [0, 0, 1.35, 0, 1, 0.78], [0, 0]], 620, 1225); k.flash(1675); k.ring(1700, 12); k.shake(1715);
    },
    // the fire bronco: a black horse with a blazing mane circles you in the dark, faster and faster, leaving fire behind it, until the ring of fire blazes up over everything and bursts open on the logo
    DEN: function (k) {
      var land = 1700, blaze = 1010, burst = 1270, ink = '#060a14', fire = ['#d63a05', '#fb4f14', '#ff9420', '#ffd84a'];
      // a flame from x, y: l long, w wide, leaning a, and it flickers
      function flame(c, col, x, y, l, w, a, ph) { var s = Math.sin(ph) * 0.22; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, -w); c.bezierCurveTo(-l * 0.3, -w * 1.5 + s * w, -l * 0.6, -w * 0.4 + s * l * 0.5, -l, s * l * 0.6); c.bezierCurveTo(-l * 0.6, w * 0.5 + s * l * 0.4, -l * 0.3, w * 1.4, 0, w); c.closePath(); c.fill(); c.restore(); }
      // the horse galloping to the right, about 2.6 long, its hooves at 0, 0. ph: its stride
      function horse(c, ph, t) {
        c.save(); c.translate(0, -0.98 - Math.max(0, Math.sin(ph + 0.6)) * 0.16); c.rotate(Math.sin(ph) * 0.07);
        for (var q = 0; q < 3; q++) for (var i = 0; i < 4; i++) flame(c, fire[q + 1], -0.86 + i * 0.03, -0.18 + i * 0.05, (1.35 - q * 0.36) * (0.75 + rnd(i + 4) * 0.4), 0.13 - q * 0.03, 0.12 + i * -0.16, t / 60 + i * 2 + q);
        function leg(x, y, p, back) { var a = (back ? 0.72 : 0.8) * Math.sin(p) + (back ? -0.05 : 0.1), b = a - (back ? 0.35 : 0.05) - Math.max(0, Math.cos(p)) * (back ? 1 : 1.45), kx = x + Math.sin(a) * 0.46, ky = y + Math.cos(a) * 0.46, hx = kx + Math.sin(b) * 0.46, hy = ky + Math.cos(b) * 0.46; limb(c, ink, [[x, y], [kx, ky]], back ? 0.27 : 0.21); limb(c, ink, [[kx, ky], [hx, hy]], 0.1); dot(c, ink, hx + 0.03, hy, 0.1, 0.075, -b); flame(c, fire[2], hx, hy, 0.3, 0.06, 0.1, t / 40 + x); }
        leg(0.62, 0.08, ph + 0.7); leg(-0.68, 0.02, ph + 3.2, true); leg(0.54, 0.1, ph); leg(-0.78, 0.02, ph + 2.5, true);
        path(c, ink, 'M-.78 -.3C-.5 -.42 -.1 -.3 .3 -.42C.44 -.52 .6 -.78 .78 -1C.88 -1.14 1.04 -1.2 1.2 -1.12C1.34 -1.02 1.5 -.84 1.64 -.7C1.72 -.6 1.68 -.46 1.56 -.46C1.44 -.46 1.36 -.54 1.26 -.56C1.14 -.56 1.1 -.44 1.04 -.28C.98 -.1 .94 .02 .84 .14C.64 .32 .3 .26 0 .2C-.3 .16 -.46 .3 -.72 .24C-1.04 .16 -1.08 -.18 -.78 -.3Z'); poly(c, ink, [[0.98, -1.06], [1.0, -1.34], [1.14, -1.08]]); poly(c, ink, [[1.06, -1.06], [1.13, -1.32], [1.21, -1.06]]);
        dot(c, fire[3], 1.25, -0.88, 0.045, 0.03, 0.6);
        for (q = 0; q < 3; q++) for (i = 0; i < 7; i++) flame(c, fire[q + 1], mix(1.06, 0.34, i / 6), mix(-1.12, -0.44, i / 6), (0.95 - q * 0.27) * (0.8 + rnd(i + 11) * 0.45), 0.13 - q * 0.03, 0.62 - i * 0.09 + (rnd(i + 21) - 0.5) * 0.3, t / 55 + i * 1.6 + q);
        c.restore();
      }
      reveal(k, burst - 30, land + 40, '#fff,#ffe6da 32%,#ff9561 72%,#fb4f14', 0.86, 420, { at: burst + 60 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, q, p = on(t, 60, burst), turn = 6.283 * (1.15 * p + 2.7 * Math.pow(p, 2.5)), head = 3.5 - turn, A = Math.min(W * 0.8, 3), B = 0.4 + H * 0.17, cy = m + H * 0.24, s0 = Math.min(1.05, W / 2.6), D = Math.hypot(W, H + Math.abs(m)) + 0.5, high = 0.35 + 0.65 * p + 2.2 * Math.pow(on(t, blaze - 250, burst), 2), g = Math.pow(on(t, burst, land), 1.35);
        if (t < burst) {
          sky(c, W, H, m, ['#0c1c3d', '#1c3a78', '#2f58a6']); c.fillStyle = '#122a5a'; c.fillRect(-W - 0.3, cy - B * 1.7, W * 2 + 0.6, H * 3); dot(c, 'rgba(251,79,20,' + (0.12 + p * 0.3) + ')', 0, cy, A * 1.3, B * 1.55);
          // one point of the ring: x, y, size
          function at(th) { var n = (Math.sin(th) + 1) / 2; return [Math.cos(th) * A, cy + Math.sin(th) * B, s0 * mix(0.42, 1.2, n)]; }
          // the fire it leaves, from its hooves back round the ring; far half first, then near
          function ring(near) { for (q = 0; q < 4; q++) for (i = 0; i < 44; i++) { var back = (i + 0.3) * 0.1428; if (back > turn) break; var th = head + back; if (Math.sin(th) > 0 !== near) continue; var o = at(th), h = high * o[2] * (1.05 - q * 0.24) * on(back, 0, 0.5) * (0.75 + 0.4 * rnd(i + q)); if (h > 0.02) flame(c, fire[q], o[0], o[1] + 0.03, h, 0.17 * o[2] * (1.2 - q * 0.2), 1.571, t / 60 + i * 1.7 + q); } }
          var o = at(head), sn = Math.sin(head), face = Math.max(-1, Math.min(1, sn * 2.6)); if (Math.abs(face) < 0.2) face = face < 0 ? -0.2 : 0.2;
          function run() { c.save(); c.translate(o[0], o[1] + 0.05); c.scale(o[2] * face * 1.12, o[2] * 1.12); horse(c, t / 62, t); c.restore(); }
          ring(false); if (sn <= 0) run(); ring(true); if (sn > 0) run();
          // sparks
          for (i = 0; i < 34; i++) { var u = (t / 900 + rnd(i)) % 1; dot(c, fire[2 + i % 2], (rnd(i + 5) * 2 - 1) * A * 1.2 + Math.sin(t / 200 + i) * 0.15, cy + B - u * H * 1.5, 0.045 * (1 - u) * (0.4 + p)); }
        }
        // the whole ring blazes up over the screen
        if (t > blaze) for (q = 0; q < 4; q++) {
          var r = Math.pow(on(t, blaze + q * 22, burst - 60 + q * 20), 1.5), y = mix(m + H + 1.2, m - H - 1.2, r) + (q ? q * H * 0.42 : 0), n = 13; if (q && t >= burst) y = m - H + q * H * 0.42;
          c.fillStyle = fire[q]; c.beginPath(); c.moveTo(-W - 0.4, m + H + 2); for (i = 0; i <= n; i++) { var x = -W - 0.6 + i * (W * 2 + 1.2) / n, w = (W * 2 + 1.2) / n, tip = y - 0.7 - 0.55 * Math.sin(t / 75 + i * 2.1 + q) * (0.6 + rnd(i + q * 9)); c.lineTo(x - w * 0.5, y + 0.35); c.quadraticCurveTo(x - w * 0.05, y, x + w * 0.12 * Math.sin(t / 60 + i), tip); c.quadraticCurveTo(x + w * 0.2, y, x + w * 0.5, y + 0.35); } c.lineTo(W + 0.4, m + H + 2); c.closePath(); c.fill();
        }
        // and bursts: a ring of flames that races outwards round a hole
        if (t >= burst) {
          for (q = 3; q > -1; q--) { r = g * (D + 1.6) + (q === 0 ? 0 : 0.18 + q * 0.32) * Math.min(1, g * 9); if (q === 0) c.globalCompositeOperation = 'destination-out'; c.fillStyle = ['#000', '#fff3c4', fire[3], fire[2]][q]; c.beginPath(); for (i = 0; i <= 40; i++) { var a = i * 0.15708, l = r * (i % 2 ? 1.12 + 0.08 * Math.sin(t / 45 + i) : 0.94); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); } c.fill(); } c.globalCompositeOperation = 'source-over';
        }
        wake(c, t, W, H, m);
      });
      [620, 860, 1020, 1140].forEach(k.shake); k.shake(burst);
    },
    // a giant shadow lion rises behind the mountains in front of the moon, draws back, and its mane flares out as it roars, and the moon behind it bursts wide open on the logo
    DET: function (k) {
      var land = 1620, roar = 640, open = 1160, ink = '#01121f', blue = '#0076b6';
      // spikes of mane round the back of the head, r long; flare spreads them
      function mane(c, col, r, n, flare, t) { c.fillStyle = col; c.beginPath(); c.moveTo(0.5, -0.5); for (var i = 0; i <= n; i++) { var a = -1.1 - i / n * 4.1, R = r * (0.95 + 0.2 * rnd(i + n)) * (1 + flare * (0.2 + 0.03 * Math.sin(t / 22 + i * 2))), v = r * (0.84 + flare * 0.06), g = 2.05 / n, b = a - 0.14; c.lineTo(-0.2 + Math.cos(a + g) * v, 0.05 + Math.sin(a + g) * v); c.quadraticCurveTo(-0.2 + Math.cos(a + g * 0.5) * R * 1.02, 0.05 + Math.sin(a + g * 0.5) * R * 1.02, -0.2 + Math.cos(b - g * 0.5) * R * 1.12, 0.05 + Math.sin(b - g * 0.5) * R * 1.12); c.quadraticCurveTo(-0.2 + Math.cos(b - g * 0.35) * R * 0.94, 0.05 + Math.sin(b - g * 0.35) * R * 0.94, -0.2 + Math.cos(a - g) * v, 0.05 + Math.sin(a - g) * v); } c.lineTo(0.35, 0.8); c.closePath(); c.fill(); }
      // the head facing right, about 1.6 long, all one color but its eye and ear. jaw: how far its mouth is open
      function lion(c, jaw, t) {
        path(c, ink, 'M-1.6 .5L.3 .6L.7 5L-2.8 5Z'); mane(c, blue, 1.6, 10, jaw * 1.3, t); mane(c, ink, 1.3, 9, jaw, t);
        c.save(); c.translate(0.12, 0.3); c.rotate(jaw * 0.5); path(c, ink, 'M.54 .1L.68 -.24L.78 .1Z'); path(c, ink, 'M-.5 -.25L.1 0L.4 .07L.7 .04C.88 .06 .92 .26 .82 .38L.74 .72L.58 .5L.44 .92L.26 .58L.04 .98L-.16 .5L-.6 .4Z'); c.restore();
        path(c, ink, 'M.84 .12L.99 .54L1.09 .1Z');
        path(c, ink, 'M-.7 -.3C-.5 -.84 -.1 -.98 .2 -.88C.4 -.8 .46 -.64 .54 -.54L.98 -.44C1.14 -.42 1.24 -.32 1.22 -.18L1.12 .12C1.08 .22 .98 .23 .88 .2L.56 .2L.3 .32L.1 .5L-.5 .5Z');
        path(c, '#fff', 'M.2 -.5L.6 -.3C.48 -.18 .28 -.24 .2 -.5Z'); path(c, blue, 'M-.34 -.62C-.5 -.86 -.4 -1.08 -.22 -1.04C-.06 -1 -.04 -.8 -.12 -.66Z');
      }
      reveal(k, open, land + 40, '#fff,#e6f3fb 30%,#5db2de 72%,#0076b6', 0.86, 460, { at: open + 60 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, x, y, p, s = Math.min(1, W / 2), R = Math.min(1.85, W * 1.05), D = Math.hypot(W, H + Math.abs(m)) + 0.3, rise = out(on(t, 60, 480)), back = ease(on(t, 470, 600)) * (1 - ease(on(t, 620, 700))), jaw = ease(on(t, 620, 710)), q = Math.pow(on(t, open, land), 1.4), buzz = jaw * Math.sin(t / 11) * 0.014, hx = -Math.min(0.62 * s, W * 0.4);
        sky(c, W, H, m, ['#00243d', '#0a6aa6', '#8fd0f0']); dot(c, 'rgba(230,246,252,.35)', 0, 0, R * 1.18); dot(c, '#f7fcfe', 0, 0, R);
        function range(col, b, h, n, k0) { y = m + H * b; var P = [[-W - 0.4, m + H + 0.5]]; for (i = 0; i <= n; i++) { x = -W - 0.3 + i * (W * 2 + 0.6) / n; P.push([x - 0.3, y + 0.1], [x + 0.2, y - h * (0.45 + rnd(i + k0 + 40) * 0.6)]); } P.push([W + 0.4, y], [W + 0.4, m + H + 0.5]); poly(c, col, P); }
        range('#5fa9d2', 0.34, 0.9, 7, 3);
        c.save(); c.translate(hx - back * 0.25 * s + buzz, m - 0.2 * s + (1 - rise) * (H + 2)); c.rotate(-back * 0.16 - jaw * 0.3); c.scale(s, s); lion(c, jaw, t); c.restore();
        // the roar: bold arcs out of its mouth
        if (jaw) for (i = 0; i < 3; i++) { p = (t - roar) / 420 - i * 0.33; if (p < 0) continue; p %= 1; c.globalAlpha = (1 - p) * jaw; c.strokeStyle = blue; c.lineWidth = 0.1 + p * 0.1; c.lineCap = 'round'; c.beginPath(); c.arc(hx + 0.9 * s, m - 0.3 * s, (0.6 + p * 2.6) * s, -0.6, 0.35); c.stroke(); } c.globalAlpha = 1;
        range('#06426b', 0.8, 0.7, 8, 11); range(ink, 1.02, 0.55, 9, 23);
        if (q) { c.globalCompositeOperation = 'destination-out'; dot(c, '#000', 0, 0, 0.1 + q * D); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#fff'; c.lineWidth = 0.16; c.beginPath(); c.arc(0, 0, 0.1 + q * D, 0, 7); c.stroke(); }
        wake(c, t, W, H, m);
      });
      [650, 780, 910, 1040].forEach(k.shake);
    },
    // a red-hot iron comes down on dark leather and burns in a gold G
    GB: function (k) {
      var z = k.zoom, L = k.size, me = 'url(web/props/gbrand.webp) 50% 50%/contain no-repeat', w = Math.min(1500, Math.max(innerWidth * 1.1 / z, 900)), cy = (innerHeight / 2 - k.top) / k.unit * 0.4, press = 500, lift = 800, cool = 1290;
      function letter(css, glow) { var o = k.box(0, 0, 'filter:' + glow), d = document.createElement('div'); d.style.cssText = 'width:' + L + 'px;height:' + L + 'px;margin:' + -L / 2 + 'px;-webkit-mask:' + me + ';mask:' + me + ';' + css; o.appendChild(d); return o; }
      k.near(k.pic('leather', w, w * 0.64), 0, [[0, cy, 1, 0, 0], [0, cy, 1, 0, 1, 0.2], [0, cy, 1, 0, 1, 0.37], [0, cy, 0.985, 0, 1, 0.4], [0, cy, 1, 0, 1, 0.46], [0, cy, 1, 0, 1, 0.88], [0, cy, 1, 0, 0]], cool + 60, 0, { ease: 'linear', under: true });
      // the burn: charred edge, then gold that starts out glowing
      k.raw(letter('background:#140700', 'drop-shadow(0 0 ' + 5 * z + 'px #000) drop-shadow(0 0 ' + 12 * z + 'px #1a0800)'), 0, 0, [{ transform: 'scale(1.05)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.1 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.9 }, { transform: 'scale(1.05)', opacity: 0 }], cool + 40 - press, press);
      k.raw(letter('background:linear-gradient(rgba(255,190,30,.25),rgba(255,182,18,.25)),url(web/props/goldleaf.webp) 50% 50%/' + 260 * z + 'px', 'drop-shadow(0 ' + 2 * z + 'px 1px rgba(255,220,140,.35))'), 0, 0, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], cool + 190 - press, press);
      k.raw(letter('background:url(web/props/molten.webp) 50% 50%/' + 240 * z + 'px', 'drop-shadow(0 0 ' + 16 * z + 'px #ff7a10) drop-shadow(0 0 ' + 40 * z + 'px rgba(255,90,0,.8))'), 0, 0, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], 780, press);
      // the iron, seen from behind: a glowing G on a steel rod
      var iron = k.box(0, 0, ''), hot = letter('background:linear-gradient(rgba(255,120,20,.25),rgba(120,20,0,.45)),url(web/props/molten.webp) 30% 40%/' + 300 * z + 'px', 'drop-shadow(0 ' + 3 * z + 'px 0 #7a1c00) drop-shadow(0 ' + 7 * z + 'px 0 #3a0d02) drop-shadow(0 0 ' + 30 * z + 'px #ff6a10)'); hot.style.position = 'absolute'; hot.style.margin = '0';
      var rod = k.box(60, 900, 'position:absolute;margin:0;left:' + -30 * z + 'px;top:0;transform-origin:50% 0;transform:rotate(-28deg);background:linear-gradient(transparent,rgba(0,0,0,.35)),linear-gradient(#ff7a1e,rgba(200,50,0,.6) 12%,transparent 34%),linear-gradient(90deg,#15171b,#8d949e 38%,#3a3e45 62%,#0d0e11);clip-path:polygon(34% 0,66% 0,100% 100%,0 100%)');
      iron.append(hot, rod);
      k.near(iron, 0, [[0.5, 0.9, 2.3, 0, 0], [0.32, 0.55, 1.75, 0, 1, 0.3], [0, 0, 1, 0, 1, 0.5], [0, 0, 0.99, 0, 1, 0.76], [0.12, 0.2, 1.25, 0, 1, 0.84], [0.6, 1.1, 2.4, 0, 0]], 1000, 0, { ease: 'linear' });
      k.shake(press); k.shake(press + 90);
      times(9, function (i, t, s) { k.near(k.paint('puff', 'brightness(1.1)'), 250, [[s * t * 0.5, -0.1, 0.3, i * 50, 0], [s * (0.2 + t * 0.6), -0.7 - i % 3 * 0.25, 1, i * 50 + 30, 0.5, 0.35], [s * (0.3 + t * 0.9), -1.7 - i % 3 * 0.4, 1.9, i * 50 + 70, 0]], 900, press + 10 + i * 45, { ease: 'ease-out' }); });
      times(14, function (i) { var a = i * 0.449, r = 1 + i % 3 * 0.4; k.near(k.box(6, 6, 'border-radius:50%;background:#fff0b0;box-shadow:0 0 10px 3px #ff7a10'), 0, [[Math.cos(a) * 0.4, Math.sin(a) * 0.4, 1, 0], [Math.cos(a) * r, Math.sin(a) * r - 0.2, 1, 0, 1, 0.45], [Math.cos(a) * r * 1.3, Math.sin(a) * r + 0.6, 0.3, 0, 0]], 520, press + i * 12, { gone: true, ease: 'ease-out' }); });
      k.logo([[0, 0, 1, 0, 0], [0, 0, 1.15, 0, 1, 0.5], [0, 0]], 420, cool); k.ring(cool + 160, 12);
    },
    // a cartoon bull charges straight at you, faster and faster, smashes into the screen, and the broken glass falls away from the logo
    HOU: function (k) {
      var land = 1640, smash = 1080, fall = 1190, navy = '#03202f', mid = '#0d3f5a', bone = '#f6ecd6', cuts = [], shot;
      times(13, function (i) { cuts.push(i * 0.4833 + (rnd(i + 2) - 0.5) * 0.24); });
      // the bull from the front, its nose near 0, 0 and its horns 2.8 across. ph: its run
      function bull(c, ph) {
        [-1, 1].forEach(function (d) { var u = ease((Math.sin(ph + (d > 0 ? 0 : 3.14)) + 1) / 2), kx = d * (0.5 + 0.08 * u), ky = 0.95 - 0.35 * u, hy = 1.55 - 0.6 * u; limb(c, '#000', [[d * 0.45, 0.2], [kx, ky], [d * 0.46, hy]], 0.36); limb(c, navy, [[d * 0.45, 0.2], [kx, ky], [d * 0.46, hy]], 0.26); poly(c, bone, [[d * 0.46 - 0.13, hy - 0.02], [d * 0.46 + 0.13, hy - 0.02], [d * 0.46 + 0.17, hy + 0.17], [d * 0.46 - 0.17, hy + 0.17]]); });
        dot(c, '#000', 0, -0.32, 0.98, 0.98); dot(c, navy, 0, -0.32, 0.93, 0.93); path(c, mid, 'M-.55 -1C-.2 -1.26 .2 -1.26 .55 -1C.3 -1.1 -.3 -1.1 -.55 -1Z');
        [-1, 1].forEach(function (d) {
          c.save(); c.scale(d, 1); path(c, '#000', 'M.26 -.8C.7 -.84 .98 -.78 1.08 -1.06C1.14 -1.28 1.2 -1.46 1.38 -1.66C1.54 -1.16 1.5 -.58 1.1 -.42C.8 -.32 .5 -.36 .3 -.42Z'); path(c, bone, 'M.3 -.74C.72 -.78 1.04 -.72 1.14 -1.02C1.18 -1.2 1.22 -1.34 1.34 -1.5C1.46 -1.12 1.42 -.62 1.07 -.48C.8 -.38 .5 -.42 .34 -.48Z'); path(c, '#d9c49a', 'M.34 -.48C.5 -.42 .8 -.38 1.07 -.48C1.32 -.58 1.42 -.86 1.42 -1.14C1.36 -.86 1.24 -.68 1.02 -.6C.8 -.53 .5 -.56 .33 -.58Z');
          path(c, '#000', 'M.36 -.42C.6 -.42 .86 -.34 .98 -.1C.8 0 .54 -.04 .36 -.2Z'); path(c, mid, 'M.42 -.36C.6 -.35 .78 -.28 .88 -.12C.74 -.07 .56 -.1 .42 -.22Z'); c.restore();
        });
        path(c, '#000', 'M-.5 -.68C-.24 -.84 .24 -.84 .5 -.68C.58 -.4 .5 -.1 .4 .16C.4 .32 .44 .42 .4 .58C.3 .82 -.3 .82 -.4 .58C-.44 .42 -.4 .32 -.4 .16C-.5 -.1 -.58 -.4 -.5 -.68Z'); path(c, mid, 'M-.45 -.64C-.22 -.78 .22 -.78 .45 -.64C.52 -.4 .45 -.1 .35 .16L-.35 .16C-.45 -.1 -.52 -.4 -.45 -.64Z'); path(c, navy, 'M0 -.74C.2 -.74 .32 -.7 .45 -.64C.52 -.4 .45 -.1 .35 .16L0 .16Z');
        path(c, '#a71930', 'M-.35 .14C-.2 .06 .2 .06 .35 .14C.36 .32 .4 .42 .36 .55C.26 .76 -.26 .76 -.36 .55C-.4 .42 -.36 .32 -.35 .14Z');
        [-1, 1].forEach(function (d) { dot(c, '#000', d * 0.17, 0.36, 0.08, 0.055, d * -0.5); path(c, '#000', d > 0 ? 'M.1 -.2L.42 -.42L.36 -.14Z' : 'M-.1 -.2L-.42 -.42L-.36 -.14Z'); path(c, '#ff4a2a', d > 0 ? 'M.17 -.2L.37 -.33L.33 -.17Z' : 'M-.17 -.2L-.37 -.33L-.33 -.17Z'); });
        c.strokeStyle = '#000'; c.lineWidth = 0.12; c.beginPath(); c.arc(0, 0.56, 0.17, 0.1, 3.04); c.stroke(); c.strokeStyle = '#ffc62f'; c.lineWidth = 0.065; c.stroke();
        var P = []; for (var i = 0; i < 10; i++) { var r = i % 2 ? 0.05 : 0.125; P.push([Math.sin(i * 0.6283) * r, -0.54 - Math.cos(i * 0.6283) * r]); } poly(c, '#fff', P);
      }
      function scene(c, t, W, H, m) {
        var i, a, p = on(t, 60, smash), s = 0.2 + 2.5 * Math.pow(p, 2.7), y = m * (1 - p) * 0.9 + 0.1 * p, ph = t / 58, q, z;
        full(c, W, H, m, '#c8203a'); for (i = 0; i < 14; i++) { a = i * 0.4488 + 0.1; poly(c, '#a71930', [[0, y - 0.1], [Math.cos(a) * 12, y + Math.sin(a) * 12], [Math.cos(a + 0.22) * 12, y + Math.sin(a + 0.22) * 12]]); }
        dot(c, '#e8445a', 0, y - 0.1, 0.5 + s * 1.1);
        // dust thrown up on both sides
        for (i = 0; i < 26; i++) { q = (t / 420 + rnd(i)) % 1; z = i % 2 ? 1 : -1; dot(c, i % 3 ? '#f3b3a8' : '#ffd9cd', z * (0.35 + q * (1.1 + rnd(i + 5))) * s * 1.1, y + (1.45 - q * (0.5 + rnd(i + 3) * 0.8)) * s, s * 0.34 * (1 - q * 0.6) * on(q, 0, 0.15)); }
        c.save(); c.translate(Math.sin(ph / 2) * 0.05 * s, y - Math.abs(Math.sin(ph / 2)) * 0.14 * s); c.rotate(Math.sin(ph / 2) * 0.05); c.scale(s, s); bull(c, ph); c.restore();
      }
      reveal(k, smash, land + 40, '#fff,#f6dfe2 32%,#d8606f 72%,#a71930', 0.86, 460, { at: fall + 60 });
      film(k, land + 60, function (c, t, W, H, m) {
        var D = Math.hypot(W, H + Math.abs(m)) + 0.6, n = cuts.length, g;
        if (t < smash) { scene(c, t, W, H, m); return wake(c, t, W, H, m); }
        // the last picture is kept, so the pieces don't each have to draw it again
        if (!shot) { scene(c, smash, W, H, m); shot = document.createElement('canvas'); shot.width = c.canvas.width; shot.height = c.canvas.height; shot.getContext('2d').drawImage(c.canvas, 0, 0); c.clearRect(-W - 1, m - H - 1, W * 2 + 2, H * 2 + 2); }
        var tall = W * 2 * shot.height / shot.width;
        // pieces of glass around the point it hit, two rings of them, each with its part of the picture
        g = on(t, fall, land - 50);
        function P(i, r) { var a = cuts[(i + n) % n] + (i >= n ? 6.283 : 0); r *= r > 2 ? 1 : 0.8 + rnd((i % n) + 11) * 0.5; return [Math.cos(a) * r, Math.sin(a) * r]; }
        for (var j = 1; j >= 0; j--) for (var i = 0; i < n; i++) {
          var A = j ? P(i, 1.05) : [0, 0], B = P(i, j ? D * 1.1 : 1.05), C = P(i + 1, j ? D * 1.1 : 1.05), E = j ? P(i + 1, 1.05) : [0, 0], x = (B[0] + C[0]) / 2, y = (B[1] + C[1]) / 2, l = Math.hypot(x, y) || 1, u = on(g, rnd(i + j * 20) * 0.18, 1), cx = (A[0] + B[0] + C[0] + E[0]) / 4, cy = (A[1] + B[1] + C[1] + E[1]) / 4; if (u === 1) continue;
          c.save(); c.translate(cx + x / l * u * 1.6, cy + y / l * u * 0.8 + u * u * (H * 2 + 2.6)); c.rotate((rnd(i + j * 9) - 0.5) * u * 2.2); c.translate(-cx, -cy);
          function edge() { c.beginPath(); [A, B, C, E].forEach(function (v, q) { c[q ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.closePath(); }
          edge(); c.fillStyle = '#a71930'; c.fill(); c.save(); c.clip(); c.drawImage(shot, -W, m - tall / 2, W * 2, tall); if ((i + j) % 3 === 0) { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(-W - 5, m - H - 5, W * 2 + 10, H * 2 + 10); } c.restore();
          edge(); c.strokeStyle = '#fff'; c.lineWidth = 0.05; c.lineJoin = 'round'; c.stroke(); c.restore();
        }
        if (t < smash + 70) { c.globalAlpha = 0.7 * (1 - on(t, smash, smash + 70)); full(c, W, H, m, '#fff'); c.globalAlpha = 1; }
      });
      [420, 640, 820, 960].forEach(k.shake); k.shake(smash); k.shake(smash + 90);
    },
    // the first herd in one solid color: horses gallop straight at you out of a white moon, the leader always in front, until it fills the screen; the rest run by on both sides of you and the logo is in the gap
    IND: function (k) {
      var land = 1800, shut = 1280, blue = '#002c5f', herd = [];
      // the middle one runs at the back; the ones in front pass you on both sides first
      herd.push({ x: 0, z: 0, ph: 0 }); times(24, function (i) { herd.push({ x: (i % 2 ? 1 : -1) * [1.05, 2, 1.45, 2.9, 1.2, 2.4, 3.6][(i >> 1) % 7] * (0.95 + rnd(i) * 0.15), z: -4.6 + i * 0.2, ph: rnd(i) * 6 }); });
      // one horse coming at you with its head turned a little to the right, 2.7 tall, its hooves at 0, 0
      function horse(c, x, y, s, ph, d) {
        var v = Math.sin(ph + 1) * 0.07;
        c.save(); c.translate(x, y - Math.abs(Math.sin(ph / 2)) * 0.2 * s); c.scale(d * s, s);
        [-1, 1].forEach(function (e) { var u = Math.max(0, Math.sin(ph + e + 2.6)); limb(c, blue, [[e * 0.18, -1], [e * 0.32, -0.64 - u * 0.1], [e * 0.28, -0.14 - u * 0.25]], 0.11); });
        // the front legs: one reaches down while the other folds up
        [-1, 1].forEach(function (e) { var u = ease((Math.sin(ph + (e > 0 ? 0 : 3.14)) + 1) / 2), kx = e * (0.22 + 0.1 * u), ky = -0.52 - 0.32 * u, hx = e * (0.2 - 0.02 * u), hy = -0.1 - 0.38 * u; limb(c, blue, [[e * 0.2, -1], [kx, ky]], 0.18); limb(c, blue, [[kx, ky], [hx, hy]], 0.1); poly(c, blue, [[hx - 0.06, hy - 0.02], [hx + 0.06, hy - 0.02], [hx + 0.09, hy + 0.11], [hx - 0.09, hy + 0.11]]); });
        path(c, blue, 'M-.34 -1.3C-.42 -1 -.32 -.66 0 -.64C.32 -.66 .42 -1 .34 -1.3Z');
        c.translate(0, Math.sin(ph) * 0.06);
        path(c, blue, 'M-.37 -1.1C-.36 -1.5 -.32 -1.92 -.14 -2.26C-.06 -2.4 .1 -2.42 .18 -2.34L.24 -2C.12 -1.76 .26 -1.45 .37 -1.1Z');
        path(c, blue, 'M-.12 -2.3C-.02 -2.46 .16 -2.46 .26 -2.33C.36 -2.18 .5 -2.02 .62 -1.86C.68 -1.76 .64 -1.65 .54 -1.65C.45 -1.65 .4 -1.7 .33 -1.77C.24 -1.82 .12 -1.84 .04 -1.96Z');
        poly(c, blue, [[-0.08, -2.34], [-0.05, -2.66], [0.08, -2.42]]); poly(c, blue, [[0.08, -2.4], [0.17, -2.68], [0.23, -2.34]]);
        c.fillStyle = blue; c.beginPath(); c.moveTo(0.02, -2.42); [[-0.44, -2.44 + v], [-0.24, -2.22], [-0.62, -2.14 + v], [-0.32, -1.9], [-0.66, -1.78 + v], [-0.34, -1.56]].forEach(function (p, i) { if (i % 2) c.lineTo(p[0], p[1]); else c.quadraticCurveTo(p[0] + 0.24, p[1] - 0.12, p[0], p[1]); }); c.lineTo(0, -1.5); c.fill();
        c.restore();
      }
      reveal(k, shut, land + 40, '#fff,#dfeafa 35%,#6ea3e6 75%,#0a4a9c', 0.86, 460, { at: shut + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, q, x, y, hy = m + H * 0.06, f = 1.5, near = 0.26 + 9.4 * Math.pow(1 - on(t, 0, shut), 1.2), gone = Math.pow(on(t, shut + 20, land), 1.2), s = H / 2.1;
        if (t < shut) {
          sky(c, W, H, m, ['#3f86d8', '#9cc8f7', '#e9f2fd', '#c9def7', '#8fb9ea']); dot(c, '#fff', 0, hy - 0.55, Math.min(1.45, W * 0.85));
          for (i = 0; i < 9; i++) { x = (i - 4) * W * 0.27; poly(c, '#8fb9ea', [[x - 0.9, hy + 0.05], [x + (rnd(i) - 0.5) * 0.5, hy - 0.3 - rnd(i + 4) * 0.4], [x + 0.9, hy + 0.05]]); }
          c.fillStyle = '#b9d5f5'; c.fillRect(-W - 0.3, hy, W * 2 + 0.6, H * 2);
          for (i = 0; i < 22; i++) { q = f / (0.35 + (i * 0.45 + near * 1.6) % 9.9); c.fillStyle = '#a5c7ef'; c.fillRect(-W - 0.3, hy + 0.95 * q, W * 2 + 0.6, 0.08 * q); }
          herd.map(function (h) { return { h: h, z: h.z + near }; }).filter(function (o) { return o.z > 0.24; }).sort(function (a, b) { return b.z - a.z; }).forEach(function (o, n) {
            q = f / o.z; x = o.h.x * q; y = hy + 0.95 * q; if (Math.abs(x) > W + q) return;
            // dust between the rows keeps every horse apart from the ones behind it
            for (i = 0; i < 7; i++) dot(c, i % 2 ? '#f3f8ff' : '#d5e6fa', x + (i / 6 - 0.5) * q * 1.5, y - rnd(i + n) * 0.3 * q, q * (0.15 + 0.13 * rnd(i * 7 + n + Math.floor(t / 90))));
            horse(c, x, y, q * 0.8, t / 60 + o.h.ph, x < -0.01 ? -1 : 1);
          });
          c.globalAlpha = on(t, shut - 60, shut - 10); full(c, W, H, m, blue); c.globalAlpha = 1;
        } else [-1, 1].forEach(function (d) {
          // the back of the herd runs by on both sides of you
          x = d * (gone * (W + 1.5 * s) - 0.35 * s); q = s * (1 + gone * 0.5); c.fillStyle = blue; c.fillRect(d > 0 ? x + 0.55 * q : x - 0.55 * q - W * 2 - 5, m - H - 0.5, W * 2 + 5, H * 2 + 1);
          for (i = 0; i < 6; i++) horse(c, x + d * (0.1 + i % 2 * 0.45) * q, m - H + (i + 1.1) * 0.86 * q, q * 0.8, t / 60 + i * 2, d);
        });
        wake(c, t, W, H, m);
      });
      [420, 640, 820, 970, 1100, 1210].forEach(k.shake);
    },
    // eyes blink open all over a dark jungle, a jaguar bolts across and right past your face until its spots fill the screen, and the spots open up on the logo
    JAX: function (k) {
      var land = 1620, close = 800, coat = 1010, open = 1100, cat = img('toonjaguar'), eyes = [[-0.78, -0.62, 1.1], [-0.3, -0.42, 0.7], [0.36, -0.7, 0.9], [0.8, -0.3, 1.2], [-0.62, 0.12, 0.8], [0.12, -0.08, 0.65], [0.55, 0.3, 0.9], [-0.86, 0.62, 1], [-0.2, 0.52, 1.1], [0.84, 0.72, 0.8]], spots = [];
      for (var i = -6; i < 7; i++) for (var j = -6; j < 7; j++) spots.push([(i + (j % 2 ? 0.5 : 0)) * 0.92 + (rnd(i * 13 + j + 90) - 0.5) * 0.22, j * 0.8 + (rnd(i + j * 17 + 200) - 0.5) * 0.2, 0.3 + rnd(i * 3 + j + 50) * 0.08, i * 7 + j * 3 + 100]);
      function blob(c, x, y, r, n) { for (var q = 0; q < 9; q++) { var a = q * 0.698, e = r * (0.86 + rnd(n + q) * 0.28), A = (q + 0.5) * 0.698, e2 = r * 1.06; if (!q) c.moveTo(x + Math.cos(a - 0.349) * r, y + Math.sin(a - 0.349) * r); c.quadraticCurveTo(x + Math.cos(a) * e * 1.12, y + Math.sin(a) * e * 1.12, x + Math.cos(A) * e2 * 0.95, y + Math.sin(A) * e2 * 0.95); } }
      reveal(k, coat, land + 40, '#fff,#d8f3f2 32%,#3fa9ae 72%,#006778', 0.86, 460, { at: open + 80 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, p, x, y, s = Math.min(1, W / 2.5), z = on(t, close, coat + 30), w = 4.4 * s * Math.pow(9, z * z), g = on(t, open, land);
        if (t < coat + 40) {
          sky(c, W, H, m, ['#00171c', '#003840', '#005b66']);
          // jungle: three layers of big leaves
          [['#00444d', 0.95, 11, 3], ['#002c33', 0.75, 9, 21], ['#00161a', 0.6, 8, 47]].forEach(function (l, n) { for (i = 0; i < l[2] * 2; i++) { var top = i % 2, X = -W + (i / (l[2] * 2 - 1)) * W * 2, a = (top ? 3.14 : 0) + (rnd(i + l[3]) - 0.5) * 1.1 + Math.sin(t / 500 + i) * 0.03, h = l[1] * H * (0.55 + rnd(i + l[3] + 9) * 0.6); c.save(); c.translate(X, top ? m - H - 0.1 - n * 0.1 : m + H + 0.1 + n * 0.1); c.rotate(a); c.scale(h * 0.62, h); path(c, l[0], 'M0 0C-.34 -.3 -.3 -.75 0 -1C.3 -.75 .34 -.3 0 0Z'); c.restore(); } });
          eyes.forEach(function (e, n) {
            p = on(t, 60 + n * 48, 130 + n * 48); if (!p) return; var blink = Math.abs(Math.sin(t / 260 + n * 1.7)) < 0.12 ? 0.1 : 1, r = 0.17 * e[2] * s * 1.15; x = e[0] * W; y = m + e[1] * H;
            [-1, 1].forEach(function (d) { c.save(); c.translate(x + d * r * 1.35, y); c.rotate(d * 0.28); c.scale(r, r * p * blink); path(c, '#ffd23f', 'M-1 .1C-.5 -.75 .5 -.75 1 -.1C.5 .6 -.5 .6 -1 .1Z'); dot(c, '#00161a', 0, -0.03, 0.2, 0.5); c.restore(); });
          });
          // the jaguar: across once, far off, then back and past your face
          p = on(t, 330, 720); if (p && p < 1) put(c, cat, 8, t / 42 % 8, mix(W + 1.6 * s, -W - 1.6 * s, p), m + H * 0.42, 2.7 * s, 0, 1);
          if (t > close - 200) { p = on(t, close - 200, coat); put(c, cat, 8, t / 42 % 8, mix(-W - 2.3 * s, 0, out(p)) - z * z * w * 0.05, m + H * 0.05, w, 0, 1, true); }
        }
        // its coat, close up; then every spot becomes a hole
        if (t > coat - 60) {
          var zoom = 0.62 + 0.38 * out(on(t, coat - 60, open + 60)), hole = Math.pow(g, 1.25) * 1.02;
          c.globalAlpha = on(t, coat - 60, coat); c.save(); c.translate(0, m * 0.6); c.scale(zoom, zoom); if (hole < 0.95) full(c, W / zoom, H / zoom, m, '#f2a71b');
          c.fillStyle = '#ffc64a'; c.beginPath(); if (!g) spots.forEach(function (q) { blob(c, q[0] + 0.42, q[1] + 0.36, 0.09, q[3] + 4); }); c.fill();
          [['#1a1206', 1.25, 0], ['#c97a10', 0.62, 1]].forEach(function (l) { if (l[2] && g > 0.02) return; c.fillStyle = l[0]; c.beginPath(); spots.forEach(function (q) { if (Math.abs(q[0]) < (W + 0.8) / zoom && Math.abs(q[1]) < (H + 1) / zoom) blob(c, q[0], q[1], q[2] * l[1] + hole * 1.05, q[3]); }); if (hole < 0.95) c.fill(); });
          if (g < 0.02) { c.fillStyle = '#1a1206'; c.beginPath(); spots.forEach(function (q) { blob(c, q[0] + 0.03, q[1] - 0.02, 0.055, q[3] + 2); }); c.fill(); c.strokeStyle = '#f2a71b'; c.lineWidth = 0.09; c.beginPath(); spots.forEach(function (q) { [0, 2.3, 4].forEach(function (o) { var a = o + rnd(q[3]) * 6; c.moveTo(q[0] + Math.cos(a) * q[2] * 0.6, q[1] + Math.sin(a) * q[2] * 0.6); c.lineTo(q[0] + Math.cos(a) * q[2] * 1.4, q[1] + Math.sin(a) * q[2] * 1.4); }); }); c.stroke(); }
          if (g > 0) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath(); spots.forEach(function (q) { blob(c, q[0], q[1], 0.02 + hole * 1.25, q[3]); }); c.fill('nonzero'); c.globalCompositeOperation = 'source-over'; }
          c.restore(); c.globalAlpha = 1;
        }
        wake(c, t, W, H, m);
      });
      k.shake(coat - 40);
    },
    // a black Kansas twister lit red from inside tears across the plain and spits the logo out
    KC: function (k) {
      var z = k.zoom, top = -k.top / k.unit, low = (innerHeight - k.top) / k.unit, W = innerWidth / k.unit, wide = Math.max(innerWidth * 1.2, 900) / z, H = innerHeight / z, red = 'grayscale(1) sepia(1) saturate(5) hue-rotate(-38deg) ';
      k.near(k.box(1700, 900, 'border-radius:50%;background:radial-gradient(closest-side,rgba(227,24,55,.55),rgba(120,10,24,.25) 55%,transparent)'), 0, [[0, low * 0.5, 0.6, 0, 0], [0, low * 0.5, 0.9, 0, 0.7, 0.3], [0, low * 0.3, 1.1, 0, 1, 0.8], [0, 0, 1.5, 0, 0]], 1600, 0, { under: true });
      [[250, -0.3, 1], [620, 0.32, 2], [1020, -0.14, 1]].forEach(function (b, i) { // red lightning behind it
        var s = Math.min(560, H * 0.62), d = k.pic('strike' + b[2], s, s * 1.4); d.style.marginTop = 0; d.style.filter = 'sepia(1) saturate(6) hue-rotate(-45deg) brightness(1.1)';
        k.raw(d, b[1] * W, top + 0.3, [{ clipPath: 'inset(0 0 100% 0)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: 0.2 }, { clipPath: 'inset(0 0 0 0)', opacity: 0.25, offset: 0.35 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: 0.45 }, { clipPath: 'inset(0 0 0 0)', opacity: 0 }], 380, b[0], { under: true }); k.shake(b[0] + 60);
      });
      // the funnel: far off, then bearing down on the middle
      var fh = H * 1.15, fw = fh * 0.8, y = (top + low) / 2 - 0.1, path = [[-W * 0.42, y + 0.1, 0.55, 0, 0], [-W * 0.3, y + 0.1, 0.62, 3, 1, 0.14], [W * 0.16, y, 0.78, -3, 1, 0.42], [-W * 0.1, y, 0.95, 3, 1, 0.66], [0, y, 1.1, 0, 1, 0.84], [0, y, 1.9, 0, 0]];
      k.near(k.sprite('twister', 8, fw, fh, 420), 0, path, 1620, 0, { under: true, ease: 'linear' });
      times(18, function (i) { // dust and torn up ground round its foot
        var q = i / 18, s = 130 + i % 4 * 45, pt = path.slice(1, 5).map(function (p, n) { var a = i * 1.3 + n * 2.6; return [p[0] + Math.cos(a) * 0.95 * p[2], low - 0.12 + Math.sin(a) * 0.22 - i % 3 * 0.12, p[2] * 1.25, n * 90 + i * 30, 0.85, p[5]]; });
        k.near(k.paint('puff', 'sepia(.6) saturate(1.5) hue-rotate(-25deg) brightness(.34)'), s, [[pt[0][0], pt[0][1], 0.4, 0, 0]].concat(pt, [[Math.cos(q * 6.28) * 3, low - 0.6, 2, 360, 0]]), 1620, 0, { under: i % 2 > 0, ease: 'linear' });
      });
      times(26, function (i) { // debris caught in the wind, circling up
        var s = 26 + i % 5 * 13, n = 14, spin = i % 2 ? 1 : 0.8, ps = times2(n, function (j, t) {
          var p = path[Math.min(4, 1 + Math.floor(t * 3.99))], x0 = path[1][0] + 0, f = t * 3 % 1, a = path[Math.min(4, 1 + Math.floor(t * 3))], b = path[Math.min(4, 2 + Math.floor(t * 3))], cx = a[0] + (b[0] - a[0]) * f, an = i * 1.7 + t * 15 * spin, up = ((i * 0.37 + t * 1.2) % 1), r = 0.35 + up * 1.5;
          return [cx + Math.cos(an) * r, low - 0.2 - up * (low - top) * 0.8, 0.75 + Math.sin(an) * 0.35, t * 900, up < 0.06 || up > 0.94 || j === 0 || j === n - 1 ? 0 : 1];
        });
        k.near(i % 4 ? k.sprite('rock', 4, s * 1.3, s * 1.3, 0, '', i % 4) : k.box(s * 3, s * 0.5, 'background:linear-gradient(#7a5330,#2c1a0d);clip-path:polygon(0 20%,96% 0,100% 70%,6% 100%)'), 0, ps, 1400, 60, { ease: 'linear', under: i % 3 === 0 });
      });
      [[-1, 0, 1.1], [1, 60, 1.2]].forEach(function (c) { var h = wide * 0.4, d = k.pic('storm', wide, h); d.style.filter = 'sepia(.7) hue-rotate(-40deg) saturate(1.7) brightness(.6)'; k.near(d, 0, [[c[0] * W * 0.9, top - 0.5, c[2], 0], [c[0] * W * 0.22, top - 0.3, c[2], 0, 1, 0.25], [c[0] * W * 0.1, top - 0.3, c[2] * 1.05, 0, 1, 0.82], [c[0] * W, top - 0.6, c[2] * 1.1, 0, 0]], 1720, c[1], { ease: 'ease-out' }); });
      [800, 940, 1080, 1200].forEach(k.shake);
      k.logo([[0, 0.5, 0.1, -1440, 0], [0, 0.35, 0.3, -900, 1, 0.25], [0, 0, 1.45, 0, 1, 0.72], [0, 0]], 720, 1050); k.flash(1470); k.shake(1570); k.ring(1530, 14);
      times(22, function (i) { var a = i * 0.2856, r = 1.8 + i % 4 * 0.5; k.near(k.sprite('rock', 4, 44 + i % 4 * 18, 44 + i % 4 * 18, 0, '', i % 4), 0, [[0, 0, 0.3, 0, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.8, 1, 200, 1, 0.42], [Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.2 + 1.2, 1, 420, 0]], 800, 1500, { ease: OUT }); });
    },
    // two giant cartoon rams charge in from both sides and butt heads, the crash splits the screen down the middle, and they are thrown back with a half each
    LA: function (k) {
      var land = 1560, hit = 960, navy = '#001b4d', blue = '#0b3fa8', gold = '#ffd100', dusk = '#e0a200', horn = [];
      times(40, function (i, t) { var a = -0.55 - t * 6.1, r = 0.86 * Math.pow(1 - t, 0.62) + 0.1, w = 0.27 * Math.pow(1 - t, 0.75) + 0.02; horn.push([-0.5 + Math.cos(a) * r, 0.02 + Math.sin(a) * r * 1.02, Math.cos(a), Math.sin(a), w]); });
      // a ram facing right, its forehead at 0, 0. bow tips its head down
      function ram(c, bow) {
        c.save(); c.translate(-0.35, 0.4);
        path(c, '#000', 'M-.2 -.75C-1.2 -1.35 -2.6 -1.45 -7 -1.35L-7 6L-1.6 6C-1.3 3.4 -.6 2 .1 .75Z'); path(c, blue, 'M-.25 -.65C-1.2 -1.25 -2.6 -1.35 -7 -1.25L-7 6L-1.7 6C-1.4 3.4 -.7 2 0 .7Z'); path(c, navy, 'M-1.1 1.6C-1.6 2.6 -1.9 4 -2 6L-1.7 6C-1.4 3.4 -.7 2 0 .7C-.4 .9 -.8 1.1 -1.1 1.6Z');
        for (var i = 0; i < 4; i++) path(c, navy, ['M-1.7 -.7C-1.5 -.5 -1.3 -.5 -1.1 -.6C-1.2 -.3 -1.5 -.25 -1.7 -.7Z', 'M-2.6 -.5C-2.4 -.25 -2.15 -.25 -1.95 -.4C-2.05 -.05 -2.4 0 -2.6 -.5Z', 'M-2 .5C-1.8 .75 -1.55 .75 -1.35 .6C-1.45 .95 -1.8 1 -2 .5Z', 'M-3.2 .6C-3 .85 -2.75 .85 -2.55 .7C-2.65 1.05 -3 1.1 -3.2 .6Z'][i]);
        c.rotate(bow);
        path(c, '#000', 'M-.66 -.4C-.4 -.92 .2 -.86 .46 -.48L1.16 .4C1.32 .62 1.26 .9 1 .95C.76 1 .62 .86 .46 .78C.2 .84 0 .9 -.2 1L-.7 .9Z'); path(c, '#2a66e0', 'M-.56 -.38C-.34 -.8 .16 -.75 .38 -.42L1.07 .45C1.18 .62 1.14 .8 .97 .84C.78 .88 .66 .76 .46 .67C.2 .74 0 .8 -.22 .88L-.6 .8Z'); path(c, blue, 'M-.6 .8L-.22 .88C0 .8 .2 .74 .46 .67C.66 .76 .78 .88 .97 .84C1.06 .82 1.12 .76 1.12 .66C.9 .7 .7 .56 .5 .5C.2 .5 -.2 .5 -.6 .4Z');
        path(c, '#fff', 'M.2 -.1L.52 .1C.46 .22 .3 .2 .2 -.1Z'); path(c, '#000', 'M.1 -.26L.6 .06L.56 .13L.14 -.12Z'); dot(c, '#000', 0.42, 0.1, 0.045); dot(c, '#000', 1.0, 0.62, 0.06, 0.035, 0.8); c.strokeStyle = '#000'; c.lineWidth = 0.045; c.lineCap = 'round'; c.beginPath(); c.moveTo(1.08, 0.78); c.quadraticCurveTo(0.9, 0.78, 0.76, 0.68); c.stroke();
        // the horn, with its ridges
        [['#000', 0.075], [gold, 0]].forEach(function (l) { var A = [], B = []; horn.forEach(function (h) { A.push([h[0] + h[2] * (h[4] + l[1]), h[1] + h[3] * (h[4] + l[1])]); B.unshift([h[0] - h[2] * (h[4] + l[1]), h[1] - h[3] * (h[4] + l[1])]); }); poly(c, l[0], A.concat(B)); });
        var A = [], B = []; horn.forEach(function (h) { A.push([h[0] - h[2] * h[4] * 0.25, h[1] - h[3] * h[4] * 0.25]); B.unshift([h[0] - h[2] * h[4], h[1] - h[3] * h[4]]); }); poly(c, dusk, A.concat(B));
        c.strokeStyle = '#000'; c.lineWidth = 0.035; c.beginPath(); horn.forEach(function (h, i) { if (i % 3 !== 1 || i > 34) return; c.moveTo(h[0] - h[2] * h[4], h[1] - h[3] * h[4]); c.lineTo(h[0] + h[2] * h[4], h[1] + h[3] * h[4]); }); c.stroke();
        c.restore();
      }
      reveal(k, hit - 20, land + 40, '#fff,#fff6cf 30%,#6f9bf0 72%,#003594', 0.86, 420, { at: hit + 50 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1.1, W * 0.52), g = Math.pow(on(t, hit + 40, land), 1.25), x, n = 18, zig = [], cy = m * 0.4 - 0.1, D = Math.hypot(W, H) + 1;
        // in, a step back, then the charge
        x = t < 420 ? mix(W + 1.6, 0.42 * W, out(on(t, 40, 420))) : t < 700 ? mix(0.42 * W, 0.62 * W, ease(on(t, 420, 700))) : mix(0.62 * W, 0, Math.pow(on(t, 700, hit), 2.2));
        for (i = 0; i <= n; i++) zig.push([(i % 2 ? 0.3 : -0.3) * (0.7 + rnd(i) * 0.6), m - H - 0.4 + i * (H * 2 + 0.8) / n]);
        [-1, 1].forEach(function (d) {
          c.save(); c.translate(d * g * (W + 1.6), 0); c.rotate(d * g * 0.12);
          c.beginPath(); c.moveTo(d * (W + 1), m - H - 0.8); zig.forEach(function (q) { c.lineTo(t < hit ? 0 : q[0], q[1]); }); c.lineTo(d * (W + 1), m + H + 0.8); c.closePath(); c.save(); c.clip();
          full(c, W + 1, H + 1, m, '#5b93f5'); for (i = 0; i < 16; i++) { var a = i * 0.3927 + 0.1; poly(c, '#7badff', [[0, cy], [Math.cos(a) * 12, cy + Math.sin(a) * 12], [Math.cos(a + 0.2) * 12, cy + Math.sin(a + 0.2) * 12]]); }
          c.restore(); c.save(); c.beginPath(); c.rect(d > 0 ? -0.4 : -W - 1.4, m - H - 1, W + 1.8, H * 2 + 2); c.clip();
          // dust behind the hooves
          for (i = 0; i < 12; i++) { var u = (t / 480 + rnd(i)) % 1; dot(c, i % 2 ? '#dfeaff' : '#b9d2ff', d * (x + W * 0.35 + u * 1.6), m + H - 0.1 - u * 0.6 * rnd(i + 4), 0.3 + 0.35 * u); }
          c.translate(d * x, cy + (t < hit ? Math.sin(t / 55) * 0.05 : 0)); c.scale(-d * s, s); ram(c, mix(0.1, 0.55, on(t, 640, hit - 60)) - (t > 420 && t < 700 ? Math.sin(on(t, 420, 700) * 3.14) * 0.25 : 0) - g * 0.8); c.restore(); c.restore();
        });
        // the crash
        if (t > hit - 10 && t < hit + 210) { var p = on(t, hit - 10, hit + 210); [['#000', 0.1], ['#fff', 0], [gold, -0.35]].forEach(function (l) { var P = []; for (i = 0; i < 26; i++) { var r = Math.max(0, (0.5 + out(p) * 1.5 + l[1]) * (i % 2 ? 1 : 0.55 + rnd(i) * 0.15) * (1 - p * p)); P.push([Math.cos(i * 0.2417) * r, cy + Math.sin(i * 0.2417) * r]); } if (p < 0.55 || l[1] >= 0) poly(c, l[0], P); }); }
        wake(c, t, W, H, m);
      });
      k.shake(hit); k.shake(hit + 90); k.shake(hit + 180);
    },
    // a black storm closes in, lightning walks across it, and the biggest strike of all burns the bolt into the sky
    LAC: function (k) {
      var top = -k.top / k.unit, H = innerHeight / k.unit, W = innerWidth / k.unit, wide = Math.max(innerWidth * 1.15, 900) / k.zoom;
      // lit from inside
      [[-0.28, 330], [0.3, 620], [0, 930]].forEach(function (g) { k.near(k.box(1000, 560, 'border-radius:50%;background:radial-gradient(closest-side,rgba(150,195,255,.85),rgba(60,110,230,.35) 50%,transparent)'), 0, [[g[0] * W, top + 0.7, 0.8, 0, 0], [g[0] * W, top + 0.7, 1, 0, 1, 0.12], [g[0] * W, top + 0.7, 1, 0, 0.25, 0.3], [g[0] * W, top + 0.7, 1.1, 0, 0.8, 0.42], [g[0] * W, top + 0.7, 1, 0, 0]], 460, g[1] - 30, { under: true }); });
      [[-1, 0.62, 1.15, 0.5, 0, true], [1, 0.5, 1, 0.75, 60, true], [-1, 0.12, 1.05, 1, 140, false], [1, -0.02, 1.2, 1, 90, false]].forEach(function (c) {
        var d = k.paint('storm', c[3] < 1 ? 'brightness(' + c[3] + ')' : 'none'), h = wide * 0.4; d.style.cssText += ';width:' + wide * k.zoom + 'px;height:' + h * k.zoom + 'px;margin:' + -h * k.zoom / 2 + 'px ' + -wide * k.zoom / 2 + 'px';
        k.near(d, 0, [[c[0] * W * 1.15, top + c[1], c[2], 0], [c[0] * W * 0.24, top + c[1] + 0.12, c[2], 0, 1, 0.4], [c[0] * W * 0.12, top + c[1] + 0.12, c[2] * 1.05, 0, 1, 0.78], [c[0] * W * 1.2, top + c[1] - 0.4, c[2] * 1.1, 0, 0]], 1720, c[4], { under: c[5], ease: 'ease-out' });
      });
      times(40, function (i) { var x = -1.2 + (i * 0.618) % 2.5; k.go(k.box(3, 90 + i % 3 * 40, 'border-radius:9px;background:linear-gradient(transparent,rgba(170,205,255,.6))'), 0, [[x, -1.4, 1, 14], [x - 0.22, 1.4, 1, 14]], 380 + i % 4 * 50, 250 + (i * 53) % 900, { ease: 'linear', under: i % 3 > 0, gone: true }); });
      function bolt(n, x, size, delay, flip) {
        var d = k.paint('strike' + n), h = size * 1.406; d.style.cssText += ';width:' + size * k.zoom + 'px;height:' + h * k.zoom + 'px;margin:0 ' + -size * k.zoom / 2 + 'px;transform-origin:50% 0';
        var m = 'scaleX(' + (flip ? -1 : 1) + ')';
        k.raw(d, x, top + 0.5, [{ clipPath: 'inset(0 0 100% 0)', opacity: 1, transform: m }, { clipPath: 'inset(0 0 0 0)', opacity: 1, transform: m, offset: 0.16 }, { clipPath: 'inset(0 0 0 0)', opacity: 0.25, transform: m, offset: 0.32 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, transform: m, offset: 0.42 }, { clipPath: 'inset(0 0 0 0)', opacity: 0, transform: m }], 430, delay); k.shake(delay + 70);
      }
      var tall = innerHeight * 0.95 / k.zoom / 1.406, reach = (k.top - 0.5 * k.unit) / k.zoom / 1.406;
      bolt(1, -0.3 * W, tall, 330); bolt(2, 0.31 * W, tall * 0.95, 620); bolt(1, -0.06, reach, 930, true); bolt(2, 0.03, reach * 1.05, 1000);
      k.flash(970); k.shake(1080);
      k.near(k.box(640, 640, 'border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(120,190,255,.75) 35%,transparent)'), 0, [[0, 0, 0.1, 0, 0], [0, 0, 1, 0, 1, 0.3], [0, 0, 1.7, 0, 0]], 520, 990, { under: true });
      k.near(k.paint('../logos/LAC', 'brightness(0) invert(1) drop-shadow(0 0 22px #8fd0ff)'), k.size / k.zoom, [[0, 0, 0.9, 0, 0], [0, 0, 1.25, 0, 1, 0.2], [0, 0, 1.2, 0, 1, 0.5], [0, 0, 1, 0, 0]], 520, 1000);
      k.logo([[0, 0, 0.9, 0, 0], [0, 0, 1.25, 0, 1, 0.3], [0, 0]], 500, 1010); k.ring(1060, 12);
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
    // cartoon dolphins leap in mirrored pairs across a giant orange sun, each pair bigger, and the splash of the last one covers the screen and runs down off the logo
    MIA: function (k) {
      var land = 1700, cover = 1190, fish = img('toondolphin'), pairs = [[60, 640, 1.5, 0.95, 0.3, 0], [300, 660, 1.9, 1.25, 0.34, 0], [540, 660, 2.4, 1.6, 0.42, 1], [760, 640, 3.6, 2.1, 0.5, 2]]; // when, for how long, how long the dolphin is, how high, where it meets the sea, behind which wave
      reveal(k, cover, land + 40, '#fff,#d9f6f6 32%,#5cc8cc 72%,#008e97', 0.86, 480, { at: cover + 120 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, s = Math.min(1, W / 2.7), sea = m + H * 0.4, R = Math.min(1.55, W * 0.95), p;
        function waves(y, col, amp, len, speed, foam) { [0, 1].forEach(function (q) { if (q && !foam) return; c.fillStyle = q ? col : foam || col; c.beginPath(); c.moveTo(-W - 0.4, m + H + 0.6); for (i = 0; i <= 44; i++) { var X = -W - 0.4 + i * (W * 2 + 0.8) / 44; c.lineTo(X, y + (q ? 0.09 : 0) - amp * Math.pow(Math.abs(Math.sin(X * len + t / speed)), 1.4)); } c.lineTo(W + 0.4, m + H + 0.6); c.fill(); }); }
        function leap(q) {
          p = on(t, q[0], q[0] + q[1]); if (!p || p === 1) return; var base = m + H * q[4] + 0.5 * s, w = q[2] * s;
          [-1, 1].forEach(function (d) {
            var x = d * mix(-Math.min(W * 0.95, 2.6 * s), Math.min(W * 0.95, 2.6 * s), p), y = base - Math.sin(p * 3.1416) * (q[3] * s + H * 0.32), v = Math.cos(p * 3.1416) * 1.05;
            put(c, fish, 5, Math.min(4, p * 5), x, y, w, d * -v, 1, d > 0);
            // drops
            for (i = 0; i < 7; i++) { var u = on(p, 0.02 + i * 0.02, 0.4 + i * 0.05); if (u && u < 1) dot(c, i % 2 ? '#fff' : '#bfeef0', d * (-Math.min(W * 0.95, 2.6 * s) + (rnd(i) - 0.35) * 1.3 * u * s), base - 0.4 - Math.sin(u * 3.14) * (0.5 + rnd(i + 3) * 0.9) * s, 0.06 * s * (1 + rnd(i + 6))); }
          });
        }
        if (t < cover) {
          sky(c, W, H, m, ['#fc4c02', '#ff8a3c', '#ffd08a']); for (i = 0; i < 18; i++) { var a = i * 0.349 + t / 2600; poly(c, 'rgba(255,214,140,.35)', [[0, 0], [Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a + 0.17) * 12, Math.sin(a + 0.17) * 12]]); }
          var up = (1 - out(on(t, 0, 500))) * 1.2; dot(c, '#ffb14a', 0, up, R * 1.14); dot(c, '#fff0c2', 0, up, R);
          waves(sea, '#5cc8cc', 0.12, 2.1, 330); pairs.forEach(function (q) { if (!q[5]) leap(q); }); waves(m + H * 0.52, '#1fa9b0', 0.16, 1.7, -290, '#c9f2f2'); pairs.forEach(function (q) { if (q[5] === 1) leap(q); }); waves(m + H * 0.7, '#008e97', 0.2, 1.3, 260, '#c9f2f2'); pairs.forEach(function (q) { if (q[5] === 2) leap(q); });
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
    // the great gates of a New Orleans garden shake three times and burst open, and the light behind them is the logo
    NO: function (k) {
      var land = 1420, open = 640, ink = '#0b0a08', gold = '#d3bc8d', lit = '#f3e3bd', dim = '#9c8350';
      // a fleur-de-lis, about 1 tall, its middle at 0, 0
      function lily(c, col) { path(c, col, 'M0 -.55C.16 -.34 .2 -.18 .1 .06L.05 .14L-.05 .14L-.1 .06C-.2 -.18 -.16 -.34 0 -.55Z'); path(c, col, 'M.1 .12C.12 -.1 .28 -.26 .42 -.16C.54 -.06 .46 .12 .33 .08C.4 .02 .34 -.06 .27 0C.2 .06 .2 .1 .19 .14ZM-.1 .12C-.12 -.1 -.28 -.26 -.42 -.16C-.54 -.06 -.46 .12 -.33 .08C-.4 .02 -.34 -.06 -.27 0C-.2 .06 -.2 .1 -.19 .14Z'); path(c, col, 'M-.25 .14L.25 .14L.25 .22L-.25 .22ZM-.06 .22L.06 .22L.12 .4L0 .5L-.12 .4ZM.1 .22C.12 .34 .24 .36 .28 .28L.2 .22ZM-.1 .22C-.12 .34 -.24 .36 -.28 .28L-.2 .22Z'); }
      reveal(k, 300, land + 60, '#fff,#fff6df 30%,#ecd59c 70%,#c2a25e', 0.72, 620, { at: open + 40, ease: 'cubic-bezier(.3,.1,.3,1)' });
      film(k, land + 80, function (c, t, W, H, m) {
        var i, j, bang = 0, g = on(t, open, land - 40), sw = g * g * (3 - 2 * g), n = Math.max(3, Math.round(W / 0.62)), gap = W / n;
        [60, 255, 450].forEach(function (b, q) { var a = on(t, b, b + 185); if (a && a < 1) bang += Math.sin(a * 22) * (1 - a) * (0.03 + q * 0.012); });
        [-1, 1].forEach(function (d) {
          // each gate turns on its hinge at the side of the screen
          c.save(); c.translate(d * (W + 0.05), 0); c.transform(Math.max(0.001, Math.cos(sw * 1.5)), d * sw * -0.12, 0, 1 + sw * 0.28, 0, 0); c.translate(-d * (W + 0.05), 0); c.translate(d * Math.abs(bang), bang * 0.4);
          var L = d > 0 ? 0 : -W - 0.6; c.fillStyle = '#1c1830'; c.fillRect(L, m - H - 1, W + 0.6, H * 2 + 2);
          // night behind the bars: a moonlit garden
          c.save(); c.beginPath(); c.rect(L, m - H - 1, W + 0.6, H * 2 + 2); c.clip(); c.fillStyle = '#2a2447'; for (i = 0; i < 7; i++) dot(c, '#2a2447', (rnd(i + (d > 0 ? 9 : 0)) * W) * d, m + H * (0.55 + rnd(i) * 0.3), 0.8); c.restore();
          function bar(x, y, w, h) { c.fillStyle = '#000'; c.fillRect(x - w / 2 - 0.035, y - 0.035, w + 0.07, h + 0.07); c.fillStyle = gold; c.fillRect(x - w / 2, y, w, h); c.fillStyle = lit; c.fillRect(x - w / 2 + w * 0.12, y, w * 0.25, h); }
          for (i = 0; i <= n; i++) { var x = d * (i * gap + 0.09), top = m - H * (0.62 + 0.26 * Math.pow(1 - i / n, 1.6)); if (i) { bar(x, top, 0.085, H * 3); c.save(); c.translate(x, top - 0.16); c.scale(0.62, 0.62); lily(c, '#000'); c.scale(0.86, 0.86); lily(c, gold); c.restore(); } }
          // the rails, and a ring with a lily in it
          [[-0.38, 0.13], [0.36, 0.13], [0.5, 0.08], [0.92, 0.16]].forEach(function (r) { c.fillStyle = '#000'; c.fillRect(L, m + H * r[0] - 0.035, W + 0.6, r[1] + 0.07); c.fillStyle = gold; c.fillRect(L, m + H * r[0], W + 0.6, r[1]); c.fillStyle = dim; c.fillRect(L, m + H * r[0] + r[1] * 0.65, W + 0.6, r[1] * 0.35); });
          var X = d * W * 0.5, r = Math.min(0.62, W * 0.4); dot(c, '#000', X, m, r + 0.13); dot(c, gold, X, m, r + 0.09); dot(c, '#000', X, m, r - 0.03); dot(c, '#1c1830', X, m, r - 0.07); c.save(); c.translate(X, m); c.scale(r * 1.7, r * 1.7); lily(c, '#000'); c.scale(0.9, 0.9); lily(c, gold); c.restore();
          bar(d * 0.1, m - H * 1.2, 0.17, H * 3); c.restore();
        });
        // the lock, until it breaks
        if (t < open + 260) { var f = on(t, open - 20, open + 260); c.save(); c.translate(bang * 2 + f * 0.6, m + 0.08 + f * f * (H + 1.5) - Math.sin(f * 3.14) * 0.3); c.rotate(f * 2.4 + bang * 3); c.strokeStyle = '#000'; c.lineWidth = 0.17; c.beginPath(); c.arc(0, -0.2, 0.17, 3.14, 0); c.stroke(); c.strokeStyle = lit; c.lineWidth = 0.09; c.stroke(); poly(c, '#000', [[-0.33, -0.23], [0.33, -0.23], [0.33, 0.33], [-0.33, 0.33]]); poly(c, gold, [[-0.28, -0.18], [0.28, -0.18], [0.28, 0.28], [-0.28, 0.28]]); poly(c, dim, [[-0.28, 0.16], [0.28, 0.16], [0.28, 0.28], [-0.28, 0.28]]); dot(c, '#000', 0, -0.02, 0.07); poly(c, '#000', [[-0.035, 0], [0.035, 0], [0.055, 0.16], [-0.055, 0.16]]); c.restore(); }
        wake(c, t, W, H, m);
      });
      [60, 255, 450, open].forEach(k.shake);
    },
    // a giant walks through from left to right: only the legs fit on screen, every step shakes it, and the logo drops in behind
    NYG: function (k) {
      var h = innerHeight, L = h * 1.12, hipY = h * 0.95 - k.top - L, N = 3, T = 1500, sw = 24 / 57.3, step = 2 * L * Math.sin(sw), F = 36, u = k.unit;
      function hipX(t) { return (1.5 - t * N) * step; }
      k.near(k.box(1900, 1200, 'border-radius:50%;background:radial-gradient(closest-side,rgba(30,70,190,.5),transparent)'), 0, [[0, 0.6, 0.6, 0, 0], [0, 0.6, 1, 0, 1, 0.4], [0, 0.6, 1.2, 0, 0]], 1550, 60, { under: true });
      [[1, 0.42], [0, 0.88]].forEach(function (leg) { // the far leg first, darker
        var w = h * 0.2, cloth = 'background:url(web/props/cloth.webp) ', hip = k.box(0, 0, 'filter:brightness(' + leg[1] + ')');
        function part(css) { var d = document.createElement('div'); d.style.cssText = 'position:absolute;' + css; return d; }
        var thigh = part('left:' + -w / 2 + 'px;top:0;width:' + w + 'px;height:' + L / 2 + 'px;transform-origin:50% 0;' + cloth + '0 0/200% 100%;border-radius:0 0 ' + w / 2 + 'px ' + w / 2 + 'px');
        var shin = part('left:4%;top:' + (L / 2 - w * 0.4) + 'px;width:92%;height:' + (L / 2 + w * 0.15) + 'px;transform-origin:50% ' + w * 0.4 + 'px;' + cloth + '100% 0/200% 100%;border-radius:' + w / 2 + 'px ' + w / 2 + 'px 12px 12px');
        var foot = k.paint('workboot'); foot.style.cssText += ';position:absolute;left:' + -w * 0.15 + 'px;top:' + (L - w * 1.42) + 'px;width:' + w * 1.85 + 'px;height:' + w * 1.85 + 'px;transform-origin:35% 20%';
        var knee = part('left:0;top:0;width:' + w + 'px;height:0;transform-origin:50% ' + L / 2 + 'px'); knee.appendChild(foot); knee.appendChild(shin); thigh.appendChild(knee); hip.appendChild(thigh);
        var a = [], b = [], c = [], d = [];
        times(F + 1, function (i, t) {
          var p = Math.PI * (N * t + leg[0]), th = sw * 57.3 * Math.cos(p), bend = Math.max(0, -Math.sin(p)) * 48, lean = sw * Math.abs(Math.cos(p));
          a.push({ transform: 'translate(' + -hipX(t) + 'px,' + (hipY + L * (1 - Math.cos(lean))) + 'px) scaleX(-1)' }); b.push({ transform: 'rotate(' + th + 'deg)' }); c.push({ transform: 'rotate(' + -bend + 'deg)' }); d.push({ transform: 'rotate(' + (bend - th) * 0.8 + 'deg) scaleX(-1)' });
        });
        k.raw(hip, 0, 0, a, T, 80); [[thigh, b], [knee, c], [foot, d]].forEach(function (x) { x[0].animate(x[1], { duration: T, delay: 80, fill: 'both' }); });
      });
      times(N + 1, function (i, t) {
        var x = (L * Math.sin(sw) - hipX(t)) / u, y = (h * 0.9 - k.top) / u, at = 80 + T * t; k.shake(at); k.shake(at + 90);
        [-1, 1].forEach(function (s) { times(3, function (j) { k.near(k.sprite('rock', 4, 46, 46, 0, '', j), 0, [[x + s * 0.3, y, 0.4, 0], [x + s * (0.8 + j * 0.5), y - 0.9 - j * 0.35, 1, s * 200, 1, 0.45], [x + s * (1.3 + j * 0.8), y + 0.3, 1, s * 420]], 560, at, { ease: 'linear', gone: true }); }); });
        [-1, 1].forEach(function (s) { times(3, function (j) { k.near(k.paint('puff', 'sepia(1) hue-rotate(-12deg) saturate(1.1) brightness(.6)'), 380, [[x + s * 0.3, y, 0.3, 0, 0], [x + s * (0.9 + j * 0.4), y - 0.15 - j * 0.3, 1, 0, 1, 0.4], [x + s * (1.6 + j * 0.5), y - 0.4 - j * 0.3, 1.4, 0, 0]], 520, at - 20, { flip: s > 0, ease: OUT }); }); });
      });
      k.logo([[0, -6, 1, 12], [0, 0.05, 1, 0, 1, 0.55], [0, -0.35, 1, -5, 1, 0.75], [0, 0]], 620, 980, 'linear'); k.shake(1320);
    },
    // five fighters come out of the night straight at you and roar past on every side; the logo breaks the sound barrier behind them
    NYJ: function (k) {
      times(34, function (i) { var a = i * 2.4, r = 0.25 + i % 7 * 0.16; k.go(k.box(4, 4, 'border-radius:50%;background:#dff'), 0, [[Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0.5, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 1, 0, 0.8, 0.3], [Math.cos(a) * r * 3, Math.sin(a) * r * 3, 1.8, 0, 0]], 1000, 0, { ease: 'ease-in', under: true }); });
      function near(t) { return 0.055 / (1.055 - t); } // how big something looks as it flies at you
      [[0, -0.1], [-0.75, 0.02], [0.75, 0.02], [-1.35, 0.42], [1.35, 0.42]].forEach(function (p, i) {
        var f = [], tr = [], T = 900, x = p[0] * 0.9, y = p[1] * 0.9 - 0.18;
        times(22, function (j, t) { var z = near(t) * 7; f.push([x * z * 1.15, y * z + (i ? 0 : -0.16 * z), z, p[0] * 9, j ? 1 : 0]); });
        f.push([x * 11, y * 11 - 1, 9, p[0] * 9, 0]);
        [-1, 1].forEach(function (s) { k.near(k.box(17, 17, 'border-radius:50%;background:#fff;box-shadow:0 0 22px 9px rgba(190,255,225,.9)'), 0, f.slice(0, 20).map(function (q) { return [q[0] + s * 0.32 * q[2], q[1] + 0.03 * q[2], 0.4 + q[2] * 0.55, 0, q[4]]; }), T * 0.86, i * 45, { ease: 'linear', gone: true }); });
        k.near(jet(340), 0, f, T, i * 45, { ease: 'linear', gone: true });
        // the smoke each one leaves, seen end on
        var a = Math.atan2(y, x) * 57.3; if (!i) a = -90;
        k.raw(k.box(1500, 150, 'margin-left:0;transform-origin:0 50%;background:linear-gradient(90deg,rgba(235,255,245,.9),rgba(170,215,195,.35) 60%,transparent);filter:blur(5px);clip-path:polygon(0 47%,100% 0,100% 100%,0 53%)'), 0, 0, [{ transform: 'rotate(' + a + 'deg) scaleX(0)', opacity: 0 }, { transform: 'rotate(' + a + 'deg) scaleX(1)', opacity: 0.9, offset: 0.25 }, { transform: 'rotate(' + a + 'deg) scale(1.1,1.6)', opacity: 0 }], 800, 780 + i * 40, { under: true });
      });
      function jet(size) { var b = k.box(0, 0, ''), j = k.paint('fighter'); j.style.cssText += ';position:absolute;width:' + size * k.zoom + 'px;height:' + size * 0.543 * k.zoom + 'px;margin:' + -size * 0.27 * k.zoom + 'px ' + -size / 2 * k.zoom + 'px'; b.appendChild(j); return b; }
      [420, 640, 780, 860, 940].forEach(k.shake); k.flash(980);
      // the boom: a cone of cloud rings
      times(4, function (i) { k.near(k.box(420, 420, 'border-radius:50%;border:' + (34 - i * 7) + 'px solid rgba(235,255,246,.75);filter:blur(4px)'), 0, [[0, 0, 0.15, 0, 0], [0, 0, 0.7, 0, 1, 0.25], [0, 0, 3.6 - i * 0.5, 0, 0]], 780, 970 + i * 80, { ease: OUT }); });
      k.logo([[0, 0, 0.02, 0, 0], [0, 0, 0.1, 0, 1, 0.35], [0, 0, 1.45, 0, 1, 0.75], [0, 0]], 720, 620, 'ease-in'); k.shake(1170);
      // two more cross over the top with their afterburners lit
      [[-1, -0.55, 330], [1, 0.62, 260]].forEach(function (p, i) {
        var s = p[0], b = k.box(0, 0, ''), j = k.paint('jettop'), z = p[2] * k.zoom; j.style.cssText += ';position:absolute;width:' + z + 'px;height:' + z + 'px;margin:' + -z / 2 + 'px';
        b.appendChild(k.box(620, 26, 'position:absolute;margin-left:' + z * 0.4 + 'px;border-radius:9px 99px 99px 9px;background:linear-gradient(90deg,#fff,#ffb347 14%,rgba(255,90,20,.6) 35%,transparent);filter:blur(2px)')); b.appendChild(j);
        k.go(b, 0, [[-s * 2.2, p[1] + 0.12, 1, -s * -4], [s * 2.6, p[1] - 0.12, 1, -s * -4]], 700, 1080 + i * 110, { ease: 'linear', flip: s > 0 });
      });
    },
    // the Liberty Bell swings, rings and cracks wide open; eagles pour out of it with the logo
    PHI: function (k) {
      function swing(a) { return { transform: 'rotate(' + a + 'deg)', transformOrigin: '50% 6%' }; }
      var S = 540, z = parseFloat(k.box(S, S, '').style.width), f = [[0, 0], [30, 0.2], [-28, 0.42], [24, 0.64], [-14, 0.82], [0, 0.995]], bell = k.paint('oldbell', 'drop-shadow(0 0 26px rgba(255,205,120,.45))');
      bell.style.cssText += ';width:' + z + 'px;height:' + z + 'px;margin:' + -z / 2 + 'px';
      k.raw(bell, 0, 0, f.map(function (p, i) { var o = swing(p[0]); o.offset = p[1]; o.opacity = i ? 1 : 0; return o; }).concat([{ transform: 'none', opacity: 0 }]), 985, 60);
      [260, 480, 690].forEach(function (d) { times(2, function (i) { k.near(k.box(300, 300, 'border:7px solid #ffd98a;border-radius:50%'), 0, [[0, 0.4, 0.7, 0, 0], [0, 0.4, 1.2, 0, 0.8, 0.2], [0, 0.4, 3.6, 0, 0]], 650, d + i * 90, { ease: OUT }); }); k.shake(d); });
      // green light leaks out just before it breaks
      k.near(k.box(520, 520, 'border-radius:50%;background:radial-gradient(closest-side,#e8fff8,#19b9a2 30%,rgba(0,110,96,.5) 60%,transparent)'), 0, [[0, 0.3, 0.1, 0, 0], [0, 0.2, 0.7, 0, 0.9, 0.55], [0, 0, 2.2, 0, 1, 0.75], [0, 0, 3, 0, 0]], 620, 760);
      k.shake(1040); k.flash(1020);
      var pts = [[0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [66, 100], [33, 100], [0, 100], [0, 50]];
      pts.forEach(function (p, i) {
        var q = pts[(i + 1) % pts.length], x = (p[0] + q[0] - 100) / 40, y = (p[1] + q[1] - 100) / 50, piece = k.paint('oldbell', 'none'); piece.style.clipPath = 'polygon(50% 55%,' + p[0] + '% ' + p[1] + '%,' + q[0] + '% ' + q[1] + '%)';
        k.near(piece, S, [[0, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0.02], [x * 0.8, y - 0.3, 1, x * 40, 1, 0.4], [x * 1.8, y + 3.4, 0.9, x * 120, 0]], 850, 1040, { ease: 'linear' });
      });
      times(13, function (i) {
        var a = i * 0.4833 - 1.2, x = Math.cos(a), y = Math.sin(a), d = aim(x * k.aspect, y), big = i % 3 ? 1.1 : 1.9;
        k.go(k.sprite('baldeagle', 6, 300, 320, 330), 0, [[x * 0.06, y * 0.06 + 0.04, 0.15, d.turn, 0], [x * 0.3, y * 0.36, 0.6, d.turn, 1, 0.2], [x * 1.75, y * 1.9, big, d.turn]], 820 + i % 4 * 60, 1030 + i % 5 * 45, { flip: d.flip, ease: 'cubic-bezier(.3,.3,.7,1)' });
      });
      k.logo([[0, 0.2, 0, 0, 0], [0, 0, 1.4, -4, 1, 0.55], [0, 0]], 460, 1040);
      times(16, function (i) { var a = i * 0.3927, r = 1.7 + i % 3 * 0.5; var s = 95 + i % 3 * 28; k.near(k.sprite('plume', 5, s * 0.275, s, 0, '', i % 2 ? 1 : 4), 0, [[0, 0, 0.3, 0, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.75, 1, a * 80, 1, 0.4], [Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.75 + 1.2, 1, a * 80 + 160, 0]], 950, 1060, { ease: OUT }); });
    },
    // a ball of lava the size of the logo crashes down, a hammer pounds it twice, and it cools into the logo
    PIT: function (k) {
      var glow = k.box(600, 600, 'border-radius:50%;background:radial-gradient(closest-side,rgba(255,110,0,.8),rgba(255,60,0,.25) 55%,transparent)');
      k.near(glow, 0, [[0, -5, 1, 0], [0, 0, 1, 0, 1, 0.25], [0, 0, 1.15, 0, 1, 0.45], [0, 0, 1, 0, 1, 0.6], [0, 0, 1.6, 0, 1, 0.82], [0, 0, 1.4, 0, 0]], 1350, 0, { under: true, ease: 'linear' });
      k.near(k.paint('lava', 'brightness(1.35)'), k.size / k.zoom, [[0, -5, 1, -160], [0, 0, 1, 0, 1, 0.24], [0, -0.12, 1, 5, 1, 0.31], [0, 0, 1, 8, 1, 0.38], [0, 0, 1.02, 14, 1, 0.5], [0, 0.09, 0.93, 14, 1, 0.55], [0, 0, 1, 20, 1, 0.64], [0, 0, 1.03, 24, 1, 0.89], [0, 0.09, 0.93, 24, 1, 0.94], [0, 0, 1, 24, 0]], 1300, 0, { ease: 'linear' });
      k.shake(300);
      k.near(k.pic('sledge', 270, 473), 0, [[3.6, -2, 1, 40, 0], [1.6, -0.9, 1, 38, 1, 0.3], [1.0, -0.1, 1, -62, 1, 0.42], [1.55, -0.9, 1, 38, 1, 0.68], [0.96, -0.06, 1.1, -66, 1, 0.8], [1.5, -0.8, 1, 10, 1, 0.9], [3.8, -2.4, 1, 40, 0]], 1300, 130, { ease: 'linear' });
      [[670, 18], [1165, 40]].forEach(function (h) {
        k.shake(h[0]); k.shake(h[0] + 110); k.flash(h[0] - 20);
        times(h[1], function (i) {
          var a = i * 6.283 / h[1] + 0.3, r = 1.7 + i % 4 * 0.5, s = 14 + i % 5 * 9;
          k.near(k.box(s, s, 'background:radial-gradient(#fff3b0,#ff9a1f 45%,#e03a00);border-radius:50% 45% 55% 50%;box-shadow:0 0 16px #ff6a00'), 0, [[Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.4, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 0.5, 1, 90, 1, 0.45], [Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.8 + 2.2, 0.5, 200, 0]], 800, h[0], { ease: 'ease-out', gone: true });
        });
      });
      k.logo([[0, 0.09, 0.93, 0, 0], [0, 0.09, 0.93, 0, 1, 0.12], [0, 0, 1.2, 0, 1, 0.55], [0, 0]], 480, 1150); k.ring(1170, 14);
    },
    // the seahawk bursts up out of the sea, spreads huge wings and beats them, blowing feathers everywhere
    SEA: function (k) {
      var y0 = k.swell([[0.35, 1, 0.8, false], [0.7, 1.45, 1.15, true], [1.2, 1.95, 1.5, true]], 'hue-rotate(6deg) saturate(1.7)', 0, 1550);
      k.logo([[0, 3.6, 0.7, -14], [0, 3.4, 0.75, -10, 1, 0.24], [0, -0.7, 1.15, 5, 1, 0.52], [0, 0.1, 1, -2, 1, 0.68], [0, -0.14, 1, 0, 1, 0.8], [0, 0.05, 1, 0, 1, 0.9], [0, 0]], 1850, 100);
      k.shake(640); k.spray(0, y0 + 0.2, 1.7, 600); k.spray(-0.5, y0 + 0.3, 1.1, 660); k.spray(0.5, y0 + 0.3, 1.1, 660);
      [-1, 1].forEach(function (s) {
        var wing = k.box(0, 0, '');
        times(10, function (i, t) {
          var len = 520 - t * 250, f = k.box(len, 10, 'position:absolute;left:0;top:0;margin:-5px 0;transform-origin:0 50%'), p = k.sprite('plume', 5, len * 0.24, len, 0, '', i % 3 === 1 ? 4 : i % 3 ? 1 : 3);
          p.style.cssText += ';position:absolute;left:50%;top:50%;transform:rotate(90deg)'; f.appendChild(p);
          wing.appendChild(f);
          var open = -48 + t * 78;
          f.animate([{ transform: 'rotate(80deg) scaleX(.1)', opacity: 0 }, { transform: 'rotate(' + open + 'deg) scaleX(1)', opacity: 1, offset: 0.24 }, { transform: 'rotate(' + (open + 38) + 'deg) scaleX(.92)', opacity: 1, offset: 0.42 }, { transform: 'rotate(' + open + 'deg) scaleX(1)', opacity: 1, offset: 0.58 }, { transform: 'rotate(' + (open + 38) + 'deg) scaleX(.92)', opacity: 1, offset: 0.76 }, { transform: 'rotate(' + (open - 6) + 'deg) scaleX(1.1)', opacity: 0 }], { duration: 1250, delay: 980 + i * 12, easing: 'ease-in-out', fill: 'both' });
        });
        wing.style.scale = s + ' 1';
        k.raw(wing, s * 0.25, 0, [{ opacity: 1 }, { opacity: 1 }], 2300, 0, { under: true });
      });
      [1480, 1880].forEach(function (d) { times(12, function (i, t, s) { k.near(k.sprite('plume', 5, 90 * 0.275, 90, 0, '', i % 2 ? 3 : 4), 0, [[s * 0.7, 0, 0.4, s * 60, 0], [s * (1.6 + t * 1.8), 0.9 - (i % 5) * 0.5, 1, s * 200, 1, 0.4], [s * (2.4 + t * 2.4), 1.8 - (i % 5) * 0.4, 1, s * 380, 0]], 760, d, { ease: OUT }); }); });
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
    // a stone fist punches up through the ground with a sword in it, fire races up the blade, and the flames turn into the logo
    TEN: function (k) {
      var z = k.zoom, top = -k.top / k.unit, low = (innerHeight - k.top) / k.unit, H = innerHeight / z * 1.12, u = H * z / k.unit, mid = (top + low) / 2 + u * 0.075, W = H * 0.3226, up = 420, clang = 1080, lit = 1200, burst = 2140;
      var L = k.size, me = 'url(web/logos/TEN.webp) 50% 50%/contain no-repeat';
      // the ground trembles, then breaks
      [60, 210, 350].forEach(k.shake); k.shake(up + 90); k.shake(up + 260);
      k.near(k.pic('titanfist', W, H), 0, [[0, mid + u, 1, 0], [0, mid - 0.16, 1, 0, 1, 0.13], [0, mid, 1, 0, 1, 0.2], [0, mid, 1, 0, 1, 0.94], [0, mid, 1, 0, 0]], 2020, up, { ease: 'ease-out', under: true });
      k.near(k.pic('titanlit', W, H), 0, [[0, mid, 1, 0, 0], [0, mid, 1, 0, 1, 0.5], [0, mid, 1, 0, 1, 0.88], [0, mid, 1, 0, 0]], 2400 - lit, lit + 40, { under: true });
      var fw = H * 2.7 / 6.2;
      k.near(k.seq('titanfire', 20, fw, fw * 2, times2(24, function (i) { return [i < 20 ? i : 38 - i, lit + i * 48]; })), 0, [[0, mid - u * 0.287, 1, 0, 0.9], [0, mid - u * 0.287, 1, 0, 0.9, 0.8], [0, mid - u * 0.287, 1.05, 0, 0]], 1180, lit, { under: true, gone: true });
      k.near(k.pic('rubble', H * 0.71, H * 0.274), 0, [[0, mid + u * 0.7, 0.8, 0, 1], [0, mid + u * 0.33, 1, 0, 1, 0.13], [0, mid + u * 0.36, 1, 0, 1, 0.2], [0, mid + u * 0.36, 1, 0, 1, 0.94], [0, mid + u * 0.42, 1, 0, 0]], 2020, up, { ease: 'ease-out', under: true });
      times(6, function (i, t, s) { k.near(k.paint('puff', 'grayscale(1) brightness(.55)'), 420, [[s * 0.3, low, 0.4, i * 50, 0], [s * (0.5 + t * 1.5), low - 0.5, 1, i * 50 + 20, 0.75, 0.3], [s * (0.8 + t * 2), low - 0.7, 1.4, i * 50 + 45, 0]], 1500, up + 30 + i * 20, { ease: OUT }); });
      times(14, function (i, t, s) { var a = -2.75 + i * 0.168, r = 1.6 + i % 4 * 0.55, w = 40 + i % 4 * 26; k.near(k.sprite('shards', 4, w, w, 0, '', i % 4), 0, [[0, low, 0.6, 0], [Math.cos(a) * r, low + Math.sin(a) * r * 1.3, 1, s * 200, 1, 0.45], [Math.cos(a) * r * 1.5, low + 1, 1, s * 420]], 1250, up + 50 + i % 3 * 30, { ease: 'ease-out', gone: true }); });
      // steel rings: a star of light on the guard
      k.near(k.box(520, 520, 'background:radial-gradient(closest-side,#fff 3%,rgba(190,225,255,.55) 12%,transparent 45%),linear-gradient(90deg,transparent 5%,rgba(215,235,255,.95) 50%,transparent 95%) 50% 50%/100% 5px no-repeat,linear-gradient(transparent 5%,rgba(215,235,255,.95) 50%,transparent 95%) 50% 50%/5px 100% no-repeat'), 0, [[0, mid + u * 0.045, 0.1, 0, 0], [0, mid + u * 0.045, 1, 20, 1, 0.35], [0, mid + u * 0.045, 0.2, 45, 0]], 420, clang - 100); k.shake(clang);
      // the blaze takes the logo's shape
      var hot = document.createElement('div'); hot.style.cssText = 'width:' + L + 'px;height:' + L + 'px;margin:' + -L / 2 + 'px;-webkit-mask:' + me + ';mask:' + me + ';background:url(web/props/molten.webp) 50% 50%/' + 260 * z + 'px';
      k.near(k.box(1000, 1000, 'border-radius:50%;background:radial-gradient(closest-side,rgba(255,225,150,.95),rgba(255,130,20,.65) 40%,rgba(200,50,0,.2) 70%,transparent)'), 0, [[0, 0, 0.1, 0, 0], [0, 0, 0.75, 0, 1, 0.5], [0, 0, 1.3, 0, 0]], 760, burst - 190);
      k.near(hot, 0, [[0, 0, 0.3, 0, 0], [0, 0, 1.25, 0, 1, 0.55], [0, 0, 1.2, 0, 0]], 360, burst);
      k.logo([[0, 0, 0.3, 0, 0], [0, 0, 1.2, 0, 0, 0.22], [0, 0, 1.25, 0, 1, 0.24], [0, 0, 1.2, 0, 1, 0.44], [0, 0]], 800, burst, 'linear'); k.shake(2400); k.ring(2400, 14);
      times(24, function (i) { var a = i * 0.2618, r = 1.5 + i % 4 * 0.5, s = 6 + i % 3 * 4; k.near(k.box(s, s, 'border-radius:50%;background:#fff0b0;box-shadow:0 0 12px 3px #ff7a10'), 0, [[0, 0, 1, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.85, 1, 0, 1, 0.45], [Math.cos(a) * r * 1.35, Math.sin(a) * r - 0.5, 0.2, 0, 0]], 900, burst + 90 + i % 3 * 35, { gone: true, ease: OUT }); });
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
