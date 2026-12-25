/* One animation per NFL team, played on the turn screen when that team is rolled. In NBA mode web/nba/scenes.js swaps in its own teams.
   A scene moves props (pictures in web/props) and the team's logo. Every frame is
   [x, y, size, turn in degrees, opacity, time from 0 to 1]; the last four can be left out.
   go() measures x and y in half-screens from the logo, near() and logo() in units of two thirds of the logo's width. All props are drawn facing left. */
(typeof window !== 'undefined' ? window : globalThis).FNG_SCENES = (function () {
  'use strict';
  var PROPS = ['baldeagle', 'bighorn', 'blade', 'branch', 'breach', 'buffalo', 'charge', 'claws', 'cloth', 'cord', 'crow', 'eddy', 'falcon', 'fangs', 'fighter', 'fireball', 'flask', 'gate', 'gbrand', 'gjallar', 'glare', 'goldleaf', 'goldpan', 'grizzly', 'hoof', 'iron', 'jaguar', 'jettop', 'ladle', 'lasso', 'lava', 'leather', 'molten', 'moon', 'nugget', 'oldbell', 'oldglory', 'perch', 'plume', 'powder', 'puff', 'redbird', 'rift', 'rock', 'rubble', 'scope', 'shards', 'silverlion', 'sledge', 'storm', 'strike1', 'strike2', 'swell', 'tigerface', 'titanfire', 'titanfist', 'titanlit', 'toonfalcon', 'twister', 'whitestar', 'workboot'];
  var IN = 'cubic-bezier(.5,0,.9,.5)', OUT = 'cubic-bezier(.1,.7,.3,1)', POP = 'cubic-bezier(.2,1.6,.4,1)';
  // When each logo lands, in milliseconds. Every scene plays on a black screen until then; the team's color opens out from
  // the logo, the name follows NAME later, and the scene ends AFTER later.
  var NAME = 150, AFTER = 800;
  var LAND = { ARI: 1080, ATL: 1640, BAL: 860, BUF: 1290, CAR: 1700, CHI: 1740, CIN: 1560, CLE: 1510, DAL: 1700, DEN: 1800, DET: 1560, GB: 1450, HOU: 1440, IND: 1800, JAX: 1060, KC: 1530, LA: 1200, LAC: 1090, LV: 1600, MIA: 1550, MIN: 1360, NE: 1780, NO: 1420, NYG: 1320, NYJ: 1170, PHI: 1240, PIT: 1330, SEA: 1360, SF: 1800, TB: 1800, TEN: 2400, WAS: 1200 };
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
    // a whirlwind of red feathers with cardinals circling in it winds tight and bursts into the logo
    ARI: function (k) {
      function plume(i) { var s = 100 + i % 4 * 26; return k.sprite('plume', 5, s * 0.275, s, 0, '', 0); }
      k.near(k.box(1100, 1100, 'border-radius:50%;background:radial-gradient(closest-side,rgba(190,20,40,.75),rgba(90,6,20,.4) 50%,transparent)'), 0, [[0, 0, 0.8, 0, 0], [0, 0, 1.3, 0, 0.8, 0.4], [0, 0, 0.5, 0, 1, 0.9], [0, 0, 2, 0, 0]], 1050, 0, { under: true });
      function spiral(prop, turns, from, far, ms, delay, bird) {
        var f = [];
        times(13, function (i, t) {
          var a = from + t * turns * 6.283, r = far * (1 - t * t), x = Math.cos(a) * r * 1.35, y = Math.sin(a) * r;
          f.push([x, y, 1.1 - t * 0.7, bird ? a * 57.3 : a * 57.3 + 60 + t * 200, i && i < 12 ? 1 : 0]);
        });
        k.near(prop, 0, f, ms, delay, { ease: 'linear' });
      }
      times(30, function (i) { spiral(plume(i), 1.5, i * 2.4, 1.3 + i % 6 * 0.45, 900, i % 9 * 25); });
      times(9, function (i) { spiral(k.sprite('redbird', 6, 330, 330, 230 + i % 3 * 30), 1.3, i * 0.698, i % 2 ? 1.85 : 1.3, 920, i * 10, true); });
      k.logo([[0, 0, 0, -540, 0], [0, 0, 1.3, 0, 1, 0.6], [0, 0]], 480, 760); k.ring(960, 12); k.shake(1010);
      times(22, function (i) { var a = i * 0.2856, r = 1.8 + i % 4 * 0.5; k.near(plume(i), 0, [[0, 0, 0.3, 0, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.75, 1, a * 90, 1, 0.4], [Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.75 + 1, 1, a * 90 + 200, 0]], 900, 960, { ease: OUT }); });
    },
    // a black falcon tears past one way, then the other, ripping the red screen open behind it, then both its feet dig in and pull the screen apart, with the logo behind it
    ATL: function (k) {
      var land = 1640, dig = 1010, rip = 1090, bird = img('toonfalcon'), shade, cuts = [[230, 1], [570, -1]]; // when each pass starts, and which way it goes
      // a foot hanging down from its ankle at 0, 0, three toes and a back claw. g closes it, 0 to 1
      function foot(c, g) {
        [0, 1].forEach(function (top) {
          limb(c, top ? '#ffb81c' : '#000', [[0, -1.6], [0, -0.05]], top ? 0.26 : 0.42); if (top) for (var j = 0; j < 4; j++) limb(c, '#b87a08', [[-0.09, -0.3 - j * 0.2], [0.09, -0.3 - j * 0.2]], 0.035);
          [-1, 1, 0].forEach(function (a) {
            var p = [], i, u, tip = a * (0.95 - g * 0.3), len = a ? 0.82 : 1; for (i = 0; i <= 8; i++) { u = i / 8; p.push([a * 0.95 * Math.sin(u * 1.75) * (1 - g * 0.12) + (tip - a * 0.93) * u * u, len * (u * u * 0.75 + u * 0.12)]); }
            var X = p[8][0], Y = p[8][1]; if (!top) { c.save(); c.translate(X, Y); c.rotate(a * (g * 0.5 - 0.15)); path(c, '#000', 'M-.2 -.1C-.24 .35 -.12 .8 .02 1.02C.16 .75 .24 .3 .2 -.1Z'); path(c, '#4a4b54', 'M-.1 .1C-.1 .35 -.06 .55 0 .72C-.01 .5 -.02 .3 0 .1Z'); c.restore(); }
            limb(c, top ? '#ffb81c' : '#000', p, top ? 0.26 : 0.42); if (top) for (i = 2; i < 8; i++) { var q = Math.atan2(p[i + 1][1] - p[i - 1][1], p[i + 1][0] - p[i - 1][0]) + 1.571; limb(c, '#b87a08', [[p[i][0] - Math.cos(q) * 0.08, p[i][1] - Math.sin(q) * 0.08], [p[i][0] + Math.cos(q) * 0.08, p[i][1] + Math.sin(q) * 0.08]], 0.035); }
          });
          // feathers down to the ankle
          if (top) { path(c, '#000', 'M-1.3 -9L-1.05 -2.6L-.86 -1.7L-.6 -1.95L-.46 -1.2L-.24 -1.5L0 -.85L.24 -1.5L.46 -1.2L.6 -1.95L.86 -1.7L1.05 -2.6L1.3 -9Z'); [[-0.5, -2.1], [0, -1.8], [0.5, -2.1], [-0.26, -2.6], [0.26, -2.6]].forEach(function (f) { limb(c, '#5b1420', [[f[0] - 0.12, f[1] - 0.2], [f[0], f[1]], [f[0] + 0.12, f[1] - 0.2]], 0.04); }); }
        });
      }
      // three long tears side by side, open from 0 to p of their length
      function tears(c, d, p, w, R) { for (var i = -1; i < 2; i++) { var x0 = -R, x1 = -R + p * 2 * R, y = i * 0.62, j, n = 14; c.beginPath(); c.moveTo(x0, y); for (j = 1; j < n; j++) c.lineTo(mix(x0, x1, j / n), y - w * Math.sin(j / n * 3.14) * (j % 2 ? 1 : 0.72)); c.lineTo(x1, y); for (j = n - 1; j > 0; j--) c.lineTo(mix(x0, x1, j / n), y + w * Math.sin(j / n * 3.14) * (j % 2 ? 0.72 : 1)); c.closePath(); c.fill(); } }
      reveal(k, 200, land + 40, '#fff,#ffdce1 32%,#ea5a72 72%,#a71930', 0.86, 460, { at: rip + 60 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, p, s = Math.min(1, W / 2.5), R = Math.hypot(W, H) + 1, g = Math.pow(on(t, rip, land), 1.5), n = 22, edge = [];
        for (i = 0; i <= n; i++) edge.push([(i % 2 ? 0.16 : -0.12) + (rnd(i) - 0.5) * 0.2, m - H - 0.4 + i * (H * 2 + 0.8) / n]);
        shade = shade || flat(bird);
        [-1, 1].forEach(function (d) {
          // half of the screen, torn down the middle, leaning away as it is pulled off
          c.save(); c.translate(d * g * (W + 1.6), m + H + g * g * 0.8); c.rotate(d * g * 0.3); c.translate(0, -m - H);
          function half(o) { c.beginPath(); c.moveTo(d * (W + 0.4), m - H - 0.4); edge.forEach(function (e) { c.lineTo(e[0] + o * d * -1, e[1]); }); c.lineTo(d * (W + 0.4), m + H + 0.4); c.closePath(); }
          if (g) { half(0.13); c.fillStyle = '#fff'; c.fill(); half(0); } else { c.beginPath(); c.rect(d > 0 ? -0.01 : -W - 0.4, m - H - 0.4, W + 0.41, H * 2 + 0.8); }
          c.save(); c.clip(); full(c, W, H, m, '#a71930'); for (i = -4; i < 5; i++) poly(c, '#b82039', [[i * 1.7 - 0.5, m + H + 0.4], [i * 1.7 + 0.35, m + H + 0.4], [i * 1.7 + 1.75, m - H - 0.4], [i * 1.7 + 0.9, m - H - 0.4]]);
          c.restore(); c.restore();
        });
        // the slashes: white torn edges, with holes inside
        if (t < rip + 120) cuts.forEach(function (q) { p = on(t, q[0] - 60, q[0] + 230); if (!p) return; c.save(); c.translate(0, m); c.rotate(q[1] > 0 ? 0.72 : 2.42); c.fillStyle = '#fff'; tears(c, q[1], p, 0.15 * s, R); c.globalCompositeOperation = 'destination-out'; tears(c, q[1], p, 0.1 * s, R); c.restore(); });
        cuts.forEach(function (q) { p = on(t, q[0] - 200, q[0] + 330); if (!shade || !p || p === 1) return; var a = q[1] > 0 ? 0.72 : 2.42, u = mix(-R - 2.6, R + 3, p); put(c, shade, 6, t / 60 % 6, Math.cos(a) * u, m + Math.sin(a) * u, 4.6 * s, q[1] > 0 ? a : a - 3.142, 1, q[1] > 0); });
        // both feet dig in beside the middle and pull the halves apart
        p = Math.pow(on(t, dig - 150, dig), 1.6); if (p) [-1, 1].forEach(function (d) { c.save(); c.translate(d * (0.78 * s + g * (W + 2.4)), mix(m - H - 2.4, m - H * 0.12, p) - g * 0.6); c.rotate(-d * (0.1 + g * 0.45)); c.scale(s * 1.15, s * 1.15); foot(c, on(t, dig - 40, rip)); c.restore(); });
        wake(c, t, W, H, m);
      });
      k.shake(300); k.shake(640); k.shake(dig); k.shake(rip + 40);
    },
    // ravens stand in the moonlight until the logo slams down between them and the whole flock takes off
    // ravens wait on a dead branch under the moon, the logo drops in, and the whole flock takes off
    BAL: function (k) {
      var z = k.zoom, W = innerWidth / 2 / k.unit, bw = Math.max(innerWidth * 1.12, 820) / z, m = bw * z / 4 / k.unit, by = 1.02;
      k.near(k.box(1500, 1500, 'border-radius:50%;background:radial-gradient(closest-side,rgba(150,120,255,.55),rgba(70,40,160,.25) 50%,transparent)'), 0, [[0, 0.2, 0.7, 0, 0], [0, 0, 1, 0, 1, 0.4], [0, 0, 1, 0, 1, 0.75], [0, 0, 1.3, 0, 0]], 1350, 0, { under: true });
      k.near(k.pic('moon', 680, 680), 0, [[0, 0.6, 0.9, -8, 0], [0, 0, 1, 0, 1, 0.4], [0, 0, 1, 2, 1, 0.75], [0, 0, 1.15, 4, 0]], 1350, 0, { under: true });
      times(4, function (i, t, s) { k.near(k.paint('puff', 'sepia(1) hue-rotate(205deg) saturate(1.6) brightness(.4)'), 620, [[s * 2.6, -0.5 + t * 1.1, 1, 0, 0], [s * 1.5, -0.5 + t * 1.1, 1.3, 10, 0.7, 0.4], [s * 0.6, -0.5 + t * 1.1, 1.5, 20, 0]], 1300, i * 30, { under: true, ease: 'linear' }); });
      k.near(k.pic('branch', bw, bw * 0.323), 0, [[0, by, 1, 0, 0], [0, by, 1, 0, 1, 0.12], [0, by, 1, 0, 1, 0.6], [0, by + 0.09, 1, 0.6, 1, 0.68], [0, by, 1, 0, 1, 0.8], [0, by + 2.4, 1, 0, 0]], 1350, 0);
      k.logo([[0, -5, 1.2], [0, 0.05, 1, 0, 1, 0.62], [0, -0.2, 1, -4, 1, 0.78], [0, 0]], 560, 500, 'linear'); k.shake(850); k.shake(960); k.ring(850, 10);
      times(10, function (i) {
        var f = [-0.9, -0.71, -0.55, -0.4, -0.26, 0.24, 0.39, 0.54, 0.7, 0.88][i], x = f * W, q = x / m, s = i % 3 ? 1 : -1, size = [235, 185, 260, 205, 225][i % 5] * Math.min(1, W / 2.6), h = size * z / k.unit;
        var y = by - (0.1 * Math.sin(q * 2.3) + 0.05 * Math.sin(q * 5) + 0.13 + 0.05 * Math.abs(q) / 2.1) * m - h * 0.34, go = 850 + Math.abs(x) * 40, out = x < 0 ? -1 : 1, d = aim(out, -0.7);
        [[0, 0, 0.36], [1, 0.36, 0.56], [0, 0.56, 0.86], [2, 0.86, 0.995]].forEach(function (p) { k.near(k.sprite('perch', 3, size, size, 0, '', p[0]), 0, [[x, y, 1, 0, p[1] ? 0 : 0], [x, y, 1, 0, p[1] ? 0 : 1, p[1] + 0.001 + (p[1] ? 0 : 0.12)], [x, y, 1, 0, 1, p[1] + 0.002 + (p[1] ? 0 : 0.12)], [x, y, 1, 0, 1, p[2] - 0.001], [x, y, 1, 0, 0, p[2]], [x, y, 1, 0, 0]], go, 0, { flip: s < 0, ease: 'linear' }); });
        k.near(k.sprite('crow', 6, size * 2, size * 2.13, 210 + i % 3 * 25), 0, [[x, y - 0.1, 0.7, d.turn, 0], [x, y - 0.1, 0.7, d.turn, 1, 0.01], [x + out * 0.35, y - 0.7, 1, d.turn, 1, 0.2], [x + out * (2.4 + i % 3 * 0.7), -3.4 - i % 3 * 0.5, i % 3 ? 0.9 : 1.6, d.turn]], 780, go - 8, { flip: d.flip, ease: 'ease-in' });
      });
      times(14, function (i, t, s) { var a = 80 + i % 3 * 30; k.near(k.sprite('plume', 5, a * 0.275, a, 0, '', 2), 0, [[s * 0.4, 0, 0.3, 0, 0], [s * (0.5 + t * 2.4), -0.8, 1, 90, 1, 0.35], [s * (0.6 + t * 2.6), 0.9, 1, 220, 0]], 900, 860 + i * 15); });
    },
    // a herd thunders through a blizzard, then one giant bull buffalo charges right across the screen with the logo in its wake
    BUF: function (k) {
      function run(size, y, delay, ms, dim, o) {
        var b = k.sprite('buffalo', 8, size, size * 0.733, 420, dim < 1 ? 'filter:brightness(' + dim + ')' : ''), far = 1 + size / innerWidth;
        k.go(b, 0, [[-far, y, 1], [far, y, 1]], ms, delay, { ease: 'linear', flip: true, under: o });
        times(3, function (i) { k.go(k.paint('puff', 'none'), size * 0.6, [[-far - 0.05 - i * 0.12, y + size / innerHeight * 0.5, 0.5, i * 80, 0.9], [far - 0.05 - i * 0.12, y + size / innerHeight * 0.38, 1.4, i * 80 + 60, 0]], ms, delay + 30, { ease: 'linear', under: o }); });
      }
      times(26, function (i) { var y = -1.1 + (i * 0.37) % 2.1; k.go(k.box(60 + i % 4 * 40, 3, 'border-radius:9px;background:linear-gradient(90deg,transparent,rgba(225,238,255,.75))'), 0, [[-1.3, y - 0.12, 1, 10], [1.3, y + 0.2, 1, 10]], 420 + i % 5 * 90, (i * 67) % 1200, { ease: 'linear', under: i % 2 > 0 }); });
      times(6, function (i) { run(190, -0.2 + i % 3 * 0.12, i * 70, 1250, 0.45, true); });
      times(5, function (i) { run(330, 0.16 + i % 2 * 0.16, 120 + i * 130, 1000, 0.8, true); });
      run(980, 0.02, 880, 620, 1);
      [150, 420, 680, 960, 1090, 1210].forEach(k.shake);
      k.logo([[-0.5, 0, 0.9, 0, 0], [-0.5, 0, 0.9, 0, 1, 0.02], [0.12, 0, 1.12, 4, 1, 0.55], [0, 0]], 420, 1150, OUT);
      times(14, function (i) { var a = -3 + i * 0.22; k.near('puff', 150 + i % 3 * 60, [[0, 0.4, 0.3, 0, 0], [Math.cos(a) * 2, Math.sin(a) * 0.8 + 0.7, 1, 120, 0.8, 0.4], [Math.cos(a) * 2.6, 0.9, 1.5, 200, 0]], 850, 1210, { ease: OUT }); });
    },
    // a black panther stalks along a branch in front of a huge blue moon, crouches, and leaps right over you: all black, then its back legs and tail go by and the logo is there
    CAR: function (k) {
      var land = 1700, crouch = 720, jump = 860, dark = 1190, ink = '#00080f';
      // the panther facing right, about 3 long, its feet 0.72 under its middle. ph: its walk. low: crouching. fly: stretched out in a leap
      function panther(c, ph, low, fly, eye) {
        function leg(x, y, w, a, b, l) { var kx = x + Math.sin(a) * l, ky = y + Math.cos(a) * l, fx = kx + Math.sin(b) * l, fy = ky + Math.cos(b) * l; limb(c, ink, [[x, y], [kx, ky]], w); limb(c, ink, [[kx, ky], [fx, fy]], w * 0.56); c.save(); c.translate(fx, fy); c.rotate(mix(0, -(b > 0 ? 1 : -1) * 1.2, fly)); dot(c, ink, 0.05, 0, 0.12, 0.062); c.restore(); }
        [0, 3.14].forEach(function (o) {
          var A = Math.sin(ph + o) * 0.42, lift = Math.max(0, Math.cos(ph + o)), B = Math.sin(ph + o + 1.7) * 0.42, up = Math.max(0, Math.cos(ph + o + 1.7));
          leg(0.66, -0.08, 0.24, mix(mix(A + 0.1, 0.75, low), 1.25 + o * 0.08, fly), mix(mix(A - 0.05 - lift * 0.7, -0.7, low), 1.5 + o * 0.06, fly), 0.35);
          leg(-0.74, -0.12, 0.31, mix(mix(B + 0.25, 1, low), -1.05 - o * 0.09, fly), mix(mix(B - 0.35 - up * 0.5, -0.95, low), -1.45 - o * 0.05, fly), 0.37);
        });
        path(c, ink, 'M-1.03 -.16C-1.04 -.44 -.78 -.52 -.48 -.44C-.15 -.35 .15 -.36 .42 -.47C.6 -.56 .8 -.52 .92 -.36L.86 0C.66 .17 .36 .14 .08 .04C-.2 -.05 -.42 .02 -.66 .1C-.88 .13 -1.02 .04 -1.03 -.16Z');
        limb(c, ink, [[0.7, -0.27], [1.08, -0.42 + low * 0.1]], 0.3);
        c.save(); c.translate(1.13, -0.47 + low * 0.12); c.rotate(fly * -0.12); path(c, ink, 'M-.24 -.12C-.18 -.25 -.02 -.28 .1 -.21C.16 -.17 .18 -.11 .25 -.08C.31 -.05 .32 .03 .28 .09C.24 .16 .14 .17 .06 .18C-.06 .22 -.2 .2 -.26 .1C-.29 .02 -.28 -.06 -.24 -.12Z'); path(c, ink, 'M-.2 -.14C-.24 -.27 -.17 -.33 -.1 -.31C-.05 -.29 -.03 -.24 -.04 -.18Z'); if (eye) path(c, '#5cd0ff', 'M.04 -.1L.16 -.07C.14 -.03 .08 -.03 .04 -.1Z'); c.restore();
        // the tail, a long curve that thins out
        var i, u, p = [], q = []; for (i = 0; i <= 16; i++) { u = i / 16; var x = -0.96 - u * mix(1.15, 1.5, fly), y = -0.3 + mix(Math.sin(u * 3.6) * 0.42 - u * u * 0.4, -u * 0.12, fly) + Math.sin(u * 5 - ph * 0.8) * 0.08 * u, r = 0.075 * (1 - u * 0.55); p.push([x, y - r]); q.unshift([x, y + r]); } poly(c, ink, p.concat(q)); dot(c, ink, p[16][0], p[16][1] + 0.034, 0.036);
      }
      reveal(k, dark, land + 40, '#fff,#d6f1ff 32%,#46b8f0 72%,#0085ca', 0.86, 460, { at: dark + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, x, y, p, q, s = Math.min(0.92, W / 2.3), by = m + H * 0.3, big = H * 5.2, sun = Math.min(1.75, W * 0.98);
        function bough(X) { return by + Math.sin(X * 0.8 + 0.6) * 0.09; }
        if (t < dark) {
          sky(c, W, H, m, ['#00253f', '#0072b0', '#33bdfa']); dot(c, 'rgba(160,225,255,.35)', 0, m - H * 0.14, sun * 1.2); dot(c, '#c9f0ff', 0, m - H * 0.14, sun); dot(c, '#e9faff', -0.06 * sun, m - H * 0.17, sun * 0.9);
          [[-0.5, -0.45, 0.2], [0.35, -0.6, 0.13], [0.5, 0.1, 0.24], [-0.25, 0.32, 0.12]].forEach(function (q) { dot(c, '#c9f0ff', q[0] * sun, m - H * 0.14 + q[1] * sun, q[2] * sun); });
          // jungle behind, then the branch
          [['#0a86c4', 0.02, 1.25], ['#00558a', -0.22, 1]].forEach(function (l, n) { y = by + H * 0.3 - l[1]; c.fillStyle = l[0]; c.fillRect(-W - 0.3, y, W * 2 + 0.6, H * 2); for (i = 0; i < 13; i++) { x = -W + (i + n * 0.5) * W / 6; for (j = -2; j < 3; j++) { c.save(); c.translate(x, y + 0.15); c.rotate(j * 0.5); c.scale(0.62 * l[2], (0.62 - Math.abs(j) * 0.07 + rnd(i + n) * 0.2) * l[2]); path(c, l[0], 'M0 0C-.3 -.4 -.2 -1 0 -1.35C.2 -1 .3 -.4 0 0Z'); c.restore(); } } });
          c.fillStyle = ink; c.beginPath(); c.moveTo(-W - 0.3, bough(-W) - 0.02); for (i = 0; i <= 24; i++) { x = -W + i * W / 12; c.lineTo(x, bough(x)); } for (i = 24; i >= 0; i--) { x = -W + i * W / 12; c.lineTo(x, bough(x) + 0.2 + 0.07 * Math.sin(x * 2.3) - (x / W + 1) * 0.05); } c.lineTo(-W - 0.3, bough(-W) + 0.32); c.fill();
          for (i = 0; i < 9; i++) { x = -W * 0.95 + i * W * 0.235; if (i % 3 === 1) { limb(c, ink, [[x, bough(x) + 0.1], [x + 0.03 + Math.sin(t / 300 + i) * 0.03, bough(x) + 0.6 + rnd(i) * 0.5]], 0.025); } [-0.5, 0.35].forEach(function (d) { c.save(); c.translate(x, bough(x) + 0.16); c.rotate(3.14 + d + Math.sin(t / 260 + i) * 0.05); c.scale(0.3, 0.3); path(c, ink, 'M0 0C-.3 -.3 -.24 -.9 0 -1.2C.24 -.9 .3 -.3 0 0Z'); c.restore(); }); }
          // big leaves close to you in the corners
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d, n) { for (i = 0; i < 5; i++) { c.save(); c.translate(d[0] * (W + 0.1), m + d[1] * (H + 0.1)); c.rotate(Math.atan2(-d[1], -d[0]) + 1.571 + (i - 2) * 0.42 + Math.sin(t / 280 + i + n) * 0.03); c.scale(0.95 * s, 0.95 * s); path(c, ink, 'M0 0C-.34 -.4 -.26 -1.1 0 -1.55C.26 -1.1 .34 -.4 0 0Z'); c.restore(); } });
          for (i = 0; i < 12; i++) { p = 0.5 + 0.5 * Math.sin(t / 170 + i * 2.1); c.globalAlpha = p; dot(c, '#d8f6ff', (rnd(i) * 2 - 1) * W * 0.95, m + (rnd(i + 20) * 1.4 - 0.5) * H, 0.022); } c.globalAlpha = 1;
        }
        // walk, crouch, leap, and out over your head
        p = on(t, jump, dark); q = on(t, dark, land - 20); x = mix(-W - 1.9 * s, -W * 0.22, on(t, 40, crouch)); y = bough(x) - 0.67 * s; var low = ease(on(t, crouch - 40, crouch + 90)), z = s * Math.pow(big / s, Math.pow(p, 1.3));
        c.save(); c.translate(mix(x, big * 0.1, ease(p)) + Math.pow(q, 1.1) * (W + big * 2.75), mix(y + low * 0.17 * s, m + big * 0.18, ease(p)) - Math.sin(p * 3.14) * 0.45 + q * q * 0.8); c.rotate(-0.3 * Math.sin(Math.min(1, p * 1.4) * 3.14)); c.scale(z, z); panther(c, t < crouch ? t / 88 : crouch / 88, low * (1 - on(p, 0, 0.35)), ease(on(p, 0, 0.45)), !q); c.restore();
        if (t > dark - 45 && t < dark + 25) full(c, W, H, m, ink);
        wake(c, t, W, H, m);
      });
      k.shake(dark - 30);
    },
    // a rush through a dark pine forest towards a huge orange sun, a shadow bear stands up in front of it, facing you, and roars, and the last pines close in and part on the logo
    CHI: function (k) {
      var land = 1740, shut = 1310, navy = '#0b162a', wood = [];
      times(44, function (i) { wood.push({ x: (i % 2 ? 1 : -1) * (1.5 + rnd(i) * 3.4), z: 1.2 + i * 0.24, h: 4 + rnd(i + 7) * 1.8 }); });
      // a pine, h tall, its foot at x, y
      function pine(c, color, x, y, h) { var i, w = h * 0.23, n = 7, p = [[x, y - h]]; for (i = 1; i <= n; i++) { p.push([x + w * i / n * (0.8 + i * 0.03), y - h + h * 0.92 * i / n]); if (i < n) p.push([x + w * i / n * 0.45, y - h + h * 0.92 * i / n - h * 0.015]); } p.push([x + h * 0.025, y - h * 0.08], [x + h * 0.025, y]); for (i = p.length - 1; i > 0; i--) p.push([2 * x - p[i][0], p[i][1]]); poly(c, color, p); }
      // the bear from the front, its feet at x, y. up: 0 on all fours, 1 standing 2.1 tall. arms: 0 hanging, 1 thrown up to roar
      function bear(c, x, y, s, up, arms) {
        c.save(); c.translate(x, y); c.scale(s, s); var h = mix(0.75, 1.42, up); // where the shoulders are
        [-1, 1].forEach(function (d) {
          limb(c, navy, [[d * 0.26, -0.55], [d * 0.33, -0.12]], 0.4); dot(c, navy, d * 0.37, -0.07, 0.24, 0.1);
          var ex = d * mix(0.62, 0.86, arms), ey = -h + mix(0.42, -0.06, arms), px = d * mix(mix(0.44, 0.6, up), 1.02, arms), py = mix(mix(-0.12, -0.62, up), -h - 0.5, arms);
          limb(c, navy, [[d * 0.36, -h + 0.08], [ex, ey]], 0.36); limb(c, navy, [[ex, ey], [px, py]], 0.29); dot(c, navy, px, py, 0.185, 0.175);
          for (var i = -2; i < 3; i++) { var a = (arms > 0.5 ? -1.571 : 1.571) + i * 0.36, r = 0.16; poly(c, navy, [[px + Math.cos(a - 0.22) * r, py + Math.sin(a - 0.22) * r], [px + Math.cos(a) * 0.27, py + Math.sin(a) * 0.27], [px + Math.cos(a + 0.22) * r, py + Math.sin(a + 0.22) * r]]); }
        });
        c.save(); c.scale(1, h / 1.42); path(c, navy, 'M-.5 -1.3C-.4 -1.52 -.2 -1.58 0 -1.58C.2 -1.58 .4 -1.52 .5 -1.3C.62 -1 .66 -.7 .6 -.46C.52 -.2 .25 -.14 0 -.14C-.25 -.14 -.52 -.2 -.6 -.46C-.66 -.7 -.62 -1 -.5 -1.3Z'); c.restore();
        c.translate(0, -h - 0.33 - arms * 0.04); [-1, 1].forEach(function (d) { dot(c, navy, d * 0.27, -0.25, 0.13); });
        path(c, navy, 'M0 -.34C.24 -.34 .37 -.18 .37 .02C.4 .14 .42 .22 .5 .34L-.5 .34C-.42 .22 -.4 .14 -.37 .02C-.37 -.18 -.24 -.34 0 -.34Z'); c.restore();
      }
      reveal(k, shut, land + 40, '#fff,#ffe0cc 35%,#ff8a4a 75%,#c83803', 0.86, 460, { at: shut + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, x, q, run = (t / 1000) * 2.6 + Math.pow(t / 1000, 3) * 0.9, hy = m + H * 0.42, f = 1.6, sun = Math.min(1.6, W * 0.9), roar = ease(on(t, 820, 930)), gone = Math.pow(on(t, shut + 20, land), 1.4), close = out(on(t, 1080, shut));
        if (t < shut) {
          sky(c, W, H, m, ['#8f2300', '#e35205', '#ffa04d']); dot(c, '#ff7a24', 0, hy - 0.75, sun * 1.3); dot(c, '#ffd9a0', 0, hy - 0.75, sun * 1.08); dot(c, '#fff3dc', 0, hy - 0.75, sun);
          if (roar) for (i = 0; i < 3; i++) { q = (t / 360 + i / 3) % 1; c.globalAlpha = roar * (1 - q); c.strokeStyle = '#ff7a24'; c.lineWidth = 0.06; c.beginPath(); c.arc(0, hy - 1.35, 0.5 + q * 1.5, 0, 7); c.stroke(); } c.globalAlpha = 1;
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
    // rodeo: a shadow cowboy rides a bucking bronco in front of the sunset, three bucks, each one higher, and the last one throws his hat at you until it covers the screen and flies off the logo
    DEN: function (k) {
      var land = 1800, throw_ = 1010, shut = 1330, ink = '#0a2343', bucks = [330, 640, 960];
      // the hat from the front, 2 wide
      function hat(c, band) { path(c, ink, 'M-1 .12C-.8 .02 -.6 .1 -.48 .14C-.47 -.2 -.42 -.52 -.26 -.6C-.12 -.66 -.06 -.54 0 -.54C.06 -.54 .12 -.66 .26 -.6C.42 -.52 .47 -.2 .48 .14C.6 .1 .8 .02 1 .12C.86 .36 .4 .44 0 .44C-.4 .44 -.86 .36 -1 .12Z'); if (band) path(c, '#fb4f14', 'M-.485 .0C-.3 .1 .3 .1 .485 .0L.49 .15C.3 .24 -.3 .24 -.49 .15Z'); }
      // horse and rider facing right, the middle of the horse at 0, 0. kick: hind legs thrown out, 0 to 1. a: the free arm
      function rodeo(c, kick, a, bare, t) {
        var v = Math.sin(t / 60) * 0.06;
        [[-0.6, 0], [-0.52, 0.12]].forEach(function (l) { var A = mix(0.15, -1.55, kick) + l[1], B = mix(-0.35, -1.75, kick) + l[1], x = l[0] + Math.sin(A) * 0.45, y = -0.08 + Math.cos(A) * 0.45, X = x + Math.sin(B) * 0.5, Y = y + Math.cos(B) * 0.5; limb(c, ink, [[l[0], -0.08], [x, y]], 0.25); limb(c, ink, [[x, y], [X, Y]], 0.1); limb(c, ink, [[X, Y], [X + Math.sin(B) * 0.07, Y + Math.cos(B) * 0.07]], 0.15); });
        [[0.6, 0], [0.5, 0.16]].forEach(function (l) { var A = mix(0.75, 0.35, kick) + l[1], B = mix(-0.75, 0.1, kick) + l[1], x = l[0] + Math.sin(A) * 0.42, y = Math.cos(A) * 0.42, X = x + Math.sin(B) * 0.48, Y = y + Math.cos(B) * 0.48; limb(c, ink, [[l[0], 0], [x, y]], 0.19); limb(c, ink, [[x, y], [X, Y]], 0.095); limb(c, ink, [[X, Y], [X + 0.04, Y + 0.06]], 0.14); });
        path(c, ink, 'M-.8 -.14C-.78 -.46 -.5 -.52 -.25 -.46C0 -.42 .2 -.4 .42 -.42C.62 -.5 .8 -.62 .94 -.74L.98 -.92L1.08 -.76C1.2 -.6 1.27 -.42 1.31 -.26C1.32 -.18 1.24 -.14 1.17 -.19C1.09 -.27 1.03 -.34 .97 -.38C.93 -.26 .88 -.18 .82 -.06C.76 .1 .56 .17 .36 .15C.1 .16 -.15 .06 -.36 .06C-.5 .16 -.78 .14 -.8 -.14Z');
        c.fillStyle = ink; c.beginPath(); c.moveTo(1, -0.78); [[0.66, -1.06 + v], [0.72, -0.82], [0.42, -0.92 + v], [0.52, -0.66], [0.2, -0.7 + v], [0.36, -0.4]].forEach(function (p, i) { if (i % 2) c.lineTo(p[0], p[1]); else c.quadraticCurveTo(p[0] + 0.24, p[1] + 0.02, p[0], p[1]); }); c.lineTo(0.8, -0.3); c.fill();
        c.beginPath(); c.moveTo(-0.68, -0.46); c.bezierCurveTo(-0.95, -0.72 + v, -1.2, -0.55 - v, -1.62, -0.72 + v * 2); c.bezierCurveTo(-1.4, -0.5, -1.3, -0.44, -1.52, -0.3 + v); c.bezierCurveTo(-1.15, -0.26 - v, -0.98, -0.34, -0.78, -0.22); c.fill();
        // the cowboy leans back against the buck
        c.save(); c.translate(-0.08, -0.48); c.rotate(mix(0.12, -0.62, kick)); limb(c, ink, [[0, 0], [0.02, -0.52]], 0.24); limb(c, ink, [[0.04, -0.52], [0.26, -0.3], [0.44, 0]], 0.09); limb(c, ink, [[0, -0.54], [-0.26, -0.72 - a * 0.1], [-0.3 - a * 0.1, -1.05 - a * 0.12]], 0.09); dot(c, ink, 0.05, -0.76, 0.115); if (!bare) { c.save(); c.translate(0.05, -0.86); c.rotate(-0.1); c.scale(0.27, 0.27); hat(c); c.restore(); } c.restore();
        limb(c, ink, [[-0.08, -0.42], [0.2, -0.02], [0.08, 0.34]], 0.15); limb(c, ink, [[0.08, 0.36], [0.22, 0.38]], 0.09);
      }
      reveal(k, shut, land + 40, '#fff,#ffe1d2 35%,#ff9058 75%,#fb4f14', 0.86, 460, { at: shut + 80 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, p, q, s = Math.min(0.94, W / 1.75), gy = m + H * 0.56, kick = 0, up = 0, sun = Math.min(1.75, W * 0.95), x = mix(-W - 1.8 * s, 0, out(on(t, 40, 420)));
        bucks.forEach(function (b, n) { p = on(t, b - 150, b + 160); if (p && p < 1) { kick = Math.pow(Math.sin(p * 3.14), 0.8); up = kick * (0.3 + n * 0.2); } });
        if (t < shut) {
          sky(c, W, H, m, ['#8a1c00', '#fb4f14', '#ffb066']); dot(c, '#ff7a35', 0, gy - 1.15 * s, sun * 1.22); dot(c, '#ffe9cf', 0, gy - 1.15 * s, sun);
          // mesas, then the rail of the arena
          [[-1.05, 0.75, 0.6], [0.95, 0.9, 0.75], [-0.35, 0.5, 0.3], [1.5, 0.7, 0.5]].forEach(function (b) { var w = b[1] * 0.8, X = b[0] * W * 0.85; poly(c, '#b03408', [[X - w * 1.3, gy], [X - w, gy - b[2]], [X + w, gy - b[2]], [X + w * 1.3, gy]]); });
          c.fillStyle = '#7a2208'; [0.18, 0.4].forEach(function (y) { c.fillRect(-W - 0.3, gy - y, W * 2 + 0.6, 0.06); }); for (i = -8; i < 9; i++) c.fillRect(i * 0.75 - 0.05, gy - 0.5, 0.1, 0.6);
          c.fillStyle = ink; c.fillRect(-W - 0.3, gy, W * 2 + 0.6, H * 2);
          // dust kicked up on every landing
          bucks.concat([60]).forEach(function (b, n) { p = (t - b - 110) / 420; if (p > 0 && p < 1) for (i = 0; i < 12; i++) { q = (rnd(i + n) - 0.5) * 2; c.globalAlpha = 1 - p; dot(c, i % 2 ? '#ffd2a6' : '#ffb87d', x + q * (0.8 + p * 1.6) * s, gy - (0.05 + rnd(i * 3) * 0.5 * p) * s, (0.1 + p * 0.24) * s); } c.globalAlpha = 1; });
          c.save(); c.translate(x, gy - (0.92 + up) * s); c.rotate(kick * 0.42 - 0.1 * (1 - kick) * Math.sin(on(t, 40, 420) * 9)); c.scale(s, s); rodeo(c, kick, Math.sin(t / 70), t > throw_, t); c.restore();
          c.fillStyle = ink; c.fillRect(-W - 0.3, gy + 0.01, W * 2 + 0.6, 0.3);
        }
        // the hat comes spinning at you, covers everything, and sails on over your head
        if (t > throw_) {
          p = on(t, throw_, shut); q = on(t, shut, land - 20); i = 0.27 * s * Math.pow((Math.hypot(W, H) + 0.6) * 4.6 / (0.27 * s), Math.pow(p, 1.15)); c.save();
          c.translate(mix(-0.35 * s, 0, p), mix(gy - 2.6 * s, m, p) - Math.sin(p * 3.14) * 0.35 - Math.pow(q, 0.85) * (H * 2 + i * 0.5)); c.rotate((1 - p) * -6.6 + q * 0.12); c.scale(i, i); hat(c, true); c.restore();
        }
        wake(c, t, W, H, m);
      });
      bucks.forEach(function (b) { k.shake(b + 150); });
    },
    // a blue shadow lion walks out on a rock over the mountains, roars at the whole valley, and leaps into the sun, where it turns into the logo
    DET: function (k) {
      var land = 1560, stop = 560, roar = 640, leap = 1080, open = 1350, blue = '#0076b6', L = k.size / k.unit, mark;
      // the lion from the side, facing right, about 2.6 long, its feet 0.86 under its middle. ph: its walk, up: how far its head is thrown back
      function lion(c, ph, up) {
        function leg(x, y, w, a, b) { var l = 0.42, kx = x + Math.sin(a) * l, ky = y + Math.cos(a) * l, fx = kx + Math.sin(b) * l, fy = ky + Math.cos(b) * l; limb(c, blue, [[x, y], [kx, ky]], w); limb(c, blue, [[kx, ky], [fx, fy]], w * 0.55); dot(c, blue, fx + 0.06, fy + 0.005, 0.13, 0.065); }
        [0, 3.14].forEach(function (o) { var A = Math.sin(ph + o) * 0.36, B = Math.sin(ph + o + 1.7) * 0.36; leg(0.52, 0, 0.24, A + 0.05, A - 0.05 - Math.max(0, Math.cos(ph + o)) * 0.6); leg(-0.76, -0.05, 0.29, B + 0.22, B - 0.3 - Math.max(0, Math.cos(ph + o + 1.7)) * 0.45); });
        path(c, blue, 'M-1.03 -.12C-1.05 -.44 -.8 -.52 -.5 -.46C-.2 -.4 .1 -.44 .4 -.56L.72 -.1C.7 .14 .5 .2 .3 .14C.05 .06 -.25 -.02 -.5 .06C-.8 .16 -1.01 .1 -1.03 -.12Z');
        // tail with its tuft
        var v = Math.sin(ph * 0.5) * 0.1; c.strokeStyle = blue; c.lineCap = 'round'; c.lineWidth = 0.065; c.beginPath(); c.moveTo(-0.98, -0.3); c.bezierCurveTo(-1.35, -0.2, -1.3, 0.35 + v, -1.62, 0.18 + v); c.stroke(); c.save(); c.translate(-1.62, 0.18 + v); c.rotate(0.5); path(c, blue, 'M.08 -.06C-.1 -.14 -.26 -.08 -.36 .04C-.22 .02 -.2 .06 -.26 .12C-.1 .12 .02 .1 .08 .04Z'); c.restore();
        // the mane in locks, blown back harder as it roars, then the head
        c.save(); c.translate(0.6, -0.5); c.rotate(-up * 0.42); c.fillStyle = blue; c.beginPath(); for (var i = 0; i <= 13; i++) { var a = -0.95 - i * 0.335, r = (i > 7 ? 0.62 + (i - 7) * 0.025 : 0.52 + i * 0.012) * (1 + up * 0.1), w = 0.17; if (!i) c.moveTo(Math.cos(a) * 0.4, Math.sin(a) * 0.4); c.quadraticCurveTo(Math.cos(a + 0.05) * r * 0.98, Math.sin(a + 0.05) * r * 0.98, Math.cos(a - w * 1.1) * r * 1.13, Math.sin(a - w * 1.1) * r * 1.13); c.lineTo(Math.cos(a - w * 1.7) * r * 0.84, Math.sin(a - w * 1.7) * r * 0.84); } c.closePath(); c.fill();
        path(c, blue, 'M.1 -.42C.26 -.46 .4 -.4 .47 -.29C.54 -.25 .64 -.22 .73 -.18C.8 -.13 .8 -.04 .74 -.02L.44 .06L.1 .2Z'); dot(c, blue, 0.14, -0.44, 0.1, 0.1); c.save(); c.translate(0.36, 0.03); c.rotate(up * 0.62); path(c, blue, 'M-.16 -.1L.3 -.04C.37 0 .35 .09 .28 .11C.14 .14 0 .22 -.2 .2Z'); c.restore(); c.restore();
      }
      reveal(k, open, land + 60, '#fff,#e6f3fb 30%,#5db2de 72%,#0076b6', 1, 150, { fade: true, ease: 'linear' });
      film(k, land + 160, function (c, t, W, H, m) {
        var i, x, y, p, s = Math.min(0.92, W / 2.2), R = Math.min(1.8, W * 1.02), D = Math.hypot(W, H + Math.abs(m)) + 0.2, up = ease(on(t, roar - 60, roar + 60)) * (1 - ease(on(t, leap - 130, leap - 20))), rx = -W * 0.36, ry = Math.min(1.35, m + H * 0.4), q = on(t, open, land + 150);
        sky(c, W, H, m, ['#00223a', '#0a5f94', '#7fc4e6', '#dff1f8']); dot(c, 'rgba(230,246,252,.4)', 0, 0, R * 1.18); dot(c, '#f7fcfe', 0, 0, R);
        for (i = 0; i < 7; i++) { c.fillStyle = i % 2 ? 'rgba(140,200,228,.4)' : 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse((rnd(i) * 2 - 1) * W + t / 2600, m - H * 0.7 + i * H * 0.15, 0.7 + rnd(i + 3) * 0.9, 0.04, 0, 0, 7); c.fill(); }
        // three ranges of mountains
        [['#8fbfd8', 0.12, 0.95, 7, 3], ['#3f86ad', 0.36, 0.8, 8, 11], ['#104a70', 0.6, 0.62, 9, 23]].forEach(function (l, n) { y = m + H * l[1]; var P = [[-W - 0.4, m + H + 0.5]]; for (i = 0; i <= l[3]; i++) { x = -W - 0.3 + i * (W * 2 + 0.6) / l[3]; P.push([x - 0.2, y + 0.12 + rnd(i + l[4]) * 0.1]); P.push([x + 0.22, y - l[2] * (0.45 + rnd(i + l[4] + 40) * 0.6)]); if (n < 2) P.push([x + 0.36, y - l[2] * 0.36]); } P.push([W + 0.4, m + H + 0.5]); poly(c, l[0], P); });
        // birds get out of the way of the roar
        p = on(t, roar, roar + 620); if (p) for (i = 0; i < 11; i++) { x = W * (0.05 + rnd(i) * 0.5) + p * (0.9 + rnd(i + 3)) * W * 0.8; y = m + H * (0.35 - rnd(i + 7) * 0.2) - p * (0.6 + rnd(i + 9) * 0.9) * H; var f = Math.sin(t / 38 + i) * 0.05; c.strokeStyle = '#00304f'; c.lineWidth = 0.022; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 0.1, y - 0.03 - f); c.quadraticCurveTo(x - 0.04, y - 0.05, x, y); c.quadraticCurveTo(x + 0.04, y - 0.05, x + 0.1, y - 0.03 - f); c.stroke(); }
        // the roar itself, rolling out over the valley
        if (up) for (i = 0; i < 3; i++) { p = (t / 340 + i / 3) % 1; c.globalAlpha = up * (1 - p) * 0.8; c.strokeStyle = '#0a5f94'; c.lineWidth = 0.05; c.beginPath(); c.arc(rx + 1.12 * s, ry - 1.75 * s, 0.2 + p * 1.5, -0.95, 0.35); c.stroke(); } c.globalAlpha = 1;
        // the rock it stands on, and the hill in front
        c.save(); c.translate(rx, ry); path(c, '#001a2c', 'M-9 -.02L-2.6 .02L-1.2 -.02L.2 -.04L1.06 -.09L1.3 0L1.02 .16L.72 .3L.5 .62L.1 .8L-.1 1.4L-.5 2.4L-.5 7L-9 7Z'); c.restore();
        c.fillStyle = '#001a2c'; c.beginPath(); c.moveTo(-W - 0.3, m + H + 0.5); for (i = 0; i <= 30; i++) { x = -W - 0.2 + i * (W * 2 + 0.4) / 30; c.lineTo(x, m + H * 0.84 + Math.sin(x * 1.1 + 1) * 0.12); } c.lineTo(W + 0.3, m + H + 0.5); c.fill();
        // the lion walks out and roars; then its leap is the shape of the logo
        x = mix(-W - 1.7 * s, rx + 0.02, on(t, 40, stop)); mark = mark || flat(k.mark, blue);
        if (t < leap || !mark) { y = ry - 0.94 * s + (t > leap - 130 ? ease(on(t, leap - 130, leap)) * 0.1 : 0); c.save(); c.translate(x, y); c.scale(s, s); lion(c, Math.min(t, stop) / 84, up); c.restore(); }
        // the sun opens over everything
        if (q) { c.globalCompositeOperation = 'destination-out'; dot(c, '#000', 0, 0, mix(R, D * 1.12, q * q)); c.globalCompositeOperation = 'source-over'; }
        if (t >= leap && mark) { p = on(t, leap, open - 20); put(c, mark, 1, 0, mix(rx + 0.1, 0, p), mix(ry - 0.95 * s, 0, p) - Math.sin(p * 3.14) * 0.42, mix(Math.max(L, 1.9 * s), L, ease(p)), mix(-0.32, 0, ease(p)), 1 - on(t, open + 130, open + 170)); }
        wake(c, t, W, H, m);
      });
      k.shake(roar + 30); k.shake(roar + 170); k.shake(roar + 310);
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
    // red eyes open in the dark, then the bull comes straight at you, faster and faster, and smashes into the screen
    HOU: function (k) {
      k.near(k.box(1100, 1100, 'border-radius:50%;background:radial-gradient(closest-side,rgba(190,12,30,.7),transparent)'), 0, [[0, 0, 0.2, 0, 0], [0, 0, 0.5, 0, 0.8, 0.3], [0, 0, 1.4, 0, 1, 0.85], [0, 0, 1.6, 0, 0]], 1450, 0, { under: true });
      [-1, 1].forEach(function (s) { k.near(k.box(46, 17, 'border-radius:50%;background:#ff3a12;box-shadow:0 0 26px 9px rgba(255,30,0,.85)'), 0, [[s * 0.19, -0.02, 0.1, s * -24, 0], [s * 0.19, -0.02, 1, s * -24, 1, 0.3], [s * 0.19, -0.02, 1, s * -24, 1, 0.8], [s * 0.19, -0.02, 1.1, s * -24, 0]], 420, 30); times(2, function (i) { k.near('puff', 170, [[s * 0.15, 0.3, 0.2, 0, 0], [s * 0.6, 0.42, 1, 0, 0.75, 0.4], [s * 1.1, 0.4, 1.5, 0, 0]], 480, 130 + i * 150, { flip: s > 0, ease: OUT }); }); });
      var run = [], T = 960, hits = 5;
      times(21, function (i, t) { run.push([Math.sin(i * 1.57) * 0.05 * (1 + t * 2), 0.12 + t * t * 0.5 - Math.abs(Math.sin(t * hits * 3.14)) * 0.12 * (0.5 + t), 0.34 + Math.pow(t, 2.6) * 2.7, Math.sin(i * 1.57) * 2.5, i ? 1 : 0]); });
      run.push([0, 0.7, 3.4, 0, 0]);
      k.near(k.sprite('charge', 8, 560, 616, 384), 0, run, T, 380, { ease: 'linear', gone: true });
      times(hits, function (i) {
        var at = 380 + T * (i + 0.9) / hits, z = 0.5 + i * i * 0.14; k.shake(at); if (i > 2) k.shake(at + 60);
        [-1, 1].forEach(function (s) { times(3, function (j) { k.near(k.paint('puff', 'sepia(.5) brightness(.8)'), 260, [[s * 0.4 * z, 0.75 * z, 0.3 * z, 0, 0], [s * (0.9 + j * 0.45) * z, (0.7 - j * 0.2) * z, z, 0, 0.9, 0.35], [s * (1.5 + j * 0.7) * z, (0.5 - j * 0.35) * z, 1.5 * z, 0, 0]], 520, at - 40, { flip: s > 0, ease: OUT }); }); });
      });
      // the screen cracks
      times(15, function (i) { var a = i * 24 + i * 37 % 17, l = 620 + i * 97 % 420; k.raw(k.box(l, 9 + i % 3 * 5, 'margin:0;background:linear-gradient(90deg,#fff,rgba(255,220,220,.55));transform-origin:0 0;clip-path:polygon(0 0,22% 55%,30% 20%,61% 80%,66% 42%,100% 60%,64% 66%,60% 100%,30% 45%,21% 80%)'), 0, 0, [{ transform: 'rotate(' + a + 'deg) scaleX(0)', opacity: 1 }, { transform: 'rotate(' + a + 'deg) scaleX(1)', opacity: 1, offset: 0.15 }, { transform: 'rotate(' + a + 'deg) scaleX(1)', opacity: 0.9, offset: 0.55 }, { transform: 'rotate(' + a + 'deg) scaleX(1)', opacity: 0 }], 700, 1300); });
      k.flash(1290); [1310, 1400, 1480].forEach(k.shake);
      k.logo([[0, 0, 3, 0, 0], [0, 0, 2.4, 0, 1, 0.2], [0, 0, 0.88, 0, 1, 0.6], [0, 0]], 420, 1270, 'ease-in'); k.ring(1430, 14);
    },
    // a herd of shadow horses, all one color, gallops straight at you until it fills the screen; the last ones run past on both sides of you and the logo is in the gap
    IND: function (k) {
      var land = 1800, shut = 1280, blue = '#002c5f', herd = [];
      times(6, function (r) { for (var x = -4; x <= 4; x++) if (Math.abs(x) <= r + 1) herd.push({ x: (x + (r % 2 ? 0.5 : 0)) * 1.32 + (r ? (rnd(r * 11 + x + 5) - 0.5) * 0.35 : 0), z: r * 0.78 + (r ? rnd(x + r * 7) * 0.35 : Math.abs(x) * 0.3), ph: rnd(r * 5 + x + 9) * 6 }); });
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
        var i, q, x, y, hy = m + H * 0.06, f = 1.5, near = 0.3 + 5.2 * Math.pow(1 - on(t, 0, shut), 1.35), gone = Math.pow(on(t, shut + 20, land), 1.2), s = H / 2.1;
        if (t < shut) {
          sky(c, W, H, m, ['#3f86d8', '#9cc8f7', '#e9f2fd', '#c9def7', '#8fb9ea']); dot(c, '#fff', 0, hy - 0.55, Math.min(1.45, W * 0.85));
          c.fillStyle = '#b9d5f5'; c.fillRect(-W - 0.3, hy, W * 2 + 0.6, H * 2);
          for (i = 0; i < 22; i++) { q = f / (0.35 + (i * 0.45 + near * 1.6) % 9.9); c.fillStyle = '#a5c7ef'; c.fillRect(-W - 0.3, hy + 0.95 * q, W * 2 + 0.6, 0.08 * q); }
          herd.map(function (h) { return { h: h, z: h.z + near }; }).sort(function (a, b) { return b.z - a.z; }).forEach(function (o, n) {
            q = f / o.z; x = o.h.x * q; y = hy + 0.95 * q; if (Math.abs(x) > W + q) return;
            // dust between the rows keeps every horse apart from the ones behind it
            for (i = 0; i < 7; i++) dot(c, i % 2 ? '#f3f8ff' : '#d5e6fa', x + (i / 6 - 0.5) * q * 1.5, y - rnd(i + n) * 0.3 * q, q * (0.15 + 0.13 * rnd(i * 7 + n + Math.floor(t / 90))));
            horse(c, x, y, q * 0.8, t / 60 + o.h.ph, x < -0.01 ? -1 : 1);
          });
          c.globalAlpha = on(t, shut - 90, shut - 20); full(c, W, H, m, blue); c.globalAlpha = 1;
        } else [-1, 1].forEach(function (d) {
          // the back of the herd runs by on both sides of you
          x = d * (gone * (W + 1.5 * s) - 0.35 * s); q = s * (1 + gone * 0.5); c.fillStyle = blue; c.fillRect(d > 0 ? x + 0.55 * q : x - 0.55 * q - W * 2 - 5, m - H - 0.5, W * 2 + 5, H * 2 + 1);
          for (i = 0; i < 6; i++) horse(c, x + d * (0.1 + i % 2 * 0.45) * q, m - H + (i + 1.1) * 0.86 * q, q * 0.8, t / 60 + i * 2, d);
        });
        wake(c, t, W, H, m);
      });
      [420, 640, 820, 970, 1100, 1210].forEach(k.shake);
    },
    // blue eyes open all over the dark; then one of them runs, left to right, and the logo is there behind it
    JAX: function (k) {
      var z = k.zoom, W = innerWidth / 2 / k.unit, top = -k.top / k.unit, low = (innerHeight - k.top) / k.unit, at = 560, ms = 640, from = -W - 2.1, to = W + 2.1;
      [[-0.72, -0.62, 0.8], [0.62, -0.72, 0.65], [0.1, -0.5, 0.45], [-0.3, 0.66, 0.6], [0.78, 0.42, 0.95], [-0.82, 0.3, 0.5], [0.34, 0.74, 0.75], [-0.28, -0.8, 0.4]].forEach(function (p, i) {
        var d = k.box(0, 0, 'filter:drop-shadow(0 0 10px #1a9dff) drop-shadow(0 0 26px #0a5cff)'), s = p[2] * 1.35;
        [-1, 1].forEach(function (q) { d.appendChild(k.box(38, 20, 'position:absolute;left:' + q * 36 * z + 'px;border-radius:50% 50% 50% 50%/75% 75% 35% 35%;transform:rotate(' + q * 16 + 'deg);background:radial-gradient(ellipse at 50% 50%,#02060f 0 14%,#d8f4ff 19%,#38b4ff 58%,#0a4fc0)')); });
        k.raw(d, p[0] * W, p[1] * (p[1] < 0 ? -top : low), [[0, 0], [1, 0.1], [1, 0.36 + i % 3 * 0.08], [0.05, 0.4 + i % 3 * 0.08], [1, 0.44 + i % 3 * 0.08], [1, 0.88], [0, 1]].map(function (q) { return { transform: 'scale(' + s + ',' + s * q[0] + ')', opacity: q[0] ? 1 : 0, offset: q[1] }; }), 1080 - i * 45, i * 45, { under: true });
      });
      [0, 1].forEach(function (g) { k.near(k.sprite('jaguar', 8, 1040, 673, 340, g ? 'filter:blur(8px) brightness(.6)' : 'filter:brightness(1.1)'), 0, [[from, 0.08, 1, 0], [0, -0.03, 1.04, 0, 1, 0.5], [to, 0.05, 1.08, 0]], ms, at + g * 30, { ease: 'linear', fade: 1 - g * 0.4, gone: true, flip: true }); });
      k.shake(at + 180); k.shake(at + 350);
      // the logo shows from the left, just behind its shoulders
      k.logo([[0, 0, 1.12, 0, 1], [0, 0, 1.12, 0, 1, 0.6], [0, 0]], ms + 200, at);
      k.mark.animate(times2(21, function (i, t) { return { clipPath: 'inset(-40% ' + Math.max(-40, Math.min(150, (0.735 - (from + (to - from) * t - 0.35) / 1.12) / 1.47 * 100)) + '% -40% -40%)' }; }), { duration: ms, delay: at, fill: 'both' });
      k.ring(at + ms - 40, 10);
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
    // dust boils up at both edges, two bighorn rams burst out of it flat out, crack heads once and lock, and the logo breaks them apart
    LA: function (k) {
      var W = innerWidth / 2 / k.unit, f = Math.min(1.15, W / 2.3), hit = 0.98 * f, go = 520, at = go + 300, from = W + 2.2;
      [1, -1].forEach(function (s) {
        times(9, function (i, t) { var x = W * (1.05 - i % 3 * 0.14); k.near(k.paint('puff', 'sepia(1) hue-rotate(-12deg) saturate(1.2) brightness(.5)'), 340 * f, [[s * (x + 0.15), 0.9 * f, 0.7, i * 50, 0], [s * x, (0.62 - i % 3 * 0.3) * f, 1.3 + t * 0.5, i * 50 + 20, 0.75, 0.3], [s * (x + 0.5), 0.2, 2.2, i * 50 + 50, 0]], 760, t * 330, { under: i % 2 > 0 }); });
        // a blurred copy trails behind so the charge reads as speed
        [1, 0].forEach(function (g) { k.near(k.sprite('bighorn', 8, 640, 455, 150, g ? 'filter:blur(' + g * 5 + 'px) brightness(.7)' : ''), 0, [[s * from, 0.02, f, 0], [s * hit, 0, 1.08 * f, s * -6, 1, 0.36], [s * hit * 0.96, -0.03, 1.13 * f, s * -9, 1, 0.57], [s * (hit + 0.75), -0.3, f, s * 20, 1, 0.73], [s * (hit + 1.5), 0.05, f, s * 38, 0]], 830, go + g * 24, { flip: s < 0, ease: 'linear', fade: 1 - g * 0.45 }); });
        times(6, function (i, t) { var x = W + (hit - W) * t + 0.5; k.near(k.paint('puff', 'sepia(1) hue-rotate(-12deg) saturate(1.2) brightness(.5)'), 320 * f, [[s * x, 0.72 * f, 0.3, i * 60, 0], [s * (x + 0.4), 0.58 * f, 1.1, i * 60 + 25, 0.7, 0.35], [s * (x + 1), 0.4, 1.7, i * 60 + 60, 0]], 520, go + 80 + t * 200, { under: true }); });
        times(5, function (i) { k.near(k.box(520, 4, 'background:linear-gradient(' + (s > 0 ? 90 : 270) + 'deg,rgba(255,226,170,.75),transparent)'), 0, [[s * (W + 1), -0.5 + i * 0.27, 1, 0], [s * 0.5, -0.5 + i * 0.27, 0.6, 0, 0]], 210, go + 70 + i * 37 % 90, { ease: 'linear', gone: true }); });
      });
      [-600, -420, -240, 0, 60, 120, 190].forEach(function (d) { k.shake(at + d); }); k.flash(at);
      k.near(k.box(460, 460, 'border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(255,205,60,.85) 30%,rgba(255,150,0,.3) 60%,transparent)'), 0, [[0, -0.1, 0.3, 0, 0], [0, -0.1, 1.7, 0, 1, 0.15], [0, -0.1, 2.4, 0, 0]], 560, at - 15);
      times(20, function (i) { var a = i * 0.314, r = 2.2 + i % 3 * 0.7; k.near(k.box(5, 36, 'background:#ffe2a0;box-shadow:0 0 10px #ff9a2e;border-radius:9px'), 0, [[0, -0.1, 1, a * 57.3 + 90], [Math.cos(a) * r, -0.1 + Math.sin(a) * r, 0.6, a * 57.3 + 90, 0]], 520, at, { ease: OUT, gone: true }); });
      k.ring(at, 14); k.ring(at + 200, 10); k.logo([[0, 0, 0, 0, 0], [0, 0, 1.6, 0, 1, 0.45], [0, 0]], 480, at + 165);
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
    // raiders come fast from every angle, and every slash cuts another piece off the black sail, until the last one splits what is left and the logo is all there is
    LV: function (k) {
      // each slash: when, the side of the sail it cuts off (an angle), how far out (0 is the middle), and which way the raider goes
      var land = 1600, cuts = [[170, -0.75, 0.62, 1], [310, 2.45, 0.6, -1], [440, 3.75, 0.56, 1], [550, 0.7, 0.55, -1], [660, -1.45, 0.42, 1], [760, 1.75, 0.4, -1], [860, 0.1, 0.36, 1], [960, 3.05, 0.34, -1], [1090, -0.95, 0, 1]];
      function sail(c, W, H, m, t) {
        full(c, W + 1, H + 1, m, '#0b0c0e');
        for (var i = -5; i <= 5; i++) { var x = i * 0.95, b = Math.sin(t / 240 + i * 0.7) * 0.16; c.strokeStyle = i % 2 ? '#24272b' : '#33373c'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x, m - H - 1); c.quadraticCurveTo(x + b + i * 0.12, m, x, m + H + 1); c.stroke(); }
        [-0.55, 0.55].forEach(function (y) { c.setLineDash([0.12, 0.1]); c.strokeStyle = '#4a4f55'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-W - 1, m + y * H); c.quadraticCurveTo(0, m + y * H + 0.25 + Math.sin(t / 240) * 0.1, W + 1, m + y * H); c.stroke(); }); c.setLineDash([]);
      }
      // one raider facing right, holding the rope at 0, 0. a turns the sword arm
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
          limb(c, '#000', [[x * 0.4 + nx, m - H - 3], [x, y]], 0.1); limb(c, '#d9c08a', [[x * 0.4 + nx, m - H - 3], [x, y]], 0.055);
          c.save(); c.translate(x, y); c.scale(f * s * 0.92, s * 0.92); c.rotate(Math.max(-0.7, Math.min(0.7, Math.atan2(dy, Math.abs(dx)) * 0.6)) - 0.25); raider(c, mix(-1.7, 0.8, ease(on(p, 0.25, 0.6)))); c.restore();
        });
        wake(c, t, W, H, m);
      });
      k.shake(1100);
    },
    // the sun comes up out of a rising sea and a pod of dolphins breaches across it
    MIA: function (k) {
      k.near(k.box(1500, 1500, 'border-radius:50%;background:radial-gradient(closest-side,rgba(255,150,60,.75),rgba(252,76,2,.3) 45%,transparent)'), 0, [[0, 3.4, 0.7, 0, 0], [0, 0, 1, 0, 1, 0.42], [0, 0, 1.05, 0, 1, 0.72], [0, 0, 1.5, 0, 0]], 2150, 0, { under: true });
      k.near(k.box(1300, 1300, 'background:repeating-conic-gradient(transparent 0deg,rgba(255,170,70,.42) 6deg,transparent 12deg 24deg);-webkit-mask:radial-gradient(closest-side,#000 25%,transparent);mask:radial-gradient(closest-side,#000 25%,transparent)'), 0, [[0, 4, 0.5, 0, 0], [0, 0, 1, 20, 0.9, 0.42], [0, 0, 1, 34, 0.9, 0.72], [0, 0, 1.2, 46, 0]], 2150, 0, { under: true });
      k.near(k.box(430, 430, 'border-radius:50%;background:radial-gradient(#fff6cf,#FFD873 40%,#FF9A3D 72%,#f4600f);box-shadow:0 0 90px 24px rgba(255,140,50,.75)'), 0, [[0, 4, 0.7, 0, 0.9], [0, 0, 1, 0, 1, 0.42], [0, 0, 1.02, 0, 1, 0.72], [0, 0, 1.6, 0, 0]], 2150, 0, { under: true });
      var y = k.swell([[0.35, 1, 0.9, false], [0.62, 1.4, 1.25, true], [1.1, 1.9, 1.6, true]], 'hue-rotate(-32deg) saturate(1.7)', 60, 2150);
      // which way, when, how big, how high, how far back
      [[-1, 260, 440, 0.72, 0.15], [1, 470, 680, 1, 0], [1, 640, 480, 0.78, -0.2], [-1, 790, 760, 0.95, 0.05]].forEach(function (d) {
        var s = d[0], f = [];
        times(15, function (i, t) { f.push([s * (0.8 - t * 1.6) + d[4] * s, 1.15 - Math.sin(t * 3.14) * 1.75 * d[3], 1, s * (52 - t * 104), i === 0 || i === 14 ? 0 : 1]); });
        k.go(k.sprite('breach', 5, d[2], d[2] * 0.658, 1000, '', d[1]), 0, f, 1000, d[1], { flip: s < 0, ease: 'linear' });
        [[0.72, 60], [-0.72, 880]].forEach(function (w) { k.spray((s * w[0] + d[4] * s) * innerWidth / 2 / k.unit, y + 0.15, d[2] / 560, d[1] + w[1]); });
      });
      k.logo([[0, 3.6, 0.7, 0], [0, 3.6, 0.7, 0, 1, 0.3], [0, -0.35, 1.1, -10, 1, 0.68], [0, 0.08, 1, 3, 1, 0.86], [0, 0]], 1900, 200);
    },
    // just the Gjallarhorn: it lifts out of the dark, sounds once, and the logo comes out with the note
    MIN: function (k) {
      var z = k.zoom, m = z / k.unit, W = innerWidth / 2 / k.unit, hw = Math.min(820, innerWidth / z * 0.94), hh = hw * 0.622, blow = 760, end = 1180, mx = -hw * m * 0.3, my = -hh * m * 0.18;
      k.near(k.box(1500, 1100, 'border-radius:50%;background:radial-gradient(closest-side,rgba(96,40,170,.55),transparent)'), 0, [[0, 0, 0.7, 0, 0], [0, 0, 0.9, 0, 0.8, 0.4], [0, 0, 1, 0, 0.8, 0.62], [0, 0, 1.3, 0, 1, 0.7], [0, 0, 1.3, 0, 0]], end + 150, 0, { under: true, ease: 'linear' });
      k.near(k.pic('gjallar', hw, hh), 0, [[0.1, 0.5, 0.94, -12, 0], [0, 0.03, 1, 1, 1, 0.38], [0, 0, 1, 0, 1, 0.5], [0.08, 0.06, 0.98, -4, 1, 0.61], [-0.04, -0.02, 1.05, 3, 1, 0.67], [0, 0, 1.03, 1, 1, 0.76], [0.02, 0.01, 1.03, 1, 1, 0.84], [0.3, 0.2, 0.98, -3, 0]], end, 0, { under: true });
      times(4, function (i) { k.near(k.box(230, 110, 'border-radius:50%;border:6px solid rgba(255,205,100,.95);box-shadow:0 0 24px #ffb52e,inset 0 0 20px rgba(255,190,70,.5)'), 0, [[mx, my, 0.55, -20, 0], [mx - 0.2, my - 0.25, 1.1, -20, 0.95, 0.18], [mx - 1.1, my - 1.2, 4.2, -20, 0]], 640, blow - 10 + i * 100, { ease: OUT }); });
      k.shake(blow); k.shake(blow + 110); k.shake(blow + 220);
      k.logo([[mx, my, 0.05, -20, 0], [mx - 0.1, my - 0.2, 0.3, -14, 1, 0.2], [mx * 0.5, -0.45, 1, -5, 1, 0.55], [0, 0.03, 1.14, 1, 1, 0.82], [0, 0]], 720, blow + 60, 'ease-in-out'); k.ring(blow + 640, 12);
    },
    // the Boston Tea Party: shadow patriots on a ship in the harbor throw the tea at you, crate by crate, until crates fill the screen, then they all drop away from the logo
    NE: function (k) {
      var land = 1780, drop = 1300, line = '#00132a';
      function crate(c, x, y, s, a, n) {
        c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = line; c.fillRect(-0.53, -0.53, 1.06, 1.06); c.fillStyle = n % 3 ? '#d39a58' : '#c4853f'; c.fillRect(-0.47, -0.47, 0.94, 0.94);
        c.fillStyle = line; [-0.17, 0.14].forEach(function (y) { c.fillRect(-0.47, y, 0.94, 0.035); }); c.fillStyle = '#9c6229'; c.fillRect(-0.47, -0.47, 0.13, 0.94); c.fillRect(0.34, -0.47, 0.13, 0.94);
        if (n % 2) { c.font = '900 34px Impact,"Arial Black",sans-serif'; c.scale(0.01, 0.01); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c60c30'; c.fillText('TEA', 0, 1); } else { c.fillStyle = '#fff'; c.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? 0.09 : 0.22, b = i * 0.6283 - 1.571; c[i ? 'lineTo' : 'moveTo'](Math.cos(b) * r, Math.sin(b) * r); } c.fill(); }
        c.restore();
      }
      // a patriot in a three-cornered hat, feet at x, y; up is how high the arms are
      function man(c, x, y, s, up) {
        c.save(); c.translate(x, y); c.scale(s, s); limb(c, line, [[-0.12, 0], [-0.05, -0.45]], 0.11); limb(c, line, [[0.14, 0], [0.05, -0.45]], 0.11); path(c, line, 'M-.17 -.95L.17 -.95L.24 -.32L-.26 -.3Z');
        [-1, 1].forEach(function (d) { limb(c, line, [[d * 0.13, -0.88], [d * mix(0.3, 0.24, up), mix(-0.6, -1.12, up)], [d * mix(0.18, 0.16, up), mix(-0.45, -1.42, up)]], 0.09); }); dot(c, line, 0, -1.08, 0.12); path(c, line, 'M-.27 -1.08C-.15 -1.14 -.1 -1.32 0 -1.32C.1 -1.32 .15 -1.14 .27 -1.08C.1 -1.16 -.1 -1.16 -.27 -1.08Z'); c.restore();
      }
      reveal(k, drop, land + 40, '#fff,#e3ecf7 32%,#6d9bd1 72%,#002f66', 0.86, 460, { at: drop + 90 });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, x, y, p, s = Math.min(1, W / 2.5), n = Math.max(3, Math.round(W * 2 / 1.02)), q = W * 2 / n, rows = Math.ceil(H * 2 / q) + 1, sea = m + H * 0.42, all = n * rows, ship = mix(-W * 2 - 3, 0, out(on(t, 0, 560))) , rock = Math.sin(t / 210) * 0.025, deck = sea - 0.35 * s;
        if (t < drop) {
          sky(c, W, H, m, ['#001a38', '#00376f', '#4f86c6']); c.save(); c.translate(W * 0.5, m - H * 0.55); c.scale(s, s); path(c, '#f2f6fb', 'M.1 -.41A.42 .42 0 1 0 .4 .16A.36 .36 0 0 1 .1 -.41Z'); c.restore();
          for (i = 0; i < 13; i++) { x = -W - 0.1 + i * W * 0.18; y = 0.35 + rnd(i) * 0.4; poly(c, '#012a57', [[x - 0.02, sea], [x - 0.02, sea - y], [x + W * 0.09, sea - y - 0.22], [x + W * 0.19, sea - y], [x + W * 0.19, sea]]); if (i % 3) { c.fillStyle = '#ffd36b'; c.fillRect(x + W * 0.06, sea - y + 0.08, 0.07, 0.1); } }
          c.fillStyle = '#01264d'; c.fillRect(-W - 0.3, sea, W * 2 + 0.6, H * 2);
          c.save(); c.translate(ship, 0); c.translate(0, sea); c.rotate(rock); c.translate(0, -sea);
          [-1.25, 0, 1.2].forEach(function (d, i) { var h = (i === 1 ? 2.7 : 2.2) * s; limb(c, line, [[d * s, deck], [d * s, deck - h]], 0.07 * s); [0.45, 0.78].forEach(function (v, j) { var w = (0.62 - j * 0.16) * s; limb(c, line, [[d * s - w, deck - h * v], [d * s + w, deck - h * v]], 0.06 * s); path(c, line, 'M0 0'); c.beginPath(); c.moveTo(d * s - w * 0.9, deck - h * v); for (var g = 0; g < 4; g++) c.quadraticCurveTo(d * s - w * 0.9 + (g + 0.5) * w * 0.45, deck - h * v + 0.24 * s, d * s - w * 0.9 + (g + 1) * w * 0.45, deck - h * v); c.fill(); }); });
          limb(c, line, [[-2 * s, deck - 0.3 * s], [-1.25 * s, deck - 2.2 * s], [0, deck - 2.7 * s], [1.2 * s, deck - 2.2 * s], [2.75 * s, deck - 0.65 * s]], 0.025); limb(c, line, [[1.7 * s, deck - 0.1 * s], [2.75 * s, deck - 0.65 * s]], 0.08 * s);
          c.save(); c.translate(0, deck); c.scale(s, s); path(c, line, 'M-2.15 -.5L-1.55 -.48L-1.5 -.12L1.6 -.12L2.05 -.32C1.9 .3 1.7 .6 1.4 .8L-1.75 .8C-2 .5 -2.15 .1 -2.15 -.5Z'); for (i = 0; i < 5; i++) { c.fillStyle = '#ffd36b'; c.fillRect(-1.3 + i * 0.6, 0.12, 0.14, 0.12); } c.restore();
          [-0.8, -0.3, 0.42, 0.88].forEach(function (d, i) { man(c, d * s, deck - 0.1 * s, 0.62 * s, Math.pow(Math.abs(Math.sin(t / 105 + i * 1.3)), 0.6)); }); c.restore();
          for (i = 0; i < 4; i++) { c.fillStyle = ['#01356b', '#014384', '#02529c', '#0361b3'][i]; c.beginPath(); y = sea + 0.28 * s + i * i * 0.13 + i * 0.2; c.moveTo(-W - 0.3, m + H + 0.5); for (j = -12; j <= 12; j++) c.lineTo(j * W / 11, y + Math.sin(j * 1.1 + t / 170 * (i % 2 ? 1 : -1) + i) * 0.06); c.lineTo(W + 0.3, m + H + 0.5); c.fill(); }
        }
        // every crate has its own place in the wall: thrown from the deck, spinning, bottom rows first
        for (i = 0; i < all; i++) {
          x = -W + q * (i % n + 0.5); y = m + H - q * (Math.floor(i / n) + 0.42); j = 250 + (i / all) * 640 + rnd(i) * 90; p = on(t, j, j + 300); if (!p) continue;
          if (t < drop) { var u = p * p * (1.6 - 0.6 * p); crate(c, mix((rnd(i + 4) - 0.5) * 2 * s, x, u), mix(deck - 0.8 * s, y, u) - Math.sin(p * 3.14) * 0.9, mix(0.14, 1, u) * q * 0.985, (1 - p) * (i % 2 ? 7 : -7), i); }
          else { p = Math.max(0, on(t, drop, land) - rnd(i + 8) * 0.12) / 0.88; crate(c, x + x * p * 0.7, y - p * 0.5 + p * p * (H * 2 + 3), q * 0.985, (rnd(i) - 0.5) * p * 7, i); }
        }
        wake(c, t, W, H, m);
      });
      k.shake(640); k.shake(900); k.shake(1150); k.shake(drop);
    },
    // French Quarter at midnight: the iron gates creak open in the fog and the gold pours through
    NO: function (k) {
      var z = k.zoom, low = (innerHeight - k.top) / k.unit, top = -k.top / k.unit, mid = (low + top) / 2, H = innerHeight / z * 1.0, gh = Math.min(H, innerWidth / z / 2 / 0.33), gw = gh * 430 / 940;
      k.near(k.box(900, 900, 'border-radius:50%;background:radial-gradient(closest-side,#fff8dc,#ffd97a 22%,rgba(211,188,141,.55) 48%,rgba(160,110,30,.2) 72%,transparent)'), 0, [[0, 0, 0.1, 0, 0], [0, 0, 0.28, 0, 0.5, 0.3], [0, 0, 0.5, 0, 0.8, 0.5], [0, 0, 1.7, 0, 1, 0.85], [0, 0, 2.6, 0, 0]], 1650, 60, { under: true });
      k.near(k.box(2000, 2000, 'border-radius:50%;background:repeating-conic-gradient(rgba(255,220,140,.42) 0 4deg,transparent 7deg 13deg,rgba(255,220,140,.25) 16deg 18deg,transparent 22deg 30deg);-webkit-mask:radial-gradient(closest-side,#000,transparent);mask:radial-gradient(closest-side,#000,transparent)'), 0, [[0, 0, 0.3, 0, 0], [0, 0, 0.6, 6, 0.3, 0.4], [0, 0, 1, 18, 1, 0.85], [0, 0, 1.3, 26, 0]], 1650, 60, { under: true });
      function fog(n, front) { times(n, function (i) { var x = -2.6 + i * 5.2 / (n - 1), s = i % 2 ? 1 : -1; k.near(k.paint('puff', 'sepia(.55) brightness(' + (front ? 0.75 : 0.5) + ')'), 560, [[x, low * 0.8, 1, i * 47, 0], [x + s * 0.15, low * 0.74, 1.25, i * 47 + 12, 0.7, 0.25], [x + s * 0.4, low * 0.7, 1.4, i * 47 + 25, 0.65, 0.7], [x * 2, low * 0.9, 1.7, i * 47 + 40, 0]], 1700, i * 20, { under: !front }); }); }
      fog(3, false);
      // each half hangs on its outer post; both swing towards you
      var wall = k.box(0, 0, 'perspective:' + 1100 * z + 'px;transform-style:preserve-3d');
      [1, -1].forEach(function (s) {
        var g = k.pic('gate', gw, gh), hold = k.box(0, 0, 'position:absolute;transform-style:preserve-3d;transform:scaleX(' + s + ')'); g.style.cssText += ';position:absolute;left:0;margin:' + -gh * z / 2 + 'px 0 0 ' + -gw * z * 0.867 + 'px;transform-origin:14.7% 50%';
        g.animate([{ transform: 'rotateY(0)', offset: 0 }, { transform: 'rotateY(0)', offset: 0.27 }, { transform: 'rotateY(4deg)', offset: 0.31 }, { transform: 'rotateY(1deg)', offset: 0.36 }, { transform: 'rotateY(7deg)', offset: 0.42, easing: 'cubic-bezier(.5,0,.4,1)' }, { transform: 'rotateY(88deg)', offset: 0.92 }, { transform: 'rotateY(92deg)', offset: 1 }], { duration: 1450, fill: 'both' });
        hold.appendChild(g); wall.appendChild(hold);
      });
      k.near(wall, 0, [[0, mid, 0.94, 0, 0], [0, mid, 0.96, 0, 1, 0.16], [0, mid, 1, 0, 1, 0.5], [0, mid * 0.5, 1.5, 0, 1, 0.88], [0, 0, 2.1, 0, 0]], 1450, 0);
      fog(4, true); k.shake(60); k.shake(255); k.shake(450); k.shake(1180);
      times(40, function (i) { var a = i * 2.4, r = 1.1 + i % 6 * 0.4, s = 5 + i % 3 * 4; k.near(k.box(s, s, 'border-radius:50%;background:#fff1c4;box-shadow:0 0 14px 4px #e2a93a'), 0, [[Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.3, 0, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.8, 1, 0, 1, 0.45], [Math.cos(a) * r * 1.5, Math.sin(a) * r - 0.7, 0.3, 0, 0]], 1000, 900 + i * 14, { ease: 'ease-out' }); });
      k.near(k.paint('../logos/NO', 'brightness(0)'), k.size / z, [[0, 0, 0.1, 0, 0], [0, 0, 0.16, 0, 1, 0.3], [0, 0, 1.25, 0, 1, 0.95], [0, 0, 1.3, 0, 0]], 800, 640, { ease: 'ease-in', gone: true }); // first only its shadow, walking out of the light
      k.flash(1370); k.logo([[0, 0, 1.25, 0, 0], [0, 0, 1.32, 0, 1, 0.3], [0, 0]], 420, 1380); k.shake(1420); k.ring(1420, 14);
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
    // a mine cart ride: down a twisting gold mine on the rails, off the end of the broken track, and out into the light
    SF: function (k) {
      var land = 1800, edge = 1290, L = 15.5, f = 1.25;
      function far(t) { var p = on(t, 0, land - 40); return L * (0.62 * p + 0.38 * p * p * p); }
      function bend(z) { return Math.sin(z * 0.52) * 1.5 * Math.pow(on(z, L, 3), 0.8); }
      reveal(k, 100, land + 40, '#fff,#fff3d1 32%,#ffc94f 70%,#aa0000', 0.86, 520, { at: 1330, fade: true });
      film(k, land + 60, function (c, t, W, H, m) {
        var i, j, z, q, x, y, run = far(t), jump = on(t, edge, land), tilt = (bend(run + 1.4) - bend(run)) * -0.09 * (1 - jump), hop = jump * 0.7 - jump * jump * 0.7, g = Math.max(1, H / 2.1), sh = Math.sin(t / 19) * 0.012 * (jump ? 0 : 1);
        c.save(); c.rotate(tilt); c.translate(0, sh);
        function at(Z) { return (bend(Z) - bend(run)) * f / Math.max(0.2, Z - run); }
        // the rock, cut out like paper: each layer has a hole you ride through, the far ones lit by the way out
        for (i = 19; i >= 0; i--) {
          z = 0.5 + i * 0.78; if (z - run < 0.12) continue; q = f / (z - run); x = at(z); y = hop * q;
          var d = on(z - run, 0, 8.5), col = ['#1d0a08', '#3a120d', '#5e1c12', '#8a2c14', '#b9501a', '#e58a2a', '#ffbf4a'][Math.min(6, Math.floor(d * 7))];
          c.fillStyle = col; c.beginPath(); c.rect(-W - 1.6, m - H - 1.6, W * 2 + 3.2, H * 2 + 3.2);
          for (j = 0; j < 14; j++) { var a = -j * 0.4488, r = 1 + (rnd(i * 14 + j) - 0.5) * 0.22; c[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.4 * q, y + Math.sin(a) * r * 1.12 * g * q); } c.closePath(); c.fill('evenodd');
          // gold in the walls
          for (j = 0; j < 5; j++) { a = rnd(i * 5 + j) * 6.28; r = 1.32 + rnd(i + j * 3) * 0.5; var gx = x + Math.cos(a) * r * 1.4 * q, gy = y + Math.sin(a) * r * 1.12 * g * q, s = (0.07 + rnd(j + i) * 0.07) * q; poly(c, '#ffc02e', [[gx - s, gy], [gx - s * 0.3, gy - s], [gx + s, gy - s * 0.4], [gx + s * 0.7, gy + s * 0.7], [gx - s * 0.5, gy + s * 0.8]]); poly(c, '#fff0b0', [[gx - s * 0.4, gy - s * 0.2], [gx - s * 0.1, gy - s * 0.7], [gx + s * 0.4, gy - s * 0.4]]); }
          // the floor of this stretch with its two rails and a sleeper, up to where the track breaks off
          var z2 = z + 0.78, broke = 10.9; if (z < broke) {
            var n = Math.max(0.16, z - run), q1 = f / n, q2 = f / (z2 - run), x1 = at(run + n), x2 = at(z2), Y1 = 0.8 * g * q1 + hop * q1, Y2 = 0.8 * g * q2 + hop * q2;
            poly(c, i % 2 ? '#7a4a24' : '#8d5a2e', [[x1 - 0.66 * q1, Y1 + 0.02 * q1], [x1 + 0.66 * q1, Y1 + 0.02 * q1], [x1 + 0.66 * q1, Y1 + 0.14 * q1], [x1 - 0.66 * q1, Y1 + 0.14 * q1]]);
            [-0.42, 0.42].forEach(function (e) { poly(c, '#240c08', [[x1 + (e - 0.06) * q1, Y1], [x1 + (e + 0.06) * q1, Y1], [x2 + (e + 0.06) * q2, Y2], [x2 + (e - 0.06) * q2, Y2]]); poly(c, '#ffd98a', [[x1 + (e - 0.028) * q1, Y1], [x1 + (e + 0.028) * q1, Y1], [x2 + (e + 0.028) * q2, Y2], [x2 + (e - 0.028) * q2, Y2]]); });
          }
          // a timber frame every other layer
          if (i % 2) { var w = 1.12 * q, top = y - 0.92 * g * q, bot = y + 0.98 * g * q, b = 0.11 * q; [['#1a0705', 0.035 * q], [d < 0.35 ? '#8a5527' : '#c07a35', 0]].forEach(function (l) { c.fillStyle = l[0]; [-1, 1].forEach(function (e) { c.fillRect(x + e * w - b - l[1], top - l[1], (b + l[1]) * 2, bot - top + l[1] * 2); }); c.fillRect(x - w * 1.18 - l[1], top - b - l[1], w * 2.36 + l[1] * 2, b * 2 + l[1] * 2); }); }
        }
        c.restore();
        // the front of your own cart, full of gold
        y = m + H + jump * jump * 5 - Math.abs(Math.sin(t / 47)) * 0.03; x = Math.min(1.25, W * 0.72);
        for (i = 0; i < 9; i++) { z = (i - 4) * x * 0.2; q = x * (0.13 + rnd(i) * 0.05); poly(c, '#1a0705', [[z - q * 1.25, y - 0.42], [z - q * 0.4, y - 0.62 - q * 1.2], [z + q * 1.2, y - 0.6 - q * 0.5], [z + q, y - 0.3]]); poly(c, i % 2 ? '#ffc02e' : '#ffd766', [[z - q, y - 0.42], [z - q * 0.32, y - 0.6 - q], [z + q * 0.98, y - 0.58 - q * 0.36], [z + q * 0.8, y - 0.3]]); }
        poly(c, '#0f0504', [[-x - 0.1, y - 0.56], [x + 0.1, y - 0.56], [x * 0.8, y + 0.5], [-x * 0.8, y + 0.5]]); poly(c, '#aa0000', [[-x - 0.02, y - 0.5], [x + 0.02, y - 0.5], [x * 0.76, y + 0.5], [-x * 0.76, y + 0.5]]); poly(c, '#d9a441', [[-x - 0.02, y - 0.5], [x + 0.02, y - 0.5], [x - 0.02, y - 0.38], [-x + 0.02, y - 0.38]]); for (i = -3; i < 4; i++) dot(c, '#0f0504', i * x * 0.28, y - 0.44, 0.025);
        wake(c, t, W, H, m);
      });
      [300, 620, 900, 1130].forEach(k.shake); k.shake(edge);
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
