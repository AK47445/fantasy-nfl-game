/* One roll animation and its sounds for each NBA team. web/scenes.js draws them (its top explains frames, near() and go()),
   and web/music.js plays the sounds. Loaded only in NBA mode, after both, and takes the football teams' place. */
(function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis, S = G.FNG_SCENES, X = G.FNG_MUSIC.FX, times = S.times, aim = S.aim;
  var OUT = 'cubic-bezier(.1,.7,.3,1)', FALL = 'cubic-bezier(.5,0,.9,.5)';
  Object.keys(S.SCENES).forEach(function (t) { delete S.SCENES[t]; delete S.LAND[t]; });
  S.PROPS.splice(0, S.PROPS.length, 'antler', 'basketball', 'boulder', 'bridge', 'cape', 'charge', 'checker', 'curtain', 'falcon', 'fireball', 'grizzly', 'hornet', 'horse', 'howl', 'lasso', 'moon', 'net', 'nugget', 'parquet', 'pickaxe', 'pine', 'piston', 'plume', 'powder', 'puff', 'racecar', 'rapier', 'rock', 'rocket', 'shamrock', 'shards', 'ship', 'strike1', 'strike2', 'swell', 'titanfire');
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
    k.flash(1270); k.shake(1400); k.shake(1490); k.ring(1400, 12);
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
    k.flash(1170); k.shake(1300); k.shake(1390); k.ring(1300, 12);
    burst(k, 22, function () { return spark(k, gold, 34); }, 2.7, 560, 1290, { drop: 0.2 });
    k.logo([[0, 0, 1.8, 0, 0], [0, 0, 1.6, 0, 1, 0.15], [0, 0, 0.9, 0, 1, 0.6], [0, 0]], 380, 1270);
  }, { lead: 3.6, hit: function () {}, fx: function (o, at, L) { X.clang(o, at(0.02), 0.25, 1900); X.slash(o, at(0.12), 0.5, 0.6); X.noise(o, at(0.18), L * 0.48, 0.6, 'bandpass', 2400, 5200, { q: 2.5, a: 0.1, pan: [0.5, -0.4] }); X.sizzle(o, at(0.2), L * 0.6, 0.25); X.slash(o, at(0.86), 0.9, 0.3); X.clang(o, at(1), 0.8, 1500); } });

  // a wild horse runs, a lasso drops over it and pulls tight, and it snaps the rope without slowing down
  add('DAL', 1420, function (k) {
    var W = innerWidth / 2 / k.unit, rope = 1050, w = px(k, 3.3), h = w * 350 / 480;
    glow(k, 'rgba(0,83,188,.75)', 1400, [[0, 0.2, 0.4, 0, 0], [0, 0.2, 1, 0, 1, 0.4], [0, 0, 1.4, 0, 1, 0.85], [0, 0, 1.6, 0, 0]], 1450, 0);
    // the ground rushing by
    times(20, function (i) { k.near(k.box(90 + i % 4 * 60, 4, 'border-radius:9px;background:linear-gradient(90deg,transparent,rgba(190,215,240,.7),transparent)'), 0, [[-W - 1, 1.15 + i % 5 * 0.16, 1], [W + 1, 1.15 + i % 5 * 0.16, 1]], 330 + i % 3 * 70, i * 60, { ease: 'linear', under: true, gone: true }); });
    k.near(k.sprite('horse', 6, w, h, 330), 0, [[W + 2.2, 0.1, 1], [0.1, 0, 1, 0, 1, 0.42], [0, 0, 1, 2, 1, 0.62], [0.32, -0.04, 1, 9, 1, 0.72], [-0.2, -0.08, 1.05, -6, 1, 0.78], [-W - 2.6, 0, 1.3, 0]], 1450, 0, { ease: 'linear', gone: true });
    times(9, function (i) { k.near(k.paint('puff', 'sepia(.4) brightness(.7)'), 230, [[0.9, 1.1, 0.3, i * 40, 0], [1.5, 0.95, 1, i * 40 + 30, 0.75, 0.35], [2.9, 0.75, 1.6, i * 40 + 80, 0]], 480, 480 + i * 75, { gone: true }); });
    // the loop spins in overhead, falls over its neck and jerks
    k.near(k.pic('lasso', px(k, 1.5), px(k, 0.9)), 0, [[W, -2.4, 1.2, -30], [0.2, -1.7, 1.1, 10, 1, 0.45], [-0.8, -0.55, 0.9, -18, 1, 0.72], [-0.72, -0.35, 0.62, -24, 1, 0.82], [-0.45, -0.42, 0.58, -20]], rope - 340, 340, { ease: 'linear', gone: true });
    k.near(k.box(px(k, W + 1), 9, 'margin-left:0;transform-origin:0 50%;border-radius:9px;background:repeating-linear-gradient(115deg,#e6cf9c 0 9px,#a98650 9px 13px)'), 0, [[-0.35, -0.42, 1, -13, 0], [-0.4, -0.38, 1, -11, 1, 0.3], [-0.15, -0.42, 1, -13]], 200, rope - 200, { gone: true });
    k.shake(rope - 170); k.shake(rope); k.flash(rope - 130);
    times(8, function (i, t, s) { k.near(k.box(70 + i % 3 * 30, 9, 'border-radius:9px;background:repeating-linear-gradient(115deg,#e6cf9c 0 9px,#a98650 9px 13px)'), 0, [[0, -0.4, 1, i * 40], [s * (0.8 + t), -1 + i % 4 * 0.35, 1, i * 40 + 200, 1, 0.45], [s * (1.4 + t * 1.6), 1 + i % 3 * 0.3, 0.9, i * 40 + 430, 0]], 620, rope, { ease: OUT, gone: true }); });
    k.logo([[1.2, 0, 0.5, 0, 0], [0.7, 0, 0.9, 0, 1, 0.2], [-0.16, 0, 1.2, -5, 1, 0.6], [0, 0]], 420, 1200); k.shake(1420); k.ring(1420, 12); dust(k, 6, 0.6, 'sepia(.4) brightness(.8)', 1400);
  }, { hit: function () {}, animal: ['bronco', 0.68], fx: function (o, at, L) { X.gallop(o, at(0.05), at(1), 0.085, 0.8); [0.28, 0.38, 0.48].forEach(function (p) { X.whoosh(o, at(p), 0.13, 0.35, 500, 1600); }); X.note(o, at(0.62), 190, 0.17, 0.35, { type: 'sawtooth', to: 620, lp: [600, 2000] }); X.noise(o, at(0.74), 0.09, 1.2, 'highpass', 1400); X.boom(o, at(0.74), 0.5); } });

  // two miners swing in turn, the rock cracks open, and it is full of gold
  add('DEN', 1180, function (k) {
    var hits = [330, 610, 890], land = 1180, w = px(k, 0.95), h = w * 900 / 460, m = Math.min(1, innerWidth / 2 / k.unit / 2.1);
    glow(k, 'rgba(255,150,20,.5)', 1300, [[0, 0, 0.3, 0, 0], [0, 0, 0.6, 0, 0.5, 0.3], [0, 0, 0.9, 0, 0.9, 0.7], [0, 0, 1.7, 0, 1, 0.92], [0, 0, 1.8, 0, 0]], 1300, 0);
    k.near(k.pic('boulder', px(k, 2.1), px(k, 1.68)), 0, [[0, 0.1, 0.9, 0, 0], [0, 0.05, 1, 0, 1, 0.12]].concat([].concat.apply([], hits.map(function (t, i) { return [[0, 0.05, 1, 0, 1, t / land], [i % 2 ? -0.07 : 0.07, 0.1, 0.95, i % 2 ? -4 : 4, 1, (t + 40) / land], [0, 0.05, 1 + i * 0.03, 0, 1, (t + 130) / land]]; })), [[0, 0, 1.2, 0, 1]]), land, 0, { under: true, gone: true });
    // gold light through the cracks, wider with every hit
    hits.forEach(function (t, i) { times(4, function (j) { var a = [-150, -35, 40, 160][j] + i * 27; k.raw(k.box(px(k, 0.5 + i * 0.2), 10 + i * 6, 'margin:0;transform-origin:0 0;background:linear-gradient(90deg,#fff,#ffcf3f 60%,#ff9d00);clip-path:polygon(0 0,22% 55%,30% 20%,61% 80%,66% 42%,100% 60%,64% 66%,60% 100%,30% 45%,21% 80%)'), 0, 0.02, [{ transform: 'rotate(' + a + 'deg) scaleX(0)', opacity: 1 }, { transform: 'rotate(' + a + 'deg) scaleX(1)', opacity: 1, offset: 0.2 }, { transform: 'rotate(' + a + 'deg) scaleX(1.05)', opacity: 1, offset: 0.99 }, { transform: 'scaleX(0)', opacity: 0 }], land - t, t, { under: true }); }); });
    // each pick turns around the end of its handle
    [-1, 1].forEach(function (s) {
      var arm = k.box(0, 0, ''); arm.appendChild(k.pic('pickaxe', w, h)).style.cssText += ';position:absolute;margin:' + -h * k.zoom + 'px 0 0 ' + -w * k.zoom / 2 + 'px';
      var mine = hits.filter(function (t, i) { return (i % 2 ? 1 : -1) === s || i === 2; }), f = [[s * 1.85 * m, 1.5, 1, s * 60 * m, 0]];
      mine.forEach(function (t) { f.push([s * 1.75 * m, 1.15, 1, s * 48 * m, 1, (t - 130) / land], [s * 1.6 * m, 0.98, 1, s * -40 * m, 1, t / land], [s * 1.62 * m, 1, 1, s * -36 * m, 1, (t + 50) / land]); });
      f.push([s * 1.8 * m, 1.2, 1, s * 40 * m, 1, 0.92], [s * 3.6, 2.8, 1, s * 120, 0]);
      k.near(arm, 0, f, land, 0, { ease: 'linear' });
    });
    hits.forEach(function (t, i) { k.shake(t); burst(k, 9 + i * 3, function (j) { return j % 3 ? k.sprite('shards', 4, 44, 44, 0, '', j % 4) : spark(k, '#ffc62e', 24); }, 1.5 + i * 0.3, 520, t, { y: -0.2 }); });
    k.flash(land - 130); k.shake(land); k.shake(land + 90); k.ring(land, 14);
    burst(k, 20, function (i) { var s = 60 + i % 4 * 30; return i % 3 ? k.sprite('nugget', 4, s, s, 0, '', i % 4) : k.sprite('rock', 4, s * 1.3, s * 1.3, 0, '', i % 4); }, 2.9, 790, land - 10, { drop: 1.3 });
    k.logo([[0, 0, 0.3, 0, 0], [0, 0, 1.35, 0, 1, 0.45], [0, 0, 0.94, 0, 1, 0.75], [0, 0]], 380, land - 40);
  }, { hit: function (o, t, v) { X.clang(o, t, v * 0.9, 1050); X.boom(o, t, v * 0.6); X.noise(o, t, 0.12, v, 'bandpass', 1200); }, fx: function (o, at) { [0.2, 0.44, 0.67].forEach(function (p) { X.whoosh(o, at(p), 0.1, 0.4, 500, 2200); }); X.noise(o, at(1), 0.5, 0.8, 'lowpass', 1600, 200); X.sparkle(o, at(1), 14, 0.6, 0.6); } });

  // an engine turns over: five pistons fire one after another, faster and faster, then all at once
  add('DET', 1330, function (k) {
    var land = 1330, W = Math.min(innerWidth / 2 / k.unit, 3.4), gap = W * 2 / 5, w = px(k, gap * 0.86), h = w * 2.5, half = h * k.zoom / k.unit / 2, up = -0.62;
    // the rod goes on past the bottom of any screen
    function piston() { var all = k.box(0, 0, ''), rod = w * 0.3, z = k.zoom; all.appendChild(k.box(rod, px(k, 5), 'position:absolute;margin:' + (h / 2 - 12) * z + 'px 0 0 ' + -rod / 2 * z + 'px;background:linear-gradient(90deg,#59626e,#a4afbb 40%,#6d7783)')); all.appendChild(k.pic('piston', w, h)).style.position = 'absolute'; return all; }
    // when each one is at the top
    var beats = [[200, 0], [340, 3], [460, 1], [570, 4], [670, 2], [760, 0], [840, 3], [915, 1], [985, 4], [1050, 2]];
    glow(k, 'rgba(200,16,46,.6)', 1500, [[0, 0, 0.5, 0, 0], [0, 0, 1, 0, 0.8, 0.5], [0, 0, 1.5, 0, 1, 0.9], [0, 0, 1.6, 0, 0]], 1400, 0);
    times(5, function (i) {
      var x = (i - 2) * gap, low = up + 0.95, f = [[x, 5 + half, 1, 0], [x, low + half, 1, 0, 1, 0.06]];
      beats.forEach(function (b) { if (b[1] === i) f.push([x, low + half, 1, 0, 1, (b[0] - 90) / land], [x, up + half, 1, 0, 1, b[0] / land], [x, low + half, 1, 0, 1, (b[0] + 90) / land]); });
      f.push([x, low + 0.25 + half, 1, 0, 1, 0.9], [x, up - 0.1 + half, 1, 0, 1, 0.985], [x, up + half, 1, 0, 1]);
      k.near(piston(), 0, f, land, 0, { ease: 'linear', under: true, gone: true });
      k.near(piston(), 0, [[x, up + half, 1, 0], [x * 1.3, 5 + half, 1, x * 9]], 360, land, { ease: 'ease-in', under: true, gone: true });
    });
    beats.forEach(function (b, n) {
      var x = (b[1] - 2) * gap; k.near(k.sprite('fireball', 10, px(k, Math.min(1.5, gap * 1.6)), px(k, Math.min(1.5, gap * 1.6)), 300, '', b[0] - 10), 0, [[x, up - 0.35, 0.8 + n * 0.05], [x, up - 0.75, 1.1 + n * 0.05]], 310, b[0] - 10, { gone: true });
      if (n % 2) k.shake(b[0]);
    });
    times(5, function (i) { var x = (i - 2) * gap; k.near(k.sprite('fireball', 10, px(k, gap * 2), px(k, gap * 2), 460, '', land - 20), 0, [[x, up - 0.2, 0.8], [x * 1.3, up - 1.1, 1.4]], 480, land - 20, { gone: true }); });
    k.flash(land - 130); k.shake(land); k.shake(land + 90); k.ring(land, 14);
    burst(k, 18, function (i) { return spark(k, i % 2 ? '#ff7a1a' : '#ffd36b', 32); }, 2.7, 600, land);
    k.logo([[0, 0.6, 0.4, 0, 0], [0, -0.35, 1.3, 0, 1, 0.45], [0, 0.06, 0.95, 0, 1, 0.75], [0, 0]], 420, land - 20);
  }, { hit: function () {}, lead: 1.3, fx: function (o, at) {
    [200, 340, 460, 570, 670, 760, 840, 915, 985, 1050].forEach(function (b, i) { var t = at(b / 1330); X.kick(o, t, 0.7); X.noise(o, t, 0.09, 0.6, 'lowpass', 1500, 200); X.clang(o, t - 0.03, 0.12, 700 + i % 3 * 120); });
    X.note(o, at(0.1), 48, 1.1, 0.4, { type: 'sawtooth', to: 130, a: 0.1, lp: [300, 1300] }); X.blast(o, at(1), 0.9);
  } });

  // a three from way downtown: over the Golden Gate, through the fog, and down as the logo
  add('GS', 1420, function (k) {
    var land = 1420, W = innerWidth / 2 / k.unit, w = px(k, Math.max(5.6, Math.min(W * 2.1, 8))), h = w * 620 / 1500, by = 0.75, arc = [], T = 900, from = 430;
    glow(k, 'rgba(40,90,190,.8)', 1700, [[0, 0.8, 0.4, 0, 0], [0, 0.6, 1, 0, 0.9, 0.4], [0, 0, 1.2, 0, 1, 0.9], [0, 0, 1.4, 0, 0]], 1500, 0);
    k.near(k.pic('bridge', w, h), 0, [[0, by + 3.6, 1.05, 0], [0, by - 0.08, 1, 0, 1, 0.33], [0, by, 1, 0, 1, 0.4], [0, by, 1, 0, 1, 0.8], [0, by + 4.6, 1.1, 0]], 1720, 0, { under: true });
    // fog rolls across in front of it
    times(9, function (i, t, s) { var y = 0.95 + i % 4 * 0.42; k.near(k.paint('puff', 'brightness(1.1)'), 520 + i % 3 * 160, [[s * (W + 1.5), y, 1.1, i * 30, 0], [s * (W * 0.35 + 0.3 * i % 1), y, 1.2, i * 30 + 12, 0.34, 0.35], [-s * W * 0.2, y + 0.1, 1.3, i * 30 + 24, 0.3, 0.78], [-s * (W + 1), y + 0.5, 1.5, i * 30 + 40, 0]], 1650 - i * 30, i * 30, { ease: 'linear', under: i % 2 > 0 }); });
    var peak = Math.max(-2.05, 0.6 - k.top / k.unit);
    times(17, function (i, t) { arc.push([-(W + 0.6) * (1 - t), peak + (t < 0.55 ? 2.4 : -peak) * Math.pow((t - 0.55) / (t < 0.55 ? 0.55 : 0.45), 2), 0.6 + t * 0.7, t * 620]); });
    times(5, function (j) { k.near(k.box(px(k, 0.42 - j * 0.06), px(k, 0.42 - j * 0.06), 'border-radius:50%;background:radial-gradient(closest-side,#fff3c0,rgba(255,199,44,.75) 50%,transparent)'), 0, arc.map(function (p) { return p.slice(0, 3); }), T, from + 22 + j * 20, { ease: 'linear', gone: true }); });
    k.near('basketball', px(k, 0.95), arc, T, from + 90, { ease: 'linear', gone: true });
    k.shake(560); k.flash(land - 130); k.shake(land); k.shake(land + 80); k.ring(land, 14);
    burst(k, 24, function (i) { return spark(k, i % 2 ? '#ffc72c' : '#4a8cff', 34); }, 2.8, 620, land);
    k.logo([[0, 0, 1.1, 0, 0], [0, 0, 1.4, 0, 1, 0.3], [0, 0, 0.93, 0, 1, 0.65], [0, 0]], 400, land - 10);
  }, { lead: 1.8, fx: function (o, at, L) { [[43, 0], [50, 0.02]].forEach(function (n) { X.note(o, at(n[1]), X.hz(n[0]), 0.65, 0.35, { type: 'sawtooth', a: 0.12, hold: 1, lp: [250, 700] }); }); X.rumble(o, at(0), 0.5, 0.7); X.whoosh(o, at(0.36), L * 0.62, 0.5, 700, 3200, [-0.8, 0]); X.noise(o, at(0.99), 0.3, 1, 'bandpass', 5000, 1500, { q: 1.4 }); X.blast(o, at(1), 0.6); } });

  // three, two, one, liftoff: the rocket goes straight up and the logo rides in behind it
  add('HOU', 1500, function (k) {
    var land = 1500, go = 780, w = px(k, 1.0), h = w * 2.5, top = -k.top / k.unit, low = (innerHeight - k.top) / k.unit, side = -Math.min(1.55, innerWidth / 2 / k.unit - 0.55);
    glow(k, 'rgba(206,17,65,.65)', 1300, [[0, 0.6, 0.3, 0, 0], [0, 0.6, 0.6, 0, 0.6, 0.4], [0, 0.6, 1.5, 0, 1, 0.55], [0, 0, 1.6, 0, 0.8, 0.9], [0, 0, 1.6, 0, 0]], 1580, 0);
    [3, 2, 1].forEach(function (n, i) { var d = k.box(px(k, 2.4), px(k, 2.4), 'display:grid;place-items:center;font:900 ' + px(k, 2.3) * k.zoom + 'px/1 Arial Black,Arial,sans-serif;color:#ce1141;text-shadow:0 0 30px rgba(255,60,90,.8)'); d.textContent = n; k.near(d, 0, [[side, -0.1, 1.9, 0, 0], [side, -0.1, 1, 0, 1, 0.25], [side, -0.1, 0.95, 0, 1, 0.75], [side, -0.1, 0.7, 0, 0]], 250, 30 + i * 245, { gone: true, ease: 'ease-out' }); });
    var fly = [[0, 0.25, 1, 0, 0], [0, 0.25, 1, 0, 1, 0.1]];
    times(9, function (i) { fly.push([i % 2 ? 0.03 : -0.03, 0.25, 1, i % 2 ? 0.7 : -0.7, 1, (400 + i * 45) / 1250]); }); fly.push([0, -0.1, 1, 0, 1, 0.72], [0, top - 2.2, 1.08, 0]);
    k.near(k.pic('rocket', w, h), 0, fly, 1250, 0, { gone: true, ease: 'ease-in' });
    k.near(k.sprite('titanfire', 20, px(k, 1.1), px(k, 2.2), 420, 'transform:rotate(180deg)', undefined), 0, [[0, 2.15, 0.2, 0, 0], [0, 2.4, 1, 0, 1, 0.3], [0, 2.1, 1.1, 0, 1, 0.47], [0, top - 0.1, 1.3, 0]], 640, 610, { gone: true, ease: 'ease-in' });
    // smoke rolls out along the ground, then the column it leaves behind clears
    times(16, function (i, t, s) { k.near(k.paint('puff', i % 3 ? 'brightness(1.25)' : 'sepia(1) saturate(3) hue-rotate(-15deg)'), 330, [[0, 1.75, 0.3, i * 40, 0], [s * (0.5 + t * 1.6), 1.75 - i % 4 * 0.12, 1, i * 40 + 30, 0.95, 0.35], [s * (1.3 + t * 2.6), 1.5 - i % 4 * 0.3, 1.8, i * 40 + 70, 0]], 800, 600 + i * 22, { ease: OUT }); });
    times(8, function (i, t) { k.near(k.paint('puff', 'brightness(1.35)'), 270, [[0, 1.4 - t * 3.6, 0.3, i * 50, 0], [(i % 2 ? 0.16 : -0.16), 1.4 - t * 3.6, 1, i * 50 + 20, 0.8, 0.35], [(i % 2 ? 0.6 : -0.6), 1.5 - t * 3.6, 1.5, i * 50 + 60, 0]], 560, 980 + i * 28, { under: true }); });
    [620, 760, 880, 1000, 1110].forEach(k.shake);
    k.logo([[0, low + 1.6, 0.8], [0, -0.32, 1.12, 0, 1, 0.55], [0, 0.07, 0.97, 0, 1, 0.8], [0, 0]], 640, 1140, 'ease-out'); k.shake(land); k.ring(land, 14);
    burst(k, 18, function (i) { return spark(k, i % 2 ? '#ff7a1a' : '#ff3158', 30); }, 2.5, 600, land - 10);
  }, { hit: X.boom, fx: function (o, at, L) { [30, 275, 520].forEach(function (b, i) { X.note(o, at(b / 1500), i < 2 ? 880 : 1320, 0.13, 0.35, { type: 'square', hold: 1, lp: [2500, 2500] }); }); X.noise(o, at(0.4), L * 0.65, 1.3, 'lowpass', 500, 1500, { a: 0.25 }); X.rumble(o, at(0.38), L * 0.55, 1.2); X.whoosh(o, at(0.68), L * 0.34, 0.6, 400, 3600); } });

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

  // a clipper ship rides a stormy sea, climbs one huge wave and crashes down on it, and the logo comes out of the spray
  add('LAC', 1500, function (k) {
    var land = 1500, W = innerWidth / 2 / k.unit, tint = 'saturate(1.1) hue-rotate(12deg)', y, w = px(k, 3.1), h = w * 760 / 900;
    glow(k, 'rgba(60,110,200,.55)', 1700, [[0, -0.4, 0.5, 0, 0], [0, -0.4, 1, 0, 1, 0.3], [0, 0, 1.2, 0, 1, 0.85], [0, 0, 1.4, 0, 0]], 1600, 0);
    [[-0.55, 180, 1], [0.6, 700, 2]].forEach(function (b) { k.near(k.pic('strike' + b[2], px(k, 1.7), px(k, 2.4)), 0, [[b[0] * W, -0.8, 1, 0, 0], [b[0] * W, -0.8, 1, 0, 1, 0.12], [b[0] * W, -0.8, 1, 0, 0.3, 0.3], [b[0] * W, -0.8, 1, 0, 1, 0.42], [b[0] * W, -0.8, 1, 0, 0]], 330, b[1], { under: true, gone: true }); k.flash(b[1] - 100); });
    times(26, function (i) { var x = -W - 1 + (i * 0.618 % 1) * (W * 2 + 3); k.near(k.box(3, 70, 'border-radius:9px;background:linear-gradient(transparent,rgba(200,220,245,.55))'), 0, [[x + 0.9, -3.4, 1, 14], [x - 0.9, 4, 1, 14]], 420, (i * 53) % 1000, { ease: 'linear', gone: true, under: i % 2 > 0 }); });
    y = k.swell([[-0.35, 1.02, 0.5]], tint, 0, 1900);
    k.near(k.pic('ship', w, h), 0, [[W + 2.4, y - 0.7, 0.8, -4], [W * 0.5, y - 1.0, 0.85, 7, 1, 0.25], [W * 0.18, y - 0.75, 0.92, -8, 1, 0.45], [0.2, y - 1.55, 1.05, 16, 1, 0.72], [0.05, y - 1.75, 1.1, 9, 1, 0.8], [-0.1, y - 0.5, 1.15, -17, 1, 0.95], [-0.15, y + 1.6, 1.1, -14, 0]], 1580, 0, { under: true });
    k.swell([[0.05, 1, 0.85, true], [0.4, 1.08, 1.1, true]], tint, 60, 1900);
    k.spray(-0.7, y, 1.3, 480); k.spray(-1, y - 0.2, 1.9, land - 170); k.spray(0.6, y - 0.2, 1.7, land - 150); k.spray(0, y - 0.2, 2.4, land - 160);
    k.shake(520); k.shake(land); k.shake(land + 90); k.ring(land, 12);
    k.logo([[0, 2.4, 0.5, 14, 0], [0, 1.6, 0.8, 12, 1, 0.25], [0, -0.28, 1.15, -7, 1, 0.65], [0, 0]], 480, land - 180, OUT);
  }, { hit: X.boom, fx: function (o, at, L) { X.wave(o, at(0), L * 0.6, 0.7); X.wave(o, at(0.45), L * 0.75, 0.9); [0.12, 0.47].forEach(function (p) { X.thunder(o, at(p), 0.8); }); times(3, function (i) { X.note(o, at(0.25 + i * 0.2), 150 + i * 20, 0.24, 0.16, { type: 'sawtooth', to: 110, vib: [28, 0.12], lp: [500, 900] }); }); X.noise(o, at(0.97), 0.7, 1, 'highpass', 1300); X.bell(o, at(0.3), 0.35, 520); } });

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

  // something big is coming through the woods: the trees go down one by one, closer and closer, until the grizzly roars
  add('MEM', 1450, function (k) {
    var land = 1450, W = innerWidth / 2 / k.unit, night = 'hue-rotate(60deg) brightness(', blue = 'filter:hue-rotate(195deg) saturate(.65) brightness(1.05)', rows = [[0.42, 8, 0.55, 0.4], [0.68, 6, 0.75, 0.62], [1, 4, 1, 0.8]];
    glow(k, 'rgba(93,118,169,.75)', 1300, [[0, -0.2, 0.5, 0, 0], [0, -0.2, 0.9, 0, 0.8, 0.25], [0, 0, 1.3, 0, 1, 0.85], [0, 0, 1.4, 0, 0]], 1500, 0);
    k.near(k.sprite('grizzly', 4, px(k, 2.3), px(k, 2.4), 0, blue, 0), 0, [[0, 0.2, 0.3, 0, 0], [0.04, 0.15, 0.36, 2, 1, 0.15], [-0.05, 0.2, 0.5, -3, 1, 0.4], [0.05, 0.15, 0.7, 3, 1, 0.68], [0, 0.1, 0.95, 0, 1, 0.99], [0, 0.1, 0.95, 0, 0]], 1000, 0, { under: true });
    var roar = k.seq('grizzly', 4, px(k, 2.3), px(k, 2.4), [[0, 0], [1, 1010], [2, 1060], [3, 1110]]); roar.firstChild.style.cssText += ';' + blue;
    k.near(roar, 0, [[0, 0.1, 0.95, 0, 0], [0, 0.1, 0.95, 0, 1, 0.01], [0, 0, 1.25, -2, 1, 0.3], [0.02, 0.05, 1.45, 2, 1, 0.6], [0, 0.3, 2.6, 0, 1, 0.95], [0, 0.4, 3, 0, 0]], 480, 1000, { gone: true });
    // each row of trees falls outward from where it stands
    rows.forEach(function (r, n) {
      times(r[1], function (i, t, s) {
        var x = -W * 0.95 + t * W * 1.9, size = px(k, 1.9 * r[0]), h = size * 900 / 420, tree = k.box(0, 0, ''), at = 330 + n * 260 + Math.abs(i - (r[1] - 1) / 2) * 34, side = x < 0 ? -1 : 1, base = 0.75 + n * 0.45, pic = k.pic('pine', size, h);
        pic.style.cssText += ';position:absolute;margin:' + -h * k.zoom + 'px 0 0 ' + -size * k.zoom / 2 + 'px;filter:' + night + r[2] + ')'; tree.appendChild(pic);
        k.near(tree, 0, [[x, base, 1, 0, 0], [x, base, 1, 0, 1, 0.1], [x, base, 1, side * -3, 1, (at - 60) / 1400], [x, base, 1, 0, 1, at / 1400], [x + side * 0.4, base + 0.1, 1, side * 84, 1, (at + 230) / 1400], [x + side * 0.9, base + 1.2, 1.1, side * 95, 0, (at + 420) / 1400], [x + side, base + 2, 1, side * 95, 0]], 1400, 0, { ease: 'ease-in' });
      });
      k.shake(430 + n * 260); dust(k, 4, 0.8 + n * 0.3, 'brightness(.7) sepia(1) hue-rotate(170deg)', 480 + n * 260);
    });
    k.shake(1080); k.shake(1200); k.shake(land); k.ring(land, 14);
    k.logo([[0, 0.1, 3, 0, 0], [0, 0.1, 2.4, 0, 1, 0.25], [0, 0, 0.88, 0, 1, 0.65], [0, 0]], 420, land - 170, 'ease-in'); dust(k, 6, 0.6, 'none', land);
  }, { hit: X.step, animal: ['bear', 0.66], fx: function (o, at) { [430, 690, 950].forEach(function (b, i) { var t = at(b / 1450); times(4, function (j) { X.noise(o, t - 0.09 + j * 0.03, 0.03, 0.8, 'bandpass', 1500 + j * 300); }); X.noise(o, t + 0.03, 0.3, 0.5 + i * 0.15, 'lowpass', 1200, 200); }); X.rumble(o, at(0), 1, 0.6); } });

  // a ring of fire lights up, and a burning ball flies through it straight at the screen
  add('MIA', 1280, function (k) {
    var land = 1280, R = 1.3;
    glow(k, 'rgba(249,110,27,.7)', 1400, [[0, 0, 0.3, 0, 0], [0, 0, 1, 0, 0.9, 0.35], [0, 0, 1.4, 0, 1, 0.88], [0, 0, 1.6, 0, 0]], 1340, 0);
    k.near(k.box(px(k, R * 2 + 0.12), px(k, R * 2 + 0.12), 'border-radius:50%;border:' + 15 * k.zoom + 'px solid #e8e2dc;box-shadow:0 0 34px #ff7a1a,inset 0 0 34px #ff7a1a'), 0, [[0, 0, 0.7, 0, 0], [0, 0, 1, 0, 1, 0.14], [0, 0, 1, 0, 1, 0.86], [0, 0, 2.7, 0, 0]], land, 0, { under: true });
    // the flames run around it both ways from the bottom
    times(22, function (i) {
      var a = 1.5708 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.2856, x = Math.cos(a) * R, y = Math.sin(a) * R, at = 90 + Math.ceil(i / 2) * 32, turn = a * 57.3 + 90, d = 0.3;
      k.near(k.seq('titanfire', 20, px(k, 0.62), px(k, 1.24), times2(24, function (j) { return [j < 5 ? j * 3 : 13 + (j * 2 + i) % 7, at + j * 48]; })), 0, [[x, y, 0.1, turn, 0], [x + Math.cos(a) * d, y + Math.sin(a) * d, 1.1, turn, 1, 0.12], [x + Math.cos(a) * d, y + Math.sin(a) * d, 0.95, turn, 1, 0.8], [x * 2.9, y * 2.9, 2, turn, 0]], land - at + 20, at);
    });
    // the ball: small and far away, then through the ring and into the screen
    var fly = [[0.9, 0.9, 0.05, 0, 0], [0.75, 0.55, 0.12, 200, 1, 0.12], [0.3, -0.25, 0.35, 420, 1, 0.45], [0, 0, 1, 640, 1, 0.75], [0, 0, 3.9, 800]];
    times(6, function (j) { k.near(k.sprite('fireball', 10, px(k, 2.1), px(k, 2.1), 0, '', 4 + j % 3), 0, fly.map(function (p) { return [p[0], p[1], p[2] * (1 - j * 0.09), p[3] * 0.3 + j * 60, p[4] === undefined ? 0.95 : p[4], p[5]]; }), 690, 590 + j * 16, { ease: 'ease-in', gone: true }); });
    k.near('basketball', px(k, 1.05), fly, 690, 600, { ease: 'ease-in', gone: true });
    k.shake(480); k.flash(land - 130); k.shake(land); k.shake(land + 90); k.ring(land, 14);
    times(14, function (i) { var a = i * 0.4488, s = 0.75 + i % 3 * 0.3; k.near(k.sprite('fireball', 10, px(k, s), px(k, s), 520, '', land), 0, [[Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.6, i * 50], [Math.cos(a) * 2.3, Math.sin(a) * 1.7, 1.3, i * 50 + 60]], 540, land, { ease: OUT, gone: true }); });
    burst(k, 18, function (i) { return spark(k, i % 2 ? '#ff7a1a' : '#ffd36b', 26); }, 2.6, 620, land);
    k.logo([[0, 0, 2.6, 0, 0], [0, 0, 1.9, 0, 1, 0.25], [0, 0, 0.9, 0, 1, 0.65], [0, 0]], 380, land - 60);
  }, { hit: X.boom, fx: function (o, at, L) { X.noise(o, at(0.05), 0.5, 0.9, 'bandpass', 300, 1300, { a: 0.3 }); X.sizzle(o, at(0.1), L * 0.85, 0.35); X.whoosh(o, at(0.46), L * 0.54, 0.9, 250, 2600); X.blast(o, at(1), 1); } });

  // a huge rack of antlers rises out of the forest, thrashes left and right, and comes down with the logo under it
  add('MIL', 1350, function (k) {
    var land = 1350, W = innerWidth / 2 / k.unit, w = px(k, 1.75), h = w * 860 / 560, root = 1.35, mist = 'sepia(1) hue-rotate(75deg) saturate(2) brightness(.55)';
    glow(k, 'rgba(0,110,50,.85)', 1500, [[0, 0.4, 0.4, 0, 0], [0, 0.2, 1, 0, 1, 0.35], [0, 0, 1.2, 0, 1, 0.85], [0, 0, 1.4, 0, 0]], 1420, 0);
    times(6, function (i, t, s) { var size = px(k, 1.5 + i % 3 * 0.5), x = s * W * (0.55 + t * 0.4); k.near(k.paint('pine', 'brightness(.5)'), size * 1.9, [[x, 1.6, 1, 0, 0], [x, 0.9, 1, 0, 1, 0.2], [x, 0.9, 1, 0, 1, 0.8], [x * 1.6, 1.6, 1.2, 0, 0]], land, 0, { under: true }); });
    // eyes shine first
    [-1, 1].forEach(function (s) { k.near(k.box(34, 24, 'border-radius:50%;background:radial-gradient(#fff,#e9ffd0 40%,#7be08a);box-shadow:0 0 30px 8px rgba(130,255,160,.7)'), 0, [[s * 0.3, 1.05, 0.2, 0, 0], [s * 0.3, 1.05, 1, 0, 1, 0.12], [s * 0.3, 1.05, 1, 0, 1, 0.5], [s * 0.3, 1.05, 1, 0, 0]], 800, 40); });
    // both sides hang off one head, so they thrash together
    var head = k.box(0, 0, '');
    [-1, 1].forEach(function (s) {
      var a = k.pic('antler', w, h), side = k.box(0, 0, 'position:absolute;transform:scaleX(' + -s + ')'); a.style.cssText += ';position:absolute;margin:' + -h * k.zoom + 'px 0 0 ' + -(w * 0.89 + px(k, 0.17)) * k.zoom + 'px'; if (s > 0) side.style.transform = 'scaleX(-1)'; else side.style.transform = 'none'; side.appendChild(a); head.appendChild(side);
      // it grows from the skull up
      a.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 480, delay: 90, easing: 'ease-out', fill: 'both' });
    });
    k.near(head, 0, [[0, root + 0.2, 0.85, 0, 0], [0, root + 0.1, 0.9, 0, 1, 0.05], [0, root, 1, 0, 1, 0.42], [-0.35, root, 1.02, -24, 1, 0.53], [0.4, root, 1.05, 26, 1, 0.66], [-0.22, root - 0.1, 1.06, -15, 1, 0.76], [0, root - 0.45, 0.95, 0, 1, 0.86], [0, root + 0.2, 1.9, 0, 1, 0.99], [0, root + 0.2, 1.9, 0, 0]], land, 0, { ease: 'ease-in-out' });
    [720, 890, 1030].forEach(function (t, n) { k.shake(t); times(9, function (i, u, s) { var x = (n % 2 ? 1 : -1) * 1.2; k.near(k.box(16, 24, 'border-radius:90% 0 90% 0;background:' + ['#3f8f3a', '#7fae3d', '#c9a227'][i % 3]), 0, [[x, -0.6, 0.6, i * 40, 0], [x + s * (0.4 + u), -1.1 + i % 4 * 0.2, 1, i * 40 + 120, 1, 0.3], [x + s * (0.6 + u * 1.2), 1.2, 1, i * 40 + 400, 0]], 620, t - 40, { gone: true }); }); });
    times(6, function (i, t, s) { k.near(k.paint('puff', mist), 480, [[s * 2.4, 1.3, 1, 0, 0], [s * 1.2, 1.2 - i % 3 * 0.15, 1.3, 15, 0.7, 0.4], [s * 0.2, 1.3, 1.5, 30, 0]], land, i * 40, { ease: 'linear' }); });
    k.shake(land); k.shake(land + 80); k.ring(land, 14); dust(k, 6, 0.6, mist, land);
    burst(k, 18, function (i) { return k.box(20, 30, 'border-radius:90% 0 90% 0;background:' + ['#3f8f3a', '#7fae3d', '#eee1c6'][i % 3]); }, 2.6, 780, land);
    k.logo([[0, 0.4, 2.9, 0, 0], [0, 0.2, 2.3, 0, 1, 0.25], [0, 0, 0.9, 0, 1, 0.65], [0, 0]], 400, land - 140, 'ease-in');
  }, { hit: X.hoof, lead: 1.6, fx: function (o, at, L) { times(7, function (i) { X.noise(o, at(0.08 + i * 0.05), 0.04, 0.6, 'bandpass', 900 + i * 180, 0, { q: 3 }); }); X.note(o, at(0.06), 110, 0.6, 0.3, { type: 'sawtooth', to: 220, a: 0.2, lp: [300, 900] }); [0.44, 0.56, 0.68].forEach(function (p, i) { X.whoosh(o, at(p), 0.2, 0.7, 400, 1500, [i % 2 ? 0.7 : -0.7, i % 2 ? -0.7 : 0.7]); }); X.whoosh(o, at(0.86), L * 0.14, 0.8, 400, 2600); X.noise(o, at(0.8), 0.22, 0.7, 'bandpass', 900, 350, { a: 0.03 }); } });

  // one wolf howls at the moon, the pack's eyes open all over the dark, and they come running
  add('MIN', 1520, function (k) {
    var land = 1520, W = innerWidth / 2 / k.unit, w = px(k, 3.7), h = w * 7 / 9;
    // northern lights
    times(5, function (i, t) { k.near(k.box(px(k, 1.7), px(k, 4.6), 'background:radial-gradient(closest-side,' + (i % 2 ? 'rgba(120,190,32,.6)' : 'rgba(40,200,150,.55)') + ',transparent)'), 0, [[-W + t * W * 2, -1.2, 1, 18, 0], [-W * 0.9 + t * W * 1.9, -1, 1.2, 8, 1, 0.3], [-W + t * W * 2.1, -1.1, 1.2, 20, 1, 0.75], [-W + t * W * 2, -1.4, 1, 10, 0]], land, i * 30, { under: true }); });
    k.near(k.pic('moon', px(k, 2.5), px(k, 2.5)), 0, [[-0.2, 1.6, 1, -10, 0], [-0.2, -0.2, 1, 0, 1, 0.28], [-0.2, -0.25, 1, 2, 1, 0.76], [-0.2, -0.3, 1.5, 4, 0]], land - 60, 0, { under: true });
    k.near(k.pic('howl', w, h), 0, [[0.1, 3.4, 1, 0], [0.1, 0.42, 1, 0, 1, 0.24], [0.1, 0.45, 1.01, 1, 1, 0.4], [0.1, 0.42, 1, 0, 1, 0.72], [0.1, 8, 1, 0]], land - 60, 0, { under: true });
    k.near(k.box(innerWidth * 1.1 / k.zoom, px(k, 4), 'background:#05080f'), 0, [[0, 6, 1], [0, 3.75, 1, 0, 1, 0.24], [0, 3.75, 1, 0, 1, 0.72], [0, 11, 1]], land - 60, 0, { under: true });
    // the howl, in rings from its mouth
    times(4, function (i) { k.near(k.box(px(k, 0.8), px(k, 0.8), 'border-radius:50%;border:5px solid rgba(190,230,255,.8)'), 0, [[-0.55, -0.75, 0.1, 0, 0], [-0.65, -0.9, 0.9, 0, 0.9, 0.2], [-1, -1.1, 5.5, 0, 0]], 640, 380 + i * 110, { ease: 'ease-out', gone: true }); });
    // the pack
    [[-0.75, 0.9, 0.7], [0.7, 0.75, 0.6], [-0.36, 1.5, 1], [0.38, 1.35, 0.9], [-0.9, 1.7, 0.9], [0.88, 1.6, 1.1], [0.02, 1.9, 1.2], [-0.58, 0.45, 0.45], [0.56, 0.3, 0.45]].forEach(function (p, i) {
      var pair = k.box(0, 0, 'filter:drop-shadow(0 0 8px #78be20)');
      [-1, 1].forEach(function (s) { pair.appendChild(k.box(30, 17, 'position:absolute;margin:0 0 0 ' + (s * 25 - 15) * k.zoom + 'px;border-radius:50%/80% 80% 30% 30%;transform:rotate(' + s * 18 + 'deg);background:radial-gradient(ellipse,#05080f 0 13%,#f4ffd8 18%,#b5f04a 60%,#4d8f10)')); });
      k.near(pair, 0, [[p[0] * W, p[1], p[2], 0, 0], [p[0] * W, p[1], p[2], 0, 1, 0.12], [p[0] * W, p[1], p[2], 0, 1, 0.55], [p[0] * W * 0.9, p[1] - 0.12, p[2] * 1.5, 0, 1, 0.68], [p[0] * W * 0.75, p[1] * 0.8, p[2] * 2.2, 0, 1, 0.82], [p[0] * W * 1.6, p[1] * 1.4, p[2] * 5, 0, 0]], land - 640 - i * 38 + 60, 640 + i * 38, { ease: 'linear' });
    });
    [1230, 1330, 1430].forEach(k.shake); k.shake(land); k.ring(land, 14);
    times(14, function (i, t, s) { k.near(k.paint('puff', 'brightness(1.4)'), 200, [[s * 0.3, 0.6, 0.3, i * 40, 0], [s * (0.6 + t * 1.4), 0.4 - i % 4 * 0.3, 1, i * 40 + 30, 0.85, 0.35], [s * (1 + t * 2.4), 0.3 - i % 4 * 0.45, 1.6, i * 40 + 70, 0]], 680, land - 10, { ease: OUT, gone: true }); });
    k.logo([[0, 0.5, 2.8, 0, 0], [0, 0.3, 2.2, 0, 1, 0.25], [0, 0, 0.9, 0, 1, 0.65], [0, 0]], 400, land - 130, 'ease-in');
  }, { hit: X.hoof, lead: 1.4, fx: function (o, at, L) {
    [[0, 0.5], [7, 0.16], [0.15, 0.3]].forEach(function (n) { var t = at(0.23), f = 330 * Math.pow(2, n[0] / 12); X.note(o, t, f, 0.22, n[1], { type: 'triangle', a: 0.08, to: f * 1.75, hold: 1 }); X.note(o, t + 0.2, f * 1.75, 0.5, n[1], { type: 'triangle', a: 0.03, hold: 1, vib: [5, 0.015] }); X.note(o, t + 0.68, f * 1.75, 0.3, n[1] * 0.8, { type: 'triangle', a: 0.03, to: f * 1.1 }); });
    X.noise(o, at(0), L, 0.12, 'bandpass', 500, 900, { a: L * 0.4 }); X.gallop(o, at(0.74), at(1), 0.06, 0.8); X.noise(o, at(0.86), 0.22, 0.6, 'bandpass', 420, 260, { a: 0.05, q: 2 });
  } });
})();
