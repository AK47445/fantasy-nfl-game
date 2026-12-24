/* One roll animation and its sounds for each NBA team. web/scenes.js draws them (its top explains frames, near() and go()),
   and web/music.js plays the sounds. Loaded only in NBA mode, after both, and takes the football teams' place. */
(function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis, S = G.FNG_SCENES, X = G.FNG_MUSIC.FX, times = S.times, aim = S.aim;
  var OUT = 'cubic-bezier(.1,.7,.3,1)', FALL = 'cubic-bezier(.5,0,.9,.5)';
  Object.keys(S.SCENES).forEach(function (t) { delete S.SCENES[t]; delete S.LAND[t]; });
  S.PROPS.splice(0, S.PROPS.length, 'basketball', 'cape', 'charge', 'falcon', 'hornet', 'net', 'parquet', 'plume', 'puff', 'rapier', 'shamrock');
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
  function spark(k, color, len) { return k.box(5, len || 26, 'border-radius:9px;background:#fff;box-shadow:0 0 12px 3px ' + color); }
  function dust(k, n, y, tint, delay) { times(n, function (i, t, s) { k.near(k.paint('puff', tint), 260, [[s * 0.2, y, 0.3, i * 50, 0], [s * (0.6 + t * 1.3), y - i % 3 * 0.15, 1, i * 50 + 30, 0.85, 0.35], [s * (1 + t * 2.1), y - 0.1 - i % 3 * 0.25, 1.6, i * 50 + 60, 0]], 650, delay, { ease: OUT, gone: true }); }); }

  /* ---------------- the teams ---------------- */
  // a ball goes up, a red hawk snatches it out of the air, and drops it from high above: it lands as the logo
  add('ATL', 1010, function (k) {
    var red = 'sepia(1) hue-rotate(-38deg) saturate(2.6) brightness(.62) contrast(1.25)', W = innerWidth / 2 / k.unit, d = aim(-W, -1.7);
    glow(k, 'rgba(200,16,46,.7)', 1200, [[0, 0, 0.3, 0, 0], [0, 0, 1, 0, 1, 0.5], [0, 0, 1.4, 0, 0]], 1100, 0);
    k.near('basketball', px(k, 0.8), [[0.25, 5, 1, 0], [0, 0.32, 1, 200, 1, 0.8], [-0.02, 0.24, 1, 230]], 430, 0, { ease: 'cubic-bezier(.1,.6,.5,1)', gone: true });
    function hawk(size, list, ms, delay, turn, o) { k.near(k.sprite('falcon', 6, px(k, size), px(k, size * 1.067), 230, 'filter:' + red), 0, list, ms, delay, Object.assign({ ease: 'linear' }, o)); }
    // down from the right, over the ball, and away up to the left with it
    hawk(2.7, [[W + 1.6, -3, 0.7, -38], [0.3, -0.42, 1, -14, 1, 0.5], [-0.4, -0.5, 1, 8, 1, 0.6], [-W - 1.8, -3.4, 1.15, 24]], 880, 0);
    k.near('basketball', px(k, 0.8), [[-0.02, 0.24, 1, 230], [-0.42, 0.2, 1, 235, 1, 0.23], [-W - 1.8, -2.6, 1.15, 250]], 450, 430, { ease: 'linear', gone: true });
    k.shake(440); burst(k, 9, function (i) { var s = 80 + i % 3 * 24; return k.sprite('plume', 5, s * 0.275, s, 0, '', 0); }, 1.5, 620, 440);
    // the drop
    k.near('basketball', px(k, 1.4), [[0, -3.4, 1, 0], [0, 0, 1, 300]], 240, 770, { ease: FALL, gone: true });
    k.logo([[0, 0, 1.45, 0, 0], [0, 0, 1.45, 0, 1, 0.02], [0, 0, 0.86, 0, 1, 0.4], [0, 0]], 380, 1005); k.shake(1010); k.ring(1010, 12);
    burst(k, 18, function (i) { var s = 90 + i % 4 * 26; return k.sprite('plume', 5, s * 0.275, s, 0, '', i % 4 ? 0 : 1); }, 2.6, 780, 1000); dust(k, 6, 0.6, 'none', 1000);
  }, { animal: ['falcon', 0.12], fx: function (o, at, L) { X.whoosh(o, at(0), L * 0.38, 0.6, 400, 2600, [0.8, 0]); X.flaps(o, at(0.4), 4, 0.08, 0.4); X.whoosh(o, at(0.78), L * 0.22, 0.6, 2600, 500); } });

  // nothing but net: the logo drops clean through the hoop, the net stretches, whips back up, and the rim is gone
  add('BKN', 900, function (k) {
    var w = px(k, 2.5), h = w * 420 / 360, y = -0.95 + h * k.zoom / k.unit / 2 - 0.36, rim = [[0, y - 4.2, 1], [0, y, 1, 0, 1, 0.24], [0, y - 0.09, 1, 0, 1, 0.3], [0, y, 1, 0, 1, 0.36], [0, y, 1, 0, 1, 0.52], [0, y + 0.09, 1, 0, 1, 0.58], [0, y, 1, 0, 1, 0.82], [0, y - 4.6, 1]];
    glow(k, 'rgba(255,255,255,.34)', 1300, [[0, -0.3, 0.3, 0, 0], [0, -0.3, 1, 0, 1, 0.3], [0, 0, 1.2, 0, 1, 0.75], [0, 0, 1.6, 0, 0]], 1150, 0);
    k.near(k.sprite('net', 6, w, h, 0, '', 0), 0, rim, 1250, 0, { under: true });
    k.near(k.seq('net', 6, w, h, [[1, 0], [2, 600], [3, 700], [4, 850], [2, 930], [5, 980], [1, 1050]]), 0, rim, 1250, 0);
    k.logo([[0, -6, 0.92, -200], [0, -1.2, 0.92, -40, 1, 0.45], [0, -0.45, 0.82, -10, 1, 0.68], [0, 0.22, 1, 0, 1, 0.8], [0, -0.06, 1, 0, 1, 0.92], [0, 0]], 930, 160, 'linear');
    k.shake(620); k.shake(900); k.ring(900, 14);
    burst(k, 20, function (i) { return k.box(10 + i % 3 * 7, 10 + i % 3 * 7, 'background:' + (i % 2 ? '#fff' : '#9aa3ab') + ';border-radius:' + (i % 3 ? 2 : 50) + 'px'); }, 2.7, 720, 890);
  }, { lead: 2.4, hit: function () {}, fx: function (o, at, L) { X.whoosh(o, at(0.2), L * 0.45, 0.4, 2200, 600); X.noise(o, at(0.68), 0.3, 1.1, 'bandpass', 5200, 1500, { q: 1.4, a: 0.03 }); X.noise(o, at(0.9), 0.12, 0.6, 'highpass', 3000); X.kick(o, at(1), 0.7); } });

  // the parquet floor slams down panel by panel, and the logo is stamped on it like center court
  add('BOS', 1240, function (k) {
    var z = k.zoom, side = Math.max(innerWidth, innerHeight) / 4.6, cols = Math.ceil(innerWidth / side) | 1, rows = Math.ceil(innerHeight / side) + 1, n = 0, all = [];
    times(cols, function (c) { times(rows, function (r) { all.push([(c - (cols - 1) / 2) * side / k.unit, (r - (rows - 1) / 2) * side / k.unit + (innerHeight / 2 - k.top) / k.unit]); }); });
    // the far corners first, the middle last
    all.sort(function (a, b) { return (b[0] * b[0] + b[1] * b[1]) - (a[0] * a[0] + a[1] * a[1]); }).forEach(function (p, i) {
      var at = i / all.length * 760, d = 0.18, ms = 1240 - at + 330, f = function (t) { return Math.min(0.995, t / ms); }, s = i % 2 ? 1 : -1;
      k.near(k.pic('parquet', side / z + 1, side / z + 1), 0, [[p[0], p[1] - 0.6, 2.4, s * 40, 0], [p[0], p[1], 1, 0, 1, f(190)], [p[0], p[1], 1, 0, 1, f(1240 - at)], [p[0] * 1.9, p[1] * 1.9 + 0.3, 0.7, s * 60, 0]], ms, at, { under: true, ease: 'ease-in' });
      if (i % 4 === 3) k.shake(at + 180);
    });
    times(10, function (i, t, s) { k.near(k.pic('shamrock', 120 + i % 3 * 50, 120 + i % 3 * 50), 0, [[0, 0, 0.1, 0, 0], [s * (0.8 + t * 1.2), -1.5 + i % 5 * 0.55, 1, s * 160, 1, 0.35], [s * (1.1 + t * 2), -0.6 + i % 5 * 0.7, 0.9, s * 330, 0]], 800, 1235, { ease: OUT, gone: true }); });
    k.logo([[0, 0, 5, -30, 0], [0, 0, 3.4, -18, 1, 0.3], [0, 0, 0.9, 0, 1, 0.62], [0, 0, 1.05, 0, 1, 0.8], [0, 0]], 460, 960, 'ease-in'); k.shake(1240); k.ring(1240, 14);
  }, { lead: 1.6, hit: X.tom, fx: function (o, at) { times(12, function (i, t) { X.noise(o, at(0.14 + t * 0.6), 0.05, 0.8, 'bandpass', 700 + i % 4 * 160); X.tom(o, at(0.14 + t * 0.6), 0.3, 190 + i % 3 * 30); }); X.sparkle(o, at(1), 9, 0.5, 0.4); } });

  // hornets swarm in over a glowing honeycomb, then the biggest one turns around and stings the screen
  add('CHA', 1400, function (k) {
    var W = innerWidth / 2 / k.unit, hex = 'clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)', cell = px(k, 0.86), cw = 0.66, ch = 0.76;
    // honeycomb, spreading from the middle; the sting blows it apart
    times(37, function (i) {
      var q = [0, 0], ring = 0, m = i; while (m > 0) { ring++; if (m <= ring * 6) break; m -= ring * 6; }
      if (ring) { var side = Math.floor((m - 1) / ring), step = (m - 1) % ring, A = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], a = A[side], b = A[(side + 2) % 6]; q = [a[0] * ring + b[0] * step, a[1] * ring + b[1] * step]; }
      var x = q[0] * cw, y = (q[1] + q[0] / 2) * ch, at = ring * 90 + i % 5 * 24, f = (1310 - at) / (1750 - at);
      k.near(k.box(cell, cell * 0.87, hex + ';background:radial-gradient(closest-side,rgba(18,181,196,.1),' + (i % 3 ? 'rgba(0,140,168,.6)' : 'rgba(90,50,200,.75)') + ')'), 0, [[x, y, 0, 0, 0], [x, y, 0.97, 0, 1, 0.16], [x, y, 0.93, 0, 0.75, f], [x * 2.1 + 0.2, y * 2.1, 0.7, 120, 0]], 1750 - at, at, { under: true });
    });
    times(12, function (i) {
      var s = i % 2 ? 1 : -1, y = -1.4 + i % 6 * 0.55, f = [], size = 130 + i % 4 * 46;
      times(9, function (j, t) { f.push([s * (W + 1) * (1 - 2 * t) , y + Math.sin(j * 2.1 + i) * 0.42, 0.8 + 0.3 * Math.sin(j + i), Math.sin(j * 1.7 + i) * 14]); });
      k.near(k.sprite('hornet', 2, size, size * 0.77, 50 + i % 3 * 8), 0, f, 760 + i % 3 * 120, i * 42, { flip: s < 0, ease: 'linear', gone: true });
    });
    // the big one comes round and drives its stinger in; the tail is at its right end, so it backs into the middle
    k.near(k.sprite('hornet', 2, px(k, 3.1), px(k, 2.38), 56), 0, [[W + 2.4, -2.2, 0.5, -10], [-0.7, -1.3, 0.9, 10, 1, 0.45], [-1.45, -1.5, 1.05, -12, 1, 0.68], [-1.12, -0.86, 1.25, 8, 1, 0.8], [-1.3, -1.05, 1.2, 4, 1, 0.86], [-W - 2.6, -3, 0.9, 10]], 1040, 700, { ease: 'linear', gone: true });
    k.flash(1400); k.shake(1400); k.shake(1490); k.ring(1400, 12);
    burst(k, 22, function (i) { return spark(k, i % 2 ? '#12b5c4' : '#7a4dff', 30); }, 2.8, 560, 1390, { drop: 0.1 });
    k.logo([[0, 0, 0, 0, 0], [0, 0, 1.4, 6, 1, 0.45], [0, 0, 0.95, -3, 1, 0.72], [0, 0]], 380, 1385);
  }, { hit: function () {}, lead: 3, fx: function (o, at, L) {
    times(5, function (i) { X.note(o, at(i * 0.07), 175 + i * 23, L * 0.55, 0.13, { type: 'sawtooth', a: 0.15, vib: [24 + i * 3, 0.06], lp: [900, 2200], to: 205 + i * 17 }); });
    X.note(o, at(0.52), 120, L * 0.42, 0.42, { type: 'sawtooth', a: 0.2, vib: [30, 0.07], lp: [700, 2600], to: 190 }); X.whoosh(o, at(0.93), 0.12, 0.8, 900, 5000); X.noise(o, at(1), 0.12, 0.9, 'highpass', 2600);
  } });

  // a matador's cape swirls in, and the bull comes straight through it
  add('CHI', 1420, function (k) {
    glow(k, 'rgba(206,17,65,.75)', 1300, [[0, 0, 0.3, 0, 0], [0, 0, 0.8, 0, 0.7, 0.4], [0, 0, 1.5, 0, 1, 0.85], [0, 0, 1.6, 0, 0]], 1450, 0);
    var W = innerWidth / 2 / k.unit, run = [], T = 720;
    times(17, function (i, t) { run.push([Math.sin(i * 1.57) * 0.05 * (1 + t * 2), 0.05 + t * t * 0.35 - Math.abs(Math.sin(t * 12.5)) * 0.1 * (0.5 + t), 0.42 + Math.pow(t, 2.4) * 2.7, Math.sin(i * 1.57) * 2.5, i ? 1 : 0]); }); run.push([0, 0.5, 3.6, 0, 0]);
    k.near(k.sprite('charge', 8, 520, 572, 340, 'filter:brightness(.95) saturate(1.3)'), 0, run, T, 700, { ease: 'linear', gone: true });
    // in with a flourish, a taunting shake, then ripped away over the horns
    var cape = k.pic('cape', px(k, 3.2), px(k, 2.7)), turn = k.box(0, 0, ''); cape.style.position = 'absolute'; turn.appendChild(cape);
    cape.animate([1, 0.82, 1.04, 0.8, 1.05, 0.86, 1].map(function (s, i) { return { transform: 'scaleX(' + s + ') skewX(' + (i % 2 ? 9 : -8) + 'deg)' }; }), { duration: 1000, easing: 'ease-in-out' });
    k.near(turn, 0, [[W + 2.6, -0.5, 1, 40], [-0.25, 0.1, 1, -14, 1, 0.3], [0.12, 0, 1, 8, 1, 0.46], [-0.1, 0.05, 1, -6, 1, 0.6], [0, 0, 1.08, 3, 1, 0.74], [-1.6, -1.7, 1.5, -70, 1, 0.86], [-W - 3.4, -4, 1.6, -150]], 1330, 0, { gone: true });
    [760, 900, 1030, 1160, 1290].forEach(function (t) { k.shake(t); dust(k, 2, 0.75, 'sepia(1) hue-rotate(-30deg) saturate(1.5) brightness(.7)', t); });
    k.logo([[0, 0, 3.4, 0, 0], [0, 0, 2.7, 0, 1, 0.22], [0, 0, 0.88, 0, 1, 0.62], [0, 0]], 420, 1270, 'ease-in'); k.shake(1430); k.ring(1420, 14); dust(k, 8, 0.6, 'sepia(1) hue-rotate(-30deg) saturate(1.5) brightness(.7)', 1415);
  }, { hit: X.step, animal: ['bull', 0.45], fx: function (o, at, L) { [0, 0.18, 0.32].forEach(function (p, i) { X.noise(o, at(p), 0.26, 0.5, 'bandpass', 500 + i * 120, 1500, { a: 0.1, pan: [i % 2 ? -0.6 : 0.6, 0] }); }); X.noise(o, at(0.72), 0.3, 0.7, 'bandpass', 1800, 500, { a: 0.05 }); X.gallop(o, at(0.5), at(0.98), 0.075, 0.8); } });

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
    k.flash(1290); k.shake(1300); k.shake(1390); k.ring(1300, 12);
    burst(k, 22, function () { return spark(k, gold, 34); }, 2.7, 560, 1290, { drop: 0.2 });
    k.logo([[0, 0, 1.8, 0, 0], [0, 0, 1.6, 0, 1, 0.15], [0, 0, 0.9, 0, 1, 0.6], [0, 0]], 380, 1270);
  }, { lead: 3.6, hit: function () {}, fx: function (o, at, L) { X.clang(o, at(0.02), 0.25, 1900); X.slash(o, at(0.12), 0.5, 0.6); X.noise(o, at(0.18), L * 0.48, 0.6, 'bandpass', 2400, 5200, { q: 2.5, a: 0.1, pan: [0.5, -0.4] }); X.sizzle(o, at(0.2), L * 0.6, 0.25); X.slash(o, at(0.86), 0.9, 0.3); X.clang(o, at(1), 0.8, 1500); } });
})();
