/* One roll animation and its sounds for each NBA team. web/scenes.js draws them (its top explains frames, near() and go()),
   and web/music.js plays the sounds. Loaded only in NBA mode, after both, and takes the football teams' place. */
(function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis, S = G.FNG_SCENES, X = G.FNG_MUSIC.FX, times = S.times, aim = S.aim, film = S.film, img = S.img, put = S.put, flat = S.flat, reveal = S.reveal, on = S.on, out = S.out, rnd = S.rnd;
  var OUT = 'cubic-bezier(.1,.7,.3,1)', FALL = 'cubic-bezier(.5,0,.9,.5)';
  Object.keys(S.SCENES).forEach(function (t) { delete S.SCENES[t]; delete S.LAND[t]; });
  S.PROPS.splice(0, S.PROPS.length, 'bull', 'card', 'checker', 'coin', 'crown', 'curtain', 'desert', 'pelican', 'powder', 'puff', 'racecar', 'rapier', 'rocket', 'rowel', 'runes', 'shoe', 'slot', 'sunrays', 'whitestar');
  var SOUNDS = G.FNG_NBA_SOUNDS = {};
  // land: when the logo lands, in milliseconds. sound: what web/music.js calls a team's hit, lead, animal and fx.
  function add(team, land, scene, sound) { S.LAND[team] = land; S.SCENES[team] = scene; SOUNDS[team] = sound; }

  /* ---------------- shared pieces ---------------- */
  function px(k, n) { return n * k.unit / k.zoom; } // near() units as a prop size, so a prop keeps its place next to the logo on any screen
  function glow(k, color, size, list, ms, delay) { k.near(k.box(size, size, 'border-radius:50%;background:radial-gradient(closest-side,' + color + ',transparent)'), 0, list, ms, delay, { under: true }); }
  // Things thrown out of a point in every direction, falling a little as they go. make(i) builds each one.
  function burst(k, n, make, far, ms, delay, o) {
    o = o || {};
    times(n, function (i) {
      var a = i * 6.283 / n + i % 3 * 0.12, r = far * (0.65 + i % 4 * 0.2), x = o.x || 0, y = o.y || 0, spin = (i % 2 ? 1 : -1) * (120 + i % 5 * 50);
      k.near(make(i), 0, [[x, y, 0.3, 0, 0], [x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.5, 1, spin * 0.5, 1, 0.35], [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 + (o.drop === undefined ? 0.7 : o.drop), 0.8, spin, 0]], ms, delay, { ease: OUT, gone: true });
    });
  }
  function times2(n, fn) { var a = []; times(n, function (i, t) { a.push(fn(i, t)); }); return a; }
  function spark(k, color, len) { return k.box(5, len || 26, 'border-radius:9px;background:#fff;box-shadow:0 0 12px 3px ' + color); }
  function dust(k, n, y, tint, delay) { times(n, function (i, t, s) { k.near(k.paint('puff', tint), 260, [[s * 0.2, y, 0.3, i * 50, 0], [s * (0.6 + t * 1.3), y - i % 3 * 0.15, 1, i * 50 + 30, 0.85, 0.35], [s * (1 + t * 2.1), y - 0.1 - i % 3 * 0.25, 1.6, i * 50 + 60, 0]], 650, delay, { ease: OUT, gone: true }); }); }

  // For the flat cartoon scenes: the whole screen in one color or gradient, the fade up from black, a shape from points, one from an SVG path, an oval and a round line.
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
  // high over Atlanta at sunset: a shadow hawk glides over the clouds, folds its wings and drops on the city, snaps them open right over the court until they black out the screen, and the feathers part on the logo
  add('ATL', 1780, function (k) {
    var land = 1780, tuck = 330, snap = 1130, cover = 1400, ink = '#0c0206';
    // half of the hawk from above, its head up: wings spread, and folded for the dive. The other half is a mirror.
    var WIDE = [[0, -1], [0.07, -0.97], [0.12, -0.87], [0.13, -0.74], [0.3, -0.66], [0.62, -0.8], [0.95, -0.86], [1.3, -0.76], [1.74, -0.6], [1.42, -0.54], [1.8, -0.34], [1.4, -0.37], [1.72, -0.08], [1.3, -0.2], [1.5, 0.12], [1.12, -0.05], [0.96, 0.08], [0.7, 0.12], [0.45, 0.08], [0.2, 0.18], [0.15, 0.42], [0.38, 0.86], [0.25, 0.94], [0.12, 0.92], [0, 0.98]];
    var FOLD = [[0, -1], [0.07, -0.97], [0.12, -0.87], [0.13, -0.74], [0.21, -0.65], [0.33, -0.57], [0.43, -0.45], [0.48, -0.28], [0.52, 0.12], [0.46, 0.02], [0.48, 0.38], [0.41, 0.22], [0.42, 0.62], [0.35, 0.4], [0.34, 0.8], [0.28, 0.5], [0.25, 0.56], [0.22, 0.46], [0.2, 0.42], [0.16, 0.42], [0.12, 0.52], [0.17, 0.97], [0.12, 1.03], [0.06, 1], [0, 1.04]];
    var mist = document.createElement('canvas'), mc, mg; mist.width = mist.height = 128; mc = mist.getContext('2d'); mg = mc.createRadialGradient(64, 64, 0, 64, 64, 64); mg.addColorStop(0, 'rgba(255,232,212,1)'); mg.addColorStop(0.45, 'rgba(255,205,176,.62)'); mg.addColorStop(1, 'rgba(255,170,140,0)'); mc.fillStyle = mg; mc.fillRect(0, 0, 128, 128);
    reveal(k, cover, land + 40, '#fff,#ffe0d6 28%,#e8453c 70%,#a80d28', 0.8, 440, { at: cover + 20 });
    film(k, land + 60, function (c, t, W, H, m) {
      var i, j, s = Math.min(1.15, W / 1.75), D = Math.hypot(W, H) + 0.4, dive = on(t, tuck + 40, snap + 60), Z = 0.62 * s * Math.exp(2.75 * (0.25 * dive + 0.75 * dive * dive)) * (1 + 0.05 * on(t, 0, tuck)), turn = -0.5 + 0.12 * on(t, 0, tuck) + 0.38 * dive, rush = on(t, tuck + 160, snap - 60) * (1 - on(t, snap, snap + 120));
      if (t < cover) {
        full(c, W, H, m, '#ffb067'); c.save(); c.translate(0, m * 0.5 * (1 - dive)); c.rotate(turn); c.scale(Z, Z);
        // the city from above. Roofs lean away from the middle, the more the closer you are.
        var n = Math.ceil((D + 0.6) / Z / 0.62) + 1, tall = 0.05 + 0.24 * dive; n = Math.min(n, 9);
        for (var ring = n; ring >= 0; ring--) for (j = -ring; j <= ring; j++) for (i = -ring; i <= ring; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== ring || Math.abs(i) < 2 && Math.abs(j) < 2) continue; var id = i * 13 + j * 57 + 400, x = i * 0.62, y = j * 0.62; if (Math.hypot(x, y) * Z > D + 0.7 * Z) continue;
          if (rnd(id) > 0.86) { c.fillStyle = '#7d9a2c'; c.fillRect(x - 0.26, y - 0.26, 0.52, 0.52); for (var q = 0; q < 6; q++) dot(c, '#56701c', x + (rnd(id + q) - 0.5) * 0.4, y + (rnd(id + q + 9) - 0.5) * 0.4, 0.055); continue; }
          var two = rnd(id + 3) > 0.45 ? 2 : 1; for (q = 0; q < two; q++) {
            var hw = two > 1 ? 0.12 : 0.26, X = two > 1 ? x + (q ? 0.14 : -0.14) : x, hh = 0.26 - rnd(id + q) * 0.05, z = 1 + tall * (0.25 + rnd(id + q * 5 + 1) * 1.1), A = [[X - hw, y - hh], [X + hw, y - hh], [X + hw, y + hh], [X - hw, y + hh]], B = A.map(function (p) { return [p[0] * z, p[1] * z]; });
            for (var e = 0; e < 4; e++) poly(c, e % 2 ? '#5c0d22' : '#7a1428', [A[e], A[(e + 1) % 4], B[(e + 1) % 4], B[e]]); poly(c, ['#c8283a', '#e0503f', '#b01f36', '#ee7550'][Math.floor(rnd(id + q + 20) * 4)], B); var v = 0.55 + rnd(id + q + 6) * 0.2; poly(c, 'rgba(70,5,25,.28)', B.map(function (p) { return [X * z + (p[0] - X * z) * v, y * z + (p[1] - y * z) * v]; }));
          }
        }
        // the court in the middle of town
        c.fillStyle = '#8f1128'; c.fillRect(-0.88, -0.6, 1.76, 1.2); c.fillStyle = '#ffcf8f'; c.fillRect(-0.76, -0.44, 1.52, 0.88); c.fillStyle = '#c8102e'; c.fillRect(-0.76, -0.15, 0.3, 0.3); c.fillRect(0.46, -0.15, 0.3, 0.3); c.strokeStyle = '#fff'; c.lineWidth = 0.018; c.strokeRect(-0.76, -0.44, 1.52, 0.88); c.beginPath(); c.moveTo(0, -0.44); c.lineTo(0, 0.44); [-1, 1].forEach(function (d) { c.moveTo(d * 0.76, -0.38); c.quadraticCurveTo(d * 0.12, 0, d * 0.76, 0.38); }); c.stroke(); dot(c, '#fff', 0, 0, 0.17); dot(c, '#c8102e', 0, 0, 0.152); c.restore();
        var low = c.createRadialGradient(-W * 0.3, m - H * 0.4, 0, 0, m, D * 1.05); low.addColorStop(0, 'rgba(255,190,110,.42)'); low.addColorStop(0.45, 'rgba(255,90,50,.08)'); low.addColorStop(1, 'rgba(38,2,24,.88)'); full(c, W, H, m, low);
        // clouds, flung past as you fall through them
        for (i = 0; i < 15; i++) { var a = i * 2.4 + 0.4, from = 0.5 + rnd(i) * 1.5, far = from * (1 + 0.12 * on(t, 0, tuck)) * Math.exp(on(t, tuck + 40 + i % 5 * 55, tuck + 420 + i % 5 * 70) * 2.6), r = (0.24 + rnd(i + 4) * 0.2) * s * far / from, cx = Math.cos(a) * far * W * 0.62, cy = m + Math.sin(a) * far * H * 0.62; if (Math.abs(cx) > W + r * 2.4 || Math.abs(cy - m) > H + r * 1.6) continue; [[-0.8, 0.1, 1.1], [0.1, -0.12, 1.5], [0.95, 0.12, 1.05]].forEach(function (p) { var w = r * p[2] * 1.7; c.globalAlpha = 0.8; c.drawImage(mist, cx + p[0] * r - w, cy + p[1] * r - w * 0.62, w * 2, w * 1.24); }); c.globalAlpha = 1; }
        if (rush) for (i = 0; i < 34; i++) { a = i * 2.4; u = (t / 210 + rnd(i)) % 1; r = D * (0.42 + 0.6 * u); c.globalAlpha = rush * (1 - u) * 0.85; limb(c, i % 3 ? '#fff' : '#ffd9a8', [[Math.cos(a) * r, m + Math.sin(a) * r], [Math.cos(a) * (r + 0.6), m + Math.sin(a) * (r + 0.6)]], 0.014 + rnd(i + 3) * 0.02); } c.globalAlpha = 1;
        // the hawk, its own shadow running under it on the roofs
        var open = t < snap ? 1 - ease(on(t, tuck, tuck + 150)) : out(on(t, snap, snap + 130)) * 1.06, up = on(t, snap + 60, cover), size = s * mix(0.98, 0.62, ease(on(t, tuck, snap))) * Math.exp(3.9 * Math.pow(up, 1.7)), u, beat = Math.sin(t / 95) * 0.07 * (1 - dive);
        function hawk(x, y, z, col) { c.save(); c.translate(x, y + m * 0.5 * (1 - dive)); c.rotate(0.22 * (1 - ease(on(t, tuck, tuck + 200))) + Math.sin(t / 38) * 0.03 * rush); c.scale(z, z); [-1, 1].forEach(function (d) { poly(c, col, WIDE.map(function (p, i) { var f = FOLD[i]; return [d * mix(f[0] * (i > 3 && i < 20 ? 0.78 : 1), p[0] * (1 + beat * (p[0] > 0.4 ? -1 : 0)), open) - (col === ink ? d * 0.012 : 0), mix(f[1], p[1] + beat * (p[0] > 0.8 ? 0.8 : 0), open)]; })); }); if (col === ink) { poly(c, '#ffb81c', [[-0.045, -0.98], [0.045, -0.98], [0.02, -1.07], [0, -1.13], [-0.02, -1.07]]); } c.restore(); }
        if (up < 0.4) hawk((0.55 - 0.5 * dive) * s, (0.62 - 0.56 * dive) * s, size * (0.5 + 0.45 * dive), 'rgba(50,4,20,.38)'); hawk(0, 0.05 * s, size, ink);
        if (up > 0.93) full(c, W, H, m, ink);
      } else {
        // its feathers slide apart
        var g = Math.pow(on(t, cover, land), 1.55) * (W + 1.6), wide = H * 2 / 8;
        [-1, 1].forEach(function (d) { for (i = -1; i <= 9; i++) { var fy = m - H + (i + 0.5) * wide, x1 = d * (g - 0.35 + Math.abs(i - 4) * 0.13 + g * 0.05 * i), P = [[d * (W + 3), fy - 0.9 - g * 0.1], [mix(x1, d * (W + 3), 0.4), fy - 0.28], [x1 + d * wide * 0.5, fy + 0.1]]; if (d * x1 > W + 1.4) continue; limb(c, '#6d0f22', P, wide * 1.28); limb(c, ink, P, wide * 1.2); limb(c, '#2a0810', P, 0.03); } });
        if (g < 0.02) full(c, W, H, m, ink);
      }
      wake(c, t, W, H, m);
    });
    k.shake(snap + 10); k.shake(snap + 100); k.shake(cover);
  }, { animal: ['falcon', 0.05], fx: function (o, at, L) { function T(ms) { return at(ms / 1780); } X.noise(o, T(0), 0.45, 0.25, 'bandpass', 500, 700, { a: 0.1 }); X.whoosh(o, T(340), 0.85, 0.9, 260, 3600); X.noise(o, T(420), 0.75, 0.5, 'highpass', 900, 4200, { a: 0.6 }); X.boom(o, T(1130), 0.6); X.flaps(o, T(1130), 2, 0.12, 0.7); X.whoosh(o, T(1390), 0.35, 0.7, 2400, 400); } });

  // a run over the Brooklyn Bridge at night, all in black and white: its towers and its net of cables rush past, and the logo is at the end
  add('BKN', 1540, function (k) {
    var land = 1540, GAP = 7;
    film(k, land + 60, function (c, t, W, H, m) {
      var p = t / land, z0 = GAP * 4.35 * (0.35 * p + 0.65 * p * p), f = Math.max(H, W) * 0.95, hy = m * 0.55, sway = Math.sin(p * 7) * 0.1 * (1 - p), i, j, s, z, a;
      function at(x, y, z) { var q = f / Math.max(0.12, z); return [(x + sway) * q, hy + y * q]; }
      function line(a, b, w, col) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      c.globalAlpha = on(t, 0, 120) * (1 - on(t, land - 40, land + 50));
      c.fillStyle = '#030304'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      // the city, far off
      for (i = 0; i < 46; i++) { var bw = W * 2 / 44, bh = (0.12 + rnd(i) * 0.5 + (i % 9 === 4 ? 0.35 : 0)) * (1 + p * 0.5), bx = -W + i * bw; c.fillStyle = '#1b1b20'; c.fillRect(bx, hy - bh, bw * 0.86, bh); c.fillStyle = 'rgba(255,255,255,.75)'; for (j = 0; j < 5; j++) if (rnd(i * 7 + j) > 0.45) c.fillRect(bx + rnd(i + j * 3) * bw * 0.6, hy - bh * (0.15 + 0.75 * rnd(i * 3 + j)), 0.022, 0.03); }
      // the deck: boards rushing under you
      for (i = 44; i > 0; i--) { z = i * 0.5 - z0 % 1; if (z < 0.25) continue; a = Math.min(1, 1.6 / z + 0.05); var l = at(-1.15, 1, z), r = at(1.15, 1, z), l2 = at(-1.15, 1, z + 0.36), r2 = at(1.15, 1, z + 0.36); c.fillStyle = 'rgba(' + (i % 2 ? '205,205,212,' : '150,150,158,') + a * 0.85 + ')'; c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(r[0], r[1]); c.lineTo(r2[0], r2[1]); c.lineTo(l2[0], l2[1]); c.fill(); }
      [-1.2, 1.2].forEach(function (x) { line(at(x, 0.62, 0.2), at(x, 0.62, 60), 0.02, '#fff'); });
      // towers and cables, the farthest first
      for (j = 5; j >= 0; j--) {
        var tz = (Math.floor(z0 / GAP) + 1 + j) * GAP - z0, q;
        [-1, 1].forEach(function (d) {
          var X0 = d * 1.75, was = null;
          for (i = 0; i <= 14; i++) { // the main cable hangs between two towers, with ropes down to the deck
            s = i / 14; z = tz - GAP * (1 - s); if (z < 0.16) { was = null; continue; }
            var cy = -2.9 + 3.1 * (1 - Math.pow(2 * s - 1, 2)), q = at(X0, cy, z), b = at(X0, 1, z), al = Math.min(1, 5 / z); if (was) line(was, q, Math.min(0.09, 0.16 / z + 0.012), 'rgba(255,255,255,' + al + ')'); was = q;
            line(q, b, Math.min(0.035, 0.05 / z + 0.004), 'rgba(255,255,255,' + al * 0.8 + ')');
            if (i > 6 && tz > 0.16) line(at(X0, -2.8, tz), b, Math.min(0.03, 0.04 / z + 0.003), 'rgba(255,255,255,' + al * 0.65 + ')'); // stays, fanning out of the tower: with the ropes they make the net
            if (i < 7 && tz - GAP > 0.16) line(at(X0, -2.8, tz - GAP), b, 0.012, 'rgba(255,255,255,' + al * 0.5 + ')');
          }
        });
        if (tz < 0.2) continue;
        // the tower, with its pointed arch cut out
        q = f / tz; c.save(); c.translate(sway * q, hy); c.scale(q, q);
        var wall = new Path2D(); wall.rect(-2.7, -4.1, 5.4, 6.4); wall.moveTo(-1.45, 2.4); wall.lineTo(-1.45, -1.3); wall.quadraticCurveTo(-1.4, -2.5, 0, -3.3); wall.quadraticCurveTo(1.4, -2.5, 1.45, -1.3); wall.lineTo(1.45, 2.4); wall.closePath();
        var v = Math.round(Math.min(1, 0.25 + 2.2 / (tz + 1)) * 120); c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 6) + ')'; c.fill(wall, 'evenodd');
        c.save(); c.clip(wall, 'evenodd'); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 0.035; c.beginPath(); for (i = 0; i < 20; i++) { s = -4.1 + i * 0.32; c.moveTo(-2.7, s); c.lineTo(2.7, s); for (var n = 0; n < 9; n++) { c.moveTo(-2.6 + n * 0.62 + i % 2 * 0.31, s); c.lineTo(-2.6 + n * 0.62 + i % 2 * 0.31, s + 0.32); } } c.stroke(); c.restore();
        c.strokeStyle = '#fff'; c.lineWidth = 0.06; c.stroke(new Path2D('M-2.7 1V-4.1H2.7V1M-1.45 1V-1.3Q-1.4 -2.5 0 -3.3Q1.4 -2.5 1.45 -1.3V1')); c.fillStyle = '#fff'; c.fillRect(-2.85, -4.25, 5.7, 0.2); c.restore();
      }
      // the end of the bridge is one white light
      p = on(t, 1180, land); if (p > 0) { a = Math.pow(p, 3) * Math.max(W, H) * 1.8 + 0.05; var g = c.createRadialGradient(0, hy * (1 - p), 0, 0, hy * (1 - p), a); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    }, { under: true });
    [540, 890, 1170, 1390].forEach(k.shake); k.shake(land); k.ring(land, 14);
    k.logo([[0, 0, 0.05, 0, 0], [0, 0, 0.1, 0, 1, 0.1], [0, 0, 1.4, 0, 1, 0.6], [0, 0, 0.93, 0, 1, 0.82], [0, 0]], 440, land - 260);
    burst(k, 22, function (i) { return spark(k, i % 2 ? '#fff' : '#8a8a92', 34); }, 2.8, 650, land);
  }, { hit: X.kick, lead: 1.4, fx: function (o, at, L) { X.noise(o, at(0), L, 0.35, 'bandpass', 300, 1800, { a: L * 0.8 }); [540, 890, 1170, 1390].forEach(function (t, i) { X.whoosh(o, at((t - 110) / 1540), 0.26, 0.8, 2600, 260, [i % 2 ? 0.5 : -0.5, 0]); }); times(26, function (i, t) { X.noise(o, at(Math.sqrt(t) * 0.95), 0.03, 0.3, 'bandpass', 700 + i % 2 * 200); }); X.crash(o, at(0.97), 0.5); } });

  // jackpot: three slot machine reels fill the screen, spin, and stop on the logo one by one, and the coins pour out
  add('BOS', 1560, function (k) {
    var land = 1560, sym = img('slot'), coin = img('coin'), stop = [560, 1180, 850], from = [15, 31, 22];
    film(k, land + 40, function (c, t, W, H, m) {
      var cw = Math.min(2.3, W * 2 / 3), step = cw * 1.02, x0 = -cw * 1.5, win = on(t, 1180, 1200), i, j, g;
      c.globalAlpha = on(t, 0, 90) * (1 - on(t, land - 50, land + 30));
      c.fillStyle = '#04150c'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      for (i = 0; i < 3; i++) {
        // where the reel is, in symbols: fast, then a hard stop with a little bounce
        var p = on(t, 0, stop[i]), left = from[i] * (1 - p) * (1 - p * 0.35), bump = t > stop[i] ? Math.sin(on(t, stop[i], stop[i] + 170) * 9) * 0.13 * (1 - on(t, stop[i], stop[i] + 170)) : 0, off = left + bump, fast = Math.min(1, (left - 1) / 6), x = x0 + i * cw;
        c.fillStyle = win && Math.floor(t / 60) % 2 ? '#fffbe2' : '#f3ecd6'; c.fillRect(x + 0.03, m - H - 0.2, cw - 0.06, H * 2 + 0.4);
        c.save(); c.beginPath(); c.rect(x + 0.03, m - H - 0.2, cw - 0.06, H * 2 + 0.4); c.clip();
        for (j = -4; j <= 4; j++) {
          var n = Math.floor(off) - j, y = (j + off % 1) * step, s = cw * 0.76;
          if (off < 0) y = (j + off) * step, n = -j;
          if (n === 0) { if (k.mark.naturalWidth) c.drawImage(k.mark, x + cw / 2 - s / 2, y - s / 2, s, s); continue; }
          g = ((n * 7 + i * 3) % 5 + 5) % 5;
          for (var b = fast > 0 ? 2 : 0; b >= 0; b--) { if (g === 4) put(c, coin, 6, 0, x + cw / 2, y - b * 0.2 * fast, s, 0, b ? 0.3 : 1 - 0.45 * Math.max(0, fast)); else put(c, sym, 4, g, x + cw / 2, y - b * 0.2 * fast, s, 0, b ? 0.3 : 1 - 0.45 * Math.max(0, fast)); }
        }
        c.restore();
        // the reel is round, so it darkens at the edges
        g = c.createLinearGradient(x, 0, x + cw, 0); g.addColorStop(0, 'rgba(30,20,0,.45)'); g.addColorStop(0.14, 'rgba(30,20,0,0)'); g.addColorStop(0.86, 'rgba(30,20,0,0)'); g.addColorStop(1, 'rgba(30,20,0,.45)'); c.fillStyle = g; c.fillRect(x, m - H - 0.2, cw, H * 2 + 0.4);
      }
      g = c.createLinearGradient(0, -step * 1.7, 0, step * 1.7); g.addColorStop(0, 'rgba(2,20,10,.93)'); g.addColorStop(0.27, 'rgba(2,20,10,.35)'); g.addColorStop(0.36, 'rgba(0,0,0,0)'); g.addColorStop(0.64, 'rgba(0,0,0,0)'); g.addColorStop(0.73, 'rgba(2,20,10,.35)'); g.addColorStop(1, 'rgba(2,20,10,.93)'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      // gold rails, and lights that chase along them
      [-1, 1].forEach(function (s) {
        var y = s * step * 0.62; g = c.createLinearGradient(0, y - 0.1, 0, y + 0.1); g.addColorStop(0, '#7a5310'); g.addColorStop(0.4, '#ffe9a0'); g.addColorStop(1, '#8a5c10'); c.fillStyle = g; c.fillRect(-W, y - 0.09, W * 2, 0.18);
        for (var x = -Math.ceil(W / 0.26); x <= W / 0.26; x++) { var lit = win ? Math.floor(t / 70) % 2 === 0 : (x + Math.floor(t / 45)) % 3 === 0; c.fillStyle = lit ? '#fff' : '#b8862a'; c.beginPath(); c.arc(x * 0.26, y, lit ? 0.06 : 0.045, 0, 7); c.fill(); }
      });
      for (i = 0; i < 4; i++) { x = x0 + i * cw; g = c.createLinearGradient(x - 0.06, 0, x + 0.06, 0); g.addColorStop(0, '#7a5310'); g.addColorStop(0.5, '#ffe9a0'); g.addColorStop(1, '#7a5310'); c.fillStyle = g; c.fillRect(x - 0.05, m - H - 0.2, 0.1, H * 2 + 0.4); }
      stop.forEach(function (s, i) { var a = 1 - on(t, s, s + 190); if (t > s && a > 0) { c.fillStyle = 'rgba(255,240,170,' + a * 0.7 + ')'; c.fillRect(x0 + i * cw, -step * 0.55, cw, step * 1.1); } });
    }, { under: true });
    stop.concat([1290, 1400, 1500]).forEach(k.shake);
    // every coin in the machine
    film(k, land + 180, function (c, t, W, H, m) {
      for (var i = 0; i < 96; i++) {
        var born = 1190 + rnd(i) * 330, u = (t - born) / 1000; if (u < 0) continue;
        var side = i % 3, vx = (rnd(i + 50) - 0.5) * W * 3.2, s = 0.36 + rnd(i + 9) * 0.5, near = i % 8 === 0 ? 2.1 : 1, x, y;
        if (side < 2) { x = vx * u * 1.1; y = m + H + 0.4 - (8.4 + rnd(i + 20) * 5.5) * (H / 2.6) * u + 13 * (H / 2.6) * u * u; } else { x = (rnd(i + 70) - 0.5) * W * 2; y = m - H - 0.5 + 3 * u + 12 * u * u; }
        put(c, coin, 6, (i + t / 38) % 6, x, y, s * near, rnd(i) * 6 + u * 4, 1 - on(t, land + 20, land + 170));
      }
    }, { under: true });
    k.flash(1190); k.flash(land - 110); k.shake(land); k.ring(land, 14);
    k.logo([[0, 0, 0.9, 0, 0], [0, 0, 0.95, 0, 1, 0.05], [0, 0, 1.45, 0, 1, 0.55], [0, 0, 0.94, 0, 1, 0.8], [0, 0]], 400, land - 210);
  }, { hit: X.ping, fx: function (o, at, L) { times(30, function (i, t) { X.noise(o, at(t * 0.72), 0.02, 0.42, 'bandpass', 1500 + i % 2 * 500); }); [560, 850, 1180].forEach(function (s, i) { X.kick(o, at(s / 1560), 0.9); X.clang(o, at(s / 1560), 0.4, 420 + i * 90); X.bell(o, at(s / 1560), 0.5, [523, 659, 1047][i]); }); times(9, function (i) { X.bell(o, at(0.77 + i * 0.026), 0.3, i % 2 ? 1568 : 1319); }); X.sparkle(o, at(0.78), 30, 0.9, 0.7); times(16, function (i) { X.ping(o, at(0.8) + i * 0.045, 0.35); }); } });

  // hundreds of hornets pour in from every side and build one giant hornet, then the whole swarm rushes into the camera
  add('CHA', 1720, function (k) {
    var land = 1720, go = 1090, bugs = [], face = document.createElement('canvas'), f = face.getContext('2d');
    // one hornet from the front, for when they come at you
    face.width = 360; face.height = 260; f.translate(180, 120);
    [-1, 1].forEach(function (d) { f.save(); f.scale(d, 1); f.fillStyle = 'rgba(200,250,255,.6)'; f.strokeStyle = 'rgba(255,255,255,.8)'; f.lineWidth = 3; [[-0.35, 128, 34], [0.25, 96, 26]].forEach(function (w) { f.save(); f.translate(30, 0); f.rotate(w[0]); f.beginPath(); f.ellipse(w[1] / 2 + 8, 0, w[1] / 2 + 14, w[2] / 2 + 6, 0, 0, 7); f.fill(); f.stroke(); f.restore(); }); f.restore(); });
    [['#ffc62e', 96, 34], ['#12081f', 76, 42], ['#ffc62e', 56, 46]].forEach(function (p) { f.fillStyle = p[0]; f.beginPath(); f.ellipse(0, p[1] - 10, p[2] * 0.86, 36, 0, 0, 7); f.fill(); });
    f.fillStyle = '#12081f'; f.beginPath(); f.ellipse(0, 10, 50, 46, 0, 0, 7); f.fill(); f.fillStyle = '#ffc62e'; f.beginPath(); f.moveTo(-40, -8); f.quadraticCurveTo(0, -50, 40, -8); f.lineTo(16, 44); f.quadraticCurveTo(0, 56, -16, 44); f.fill();
    [-1, 1].forEach(function (d) { f.save(); f.scale(d, 1); f.fillStyle = '#12081f'; f.beginPath(); f.moveTo(5, 8); f.lineTo(46, -26); f.quadraticCurveTo(54, 14, 22, 28); f.fill(); f.fillStyle = '#5ff3ff'; f.beginPath(); f.moveTo(14, 8); f.lineTo(41, -14); f.quadraticCurveTo(43, 10, 23, 20); f.fill(); f.strokeStyle = '#12081f'; f.lineWidth = 7; f.lineCap = 'round'; f.beginPath(); f.moveTo(12, -30); f.quadraticCurveTo(22, -70, 52, -78); f.stroke(); f.lineWidth = 8; f.beginPath(); f.moveTo(4, 38); f.lineTo(13, 54); f.lineTo(3, 60); f.stroke(); f.restore(); });
    // the giant one from above, stinger down: [middle x, y, half width, half height, turn, how many, color]
    [[0, -1.32, 0.36, 0.28, 0, 24, 1], [0, -0.72, 0.44, 0.4, 0, 34, 2], [0, 0.5, 0.5, 0.98, 0, 88, 3], [0, 1.72, 0.05, 0.34, 0, 9, 2]].forEach(function (b) { for (var i = 0; i < b[5]; i++) { var r = Math.sqrt((i + 0.5) / b[5]), a = i * 2.4; bugs.push([b[0] + Math.cos(a) * r * b[2], b[1] + Math.sin(a) * r * b[3], b[6], 0]); } });
    [-1, 1].forEach(function (d) {
      for (var i = 0; i < 74; i++) { var big = i < 48, n = big ? 48 : 26, r = Math.sqrt((big ? i + 0.5 : i - 47.5) / n), a = i * 2.4, x = 1 + Math.cos(a) * r, y = Math.sin(a) * r * 0.3, q = big ? -0.42 : 0.35, l = big ? 0.98 : 0.68; bugs.push([d * (0.32 + (x * Math.cos(q) - y * Math.sin(q)) * l), -0.62 + (big ? 0 : 0.35) + (x * Math.sin(q) + y * Math.cos(q)) * l, 0, d]); }
      for (i = 0; i < 27; i++) { var g = i / 9 | 0, u = i % 9 / 8; bugs.push([d * (0.4 + Math.min(u, 0.5) * 1.1 + Math.max(0, u - 0.5) * 0.3), -0.75 + g * 0.3 + (g - 1) * u * 0.7 + Math.max(0, u - 0.5) * 0.7, 2, 0]); }
      for (i = 0; i < 6; i++) bugs.push([d * (0.12 + i * 0.07), -1.55 - i * 0.1 + i * i * 0.006, 2, 0]);
    });
    film(k, land + 60, function (c, t, W, H, m) {
      var fit = Math.min(1.05, W / 2.05, H / 2.3), zoom = fit * (1 - 0.14 * Math.sin(on(t, 960, 1160) * 3.14)), up = out(on(t, 0, 500)), i;
      var g = c.createRadialGradient(0, m, 0, 0, m, Math.max(W, H) * 1.25); g.addColorStop(0, 'rgba(0,150,165,' + up + ')'); g.addColorStop(0.5, 'rgba(40,24,110,' + up + ')'); g.addColorStop(1, 'rgba(10,5,40,' + up + ')'); c.globalAlpha = 1 - on(t, land - 20, land + 60); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      // honeycomb behind them, lighting up in a wave
      c.lineWidth = 0.035; var R = 0.62;
      for (var gx = -Math.ceil(W / (R * 1.5)); gx <= W / (R * 1.5) + 1; gx++) for (var gy = -Math.ceil(H / (R * 1.732)) - 1; gy <= H / (R * 1.732) + 1; gy++) { var hx = gx * R * 1.5, hy = m + (gy + (gx & 1) / 2) * R * 1.732, wave = Math.max(0, Math.sin(Math.hypot(hx, hy - m) * 1.1 - t / 95)); c.strokeStyle = 'rgba(120,235,235,' + (0.1 + wave * 0.4) * up + ')'; c.beginPath(); for (i = 0; i < 6; i++) c[i ? 'lineTo' : 'moveTo'](hx + Math.cos(i * 1.0472) * R * 0.94, hy + Math.sin(i * 1.0472) * R * 0.94); c.closePath(); c.stroke(); }
      var flap = Math.cos(t / 16) * on(t, 850, 950);
      c.save(); c.translate(0, m * 0.35); c.scale(zoom, zoom); var rush = [];
      bugs.forEach(function (b, i) {
        var a = rnd(i) * 6.283, far = (Math.hypot(W, H) + 0.6) / fit, p = on(t, rnd(i + 400) * 330 - 170, 600 + rnd(i + 800) * 290), e = p * p * (3 - 2 * p), swirl = Math.sin(e * 3.14) * (i % 2 ? 1.5 : -1.5);
        var tx = b[3] ? b[3] * (0.32 + (Math.abs(b[0]) - 0.32) * (0.88 + 0.12 * flap)) : b[0], ty = b[1] + (b[3] ? (Math.abs(b[0]) - 0.32) * 0.16 * flap : 0), x = Math.cos(a) * far * (1 - e) + tx * e - Math.sin(a) * swirl, y = Math.sin(a) * far * (1 - e) + ty * e + Math.cos(a) * swirl;
        x += Math.sin(t / 21 + i) * 0.018; y += Math.cos(t / 18 + i * 2) * 0.018;
        var col = b[2] === 0 ? '#b9fbff' : b[2] === 1 ? '#ffc62e' : b[2] === 2 ? '#12081f' : Math.floor((b[1] + 0.5) / 0.28) % 2 ? '#12081f' : '#ffc62e', turn = p < 1 ? a + (i % 2 ? -0.7 : 0.7) * (1 - 2 * e) - 1.57 : b[3] ? b[3] * 1.3 : 0;
        // its turn to leave the big one and come at you
        var q = (t - go - rnd(i + 60) * 330) / 300; if (q > 0) { if (q < 1) rush.push([q, x, y, i]); return; }
        c.save(); c.translate(x, y); c.rotate(turn);
        c.fillStyle = b[2] ? 'rgba(210,250,255,.55)' : 'rgba(210,250,255,.4)'; c.beginPath(); c.ellipse(-0.07, -0.01, 0.065, 0.03, 0.5, 0, 7); c.ellipse(0.07, -0.01, 0.065, 0.03, -0.5, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 0.05, 0.088, 0, 0, 7); c.fill(); if (p < 1) { c.fillStyle = '#12081f'; c.fillRect(-0.05, -0.015, 0.1, 0.03); }
        c.restore();
      });
      c.restore();
      rush.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) {
        var q = r[0], i = r[3], near = 1 / (1.04 - q), a = rnd(i + 7) * 6.283, x = (r[1] * zoom + Math.cos(a) * q * 0.35) * (0.5 + near * 0.5), y = m * 0.35 + (r[2] * zoom + Math.sin(a) * q * 0.35) * (0.5 + near * 0.5), s = fit * (0.16 + 0.3 * (near - 0.96));
        if (Math.abs(x) - s / 2 > W || Math.abs(y - m) - s / 2 > H) return;
        c.globalAlpha = 1 - on(t, land - 20, land + 60); c.save(); c.translate(x, y); c.rotate(Math.sin(t / 45 + i) * 0.25); c.scale(1, 1 + 0.08 * Math.sin(t / 6 + i)); c.drawImage(face, -s / 2, -s * 0.36, s, s * 0.72); c.restore();
      });
      // the last ones are so close that they are only a dark blur
      var shut = on(t, land - 140, land - 40); if (shut) { c.globalAlpha = shut * (1 - on(t, land - 20, land + 60)); c.fillStyle = '#12081f'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    }, { under: true });
    k.shake(910); [1150, 1240, 1320, 1400, 1480, 1560].forEach(k.shake); k.shake(land); k.flash(land - 130); k.ring(land, 14);
    k.logo([[0, 0, 2.4, 0, 0], [0, 0, 2, 0, 1, 0.25], [0, 0, 0.88, 0, 1, 0.65], [0, 0]], 380, land - 100, 'ease-in');
    burst(k, 24, function (i) { return spark(k, i % 2 ? '#00b7c3' : '#ffc62e', 28); }, 2.8, 700, land);
  }, { hit: X.boom, lead: 1.3, fx: function (o, at, L) { [0, 7, 12].forEach(function (n, i) { X.note(o, at(0), 148 * Math.pow(2, n / 12), L * 0.98, 0.16, { type: 'sawtooth', a: L * 0.5, to: 205 * Math.pow(2, n / 12), vib: [27 + i * 4, 0.07], lp: [900, 2600] }); }); times(10, function (i, t) { X.note(o, at(t * 0.5), 260 + i % 4 * 45, 0.24, 0.1, { type: 'sawtooth', a: 0.08, to: 190, vib: [30, 0.06], lp: [1800, 900], pan: i % 2 ? 0.8 : -0.8 }); }); times(12, function (i, t) { X.note(o, at(0.64 + t * 0.26), 210 + i % 5 * 40, 0.3, 0.16, { type: 'sawtooth', a: 0.12, to: 420 + i % 4 * 70, vib: [34, 0.08], lp: [700, 4200], pan: [0, i % 2 ? 0.9 : -0.9] }); }); X.whoosh(o, at(0.66), L * 0.32, 0.9, 300, 4600); } });

  // two herds of black bulls charge from both sides of a red screen, and the two leaders smash into each other
  add('CHI', 1450, function (k) {
    var land = 1450, clash = 1130, bull = img('bull'), puff = img('powder');
    if (!bull.black) bull.decode().then(function () { bull.black = flat(bull); }, function () {});
    film(k, land + 60, function (c, t, W, H, m) {
      var up = out(on(t, 0, 160)), i, r, g = c.createLinearGradient(0, m - H, 0, m + H); g.addColorStop(0, '#5a0315'); g.addColorStop(0.55, '#e0143f'); g.addColorStop(0.75, '#ff4a4a'); g.addColorStop(1, '#8a0a20');
      c.globalAlpha = up * (1 - on(t, land - 40, land + 60)); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      var hit = on(t, clash, clash + 120), jolt = t > clash ? Math.sin(t / 9) * 0.09 * (1 - on(t, clash, clash + 260)) : 0; c.translate(jolt, jolt * 0.6);
      // rows of them, the farthest first
      for (r = 0; r < 6; r++) {
        var lead = r === 5, deep = Math.min(1, r / 4), size = Math.min(W * 1.5, 3.4) * (lead ? 1.5 : 0.36 + deep * 0.5), ground = lead ? m * 0.5 + size * 0.36 : m + H * (-0.42 + deep * 1.2), n = lead ? 1 : 5, run = lead ? Math.pow(on(t, 520, clash), 1.6) : Math.pow(on(t, 0, clash), 1.05);
        if (lead && !run) continue;
        [-1, 1].forEach(function (d) {
          for (i = 0; i < n; i++) {
            var gap = size * (0.62 + rnd(r * 9 + i) * 0.25), edge = W + size * (lead ? 0.6 : 0.25 + r % 2 * 0.2), x = d * (edge + i * gap - (edge - size * (lead ? 0.42 : 0.36)) * run), f = (t / 62 + i * 2.3 + r + (d > 0 ? 0 : 3)) % 6, y = ground - size * 0.33 - Math.abs(Math.sin(t / 60 + i + r)) * size * 0.05;
            if (Math.abs(x) > W + size * 0.7) continue;
            x += d * out(hit) * size * 0.16;
            put(c, puff, 2, i % 2, x + d * size * 0.45, ground - size * 0.05, size * 0.6, i + t / 500, lead ? 0.6 : 0.35);
            c.save(); c.translate(x, y); c.scale(d > 0 ? 1 : -1, 1); if (hit && i === 0) c.rotate(Math.sin(hit * 3.14) * 0.18);
            var bw = size, bh = size * 440 / 640; if (bull.black) c.drawImage(bull.black, Math.floor(f) * bull.black.width / 6, 0, bull.black.width / 6, bull.black.height, -bw / 2, -bh / 2, bw, bh);
            c.fillStyle = '#ff2a1a'; c.beginPath(); c.arc(-bw * 0.226, 0, bw * 0.012, 0, 7); c.fill(); c.fillStyle = 'rgba(255,60,30,.35)'; c.beginPath(); c.arc(-bw * 0.226, 0, bw * 0.035, 0, 7); c.fill(); c.restore();
          }
        });
        c.fillStyle = 'rgba(224,20,63,.12)'; c.fillRect(-W - 1, m - H - 1, W * 2 + 2, H * 2 + 2); // dust in the air, so far rows are paler
      }
      // the clash cracks the whole screen
      if (hit) for (i = 0; i < 13; i++) {
        var a = i * 0.483 + rnd(i) * 0.3, x0 = 0, y0 = 0, len = Math.hypot(W, H) * 1.4 * out(on(t, clash, clash + 110)); c.strokeStyle = '#fff'; c.lineWidth = 0.02 + 0.06 * rnd(i + 3) * on(t, clash, land); c.beginPath(); c.moveTo(x0, y0);
        for (r = 1; r <= 7; r++) { var s = len * r / 7, wob = (rnd(i * 11 + r) - 0.5) * 0.45; c.lineTo(Math.cos(a + wob / (r * 0.6)) * s, Math.sin(a + wob / (r * 0.6)) * s); } c.stroke();
      }
      if (hit) { g = c.createRadialGradient(0, 0, 0, 0, 0, 0.4 + out(hit) * 2.4); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,220,170,.8)'); g.addColorStop(1, 'rgba(255,120,60,0)'); c.globalAlpha *= 1 - on(t, clash + 60, land); c.fillStyle = g; c.fillRect(-W, m - H, W * 2, H * 2); }
    }, { under: true });
    [260, 420, 560, 690, 810, 920, 1020].forEach(k.shake); k.shake(clash); k.shake(clash + 90); k.flash(clash - 60); k.shake(land); k.ring(land, 14);
    k.logo([[0, 0, 0.1, 0, 0], [0, 0, 0.3, 0, 1, 0.1], [0, 0, 1.6, 0, 1, 0.5], [0, 0, 0.92, 0, 1, 0.8], [0, 0]], 360, clash + 40);
    burst(k, 26, function (i) { var s = 20 + i % 4 * 12; return k.box(s, s * 1.3, 'clip-path:polygon(10% 0,100% 30%,70% 100%,0 60%);background:' + ['#ce1141', '#000', '#fff'][i % 3]); }, 2.9, 700, clash + 60);
  }, { hit: X.hoof, animal: ['buffalo', 0.05], fx: function (o, at, L) { X.gallop(o, at(0), at(0.76), 0.055, 0.7); X.gallop(o, at(0.1), at(0.77), 0.071, 0.7); X.rumble(o, at(0), L * 0.8, 0.8); X.blast(o, at(0.779), 0.9); X.clang(o, at(0.78), 0.5, 180); X.glass(o, at(0.79), 0.6); } });

  // a cavalier's rapier carves a burning C into the dark, then thrusts, and the C is the logo
  add('CLE', 1300, function (k) {
    var R = 1.15, from = -0.72, sweep = -4.85, begin = 230, cut = 620, n = 26, path = [], gold = '#ffbf3d';
    glow(k, 'rgba(134,0,56,.8)', 1200, [[0, 0, 0.4, 0, 0], [0, 0, 1, 0, 1, 0.6], [0, 0, 1.5, 0, 0]], 1350, 0);
    function pt(t) { var a = from + sweep * t; return [Math.cos(a) * R * 1.12, Math.sin(a) * R * 0.95, a]; }
    times(n, function (i, t) {
      var p = pt(t), at = begin + cut * t, ms = 1330 - at;
      k.near(k.box(px(k, 0.34), 17 + 15 * Math.sin(t * 3.14), 'border-radius:50%;background:linear-gradient(#ffe9a8,#fff 50%,' + gold + ');box-shadow:0 0 20px 5px #d1364f'), 0, [[p[0], p[1], 0.4, p[2] * 57.3 + 90, 0], [p[0], p[1], 1.25, p[2] * 57.3 + 90, 1, 30 / ms], [p[0], p[1], 1, p[2] * 57.3 + 90, 1, 0.86], [p[0] * 0.35, p[1] * 0.35, 0.5, p[2] * 57.3 + 90, 0]], ms, at);
      if (i % 2) times(2, function (j) { var b = p[2] - 1.2 + j * 0.8; k.near(spark(k, gold, 18), 0, [[p[0], p[1], 1, b * 57.3 + 90], [p[0] + Math.cos(b) * 0.8, p[1] + Math.sin(b) * 0.8 + 0.3, 0.3, b * 57.3 + 90, 0]], 300, at, { ease: OUT, gone: true }); });
    });
    // the blade hangs off its tip, so the tip is what the frames move
    var tip = k.box(0, 0, ''), w = px(k, 3.6), h = w * 260 / 1100; tip.appendChild(k.pic('rapier', w, h)).style.cssText += ';position:absolute;margin:' + -h * k.zoom / 2 + 'px 0 0 0';
    path.push([3.4, -3, 1, -50, 0], [2.2, -1.9, 1, -80, 1, 0.09], [pt(0)[0], pt(0)[1], 1, -48, 1, begin / 1300]);
    times(12, function (i, t) { if (i) { var p = pt(t); path.push([p[0], p[1], 1, -48 + 72 * t, 1, (begin + cut * t) / 1300]); } });
    path.push([1.5, 0.75, 1, 14, 1, 0.8], [1.7, 0.4, 1, 8, 1, 0.88], [0, 0, 1.1, 8, 1, 0.985], [0, 0, 1.1, 8, 0]);
    k.near(tip, 0, path, 1300, 0, { ease: 'linear' });
    k.flash(1170); k.shake(1300); k.shake(1390); k.ring(1300, 12);
    burst(k, 22, function () { return spark(k, gold, 34); }, 2.7, 560, 1290, { drop: 0.2 });
    k.logo([[0, 0, 1.8, 0, 0], [0, 0, 1.6, 0, 1, 0.15], [0, 0, 0.9, 0, 1, 0.6], [0, 0]], 380, 1270);
  }, { lead: 3.6, hit: function () {}, fx: function (o, at, L) { X.clang(o, at(0.02), 0.25, 1900); X.slash(o, at(0.12), 0.5, 0.6); X.noise(o, at(0.18), L * 0.48, 0.6, 'bandpass', 2400, 5200, { q: 2.5, a: 0.1, pan: [0.5, -0.4] }); X.sizzle(o, at(0.2), L * 0.6, 0.25); X.slash(o, at(0.86), 0.9, 0.3); X.clang(o, at(1), 0.8, 1500); } });

  // steel horseshoes fly in from every side, ring together into a wheel, and the wheel spins up and closes on the logo
  add('DAL', 1520, function (k) {
    var land = 1520, shoe = img('shoe'), N = 12, M = 7, came = [];
    times(N + M, function (i) { came.push(200 + i * 37); });
    film(k, land + 40, function (c, t, W, H, m) {
      var big = Math.min(2.35, W * 1.12), up = out(on(t, 0, 300)), spin = Math.pow(on(t, 620, land), 1.9) * 9, shut = Math.pow(on(t, 1290, land - 20), 2), g = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(W, H) * 1.3), i;
      g.addColorStop(0, 'rgba(0,83,170,' + up + ')'); g.addColorStop(0.45, 'rgba(0,30,80,' + up + ')'); g.addColorStop(1, 'rgba(0,6,20,' + up + ')'); c.globalAlpha = 1 - on(t, land - 40, land + 40); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      for (i = 0; i < 40; i++) { var a = rnd(i) * 6.283, r = (rnd(i + 60) + t / 700 * (0.5 + rnd(i))) % 1 * Math.hypot(W, H); c.strokeStyle = 'rgba(160,210,255,.35)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + 0.3 + spin * 0.12), Math.sin(a) * (r + 0.3 + spin * 0.12)); c.stroke(); }
      came.forEach(function (T, i) {
        var inner = i >= N, n = inner ? M : N, j = inner ? i - N : i * 5 % N, a = j / n * 6.283 + (inner ? 0.3 : 0), R = (inner ? 0.48 : 1) * big * (1 - shut * 0.75), turn = inner ? -spin * 1.3 : spin, s = big * (inner ? 0.56 : 0.72) * (1 - shut * 0.4);
        var p = on(t, T - 200, T), from = Math.hypot(W, H) + 1.2, q; if (!p) return;
        for (var gh = p < 1 ? 3 : 0; gh >= 0; gh--) {
          q = Math.max(0, p - gh * 0.09); var rr = from + (R - from) * q, sp = (1 - q) * (i % 2 ? 9 : -9), kick = p === 1 ? Math.sin(on(t, T, T + 160) * 9) * 0.12 * (1 - on(t, T, T + 160)) : 0, x = Math.cos(a + turn) * (rr + kick), y = Math.sin(a + turn) * (rr + kick);
          put(c, shoe, 2, inner ? 0 : i % 2, x, y, s, a + turn + 1.5708 + sp, gh ? 0.18 : 1);
        }
        q = on(t, T, T + 170); if (q > 0 && q < 1) for (gh = 0; gh < 7; gh++) { var b = a + (gh - 3) * 0.5 + 3.14; c.strokeStyle = 'rgba(255,240,190,' + (1 - q) + ')'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(Math.cos(a) * R + Math.cos(b) * q * 0.5, Math.sin(a) * R + Math.sin(b) * q * 0.5); c.lineTo(Math.cos(a) * R + Math.cos(b) * (q * 0.5 + 0.2), Math.sin(a) * R + Math.sin(b) * (q * 0.5 + 0.2)); c.stroke(); }
      });
      if (shut) { g = c.createRadialGradient(0, 0, 0, 0, 0, 0.2 + shut * big); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(190,225,255,.9)'); g.addColorStop(1, 'rgba(90,170,255,0)'); c.fillStyle = g; c.globalAlpha *= shut; c.fillRect(-W, m - H, W * 2, H * 2); }
    }, { under: true });
    came.forEach(function (T, i) { if (i % 4 === 0) k.shake(T); }); k.flash(land - 130); k.shake(land); k.ring(land, 14);
    k.logo([[0, 0, 0.1, -540, 0], [0, 0, 0.35, -300, 1, 0.2], [0, 0, 1.4, 12, 1, 0.62], [0, 0, 0.94, 0, 1, 0.82], [0, 0]], 440, land - 220);
    burst(k, 12, function (i) { var s = 80 + i % 3 * 30; return k.sprite('shoe', 2, s, s, 0, '', i % 2); }, 3.1, 720, land - 30);
  }, { hit: X.crash, fx: function (o, at, L) { times(19, function (i) { var p = (200 + i * 37) / 1520; X.whoosh(o, at(p - 0.1), 0.17, 0.2, 900, 2600, [i % 2 ? 0.8 : -0.8, 0]); X.clang(o, at(p), 0.34, 640 + i * 7 % 5 * 130 + i * 14); }); X.whoosh(o, at(0.62), L * 0.36, 0.8, 200, 4600); times(14, function (i, t) { X.ping(o, at(0.62 + Math.sqrt(t) * 0.34), 0.2); }); } });

  // two golden pickaxes take turns on a mountain full of gold; the last blow, both at once, blows it to pieces, and in the light the pickaxes swing into a cross and become the ones in the logo
  add('DEN', 1640, function (k) {
    var land = 1640, hits = [380, 660, 1040], blow = 1040, cross = 1500, R = 0.4583 * k.size / k.unit, bake, map;
    reveal(k, blow, land + 60, '#fff,#fff3c4 30%,#fec524 72%,#f09a1a', 1, 30, { at: cross, fade: true });
    // cracks in the mountain, each from a point to a point, in units of its height below the peak, and the blow that opens it
    var cracks = [[0, 0, -0.03, 0.2, 1], [-0.03, 0.2, 0.05, 0.36, 1], [-0.03, 0.2, -0.13, 0.31, 1], [0.05, 0.36, -0.02, 0.55, 2], [0.05, 0.36, 0.17, 0.47, 2], [-0.13, 0.31, -0.2, 0.47, 2], [-0.02, 0.55, 0.05, 0.75, 2], [0.17, 0.47, 0.22, 0.66, 2], [-0.2, 0.47, -0.16, 0.66, 2], [-0.2, 0.47, -0.34, 0.6, 2], [-0.02, 0.55, -0.12, 0.78, 2]];
    // a pickaxe, its handle's foot at 0, 0 and its head 2.06 up
    function pick(c, a) {
      var d = 'M-.88 -1.56C-.74 -1.98 -.38 -2.24 0 -2.24C.38 -2.24 .74 -1.98 .88 -1.56C.64 -1.82 .32 -1.92 0 -1.92C-.32 -1.92 -.64 -1.82 -.88 -1.56Z', ink = '#0b1730'; c.globalAlpha *= a; c.lineJoin = 'round';
      poly(c, ink, [[-0.17, 0.16], [0.17, 0.16], [0.11, -0.1], [0.11, -1.95], [-0.11, -1.95], [-0.11, -0.1]]); poly(c, '#fec524', [[-0.12, 0.11], [0.12, 0.11], [0.065, -0.12], [0.065, -1.95], [-0.065, -1.95], [-0.065, -0.12]]); poly(c, '#d98a10', [[0.12, 0.11], [0.065, -0.12], [0.065, -1.95], [0.02, -1.95], [0.02, 0.11]]);
      path(c, '#fec524', d); c.strokeStyle = ink; c.lineWidth = 0.09; c.stroke(PATHS[d]); path(c, '#fec524', d); path(c, '#fff0b0', 'M-.8 -1.7C-.64 -2 -.34 -2.18 0 -2.18C.3 -2.18 .52 -2.08 .68 -1.94C.46 -2.06 .24 -2.1 0 -2.1C-.34 -2.1 -.6 -1.96 -.8 -1.7Z');
      poly(c, ink, [[-0.2, -2.3], [0.2, -2.3], [0.2, -1.78], [-0.2, -1.78]]); poly(c, '#fec524', [[-0.15, -2.25], [0.15, -2.25], [0.15, -1.83], [-0.15, -1.83]]); poly(c, '#d98a10', [[0.04, -2.25], [0.15, -2.25], [0.15, -1.83], [0.04, -1.83]]);
    }
    film(k, land + 60, function (c, t, W, H, m) {
      var i, j, a, u, x, y, s = Math.min(1.15, W / 1.9), top = -0.5 * s, low = m + H + 0.6, n = hits.filter(function (h) { return t >= h; }).length, last = n ? hits[n - 1] : -999, jolt = Math.max(0, 1 - (t - last) / 200), charge = ease(on(t, hits[1] + 60, blow)), D = Math.hypot(W, H) + 0.5;
      function world() {
        sky(c, W, H, m, ['#0b1730', '#4a1c48', '#c2413f', '#ffb347']);
        c.fillStyle = 'rgba(255,205,90,' + (0.1 + 0.14 * charge) + ')'; for (i = 0; i < 16; i++) { var a = i * 0.3927 + t / 2600; c.beginPath(); c.moveTo(0, top); c.arc(0, top, D * 1.6, a, a + 0.19); c.fill(); }
        dot(c, 'rgba(255,214,120,.22)', 0, top, (1.75 + 0.25 * charge) * s); dot(c, '#ff9d3c', 0, top, (1.38 + 0.12 * charge) * s); dot(c, '#fec524', 0, top, 1.18 * s);
        [[0.95, '#7d3550', 0.5, 1], [1.2, '#4a2650', 0.42, 9]].forEach(function (r) { var p = [[-W - 0.9, low]]; for (i = -9; i <= 9; i++) p.push([i * 0.62 * s, (r[0] - (i & 1 ? 0 : r[2] + rnd(Math.abs(i) + r[3]) * 0.4)) * s]); p.push([W + 0.9, low]); poly(c, r[1], p); });
        // the big one, with flat faces lit from the left
        var h = low - top, w = h * 0.92; poly(c, '#1d3c6e', [[0, top], [w, low], [-w, low]]); poly(c, '#2b5594', [[0, top], [-0.34 * s, top + 0.9 * s], [-0.5 * s, low], [-w, low]]); poly(c, '#0e2240', [[0, top], [w, low], [0.16 * s, low], [0.3 * s, top + 1.3 * s], [0.08 * s, top + 0.75 * s]]); poly(c, '#16305a', [[0.5 * s, top + 0.55 * s], [w, low], [1.05 * s, low], [0.62 * s, top + 1.2 * s]]);
        poly(c, '#fff', [[0, top], [0.62 * s, top + 0.68 * s], [0.4 * s, top + 0.6 * s], [0.27 * s, top + 0.86 * s], [0.08 * s, top + 0.62 * s], [-0.12 * s, top + 0.92 * s], [-0.27 * s, top + 0.6 * s], [-0.44 * s, top + 0.74 * s], [-0.62 * s, top + 0.68 * s]]); poly(c, '#bcd3ee', [[0, top], [0.62 * s, top + 0.68 * s], [0.4 * s, top + 0.6 * s], [0.27 * s, top + 0.86 * s], [0.08 * s, top + 0.62 * s]]);
        // gold burning in the cracks, brighter and wider until it blows
        var q = Math.max(1.7 * s, Math.min(h, 2.6 * s)); [['#e8741a', 0.13], ['#fec524', 0.08], ['#fff8dc', 0.035]].forEach(function (l) { cracks.forEach(function (k) { var at = hits[k[4] - 1] + k[1] * 130, u = on(t, at, at + 90); if (u) limb(c, l[0], [[k[0] * q, top + k[1] * q], [mix(k[0], k[2], u) * q, top + mix(k[1], k[3], u) * q]], l[1] * s * (1 - k[1] * 0.7) * (0.8 + 0.9 * charge)); }); });
        for (i = -14; i <= 14; i++) { var x = i * 0.3 * s + rnd(i + 40) * 0.1, ph = (0.34 + rnd(i + 20) * 0.3) * s, y = m + H + 0.05; if (Math.abs(x) < W + 0.3) for (j = 0; j < 3; j++) poly(c, '#071225', [[x, y - ph * (1 - j * 0.24)], [x + ph * (0.16 + j * 0.06), y - ph * (0.55 - j * 0.27)], [x - ph * (0.16 + j * 0.06), y - ph * (0.55 - j * 0.27)]]); }
      }
      function lump(x, y, z, turn, i) { c.save(); c.translate(x, y); c.rotate(turn); [['#7a3d08', 1.3, 0], ['#fec524', 1, 0], ['#fff3b0', 0.4, 0.28]].forEach(function (l) { poly(c, l[0], times2(8, function (v) { var r = z * l[1] * (0.72 + rnd(i * 9 + v) * 0.62); return [Math.cos(v * 0.785) * r * 1.2 - l[2] * z, Math.sin(v * 0.785) * r - l[2] * z]; })); }); c.restore(); }
      function star(x, y, r, col) { poly(c, col, times2(18, function (i) { var v = (i % 2 ? 0.36 : 1) * r, a = i * 0.349 + n; return [x + Math.cos(a) * v, y + Math.sin(a) * v]; })); }
      if (t < blow) { // each blow jolts the camera closer, and the mountain trembles before it goes
        var zoom = 1 + 0.05 * n + 0.05 * jolt * (n > 0) + 0.1 * charge; c.save(); c.translate(Math.sin(t / 7) * 0.025 * charge, top + Math.cos(t / 6) * 0.02 * charge); c.scale(zoom, zoom); c.translate(0, -top); world(); c.restore();
      } else if (t < cross) {
        // the whole picture breaks into pieces that fly at you
        if (!bake) { bake = document.createElement('canvas'); bake.width = c.canvas.width; bake.height = c.canvas.height; var keep = c, T = c.getTransform(), was = t; map = [-T.e / T.a, -T.f / T.a, bake.width / T.a, bake.height / T.a]; c = bake.getContext('2d'); c.setTransform(T); t = blow - 1; charge = 1; c.translate(0, top); c.scale(1.2, 1.2); c.translate(0, -top); world(); c = keep; t = was; }
        var g = on(t, blow, blow + 360), S = 0.95, nx = Math.ceil(W / S) + 1, ny = Math.ceil(H / S) + 1; function corner(i, j) { return [(i + (j & 1) / 2 + (rnd(i * 7 + j * 131) - 0.5) * 0.5) * S, m + (j + (rnd(i * 17 + j * 53) - 0.5) * 0.5) * S]; }
        for (j = -ny; j <= ny; j++) for (i = -nx; i <= nx; i++) for (var f = 0; f < 2; f++) {
          var o = j & 1 ? 1 : 0, A = corner(i, j), B = corner(i + 1, j), C = f ? corner(i + o, j + 1) : corner(i + o, j - 1), x = (A[0] + B[0] + C[0]) / 3, y = (A[1] + B[1] + C[1]) / 3, far = Math.hypot(x, y - top), u = on(g, far / D * 0.22, 1); u = 0.35 * u + 0.65 * u * u;
          var id = i * 5 + j * 91 + f * 3, grow = 1 + u * 1.5, X = x + x / (far + 0.02) * u * D * (1.4 + rnd(id) * 0.6), Y = y + (y - top) / (far + 0.02) * u * D * (1.4 + rnd(id) * 0.6); if (Math.abs(X) > W + S * grow || Math.abs(Y - m) > H + S * grow) continue;
          c.save(); c.translate(X, Y); c.rotate((rnd(id + 4) - 0.5) * 5 * u); c.scale(grow, grow); c.translate(-x, -y); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.closePath(); if (u > 0.02) { c.strokeStyle = '#fff3c4'; c.lineWidth = 0.07; c.lineJoin = 'round'; c.stroke(); } c.clip(); c.drawImage(bake, map[0], map[1], map[2], map[3]); c.restore();
        }
      }
      // gold: a few pieces off the first two blows, and everything the mountain had on the last
      [0, 1].forEach(function (h) { for (i = 0; i < 14; i++) { var u = (t - hits[h]) / (520 + rnd(i + h * 50) * 160); if (u <= 0 || u >= 1 || t > blow) continue; var a = -1.571 + (rnd(i * 3 + h) - 0.5) * 2.7, v = (1.5 + rnd(i + 9) * 1.6) * s; lump(Math.cos(a) * v * u * 1.25, top + Math.sin(a) * v * u + 3.4 * u * u * s, (0.05 + rnd(i + 4) * 0.07) * s, u * 9 * (i % 2 ? 1 : -1), i); } });
      if (t > blow) for (i = 0; i < 48; i++) { u = (t - blow - rnd(i) * 110) / (260 + rnd(i + 3) * 110); if (u <= 0 || u >= 1) continue; var z = 1 / (1.2 - u), an = i * 2.4, off = 0.22 + rnd(i + 8) * 0.5; x = Math.cos(an) * off * z; y = top * (1 - u) + Math.sin(an) * off * z; var size = (0.045 + rnd(i + 2) * 0.06) * z; if (Math.abs(x) < W + size && Math.abs(y - m) < H + size) lump(x, y, size, t / 110 + i, i); }
      // the pickaxes. go: 0 at the blow, 1 crossed at the size and in the place they have in the logo
      if (t < cross + 60) [-1, 1].forEach(function (d) {
        var mine = d < 0 ? [380, 1040] : [660, 1040], seen = on(t, 30, 260), go = ease(on(t, blow + 50, cross)), way = Math.pow(on(t, blow + 50, cross), 1.6);
        function lift(t) { // 1: swung back, 0: its point in the peak
          var b = t < mine[0] ? mine[0] : t < mine[1] ? mine[1] : 0, a = b === mine[0] ? -999 : mine[0]; if (!b) return 0; return Math.min(1, out(on(t, a + 40, a + 260))) * (1 - Math.pow(on(t, b - 130, b), 2.4)) * (1 + 0.16 * Math.sin(on(t, b - 330, b - 90) * 3.14)); }
        for (var e = t < blow && lift(t) < lift(t - 14) - 0.02 ? 3 : 0; e >= 0; e--) {
          var a = lift(t - e * 13), px = mix(1.86 * s + (1 - out(seen)) * 2, 0.618 * R, go), py = mix(top + 0.93 * s, 0.42 * R, go) - Math.sin(way * 3.14) * 0.5 * s * (d > 0 ? 1 : 0.85), z = mix(s, 0.652 * R, go) * (1 + 0.5 * Math.sin(way * 3.14));
          c.save(); c.translate(d * px, py); c.scale(d * z, z); c.rotate(-mix(0.785, 0.98, go) + a * 1.05 - Math.sin(way * 1.571) * 6.283 * (go > 0 ? 1 : 0)); pick(c, e ? 0.16 : 1); c.restore();
        }
      });
      if (jolt && n < 3) { c.globalAlpha = Math.min(1, jolt * 1.6); star(0, top, (0.5 + n * 0.2) * s * (0.5 + jolt * 0.7), '#fec524'); star(0, top, (0.36 + n * 0.14) * s * (0.5 + jolt * 0.7), '#fff'); c.globalAlpha = 1; }
      // the clang that locks them together, and the logo is there
      u = on(t, cross - 20, cross + 170); if (u && u < 1) { c.globalAlpha = 1 - u * u; c.strokeStyle = '#fff'; c.lineCap = 'round'; for (i = 0; i < 20; i++) { a = i * 0.314 + 0.1; x = R * (1.12 + out(u) * 0.9); c.lineWidth = 0.05 * (1 - u); c.beginPath(); c.moveTo(Math.cos(a) * x, Math.sin(a) * x); c.lineTo(Math.cos(a) * (x + 0.35 * R * (1 - u)), Math.sin(a) * (x + 0.35 * R * (1 - u))); c.stroke(); } c.globalAlpha = 1; }
      wake(c, t, W, H, m);
    });
    hits.forEach(k.shake); k.shake(blow + 90); k.shake(blow + 180); k.shake(cross);
  }, { hit: function () {}, lead: 1.3, fx: function (o, at) { function T(ms) { return at(ms / 1640); } [380, 660, 1040].forEach(function (h, i) { X.whoosh(o, T(h - 130), 0.13, 0.5, 600, 2600); X.clang(o, T(h), 0.5 + i * 0.15); X.kick(o, T(h), 0.7); X.crash(o, T(h + 10), 0.3 + i * 0.2); }); X.rumble(o, T(720), 0.32, 0.5); X.blast(o, T(1040), 0.6); X.boom(o, T(1040), 0.7); X.whoosh(o, T(1180), 0.3, 0.6, 500, 3000); X.clang(o, T(1500), 0.8); X.sparkle(o, T(1510), 18, 0.6, 0.5); } });

  // foot down in the Motor City: a speedometer as big as the screen revs through the gears, hits the red, and blows
  add('DET', 1540, function (k) {
    var land = 1540, revs = [[0, 0], [120, 0.42], [230, 0.12], [330, 0.52], [440, 0.18], [700, 0.82], [760, 0.4], [960, 0.9], [1015, 0.55], [1290, 1.04], [1540, 1.1]];
    function rev(t) { for (var i = 1; i < revs.length; i++) if (t <= revs[i][0]) { var a = revs[i - 1], b = revs[i], p = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (b[1] > a[1] ? p * (2 - p) : p * p); } return 1.1; }
    film(k, land + 60, function (c, t, W, H, m) {
      var v = rev(t), R = Math.min(2.55, Math.max(W * 1.18, 1.7)), hot = on(v, 0.8, 1), go = on(t, 440, 1300), i, a, r, lit, over = on(t, 1290, land), sx = Math.sin(t / 7) * 0.05 * hot, sy = Math.cos(t / 9) * 0.05 * hot, cy = 0;
      c.globalAlpha = out(on(t, 0, 140)) * (1 - on(t, land - 30, land + 60)); c.fillStyle = '#02040c'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      // street lights rushing past
      for (i = 0; i < 90; i++) { a = rnd(i) * 6.283; r = Math.pow((rnd(i + 90) + t / 900 * go * 2.2) % 1, 2) * Math.hypot(W, H) * 1.15 + 0.2; var l = r * (0.06 + go * 0.5); c.strokeStyle = ['rgba(255,60,70,', 'rgba(255,255,255,', 'rgba(70,130,255,'][i % 3] + (0.25 + go * 0.6) + ')'; c.lineWidth = 0.012 + r * 0.012; c.beginPath(); c.moveTo(Math.cos(a) * r, m + Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + l), m + Math.sin(a) * (r + l)); c.stroke(); }
      c.translate(sx, sy + cy); var big = 1 + over * over * 0.35; c.scale(big, big);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, '#16213f'); g.addColorStop(0.75, '#070b18'); g.addColorStop(1, '#020309'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      g = c.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#59606e'); g.addColorStop(0.55, '#e8ecf4'); g.addColorStop(1, '#2a2e38'); c.strokeStyle = g; c.lineWidth = 0.13; c.stroke();
      // the lit arc up to the needle, the ticks and the numbers
      var A0 = 2.45, A1 = 6.97, an = A0 + (A1 - A0) * Math.min(1.06, v + Math.sin(t / 11) * 0.012 * hot);
      c.lineWidth = 0.2; c.strokeStyle = 'rgba(200,16,46,.35)'; c.beginPath(); c.arc(0, 0, R * 0.88, A0 + (A1 - A0) * 0.8, A1); c.stroke();
      c.strokeStyle = 'rgb(' + Math.round(40 + 215 * hot) + ',' + Math.round(120 - 90 * hot) + ',' + Math.round(255 - 195 * hot) + ')'; c.beginPath(); c.arc(0, 0, R * 0.88, A0, an); c.stroke(); c.globalAlpha *= 0.3; c.lineWidth = 0.45; c.stroke(); c.globalAlpha /= 0.3;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + R * 0.17 + 'px Arial Black,Arial,sans-serif';
      for (i = 0; i <= 50; i++) { a = A0 + (A1 - A0) * i / 50; lit = a <= an; var red = i >= 40, main = i % 5 === 0; c.strokeStyle = red ? '#ff2a44' : lit ? '#fff' : '#5d6b8c'; c.lineWidth = main ? 0.055 : 0.02; r = R * (main ? 0.7 : 0.76); c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82); c.stroke(); if (main && (i / 5) % 2 === 0) { c.fillStyle = red ? '#ff2a44' : lit ? '#fff' : '#7f8db0'; c.fillText(i * 4, Math.cos(a) * R * 0.56, Math.sin(a) * R * 0.56); } }
      c.font = '900 ' + R * 0.2 + 'px Arial Black,Arial,sans-serif'; c.fillStyle = hot ? '#ff2a44' : '#fff'; c.fillText(Math.round(Math.max(0, Math.min(1.1, v)) * 200), 0, R * 0.52); c.font = '700 ' + R * 0.085 + 'px Arial,sans-serif'; c.fillStyle = '#7f8db0'; c.fillText('MPH', 0, R * 0.69);
      // the needle, with a blur behind it
      for (i = 5; i >= 0; i--) { a = i ? A0 + (A1 - A0) * Math.min(1.06, rev(Math.max(0, t - i * 9))) : an; c.save(); c.rotate(a); c.globalAlpha *= i ? 0.13 : 1; c.fillStyle = '#ff2338'; c.beginPath(); c.moveTo(-R * 0.16, -0.06); c.lineTo(R * 0.86, -0.012); c.lineTo(R * 0.86, 0.012); c.lineTo(-R * 0.16, 0.06); c.fill(); c.restore(); }
      g = c.createRadialGradient(-0.08, -0.08, 0, 0, 0, R * 0.13); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#6a7284'); g.addColorStop(1, '#171a22'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 0.12, 0, 7); c.fill();
      // the glass cracks
      if (over) for (i = 0; i < 15; i++) { a = i * 0.42 + rnd(i) * 0.3; var len = R * 1.05 * out(on(t, 1290 + rnd(i) * 90, 1420 + rnd(i) * 80)); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.022; c.beginPath(); c.moveTo(0, 0); for (r = 1; r <= 5; r++) c.lineTo(Math.cos(a + (rnd(i * 7 + r) - 0.5) * 0.3) * len * r / 5, Math.sin(a + (rnd(i * 7 + r) - 0.5) * 0.3) * len * r / 5); c.stroke(); }
      if (over) { g = c.createRadialGradient(0, 0, 0, 0, 0, R * (0.2 + over * 1.6)); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,200,120,.9)'); g.addColorStop(1, 'rgba(255,40,40,0)'); c.fillStyle = g; c.globalAlpha *= over * over; c.fillRect(-W * 2, m - H * 2, W * 4, H * 4); }
    }, { under: true });
    [120, 330, 700, 960, 1290, 1360, 1430].forEach(k.shake); k.flash(land - 130); k.shake(land); k.ring(land, 14);
    k.logo([[0, 0, 0.1, 0, 0], [0, 0, 0.2, 0, 1, 0.12], [0, 0, 1.55, 0, 1, 0.55], [0, 0, 0.93, 0, 1, 0.8], [0, 0]], 380, land - 180);
    burst(k, 30, function (i) { var s = 18 + i % 4 * 13; return k.box(s, s * 1.3, 'clip-path:polygon(' + (i % 2 ? '40% 0,100% 60%,0 100%' : '0 10%,100% 0,60% 100%') + ');background:linear-gradient(130deg,#fff,rgba(120,170,255,.5) 50%,#c8102e)'); }, 3, 760, land - 60);
  }, { hit: X.boom, lead: 1.3, fx: function (o, at, L) { [[0, 0.08, 70, 190], [0.08, 0.07, 190, 90], [0.15, 0.065, 90, 230], [0.215, 0.07, 230, 100], [0.286, 0.17, 100, 330], [0.494, 0.13, 170, 360], [0.66, 0.3, 210, 430]].forEach(function (r) { [1, 1.5, 2.01].forEach(function (f, i) { X.note(o, at(r[0]), r[2] * f, L * r[1], 0.26 - i * 0.07, { type: 'sawtooth', a: 0.02, to: r[3] * f, hold: 1, lp: [700, 2600] }); }); }); [0.455, 0.625].forEach(function (p) { X.clang(o, at(p), 0.5, 150); X.kick(o, at(p), 0.8); X.noise(o, at(p), 0.12, 0.4, 'highpass', 3000); }); times(5, function (i) { X.glass(o, at(0.838 + i * 0.03), 0.5); }); X.blast(o, at(0.95), 0.8); } });

  // a samurai in front of a huge gold sun: one dash, five cuts, a click of the sword, and the screen slides apart in pieces
  add('GS', 1010, function (k) {
    var land = 1010, dash = 250, cuts = [340, 430, 510, 580, 640], click = 860, snap;
    // the cuts, as [where it crosses the middle line, angle]
    var lines = [[0.1, 0.42], [-0.35, -0.6], [0.55, 1.25], [-0.75, 0.12], [0.8, -0.25]];
    film(k, click + 520, function (c, t, W, H, m) {
      var D = Math.hypot(W, H) + 0.4, R = Math.min(1.75, W * 0.95), i, ground = Math.min(1.05, H * 0.5) + m * 0.35;
      function man(c, x, y, s, low) { // straw hat, cloak and sword, as one black shape
        c.save(); c.translate(x, y); c.scale(s, Math.abs(s)); c.fillStyle = '#04081c'; if (low) c.scale(1, 0.8);
        c.beginPath(); c.moveTo(-0.62, -1.42); c.quadraticCurveTo(-0.2, -1.62, 0, -1.86); c.quadraticCurveTo(0.2, -1.62, 0.62, -1.42); c.quadraticCurveTo(0, -1.3, -0.62, -1.42); c.fill();
        c.beginPath(); c.arc(0, -1.38, 0.17, 0, 7); c.fill();
        c.beginPath(); c.moveTo(-0.16, -1.28); c.quadraticCurveTo(-0.5, -1.2, -0.52, -0.95); c.lineTo(-0.62, -0.55); c.lineTo(-0.4, -0.5); c.lineTo(-0.56, 0); c.lineTo(-0.08, 0); c.lineTo(0, -0.34); c.lineTo(0.14, 0); c.lineTo(0.62, 0); c.lineTo(0.4, -0.55); c.lineTo(0.62, -0.62); c.quadraticCurveTo(0.6, -1.15, 0.16, -1.28); c.fill();
        // the scarf in the wind
        c.fillStyle = '#ffc72c'; c.beginPath(); c.moveTo(-0.14, -1.27); c.quadraticCurveTo(-0.7, -1.45 + 0.06 * Math.sin(t / 60), -1.15, -1.12 + 0.1 * Math.sin(t / 50)); c.quadraticCurveTo(-0.7, -1.22 + 0.06 * Math.sin(t / 60), -0.1, -1.14); c.fill();
        c.strokeStyle = '#04081c'; c.lineWidth = 0.075; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.4, -0.86); c.lineTo(-0.95, -0.42); c.stroke(); c.beginPath(); c.moveTo(0.34, -0.96); c.lineTo(0.42, -0.74); c.stroke(); c.restore();
      }
      function scene(c, t) {
        var g = c.createLinearGradient(0, m - H, 0, m + H), i, x; g.addColorStop(0, '#04103c'); g.addColorStop(0.5, '#1d428a'); g.addColorStop(0.72, '#ff9a2a'); g.addColorStop(1, '#ffc72c'); c.fillStyle = g; c.fillRect(-W - 0.1, m - H - 0.2, W * 2 + 0.2, H * 2 + 0.4);
        g = c.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 1.7); g.addColorStop(0, 'rgba(255,215,90,.8)'); g.addColorStop(1, 'rgba(255,170,40,0)'); c.fillStyle = g; c.fillRect(-W, m - H, W * 2, H * 2); g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, '#ffc01e'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
        // tall grass on the ridge
        c.fillStyle = '#04081c'; c.beginPath(); c.moveTo(-W - 0.2, m + H + 0.3); for (i = 0; i <= 90; i++) { x = -W - 0.1 + i / 90 * (W * 2 + 0.2); var y = ground + x * x * 0.05; c.lineTo(x, y + 0.04); c.lineTo(x + W / 90 + 0.1 + 0.05 * Math.sin(t / 90 + i * 0.5), y - 0.1 - rnd(i) * 0.24); } c.lineTo(W + 0.2, m + H + 0.3); c.fill();
        // gold leaves blowing across
        for (i = 0; i < 34; i++) { x = ((rnd(i) + t / (620 + rnd(i + 2) * 700)) % 1) * (W * 2 + 1) - W - 0.5; var yy = m - H + rnd(i + 9) * H * 1.8 + Math.sin(t / 160 + i) * 0.15; c.save(); c.translate(x, yy); c.rotate(t / 130 + i); c.fillStyle = i % 3 ? '#ffc72c' : '#fff0b8'; c.beginPath(); c.ellipse(0, 0, 0.09, 0.035 + 0.02 * Math.sin(t / 50 + i), 0, 0, 7); c.fill(); c.restore(); }
var run = on(t, dash, dash + 190); run = run * run * (3 - 2 * run); man(c, W * (0.84 * run - 0.42), ground + 0.09, Math.min(1.05, W * 0.62), run > 0.5);
      }
      c.globalAlpha = 1;
      if (t < click) {
        scene(c, t);
        for (i = 1; i < 9; i++) { var late = on(t - i * 9, dash, dash + 190); if (late > 0 && late < 1) { c.globalAlpha = 0.3 - i * 0.03; man(c, W * (0.84 * late * late * (3 - 2 * late) - 0.42), ground + 0.09, Math.min(1.05, W * 0.62), late > 0.5); } } c.globalAlpha = 1;
        lines.forEach(function (l, n) { var u = on(t, cuts[n], cuts[n] + 75), old = on(t, cuts[n] + 60, cuts[n] + 260); if (!u) return; var d = n % 2 ? -1 : 1, ca = Math.cos(l[1]), sa = Math.sin(l[1]), cx = l[0] * W * 0.5, cy = l[0] * 0.5, from = -D * 1.3, to = from + D * 2.6 * u; c.save(); c.translate(cx, cy); c.rotate(l[1]); c.scale(d, 1); [[0.3, 'rgba(120,170,255,.4)'], [0.13, 'rgba(255,230,150,.9)'], [0.05, '#fff']].forEach(function (s) { c.fillStyle = s[1]; var w = s[0] * (1 - old * 0.93); c.beginPath(); c.moveTo(from, 0); c.lineTo((from + to) / 2, -w); c.lineTo(to, 0); c.lineTo((from + to) / 2, w); c.fill(); }); c.restore(); });
      } else {
        if (!snap) { // the picture as it was, and the pieces the cuts leave
          snap = { c: document.createElement('canvas'), p: [[[-W, m - H - 0.15], [W, m - H - 0.15], [W, m + H + 0.15], [-W, m + H + 0.15]]] }; var q = c.canvas.width / (W * 2); snap.c.width = c.canvas.width; snap.c.height = c.canvas.height; snap.h = c.canvas.height / q; snap.y = -c.getTransform().f / q; var s = snap.c.getContext('2d'); s.setTransform(c.getTransform()); scene(s, click);
          lines.forEach(function (l) { var nx = -Math.sin(l[1]), ny = Math.cos(l[1]), d0 = nx * l[0] * W * 0.5 + ny * l[0] * 0.5, next = []; snap.p.forEach(function (p) { var A = [], B = []; p.forEach(function (v, i) { var w = p[(i + 1) % p.length], dv = v[0] * nx + v[1] * ny - d0, dw = w[0] * nx + w[1] * ny - d0; (dv > 0 ? A : B).push(v); if (dv > 0 !== dw > 0) { var u = dv / (dv - dw), x = [v[0] + (w[0] - v[0]) * u, v[1] + (w[1] - v[1]) * u]; A.push(x); B.push(x); } }); if (A.length > 2) next.push(A); if (B.length > 2) next.push(B); }); snap.p = next; });
        }
        // they speed up from the first moment and never stop, tumbling a little and coming closer
        var u = on(t, click, click + 520), f = (0.12 * u + 0.88 * u * u) * (D + 1.8); snap.p.forEach(function (p, n) {
          var x = 0, y = 0; p.forEach(function (v) { x += v[0] / p.length; y += v[1] / p.length; }); var way = Math.atan2(y, x), z = 1 + u * 0.35;
          c.save(); c.translate(x + Math.cos(way) * f, y + Math.sin(way) * f + f * 0.12); c.rotate((rnd(n) - 0.5) * u * 1.5); c.scale(z, z); c.translate(-x, -y); c.beginPath(); p.forEach(function (v, i) { c[i ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.closePath(); c.save(); c.clip(); c.drawImage(snap.c, -W, snap.y, W * 2, snap.h); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 0.035; c.stroke(); c.restore();
        });
      }
      c.globalAlpha = 1 - on(t, 0, 130); if (c.globalAlpha) { c.fillStyle = '#000'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    });
    k.shake(click); reveal(k, click, land + 40, '#fff,#9dbff5 38%,#1d428a', 0.8, 560);
  }, { hit: X.boom, lead: 1.2, fx: function (o, at, L) { function T(ms) { return at(ms / 1010); } X.noise(o, T(0), 0.6, 0.25, 'bandpass', 400, 900, { a: 0.3 }); X.tom(o, T(40), 0.5, 90); X.whoosh(o, T(240), 0.2, 0.9, 400, 5000); [340, 430, 510, 580, 640].forEach(function (t, i) { X.slash(o, T(t), 0.85, i % 2 ? 0.6 : -0.6); X.ping(o, T(t + 20), 0.25); }); X.clang(o, T(845), 0.5, 1250); X.whoosh(o, T(860), 0.45, 0.8, 2600, 260); } });

  // rockets scream across from every side until their smoke crosses the whole sky, then they all turn in and meet in one blast
  add('HOU', 1500, function (k) {
    var land = 1500, ship = img('rocket'), meet = 1190, N = 13, M = 9;
    film(k, land + 60, function (c, t, W, H, m) {
      var D = Math.hypot(W, H) + 1.3, i, s, g = c.createRadialGradient(0, 0, 0, 0, 0, D), up = out(on(t, 0, 200)), boom = on(t, meet, land);
      g.addColorStop(0, 'rgba(150,12,40,' + up + ')'); g.addColorStop(0.5, 'rgba(56,4,22,' + up + ')'); g.addColorStop(1, 'rgba(8,2,10,' + up + ')'); c.globalAlpha = 1 - on(t, land - 40, land + 60); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      c.fillStyle = '#fff'; for (i = 0; i < 60; i++) { c.globalAlpha = (0.3 + rnd(i) * 0.6) * (1 - boom); c.fillRect((rnd(i + 5) - 0.5) * 2 * W, m + (rnd(i + 80) - 0.5) * 2 * H, 0.02, 0.02); }
      // where rocket i is at time u
      function at(i, u) {
        var a, q;
        if (i < N) { a = i * 2.399 + 0.6; q = on(u, i * 62 - 230, i * 62 + 290); var off = (rnd(i + 3) - 0.5) * Math.min(W, H) * 1.3, wob = Math.sin(q * 11 + i) * 0.2, x = (2 * q - 1) * D; return [Math.cos(a) * x - Math.sin(a) * (off + wob), Math.sin(a) * x + Math.cos(a) * (off + wob) + m * 0.6, q]; }
        a = (i - N) / M * 6.283 + 0.35; q = on(u, 640 + (i % 3) * 30, meet); var r = D * (1 - q * q) + 0.1, b = a + Math.sin(q * 3.14) * (i % 2 ? 0.55 : -0.55) * (1 - q); return [Math.cos(b) * r, Math.sin(b) * r, q];
      }
      for (i = 0; i < N + M; i++) {
        var T0 = i < N ? i * 62 - 230 : 640 + (i - N) % 3 * 30, p = at(i, t), was = p, big = i < N ? 0.3 + rnd(i) * 0.3 : 0.5; if (t < T0) continue;
        // smoke: widens and thins as it hangs
        c.lineCap = 'butt';
        for (s = 1; s <= 26; s++) { var old = s * 24, u = t - old; if (u < T0 - 10) break; g = at(i, u); var a = (1 - s / 27) * 0.62 * (1 - boom); c.globalAlpha = a; c.strokeStyle = s < 4 ? '#ffd27a' : s < 7 ? '#ff8a5a' : '#e8dfe4'; c.lineWidth = big * (0.13 + s * 0.022); c.beginPath(); c.moveTo(was[0], was[1]); c.lineTo(g[0], g[1]); c.stroke(); was = g; }
        c.globalAlpha = 1; if (p[2] >= 1) continue;
        var n = at(i, t + 6), turn = Math.atan2(n[1] - p[1], n[0] - p[0]) + 1.5708, h = big * 1000 / 420;
        // fire
        c.save(); c.translate(p[0], p[1]); c.rotate(turn); var fl = big * (1 + 0.35 * Math.sin(t / 9 + i * 2)); g = c.createLinearGradient(0, h * 0.45, 0, h * 0.45 + fl * 1.5); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#ffd44a'); g.addColorStop(0.6, 'rgba(255,90,20,.8)'); g.addColorStop(1, 'rgba(255,40,10,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-big * 0.2, h * 0.44); c.quadraticCurveTo(-big * 0.28, h * 0.7, 0, h * 0.45 + fl * 1.5); c.quadraticCurveTo(big * 0.28, h * 0.7, big * 0.2, h * 0.44); c.fill(); c.restore();
        put(c, ship, 1, 0, p[0], p[1], big, turn, 1);
      }
      if (!boom) return;
      // the blast: a white core, rolling fire, a ring
      c.globalAlpha = 1 - on(t, land - 60, land + 60); var R = 0.3 + out(on(t, meet, meet + 260)) * D * 0.95;
      for (i = 0; i < 26; i++) { a = i * 2.4; var r = R * (0.25 + 0.6 * rnd(i)), z = R * (0.3 + rnd(i + 30) * 0.28); g = c.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, z); g.addColorStop(0, 'rgba(255,236,170,.95)'); g.addColorStop(0.4, 'rgba(255,140,30,.8)'); g.addColorStop(0.75, 'rgba(206,17,65,.5)'); g.addColorStop(1, 'rgba(90,0,20,0)'); c.fillStyle = g; c.fillRect(Math.cos(a) * r - z, Math.sin(a) * r - z, z * 2, z * 2); }
      g = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.7); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(-W, m - H, W * 2, H * 2);
      c.strokeStyle = 'rgba(255,255,255,' + (1 - boom) + ')'; c.lineWidth = 0.18 * (1 - boom); c.beginPath(); c.arc(0, 0, out(boom) * D, 0, 7); c.stroke();
    }, { under: true });
    [300, 620, 900].forEach(k.shake); [0, 80, 170].forEach(function (d) { k.shake(meet + d); }); k.flash(meet - 100); k.shake(land); k.ring(land, 14);
    k.logo([[0, 0, 0.1, 0, 0], [0, 0, 0.35, 0, 1, 0.12], [0, 0, 1.5, 0, 1, 0.55], [0, 0, 0.93, 0, 1, 0.8], [0, 0]], 380, meet + 60);
    burst(k, 30, function (i) { return spark(k, ['#fff', '#ffb02e', '#ce1141'][i % 3], 34); }, 3.1, 720, meet + 90, { drop: 1 });
  }, { hit: X.boom, lead: 1.4, fx: function (o, at, L) { times(13, function (i) { var s = i % 2 ? 0.9 : -0.9; X.jet(o, at(i * 62 / 1500), 0.45, 0.4, [s, -s]); X.note(o, at(i * 62 / 1500), 1500 + i % 4 * 260, 0.36, 0.05, { type: 'sine', to: 700 + i % 3 * 120, a: 0.05 }); }); X.whoosh(o, at(0.45), L * 0.34, 0.9, 300, 5200); X.blast(o, at(0.79), 1); X.boom(o, at(0.8), 0.9); X.sizzle(o, at(0.85), 0.8, 0.3); } });

  // green light: race cars scream past both ways, and the checkered flag sweeps the logo in
  add('IND', 1450, function (k) {
    var land = 1450, W = innerWidth / 2 / k.unit, w = px(k, 3.1), z = k.zoom;
    glow(k, 'rgba(0,60,150,.7)', 1500, [[0, 0, 0.5, 0, 0], [0, 0, 1, 0, 1, 0.3], [0, 0, 1.4, 0, 1, 0.85], [0, 0, 1.5, 0, 0]], 1500, 0);
    // three reds, then green
    times(3, function (i) { var x = (i - 1) * 0.72; k.near(k.box(px(k, 0.52), px(k, 0.52), 'border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffb0a8,#e01515 55%,#6d0505);box-shadow:0 0 34px 8px rgba(255,30,20,.7)'), 0, [[x, -0.1, 0.7, 0, 0], [x, -0.1, 1, 0, 1, 0.12], [x, -0.1, 1, 0, 1, 0.99], [x, -0.1, 1, 0, 0]], 400 - i * 100, i * 100, { gone: true });
      k.near(k.box(px(k, 0.52), px(k, 0.52), 'border-radius:50%;background:radial-gradient(circle at 35% 30%,#d8ffd0,#1fd13a 55%,#06500f);box-shadow:0 0 40px 12px rgba(40,255,80,.8)'), 0, [[x, -0.1, 1.15], [x, -0.1, 1, 0, 1, 0.5], [x, -0.6, 0.8, 0, 0]], 240, 400, { gone: true }); });
    [[470, 0.75, 1.15, 1], [600, -0.75, 0.85, -1], [720, 0.35, 1.35, 1], [850, -0.35, 1, -1], [930, 0.95, 1.7, 1]].forEach(function (c, i) {
      var s = c[3], far = W + 2.7 * c[2];
      times(5, function (j) { k.near(k.box(px(k, 2.6), 5 + j % 2 * 5, 'border-radius:9px;background:linear-gradient(90deg,transparent,' + (j % 2 ? '#fdbb30' : '#fff') + ',transparent)'), 0, [[s * (far + 1.7), c[1] - 0.35 * c[2] + j * 0.17 * c[2], 1], [-s * (far - 1.7), c[1] - 0.35 * c[2] + j * 0.17 * c[2], 1]], 400, c[0], { ease: 'linear', gone: true }); });
      k.near(k.pic('racecar', w, w * 0.3), 0, [[s * far, c[1], c[2], 0], [-s * far, c[1], c[2], 0]], 340, c[0], { ease: 'linear', flip: s < 0, gone: true }); k.shake(c[0] + 150);
    });
    var fw = px(k, 4.6);
    k.near(k.sprite('checker', 4, fw, fw * 520 / 640, 240), 0, [[W + 3.4, 0.5, 1.1, 24], [0.35, 0, 1.15, -8, 1, 0.48], [-0.1, 0, 1.15, 6, 1, 0.62], [-W - 3.6, -0.6, 1.1, -26]], 760, 1040, { ease: 'linear', gone: true });
    k.logo([[0, 0, 0.8, 0, 0], [0, 0, 0.8, 0, 1, 0.02], [0, 0, 1.2, 0, 1, 0.45], [0, 0]], 480, 1400); k.shake(land); k.ring(land, 12);
    burst(k, 24, function (i) { return k.box(16, 24, 'background:' + ['#fdbb30', '#fff', '#2f6bd0'][i % 3]); }, 2.8, 780, land);
  }, { hit: function () {}, lead: 1.4, fx: function (o, at, L) { [0, 100, 200].forEach(function (b) { X.note(o, at(b / 1450), 620, 0.08, 0.3, { type: 'square', hold: 1, lp: [2000, 2000] }); }); X.note(o, at(400 / 1450), 1240, 0.2, 0.3, { type: 'square', hold: 1, lp: [2600, 2600] });
    [470, 600, 720, 850, 930].forEach(function (b, i) { var t = at(b / 1450), s = i % 2 ? -1 : 1; X.note(o, t, 520, 0.17, 0.3, { type: 'sawtooth', a: 0.08, hold: 1, lp: [900, 3500] }); X.note(o, t + 0.17, 370, 0.24, 0.3, { type: 'sawtooth', lp: [3000, 500], to: 250 }); X.jet(o, t, 0.36, 0.5, [s, -s]); }); X.flaps(o, at(0.75), 5, 0.08, 0.5); } });

  // a ship's guns run out, fire straight at you, and every cannonball knocks a hole in the screen until the logo is all that's left
  add('LAC', 1420, function (k) {
    var land = 1420, plank = document.createElement('canvas'), x = plank.getContext('2d'), i, j;
    // where each ball hits [x, y as parts of half the screen, when, how big the hole gets]
    var shots = [[-0.42, -0.34, 560, 0.62], [0.5, 0.3, 660, 0.66], [0.3, -0.52, 745, 0.7], [-0.5, 0.46, 820, 0.7], [0.02, 0.02, 890, 1], [0.78, -0.16, 950, 0.75], [-0.82, 0.02, 1000, 0.75], [0.14, 0.72, 1045, 0.8], [-0.2, -0.78, 1085, 0.8], [0.8, 0.75, 1120, 0.8], [-0.8, -0.72, 1150, 0.8]], last = 1180;
    // the ship's side: navy planks with a white stripe
    plank.width = 600; plank.height = 300;
    for (i = 0; i < 6; i++) { x.fillStyle = ['#12275c', '#0f2150', '#152c66', '#112456', '#0e1f4b', '#142a61'][i]; x.fillRect(0, i * 50, 600, 50); for (j = 0; j < 26; j++) { x.fillStyle = j % 2 ? 'rgba(0,0,0,.16)' : 'rgba(150,185,255,.08)'; x.fillRect(rnd(i * 30 + j) * 600, i * 50 + 5 + rnd(i * 31 + j + 7) * 40, 60 + rnd(j) * 180, 2); } x.fillStyle = 'rgba(0,0,8,.7)'; x.fillRect(0, i * 50 + 46, 600, 4); x.fillRect(i * 217 % 600, i * 50, 4, 50); x.fillStyle = '#c9a24a'; [14, 34].forEach(function (y) { x.beginPath(); x.arc(i * 217 % 600 + 14, i * 50 + y, 3, 0, 7); x.fill(); }); }
    film(k, land + 130, function (c, t, W, H, m) {
      var D = Math.hypot(W, H) + 0.2, i, j, g;
      var roll = Math.sin(t / 260) * 0.04, P = 3, kick = 0; shots.forEach(function (s) { var u = t - s[2]; if (u > 0 && u < 90) kick = Math.sin(u / 7) * 0.05 * (1 - u / 90); });
      c.globalAlpha = 1; if (t < land) {
      c.save(); c.translate(kick, kick); c.rotate(roll);
      for (i = Math.floor(-W / P) - 1; i * P < W + 1; i++) for (j = Math.floor((m - H) / 1.5) - 1; j * 1.5 < m + H + 1; j++) c.drawImage(plank, i * P, j * 1.5, P + 0.01, 1.51);
      // the gun ports: lids swing up, guns roll out, and each one fires
      var gap = 1.5, n = Math.ceil(W / gap), rows = Math.ceil(H / 1.7), guns = [];
      for (j = -rows; j <= rows; j++) for (i = -n; i <= n; i++) guns.push([(i + (j & 1) / 2) * gap, m * 0.4 + j * 1.55, i, j]);
      guns.forEach(function (p, q) {
        var wait = Math.hypot(p[2], p[3]) * 34, lid = out(on(t, 60 + wait, 260 + wait)), roll = out(on(t, 180 + wait, 400 + wait)), X0 = p[0], Y0 = p[1], s = 0.46; if (Math.abs(X0) > W + 0.8 || Math.abs(Y0 - m) > H + 0.8) return;
        c.fillStyle = '#e9eefb'; c.fillRect(X0 - s - 0.07, Y0 - s - 0.07, s * 2 + 0.14, s * 2 + 0.14); c.fillStyle = '#030612'; c.fillRect(X0 - s, Y0 - s, s * 2, s * 2);
        // the gun, from the front
        var born = 430 + (q * 7 % guns.length) / guns.length * 720, fire = on(t, born, born + 60) * (1 - on(t, born + 60, born + 200)), r = 0.36 * (0.55 + 0.45 * roll) * (1 - 0.16 * fire);
        if (roll) { [[1, '#0a0d16'], [0.94, '#6f7a92'], [0.8, '#272e40'], [0.72, '#8a95ad'], [0.6, '#1a2030'], [0.52, '#000']].forEach(function (z) { c.fillStyle = z[1]; c.beginPath(); c.arc(X0, Y0 + 0.03, r * z[0], 0, 7); c.fill(); }); c.strokeStyle = 'rgba(225,235,255,.75)'; c.lineWidth = 0.025; c.beginPath(); c.arc(X0, Y0 + 0.03, r * 0.87, 3.6, 5.2); c.stroke(); }
        if (fire) { g = c.createRadialGradient(X0, Y0, 0, X0, Y0, 0.95); g.addColorStop(0, 'rgba(255,255,235,' + fire + ')'); g.addColorStop(0.3, 'rgba(255,190,60,' + fire + ')'); g.addColorStop(1, 'rgba(255,70,20,0)'); c.fillStyle = g; c.fillRect(X0 - 1, Y0 - 1, 2, 2); }
        var u = on(t, born + 30, born + 520); if (u && u < 1) for (var b = 0; b < 4; b++) { var sx = X0 + (rnd(q * 4 + b) - 0.5) * u * 1.4, sy = Y0 - u * 0.5 + (rnd(q * 5 + b) - 0.5) * u, sr = 0.25 + u * 0.6; g = c.createRadialGradient(sx, sy, 0, sx, sy, sr); g.addColorStop(0, 'rgba(225,232,245,' + 0.5 * (1 - u) + ')'); g.addColorStop(1, 'rgba(225,232,245,0)'); c.fillStyle = g; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
        // the lid
        c.save(); c.translate(X0, Y0 - s); c.scale(1, 1 - 1.55 * lid); c.fillStyle = lid > 0.64 ? '#c8102e' : '#1b3575'; c.fillRect(-s, 0, s * 2, s * 2); c.strokeStyle = '#e9eefb'; c.lineWidth = 0.05; c.strokeRect(-s + 0.06, 0.06, s * 2 - 0.12, s * 2 - 0.12); c.restore();
      });
      c.restore();
      // the holes, with splintered edges
      var full = Math.pow(on(t, last, land), 2.4) * D * 1.15, holes = [];
      shots.forEach(function (s, n) { var u = out(on(t, s[2], s[2] + 70)); if (!u) return; var r = s[3] * Math.min(1, W / 2.2 + 0.12) * u * 1.05 + full, l = []; for (i = 0; i < 26; i++) { var a = i / 26 * 6.283 + n, f = i % 2 ? 0.72 + rnd(n * 30 + i) * 0.16 : 0.95 + rnd(n * 31 + i) * 0.35; l.push([s[0] * W + Math.cos(a) * r * f, m * Math.abs(s[1]) + s[1] * H * 0.86 + Math.sin(a) * r * f]); } holes.push(l); });
      function trace() { c.beginPath(); holes.forEach(function (l) { l.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); }); }
      if (holes.length) { c.lineJoin = 'miter'; [[0.34, 'rgba(0,0,10,.55)'], [0.17, '#6b4526'], [0.09, '#e2b27a']].forEach(function (s) { trace(); c.strokeStyle = s[1]; c.lineWidth = s[0]; c.stroke(); }); trace(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(); c.globalCompositeOperation = 'source-over'; }
      }
      // splinters off each hit, and the balls on their way in
      shots.forEach(function (s, n) {
        var hx = s[0] * W, hy = m * Math.abs(s[1]) + s[1] * H * 0.86, u = (t - s[2]) / 380, q = on(t, s[2] - 210, s[2] + 12);
        if (u > 0 && u < 1) for (i = 0; i < 12; i++) { var a = i * 0.5236 + n, r = 0.3 + u * (1 + rnd(i + n * 12) * 1.7); c.save(); c.globalAlpha = 1 - u; c.translate(hx + Math.cos(a) * r, hy + Math.sin(a) * r + u * u * 0.9); c.rotate(a + u * 9 * (i % 2 ? 1 : -1)); c.fillStyle = i % 3 ? '#1b3575' : '#e2b27a'; c.beginPath(); c.moveTo(-0.2, 0); c.lineTo(0.02, -0.055); c.lineTo(0.24, 0.02); c.lineTo(0, 0.05); c.fill(); c.restore(); }
        if (q > 0 && q < 1) { var z = 0.09 + 0.62 * Math.pow(q, 2.6), bx = hx * (0.55 + 0.45 * q), by = hy * (0.55 + 0.45 * q) - Math.sin(q * 3.14) * 0.35; g = c.createRadialGradient(bx - z * 0.35, by - z * 0.4, 0, bx, by, z); g.addColorStop(0, '#aab4c8'); g.addColorStop(0.3, '#3a4256'); g.addColorStop(1, '#05070d'); c.fillStyle = g; c.beginPath(); c.arc(bx, by, z, 0, 7); c.fill(); }
      });
      c.globalAlpha = 1 - on(t, 0, 120); if (c.globalAlpha) { c.fillStyle = '#000'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    });
    shots.forEach(function (s, i) { if (i < 7 || i === 10) k.shake(s[2]); }); reveal(k, 560, land + 60, '#fff,#cfe4ff 40%,#3f79d8 75%,#c8102e', 0.86, 1000, { ease: 'ease-out' });
  }, { hit: X.boom, lead: 1.3, fx: function (o, at, L) { function T(ms) { return at(ms / 1420); } times(6, function (i) { X.tom(o, T(70 + i * 38), 0.35, 200); X.clap(o, T(85 + i * 38), 0.16); }); X.rumble(o, T(180), 0.25, 0.4); [560, 660, 745, 820, 890, 950, 1000, 1045, 1085, 1120, 1150].forEach(function (t, i) { X.boom(o, T(t - 200), 0.26); X.whoosh(o, T(t - 190), 0.18, 0.3, 700, 2600, [0, i % 2 ? 0.7 : -0.7]); X.noise(o, T(t), 0.09, 0.4, 'bandpass', 1500, 500); X.tom(o, T(t), 0.4, 160); }); X.whoosh(o, T(1180), 0.26, 0.7, 400, 4200); } });

  // Showtime: searchlights sweep a closed curtain, meet in the middle, and it flies open on the logo
  add('LAL', 1300, function (k) {
    var land = 1300, open = 1040, half = Math.max(innerWidth / 2 + 40, 500 * k.zoom) / k.zoom, tall = innerHeight * 1.12 / k.zoom, mid = (innerHeight / 2 - k.top) / k.unit - 0.12, low = (innerHeight - k.top) / k.unit, hw = half * k.zoom / k.unit;
    [-1, 1].forEach(function (s) {
      var x = s * hw / 2;
      k.near(k.pic('curtain', half + 30, tall), 0, [[x, mid, 1, 0, 0], [x, mid, 1, 0, 1, 0.12], [x * 0.98, mid, 1, s * -0.5, 1, 0.45], [x, mid, 1, 0, 1, open / 1420], [x * 3.4, mid - 0.2, 1, s * -9]], 1420, 0, { under: true, flip: s > 0, gone: true, ease: 'ease-in-out' });
      // the beam hangs off its lamp, below the screen
      var beam = k.box(0, 0, ''), len = px(k, low + 3.4), bw = px(k, 1.5);
      beam.appendChild(k.box(bw, len, 'position:absolute;margin:' + -len * k.zoom + 'px 0 0 ' + -bw * k.zoom / 2 + 'px;clip-path:polygon(0 0,100% 0,56% 100%,44% 100%);background:linear-gradient(transparent,rgba(255,240,190,.5) 25%,rgba(255,252,235,.85))'));
      var a = Math.atan2(hw * 0.8, low + 0.3) * 57.3; k.near(beam, 0, [[s * hw * 0.8, low + 0.3, 1, s * 30, 0], [s * hw * 0.8, low + 0.3, 1, s * 26, 0.9, 0.12], [s * hw * 0.8, low + 0.3, 1, s * -(a + 18), 0.9, 0.42], [s * hw * 0.8, low + 0.3, 1, s * 14 - s * a * 0.4, 0.9, 0.66], [s * hw * 0.8, low + 0.3, 1, s * -a, 1, 0.84], [s * hw * 0.8, low + 0.3, 1, s * -a, 1, 0.95], [s * hw * 0.8, low + 0.3, 1, s * -a, 0]], land + 40, 0);
    });
    // marquee bulbs chase around the middle, then burst outward with the curtain
    times(24, function (i) { var a = i * 0.2618, x = Math.cos(a) * 1.35, y = Math.sin(a) * 1.35, f = [[x, y, 0.4, 0, 0]]; times(9, function (j) { f.push([x, y, (i + j) % 3 ? 0.8 : 1.35, 0, (i + j) % 3 ? 0.45 : 1, 0.12 + j * 0.085]); }); f.push([x * 2.8, y * 2.4, 1, 0, 0]); k.near(k.box(17, 17, 'border-radius:50%;background:radial-gradient(#fff,#ffd35c 60%,#e09a10);box-shadow:0 0 16px 4px rgba(255,200,60,.8)'), 0, f, 900, 520); });
    k.shake(open + 20); k.flash(land - 130); k.shake(land); k.ring(land, 14);
    burst(k, 26, function (i) { return k.box(12 + i % 3 * 5, 20, 'background:' + ['#fdb927', '#8b4fd0', '#fff'][i % 3]); }, 2.9, 790, land - 20, { drop: 1.2 });
    k.logo([[0, 0, 0.2, 0, 0], [0, 0, 1.4, 0, 1, 0.5], [0, 0, 0.94, 0, 1, 0.78], [0, 0]], 420, land - 190);
  }, { hit: function () {}, lead: 2, fx: function (o, at, L) { times(26, function (i, t) { X.snare(o, at(0.02 + t * 0.76), 0.12 + t * 0.3); }); X.whoosh(o, at(0.12), 0.4, 0.3, 400, 1200, [-0.8, 0.8]); X.whoosh(o, at(0.45), 0.4, 0.3, 400, 1200, [0.8, -0.8]); X.noise(o, at(0.8), 0.3, 0.8, 'bandpass', 700, 2600, { a: 0.1 }); X.crash(o, at(0.8), 0.5); } });

  // stars rush in and join up into a giant bear, it rears up and roars, and comes down on the middle of the screen in a burst of light with the logo in it
  add('MEM', 1880, function (k) {
    var land = 1880, rise = 880, slam = 1650, down = 1790, body = document.createElement('canvas'), b = body.getContext('2d'); body.width = 900; body.height = 900;
    // The bear from the side, facing right, its back feet at 0, 0. up: 0 on all fours, 1 standing. roar opens its mouth. Returns where its stars go.
    function bear(c, up, roar) {
      function mix(a, b) { return a + (b - a) * up; }
      function limb(p) { for (var i = 0; i < p.length - 1; i++) { var a = p[i], e = p[i + 1], d = Math.atan2(e[1] - a[1], e[0] - a[0]) + 1.5708, u = Math.cos(d), v = Math.sin(d); c.beginPath(); c.arc(a[0], a[1], a[2], 0, 7); c.fill(); c.beginPath(); c.moveTo(a[0] + u * a[2], a[1] + v * a[2]); c.lineTo(e[0] + u * e[2], e[1] + v * e[2]); c.lineTo(e[0] - u * e[2], e[1] - v * e[2]); c.lineTo(a[0] - u * a[2], a[1] - v * a[2]); c.fill(); c.beginPath(); c.arc(e[0], e[1], e[2], 0, 7); c.fill(); } }
      var turn = mix(-0.05, -1.3), hip = [mix(0, 0.05), mix(-0.95, -1.05)]; function on(l, side) { return [hip[0] + Math.cos(turn) * l - Math.sin(turn) * side, hip[1] + Math.sin(turn) * l + Math.cos(turn) * side]; }
      function P(p, r) { return [p[0], p[1], r]; }
      var mid = on(0.85, -0.04), sh = on(1.6, -0.06), hump = on(1.62, -0.4), neck = on(2.02, mix(-0.08, 0.02)), look = mix(0.28, -0.3 - roar * 0.25), hd = on(mix(2.42, 2.42), mix(0.02, 0.2)), nose = [hd[0] + Math.cos(look) * 0.62, hd[1] + Math.sin(look) * 0.62], jaw = [hd[0] + Math.cos(look + 0.3 + roar * 0.75) * 0.5, hd[1] + Math.sin(look + 0.3 + roar * 0.75) * 0.5], brow = [hd[0] + Math.cos(look - 1.15) * 0.3, hd[1] + Math.sin(look - 1.15) * 0.3], ear = [hd[0] + Math.cos(look - 1.95) * 0.42, hd[1] + Math.sin(look - 1.95) * 0.42];
      function leg(from, a, l, r, foot) { var p = [P(from, r[0])], x = from[0], y = from[1]; a.forEach(function (v, i) { x += Math.cos(v) * l[i]; y += Math.sin(v) * l[i]; p.push([x, y, r[i + 1]]); }); p.push([x + Math.cos(foot) * 0.27, y + Math.sin(foot) * 0.27, r[a.length] * 0.72]); limb(p); return p; }
      var h1 = leg(on(-0.02, 0.1), [mix(1.25, 0.95), mix(1.85, 2.05)], [0.55, 0.5], [0.46, 0.27, 0.19], 0.05), h2 = leg(on(0.02, 0.12), [mix(1.75, 1.35), mix(1.75, 1.95)], [0.52, 0.48], [0.44, 0.26, 0.19], 0.05), f1 = leg(on(1.55, 0.16), [mix(1.5, 0.35), mix(1.6, -0.35)], [0.58, 0.5], [0.36, 0.23, 0.19], mix(0.05, 0.5)), f2 = leg(on(1.5, 0.18), [mix(1.75, 0.75), mix(1.35, 0.15)], [0.56, 0.5], [0.36, 0.23, 0.19], mix(0.05, 0.9));
      limb([P(hip, 0.56), P(mid, 0.6), P(sh, 0.58), P(neck, 0.44), P(hd, 0.37)]); limb([P(sh, 0.4), P(hump, 0.32), P(neck, 0.38)]); limb([P(hd, 0.32), P(nose, 0.15)]); limb([P(hd, 0.26), P(jaw, 0.09)]); limb([P(ear, 0.13), P(ear, 0.13)]);
      // claws
      [f1, f2].forEach(function (f) { var q = f[3], w = f[2], d = Math.atan2(q[1] - w[1], q[0] - w[0]); for (var i = -1; i < 2; i++) { c.beginPath(); c.moveTo(q[0] + Math.cos(d + i * 0.7 - 0.25) * 0.12, q[1] + Math.sin(d + i * 0.7 - 0.25) * 0.12); c.lineTo(q[0] + Math.cos(d + i * 0.35) * 0.34, q[1] + Math.sin(d + i * 0.35) * 0.34); c.lineTo(q[0] + Math.cos(d + i * 0.7 + 0.25) * 0.12, q[1] + Math.sin(d + i * 0.7 + 0.25) * 0.12); c.fill(); } });
      var tail = on(-0.5, -0.2), rump = on(-0.1, -0.5), back = on(0.8, -0.58), belly = on(0.85, 0.5);
      return { eye: [hd[0] + Math.cos(look - 0.62) * 0.24, hd[1] + Math.sin(look - 0.62) * 0.24], paw: f1[3], p: [tail, rump, back, hump, ear, brow, nose, hd, jaw, neck, f1[1], f1[2], f1[3], f2[1], f2[2], f2[3], belly, h2[1], h2[2], h2[3], h1[1], h1[2], h1[3]] };
    }
    var lines = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [3, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [13, 16], [16, 17], [17, 18], [18, 19], [0, 20], [20, 21], [21, 22], [20, 17], [2, 16]];
    film(k, down + 330, function (c, t, W, H, m) {
      var D = Math.hypot(W, H) + 0.2, i, g, x, y, up = on(t, rise, rise + 400), fall = Math.pow(on(t, slam, down), 1.8), burst = on(t, down, down + 260), come = out(on(t, 60, 560)), roar = on(t, rise + 330, rise + 460); up = up * up * (3 - 2 * up) * (1 - fall);
      c.globalAlpha = 1; g = c.createRadialGradient(0, m * 0.6, 0, 0, m * 0.6, D); g.addColorStop(0, '#2a3f86'); g.addColorStop(0.5, '#121a4a'); g.addColorStop(1, '#04061a'); c.fillStyle = g; c.fillRect(-W - 0.1, m - H - 0.2, W * 2 + 0.2, H * 2 + 0.4);
      // the sky: it rushes past, then settles
      for (i = 0; i < 230; i++) { var an = i * 2.4, d = Math.sqrt(rnd(i)) * D * (0.35 + 0.65 * come), len = (1 - come) * d * 0.55; x = Math.cos(an) * d; y = m * 0.6 + Math.sin(an) * d; c.fillStyle = c.strokeStyle = i % 9 === 0 ? '#f5b112' : i % 3 ? '#cfe0ff' : '#7f9fe0'; var r = 0.012 + rnd(i + 5) * 0.022; if (len > 0.03) { c.lineWidth = r * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * len, y + Math.sin(an) * len); c.stroke(); } else { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
      // how big it is, and where its back feet stand. It leans in as it comes down, so its paws land in the middle.
      var s = Math.min(1.12, W * 0.49, H * 0.5), z = s + (Math.min(1.15 * s, H * 0.45) - s) * up + 0.5 * s * fall, X0 = -1.25 * s, Y0 = m * 0.75 + 1.35 * s; Y0 += (Math.min(m + H * 0.92, m * 0.75 + 2 * s) - Y0) * up;
      // the body: its shape filled with soft light
      b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, 900, 900); b.setTransform(180, 0, 0, 180, 250, 820); b.globalCompositeOperation = 'source-over'; b.fillStyle = '#fff'; var B = bear(b, up, roar * (1 - fall)); X0 += (-B.paw[0] * z - X0) * fall; Y0 += (0.6 - B.paw[1] * z - Y0) * fall; b.globalCompositeOperation = 'source-in'; g = b.createLinearGradient(0, -3.6, 1.5, 0.3); g.addColorStop(0, '#c4d8ff'); g.addColorStop(0.45, '#6f8fd6'); g.addColorStop(1, '#2c418c'); b.fillStyle = g; b.fillRect(-2, -5, 6, 6);
      var show = on(t, 480, 800); if (burst < 0.6) { c.globalAlpha = 0.85 * show * (1 - burst); c.drawImage(body, X0 - 250 / 180 * z, Y0 - 820 / 180 * z, 5 * z, 5 * z); } c.globalAlpha = 1 - on(burst, 0, 0.5);
      var stars = B.p.map(function (p) { return [X0 + p[0] * z, Y0 + p[1] * z]; });
      // its stars fly in from all over, and the lines run from one to the next
      var spots = stars.map(function (p, n) { var q = out(on(t, 60 + n * 10, 420 + n * 10)), a = n * 2.4; return [p[0] + Math.cos(a) * D * (1 - q), p[1] + Math.sin(a) * D * (1 - q), q]; });
      c.lineCap = 'round'; [[0.075, 'rgba(93,140,255,.4)'], [0.022, '#eaf2ff']].forEach(function (w) { c.lineWidth = w[0]; c.strokeStyle = w[1]; c.beginPath(); lines.forEach(function (l, n) { var q = on(t, 400 + n * 13, 540 + n * 13), a = spots[l[0]], e = spots[l[1]]; if (!q) return; c.moveTo(a[0], a[1]); c.lineTo(a[0] + (e[0] - a[0]) * q, a[1] + (e[1] - a[1]) * q); }); c.stroke(); });
      spots.forEach(function (p, n) { if (!p[2]) return; var r = 0.2 + 0.05 * Math.sin(t / 50 + n); g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, '#fff'); g.addColorStop(0.2, 'rgba(215,230,255,.95)'); g.addColorStop(1, 'rgba(93,140,255,0)'); c.fillStyle = g; c.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); });
      if (show) { x = X0 + B.eye[0] * z; y = Y0 + B.eye[1] * z; r = 0.26 * z * (1 + roar * 0.6); g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#ffc83a'); g.addColorStop(1, 'rgba(245,150,18,0)'); c.save(); c.globalAlpha *= show; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
      // the roar, in rings
      for (i = 0; i < 5; i++) { var u = (t - rise - 380 - i * 75) / 460; if (u <= 0 || u >= 1) continue; x = X0 + B.p[6][0] * z; y = Y0 + B.p[6][1] * z; c.strokeStyle = 'rgba(200,220,255,' + 0.75 * (1 - u) + ')'; c.lineWidth = 0.07 * (1 - u) + 0.01; c.beginPath(); c.arc(x, y, 0.2 + u * 3.4, 0, 7); c.stroke(); }
      // where it lands, the sky opens
      if (burst) {
        r = 0.1 + (0.35 * burst + 0.65 * burst * burst) * D * 1.5; c.globalAlpha = 1; g = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.35); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(170,200,255,.85)'); g.addColorStop(1, 'rgba(93,140,255,0)'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
        c.globalCompositeOperation = 'destination-out'; g = c.createRadialGradient(0, 0, r * 0.72, 0, 0, r); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); c.globalCompositeOperation = 'source-over';
        u = on(t, down, down + 320); for (i = 0; i < 70; i++) { an = i * 2.4; d = 0.5 + out(u) * (0.8 + rnd(i) * D); c.globalAlpha = 1 - u; c.strokeStyle = i % 4 ? '#3f62b8' : '#f5b112'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(Math.cos(an) * d, Math.sin(an) * d); c.lineTo(Math.cos(an) * (d + 0.28 * (1 - u)), Math.sin(an) * (d + 0.28 * (1 - u))); c.stroke(); }
      }
      c.globalAlpha = 1 - on(t, 0, 130); if (c.globalAlpha) { c.fillStyle = '#000'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    });
    k.shake(down); k.shake(down + 90); reveal(k, down, land + 80, '#fff,#c3d6f8 30%,#5d76a9 70%,#1b2658', 0.55, 480);
  }, { hit: X.boom, lead: 1.25, animal: ['bear', 0.56], fx: function (o, at) { function T(ms) { return at(ms / 1880); } X.whoosh(o, T(0), 0.55, 0.7, 3000, 500); times(12, function (i) { X.ping(o, T(130 + i * 34), 0.2); }); X.sparkle(o, T(410), 18, 0.45, 0.4); X.rumble(o, T(880), 0.5, 0.3); X.whoosh(o, T(1640), 0.15, 0.8, 400, 2600); X.kick(o, T(1790), 0.9); X.sparkle(o, T(1805), 18, 0.6, 0.45); } });

  // a giant match strikes across the matchbox, flares up, and the whole screen burns away like paper from in front of the logo
  add('MIA', 1310, function (k) {
    var land = 1310, lit = 520, burn = 700, box = document.createElement('canvas'), b = box.getContext('2d'), i, j;
    // the side of the matchbox: a pattern of dots on dark red-brown, repeated
    box.width = box.height = 240; b.fillStyle = '#4a1420'; b.fillRect(0, 0, 240, 240); for (i = 0; i < 700; i++) { b.fillStyle = i % 2 ? 'rgba(0,0,0,.25)' : 'rgba(255,140,110,.13)'; b.fillRect(rnd(i) * 240, rnd(i + 900) * 240, 3, 3); }
    for (i = 0; i < 5; i++) for (j = 0; j < 8; j++) { var X0 = i * 60 + (j % 2) * 30, Y0 = j * 30 + 15; b.fillStyle = '#210509'; b.beginPath(); b.moveTo(X0, Y0 - 12); b.lineTo(X0 + 21, Y0); b.lineTo(X0, Y0 + 12); b.lineTo(X0 - 21, Y0); b.fill(); b.strokeStyle = 'rgba(255,130,100,.28)'; b.lineWidth = 1.5; b.beginPath(); b.moveTo(X0 - 21, Y0); b.lineTo(X0, Y0 - 12); b.lineTo(X0 + 21, Y0); b.stroke(); }
    film(k, land + 380, function (c, t, W, H, m) {
      var D = Math.hypot(W, H) + 0.2, i, j, g, a = 1 - on(t, land + 60, land + 380);
      var heat = on(t, lit, lit + 130), P = 2;
      c.globalAlpha = 1; if (t < land) {
      for (i = Math.floor(-W / P); i * P < W; i++) for (j = Math.floor((m - H - 0.2) / P); j * P < m + H + 0.2; j++) c.drawImage(box, i * P, j * P, P + 0.01, P + 0.01);
      // where the head of the match is: it scrapes up across the screen, swings back and holds under the middle
      var s = on(t, 90, 430), e = s * s * (3 - 2 * s), back = out(on(t, 430, 640)), x0 = -W - 0.5, y0 = m + H * 0.5, x1 = W * 0.78, y1 = m * 0.4 - H * 0.42, hx = x0 + (x1 - x0) * e, hy = y0 + (y1 - y0) * e; hx += (0 - hx) * back; hy += (0.35 - hy) * back;
      // the dark around it, and the light of the flame
      var r = 0.7 + 0.8 * s + heat * D * (0.75 + 0.05 * Math.sin(t / 17)); g = c.createRadialGradient(hx, hy, 0, hx, hy, r + 0.4); g.addColorStop(0, 'rgba(255,170,70,' + 0.55 * heat + ')'); g.addColorStop(0.5, 'rgba(60,8,12,' + (0.35 - 0.2 * heat) + ')'); g.addColorStop(1, 'rgba(0,0,0,.82)'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      // the scratch it leaves, still hot
      if (s) { c.lineCap = 'round'; [[0.26, 'rgba(255,80,20,.35)'], [0.12, 'rgba(255,170,60,.8)'], [0.05, '#fff6d0']].forEach(function (l) { c.save(); c.globalAlpha *= 1 - on(t, 480, 820); c.strokeStyle = l[1]; c.lineWidth = l[0]; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e); c.stroke(); c.restore(); }); }
      for (i = 0; i < 90; i++) { var born = 110 + i * 3.6, u = (t - born) / (240 + rnd(i) * 240); if (u < 0 || u > 1) continue; var q = on(born, 90, 430); q = q * q * (3 - 2 * q); var sx = x0 + (x1 - x0) * q, sy = y0 + (y1 - y0) * q, an = -2.6 + (rnd(i + 4) - 0.5) * 2.6, v = 1 + rnd(i + 8) * 2.4; c.strokeStyle = i % 3 ? '#ffc14a' : '#fff'; c.lineWidth = 0.035 * (1 - u); c.beginPath(); c.moveTo(sx + Math.cos(an) * v * u, sy + Math.sin(an) * v * u + 1.8 * u * u); c.lineTo(sx + Math.cos(an) * v * (u + 0.09), sy + Math.sin(an) * v * (u + 0.09) + 1.8 * (u + 0.09) * (u + 0.09)); c.stroke(); }
      // the match and its flame
      var gone = Math.pow(on(t, 800, 1080), 2);
      if (gone < 1) {
        c.save(); c.translate(hx, hy + gone * (H * 2 + 2)); c.rotate(-0.55 + 0.5 * back + gone * 0.7); g = c.createLinearGradient(-0.16, 0, 0.16, 0); g.addColorStop(0, '#8a5a2a'); g.addColorStop(0.4, '#ffdca0'); g.addColorStop(1, '#a9713a'); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-0.02, 0.1, 0.32, D * 2); c.fillStyle = g; c.fillRect(-0.15, 0, 0.3, D * 2); g = c.createLinearGradient(0, 0, 0, 1.3); g.addColorStop(0, 'rgba(20,8,4,' + 0.95 * heat + ')'); g.addColorStop(1, 'rgba(20,8,4,0)'); c.fillStyle = g; c.fillRect(-0.15, 0, 0.3, 1.3);
        g = c.createRadialGradient(-0.09, -0.12, 0, 0, 0, 0.36); g.addColorStop(0, heat ? '#fff3b0' : '#ff7a6a'); g.addColorStop(0.4, heat ? '#ff8a2a' : '#d0122c'); g.addColorStop(1, heat ? '#7a1a08' : '#6a0416'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 0.25, 0.34, 0, 0, 7); c.fill(); c.restore();
        if (heat) [[1, '#ff3d12', 0.75], [0.76, '#ff9a1f', 0.9], [0.5, '#ffe27a', 1], [0.28, '#fff', 1]].forEach(function (f, n) { var pop = 1 + 0.9 * Math.sin(on(t, lit, lit + 200) * 3.14), w = 0.62 * f[0] * heat * pop, h = 2.1 * f[0] * heat * pop, wag = Math.sin(t / 34 + n) * 0.16; c.save(); c.globalAlpha *= f[2]; c.translate(hx, hy + gone * (H * 2 + 2) + 0.2); c.fillStyle = f[1]; c.beginPath(); c.moveTo(0, 0.25); c.bezierCurveTo(-w * 1.5, 0.1, -w * 0.9, -h * 0.5, wag, -h); c.bezierCurveTo(w * 0.8, -h * 0.55, w * 1.5, 0.1, 0, 0.25); c.fill(); c.restore(); });
      }
      }
      // holes burn through and run together. Behind them: the heat, and the logo.
      if (t < burn) return;
      var holes = [[0, -0.55, 0, 1], [-W * 0.62, m - H * 0.35, 130, 0.8], [W * 0.6, m + H * 0.32, 190, 0.8], [W * 0.5, m - H * 0.62, 260, 0.7], [-W * 0.55, m + H * 0.6, 300, 0.7]].map(function (h, n) { var q = on(t, burn + h[2], land), r = (0.15 * q + 0.85 * q * q) * D * 1.5 * h[3], l = []; if (!r) return l; for (i = 0; i < 64; i++) { var a = i / 64 * 6.283, f = 1 + 0.13 * Math.sin(a * 5 + n * 2 + t / 300) + 0.07 * Math.sin(a * 11 + n) + 0.05 * Math.sin(a * 23 + n * 3 - t / 200); l.push([h[0] + Math.cos(a) * r * f, h[1] + Math.sin(a) * r * f]); } return l; });
      function trace() { c.beginPath(); holes.forEach(function (l) { l.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); }); }
      if (t < land) { c.lineJoin = 'round'; [[0.62, 'rgba(12,2,2,.55)'], [0.42, '#0d0303'], [0.2, '#c22a08'], [0.11, '#ff9a24'], [0.05, '#fff0b0']].forEach(function (s) { trace(); c.strokeStyle = s[1]; c.lineWidth = s[0]; c.stroke(); });
      trace(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(); c.globalCompositeOperation = 'source-over'; }
      // embers
      for (i = 0; i < 60; i++) { u = ((t - burn) / 700 + rnd(i)) % 1; if (t - burn < rnd(i) * 300) continue; c.globalAlpha = a * (1 - u); c.fillStyle = i % 2 ? '#ffb43a' : '#ff5a1c'; c.beginPath(); c.arc((rnd(i + 3) * 2 - 1) * W + Math.sin(u * 7 + i) * 0.2, m + H * (1.1 - u * 2.1 * (0.5 + rnd(i + 5) * 0.6)), 0.02 + rnd(i + 6) * 0.035, 0, 7); c.fill(); }
    });
    k.shake(lit); reveal(k, burn, land + 60, '#fffbe0,#ffd45a 35%,#ff7a1c 70%,#c4141c', 0.86, 760, { ease: 'ease-out' });
  }, { hit: X.crash, lead: 1.2, fx: function (o, at, L) { X.noise(o, at(0.06), 0.34, 1.1, 'bandpass', 1400, 5200, { a: 0.05, q: 1.5, pan: [-0.9, 0.7] }); times(18, function (i) { X.noise(o, at(0.06) + i * 0.018, 0.012, 0.5, 'highpass', 3000); }); X.noise(o, at(0.325), 0.5, 1, 'lowpass', 3400, 260, { a: 0.03 }); X.boom(o, at(0.33), 0.45); X.sizzle(o, at(0.45), L * 0.5, 0.5); X.noise(o, at(0.45), L * 0.52, 0.7, 'bandpass', 240, 900, { a: L * 0.35 }); times(20, function (i, t) { X.noise(o, at(0.46 + t * 0.5 + rnd(i) * 0.02), 0.012, 0.5, 'highpass', 2400); }); } });

  // deer leap across a giant sunset, and the great buck rises over the ridge into the sun, which opens up and turns into the logo's light
  add('MIL', 1230, function (k) {
    var land = 1230, L = k.size / k.unit, dark;
    // a leaping buck from the side as one flat shape, 3 units long. q: 0 taking off, 1 stretched out, 2 coming down
    function buck(c, x, y, s, q, tilt) {
      function limb(p) { for (var i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1], d = Math.atan2(b[1] - a[1], b[0] - a[0]) + 1.5708, u = Math.cos(d), v = Math.sin(d); c.beginPath(); c.arc(a[0], a[1], a[2], 0, 7); c.fill(); c.beginPath(); c.moveTo(a[0] + u * a[2], a[1] + v * a[2]); c.lineTo(b[0] + u * b[2], b[1] + v * b[2]); c.lineTo(b[0] - u * b[2], b[1] - v * b[2]); c.lineTo(a[0] - u * a[2], a[1] - v * a[2]); c.fill(); c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill(); } }
      // each leg: where it joins, then the angle of its three bones in the three poses
      function leg(x, y, r, len, poses) { var i = Math.min(1, Math.floor(q)), f = q - i, p = [[x, y, r[0]]]; f = f * f * (3 - 2 * f); for (var b = 0; b < 3; b++) { var a = poses[i][b] + (poses[i + 1][b] - poses[i][b]) * f; x += Math.cos(a) * len[b]; y += Math.sin(a) * len[b]; p.push([x, y, r[b + 1]]); } limb(p); }
      c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.fillStyle = '#04140c';
      var hind = [0.24, 0.1, 0.045, 0.04], fore = [0.17, 0.075, 0.04, 0.036];
      leg(-0.68, 0.02, hind, [0.52, 0.5, 0.46], [[2.1, 2.5, 2.2], [2.75, 3.0, 2.75], [1.5, 2.6, 1.7]]); leg(-0.62, 0.04, hind, [0.52, 0.5, 0.46], [[1.9, 2.4, 2.0], [2.55, 2.95, 2.6], [1.1, 2.4, 1.4]]);
      leg(0.5, 0.12, fore, [0.42, 0.42, 0.36], [[0.5, 2.3, 2.7], [0.15, 0.55, 0.9], [0.9, 1.1, 1.2]]); leg(0.44, 0.14, fore, [0.42, 0.42, 0.36], [[0.8, 2.6, 2.9], [0.45, 0.9, 1.4], [1.15, 1.35, 1.4]]);
      c.beginPath(); c.moveTo(-0.92, -0.08); c.bezierCurveTo(-0.85, -0.34, -0.4, -0.3, -0.05, -0.24); c.bezierCurveTo(0.25, -0.22, 0.42, -0.34, 0.58, -0.6); c.lineTo(0.84, -0.98); c.lineTo(1.1, -0.8); c.bezierCurveTo(1.02, -0.5, 0.92, -0.2, 0.76, 0.1); c.bezierCurveTo(0.6, 0.38, 0.3, 0.36, 0, 0.27); c.bezierCurveTo(-0.3, 0.2, -0.5, 0.2, -0.7, 0.24); c.bezierCurveTo(-0.92, 0.2, -0.98, 0.1, -0.92, -0.08); c.fill();
      limb([[0.95, -0.95, 0.15], [1.18, -0.86, 0.105], [1.4, -0.75, 0.065]]); // head
      c.beginPath(); c.moveTo(0.86, -1.02); c.quadraticCurveTo(0.6, -1.24, 0.5, -1.12); c.quadraticCurveTo(0.6, -0.96, 0.84, -0.94); c.fill(); // ear
      c.beginPath(); c.moveTo(-0.88, -0.12); c.quadraticCurveTo(-1.1, -0.42, -1.2, -0.38); c.quadraticCurveTo(-1.14, -0.12, -0.9, 0.06); c.fill(); // tail
      // antlers: a beam that sweeps back and then forward, with points standing up from it
      [[0, 1], [0.13, 0.94]].forEach(function (o) { var X = o[0], z = o[1]; function p(a, b, r) { return [0.93 + X + a * z, -1.05 + b * z, r]; } limb([p(0, 0, 0.045), p(-0.16, -0.26, 0.042), p(-0.2, -0.54, 0.038), p(-0.06, -0.8, 0.032), p(0.2, -0.96, 0.012)]); limb([p(-0.08, -0.13, 0.034), p(0.16, -0.32, 0.01)]); limb([p(-0.19, -0.44, 0.032), p(0.1, -0.66, 0.01)]); limb([p(-0.18, -0.58, 0.03), p(-0.28, -0.96, 0.01)]); limb([p(-0.06, -0.8, 0.026), p(-0.06, -1.1, 0.01)]); });
      c.restore();
    }
    reveal(k, land - 60, land + 80, '#fffbe6,#ffe9ae 30%,#5fae62 72%,#00471b', 1, 150, { fade: true, ease: 'linear' });
    film(k, land + 200, function (c, t, W, H, m) {
      var D = Math.hypot(W, H) + 0.2, i, g, R = Math.min(1.9, W * 1.08), ground = Math.min(1.25, m + H * 0.62), open = on(t, land - 60, land + 190); c.globalAlpha = 1;
      function hill(y, bend, col, trees) { c.fillStyle = col; c.beginPath(); c.moveTo(-W - 0.2, m + H + 0.3); for (var i = 0; i <= 60; i++) { var x = -W - 0.1 + i / 60 * (W * 2 + 0.2); c.lineTo(x, y + Math.sin(x * 0.9 + bend) * 0.14 + x * x * 0.02); } c.lineTo(W + 0.2, m + H + 0.3); c.fill(); if (trees) for (i = 0; i < 26; i++) { x = (rnd(i + bend) * 2 - 1) * (W + 0.3); if (Math.abs(x) < R * 0.75) continue; var h = 0.5 + rnd(i + 9) * 0.6, b = y + Math.sin(x * 0.9 + bend) * 0.14 + x * x * 0.02 + 0.08; c.beginPath(); for (var j = 0; j < 4; j++) { var w = h * (0.13 + j * 0.055), q = b - h + j * h * 0.22; c.moveTo(x, q); c.lineTo(x + w, q + h * 0.36); c.lineTo(x - w, q + h * 0.36); } c.fill(); } }
      g = c.createLinearGradient(0, m - H, 0, ground + 0.3); g.addColorStop(0, '#062a1c'); g.addColorStop(0.35, '#1f6a3c'); g.addColorStop(0.68, '#f08a2c'); g.addColorStop(1, '#ffd36a'); c.fillStyle = g; c.fillRect(-W - 0.1, m - H - 0.2, W * 2 + 0.2, H * 2 + 0.4);
      // the sun, and thin clouds across it
      g = c.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 2); g.addColorStop(0, 'rgba(255,225,130,.85)'); g.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = g; c.fillRect(-W, m - H, W * 2, H * 2); g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#ffcf62'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      for (i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(255,205,130,.5)' : 'rgba(210,95,40,.4)'; c.beginPath(); c.ellipse((rnd(i) * 2 - 1) * W + t / 2600, m - H * 0.75 + i * H * 0.13, 0.7 + rnd(i + 3) * 0.9, 0.035 + rnd(i + 5) * 0.03, 0, 0, 7); c.fill(); }
      hill(ground - 0.32, 2, '#7a4a1c', true);
      // the small ones, far off
      function leap(born, ms, s, base, high) { var u = (t - born) / ms; if (u <= 0 || u >= 1) return; buck(c, -W - 1.7 * s + (W * 2 + 3.4 * s) * u, base - Math.sin(u * 3.1416) * high, s, u * 2, -0.42 + u * 0.8); }
      leap(30, 620, 0.5, ground - 0.45, 0.95); leap(170, 620, 0.44, ground - 0.42, 0.8); leap(300, 600, 0.5, ground - 0.45, 1);
      // the great buck comes up behind the ridge, antlers first
      var up = on(t, 640, land - 90), y = (1 - up * up * (3 - 2 * up)) * (ground + L * 0.62); if (!dark) dark = flat(k.mark); if (dark && up) put(c, dark, 1, 0, 0, y, L, 0, 1);
      hill(ground, 0, '#062014', true);
      for (i = 0; i < 80; i++) { g = (i / 79 * 2 - 1) * W; c.strokeStyle = '#062014'; c.lineWidth = 0.03; c.beginPath(); q = ground + Math.sin(g * 0.9) * 0.14 + g * g * 0.02; c.moveTo(g, q + 0.05); c.lineTo(g + 0.06 + 0.04 * Math.sin(t / 90 + i), q - 0.08 - rnd(i) * 0.16); c.stroke(); }
      var q; leap(400, 560, Math.min(1.15, W * 0.55), ground + 0.4, 1.15);
      // the sun opens up over everything
      if (open) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, R + open * open * (D * 1.1 - R), 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; if (dark && t < land + 60) put(c, dark, 1, 0, 0, 0, L, 0, 1 - on(t, land + 30, land + 60)); }
      c.globalAlpha = 1 - on(t, 0, 130); if (c.globalAlpha) { c.fillStyle = '#000'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    }, { under: true });
    k.shake(960);
  }, { hit: X.step, lead: 1.4, fx: function (o, at) { function T(ms) { return at(ms / 1230); } X.noise(o, T(0), 1, 0.25, 'bandpass', 500, 1100, { a: 0.3 }); [30, 170, 300, 400].forEach(function (t, i) { X.hoof(o, T(t + 20), 0.6 + (i === 3) * 0.5); X.hoof(o, T(t + 75), 0.6 + (i === 3) * 0.5); X.whoosh(o, T(t + 120), 0.35, 0.35 + (i === 3) * 0.4, 500, 1800, [-0.7, 0.7]); }); X.hoof(o, T(950), 1.2); X.hoof(o, T(1000), 1); X.note(o, T(700), 98, 0.6, 0.3, { type: 'sawtooth', a: 0.4, to: 196, lp: [300, 1800] }); X.sparkle(o, T(1170), 12, 0.5, 0.3); } });

  // a wolf in front of a huge cartoon moon lifts its head and howls at the sky; the pack's eyes light up in the black ground, rush past you, and the last ring of the howl opens on the logo
  add('MIN', 1860, function (k) {
    var land = 1860, lift = 420, howl = 740, dark = 1220, open = 1480, ink = '#040d18', pack = [];
    [[-0.8, 0.3, 0.62], [0.78, 0.26, 0.6], [-0.4, 0.42, 0.8], [0.5, 0.5, 0.85], [-0.9, 0.84, 0.95], [0.9, 0.8, 0.9], [0.06, 0.82, 1.05], [-0.62, 0.78, 0.8], [0.64, 0.86, 0.8], [-0.14, 0.4, 0.62], [0.25, 0.34, 0.6], [-0.3, 0.92, 0.9], [0.36, 0.92, 0.9]].forEach(function (p, i) { pack.push({ x: p[0], y: p[1], z: p[2], at: 860 + i * 38 }); });
    // the wolf sitting, facing right, its paws at y = 0, about 1.75 tall. up: 0 looking ahead, 1 nose to the sky. jaw: how far its mouth is open
    function wolf(c, up, jaw, t) {
      path(c, ink, 'M-.42 -.3C-.7 -.3 -.86 -.16 -1.1 -.18C-1.22 -.19 -1.3 -.26 -1.38 -.34C-1.36 -.1 -1.2 .04 -.96 .05C-.76 .06 -.6 .03 -.4 0Z');
      path(c, ink, 'M.02 -1.24C-.2 -1.08 -.4 -.86 -.52 -.6C-.62 -.38 -.62 -.12 -.54 0L.04 0C.08 -.05 .04 -.1 -.02 -.11L.12 -.34L.17 -.1L.16 0L.46 0C.5 -.06 .44 -.1 .36 -.11L.4 -.42C.5 -.56 .55 -.74 .53 -.92L.48 -1.24Z');
      // the neck stretches as the head goes up
      var hx = mix(0.44, 0.33, up), hy = mix(-1.3, -1.52, up), a = -up * 1.02;
      poly(c, ink, [[-0.06, -1.14], [mix(0, -0.1, up), mix(-1.22, -1.26, up)], [mix(0.02, 0, up), hy + 0.12], [hx - 0.22, hy + 0.04], [hx, hy - 0.1], [hx + 0.16, hy + 0.14], [0.6, -1.1], [0.55, -1], [0.62, -0.88], [0.53, -0.84], [0.57, -0.7], [0.45, -0.64], [0.1, -0.8]]);
      [[-0.09, -1.12], [-0.2, -0.98], [-0.32, -0.82]].forEach(function (p) { poly(c, ink, [[p[0] - 0.09, p[1] + 0.02], [p[0] + 0.12, p[1] - 0.12], [p[0] + 0.1, p[1] + 0.16]]); });
      c.save(); c.translate(hx, hy); c.rotate(a);
      path(c, ink, 'M-.2 -.1C-.24 -.24 -.24 -.38 -.2 -.48C-.09 -.42 0 -.34 .05 -.22Z'); path(c, ink, 'M-.04 -.16C-.05 -.28 -.02 -.38 .03 -.46C.11 -.38 .15 -.29 .16 -.18Z');
      c.save(); c.translate(0.1, 0.06); c.rotate(jaw * 0.55); path(c, ink, 'M-.2 -.1L.12 -.04L.37 -.03C.42 0 .41 .07 .36 .09L.12 .14L.04 .24L-.02 .15L-.12 .26L-.18 .14Z'); poly(c, ink, [[0.31, 0], [0.34, -0.07], [0.37, 0]]); c.restore();
      path(c, ink, 'M-.3 .24C-.34 -.04 -.22 -.28 .02 -.29C.14 -.29 .21 -.23 .26 -.16L.5 -.115C.58 -.12 .62 -.06 .59 -.01C.57 .03 .52 .04 .5 .045L.47 .13L.43 .055L.22 .07L.08 .2Z');
      c.restore();
      return [hx + 0.62 * Math.cos(a), hy + 0.62 * Math.sin(a)];
    }
    // a pine, h tall, its foot at x, y
    function pine(c, col, x, y, h) { for (var j = 0; j < 4; j++) poly(c, col, [[x, y - h * (1 - j * 0.2)], [x + h * (0.1 + j * 0.045), y - h * (0.68 - j * 0.2)], [x - h * (0.1 + j * 0.045), y - h * (0.68 - j * 0.2)]]); c.fillStyle = col; c.fillRect(x - h * 0.02, y - h * 0.1, h * 0.04, h * 0.14); }
    reveal(k, open, land + 40, '#fff,#e6ffd0 30%,#78be20 72%,#236192', 0.7, 460, { at: open + 40 });
    film(k, land + 60, function (c, t, W, H, m) {
      var i, s = Math.min(1.12, W / 1.6), r = 1.28 * s, gy = Math.min(1.12 * s, m + H - 0.98 * s), my = gy - 1.36 * s, D = Math.hypot(W, H + Math.abs(m)) + 0.4, night = on(t, dark, dark + 170), up = ease(on(t, lift, howl - 30)), dip = Math.sin(on(t, lift - 130, lift + 110) * 3.14), jaw = ease(on(t, howl - 90, howl + 40)), g = Math.pow(on(t, open, land), 1.5) * D;
      // where the black ground starts: the rock in the middle, sloping down to both sides
      function ground(x) { x /= s; return gy + s * (x < 0 ? 0.4 * ease(on(-x, 0.8, 2.3)) : 0.07 * on(x, 0.56, 0.6) + 0.08 * on(x, 0.72, 0.8) + 0.25 * ease(on(x, 0.8, 2.3))) + 0.02 * Math.sin(x * 9) * s; }
      if (night < 1) {
        sky(c, W, H, m, ['#07152b', '#0c2f4f', '#1c5a6e']);
        for (i = 0; i < 46; i++) dot(c, '#dff5ff', (rnd(i) * 2 - 1) * W, m + (rnd(i + 60) * 1.4 - 1) * H, 0.011 + rnd(i + 20) * 0.016);
        // northern lights, in flat ribbons
        [['rgba(120,190,32,.34)', -0.66, 0.34, 0], ['rgba(64,214,160,.3)', -0.42, 0.26, 2]].forEach(function (b) { var p = [], q = []; for (i = 0; i <= 30; i++) { var x = -W - 0.2 + i * (W * 2 + 0.4) / 30, y = m + H * b[1] + Math.sin(x * 1.1 + t / 420 + b[3]) * 0.24; p.push([x, y - (b[2] + 0.12 * Math.sin(x * 2.3 + b[3])) * H]); q.unshift([x, y]); } poly(c, b[0], p.concat(q)); });
        var rise = (1 - out(on(t, 0, 420))) * 0.7; dot(c, 'rgba(210,240,220,.14)', 0, my + rise, r * 1.46); dot(c, 'rgba(215,245,225,.2)', 0, my + rise, r * 1.2); dot(c, '#f1fbe6', 0, my + rise, r); [[-0.42, -0.42, 0.19], [-0.6, 0.12, 0.12], [0.62, 0.12, 0.17], [-0.12, -0.72, 0.09], [-0.36, 0.34, 0.08], [0.3, 0.52, 0.12]].forEach(function (q) { dot(c, '#d3e8c4', q[0] * r, my + rise + q[1] * r, q[2] * r); });
        // pines on both sides, behind the rock and in front of it
        times(16, function (i, n, e) { var x = e * (0.5 + n * 0.62) * W; pine(c, '#0f3a4d', x, gy + 0.35 * s, (0.95 + rnd(i) * 0.6) * s); }); times(14, function (i, n, e) { pine(c, '#092536', e * (0.62 + n * 0.5) * W, gy + 0.75 * s, (1.1 + rnd(i + 30) * 0.7) * s); });
        var edge = [[-W - 0.4, m + H + 0.6]]; for (i = 0; i <= 80; i++) { var x = -W - 0.4 + i * (W * 2 + 0.8) / 80; edge.push([x, ground(x)]); } edge.push([W + 0.4, m + H + 0.6]); poly(c, ink, edge);
        c.save(); c.translate(-0.02 * s, gy + 0.03 * s); c.scale(1.02 * s, 1.02 * s); if (jaw) c.translate(Math.sin(t / 14) * 0.004, 0); var nose = wolf(c, up - dip * 0.22 + (jaw ? Math.sin(t / 90) * 0.02 : 0), jaw * (0.85 + 0.15 * Math.sin(t / 50)), t); c.restore();
        // the howl, going up from its mouth
        c.lineCap = 'round'; for (i = 0; i < 5; i++) { var v = (t - howl - i * 105) / 520; if (v <= 0 || v >= 1) continue; c.globalAlpha = 1 - v; c.strokeStyle = i % 2 ? '#78be20' : '#2f7fc0'; c.lineWidth = (0.05 + v * 0.07) * s; c.beginPath(); c.arc(nose[0] * s, gy + nose[1] * s, (0.16 + v * 1.7) * s, -1.72, -0.42); c.stroke(); } c.globalAlpha = 1;
      }
      if (night) { c.globalAlpha = night; full(c, W, H, m, ink); c.globalAlpha = 1; }
      // the pack: eyes that open in the black ground, then run at you and past you, never above it
      pack.forEach(function (p, i) {
        var lid = out(on(t, p.at, p.at + 110)), near = Math.pow(on(t, dark + 40, land + 40), 2.1), grow = 1 + near * 7; if (!lid) return; var x = p.x * W * 0.95, top = ground(x) + 0.15 * s, y = top + (m + H - 0.14 * s - top) * p.y, z = p.z * 0.3 * s * grow; x *= 1 + near * 2.4; y += near * (0.3 + p.y) * H * 0.8 + Math.sin(t / 45 + i) * 0.03 * grow * on(t, dark, dark + 100); if (Math.abs(x) > W + z || Math.abs(y - m) > H + z) return;
        [-1, 1].forEach(function (d) { c.save(); c.translate(x, y); c.scale(d * z, z * lid); path(c, '#3f7a0c', 'M.1 .16L.74 -.26C.74 .14 .5 .32 .28 .28C.18 .27 .12 .22 .1 .16Z'); path(c, '#b9f24a', 'M.16 .15L.68 -.17C.66 .12 .46 .25 .3 .23C.22 .22 .18 .19 .16 .15Z'); dot(c, ink, 0.42, 0.08, 0.045, 0.13); dot(c, '#fff', 0.5, 0, 0.03); c.restore(); });
      });
      // the last ring of the howl, and the logo inside it
      if (g) { dot(c, '#236192', 0, 0, g * 1.16 + 0.08); dot(c, '#78be20', 0, 0, g * 1.1 + 0.05); dot(c, '#e6ffd0', 0, 0, g * 1.03 + 0.02); c.globalCompositeOperation = 'destination-out'; dot(c, '#000', 0, 0, g); c.globalCompositeOperation = 'source-over'; }
      wake(c, t, W, H, m);
    });
    [howl + 40, dark + 200, dark + 300, dark + 400, open + 60].forEach(k.shake);
  }, { hit: X.hoof, lead: 1.4, fx: function (o, at, L) {
    [[0, 0.5], [7, 0.16], [0.15, 0.3]].forEach(function (n) { var t = at(0.36), f = 330 * Math.pow(2, n[0] / 12); X.note(o, t, f, 0.22, n[1], { type: 'triangle', a: 0.08, to: f * 1.75, hold: 1 }); X.note(o, t + 0.2, f * 1.75, 0.5, n[1], { type: 'triangle', a: 0.03, hold: 1, vib: [5, 0.015] }); X.note(o, t + 0.68, f * 1.75, 0.3, n[1] * 0.8, { type: 'triangle', a: 0.03, to: f * 1.1 }); });
    X.noise(o, at(0), L, 0.12, 'bandpass', 500, 900, { a: L * 0.4 }); X.gallop(o, at(0.69), at(0.98), 0.06, 0.8); X.noise(o, at(0.86), 0.22, 0.6, 'bandpass', 420, 260, { a: 0.05, q: 2 });
  } });

  // shadow pelicans dive in pairs into a cartoon sea, a huge one comes straight down the middle, and the logo rises out of its splash
  add('NO', 1500, function (k) {
    var land = 1500, bird = img('pelican'), shadow, FLY = 330, dives = [];
    // the left one of a pair is a mirror of the right: [how far out, as a part of half the screen, when]
    [[0.85, 0], [0.42, 150], [0.64, 300], [0.85, 450], [0.42, 600]].forEach(function (p, n) { dives.push([1, p[0], p[1], n, 1], [-1, -p[0], p[1], n, 1]); });
    dives.push([1, 0, 770, 6, 2.1]);
    // the huge one from the front, bill first, the same on both sides. 0, 0 is the tip of its bill. fold: 0 wings out, 1 pulled in
    function front(c, x, y, s, fold, alpha) {
      c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = '#04101f'; c.lineWidth = 0.05; c.lineJoin = 'round'; c.beginPath();
      [1, -1].forEach(function (e) {
        var w = 1 - 0.38 * fold, h = 1 + 0.12 * fold; function P(a, b) { return [e * a, -b]; } function W(a, b) { return P(0.16 + (a - 0.16) * w, 1.2 + (b - 1.2) * h); }
        c.moveTo(0, 0); [P(0.035, 0.05), P(0.1, 0.42), P(0.075, 0.74), P(0.13, 0.84), P(0.14, 0.97), P(0.085, 1.1), P(0.16, 1.24), W(0.45, 1.36), W(0.86, 1.28), W(1.02, 1.36), W(1.14, 1.7), W(1.3, 2.3), W(1.17, 2.12), W(1.18, 2.42), W(1.05, 2.14), W(1.02, 2.4), W(0.92, 2.06), W(0.85, 2.24), W(0.79, 1.94), W(0.68, 2.06), W(0.63, 1.86), W(0.5, 1.98), W(0.45, 1.82), P(0.27, 1.9), P(0.17, 2.1), P(0.2, 2.42), P(0.1, 2.36), P(0, 2.44)].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath();
      }); c.fill(); if (alpha === 1) c.stroke(); c.restore();
    }
    film(k, land + 260, function (c, t, W, H, m) {
      shadow = shadow || flat(bird, '#04101f'); var i, sea = m + H * 0.44, top = m - H - 1.2, size = Math.min(2.6, W * 1.25), R = Math.min(1.5, W * 0.92), swell = 1 + 1.3 * Math.sin(on(t, 1100, 1500) * 3.14);
      c.globalAlpha = 1 - on(t, land - 60, land + 240);
      // one row of waves: a line of foam, then the color under it. It is the same on both sides of the middle.
      function waves(y, col, foam, amp, len, speed) { amp *= swell; [[foam, 0], [col, 0.085]].forEach(function (q) { c.fillStyle = q[0]; c.beginPath(); c.moveTo(-W - 0.4, m + H + 0.6); for (i = 0; i <= 56; i++) { var x = -W - 0.4 + i * (W * 2 + 0.8) / 56; c.lineTo(x, y + q[1] - amp * Math.pow(Math.abs(Math.sin(Math.abs(x) * len - t / speed)), 1.4)); } c.lineTo(W + 0.4, m + H + 0.6); c.fill(); }); }
      // a splash: a heap of foam that shoots up and falls back, and drops thrown off it
      function splash(x, y, u, z) {
        var up = Math.sin(Math.pow(u, 0.6) * 3.1416);
        [['#3f93b8', 1.14], ['#8fd6ea', 0.96], ['#f4fcff', 0.7]].forEach(function (l) { [-3, 3, -2, 2, -1, 1, 0].forEach(function (n) { var h = [0.98, 0.93, 0.68, 0.4][Math.abs(n)] * z * up * l[1]; limb(c, l[0], [[x + n * 0.12 * z, y + 0.25], [x + n * (0.15 + 0.2 * u) * z, y - h + 0.12 * z]], (0.31 - Math.abs(n) * 0.03) * z * l[1]); }); });
        for (i = 0; i < 12; i++) { var e = i % 2 ? 1 : -1, n = i >> 1, v = (1.7 + rnd(n) * 1.7) * Math.sqrt(z), r = (0.045 + rnd(n + 5) * 0.05) * z * (1 - u * 0.7); dot(c, i % 4 > 1 ? '#9fdcec' : '#fff', x + e * (0.12 + rnd(n + 9) * 0.95) * u * 1.3 * z, y - v * u * 1.5 + 3.2 * u * u * Math.sqrt(z), r, r * 1.2); }
      }
      function bang(d, i) { var u = on(t, d[2] + FLY, d[2] + FLY + (i === 10 ? 700 : 560)); if (u && u < 1) splash(d[1] * W, sea + 0.2, u, d[4] > 1 ? Math.min(2, W * 1.1) : Math.min(0.85, W * 0.5)); }
      sky(c, W, H, m, ['#d8862f', '#f3b64c', '#ffe3a3']); var sy = -0.1; dot(c, 'rgba(255,244,205,.35)', 0, sy, R * 1.42); dot(c, '#ffd777', 0, sy, R * 1.17); dot(c, '#fff6da', 0, sy, R);
      [[0.66, -0.62, 0.5], [0.9, -0.2, 0.36]].forEach(function (q) { [-1, 1].forEach(function (e) { [-0.7, 0, 0.75].forEach(function (f, j) { dot(c, 'rgba(255,250,232,.85)', e * (q[0] * W + f * q[2]), m + q[1] * H - (j === 1 ? 0.06 : 0), q[2] * 0.75, q[2] * 0.2); }); }); });
      waves(sea - 0.1, '#3f93b8', '#d9f3fb', 0.1, 2.1, 260);
      dives.forEach(function (d) {
        for (var g = 2; g >= 0; g--) { // the bird, wings folded, with a streak of itself behind; the water hides what has gone in
          var q = (t - d[2]) / FLY - g * 0.04, y = top + (sea + 0.3 - top) * (0.35 * q + 0.65 * q * q); if (q < 0 || q > 1.5) continue; c.save(); c.beginPath(); c.rect(-W, top, W * 2, sea + 0.3 - top); c.clip();
          if (d[4] > 1) front(c, 0, y, Math.min(1.35, W * 0.8), out(Math.min(1, q)), (g ? 0.2 : 1) * c.globalAlpha); else if (shadow) put(c, shadow, 6, 3, d[1] * W + d[0] * (1 - q) * 1.5, y, size, (d[0] > 0 ? -1 : 1) * 1.16, g ? 0.2 : 1, d[0] < 0);
          c.restore();
        }
      });
      dives.forEach(bang);
      waves(m + H * 0.55, '#1f6a94', '#c4ecf7', 0.15, 1.6, -230); waves(m + H * 0.7, '#144a72', '#8fd0e6', 0.18, 1.3, 250); waves(m + H * 0.86, '#0c2f52', '#4aa3c7', 0.18, 1.5, -270);
      wake(c, t, W, H, m);
    }, { under: true });
    dives.forEach(function (d, i) { if (i % 2) k.shake(d[2] + FLY); }); k.shake(1100); k.shake(1190);
    var low = innerHeight / 2 * 0.44 / k.unit + (innerHeight / 2 - k.top) / k.unit;
    k.still(); k.logo([[0, low + 0.1, 0.45, 0, 0], [0, low - 0.1, 0.52, 0, 1, 0.08], [0, 0]], 560, 1200, 'cubic-bezier(.15,.75,.3,1)');
  }, { lead: 1.5, hit: function () {}, fx: function (o, at) { [0, 150, 300, 450, 600].forEach(function (d) { [-0.6, 0.6].forEach(function (p) { X.whoosh(o, at(d / 1500), 0.32, 0.3, 3200, 700, [p, p / 2]); }); X.noise(o, at((d + 330) / 1500), 0.32, 0.8, 'bandpass', 2300, 500, { a: 0.008 }); X.boom(o, at((d + 330) / 1500), 0.3); }); X.whoosh(o, at(770 / 1500), 0.34, 0.9, 2600, 300); X.boom(o, at(1100 / 1500), 0.7); X.noise(o, at(1100 / 1500), 0.6, 1, 'bandpass', 1800, 500, { a: 0.03 }); X.sparkle(o, at(1), 12, 0.6, 0.5); } });

  // off the roof and straight down between the skyscrapers into a light that fills the screen, and the logo comes out of the white
  add('NY', 1400, function (k) {
    var land = 1400, down = 1230, F = 6, B = 4.7, towers = [];
    for (var i = -7; i < 7; i++) for (var j = -7; j < 7; j++) { var n = (i + 9) * 23 + (j + 9) * 57, x = (i + 0.5) * B, y = (j + 0.5) * B, h = (Math.abs(i + 0.5) < 1 && Math.abs(j + 0.5) < 1 ? 17 : 9) + rnd(n) * 9, s = B / 2 - 0.62 - rnd(n + 3) * 0.2; towers.push([x, y, s, h, n, Math.hypot(x, y)]); }
    towers.sort(function (a, b) { return b[5] - a[5]; });
    film(k, down, function (c, t, W, H, m) {
      var D = Math.hypot(W, H), q = on(t, 0, down), low = 0.9, up = low + (31 - low) * (1 - Math.pow(q, 1.75)), i, g, turn = 0.75 * Math.pow(1 - q, 1.4);
      function sc(h) { return F / Math.max(0.42, up - h); }
      c.globalAlpha = 1; c.save(); c.rotate(turn);
      var z = sc(0), e = D * 1.5; c.fillStyle = '#10182b'; c.fillRect(-e, -e, e * 2, e * 2);
      // the streets, with traffic
      c.fillStyle = '#f58426'; for (i = -7; i <= 7; i++) { c.fillRect(i * B * z - 0.03 * z, -e, 0.06 * z, e * 2); c.fillRect(-e, i * B * z - 0.03 * z, e * 2, 0.06 * z); }
      for (i = 0; i < 120; i++) { var lane = (i % 12 - 6) * B + (i % 2 ? 0.26 : -0.26), run = ((rnd(i) * 60 + t / 260) % 60 - 30) * (i % 2 ? 1 : -1), v = i % 24 < 12, cx = (v ? lane : run) * z, cy = (v ? run : lane) * z; if (Math.hypot(cx, cy) > D + z) continue; c.fillStyle = i % 3 ? '#ffc400' : '#dfe6f5'; c.fillRect(cx - (v ? 0.13 : 0.27) * z, cy - (v ? 0.27 : 0.13) * z, (v ? 0.26 : 0.54) * z, (v ? 0.54 : 0.26) * z); c.fillStyle = 'rgba(255,240,190,.35)'; var d = i % 2 ? 1 : -1; if (v) c.fillRect(cx - 0.12 * z, cy + d * 0.62 * z - 0.34 * z, 0.24 * z, 0.68 * z); else c.fillRect(cx + d * 0.62 * z - 0.34 * z, cy - 0.12 * z, 0.68 * z, 0.24 * z); }
      // a light on the crossing
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 0.75 * z, 0, 7); c.fill();
      // the towers, farthest out first. Walls run from the street up to the roof, or past you.
      towers.forEach(function (T) {
        var x = T[0], y = T[1], s = T[2], zr = sc(T[3]), over = up > T[3] + 0.42, sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1, ix = x - sx * s, iy = y - sy * s, ox = x + sx * s, oy = y + sy * s; if (Math.abs(ix) * z > D && Math.abs(iy) * z > D || Math.hypot(ix, iy) * z > D * 1.05) return;
        var tone = T[4] % 3, fog = Math.min(1, z / 1.4);
        function quad(ax, ay, bx, by, col) { c.fillStyle = col; c.beginPath(); c.moveTo(ax * z, ay * z); c.lineTo(bx * z, by * z); c.lineTo(bx * zr, by * zr); c.lineTo(ax * zr, ay * zr); c.fill(); }
        quad(ix, iy, ix, oy, ['#1a2c55', '#1f2647', '#143563'][tone]); quad(ix, iy, ox, iy, ['#101d3c', '#141a33', '#0d2547'][tone]);
        // lit windows down both walls
        if (T[5] < B * 3.1) { var floors = Math.floor(T[3] / 0.85), top = Math.min(T[3], up - 0.45); for (var w = 0; w < 2; w++) { c.fillStyle = w ? '#f79a45' : '#ffd79a'; c.beginPath(); for (var f = 0; f < floors; f++) { var h0 = f * 0.85 + 0.25, h1 = h0 + 0.45; if (h0 > top) break; var z0 = sc(h0), z1 = sc(Math.min(h1, top)); for (var n = 0; n < 5; n++) { if (rnd(T[4] * 3 + f * 11 + n * 5 + w) < 0.42) continue; var u0 = (n + 0.22) / 5 * 2 * s, u1 = (n + 0.78) / 5 * 2 * s, ax = w ? ix + sx * u0 : ix, ay = w ? iy : iy + sy * u0, bx = w ? ix + sx * u1 : ix, by = w ? iy : iy + sy * u1; if (Math.abs(ax * z0) > W + H || Math.abs(ay * z0) > W + H) continue; c.moveTo(ax * z0, ay * z0); c.lineTo(bx * z0, by * z0); c.lineTo(bx * z1, by * z1); c.lineTo(ax * z1, ay * z1); } } c.fill(); } }
        // the roof, while it is still below you
        if (over) { c.fillStyle = ['#33508c', '#3b4371', '#2a5f9e'][tone]; c.fillRect((x - s) * zr, (y - s) * zr, s * 2 * zr, s * 2 * zr); c.strokeStyle = '#7fa6e6'; c.lineWidth = 0.06 * zr; c.strokeRect((x - s + 0.1) * zr, (y - s + 0.1) * zr, (s * 2 - 0.2) * zr, (s * 2 - 0.2) * zr); c.fillStyle = '#17233f'; c.fillRect((x - s * 0.45) * zr, (y - s * 0.4) * zr, s * 0.7 * zr, s * 0.55 * zr); if (T[4] % 4 === 0) { c.fillStyle = Math.floor(t / 130) % 2 ? '#ff3b2a' : '#7a1510'; c.beginPath(); c.arc((x + s * 0.5) * zr, (y + s * 0.5) * zr, 0.16 * zr, 0, 7); c.fill(); } }
      });
      c.restore();
      // the wind going past
      c.strokeStyle = 'rgba(210,230,255,.5)'; c.lineWidth = 0.018; c.beginPath(); for (i = 0; i < 56; i++) { var u = (rnd(i) + t / 330 * (0.5 + q)) % 1, an = i * 2.4, r = 0.7 + u * u * D * 1.2, l = (0.1 + u * 0.9) * q; c.moveTo(Math.cos(an) * r, Math.sin(an) * r); c.lineTo(Math.cos(an) * (r + l), Math.sin(an) * (r + l)); } c.stroke();
      // it swallows everything on the way down
      var r = 1.3 * z + Math.pow(on(t, 760, down - 20), 3) * D * 2.4; g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      c.globalAlpha = 1 - on(t, 0, 130); if (c.globalAlpha) { c.fillStyle = '#000'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    }, { under: true });
    reveal(k, down - 30, land + 170, '#fff,#fff', 0.78, 420, { at: land - 90, fade: true, ease: 'ease-out' });
  }, { hit: X.bell, lead: 1.4, fx: function (o, at, L) { X.noise(o, at(0), L, 1, 'bandpass', 260, 2600, { a: L * 0.7 }); X.noise(o, at(0.2), L * 0.8, 0.4, 'highpass', 1500, 4800, { a: L * 0.6 }); times(13, function (i, t) { X.whoosh(o, at(0.12 + Math.pow(t, 0.62) * 0.8), 0.16, 0.25 + t * 0.4, 900, 2600, [i % 2 ? 0.2 : -0.2, i % 2 ? 1 : -1]); }); X.note(o, at(0.1), 880, L * 0.88, 0.07, { type: 'triangle', a: 0.2, to: 170 }); } });

  // nothing but a storm over the plains, until a hammer drops out of nowhere, one huge bolt comes down on it and turns the whole screen white, and the logo comes out of the white
  add('OKC', 1050, function (k) {
    var land = 1050, hit = 700, white = 880;
    function bolt(c, x0, y0, x1, y1, seed, w, a) { var n = 10, l = [[x0, y0]], d = Math.hypot(x1 - x0, y1 - y0), i; for (i = 1; i < n; i++) l.push([x0 + (x1 - x0) * i / n + (rnd(seed + i) - 0.5) * d * 0.15, y0 + (y1 - y0) * i / n + (rnd(seed + i + 40) - 0.5) * d * 0.1]); l.push([x1, y1]); c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; [[6, 'rgba(0,122,193,.35)'], [2.4, 'rgba(120,210,255,.9)'], [1, '#fff']].forEach(function (p) { c.strokeStyle = p[1]; c.lineWidth = w * p[0]; c.beginPath(); l.forEach(function (v, i) { c[i ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.stroke(); }); c.restore(); }
    // Thor's kind of hammer: a plain steel block with its edges cut back, a short handle wrapped in leather, and a strap on the end. 0, 0 is the middle of the block.
    function hammer(c, x, y, s, a) {
      function face(col, p) { c.fillStyle = col; c.beginPath(); p.forEach(function (v, i) { c[i ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.closePath(); c.fill(); c.stroke(); }
      var g, i; c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
      // the strap
      c.strokeStyle = '#1c0d05'; c.lineWidth = 0.15; c.beginPath(); c.moveTo(0.02, -2.02); c.bezierCurveTo(0.75, -2.75, 0.8, -1.6, 0.1, -1.86); c.stroke(); c.strokeStyle = '#8f5a30'; c.lineWidth = 0.08; c.stroke();
      // the handle
      c.strokeStyle = '#0a0f18'; c.lineWidth = 0.045; g = c.createLinearGradient(-0.17, 0, 0.17, 0); g.addColorStop(0, '#a8683a'); g.addColorStop(0.4, '#744322'); g.addColorStop(1, '#2a1509'); face(g, [[-0.16, -1.95], [0.16, -1.95], [0.16, -0.6], [-0.16, -0.6]]);
      c.strokeStyle = 'rgba(25,11,4,.85)'; c.lineWidth = 0.035; c.beginPath(); for (i = 0; i < 7; i++) { c.moveTo(-0.16, -1.72 + i * 0.165); c.lineTo(0.16, -1.84 + i * 0.165); } c.stroke(); c.strokeStyle = '#0a0f18'; c.lineWidth = 0.045;
      g = c.createLinearGradient(-0.24, 0, 0.24, 0); g.addColorStop(0, '#e3eaf2'); g.addColorStop(0.5, '#8d9aab'); g.addColorStop(1, '#3a4555'); face(g, [[-0.2, -2.12], [0.2, -2.12], [0.23, -2.04], [0.2, -1.93], [-0.2, -1.93], [-0.23, -2.04]]); face(g, [[-0.25, -0.78], [0.25, -0.78], [0.31, -0.6], [-0.31, -0.6]]);
      // the block: a flat front, and a slanted edge on every side that catches the light differently
      var X1 = 1.2, Y1 = 0.62, cut = 0.17, X2 = 0.93, Y2 = 0.4; face('#f0f5fa', [[-X1 + cut, -Y1], [X1 - cut, -Y1], [X2, -Y2], [-X2, -Y2]]); face('#343f4e', [[-X1 + cut, Y1], [X1 - cut, Y1], [X2, Y2], [-X2, Y2]]); face('#c3ceda', [[-X1, -Y1 + cut], [-X2, -Y2], [-X2, Y2], [-X1, Y1 - cut]]); face('#566375', [[X1, -Y1 + cut], [X2, -Y2], [X2, Y2], [X1, Y1 - cut]]);
      face('#fff', [[-X1 + cut, -Y1], [-X2, -Y2], [-X1, -Y1 + cut]]); face('#aab7c5', [[X1 - cut, -Y1], [X2, -Y2], [X1, -Y1 + cut]]); face('#6d7a8b', [[-X1 + cut, Y1], [-X2, Y2], [-X1, Y1 - cut]]); face('#1f2833', [[X1 - cut, Y1], [X2, Y2], [X1, Y1 - cut]]);
      g = c.createLinearGradient(-X2, -Y2, X2, Y2); g.addColorStop(0, '#c9d3de'); g.addColorStop(0.45, '#8c99a9'); g.addColorStop(1, '#5a6778'); face(g, [[-X2, -Y2], [X2, -Y2], [X2, Y2], [-X2, Y2]]);
      // scratches in the steel
      c.lineWidth = 0.012; for (i = 0; i < 16; i++) { c.strokeStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(20,30,45,.3)'; var u = (rnd(i) - 0.5) * 1.5, v = (rnd(i + 5) - 0.5) * 0.7; c.beginPath(); c.moveTo(u, v); c.lineTo(u + 0.1 + rnd(i + 9) * 0.16, v + 0.05 * (rnd(i + 2) - 0.5)); c.stroke(); }
      c.restore();
    }
    film(k, white + 30, function (c, t, W, H, m) {
      var i, g, r, s = Math.min(0.8, W * 0.4), ground = Math.min(1.45, m + H * 0.55), fall = Math.pow(on(t, 470, hit), 1.5), power = on(t, 40, 470), after = on(t, hit, hit + 180), top = m - H - 0.2, hy = top - 1.4 * s + (ground - 0.62 * s - top + 1.4 * s) * fall, z = s * (0.7 + 0.3 * fall), shut = Math.pow(on(t, hit + 20, white), 1.8);
      c.globalAlpha = 1; g = c.createLinearGradient(0, top, 0, ground); g.addColorStop(0, '#030a18'); g.addColorStop(0.55, '#0b3562'); g.addColorStop(1, '#5b9fce'); c.fillStyle = g; c.fillRect(-W - 0.1, top, W * 2 + 0.2, H * 2 + 0.4);
      // clouds turning round the place it comes from, brighter the nearer it is to falling
      for (i = 0; i < 46; i++) { var an = i * 2.4 + t / 900, d = 0.3 + rnd(i) * (W + 1.4), cx = Math.cos(an) * d, cy = top + H * 0.32 + Math.sin(an) * d * 0.28, l = Math.max(0, 1 - d / 2.4) * power; r = 0.6 + rnd(i + 9) * 0.8; g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(' + Math.round(20 + l * 130) + ',' + Math.round(42 + l * 160) + ',' + Math.round(76 + l * 175) + ',.8)'); g.addColorStop(1, 'rgba(6,18,40,0)'); c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2); }
      c.strokeStyle = 'rgba(190,225,255,.35)'; c.lineWidth = 0.014; c.beginPath(); for (i = 0; i < 80; i++) { var x = (rnd(i) * 2 - 1) * (W + 0.5), y = top + ((rnd(i + 3) + t / (260 + rnd(i) * 120)) % 1) * H * 2.2; c.moveTo(x, y); c.lineTo(x - 0.09, y + 0.42); } c.stroke();
      // the plains, and the cracks the hit leaves in them
      g = c.createLinearGradient(0, ground, 0, m + H); g.addColorStop(0, '#12304a'); g.addColorStop(1, '#030a14'); c.fillStyle = g; c.beginPath(); c.moveTo(-W - 0.2, m + H + 0.3); for (i = 0; i <= 50; i++) { x = -W - 0.1 + i / 50 * (W * 2 + 0.2); c.lineTo(x, ground + Math.sin(x * 1.7) * 0.03 - rnd(i) * 0.05); } c.lineTo(W + 0.2, m + H + 0.3); c.fill();
      if (after) for (i = 0; i < 11; i++) { an = 0.08 + i / 10 * 2.98; d = (1.2 + rnd(i) * 2.6) * out(after); bolt(c, 0, ground, Math.cos(an) * d * 1.3, ground + Math.sin(an) * d * 0.62, i * 7, 0.035, 1); }
      if (fall) { r = z * 3.4; g = c.createRadialGradient(0, hy, 0, 0, hy, r); g.addColorStop(0, 'rgba(120,215,255,' + power * 0.85 + ')'); g.addColorStop(1, 'rgba(0,122,193,0)'); c.fillStyle = g; c.fillRect(-r, hy - r, r * 2, r * 2); }
      if (fall > 0.02) { g = c.createLinearGradient(0, top, 0, hy); g.addColorStop(0, 'rgba(120,215,255,0)'); g.addColorStop(1, 'rgba(190,235,255,' + 0.75 * fall + ')'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.2 * z, top); c.lineTo(0.2 * z, top); c.lineTo(1.3 * z, hy); c.lineTo(-1.3 * z, hy); c.fill(); }
      if (fall) for (i = fall < 1 ? 5 : 0; i >= 0; i--) hammer(c, 0, hy - i * 0.36, z, i ? 0.14 : 1);
      // earth thrown up on both sides
      if (after) for (i = 0; i < 50; i++) { var u = after * (0.7 + rnd(i + 3) * 0.5), v = (rnd(i) - 0.5) * 2; r = 0.05 + rnd(i + 6) * 0.13; c.save(); c.translate(v * (0.8 + u * 3.4), ground - Math.sin(Math.min(1, u) * 2.4) * (0.4 + rnd(i + 8) * 1.7)); c.rotate(i + u * 5); c.fillStyle = i % 4 ? '#0a1d30' : '#ef6a24'; c.beginPath(); c.moveTo(-r, -r * 0.4); c.lineTo(r * 0.3, -r); c.lineTo(r, r * 0.3); c.lineTo(-r * 0.2, r * 0.8); c.fill(); c.restore(); }
      // the huge bolt: it only ever gets wider and brighter, until there is nothing but white
      if (t > hit) {
        var wide = 0.12 + shut * (W + 1.6); [[1.7, 'rgba(80,180,255,.45)'], [1.25, 'rgba(180,230,255,.85)'], [1, '#fff']].forEach(function (p) { c.fillStyle = p[1]; c.beginPath(); for (var e = -1; e < 2; e += 2) for (i = 0; i <= 12; i++) { var n = e < 0 ? i : 12 - i; c[e < 0 && !i ? 'moveTo' : 'lineTo'](e * wide * p[0] * (0.75 + rnd(n + (e + 1) * 9) * 0.5) + (rnd(n + 60) - 0.5) * 0.7 * (1 - n / 12), top + (ground - top) * n / 12); } c.fill(); });
        r = 0.6 + shut * Math.hypot(W, H) * 2.4; g = c.createRadialGradient(0, ground - 0.3, 0, 0, ground - 0.3, r); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,' + (0.5 + 0.5 * shut) + ')'); g.addColorStop(1, 'rgba(200,238,255,0)'); c.fillStyle = g; c.fillRect(-W, top, W * 2, H * 2 + 0.4); c.fillStyle = 'rgba(255,255,255,' + on(t, hit + 70, white) + ')'; c.fillRect(-W, top, W * 2, H * 2 + 0.4);
      }
      c.globalAlpha = 1 - on(t, 0, 130); if (c.globalAlpha) { c.fillStyle = '#000'; c.fillRect(-W, top, W * 2, H * 2 + 0.4); }
    }, { under: true });
    k.shake(hit); k.shake(hit + 90); reveal(k, white - 10, land + 170, '#fff,#fff 30%,#e2f4ff', 0.78, 420, { at: land - 110, fade: true, ease: 'ease-out' });
  }, { hit: X.boom, lead: 1.3, fx: function (o, at) { function T(ms) { return at(ms / 1050); } X.rumble(o, T(0), 0.6, 0.35); X.noise(o, T(0), 0.6, 0.25, 'bandpass', 500, 1300, { a: 0.4 }); X.whoosh(o, T(450), 0.25, 1, 2600, 300); X.clang(o, T(700), 0.6, 170); X.kick(o, T(700), 0.9); X.thunder(o, T(715), 0.65); } });

  // pick a card: the deck fans out, whirls up into a ring, and folds into one card that turns over and bursts
  add('ORL', 1500, function (k) {
    var n = 22, cw = px(k, 0.95), ch = cw * 1.4, T = 1160;
    glow(k, 'rgba(0,119,192,.85)', 1500, [[0, 0.2, 0.4, 0, 0], [0, 0.1, 0.9, 0, 0.9, 0.3], [0, 0, 1.3, 0, 1, 0.85], [0, 0, 1.6, 0, 0]], 1520, 0);
    times(n, function (i, t) {
      var a = (t - 0.5) * 2.1, f = [[0, 3.6, 1, 0, 1], [0, 0.9, 1, 0, 1, 0.1], [Math.sin(a) * 1.5, 1.25 - Math.cos(a) * 1.35, 1, a * 57.3, 1, 0.24], [Math.sin(a) * 1.55, 1.25 - Math.cos(a) * 1.42, 1, a * 57.3, 1, 0.36]];
      times(12, function (j, q) { var b = i / n * 6.283 + 1 + q * q * 8, r = (1.75 + Math.sin(i * 1.7) * 0.22) * (q < 0.75 ? 1 : 1 - (q - 0.75) * 4), d = Math.sin(b); f.push([Math.cos(b) * r, d * r * 0.62, 0.8 + d * 0.28 * Math.min(1, r), b * 57.3 + 90, 1, 0.44 + q * 0.56 * 0.999]); });
      var e = k.sprite('card', 2, cw, ch, 0, '', i % 3 === 1 ? 1 : 0); f[f.length - 1][5] = undefined;
      // in the whirl it also flips over and over
      e.firstChild.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(1)', offset: 0.4 }, { transform: 'scaleX(-1)', offset: 0.55 }, { transform: 'scaleX(1)', offset: 0.7 }, { transform: 'scaleX(-1)', offset: 0.85 }, { transform: 'scaleX(1)' }], { duration: T, fill: 'both' });
      k.near(e, 0, f, T, 0, { ease: 'linear', gone: true });
    });
    times(26, function (i) { var a = i * 2.4, r = 1.2 + i % 5 * 0.3, s = 14 + i % 3 * 8; k.near(k.pic('whitestar', s, s), 0, [[Math.cos(a) * r, Math.sin(a) * r * 0.65, 0.2, 0, 0], [Math.cos(a + 0.7) * r, Math.sin(a + 0.7) * r * 0.65, 1.2, 90, 1, 0.4], [Math.cos(a + 1.3) * r * 1.1, Math.sin(a + 1.3) * r * 0.7, 0.2, 200, 0]], 380, 430 + i * 25, { gone: true, ease: 'linear' }); });
    // the one card: back, then face
    var one = k.sprite('card', 2, cw * 1.7, ch * 1.7, 0, '', 0); one.firstChild.firstChild.animate([{ transform: 'translateX(0)', easing: 'steps(1)' }, { transform: 'translateX(-50%)', offset: 0.5 }, { transform: 'translateX(-50%)' }], { duration: 170, delay: 1185, fill: 'both' });
    one.firstChild.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.03)' }, { transform: 'scaleX(1)' }], { duration: 170, delay: 1185, fill: 'both' });
    k.near(one, 0, [[0, 0, 0.5, 0, 0], [0, 0, 1.08, 0, 1, 0.14], [0, 0, 1, 0, 1, 0.3], [0, -0.05, 1.05, 0, 1, 0.75], [0, 0, 1.7, 0, 0]], 330, 1120, { gone: true }); k.shake(1160); k.flash(1270);
    k.logo([[0, 0, 0.4, 0, 0], [0, 0, 0.5, 0, 1, 0.08], [0, 0, 1.35, 0, 1, 0.5], [0, 0, 0.93, 0, 1, 0.78], [0, 0]], 320, 1400); k.shake(1420); k.shake(1500); k.ring(1500, 14);
    burst(k, 28, function (i) { var s = 26 + i % 4 * 14; return i % 4 === 3 ? k.sprite('card', 2, cw * 0.4, ch * 0.4, 0, '', i % 8 === 3 ? 1 : 0) : k.pic('whitestar', s, s); }, 2.9, 760, 1395, { drop: 0.5 });
  }, { hit: X.crash, fx: function (o, at, L) { times(18, function (i, t) { X.noise(o, at(0.09 + t * 0.13), 0.02, 0.8, 'bandpass', 2600 + i * 60); }); X.whoosh(o, at(0.3), L * 0.45, 0.6, 400, 3400, [-0.7, 0.7]); times(22, function (i, t) { X.noise(o, at(0.32 + t * 0.42), 0.025, 0.5, 'bandpass', 2200 + i % 4 * 500); }); X.clap(o, at(0.775), 0.7); X.sparkle(o, at(0.8), 8, 0.2, 0.5); X.sparkle(o, at(0.95), 18, 0.7, 0.6); X.boom(o, at(0.95), 0.6); } });

  // 1776: the first flag builds itself, stripe by stripe and star by star, then the thirteen stars spin into the logo
  add('PHI', 1500, function (k) {
    var land = 1500, bars = 7, tall = innerHeight / bars / k.unit, mid = (innerHeight / 2 - k.top) / k.unit, R = 1.25, n = 13;
    times(bars, function (i, t, s) {
      var y = mid + (i - (bars - 1) / 2) * tall, W = innerWidth / k.unit + 1;
      k.near(k.box(innerWidth / k.zoom * 1.06, innerHeight / bars / k.zoom + 2, 'background:linear-gradient(90deg,rgba(0,0,0,.28),transparent 20%,rgba(0,0,0,.22) 42%,transparent 62%,rgba(0,0,0,.28) 85%,transparent),' + (i % 2 ? '#e9e4d8' : '#b3152f')), 0, [[s * W, y, 1], [0, y, 1, 0, 1, 0.16], [0, y, 1, 0, 1, 0.84], [-s * W, y, 1]], 1620, i * 38, { under: true });
    });
    k.near(k.box(px(k, 3.7), px(k, 3.7), 'border-radius:50%;background:radial-gradient(closest-side,#0b3f86,#06285c 86%,#04183a)'), 0, [[0, 0, 0, 0, 0], [0, 0, 1.06, 0, 1, 0.13], [0, 0, 1, 0, 1, 0.18], [0, 0, 1, 0, 1, 0.8], [0, 0, 0.2, 0, 1, 0.985], [0, 0, 0, 0, 0]], land - 320, 320, { under: true });
    times(n, function (i) {
      var a = i / n * 6.283 - 1.571, at = 430 + i * 46, x = Math.cos(a) * R, y = Math.sin(a) * R, ms = land - at, f = function (t) { return (t - at) / ms; };
      var list = [[x * 1.6, y * 1.6, 3.2, -90, 0], [x, y, 0.9, 0, 1, 90 / ms], [x, y, 1, 0, 1, 130 / ms], [x, y, 1, 0, 1, f(1130)]];
      times(9, function (j, t) { if (!j) return; var b = a + t * t * 5.5, r = R * (1 + 0.12 * Math.sin(t * 3.14) - Math.pow(t, 3)); list.push([Math.cos(b) * r, Math.sin(b) * r, 1 - t * 0.4, t * 400, 1, Math.min(1, f(1130 + t * 370))]); });
      k.near(k.pic('whitestar', px(k, 0.5), px(k, 0.5)), 0, list, ms, at, { ease: 'linear', gone: true }); if (i % 4 === 0) k.shake(at + 80);
    });
    k.flash(land - 130); k.shake(land); k.shake(land + 80); k.ring(land, 14);
    burst(k, 26, function (i) { var s = 40 + i % 3 * 22; return k.pic('whitestar', s, s); }, 2.9, 760, land - 10, { drop: 0.4 });
    k.logo([[0, 0, 0.1, 200, 0], [0, 0, 1.35, 0, 1, 0.5], [0, 0, 0.94, 0, 1, 0.78], [0, 0]], 400, land - 60);
  }, { hit: function () {}, lead: 1.3, fx: function (o, at) { times(7, function (i) { X.whoosh(o, at(i * 0.026), 0.16, 0.25, 600, 1700, [i % 2 ? 0.7 : -0.7, 0]); }); times(13, function (i) { var t = at((510 + i * 46) / 1500); X.snare(o, t, i % 4 ? 0.35 : 0.75); if (i % 4 === 0) X.tom(o, t, 0.6, 110); }); times(12, function (i, t) { X.snare(o, at(0.76 + t * 0.22), 0.15 + t * 0.4); }); X.blast(o, at(1), 0.6); X.sparkle(o, at(1), 10, 0.5, 0.4); } });

  // sunrise over the desert, all of it in one second: the sun climbs, its rays swing round, and it flares into the logo
  add('PHX', 1330, function (k) {
    var land = 1330, W = innerWidth / 2 / k.unit, low = (innerHeight - k.top) / k.unit, dw = px(k, Math.max(W * 2.1, 8)), dh = dw * 520 / 1800, dy = low - dh * k.zoom / k.unit / 2 + 0.1, rise = low - 0.4, far = 2.4 * Math.max(innerWidth, innerHeight) / k.zoom;
    // the sky warms up
    k.near(k.box(far * 0.6, far * 0.6, 'background:linear-gradient(#1d1160 25%,#7a1f6b 42%,#e5562a 58%,#f9a01b 70%)'), 0, [[0, 1.6, 1, 0, 0], [0, 0.9, 1, 0, 0.75, 0.35], [0, 0, 1, 0, 1, 0.9], [0, 0, 1, 0, 1, 0.99], [0, 0, 1, 0, 0]], land + 130, 0, { under: true });
    k.near(k.pic('sunrays', far * 0.62, far * 0.62), 0, [[0, rise + 1.4, 0.2, 0, 0], [0, 0.6, 0.6, 30, 0.9, 0.45], [0, 0, 1, 75, 1, 0.92], [0, 0, 1.5, 110, 0]], land + 260, 0, { under: true, ease: 'linear' });
    k.near(k.box(px(k, 2.3), px(k, 2.3), 'border-radius:50%;background:radial-gradient(circle,#fffbe0,#ffd34d 45%,#f9861b 75%,#e5562a);box-shadow:0 0 90px 30px rgba(255,150,40,.8)'), 0, [[0, rise + 1.6, 0.85], [0, rise * 0.45, 0.95, 0, 1, 0.33], [0, 0.1, 1, 0, 1, 0.62], [0, 0, 1, 0, 1, 0.78], [0, 0, 0.72, 0, 1, 0.9], [0, 0, 1.5, 0, 1, 0.96], [0, 0, 2, 0, 0]], land + 60, 0, { under: true, ease: 'linear' });
    k.near(k.pic('desert', dw, dh), 0, [[0, dy + 0.5, 1, 0, 0], [0, dy, 1, 0, 1, 0.12], [0, dy, 1, 0, 1, 0.8], [0, dy + 3.4, 1.1, 0]], land + 260, 0);
    // heat rising
    times(12, function (i) { var x = -W + (i * 0.618 % 1) * W * 2; k.near(k.box(px(k, 0.9), 7, 'border-radius:50%;background:rgba(255,225,150,.6)'), 0, [[x, 1.9, 0.5, 0, 0], [x + 0.12, 1.3, 1, 0, 0.8, 0.4], [x - 0.1, 0.5, 1.3, 0, 0]], 620, 450 + i * 45, { gone: true }); });
    k.flash(land - 130); k.shake(land); k.shake(land + 80); k.ring(land, 14);
    times(16, function (i) { var a = i * 0.3927; k.near(k.box(px(k, 0.8), 24, 'clip-path:polygon(0 0,100% 50%,0 100%);background:linear-gradient(90deg,#fff0a8,#f9861b)'), 0, [[Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.4, a * 57.3, 0], [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 1, a * 57.3, 1, 0.3], [Math.cos(a) * 3.6, Math.sin(a) * 3.2, 0.7, a * 57.3, 0]], 620, land - 20, { ease: OUT, gone: true }); });
    k.logo([[0, 0, 0.3, 0, 0], [0, 0, 1.4, 0, 1, 0.5], [0, 0, 0.94, 0, 1, 0.78], [0, 0]], 420, land - 100);
  }, { lead: 1.8, fx: function (o, at, L) { [50, 57, 62, 69].forEach(function (m, i) { X.note(o, at(i * 0.12), X.hz(m), L * (1.02 - i * 0.12), 0.2, { type: 'sawtooth', a: L * 0.5, hold: 1, lp: [300, 2600, L * (1 - i * 0.12)] }); }); X.rumble(o, at(0.1), L * 0.9, 0.8); X.sizzle(o, at(0.5), L * 0.5, 0.2); X.blast(o, at(1), 0.8); X.crash(o, at(1), 0.3); } });

  // five on five, what the pinwheel stands for: ten streaks of light, five red and five white, spin into one giant pinwheel
  add('POR', 1500, function (k) {
    var land = 1500;
    film(k, land + 60, function (c, t, W, H, m) {
      var D = Math.hypot(W, H) + 0.3, spin = 1.2 * t / 1000 + 5.2 * Math.pow(on(t, 420, land), 2.4), twist = 0.62 + 0.25 * on(t, 700, 1200), fill = Math.pow(on(t, 640, 1060), 1.6), shrink = Math.pow(on(t, 1170, land - 30), 1.7), rim = D * 1.07 * (1 - shrink) + 0.05, i, j, r, a, p, g;
      c.globalAlpha = 1; c.fillStyle = '#050507'; if (t < land - 30) { c.globalAlpha = on(t, 0, 120); c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
      g = c.createRadialGradient(0, 0, 0, 0, 0, D); g.addColorStop(0, 'rgba(224,58,62,' + 0.55 * on(t, 200, 700) + ')'); g.addColorStop(1, 'rgba(60,4,8,0)'); c.fillStyle = g; c.fillRect(-W, m - H, W * 2, H * 2);
      function angle(i, r) { return i * 0.6283 - r * twist + spin; }
      c.save(); c.beginPath(); c.arc(0, 0, rim * 0.94, 0, 7); c.clip();
      for (i = 0; i < 10; i++) {
        var late = i * 37 % 10 * 26, q = on(t, late, late + 560), tip = D * Math.pow(1 - q, 1.35), red = i % 2 === 0, left = [], right = [], glow = [], glow2 = []; if (!q || tip > rim) continue;
        for (j = 0; j <= 26; j++) {
          r = tip + (rim - tip) * j / 26; var w = Math.min(0.3142, (0.05 + 0.13 * Math.min(1, j / 9)) * (red ? 1.25 : 1) / Math.max(r, 0.05)) * Math.min(1, 0.15 + j / 5 + fill); w += (0.3172 - w) * fill; a = angle(i, r);
          left.push([Math.cos(a - w) * r, Math.sin(a - w) * r]); right.unshift([Math.cos(a + w) * r, Math.sin(a + w) * r]); var o = w + 0.16 / Math.max(r, 0.3); glow.push([Math.cos(a - o) * r, Math.sin(a - o) * r]); glow2.unshift([Math.cos(a + o) * r, Math.sin(a + o) * r]);
        }
        function shape(l) { c.beginPath(); l.forEach(function (p, n) { c[n ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.fill(); }
        if (fill < 1) { c.globalAlpha = 0.3 * (1 - fill); c.fillStyle = red ? '#ff4a3c' : '#bcd3ff'; shape(glow.concat(glow2)); }
        c.globalAlpha = 1; g = c.createRadialGradient(0, 0, 0, 0, 0, D); if (red) { g.addColorStop(0, '#ff5a4a'); g.addColorStop(0.3, '#e03a3e'); g.addColorStop(1, '#8c1016'); } else { g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#eef1f5'); g.addColorStop(1, '#9aa3b0'); } c.fillStyle = g; shape(left.concat(right));
        // the head of the streak, and what flies off it
        if (q < 1) { a = angle(i, tip); g = c.createRadialGradient(Math.cos(a) * tip, Math.sin(a) * tip, 0, Math.cos(a) * tip, Math.sin(a) * tip, 0.55); g.addColorStop(0, '#fff'); g.addColorStop(0.3, red ? 'rgba(255,150,90,.9)' : 'rgba(215,230,255,.9)'); g.addColorStop(1, 'rgba(255,90,60,0)'); c.fillStyle = g; c.fillRect(Math.cos(a) * tip - 0.6, Math.sin(a) * tip - 0.6, 1.2, 1.2); }
        c.fillStyle = red ? '#ffb27a' : '#fff'; for (j = 0; j < 9; j++) { var u = (j + 0.5) / 9, born = late + u * 560, age = (t - born) / 380; if (age < 0 || age > 1 || fill === 1) continue; r = D * Math.pow(1 - u, 1.35); a = angle(i, r) + (rnd(i * 9 + j) - 0.5) * 0.9 * age / Math.max(r, 0.5); r += age * (rnd(i + j * 7) - 0.3) * 1.2; c.globalAlpha = 1 - age; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 0.045 * (1 - age * 0.6), 0, 7); c.fill(); }
      }
      c.restore();
      // speed lines along the turn, once it is whole
      if (fill === 1 && rim > 0.3) { c.lineCap = 'round'; for (i = 0; i < 26; i++) { r = rim * (0.15 + 0.85 * rnd(i)); a = spin * 1.15 + i * 2.4; c.globalAlpha = 0.3; c.strokeStyle = i % 2 ? '#fff' : '#3a0508'; c.lineWidth = 0.03; c.beginPath(); c.arc(0, 0, r, a, a + 0.5); c.stroke(); } }
      // white heat where they meet
      p = on(t, 520, 1060) * (1 - on(t, land - 20, land + 60)); if (p) { r = 0.35 + p * 0.5 + 0.08 * Math.sin(t / 22) + on(t, 1330, land) * 1.7; g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,225,205,.9)'); g.addColorStop(1, 'rgba(255,90,60,0)'); c.globalAlpha = p; c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); }
    }, { under: true });
    [560, 700, 1060, 1300].forEach(k.shake); k.shake(land); k.ring(land, 14); k.ring(land + 90, 6);
    k.logo([[0, 0, 0.1, -540, 0], [0, 0, 0.3, -380, 1, 0.2], [0, 0, 1.4, -30, 1, 0.66], [0, 0, 0.93, 4, 1, 0.84], [0, 0]], 430, land - 260);
    burst(k, 30, function (i) { return spark(k, i % 2 ? '#e03a3e' : '#fff', 34); }, 3.1, 720, land - 10);
  }, { hit: X.boom, lead: 1.2, fx: function (o, at, L) { times(10, function (i) { X.whoosh(o, at((i * 37 % 10 * 26) / 1500), 0.5, 0.42, 500 + i * 60, 3200 + i * 180, [i % 2 ? 1 : -1, 0]); X.note(o, at((i * 37 % 10 * 26) / 1500), 196 * Math.pow(2, [0, 3, 5, 7, 10, 12, 15, 17, 19, 22][i] / 12), 0.5, 0.05, { type: 'sawtooth', a: 0.05, lp: [900, 3000] }); }); times(15, function (i, t) { X.noise(o, at(0.45 + Math.sqrt(t) * 0.45), 0.09, 0.35 + t * 0.4, 'bandpass', 500 + t * 900, 300 + t * 500, { a: 0.03, pan: [i % 2 ? 0.8 : -0.8, i % 2 ? -0.8 : 0.8] }); }); X.boom(o, at(0.7), 0.7); X.whoosh(o, at(0.78), L * 0.2, 0.9, 4200, 300); } });

  // the crown drops onto the button, and the kings light the beam
  add('SAC', 1450, function (k) {
    var land = 1450, low = (innerHeight - k.top) / k.unit, y = Math.min(low - 0.9, 1.35), hit = 560, cw = px(k, 1.75), up = k.top / k.unit + 1, beamH = px(k, up + y + 0.4), p = '#a35bff';
    glow(k, 'rgba(110,50,180,.8)', 1300, [[0, y, 0.3, 0, 0], [0, y, 0.5, 0, 0.7, 0.36], [0, 0.3, 1.5, 0, 1, 0.46], [0, 0, 1.6, 0, 1, 0.9], [0, 0, 1.8, 0, 0]], 1520, 0);
    // the button: a cap in a steel base
    k.near(k.box(px(k, 1.5), px(k, 0.5), 'border-radius:50%/60%;background:linear-gradient(#d9a8ff,#8a3ddb 45%,#4a1a80);box-shadow:0 0 40px 8px rgba(163,91,255,.7)'), 0, [[0, y + 0.05, 0.6, 0, 0], [0, y, 1, 0, 1, 0.2], [0, y, 1, 0, 1, hit / land], [0, y + 0.17, 1, 0, 1, (hit + 40) / land], [0, y + 0.15, 1, 0, 1, 0.985], [0, y + 1.5, 1, 0, 0]], land, 0, { ease: 'linear' });
    k.near(k.box(px(k, 1.9), px(k, 0.5), 'border-radius:16px;background:linear-gradient(#e2e7ec,#8a949e 40%,#3c444d)'), 0, [[0, y + 0.6, 0.6, 0, 0], [0, y + 0.37, 1, 0, 1, 0.2], [0, y + 0.37, 1, 0, 1, 0.985], [0, y + 1.9, 1, 0, 0]], land, 0, { ease: 'linear' });
    k.near(k.pic('crown', cw, cw * 560 / 760), 0, [[0, -k.top / k.unit - 1.4, 1, -24], [0, y - 0.74, 1, 0, 1, hit / land], [0, y - 0.56, 1.06, 0, 1, (hit + 40) / land], [0, y - 1.05, 1, 6, 1, (hit + 150) / land], [0, y - 0.62, 1, 0, 1, (hit + 270) / land], [0, -0.35, 1.05, 0, 1, 0.84], [0, -0.85, 1.4, 0, 1, 0.985], [0, -0.85, 1.4, 0, 0]], land, 0, { ease: 'linear' });
    // the beam goes up from the button and is cut off when the logo lands
    [[1.05, 'rgba(130,60,230,.55)', 0], [0.55, 'rgba(190,120,255,.8)', 15], [0.2, '#fff', 30]].forEach(function (b, i) {
      var d = k.box(px(k, b[0]), beamH, 'margin-top:0;transform-origin:50% 100%;background:linear-gradient(90deg,transparent,' + b[1] + ' 30% 70%,transparent)'), at = hit + 60 + b[2];
      k.raw(d, 0, y - beamH * k.zoom / k.unit, [{ transform: 'scale(.4,0)', opacity: 1 }, { transform: 'scale(1.5,1)', opacity: 1, offset: 0.14 }, { transform: 'scale(1,1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.15,1)', opacity: 0.85, offset: 0.5 }, { transform: 'scale(1,1)', opacity: 1, offset: 0.7 }, { transform: 'scale(1.5,1)', opacity: 1, offset: 0.9 }, { transform: 'scale(0,1)', opacity: 0 }], land - at + 40, at, { under: true });
    });
    times(18, function (i) { var x = ((i * 0.618) % 1 - 0.5) * 1.1; k.near(spark(k, p, 40), 0, [[x, y, 1, 0, 0], [x, y - 0.6, 1, 0, 1, 0.15], [x * 1.3, -k.top / k.unit - 0.6, 0.7, 0]], 420, hit + 90 + i * 34, { ease: 'ease-in', gone: true }); });
    k.shake(hit); k.shake(hit + 90); k.shake(hit + 270); k.flash(hit - 60); k.shake(land); k.ring(land, 14);
    burst(k, 22, function (i) { return k.box(17, 17, 'transform:rotate(45deg);background:' + [p, '#f2b632', '#fff'][i % 3]); }, 2.7, 680, land - 10);
    k.logo([[0, 0, 0.3, 0, 0], [0, 0, 1.35, 0, 1, 0.5], [0, 0, 0.94, 0, 1, 0.78], [0, 0]], 400, land - 70);
  }, { hit: X.boom, lead: 1.5, fx: function (o, at, L) { X.whoosh(o, at(0.1), L * 0.28, 0.5, 2400, 500); X.clang(o, at(0.386), 0.7, 900); [[45, 0.3], [57, 0.22], [64, 0.16]].forEach(function (n) { X.note(o, at(0.42), X.hz(n[0]) * 0.5, 0.18, n[1], { type: 'sawtooth', to: X.hz(n[0]), lp: [500, 4000], hold: 1 }); X.note(o, at(0.42) + 0.18, X.hz(n[0]), L * 0.44, n[1], { type: 'sawtooth', hold: 1, vib: [9, 0.006], lp: [3500, 1500] }); }); X.noise(o, at(0.42), L * 0.55, 0.25, 'highpass', 3000, 6000, { a: 0.1 }); } });

  // a spur's rowel rolls out throwing sparks, saws straight across a steel door, and the halves drop away from the logo
  add('SA', 1160, function (k) {
    var land = 1160, W = innerWidth / 2 / k.unit, cut = 200, T = 560, tall = innerHeight / k.zoom, mid = (innerHeight / 2 - k.top) / k.unit, high = k.top / k.zoom, r = px(k, 1.7), plate = 'background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 2px,transparent 2px 7px),linear-gradient(100deg,#23272c,#5a626b 30%,#30353b 52%,#6b747e 75%,#22262b);border:0 solid #c4ced4;';
    [-1, 1].forEach(function (s) {
      var h = s < 0 ? high : tall - high, d = k.box(innerWidth * 1.04 / k.zoom, h, plate + 'border-' + (s < 0 ? 'bottom' : 'top') + '-width:4px'), y = s * h * k.zoom / 2 / k.unit;
      k.near(d, 0, [[0, y, 1, 0, 0], [0, y, 1, 0, 1, 0.1], [0, y, 1, 0, 1, 0.55], [0, y + s * 0.07, 1, s * 0.5, 1, 0.62], [0, y + s * (h * k.zoom / k.unit + 1.2), 1, s * 11]], 1400, 0, { under: true, ease: 'linear', gone: true });
    });
    // the cut glows from edge to edge right behind the wheel
    k.raw(k.box(innerWidth * 1.04 / k.zoom, 11, 'transform-origin:0 50%;background:linear-gradient(#ff8a2a,#fff 50%,#ff8a2a);box-shadow:0 0 24px 6px rgba(255,130,40,.85)'), 0, 0, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.62 }, { transform: 'scaleX(1) scaleY(2)', opacity: 1, offset: 0.9 }, { transform: 'scaleX(1) scaleY(0)', opacity: 0 }], T + 260, cut, { under: true });
    k.near(k.pic('rowel', r, r), 0, [[-W - 1.1, 0, 1, 0], [W + 1.1, 0, 1.1, 1300]], T, cut - 20, { ease: 'linear', gone: true });
    times(44, function (i, t) { var x = -W + t * W * 2, a = -3 + i % 6 * 0.24, d = 0.8 + i % 4 * 0.35; k.near(spark(k, i % 3 ? '#ff9a2e' : '#ffd36b', 30), 0, [[x, 0, 1, a * 57.3 + 90], [x + Math.cos(a) * d, Math.sin(a) * d * 0.9 - 0.1, 0.9, a * 57.3 + 90, 1, 0.5], [x + Math.cos(a) * d * 1.4, 0.5, 0.3, a * 57.3 + 30, 0]], 330, cut + 45 + t * (T - 110), { ease: OUT, gone: true }); });
    [cut + 60, cut + 240, cut + 420, 865].forEach(k.shake); k.shake(land); k.ring(land, 14);
    k.near(k.pic('rowel', r, r), 0, [[0, 0, 0.4, 0, 0], [0, 0, 1.5, 200, 0.9, 0.35], [0, 0, 3.4, 420, 0]], 560, land - 110, { under: true, ease: OUT });
    k.logo([[0, 0, 0.5, -300, 0], [0, 0, 0.7, -200, 1, 0.15], [0, 0, 1.3, 14, 1, 0.65], [0, 0, 0.95, 0, 1, 0.84], [0, 0]], 480, land - 220);
  }, { hit: function () {}, lead: 1.6, fx: function (o, at, L) { X.note(o, at(0.18), 1450, L * 0.48, 0.16, { type: 'sawtooth', a: 0.05, to: 2300, vib: [55, 0.05], hold: 1 }); X.noise(o, at(0.18), L * 0.48, 0.6, 'bandpass', 3800, 5600, { q: 3, a: 0.05, pan: [-0.9, 0.9] }); X.sizzle(o, at(0.2), L * 0.6, 0.3); X.clang(o, at(0.745), 0.7, 240); X.boom(o, at(0.755), 0.8); } });

  // heavy steps shake a puddle in the jungle, an eye opens behind the leaves and comes right up to you, and three claw marks rip the screen open on the logo
  add('TOR', 2060, function (k) {
    var land = 2060, steps = [90, 330, 570], wakeup = 690, lunge = 1130, rip = 1440, ink = '#14020a';
    reveal(k, rip, land + 40, '#fff,#ffdbe2 28%,#e8385a 72%,#a60f34', 1.7, 620, { at: rip + 120, ease: 'cubic-bezier(.3,0,.2,1)' });
    film(k, land + 60, function (c, t, W, H, m) {
      var i, j, s = Math.min(1.1, W / 1.6), jolt = 0; steps.forEach(function (h) { if (t >= h) jolt = Math.max(0, 1 - (t - h) / 200); });
      var near = Math.pow(on(t, lunge, lunge + 230), 1.6), big = Math.max(W * 1.28, H * 1.9), e = mix(0.92 * s, big, near) * (1 + 0.06 * on(t, lunge + 230, land)), ex = 0, ey = mix(-0.18 * s, m, near), D = Math.hypot(W, H) + 0.6;
      sky(c, W, H, m, ['#1c0310', '#3d0719', '#7a1029']); var moon = 1.35 * s; if (near < 1) { dot(c, 'rgba(232,56,90,.16)', 0, -0.2 * s, moon * 1.4); dot(c, 'rgba(232,56,90,.2)', 0, -0.2 * s, moon * 1.1); }
      // the raptor's face, only the part round the eye: scales, then the eye
      var lid = t < lunge - 130 ? out(on(t, wakeup, wakeup + 130)) : t < lunge ? 1 - 0.96 * Math.sin(on(t, lunge - 130, lunge) * 3.1416) : 1, look = t < lunge - 130 ? mix(0, -0.2, ease(on(t, wakeup + 130, wakeup + 200))) + 0.4 * ease(on(t, wakeup + 240, wakeup + 300)) : 0.2 * (1 - on(t, lunge - 70, lunge)), slit = mix(0.2, 0.085, on(t, lunge + 120, lunge + 260)), seen = on(t, wakeup - 160, wakeup);
      if (seen) {
        c.save(); c.translate(ex, ey); c.scale(e, e); c.globalAlpha = seen;
        // the face is so big and dark that it blots out the sky
        c.fillStyle = '#21030d'; c.fillRect(-9, -9, 18, 18); if (near) { c.globalAlpha = seen * near; c.fillStyle = '#4a0a1c'; c.fillRect(-9, -9, 18, 18); c.globalAlpha = seen; }
        for (j = -7; j <= 7; j++) for (i = -8; i <= 8; i++) { var x = (i + (j & 1) / 2) * 0.24, y = j * 0.19, q = Math.hypot(x, y * 1.35); if (q < 0.72 || q > 1.3 + near * 2 || Math.abs(x * e) > W + 0.3 * e) continue; dot(c, (i * 7 + j * 3) % 5 ? '#450a1b' : '#641329', x, y, 0.105 * Math.min(1, (1.42 + near * 3 - q) * 2.2), 0.082 * Math.min(1, (1.42 + near * 3 - q) * 2.2)); }
        // the brow, the rim, and the eye inside its lids
        path(c, '#2a0512', 'M-1.12 .12C-.7 -.72 .5 -.82 1.14 -.08C.98 .3 .5 .62 0 .62C-.5 .62 -.9 .42 -1.12 .12Z');
        c.save(); c.beginPath(); c.moveTo(-0.92, 0.08); c.bezierCurveTo(-0.5, 0.08 - 0.72 * lid, 0.45, 0.02 - 0.74 * lid, 0.94, -0.02); c.bezierCurveTo(0.6, 0.02 + 0.6 * lid, -0.45, 0.08 + 0.6 * lid, -0.92, 0.08); c.clip();
        c.fillStyle = '#ffb81c'; c.fillRect(-1, -1, 2, 2); dot(c, '#ff7a1a', look, 0, 0.62); dot(c, '#ffd23f', look, 0, 0.5); c.strokeStyle = '#ff9a1f'; c.lineWidth = 0.022; c.beginPath(); for (i = 0; i < 24; i++) { var a = i * 0.2618; c.moveTo(look + Math.cos(a) * 0.27, Math.sin(a) * 0.27); c.lineTo(look + Math.cos(a) * (i % 2 ? 0.46 : 0.4), Math.sin(a) * (i % 2 ? 0.46 : 0.4)); } c.stroke();
        c.fillStyle = ink; c.beginPath(); c.moveTo(look, -0.47); c.quadraticCurveTo(look + slit * 2, 0, look, 0.47); c.quadraticCurveTo(look - slit * 2, 0, look, -0.47); c.fill(); dot(c, '#fff', look - 0.2, -0.2, 0.085, 0.065, -0.5); dot(c, '#fff', look + 0.17, 0.16, 0.035);
        c.fillStyle = 'rgba(60,5,20,.4)'; c.beginPath(); c.moveTo(-1, 0.1); c.bezierCurveTo(-0.5, 0.26 - 0.72 * lid, 0.45, 0.2 - 0.74 * lid, 1, 0); c.lineTo(1, -1); c.lineTo(-1, -1); c.fill(); c.restore();
        path(c, '#8a1c38', 'M-1.2 -.06C-.8 -.74 .42 -.94 1.26 -.22C.62 -.6 -.5 -.64 -1.2 -.06Z'); path(c, '#b32a4a', 'M-.96 -.34C-.5 -.76 .4 -.84 .96 -.44C.4 -.68 -.42 -.66 -.96 -.34Z');
        c.restore();
      }
      // the ground, the puddle with a ring for every step, and the leaves in front, pushed aside as the eye comes
      var off = near * (W + 2.4); if (near < 1) {
        var gy = m + H * 0.42, py = Math.max(gy + 0.42, 1.12 * s); c.save(); c.translate(0, near * (H + 2)); c.fillStyle = ink; c.beginPath(); c.moveTo(-W - 0.4, m + H + 0.6); for (i = 0; i <= 30; i++) { x = -W - 0.4 + i * (W * 2 + 0.8) / 30; c.lineTo(x, gy + Math.sin(x * 2.1) * 0.05 - jolt * 0.03 * (i % 2)); } c.lineTo(W + 0.4, m + H + 0.6); c.fill();
        var pw = Math.min(1.25, W * 0.86); dot(c, '#7a1029', 0, py, pw, pw * 0.27); dot(c, '#c22847', 0, py, pw * 0.94, pw * 0.24); c.save(); c.beginPath(); c.ellipse(0, py, pw * 0.94, pw * 0.24, 0, 0, 7); c.clip(); if (lid > 0.1 && t > wakeup) dot(c, 'rgba(255,184,28,.75)', 0, py, 0.34 * s, 0.07 * lid);
        c.lineWidth = 0.035; steps.forEach(function (h, n) { for (i = 0; i < 3; i++) { var v = (t - h - i * 75) / 480; if (v <= 0 || v >= 1) continue; c.strokeStyle = 'rgba(255,226,232,' + (1 - v) + ')'; c.lineWidth = 0.02 + 0.016 * n; c.beginPath(); c.ellipse(0, py, pw * (0.06 + v), pw * 0.26 * (0.06 + v), 0, 0, 7); c.stroke(); } }); c.restore();
        steps.forEach(function (h, n) { for (i = 0; i < 6; i++) { var u = on(t, h, h + 300); if (!u || u === 1) continue; dot(c, '#ffc9d4', (i - 2.5) * 0.1 * (1 + u * 2), py - Math.sin(u * 3.14) * (0.16 + n * 0.12 + rnd(i) * 0.16), 0.022 + n * 0.006); } }); c.restore();
        times(12, function (i, n, d) { // big flat leaves from the edges
          var x = d * (W + 0.12 + off), y = m + (-1.02 + (i >> 1) * 0.41) * H, a = (d > 0 ? 3.1416 : 0) + d * (0.35 - (i >> 1) * 0.16) + jolt * 0.06 * (i % 4 < 2 ? 1 : -1) - d * near * 0.8, L = (0.62 + rnd(i) * 0.3) * Math.min(1.7, W * 0.95);
          c.save(); c.translate(x, y); c.rotate(a); c.scale(L, L); path(c, i % 4 < 2 ? '#5e0d24' : '#3a0716', 'M-.1 -.03L.12 -.05C.1 -.2 .16 -.3 .3 -.36C.26 -.22 .28 -.12 .32 -.06C.34 -.18 .42 -.26 .56 -.3C.5 -.18 .5 -.1 .52 -.05C.56 -.13 .64 -.18 .76 -.2C.7 -.12 .72 -.06 .78 -.03L1.05 0L.78 .03C.72 .06 .7 .12 .76 .2C.64 .18 .56 .13 .52 .05C.5 .1 .5 .18 .56 .3C.42 .26 .34 .18 .32 .06C.28 .12 .26 .22 .3 .36C.16 .3 .1 .2 .12 .05L-.1 .03Z'); c.restore();
        });
      }
      // the claw marks: each rip runs down the eye, then all three tear wide open
      if (t > rip) {
        var torn = on(t, rip + 230, land - 10), wide = Math.pow(torn, 1.9) * D * 0.95, gap = Math.min(0.62, W * 0.34), long = 0.62 + 0.5 * ease(torn), len = Math.min(D, 3.2);
        function mid(v) { return [mix(len, D, ease(torn)) * long * v * -0.45 + Math.cos(v * 1.4) * 0.25 - 0.18, mix(len, D, ease(torn)) * long * v + m * 0.35]; }
        function rips(extra, op) { [-1, 0, 1].forEach(function (n) { var u = Math.pow(on(t, rip + (n + 1) * 45, rip + (n + 1) * 45 + 170), 1.2); if (!u) return; var p = [], q = [], to = -1 + 2.15 * u; for (i = 0; i <= 26; i++) { var v = Math.min(to, -1 + i * 2.15 / 26), at = mid(v), x = n * gap + at[0], y = at[1] - Math.abs(n) * 0.12, w = (0.2 * s + wide) * Math.pow(Math.max(0, Math.sin(Math.max(0, Math.min(1, (v + 1) / (to + 1.02))) * 3.1)), 0.7 - 0.6 * on(wide, 0, D * 0.6)) * (i % 2 ? 1 : 0.8) + extra; if (v >= to && i) w = extra * 0.4; p.push([x - w, y - w * 0.12]); q.unshift([x + w, y + w * 0.12]); } poly(c, op, p.concat(q)); }); }
        rips(0.07 * s, ink); rips(0.035 * s, '#fff'); c.globalCompositeOperation = 'destination-out'; rips(0, '#000'); c.globalCompositeOperation = 'source-over';
      }
      wake(c, t, W, H, m);
    });
    steps.forEach(k.shake); [lunge + 150, lunge + 230, rip + 60, rip + 110, rip + 160].forEach(k.shake);
  }, { hit: X.step, animal: ['jaguar', 0.6], fx: function (o, at) { function T(ms) { return at(ms / 2060); } [90, 330, 570].forEach(function (t, i) { X.boom(o, T(t), 0.45 + i * 0.12); }); X.noise(o, T(690), 0.07, 0.7, 'bandpass', 1500, 600); X.note(o, T(710), 1500, 0.28, 0.13, { type: 'sawtooth', a: 0.03, to: 620, vib: [38, 0.14], lp: [3000, 1500] }); X.whoosh(o, T(1130), 0.26, 0.9, 200, 1800); X.boom(o, T(1350), 0.6); [0, 1, 2].forEach(function (i) { X.slash(o, T(1440 + i * 45), 0.8, 0.6 - i * 0.3); }); } });

  // a record as big as the screen: the needle drops, the sound jumps out of the grooves, a hard scratch, and the label is the logo
  add('UTAH', 1560, function (k) {
    var land = 1560, drop = 330, disc = document.createElement('canvas'), d = disc.getContext('2d'), i, beats = [330, 520, 645, 770], scratch = [890, 990, 1090, 1190];
    disc.width = disc.height = 1000; d.translate(500, 500); d.fillStyle = '#0b0b10'; d.beginPath(); d.arc(0, 0, 498, 0, 7); d.fill();
    for (i = 0; i < 100; i++) { d.strokeStyle = i % 17 === 0 ? '#000' : 'rgba(255,255,255,' + (0.035 + 0.075 * rnd(i)) + ')'; d.lineWidth = i % 17 === 0 ? 5 : 1.6; d.beginPath(); d.arc(0, 0, 172 + i * 3.2, 0, 7); d.stroke(); }
    // the label
    d.fillStyle = '#4b2a96'; d.beginPath(); d.arc(0, 0, 160, 0, 7); d.fill(); d.fillStyle = '#ffd23c'; d.beginPath(); d.arc(0, 0, 160, 0, 3.1416); d.fill(); d.strokeStyle = '#fff'; d.lineWidth = 6; d.beginPath(); d.arc(0, 0, 146, 0, 7); d.stroke(); d.textAlign = 'center'; d.fillStyle = '#ffd23c'; d.font = '900 62px Arial Black,Arial'; d.fillText('JAZZ', 0, -56); d.fillStyle = '#4b2a96'; d.font = '900 30px Arial Black,Arial'; d.fillText('SIDE A', 0, 68); d.fillText('33 RPM', 0, 104);
    // how far it has turned: steady, then pulled back and pushed on, then flat out
    function turned(t) { var a = Math.min(t, scratch[0]) / 1000 * 4.6, s = [0, -1.25, 1.35, -1.25]; for (var i = 0; i < 3; i++) a += s[i + 1] * out(on(t, scratch[i], scratch[i + 1])); return a + 15 * Math.pow(on(t, scratch[3], land), 1.9); }
    film(k, land + 60, function (c, t, W, H, m) {
      var D = Math.hypot(W, H), R = Math.max(W, H) * 1.06, land0 = out(on(t, 0, 250)), zoom = 1 + Math.pow(on(t, 1220, land - 40), 2.4) * (D / (R * 0.3) * 1.05), i, j, g, a, r, beat = 0, lab = R * 0.32;
      if (t > land - 45) { c.globalAlpha = 1 - on(t, land - 30, land + 60); c.fillStyle = '#ffe58a'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); return; }
      beats.concat(scratch).forEach(function (b) { var u = (t - b) / 170; if (u >= 0 && u < 1) beat = Math.max(beat, 1 - u); });
      c.globalAlpha = 1 - on(t, land - 40, land + 60); g = c.createRadialGradient(0, 0, 0, 0, 0, D * 1.1); g.addColorStop(0, '#7a4be0'); g.addColorStop(0.6, '#35177c'); g.addColorStop(1, '#12062f'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4);
      c.save(); var size = (2.6 - 1.6 * land0) * (1 + 0.025 * beat) * zoom; c.scale(size, size); c.globalAlpha *= on(t, 0, 90);
      c.save(); c.rotate(turned(t)); c.drawImage(disc, -R, -R, R * 2, R * 2); c.restore();
      // the light on it stays still while it turns
      for (i = 0; i < 2; i++) for (j = 0; j < 7; j++) { a = -0.75 + i * 3.1416 + 0.02 * Math.sin(t / 40); r = 0.06 + j * 0.055; c.fillStyle = 'rgba(190,180,255,.055)'; c.beginPath(); c.arc(0, 0, R * 0.995, a - r, a + r); c.arc(0, 0, R * 0.335, a + r, a - r, true); c.fill(); }
      // sound bars all round the label
      var n = 72, live = on(t, drop, drop + 60) * (1 - on(t, 1230, 1330)); if (live) for (i = 0; i < n; i++) {
        a = i / n * 6.283 - 1.57; var h = (0.1 + 0.9 * Math.pow(Math.abs(Math.sin(i * 0.9 + Math.floor(t / 55) * 1.7) * Math.cos(i * 0.37 - t / 130)), 0.8)) * (0.35 + 0.75 * beat) * R * 0.52 * live, w = 6.283 / n * 0.33, col = ['#ffd23c', '#ff7a3c', '#ff4fa0', '#9b6bff', '#4fd0ff', '#4dffb8'][Math.floor(i / n * 6)];
        for (j = 0; j * 0.05 * R < h; j++) { r = lab * 1.08 + j * 0.05 * R; c.fillStyle = col; c.globalAlpha = (1 - on(t, land - 40, land + 60)) * (1 - j * 0.045); c.beginPath(); c.arc(0, 0, r + 0.034 * R, a - w, a + w); c.arc(0, 0, r, a + w, a - w, true); c.fill(); }
      }
      c.globalAlpha = 1 - on(t, land - 40, land + 60);
      // a wave runs out through the grooves on each beat
      beats.concat(scratch).forEach(function (b) { var u = (t - b) / 420; if (u <= 0 || u >= 1) return; c.strokeStyle = 'rgba(255,225,130,' + (1 - u) * 0.8 + ')'; c.lineWidth = 0.09 * (1 - u) + 0.01; c.beginPath(); c.arc(0, 0, lab + (R - lab) * out(u), 0, 7); c.stroke(); });
      c.restore();
      // the arm swings in and the needle comes down
      q = on(t, 60, drop); var q, lift = on(t, 1200, 1300), px0 = W * 0.98, py0 = m - H * 0.86, tx = Math.min(R * 0.5, W * 0.72), ty = R * 0.33, L = Math.hypot(tx - px0, ty - py0), base = Math.atan2(ty - py0, tx - px0), swing = -0.75 * (1 - out(q)) - 0.9 * lift * lift + 0.012 * beat;
      c.save(); c.translate(px0, py0); c.rotate(base + swing); for (i = 0; i < 2; i++) { c.save(); if (!i) { c.translate(0.1 + 0.2 * (1 - q), 0.16 + 0.25 * (1 - q)); c.globalAlpha *= 0.4; } c.lineCap = 'round'; c.strokeStyle = i ? '#8d93a5' : '#000'; c.lineWidth = 0.19; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.8, 0); c.stroke(); if (i) { c.strokeStyle = '#f4f6ff'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(0, -0.03); c.lineTo(L * 0.8, -0.03); c.stroke(); } c.fillStyle = i ? '#23242e' : '#000'; c.fillRect(L * 0.78, -0.2, L * 0.24, 0.4); c.fillStyle = i ? '#ffd23c' : '#000'; c.fillRect(L * 0.96, -0.2, L * 0.03, 0.4); c.fillStyle = i ? '#c9cede' : '#000'; c.beginPath(); c.arc(0, 0, 0.42, 0, 7); c.fill(); c.restore(); } c.restore();
      // the label swallows the screen
      q = on(t, 1330, 1450); if (q) { c.globalAlpha = q * (1 - on(t, land - 40, land + 60)); g = c.createRadialGradient(0, 0, 0, 0, 0, D); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#ffe88a'); g.addColorStop(1, '#ffc21e'); c.fillStyle = g; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
      c.globalAlpha = 1 - on(t, 0, 130); if (c.globalAlpha) { c.fillStyle = '#000'; c.fillRect(-W, m - H - 0.2, W * 2, H * 2 + 0.4); }
    }, { under: true });
    beats.concat(scratch).forEach(k.shake); k.shake(land); k.ring(land, 14); k.ring(land + 100, 6);
    k.logo([[0, 0, 0.2, -420, 0], [0, 0, 0.4, -300, 1, 0.18], [0, 0, 1.4, -20, 1, 0.66], [0, 0, 0.93, 3, 1, 0.84], [0, 0]], 420, land - 250);
    burst(k, 28, function (i) { return spark(k, ['#ffd23c', '#9b6bff', '#fff'][i % 3], 32); }, 3, 700, land - 10);
  }, { lead: 2, inst: 'keys', hit: X.crash, fx: function (o, at, L) {
    function T(ms) { return at(ms / 1560); } X.whoosh(o, T(0), 0.24, 0.5, 2400, 300); X.noise(o, T(300), 0.05, 0.6, 'highpass', 1800); times(16, function (i) { X.noise(o, T(330 + i * 34 + i % 3 * 9), 0.008, 0.22, 'highpass', 3800); });
    [[330, 41], [520, 45], [645, 48], [770, 50]].forEach(function (n) { X.note(o, T(n[0]), X.hz(n[1]), 0.2, 0.3, { type: 'triangle', a: 0.005 }); X.hat(o, T(n[0]), 0.5); X.kick(o, T(n[0]), 0.35); [12, 16, 19, 22].forEach(function (c) { X.note(o, T(n[0]), X.hz(n[1] + c), 0.1, 0.06, { type: 'square', a: 0.01, lp: [2600, 1200] }); }); });
    [[890, 600, 2600], [990, 2600, 500], [1090, 500, 3000]].forEach(function (s) { X.noise(o, T(s[0]), 0.1, 0.65, 'bandpass', s[1], s[2], { a: 0.01, q: 4 }); X.note(o, T(s[0]), s[1] * 0.4, 0.09, 0.12, { type: 'sawtooth', a: 0.01, to: s[2] * 0.4 }); X.kick(o, T(s[0]), 0.35); }); X.whoosh(o, T(1190), L * 0.24, 0.9, 260, 5200);
  } });

  // a spell circle burns itself into the air, and the orbs it calls crash together
  add('WSH', 1200, function (k) {
    var land = 1200, hit = 80, W = innerWidth / 2 / k.unit, R = Math.min(2.05, W * 1.05);
    glow(k, 'rgba(0,70,160,.85)', 1500, [[0, 0, 0.3, 0, 0], [0, 0, 0.5, 0, 0.6, 0.2], [0, 0, 1.2, 0, 1, 0.34], [0, 0, 1.3, 0, 1, 0.88], [0, 0, 1.6, 0, 0]], 1270, 0);
    var ring = k.pic('runes', px(k, R * 2), px(k, R * 2));
    k.near(ring, 0, [[0, 0, 0.1, -220, 0], [0, 0, 1.12, -60, 1, 0.2], [0, 0, 1, -40, 1, 0.3], [0, 0, 1, 50, 1, 0.72], [0, 0, 1.1, 120, 1, 0.86], [0, 0, 0.12, 420, 0]], land - hit + 20, hit, { under: true, ease: 'linear' });
    // sparks as it lights, then five orbs that circle in faster and faster, each with a tail
    burst(k, 14, function (i) { return spark(k, i % 2 ? '#ff4d62' : '#7fb6ff', 28); }, 1.9, 480, hit, { drop: -0.2 });
    times(5, function (i) {
      times(4, function (j) {
        var f = [], s = px(k, 0.34 - j * 0.06), red = i % 2;
        times(17, function (q, t) { var a = i * 1.2566 + t * t * 9 + 0.4, r = R * 1.12 * (1 - Math.pow(t, 4)); f.push([Math.cos(a) * r, Math.sin(a) * r, q ? 1 : 0, 0, q ? 1 - j * 0.22 : 0]); });
        k.near(k.box(s, s, 'border-radius:50%;background:radial-gradient(#fff,' + (red ? '#ff4d62 45%,rgba(200,16,46,.2)' : '#8fc0ff 45%,rgba(20,80,200,.2)') + ' 75%,transparent)'), 0, f, land - hit - 160, hit + 150 + j * 16, { ease: 'linear', gone: true });
      });
    });
    [[390, 1], [610, 2], [810, 1]].forEach(function (b, i) { var s = i % 2 ? 1 : -1; k.near(k.pic('strike' + b[1], px(k, 1.2), px(k, 1.7)), 0, [[s * R * 0.55, -0.5, 1, s * 40, 0], [s * R * 0.55, -0.5, 1, s * 40, 1, 0.12], [s * R * 0.55, -0.5, 1, s * 40, 0.3, 0.4], [s * R * 0.55, -0.5, 1, s * 40, 0.9, 0.55], [s * R * 0.55, -0.5, 1, s * 40, 0]], 220, b[0], { gone: true }); });
    k.shake(hit); k.shake(hit + 100); k.flash(land - 130); k.shake(land); k.shake(land + 80); k.ring(land, 14);
    burst(k, 26, function (i) { return i % 3 ? spark(k, i % 2 ? '#ff4d62' : '#7fb6ff', 30) : k.pic('whitestar', 44, 44); }, 2.8, 700, land - 10, { drop: 0.3 });
    k.logo([[0, 0, 0.1, 360, 0], [0, 0, 1.35, 10, 1, 0.5], [0, 0, 0.94, 0, 1, 0.78], [0, 0]], 420, land - 80);
  }, { hit: X.boom, lead: 1.6, fx: function (o, at, L) { X.bell(o, at(0.067), 0.6, 196); times(9, function (i) { X.note(o, at(0.15 + i * 0.06), 392 * Math.pow(2, [0, 3, 7, 10, 12, 15, 19, 22, 24][i] / 12), 0.35, 0.16, { type: 'triangle' }); }); [390, 610, 810].forEach(function (t) { X.noise(o, at(t / 1200), 0.14, 0.6, 'highpass', 2600); }); X.noise(o, at(0.2), L * 0.78, 0.5, 'bandpass', 400, 3000, { a: L * 0.55, q: 1.5 }); X.blast(o, at(1), 0.7); X.sparkle(o, at(1), 12, 0.6, 0.4); } });
})();
