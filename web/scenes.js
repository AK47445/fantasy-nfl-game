/* One animation per NFL team, played on the turn screen when that team is rolled.
   A scene moves props (pictures in web/props) and the team's logo. Every frame is
   [x, y, size, turn in degrees, opacity, time from 0 to 1]; the last four can be left out.
   go() measures x and y in half-screens from the logo, near() and logo() in units of two thirds of the logo's width. All props are drawn facing left. */
(typeof window !== 'undefined' ? window : globalThis).FNG_SCENES = (function () {
  'use strict';
  var PROPS = ['aurora', 'baldeagle', 'bighorn', 'blade', 'bomb', 'branch', 'breach', 'bricks', 'bronco', 'buffalo', 'charge', 'cloth', 'cord', 'crate', 'creek', 'crow', 'eddy', 'falcon', 'fangs', 'fighter', 'fireball', 'flask', 'gate', 'gjallar', 'goldleaf', 'goldpan', 'grizzly', 'icebit', 'icelake', 'iron', 'jaguar', 'jettop', 'ladle', 'lasso', 'lava', 'ledge', 'molten', 'moon', 'nugget', 'oldbell', 'oldglory', 'palms', 'perch', 'pines', 'plume', 'powder', 'puff', 'redbird', 'redrocks', 'rift', 'rock', 'roebling', 'rollers', 'scope', 'silverlion', 'sledge', 'storm', 'strike1', 'strike2', 'swell', 'tiger', 'tigroar', 'twister', 'whitestar', 'workboot'];
  var IN = 'cubic-bezier(.5,0,.9,.5)', OUT = 'cubic-bezier(.1,.7,.3,1)', POP = 'cubic-bezier(.2,1.6,.4,1)';
  // When each logo lands, in milliseconds. Every scene plays on a black screen until then; the team's color opens out from
  // the logo, the name follows NAME later, and the scene ends AFTER later.
  var NAME = 150, AFTER = 800;
  var LAND = { ARI: 1080, ATL: 960, BAL: 860, BUF: 1290, CAR: 1230, CHI: 1500, CIN: 1500, CLE: 1510, DAL: 2060, DEN: 1460, DET: 1800, GB: 1400, HOU: 1440, IND: 1580, JAX: 1030, KC: 1530, LA: 1080, LAC: 1090, LV: 1140, MIA: 1550, MIN: 1540, NE: 1700, NO: 1420, NYG: 1320, NYJ: 1170, PHI: 1240, PIT: 1330, SEA: 1360, SF: 1410, TB: 1420, TEN: 1180, WAS: 1200 };
  // Turn and mirror a left-facing prop so it points along a direction.
  function aim(dx, dy) { var a = Math.atan2(dy, dx) * 57.3; return dx > 0 ? { turn: a, flip: true } : { turn: a - (a > 0 ? 180 : -180), flip: false }; }
  function times2(n, fn) { var a = []; times(n, function (i, t) { a.push(fn(i, t)); }); return a; }
  function times(n, fn) { for (var i = 0; i < n; i++) fn(i, i / (n - 1), i % 2 ? 1 : -1); }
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
    // falcons dive in from every direction and vanish into the middle; the logo bursts out and they scatter off the screen
    ATL: function (k) {
      times(12, function (i) {
        var a = i * 0.5236 + 0.2, x = Math.cos(a) * 1.5, y = Math.sin(a) * 1.5, d = aim(-x * k.aspect, -y);
        k.go(k.sprite('falcon', 6, 250, 267, 300), 0, [[x, y, 1.1, d.turn], [x * 0.3, y * 0.3, 0.9, d.turn, 1, 0.7], [0, 0, 0.12, d.turn, 0]], 840, i * 5 % 12 * 11, { flip: d.flip, ease: 'cubic-bezier(.3,.1,.8,.7)' });
      });
      k.near(k.box(420, 420, 'border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(255,60,80,.7) 35%,transparent)'), 0, [[0, 0, 0, 0, 0], [0, 0, 0.6, 0, 0.9, 0.6], [0, 0, 1.8, 0, 0]], 620, 620, { under: true });
      k.logo([[0, 0, 0, 0, 0], [0, 0, 1.35, 0, 1, 0.55], [0, 0]], 420, 760); k.shake(960); k.ring(900, 12);
      times(14, function (i) {
        var a = i * 0.4488 + 0.1, x = Math.cos(a), y = Math.sin(a), d = aim(x * k.aspect, y), big = i % 3 ? 1.1 : 1.8;
        k.go(k.sprite('falcon', 6, 250, 267, 260), 0, [[x * 0.12, y * 0.12, 0.2, d.turn, 0], [x * 0.3, y * 0.35, 0.6, d.turn, 1, 0.18], [x * 1.75, y * 1.85, big, d.turn]], 780 + i % 4 * 70, 930 + i % 3 * 35, { flip: d.flip, ease: 'cubic-bezier(.3,.3,.7,1)' });
      });
      times(16, function (i) { var a = i * 0.3927; var s = 90 + i % 3 * 26; k.near(k.sprite('plume', 5, s * 0.275, s, 0, '', 1), 0, [[0, 0, 0.3, 0, 0], [Math.cos(a) * 1.7, Math.sin(a) * 1.2, 1, a * 90, 1, 0.4], [Math.cos(a) * 2, Math.sin(a) * 1.2 + 1, 1, a * 90 + 160, 0]], 750, 900, { ease: OUT }); });
    },
    // ravens stand in the moonlight until the logo slams down between them and the whole flock takes off
    // ravens wait on a dead branch under the moon, the logo drops in, and the whole flock takes off
    BAL: function (k) {
      var z = k.zoom, W = innerWidth / 2 / k.unit, bw = Math.max(innerWidth * 1.12, 820) / z, m = bw * z / 4 / k.unit, by = 1.02;
      k.near(k.box(1500, 1500, 'border-radius:50%;background:radial-gradient(closest-side,rgba(150,120,255,.55),rgba(70,40,160,.25) 50%,transparent)'), 0, [[0, 0.2, 0.7, 0, 0], [0, 0, 1, 0, 1, 0.4], [0, 0, 1, 0, 1, 0.75], [0, 0, 1.3, 0, 0]], 1350, 0, { under: true });
      k.near(k.pic('moon', 680, 680), 0, [[0, 0.6, 0.9, -8, 0], [0, 0, 1, 0, 1, 0.4], [0, 0, 1, 2, 1, 0.75], [0, 0, 1.15, 4, 0]], 1350, 0, { under: true });
      times(5, function (i, t, s) { k.near(k.paint('puff', 'sepia(1) hue-rotate(205deg) saturate(1.6) brightness(.4)'), 620, [[s * 2.6, -0.5 + t * 1.1, 1, 0, 0], [s * 1.5, -0.5 + t * 1.1, 1.3, 10, 0.6, 0.4], [s * 0.6, -0.5 + t * 1.1, 1.5, 20, 0]], 1300, i * 30, { under: true, ease: 'linear' }); });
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
    // claws rip the black screen open and the logo is there behind it; the third swipe tears the rest away
    CAR: function (k) {
      var B = 1500, edge = '#bfe9ff';
      // one claw mark, drawn as far as "to" along its length, w wide in percent of the box
      function mark(i, dir, to, w) {
        var a = [], b = [], n = 12, x0 = 50 + dir * 22, x1 = 50 - dir * 22, gap = (i - 1.5) * 8.5;
        for (var j = 0; j <= n; j++) {
          var t = Math.min(j / n, to), y = 30 + t * 40 + Math.abs(i - 1.5) * (t - 0.5) * 3, x = x0 + (x1 - x0) * t + gap + Math.sin(t * 3.14) * dir * 3, s = w * Math.pow(Math.sin(Math.min(t + 0.02, 1) * 3.1), 0.7) * (j % 2 ? 1 : 0.86);
          a.push((x - s).toFixed(2) + '% ' + (y - s * 0.3).toFixed(2) + '%'); b.unshift((x + s).toFixed(2) + '% ' + (y + s * 0.3).toFixed(2) + '%');
        }
        return 'polygon(' + a.concat(b).join(',') + ')';
      }
      // bright torn edges first, then the views through the tears, so crossing marks open into one bigger hole
      [1, 0].forEach(function (glow) {
        [[1, 180], [-1, 560]].forEach(function (rip) {
          times(4, function (i) {
            var d = k.box(B, B, 'background:' + (glow ? edge : 'radial-gradient(closest-side,#0a94d6,#00456b 55%,#001a2b)')), w = glow ? 2.9 : 2.4, dir = rip[0], ms = 1180 - rip[1];
            if (!glow) { var l = k.paint('../logos/CAR'); l.style.cssText += ';position:absolute;left:50%;top:50%;width:' + k.size * 1.4 + 'px;height:' + k.size * 1.4 + 'px;margin:' + -k.size * 0.7 + 'px'; d.appendChild(l); }
            k.raw(d, 0, 0, [{ clipPath: mark(i, dir, 0, w), opacity: 1 }, { clipPath: mark(i, dir, 1, w), opacity: 1, offset: 120 / ms }, { clipPath: mark(i, dir, 1, w * 1.2), opacity: 1, offset: 0.9 }, { clipPath: mark(i, dir, 1, 6.5), opacity: 1, offset: 0.995 }, { clipPath: mark(i, dir, 1, 6.5), opacity: 0 }], ms, rip[1] + i * 18, { ease: 'linear' });
          });
        });
      });
      k.shake(240); k.shake(620);
      k.shake(1090); k.flash(1080);
      k.logo([[0, 0, 1.4, 0, 0], [0, 0, 1.4, 0, 1, 0.1], [0, 0, 1.55, -3, 1, 0.4], [0, 0]], 460, 1120); k.ring(1150, 12);
      times(20, function (i) { var a = i * 0.314, r = 1.6 + i % 4 * 0.5; k.near(k.box(18 + i % 3 * 16, 26 + i % 4 * 10, 'background:' + (i % 2 ? '#0b1116' : '#0085CA') + ';clip-path:polygon(10% 0,100% 30%,70% 100%,0 60%)'), 0, [[Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1, 0, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.8, 1, 200, 1, 0.4], [Math.cos(a) * r * 1.3, Math.sin(a) * r + 1.6, 0.6, 520, 0]], 800, 1110, { ease: OUT }); });
    },
    // a grizzly looms up out of the dark, roars, and its jaws snap shut over the whole screen; they open on the logo
    CHI: function (k) {
      k.near(k.box(1300, 1300, 'border-radius:50%;background:radial-gradient(closest-side,rgba(200,56,3,.75),rgba(90,20,0,.35) 55%,transparent)'), 0, [[0, 0.2, 0.4, 0, 0], [0, 0.1, 1, 0, 1, 0.55], [0, 0.1, 1.3, 0, 1, 0.8], [0, 0, 1.3, 0, 0]], 1050, 100, { under: true });
      // its breath in the cold
      times(8, function (i, t, s) { k.near(k.paint('puff', 'sepia(.6) hue-rotate(-15deg) saturate(1.6) brightness(.55)'), 420, [[s * 0.2, 0.7, 0.3, i * 40, 0], [s * (0.7 + t), 0.8 - t * 0.4, 1, i * 40 + 20, 0.6, 0.35], [s * (1.5 + t * 1.6), 0.4 - t * 0.8, 1.6, i * 40 + 50, 0]], 620, 480 + i * 45, { under: true, ease: OUT }); });
      var f = [[0, 1.6, 0.55, 0, 0], [0, 0.6, 0.75, 0, 1, 0.3], [0, 0.25, 1.1, 0, 1, 0.48]];
      times(8, function (i) { f.push([i % 2 ? 0.05 : -0.05, 0.25 + i % 3 * 0.02, 1.12 + i * 0.02, i % 2 ? 2.4 : -2.4, 1, 0.52 + i * 0.04]); });
      f.push([0, -0.2, 3.2, 0, 1, 0.97], [0, -0.2, 3.3, 0, 0]);
      k.near(k.hold('grizzly', 4, 600, 627, 300, 430), 0, f, 1080, 100); [620, 760, 900].forEach(k.shake); k.ring(620, 6); k.ring(780, 6);
      // the jaws meet just above the middle, so the bite lands on the logo
      ['', '-'].forEach(function (s, i) {
        var w = Math.max(innerWidth * 1.3, 1000), h = innerHeight * 0.72, jaw = k.pic('fangs', w / k.zoom, h / k.zoom);
        var at = function (y) { return 'translateY(' + (i ? y : -y) * innerHeight + 'px) scale(' + (i ? 0.86 : 1) + ',' + s + '1)'; };
        k.raw(jaw, 0, 0, [{ transform: at(1.4) }, { transform: at(0.2), offset: 0.3 }, { transform: at(0.24), offset: 0.38 }, { transform: at(0.2), offset: 0.46 }, { transform: at(1.5) }], 740, 900, { ease: 'ease-in-out' });
      });
      k.shake(1180); k.shake(1290);
      k.logo([[0, 0, 0.7, 0, 0], [0, 0, 0.7, 0, 1, 0.3], [0, 0, 1.15, 0, 1, 0.75], [0, 0]], 480, 1230);
    },
    // night on the Ohio River: a tiger comes across Cincinnati's Roebling Bridge, roars its lamps out, and dives in for the logo
    CIN: function (k) {
      var z = k.zoom, m = z / k.unit, W = innerWidth / 2 / k.unit, low = (innerHeight - k.top) / k.unit, bw = Math.max(innerWidth * 1.25, 1250 * z) / z, bh = bw * 0.41, dy = Math.min(0.62, low - 1.05), by = dy - 0.232 * bh * m, hs = Math.min(640, innerWidth / z * 0.92), stop = 470, roar = 600, leap = 960, dive = 1250, foot = hs * 0.653 * 0.406 * m, rfoot = hs * 0.778 * 0.4 * m, wy = Math.min(low - 0.35, dy + 0.62);
      k.near(k.box(1900, 1300, 'border-radius:50%;background:radial-gradient(closest-side,rgba(230,90,20,.42),rgba(60,30,80,.4) 50%,transparent)'), 0, [[0, 0, 0.6, 0, 0], [0, 0, 1, 0, 1, 0.2], [0, 0, 1.1, 0, 0.8, 0.8], [0, 0, 1.2, 0, 0]], dive + 60, 0, { ease: 'linear', under: true });
      k.near(k.pic('moon', 260, 260), 0, [[-W * 0.1, -1.4, 1, 0, 0], [-W * 0.1, -1.4, 1, 0, 0.9, 0.2], [-W * 0.1, -1.4, 1, 0, 0.9, 0.9], [-W * 0.1, -1.4, 1, 0, 0]], dive + 60, 0, { ease: 'linear', under: true });
      times(6, function (i, t, s) { k.near(k.paint('puff', 'sepia(1) hue-rotate(205deg) brightness(.3)'), 700, [[s * W, -1.6 + t * 1.6, 1, i * 40, 0], [s * W * 0.7, -1.6 + t * 1.6, 1.2, i * 40, 0.6, 0.3], [s * W * 0.5, -1.6 + t * 1.6, 1.3, i * 40 + 8, 0]], dive + 60, 0, { ease: 'linear', under: true }); });
      k.near(k.pic('roebling', bw, bh), 0, [[0.12, by, 1, 0, 0], [0.1, by, 1, 0, 1, 0.12], [0.02, by, 1, 0, 1, 0.46], [0.03, by + 0.03, 1, 0.3, 1, 0.5], [-0.03, by, 1, -0.3, 1, 0.55], [0.03, by + 0.03, 1, 0.3, 1, 0.6], [-0.02, by, 1, -0.2, 1, 0.66], [0, by, 1, 0, 1, 0.75], [0, by + 0.06, 1, 0, 1, 0.78], [0, by, 1, 0, 0.8, 0.86], [0, by, 1, 0, 0]], dive + 100, 0, { ease: 'linear', under: true });
      // across the deck at full tilt, then planted
      k.near(k.sprite('tiger', 8, hs, hs * 0.653, 300), 0, [[W + 1.5, dy - foot, 1, 0], [0.12, dy - foot, 1, 0, 1, 0.94], [0.05, dy - foot, 1, 0]], stop, 0, { ease: 'linear', gone: true });
      k.near(k.seq('tigroar', 3, hs, hs * 0.778, [[0, 0], [1, roar - stop - 40], [2, roar - stop], [1, 340], [0, 400]]), 0, [[0.05, dy - rfoot, 1, 0], [-0.06, dy - rfoot + 0.02, 1, 2, 1, 0.12], [0.06, dy - rfoot, 1, 3, 1, 0.24], [-0.08, dy - rfoot, 1.04, -3, 1, 0.32], [-0.05, dy - rfoot, 1.04, -2, 1, 0.42], [-0.08, dy - rfoot, 1.04, -3, 1, 0.52], [-0.05, dy - rfoot, 1.03, -2, 1, 0.64], [0.02, dy - rfoot + 0.03, 1, 0, 1, 0.84], [0.05, dy - rfoot + 0.05, 1, 3]], leap - stop, stop, { ease: 'linear', gone: true });
      times(8, function (i, t) { k.near(k.paint('puff', 'sepia(1) hue-rotate(-10deg) brightness(.6)'), 150, [[W - W * t, dy, 0.3, 0, 0], [W - W * t + 0.2, dy - 0.12, 1, 30, 0.7, 0.4], [W - W * t + 0.4, dy - 0.25, 1.5, 60, 0]], 420, 40 + t * stop, { ease: OUT, under: true }); });
      // the roar goes out in front of it, and the lamps burst one after another
      var mx = 0.05 - hs * m * 0.4, my = dy - rfoot - hs * m * 0.17;
      [roar, roar + 100, roar + 200, roar + 300].forEach(k.shake);
      times(5, function (i) { k.near(k.box(120, 230, 'border-radius:50%;border:6px solid rgba(255,190,110,.9);box-shadow:0 0 24px #ff7a1e,inset 0 0 20px rgba(255,140,50,.6)'), 0, [[mx, my, 0.2, 0, 0], [mx - 0.25, my, 0.7, 0, 0.95, 0.15], [mx - 2.2, my - 0.1, 3.6, 0, 0]], 520, roar - 10 + i * 60, { ease: OUT }); });
      times(21, function (i) { var x = (0.0155 + i * 0.047 - 0.5) * bw * m, y = dy - 0.043 * bh * m, at = roar + 60 + Math.abs(x - mx) * 70; k.near(k.box(150, 150, 'border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(255,200,90,.9) 25%,rgba(255,120,20,.3) 60%,transparent)'), 0, [[x, y, 0.2, 0, 0], [x, y, 1, 0, 1, 0.3], [x, y, 1.3, 0, 0]], 220, at, { gone: true, under: true }); times(4, function (j) { k.near(k.box(4, 18, 'border-radius:9px;background:#ffe2a0;box-shadow:0 0 8px #ff8a1e'), 0, [[x, y, 1, j * 60], [x + (j - 1.5) * 0.2, y - 0.4, 1, j * 90, 1, 0.4], [x + (j - 1.5) * 0.35, y + 0.9, 0.5, j * 140, 0]], 420, at + 10, { gone: true, under: true, ease: 'ease-out' }); }); });
      // off the bridge and into the river
      k.near(k.sprite('tiger', 8, hs, hs * 0.653, 0, '', 4), 0, [[0.05, dy - foot, 1, 6], [-0.25, dy - foot - 0.55, 1.08, 10, 1, 0.38], [-0.3, dy - foot - 0.3, 1.1, -18, 1, 0.62], [-0.12, wy + 0.45, 1.05, -58]], dive - leap, leap, { ease: 'linear', gone: true });
      var sw = Math.max(innerWidth * 1.35, 1500 * z) / z;
      [[0, 1, 0.42], [0.3, 1.25, 0.6]].forEach(function (l, n) { var d = k.pic('swell', sw, sw / 3.42); d.style.marginTop = -0.06 * sw * z + 'px'; d.style.transformOrigin = '50% 0'; d.style.filter = 'hue-rotate(15deg) saturate(.8) brightness(' + (l[2] + 0.15) + ')'; k.near(d, 0, times2(12, function (i, t) { return [Math.sin(t * 6 + n) * 0.15, wy + l[0] + Math.sin(t * 12 + n * 2) * 0.05 * (1 + t * 2), l[1], Math.sin(t * 11 + n) * 1.2, i && i < 11 ? 1 : 0]; }), dive + 330, 0, { under: !n, ease: 'linear' }); });
      k.shake(dive); k.shake(dive + 90); k.shake(dive + 180); k.flash(dive + 40);
      times(9, function (i, t, s) { k.spray(s * (0.1 + t * 1.1), wy + 0.1, 1.3 - t * 0.5, dive - 20 + i * 12); });
      times(30, function (i, t) { var a = -2.9 + (i * 0.618 % 1) * 2.66, r = 1.2 + i % 5 * 0.4, s = 9 + i % 4 * 6; k.near(k.box(s, s * 1.4, 'border-radius:50% 50% 50% 50%/65% 65% 35% 35%;background:radial-gradient(circle at 35% 30%,#fff,#ffb070 35%,#7a4630)'), 0, [[0, wy, 0.4, 0], [Math.cos(a) * r, wy + Math.sin(a) * r * 1.6, 1, 0, 1, 0.42], [Math.cos(a) * r * 1.5, low + 0.4, 0.8, 0]], 850, dive + 10 + i % 6 * 10, { gone: true, ease: 'ease-out' }); });
      k.logo([[0, wy + 0.4, 0.4, 14, 0], [0, wy * 0.6, 0.8, -7, 1, 0.2], [0, -0.35, 1.4, 4, 1, 0.6], [0, 0.06, 0.96, 0, 1, 0.84], [0, 0]], 560, dive + 40); k.ring(dive + 370, 14);
    },
    // Cleveland steel: a ladle fills the mould with molten metal, the mould splits, and the orange helmet comes out glowing
    CLE: function (k) {
      var z = k.zoom, L = k.size * 1.3, me = 'url(web/logos/CLE.webp) 50% 50%/contain no-repeat', M = Math.min(820, innerWidth / z * 0.98), top = -k.top / k.unit, lipY = Math.max(top + 1.15, -1.5), m = z / k.unit, split = 1290;
      function shaped(css) { var d = document.createElement('div'); d.style.cssText = 'width:' + L + 'px;height:' + L + 'px;margin:' + -L / 2 + 'px;-webkit-mask:' + me + ';mask:' + me + ';' + css; return d; }
      k.near(k.box(1500, 1300, 'border-radius:50%;background:radial-gradient(closest-side,rgba(255,110,10,.7),rgba(160,40,0,.3) 50%,transparent)'), 0, [[0, -1, 0.5, 0, 0], [0, -0.8, 0.7, 0, 0.5, 0.2], [0, -0.3, 1, 0, 0.8, 0.5], [0, 0, 1.4, 0, 1, 0.85], [0, 0, 1.8, 0, 0]], 1650, 0, { under: true });
      times(6, function (i, t, s) { k.near(k.paint('puff', 'sepia(1) hue-rotate(-20deg) brightness(.38)'), 640, [[s * 2.2, 1.2 - t * 2, 1, i * 50, 0], [s * 1.9, 1 - t * 2, 1.2, i * 50 + 10, 0.8, 0.3], [s * 1.5, 0.7 - t * 2, 1.4, i * 50 + 25, 0]], 1450, i * 20, { under: true }); });
      // the mould, in two halves that will come apart
      [-1, 1].forEach(function (s) {
        var d = k.pic('flask', M, M * 0.8); d.style.clipPath = s < 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)'; d.style.backgroundSize = '100% 100%';
        k.near(d, 0, [[0, 0.1, 1, 0, 0], [0, 0, 1, 0, 1, 0.13], [0, 0, 1, 0, 1, 0.77], [s * 0.05, 0, 1, s * 0.6, 1, 0.8], [s * 0.05, 0, 1, s * 0.6, 1, 0.83], [s * 2.2, 0.35, 1.05, s * 16, 1, 0.94], [s * 3.4, 1.2, 1.1, s * 30, 0]], split / 0.8, 0, { under: true });
      });
      // the hollow, then the metal rising in it
      var hole = shaped('background:radial-gradient(#0a0503,#1c0f08)'); k.raw(hole, 0, 0, [{ opacity: 0 }, { opacity: 1, offset: 0.13 }, { opacity: 1, offset: 0.99 }, { opacity: 0 }], split, 0);
      var steel = shaped('background:url(web/props/molten.webp) 0 0/' + 300 * z + 'px'), glow = document.createElement('div'); glow.style.cssText = 'width:0;height:0'; glow.appendChild(steel);
      steel.animate([{ backgroundPosition: '0 0', clipPath: 'inset(92% 0 0 0)' }, { backgroundPosition: '20px 60px', clipPath: 'inset(8% 0 0 0)' }], { duration: 760, delay: 430, fill: 'both' });
      glow.style.filter = 'drop-shadow(0 0 14px #ff8a1e) drop-shadow(0 0 44px rgba(255,90,0,.9))';
      k.raw(glow, 0, 0, [{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], 1230, 420);
      // the ladle swings in, tips about its lip, pours, and leaves
      var S = 0.74, ld = k.pic('ladle', 640 * S, 700 * S); ld.style.margin = -302 * S * z + 'px 0 0 ' + -92 * S * z + 'px'; ld.style.transformOrigin = 92 / 6.4 + '% ' + 302 / 7 + '%';
      k.raw(ld, 0.02, lipY, [{ transform: 'translate(120%,-60%) rotate(6deg)', opacity: 1 }, { transform: 'translate(4%,-3%) rotate(-4deg)', offset: 0.2, easing: 'ease-in-out' }, { transform: 'rotate(-40deg)', offset: 0.33 }, { transform: 'rotate(-64deg)', offset: 0.78, easing: 'ease-in' }, { transform: 'translate(20%,-10%) rotate(-10deg)', offset: 0.9 }, { transform: 'translate(120%,-90%) rotate(0deg)', opacity: 1 }], 1400, 0, { ease: 'ease-out' });
      var drop = (0.42 - lipY) / m, st = k.box(46, drop, 'margin-top:0;background:linear-gradient(90deg,rgba(255,90,0,.9),rgba(255,235,150,.35) 45%,rgba(255,90,0,.9)),url(web/props/molten.webp) 50% 0/' + 170 * z + 'px;border-radius:26px 26px 14px 14px;filter:drop-shadow(0 0 16px #ff7a10);clip-path:polygon(8% 0,92% 0,74% 100%,26% 100%)');
      st.animate([{ backgroundPosition: '0 0,50% 0' }, { backgroundPosition: '0 0,50% ' + 1360 * z + 'px' }], { duration: 900, delay: 350 });
      k.raw(st, -0.0, lipY + 0.03, [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', offset: 0.09 }, { transform: 'scaleY(1)', offset: 0.88, opacity: 1 }, { transform: 'translateY(60%) scale(.3,.4)', opacity: 0 }], 850, 390); st.style.transformOrigin = '50% 0';
      times(46, function (i) { var a = -2.9 + (i * 0.618 % 1) * 2.66, r = 0.7 + i % 5 * 0.36, s = 5 + i % 3 * 4; k.near(k.box(s, s, 'border-radius:50%;background:#fff0b0;box-shadow:0 0 12px 3px #ff7a10'), 0, [[0, 0.1, 1, 0], [Math.cos(a) * r, 0.05 + Math.sin(a) * r * 0.9, 1, 0, 1, 0.45], [Math.cos(a) * r * 1.5, 1.3, 0.3, 0, 0]], 520, 450 + i * 17, { gone: true, ease: 'ease-out' }); });
      [470, 700, 930].forEach(k.shake);
      // it cracks open: steam, sparks, and the casting cooling from white to orange
      k.shake(split - 40); k.shake(split + 60); k.flash(split - 20);
      k.near(k.box(26, M * 0.8, 'background:linear-gradient(90deg,transparent,#fff6c8 45% 55%,transparent);box-shadow:0 0 50px 16px rgba(255,130,20,.8)'), 0, [[0, 0, 0.2, 0, 0], [0, 0, 1, 0, 1, 0.5], [0, 0, 1.5, 0, 0]], 260, split - 120);
      times(16, function (i, t, s) { k.near(k.paint('puff', 'brightness(1.25)'), 360, [[s * 0.2, 0.7 - t * 1.1, 0.3, i * 50, 0], [s * (0.9 + i % 4 * 0.35), 0.5 - t * 1.4, 1.1, i * 50 + 30, 0.7, 0.35], [s * (1.7 + i % 4 * 0.6), 0.1 - t * 2, 2, i * 50 + 70, 0]], 720, split - 10 + i * 9, { ease: OUT }); });
      times(26, function (i) { var a = i * 0.2417, r = 1.5 + i % 4 * 0.5; k.near(k.box(5, 26, 'border-radius:9px;background:#ffe2a0;box-shadow:0 0 12px #ff7a10'), 0, [[0, 0, 1, a * 57.3 + 90], [Math.cos(a) * r, Math.sin(a) * r * 0.8, 1, a * 57.3 + 90, 1, 0.5], [Math.cos(a) * r * 1.3, Math.sin(a) * r + 0.7, 0.4, a * 57.3 + 160, 0]], 560, split, { gone: true, ease: OUT }); });
      k.logo([[0, 0, 1.3, 0, 0], [0, 0, 1.3, 0, 0, 0.1], [0, 0, 1.42, 0, 1, 0.45], [0, 0, 0.96, 0, 1, 0.8], [0, 0]], 520, split - 10); k.ring(split + 170, 14);
    },
    // a white star runs for it; the lasso catches it, hauls it back to the middle, and a white swirl spins it into the Cowboys star
    DAL: function (k) {
      var u = k.unit, z = k.zoom, edge = innerWidth / 2 / u, f = Math.min(edge - 0.5, 2.6), T = 1500, N = 75, C = 0.56;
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
        k.near(r, 0, [[0, 0, 1.35, 0, 0], [0, 0, 1.15, 330, 1, 0.3], [0, 0, 0.7, 800, 1, 0.75], [0, 0, 0.12, 1180, 0]], 760, 1370 + i * 24, { ease: 'ease-in', gone: true });
      });
      times(26, function (i) { var a = i * 0.77, r = 2 + i % 4 * 0.4; k.near(k.box(4, 34, 'border-radius:9px;background:#fff;box-shadow:0 0 8px #cfe0ff'), 0, [[Math.cos(a) * r, Math.sin(a) * r * 0.7, 1, a * 57.3, 0], [Math.cos(a + 1.4) * r * 0.6, Math.sin(a + 1.4) * r * 0.5, 1, a * 57.3 + 80, 1, 0.5], [Math.cos(a + 3) * 0.1, Math.sin(a + 3) * 0.1, 0.4, a * 57.3 + 170, 0]], 560, 1420 + i * 14, { ease: 'ease-in' }); });
      k.logo([[0, 0, 0.55, -1080, 0], [0, 0, 0.6, -700, 1, 0.3], [0, 0, 1.35, 0, 1, 0.78], [0, 0]], 760, 1490); k.flash(2030); k.ring(2060, 12); k.shake(2080);
    },
    // sunset at Red Rocks outside Denver: a wild bronco rears on the ledge and stamps the logo out of the stone
    DEN: function (k) {
      var z = k.zoom, m = z / k.unit, W = innerWidth / 2 / k.unit, top = -k.top / k.unit, low = (innerHeight - k.top) / k.unit, rw = Math.max(innerWidth * 1.12, innerHeight * 1.55) / z, rh = rw / 2, hz = low + 0.15, ly = Math.min(1.25, low - 0.55), hs = Math.min(640, innerWidth / z * 0.95, (ly - top) / m / 1.13), slam = 1120, end = 1330;
      var sky = document.createElement('div'); sky.style.cssText = 'width:' + innerWidth * 1.1 + 'px;height:' + innerHeight * 1.1 + 'px;margin:' + -innerHeight * 0.55 + 'px ' + -innerWidth * 0.55 + 'px;background:linear-gradient(#120a26,#4a1838 38%,#b8401f 66%,#ff9a3c 84%,#5a1c10)';
      k.near(sky, 0, [[0, (top + low) / 2, 1, 0, 0], [0, (top + low) / 2, 1, 0, 1, 0.16], [0, (top + low) / 2, 1, 0, 1, 0.97], [0, (top + low) / 2, 1, 0, 0]], end, 0, { ease: 'linear', under: true });
      k.near(k.box(520, 520, 'border-radius:50%;background:radial-gradient(#fff3c0,#ffc860 45%,#ff7a26 68%,rgba(255,90,20,.35) 71%,transparent)'), 0, [[0, 0.75, 1, 0, 0], [0, 0.6, 1, 0, 1, 0.16], [0, 0.35, 1.04, 0, 1, 0.97], [0, 0.35, 1.04, 0, 0]], end, 0, { ease: 'linear', under: true });
      times(6, function (i, t, s) { k.near(k.paint('puff', 'brightness(.35) sepia(1) saturate(3) hue-rotate(-24deg)'), 620, [[s * W * 0.8, -1.5 + t * 0.9, 1, 0, 0], [s * W * 0.6, -1.5 + t * 0.9, 1.2, 0, 0.5, 0.3], [s * W * 0.4, -1.5 + t * 0.9, 1.3, 0, 0]], end, 0, { under: true, ease: 'linear' }); });
      var b = Math.min(480, innerHeight / z * 0.6), bolt = k.pic('strike1', b, b * 1.4); bolt.style.marginTop = 0; bolt.style.filter = 'hue-rotate(170deg) saturate(1.4)'; k.raw(bolt, -0.15, top, [{ clipPath: 'inset(0 0 100% 0)', opacity: 1 }, { clipPath: 'inset(0)', opacity: 1, offset: 0.2 }, { clipPath: 'inset(0)', opacity: 0.2, offset: 0.4 }, { clipPath: 'inset(0)', opacity: 1, offset: 0.5 }, { clipPath: 'inset(0)', opacity: 0 }], 360, 620, { under: true }); k.shake(660);
      var rocks = k.pic('redrocks', rw, rh); rocks.style.marginTop = -rh * z + 'px'; k.near(rocks, 0, [[0, hz, 1.06, 0, 0], [0, hz, 1.05, 0, 1, 0.16], [0, hz, 1, 0, 1, 0.97], [0, hz, 1, 0, 0]], end, 0, { ease: 'linear', under: true });
      var lw = Math.min(1000, innerWidth / z * 1.1), led = k.pic('ledge', lw, lw * 0.473); led.style.marginTop = -30 * lw / 1100 * z + 'px';
      k.near(led, 0, [[0, ly, 1, 0, 0], [0, ly, 1, 0, 1, 0.16], [0, ly, 1, 0, 1, 0.84], [0, ly + 0.1, 1, 0.8, 1, 0.86], [0, ly, 1, -0.5, 1, 0.9], [0, ly, 1, 0, 1, 0.97], [0, ly, 1, 0, 0]], end, 0, { ease: 'linear', under: true });
      // up on its hind legs, striking at the sky, then down
      var horse = k.seq('bronco', 7, hs, hs * 1.095, [[0, 0], [1, 250], [2, 340], [3, 430], [4, 560], [3, 690], [4, 810], [3, 920], [2, 1020], [5, 1065], [6, slam - 10]]); horse.style.filter = 'drop-shadow(0 0 16px rgba(255,140,50,.55))';
      k.near(horse, 0, [[0.12, ly - hs * m * 0.485, 1, 0, 0], [0.12, ly - hs * m * 0.485, 1, 0, 1, 0.16], [0.12, ly - hs * m * 0.485, 1, 0, 1, 0.97], [0.12, ly - hs * m * 0.485, 1.05, 0, 0]], end, 0, { ease: 'linear', under: true });
      times(6, function (i, t, s) { k.near(k.paint('puff', 'brightness(.5) sepia(1) saturate(3) hue-rotate(-18deg)'), 170, [[0.5 + s * 0.1, ly, 0.3, 0, 0], [0.5 + s * 0.4, ly - 0.15, 1, 30, 0.7, 0.4], [0.5 + s * 0.8, ly - 0.3, 1.5, 60, 0]], 480, 280 + i * 120, { under: true, ease: OUT }); });
      // the stamp: the ledge cracks, light comes up through it, and red dust takes the screen
      k.shake(slam); k.shake(slam + 80); k.shake(slam + 170); k.flash(slam);
      var rift = k.pic('rift', 900, 468); rift.style.filter = 'hue-rotate(-18deg) saturate(1.6)'; k.raw(rift, -0.35, ly + 0.25, [{ clipPath: 'circle(0% at 50% 50%)', opacity: 1 }, { clipPath: 'circle(60% at 50% 50%)', opacity: 1, offset: 0.5 }, { clipPath: 'circle(70% at 50% 50%)', opacity: 0 }], 330, slam, { ease: 'ease-out' });
      times(24, function (i, t) { var a = -2.95 + t * 2.75, r = 1.3 + i % 4 * 0.5, s = 50 + i % 4 * 26, d = k.sprite('rock', 4, s, s, 0, 'filter:sepia(1) hue-rotate(-30deg) saturate(2.2) brightness(.7)', i % 4); k.near(d, 0, [[-0.3, ly + 0.1, 0.4, 0], [-0.3 + Math.cos(a) * r, ly + Math.sin(a) * r * 1.2, 1, 180, 1, 0.42], [-0.3 + Math.cos(a) * r * 1.7, ly + 2.4, 1.1, 460]], 820, slam, { gone: true, ease: 'ease-out' }); });
      times(20, function (i) { var a = i * 2.4, r = i % 5 * 0.55; k.near(k.paint('puff', 'brightness(' + (0.4 + i % 3 * 0.1) + ') sepia(1) saturate(3) hue-rotate(-18deg)'), 760, [[-0.3 + Math.cos(a) * r * 0.4, ly + 0.2, 0.3, i * 50, 0], [Math.cos(a) * r * 1.5, Math.sin(a) * r, 1.3, i * 50 + 30, 1, 0.34], [Math.cos(a) * (r * 2.2 + 1.8), Math.sin(a) * (r * 1.6 + 1.2), 2, i * 50 + 80, 0]], 780, slam + 20 + i * 6, { ease: OUT }); });
      k.logo([[0, 0.9, 0.3, 0, 0], [0, 0.5, 0.7, -8, 1, 0.25], [0, -0.1, 1.5, 3, 1, 0.6], [0, 0, 0.95, 0, 1, 0.82], [0, 0]], 520, slam + 130, 'ease-out'); k.shake(1500); k.ring(1450, 14);
    },
    // the lights go out, two eyes open in the dark, and a snarling lion lunges out
    DET: function (k) {
      [-1, 1].forEach(function (s) {
        k.raw(k.box(74, 40, 'background:radial-gradient(ellipse 5px 24px,#160800 95%,transparent),radial-gradient(#fff6b0,#ffc91f 45%,#ff6a00);clip-path:polygon(' + (s < 0 ? '0 0,100% 62%,80% 100%,35% 90%' : '100% 0,0 62%,20% 100%,65% 90%') + ')'), s * 0.36, -0.12, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(0)', offset: 0.25 }, { transform: 'scaleY(1)', offset: 0.42 }, { transform: 'scaleY(1)', offset: 0.6 }, { transform: 'scaleY(0.05)', offset: 0.66 }, { transform: 'scaleY(1)', offset: 0.72 }, { transform: 'scale(1.3)', opacity: 1, offset: 0.99 }, { transform: 'scale(1.3)', opacity: 0 }], 700, 0);
      });
      var roar = [[0, -0.05, 0.42, 0, 0], [0, -0.05, 0.5, 0, 1, 0.08], [0, 0.05, 1.25, 0, 1, 0.26]];
      times(9, function (i) { roar.push([(i % 2 ? 0.05 : -0.05), 0.05 + (i % 3) * 0.02, 1.27 + i * 0.012, i % 2 ? 2.5 : -2.5, 1, 0.3 + i * 0.05]); });
      roar.push([0, 0.35, 4.6, 0, 0]);
      k.near(k.box(1500, 1500, 'border-radius:50%;background:radial-gradient(closest-side,rgba(0,118,182,.7),rgba(0,50,100,.35) 50%,transparent)'), 0, [[0, 0, 0.4, 0, 0], [0, 0, 1, 0, 1, 0.3], [0, 0, 1.1, 0, 1, 0.8], [0, 0, 1.6, 0, 0]], 1150, 650, { under: true });
      k.near(k.hold('silverlion', 4, 620, 646, 260, 700), 0, roar, 1180, 620);
      // hot breath with the roar
      times(10, function (i, t, s) { k.near(k.paint('puff', 'sepia(1) hue-rotate(165deg) saturate(1.4) brightness(.6)'), 420, [[s * 0.15, 0.6, 0.3, i * 40, 0], [s * (0.6 + t * 1.2), 0.7 - t * 0.7, 1, i * 40 + 20, 0.6, 0.35], [s * (1.4 + t * 2), 0.4 - t * 1.4, 1.7, i * 40 + 50, 0]], 640, 860 + i * 50, { under: true, ease: OUT }); });
      times(5, function (i) { k.ring(900 + i * 120, 7); }); [900, 1120, 1340].forEach(k.shake);
      k.logo([[0, 0, 0.5, 0, 0], [0, 0, 1.15, 0, 1, 0.6], [0, 0]], 380, 1600);
    },
    // the Packers are named for a Green Bay packing plant: a crate comes down the line, strains at its nails, and bursts
    GB: function (k) {
      var z = k.zoom, m = z / k.unit, W = innerWidth / 2 / k.unit, low = (innerHeight - k.top) / k.unit, S = Math.min(430, innerWidth / z * 0.6) * z, floor = Math.min(1.35, low - 0.35), cy = floor - S / k.unit * 0.56, burst = 1080, gold = '#FFB612';
      var wall = document.createElement('div'), bs = Math.max(700 * z, innerWidth * 0.55); wall.style.cssText = 'width:' + innerWidth * 1.1 + 'px;height:' + innerHeight * 1.1 + 'px;margin:' + -innerHeight * 0.55 + 'px ' + -innerWidth * 0.55 + 'px;background:radial-gradient(ellipse 60% 75% at 50% 38%,rgba(255,190,90,.12),rgba(6,8,8,.72) 62%,#020405 100%),linear-gradient(rgba(24,46,38,.5),rgba(10,16,14,.72)),url(web/props/bricks.webp) 50% 0/' + bs + 'px';
      k.near(wall, 0, [[0, (innerHeight / 2 - k.top) / k.unit, 1, 0, 0], [0, (innerHeight / 2 - k.top) / k.unit, 1, 0, 1, 0.14], [0, (innerHeight / 2 - k.top) / k.unit, 1, 0, 1, 0.8], [0, (innerHeight / 2 - k.top) / k.unit, 1, 0, 0]], 1400, 0, { ease: 'linear', under: true });
      k.near(k.box(900, 1100, 'margin-top:0;background:linear-gradient(rgba(255,214,130,.5),transparent 85%);clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);filter:blur(8px)'), 0, [[0, -k.top / k.unit - 0.2, 1, 0, 0], [0, -k.top / k.unit - 0.2, 1, 0, 0.8, 0.12], [0, -k.top / k.unit - 0.2, 1, 0, 0.3, 0.16], [0, -k.top / k.unit - 0.2, 1, 0, 0.8, 0.2], [0, -k.top / k.unit - 0.2, 1, 0, 0.8, 0.8], [0, -k.top / k.unit - 0.2, 1, 0, 0]], 1350, 0, { ease: 'linear', under: true });
      var rl = Math.max(innerWidth * 1.15, 1200 * z) / z, belt = k.pic('rollers', rl, rl * 0.094); belt.style.marginTop = 0; k.near(belt, 0, [[0, floor, 1, 0, 0], [0, floor, 1, 0, 1, 0.14], [0, floor, 1, 0, 1, 0.82], [0, floor + 1, 1, 0, 0]], 1400, 0, { ease: 'linear', under: true });
      // a real box: six sides hinged at the edges
      function crate() {
        var view = document.createElement('div'), box = document.createElement('div'); view.style.cssText = 'width:0;height:0;perspective:' + 1500 * z + 'px'; box.style.cssText = 'position:absolute;width:0;height:0;transform-style:preserve-3d;transform:rotateX(-13deg) rotateY(-26deg)'; view.appendChild(box);
        var side = function (n, base, origin, dark) { var d = document.createElement('div'); d.style.cssText = 'position:absolute;left:' + -S / 2 + 'px;top:' + -S / 2 + 'px;width:' + S + 'px;height:' + S + 'px;transform-origin:' + origin + ';transform:' + base + ';background:linear-gradient(rgba(4,8,6,' + dark + '),rgba(4,8,6,' + dark + ')),url(web/props/crate.webp) ' + (n ? '100%' : '0') + ' 0/200% 100%'; box.appendChild(d); return d; };
        var h = S / 2; return { el: view, box: box, back: side(1, 'translateZ(' + -h + 'px)', '50% 100%', 0.6), left: side(1, 'translateX(' + -h + 'px) rotateY(-90deg)', '50% 100%', 0.55), right: side(1, 'translateX(' + h + 'px) rotateY(90deg)', '50% 100%', 0.42), front: side(0, 'translateZ(' + h + 'px)', '50% 100%', 0), lid: side(1, 'translateY(' + -h + 'px) rotateX(90deg)', '50% 50%', -0) };
      }
      var h = S / 2, stop = 500;
      [0, 1].forEach(function (n) { // one passes by, the next one stops
        var c = crate(), x = n ? 0 : -W * 2 - 2.4;
        if (!n) { k.near(c.el, 0, [[W * 0.5, cy, 1, 0, 0], [W * 0.2, cy, 1, 0, 1, 0.1], [-W - 1.6, cy, 1, 0]], 430, 0, { ease: 'linear', gone: true }); return; }
        k.near(c.el, 0, [[W + 1.5, cy, 1, 0], [W * 0.35, cy, 1, 0, 1, 0.2], [0.12, cy, 1, 0, 1, 0.42], [-0.05, cy, 1, 1.6, 1, 0.46], [0, cy, 1, 0, 1, 0.5]].concat(times2(9, function (i) { return [i % 2 ? 0.03 : -0.03, cy - (i % 3 === 1 ? 0.06 : 0), 1, i % 2 ? 1.3 : -1.3, 1, 0.56 + i * 0.045]; }), [[0, cy, 1, 0, 1, 0.97], [0, cy, 1, 0]]), burst + 40, 0, { ease: 'linear' });
        // light getting out between the boards
        var open = function (el, list) { el.animate(list.map(function (p) { return { transform: p[0], offset: p[1], opacity: p[2] === undefined ? 1 : p[2], easing: p[3] || 'ease-in' }; }), { duration: 620, delay: burst, fill: 'both' }); };
        open(c.front, [['translateZ(' + h + 'px)', 0], ['translateZ(' + h + 'px) rotateX(-92deg)', 0.45], ['translateZ(' + h + 'px) rotateX(-84deg)', 0.55], ['translateY(' + h * 0.8 + 'px) translateZ(' + h + 'px) rotateX(-92deg)', 1, 0]]);
        open(c.left, [['translateX(' + -h + 'px) rotateY(-90deg)', 0], ['translateX(' + -h * 1.1 + 'px) rotateY(-90deg) rotateX(-95deg)', 0.42], ['translateX(' + -h * 2 + 'px) translateY(' + h + 'px) rotateY(-90deg) rotateX(-95deg)', 1, 0]]);
        open(c.right, [['translateX(' + h + 'px) rotateY(90deg)', 0], ['translateX(' + h * 1.1 + 'px) rotateY(90deg) rotateX(-95deg)', 0.42], ['translateX(' + h * 2 + 'px) translateY(' + h + 'px) rotateY(90deg) rotateX(-95deg)', 1, 0]]);
        open(c.back, [['translateZ(' + -h + 'px)', 0], ['translateZ(' + -h * 1.1 + 'px) rotateX(80deg)', 0.42], ['translateZ(' + -h * 1.4 + 'px) translateY(' + h + 'px) rotateX(88deg)', 1, 0]]);
        open(c.lid, [['translateY(' + -h + 'px) rotateX(90deg)', 0, 1, 'ease-out'], ['translate3d(' + h * 0.8 + 'px,' + -h * 3.6 + 'px,' + h + 'px) rotateX(250deg) rotateZ(50deg)', 0.5], ['translate3d(' + h * 2.4 + 'px,' + -h * 5 + 'px,' + h * 2 + 'px) rotateX(420deg) rotateZ(120deg)', 1, 0]]);
      });
      k.shake(stop - 20); [600, 700, 800, 890, 970].forEach(k.shake);
      times(9, function (i) { var a = -2.9 + i * 0.33; k.near(k.box(900, 20, 'transform-origin:0 50%;margin-left:0;background:linear-gradient(90deg,rgba(255,230,140,.9),transparent);filter:blur(3px)'), 0, [[0, cy, 0.2, a * 57.3, 0], [0, cy, 0.5 + i % 3 * 0.15, a * 57.3 + 4, 0.5, 0.4], [0, cy, 0.6 + i % 3 * 0.2, a * 57.3 + 8, 0.9, 0.9], [0, cy, 1.2, a * 57.3 + 8, 0]], burst - 560, 600, { under: true }); });
      times(10, function (i, t, s) { k.near(k.box(6, 30, 'border-radius:3px 3px 1px 1px;background:linear-gradient(90deg,#6c7078,#e4e8ee 45%,#5a5e66)'), 0, [[s * 0.75, cy - 0.75 + t * 1.2, 1, s * 60, 0], [s * 0.76, cy - 0.75 + t * 1.2, 1, s * 60, 1, 0.05], [s * (1.5 + i % 3 * 0.3), cy - 1.5 + t, 1, s * 400, 1, 0.45], [s * (1.9 + i % 3 * 0.4), low + 0.5, 1, s * 800]], 620, 640 + i * 42, { gone: true, ease: 'ease-out' }); });
      // it goes
      k.flash(burst); k.shake(burst + 20); k.shake(burst + 110);
      k.near(k.box(900, 900, 'border-radius:50%;background:radial-gradient(closest-side,#fffdf0,rgba(255,205,70,.85) 25%,rgba(32,120,80,.45) 58%,transparent)'), 0, [[0, cy, 0.2, 0, 0], [0, cy * 0.5, 1.1, 0, 1, 0.3], [0, 0, 1.6, 0, 0]], 620, burst - 20, { under: true });
      times(50, function (i) { var a = -2.9 + (i * 0.618 % 1) * 2.66, r = 1.2 + i % 5 * 0.45, w = 30 + i % 4 * 16; k.near(k.box(w, 4, 'border-radius:9px;background:' + ['#e8c76a', '#c99a3e', '#f3dc92'][i % 3]), 0, [[0, cy, 0.5, i * 40], [Math.cos(a) * r, cy + Math.sin(a) * r * 1.1, 1, i * 40 + 220, 1, 0.4], [Math.cos(a) * r * 1.4, 2.4, 1, i * 40 + 560, 0]], 1050, burst + i % 6 * 10, { gone: true, ease: 'ease-out' }); });
      times(12, function (i) { var a = -2.8 + i * 0.23, r = 1.7 + i % 3 * 0.5, d = k.box(170, 34, 'background:url(web/props/crate.webp) 0 ' + i * 9 + '%/' + 700 * z + 'px ' + 350 * z + 'px;clip-path:polygon(0 20%,12% 0,88% 10%,100% 60%,90% 100%,8% 86%)'); k.near(d, 0, [[0, cy, 0.5, i * 67], [Math.cos(a) * r, cy + Math.sin(a) * r, 1.1, i * 67 + (i % 2 ? 200 : -160), 1, 0.42], [Math.cos(a) * r * 1.7, 2.8, 1.2, i * 67 + (i % 2 ? 480 : -400)]], 850, burst, { gone: true, ease: 'ease-out' }); });
      k.logo([[0, cy, 0.3, 0, 0], [0, cy * 0.7, 0.6, 0, 1, 0.18], [0, -0.25, 1.25, 0, 1, 0.6], [0, 0.05, 0.97, 0, 1, 0.82], [0, 0]], 560, burst); k.ring(burst + 330, 14);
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
    // an unseen colt gallops across: horseshoe prints stamp in one by one, and the last stomp is the logo
    IND: function (k) {
      var steps = [[-0.92, 0.75, 110], [-0.74, 0.45, 120], [-0.5, 0.72, 140], [-0.34, 0.3, 155], [0.3, 0.72, 165], [0.44, 0.22, 175], [0.72, 0.4, 185], [0.66, -0.3, 195], [0.3, -0.62, 210], [-0.32, -0.55, 230]], earth = 'sepia(1) hue-rotate(-12deg) saturate(1.3) brightness(.62)';
      k.near(k.box(1500, 1100, 'border-radius:50%;background:radial-gradient(closest-side,rgba(20,80,170,.6),transparent)'), 0, [[0, 0, 0.6, 0, 0], [0, 0, 1, 0, 0.8, 0.5], [0, 0, 1.3, 0, 0]], 1700, 0, { under: true });
      steps.forEach(function (p, i) {
        var q = steps[i + 1] || [0, 0], turn = Math.atan2((q[1] - p[1]), (q[0] - p[0]) * k.aspect) * 57.3 + 90, at = i * 125;
        k.go(k.pic('iron', p[2], p[2] * 1.067), 0, [[p[0], p[1] - 0.25, 2, turn - 25, 0], [p[0], p[1], 0.9, turn, 1, 0.12], [p[0], p[1], 1, turn, 1, 0.2], [p[0], p[1], 1, turn, 0.8, 0.6], [p[0], p[1], 1, turn, 0]], 1050, at, { ease: 'ease-out' });
        times(3, function (j) { k.go(k.paint('puff', earth), p[2] * 1.3, [[p[0], p[1], 0.3, j * 90, 0], [p[0] + (j - 1) * 0.07, p[1] - 0.05, 1, j * 90 + 20, 0.9, 0.3], [p[0] + (j - 1) * 0.13, p[1] - 0.16, 1.6, j * 90 + 50, 0]], 560, at + 90); });
        times(6, function (j) { var a = -3 + j * 0.57; k.go(k.box(4, 20, 'border-radius:9px;background:#ffe0a0;box-shadow:0 0 10px #ff9a2e'), 0, [[p[0], p[1], 1, a * 57 + 90], [p[0] + Math.cos(a) * 0.16, p[1] + Math.sin(a) * 0.26, 0.4, a * 57 + 90, 0]], 260, at + 110, { ease: OUT, gone: true }); });
      });
      k.logo([[0, 0, 5, 0, 0], [0, 0, 4, 0, 0.6, 0.25], [0, 0, 0.88, 0, 1, 0.55], [0, 0, 1.06, 0, 1, 0.75], [0, 0]], 620, 1240, 'ease-in'); k.shake(1570); k.shake(1700); k.ring(1570, 10);
      times(14, function (i, t, s) { k.near(k.paint('puff', earth), 330, [[s * 0.4, 0.5, 0.3, i * 50, 0], [s * (0.9 + t * 1.5), 0.6 - i % 3 * 0.35, 1, i * 50 + 30, 0.95, 0.35], [s * (1.6 + t * 2.2), 0.3 - i % 3 * 0.5, 1.7, i * 50 + 70, 0]], 700, 1560, { ease: OUT }); });
    },
    // a jaguar runs through a moonlit Florida swamp, and the logo is there behind it as it goes by
    JAX: function (k) {
      var z = k.zoom, W = innerWidth / 2 / k.unit, low = (innerHeight - k.top) / k.unit, f = Math.min(1, W / 3), run = [420, 640], pw = Math.max(innerWidth * 1.15, 1150 * z) / z, glow = 'filter:drop-shadow(0 0 10px #18e0c8) drop-shadow(0 0 26px #0a8f92)';
      k.near(k.box(1500, 1100, 'border-radius:50%;background:radial-gradient(closest-side,rgba(0,140,150,.55),rgba(0,60,80,.3) 55%,transparent)'), 0, [[0, -0.2, 0.7, 0, 0], [0, -0.2, 1, 0, 1, 0.3], [0, -0.2, 1.1, 0, 1, 0.8], [0, 0, 1.4, 0, 0]], 1300, 0, { under: true });
      k.near(k.pic('moon', 300, 300), 0, [[W * 0.42, -1.15, 1, 0, 0], [W * 0.42, -1.2, 1, 0, 0.9, 0.25], [W * 0.42, -1.25, 1, 0, 0.9, 0.85], [W * 0.42, -1.3, 1, 0, 0]], 1250, 0, { under: true });
      var trees = k.pic('palms', pw, pw * 0.53); trees.style.filter = 'brightness(1.9)'; trees.style.marginTop = -pw * 0.53 * z + 'px'; k.near(trees, 0, [[0.15, low + 0.1, 1, 0, 0], [0.1, low + 0.05, 1, 0, 1, 0.2], [-0.1, low + 0.05, 1.03, 0, 1, 0.85], [-0.15, low + 0.2, 1.05, 0, 0]], 1250, 0, { under: true });
      function eyes(x, y, s, at, ms) { var d = k.box(0, 0, glow); [-1, 1].forEach(function (q) { d.appendChild(k.box(34, 17, 'position:absolute;left:' + q * 34 * z + 'px;border-radius:50% 50% 50% 50%/75% 75% 35% 35%;transform:rotate(' + q * -16 + 'deg);background:radial-gradient(ellipse at 50% 50%,#041010 0 13%,#c9ffd9 18%,#3fe0b0 60%,#0c7d78)')); }); k.raw(d, x, y, [[0, 0], [1, 0.15], [1, 0.5], [0.05, 0.56], [1, 0.62], [1, 0.9], [0, 1]].map(function (p) { return { transform: 'scale(' + s + ',' + s * p[0] + ')', opacity: p[0] ? 1 : 0, offset: p[1] }; }), ms, at); }
      eyes(Math.min(1.9, W * 0.7), 0.55, 0.85, 70, 380);
      times(8, function (i) { k.near(k.paint('puff', 'hue-rotate(150deg) sepia(.5) hue-rotate(120deg) brightness(.45)'), 520, [[-W + i * W / 3.5, low * 0.8, 1, i * 40, 0], [-W + i * W / 3.5 + 0.1, low * 0.78, 1.3, i * 40 + 10, 0.55, 0.3], [-W + i * W / 3.5 - 0.7, low * 0.72, 1.5, i * 40 + 25, 0.5, 0.8], [-W + i * W / 3.5 - 0.9, low * 0.7, 1.7, i * 40 + 30, 0]], 1300, 0, { under: i % 2 > 0 }); });
      // the run itself, with a blur of speed behind it
      var from = W + 2.1, to = -W - 2.1;
      times(3, function (g) { k.near(k.sprite('jaguar', 8, 1040, 673, 340, g ? 'filter:blur(' + g * 5 + 'px) brightness(.7)' : ''), 0, [[from, 0.1, 1, 0], [0, -0.05, 1.05, -2, 1, 0.5], [to, 0.05, 1.1, 0]], run[1], run[0] + g * 26, { ease: 'linear', fade: 1 - g * 0.35, gone: true }); });
      times(16, function (i, t) { var x = from + (to - from) * t; k.near(i % 2 ? k.box(16, 9, 'border-radius:50% 0;background:#1f6a58') : k.box(8, 8, 'border-radius:50%;background:#bff5ea'), 0, [[x, 0.9, 1, 0], [x + 0.35, 0.1 - i % 3 * 0.3, 1, 160, 1, 0.45], [x + 0.6, 1.3, 1, 330, 0]], 560, run[0] + t * run[1] - 30, { ease: 'ease-out', gone: true }); });
      times(7, function (i) { k.near(k.box(620, 4, 'background:linear-gradient(90deg,transparent,rgba(150,255,235,.8),transparent)'), 0, [[W + 1.5, -0.95 + i * 0.31, 1, 0], [-W - 2.5, -0.95 + i * 0.31, 1, 0]], 330, run[0] + 150 + i * 37 % 110, { ease: 'linear', gone: true }); });
      [520, 660, 800].forEach(k.shake);
      // the logo shows from the right, just behind the jaguar's shoulders
      k.logo([[0, 0, 1.12, 0, 1], [0, 0, 1.12, 0, 1, 0.6], [0, 0]], run[1] + 200, run[0]);
      k.mark.animate(times2(21, function (i, t) { return { clipPath: 'inset(-40% -40% -40% ' + Math.max(-40, Math.min(150, ((from + (to - from) * t + 0.35) / 1.12 + 0.735) / 1.47 * 100)) + '%)' }; }), { duration: run[1], delay: run[0], fill: 'both' });
      k.ring(1010, 12); k.shake(1020);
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
    // two bighorn rams size each other up, charge, and crack heads once, hard enough to throw the logo out
    LA: function (k) {
      var W = innerWidth / 2 / k.unit, f = Math.min(1, W / 2.6), dust = 'sepia(1) hue-rotate(-12deg) saturate(1.2) brightness(.55)', hit = 0.98 * f, far = Math.max(hit + 0.8, W - 0.75 * f), at = 860;
      k.near(k.box(1700, 900, 'border-radius:50%;background:radial-gradient(closest-side,rgba(0,53,148,.75),transparent)'), 0, [[0, 0, 0.6, 0, 0], [0, 0, 1, 0, 1, 0.5], [0, 0, 1.4, 0, 0]], 1350, 0, { under: true });
      [1, -1].forEach(function (s) {
        k.near(k.sprite('bighorn', 8, 640, 455, 280), 0, [[s * (W + 1.6), 0.15, f, 0], [s * far, 0.1, f, 0, 1, 0.28], [s * (far + 0.12), 0.1, f, s * 5, 1, 0.42], [s * hit, 0, 1.08 * f, s * -9, 1, 0.66], [s * (hit + 0.9), -0.4, f, s * 34, 1, 0.8], [s * (W + 2), 0.9, f, s * 80]], at / 0.66, 0, { flip: s < 0, ease: 'linear' });
        times(9, function (i, t) { var x = far + (hit - far) * t + 0.5; k.near(k.paint('puff', dust), 340 * f, [[s * x, 0.75 * f, 0.3, i * 60, 0], [s * (x + 0.3), 0.62 * f, 1, i * 60 + 25, 0.85, 0.35], [s * (x + 0.8), 0.35, 1.7, i * 60 + 60, 0]], 620, (i < 3 ? 330 : 420) + i * 48, { under: i % 2 > 0 }); });
      });
      k.shake(at); k.shake(at + 90); k.shake(at + 190); k.flash(at - 20);
      k.near(k.box(420, 420, 'border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(255,205,60,.85) 30%,rgba(255,150,0,.3) 60%,transparent)'), 0, [[0, -0.1, 0.2, 0, 0], [0, -0.1, 1.5, 0, 1, 0.2], [0, -0.1, 2.3, 0, 0]], 380, at - 20);
      times(40, function (i) { var a = i * 0.157, r = (1.2 + i % 3 * 0.6) * 1.5; k.near(i % 3 ? k.box(5, 30, 'background:#ffe2a0;box-shadow:0 0 10px #ff9a2e;border-radius:9px') : k.sprite('rock', 4, 60, 60, 0, '', i % 4), 0, [[0, -0.1, 1, a * 57.3 + 90], [Math.cos(a) * r, -0.1 + Math.sin(a) * r, 0.9, a * 57.3 + 90, 1, 0.55], [Math.cos(a) * r * 1.3, 0.3 + Math.sin(a) * r * 1.2, 0.4, a * 57.3 + 180, 0]], 620, at, { ease: OUT, gone: true }); });
      k.ring(at, 12); k.ring(at + 90, 8); k.logo([[0, 0, 0, 0, 0], [0, 0, 1.45, 0, 1, 0.5], [0, 0]], 470, at + 20);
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
    // two swords swing in, clash twice in a shower of sparks, then drop away and leave the logo
    LV: function (k) {
      k.near(k.box(1200, 1200, 'border-radius:50%;background:radial-gradient(closest-side,rgba(150,160,180,.4),transparent)'), 0, [[0, 0.2, 0.6, 0, 0], [0, 0, 1, 0, 1, 0.6], [0, 0, 1.4, 0, 0]], 1200, 0, { under: true });
      times(8, function (i, t, s) { k.near(k.paint('puff', 'grayscale(1) brightness(.4)'), 560, [[s * 2.6, 1.4 - t * 0.6, 1, i * 45, 0], [s * (0.6 + t * 1.6), 1.3 - t * 0.6, 1.3, i * 45 + 15, 0.7, 0.35], [s * (0.2 + t * 1.2), 1.2 - t * 0.6, 1.5, i * 45 + 30, 0]], 1450, i * 20, { under: true }); });
      [1, -1].forEach(function (s) {
        k.near(k.pic('blade', 176, 548), 0, [[s * 4, 1.4, 1, s * 60], [s * 1.35, 0.4, 1, s * 28, 1, 0.2], [s * 0.62, 0.2, 1, -s * 26, 1, 0.31], [s * 1.25, 0.35, 1, s * 30, 1, 0.46], [s * 0.5, 0.15, 1.06, -s * 36, 1, 0.58], [s * 0.54, 0.15, 1.06, -s * 33, 1, 0.63], [s * 0.5, 0.15, 1.06, -s * 36, 1, 0.68], [s * 0.8, -0.1, 1, -s * 10, 1, 0.75], [s * 1.2, 5, 1, s * 130]], 1250, 0, { flip: s < 0, ease: 'linear' });
      });
      [[390, 16], [720, 28]].forEach(function (c) {
        k.shake(c[0]); k.near(k.box(260, 260, 'border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(255,220,130,.8) 35%,transparent)'), 0, [[0, -0.35, 0.2, 0, 0], [0, -0.35, 1.2, 0, 1, 0.2], [0, -0.35, 1.5, 0, 0]], 260, c[0] - 30);
        times(c[1], function (i, t) { var a = i * 6.283 / c[1], r = 1.1 + i % 3 * 0.5; k.near(k.box(5, 26, 'background:#ffe2a0;box-shadow:0 0 10px #ff9a2e;border-radius:9px'), 0, [[0, -0.35, 1, a * 57.3 + 90], [Math.cos(a) * r, -0.35 + Math.sin(a) * r, 0.9, a * 57.3 + 90, 1, 0.55], [Math.cos(a) * r * 1.25, -0.1 + Math.sin(a) * r * 1.2, 0.3, a * 57.3 + 90, 0]], 420, c[0], { ease: OUT, gone: true }); });
      });
      k.logo([[0, 0, 0.3, 0, 0], [0, 0, 1.2, 0, 1, 0.6], [0, 0]], 400, 930);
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
    // Minnesota, land of ten thousand lakes: the Gjallarhorn sounds three times under the northern lights, and the ice gives way
    MIN: function (k) {
      var z = k.zoom, m = z / k.unit, W = innerWidth / 2 / k.unit, top = -k.top / k.unit, low = (innerHeight - k.top) / k.unit, hz = Math.min(0.62, low - 1.1), iw = Math.max(innerWidth * 1.15, (low - hz) / m * 2.66 * z + 200) / z, ih = Math.max((low - hz) / m + 40, iw * 0.3), blast = [380, 760, 1140], end = 1430, bow = [0, hz + (low - hz) * 0.42], hw = Math.min(700, innerWidth / z * 0.92), hh = hw * 0.622, hx = 0.35 * Math.min(1, W / 2.6), hy = -0.45;
      k.near(k.box(1900, 1300, 'border-radius:50%;background:radial-gradient(closest-side,rgba(90,40,180,.6),rgba(30,16,80,.4) 55%,transparent)'), 0, [[0, 0, 0.8, 0, 0], [0, 0, 1, 0, 1, 0.2], [0, 0, 1.1, 0, 1, 0.9], [0, 0, 1.3, 0, 0]], end + 150, 0, { under: true });
      times(34, function (i) { var x = -1 + (i * 0.618 % 1) * 2, y = top + (i * 0.381 % 1) * (hz - top) * 0.75, s = 2 + i % 3; k.near(k.box(s, s, 'border-radius:50%;background:#fff'), 0, [[x * W, y, 1, 0, 0], [x * W, y, 1, 0, 0.9, 0.2], [x * W, y, 1.6, 0, 0.5, 0.5], [x * W, y, 1, 0, 0.9, 0.9], [x * W, y, 1, 0, 0]], end, 0, { ease: 'linear', under: true }); });
      // the lights flare with every note
      [[1, 0, 1], [1.15, 0.25, 0.75]].forEach(function (l, n) { var aw = Math.max(innerWidth * 1.2, 1000 * z) / z, ay = Math.max(top + aw * m * 0.27, hz - aw * m * 0.3) + l[1], f = [[n ? 0.4 : -0.4, ay, l[0], 0, 0], [n ? 0.3 : -0.3, ay, l[0], 0, 0.45 * l[2], 0.15]]; blast.forEach(function (b, i) { var t = b / end; f.push([n ? 0.2 - i * 0.15 : -0.2 + i * 0.15, ay, l[0], n ? 1 : -1, 0.5 * l[2], t], [n ? 0.18 - i * 0.15 : -0.18 + i * 0.15, ay - 0.08, l[0] * 1.06, n ? -1 : 1, l[2], t + 0.05]); }); f.push([0, ay, l[0] * 1.1, 0, 0]); k.near(k.pic('aurora', aw * (n ? -1 : 1) * (n ? -1 : 1), aw * 0.51), 0, f, end, 0, { ease: 'linear', under: true, mirror: n > 0, flip: n > 0 }); });
      var pw = Math.max(innerWidth * 1.15, 1100 * z) / z, trees = k.pic('pines', pw, pw * 0.194); trees.style.marginTop = -pw * 0.19 * z + 'px'; k.near(trees, 0, [[0, hz, 1, 0, 0], [0, hz, 1, 0, 1, 0.15], [0, hz, 1, 0, 1, 0.97], [0, hz, 1, 0, 0]], end, 0, { ease: 'linear', under: true });
      var ice = k.pic('icelake', iw, ih); ice.style.marginTop = 0; ice.style.transformOrigin = '50% 0'; k.near(ice, 0, [[0, hz - 0.02, 1, 0, 0], [0, hz - 0.02, 1, 0, 1, 0.15], [0, hz - 0.02, 1, 0, 1, 0.97], [0, hz - 0.02, 1, 0, 0]], end, 0, { ease: 'linear', under: true });
      // cracks run further each time, lit from below
      var rift = k.pic('rift', 1150, 480); rift.style.cssText += ';-webkit-mask:radial-gradient(closest-side,#000 55%,transparent) 50% 50% no-repeat;mask:radial-gradient(closest-side,#000 55%,transparent) 50% 50% no-repeat'; k.raw(rift, bow[0], bow[1], [[0, 0, 0], [0, 1, blast[0] / end], [42, 1, blast[0] / end + 0.05], [44, 0.75, blast[1] / end], [72, 1, blast[1] / end + 0.05], [74, 0.8, blast[2] / end], [108, 1, blast[2] / end + 0.06], [108, 1, 0.97], [108, 0, 1]].map(function (p) { return { maskSize: p[0] + '% ' + p[0] + '%', webkitMaskSize: p[0] + '% ' + p[0] + '%', opacity: p[1], offset: p[2] }; }), end, 0, { ease: 'linear', under: true });
      // the horn, and the sound coming out of it
      var f = [[hx + 0.5, hy - 0.2, 0.92, 8, 0], [hx, hy, 1, 0, 1, 0.16]]; blast.forEach(function (b) { var t = b / end; f.push([hx, hy, 1, 0, 1, t - 0.03], [hx + 0.09, hy + 0.07, 1.05, -4, 1, t + 0.02], [hx - 0.02, hy, 1.01, 1, 1, t + 0.09]); }); f.push([hx, hy, 1, 0, 1, 0.95], [hx, hy - 0.3, 1.1, 0, 0]);
      var horn = k.pic('gjallar', hw, hh); horn.style.filter = 'drop-shadow(0 10px 26px rgba(10,0,40,.8))'; k.near(horn, 0, f, end, 0, { ease: 'linear' });
      var mx = hx - hw * m * 0.3, my = hy - hh * m * 0.18;
      blast.forEach(function (b, n) {
        k.shake(b); k.shake(b + 90); if (n > 1) k.shake(b + 180);
        times(4, function (i) { k.near(k.box(230, 110, 'border-radius:50%;border:7px solid rgba(255,' + (205 - i * 12) + ',90,.95);box-shadow:0 0 26px #ffb52e,inset 0 0 22px rgba(255,190,70,.6)'), 0, [[mx, my, 0.5, -20, 0], [mx - 0.25, my - 0.3, 1.1, -20, 0.95, 0.15], [mx - 1.3 - n * 0.3, my - 1.35 - n * 0.2, 4.4 + n, -20, 0]], 620, b - 10 + i * 65, { ease: OUT }); });
        times(9, function (i, t, s) { var x = bow[0] + s * t * (0.6 + n * 0.5); k.near(k.sprite('powder', 2, 110 + n * 40, 100 + n * 36, 0, '', i % 2), 0, [[x, bow[1], 0.3, 0, 0], [x + s * 0.1, bow[1] - 0.3 - n * 0.2, 1, 40, 0.8, 0.35], [x + s * 0.25, bow[1] - 0.05, 1.4, 90, 0]], 480, b + 40 + i * 10, { ease: 'ease-out' }); });
      });
      // the third one breaks it, and the logo comes up through the hole
      var go = blast[2] + 90; k.flash(go + 20);
      times(40, function (i, t) { var a = -3 + (i * 0.618 % 1) * 2.86, r = 1.3 + i % 5 * 0.45, s = 70 + i % 5 * 34; k.near(k.sprite('icebit', 4, s, s, 0, '', i % 4), 0, [[bow[0] + Math.cos(a) * 0.4, bow[1], 0.3, i * 40], [Math.cos(a) * r * 1.2, bow[1] + Math.sin(a) * r * 1.5, 1.1, i * 40 + 200, 1, 0.42], [Math.cos(a) * r * 2, low + 0.8, 1.2, i * 40 + 480]], 900, go + i % 6 * 10, { gone: true, ease: 'ease-out' }); });
      times(16, function (i) { var a = i * 2.4, r = i % 4 * 0.55; k.near(k.sprite('powder', 2, 560, 511, 0, 'filter:hue-rotate(15deg) saturate(2)', i % 2), 0, [[Math.cos(a) * 0.4, bow[1], 0.3, i * 50, 0], [Math.cos(a) * r * 1.4, bow[1] * 0.3 + Math.sin(a) * r, 1.3, i * 50 + 25, 0.7, 0.3], [Math.cos(a) * (r * 2.4 + 1.8), Math.sin(a) * (r * 1.7 + 1.3), 2, i * 50 + 80, 0]], 620, go + i * 6, { ease: OUT }); });
      k.logo([[0, bow[1] + 0.3, 0.35, -10, 0], [0, bow[1] * 0.6, 0.7, 6, 1, 0.2], [0, -0.35, 1.45, -3, 1, 0.6], [0, 0.06, 0.96, 0, 1, 0.84], [0, 0]], 560, go + 10); k.ring(go + 330, 14); k.shake(go + 380);
    },
    // fireworks over a waving American flag; the logo's shape burns out of the middle and the rest of the flag falls away
    NE: function (k) {
      var c3 = ['#FF4B5C', '#FFFFFF', '#5C9DFF'];
      [[-0.62, -0.5, 0, 60], [0.6, -0.55, 1, 260], [-0.8, 0.25, 2, 460], [0.8, 0.2, 0, 640], [0.05, -0.8, 1, 820], [-0.6, -0.6, 2, 1050], [0.62, -0.5, 0, 1180]].forEach(function (b) {
        k.go(k.box(5, 60, 'background:linear-gradient(' + c3[b[2]] + ',transparent);border-radius:9px'), 0, [[b[0], 1.4, 1], [b[0], b[1], 0.6]], 330, Math.max(0, b[3] - 250), { ease: OUT, gone: true, under: true });
        times(30, function (i) { var a = i * 0.4189, r = i < 15 ? 0.3 : 0.17; if (i > 14) a += 0.2; k.go(k.box(5, i < 15 ? 46 : 28, 'background:linear-gradient(#fff,' + c3[(b[2] + (i > 14)) % 3] + ' 30%,transparent);border-radius:9px'), 0, [[b[0], b[1], 0.3, a * 57.3, 0], [b[0] + Math.sin(a) * r * 0.8, b[1] - Math.cos(a) * r * 0.8 * k.aspect, 1, a * 57.3, 1, 0.4], [b[0] + Math.sin(a) * r, b[1] - Math.cos(a) * r * k.aspect + 0.1, 0.5, a * 57.3, 0]], 720, b[3] + 70, { ease: OUT, under: true }); });
      });
      var F = Math.min(820, innerWidth * 0.92 / k.zoom), h = F * 0.526, N = 26, T = 1750, me = 'url(web/logos/NE.webp) 50% 50%/' + k.size + 'px auto no-repeat';
      // the flag is cut into strips that rise and fall in turn, so it waves. One copy has a hole the shape of the logo, the other is that piece.
      function flag(mask) {
        var d = k.box(F, h + 60, ''); d.style.webkitMask = mask; d.style.mask = mask; d.style.backgroundSize = 'contain';
        if (mask !== me) { d.style.webkitMaskComposite = 'xor'; d.style.maskComposite = 'exclude'; }
        times(N, function (i, t) {
          var s = document.createElement('div'), w = F * k.zoom / N; s.style.cssText = 'position:absolute;top:' + 30 * k.zoom + 'px;left:' + i * w + 'px;width:' + (w + 1) + 'px;height:' + h * k.zoom + 'px;background:url(web/props/oldglory.webp) ' + -i * w + 'px 0/' + F * k.zoom + 'px 100%';
          s.animate(times2(9, function (j) { return { transform: 'translateY(' + Math.sin(j * 0.785 - t * 7) * (3 + t * 15) * k.zoom + 'px)' }; }), { duration: 900, iterations: 4 }); d.appendChild(s);
        });
        return d;
      }
      k.near(flag(me + ',linear-gradient(#000,#000)'), 0, [[0, 0.5, 0.3, -6, 0], [0, 0, 1.03, 0, 1, 0.16], [0, 0, 1, 0, 1, 0.68], [0, 0.1, 1, 2, 1, 0.76], [0.2, 4.6, 0.9, 16, 0.9]], T, 180, { ease: 'linear' });
      k.near(flag(me), 0, [[0, 0.5, 0.3, -6, 0], [0, 0, 1.03, 0, 1, 0.16], [0, 0, 1, 0, 1, 0.66], [0, 0, 1, 0, 0, 0.67], [0, 0, 1, 0, 0]], T, 180, { ease: 'linear' });
      // the logo's shape burns out of the flag from left to right, throwing sparks
      var line = k.paint('../logos/NE', 'brightness(0) drop-shadow(0 0 2px #fff3c4) drop-shadow(0 0 4px #ffb02e) drop-shadow(0 0 16px #ff6a00)'); line.style.cssText += ';width:' + k.size + 'px;height:' + k.size + 'px;margin:' + -k.size / 2 + 'px';
      k.raw(line, 0, 0, [{ clipPath: 'inset(-20% 110% -20% -10%)', opacity: 1 }, { clipPath: 'inset(-20% -10% -20% -10%)', opacity: 1, offset: 0.8 }, { clipPath: 'inset(-20% -10% -20% -10%)', opacity: 1, offset: 0.99 }, { clipPath: 'inset(-20% -10% -20% -10%)', opacity: 0 }], 560, 800, { gone: true });
      times(26, function (i, t) { var x = -0.72 + t * 1.45, y = Math.sin(i * 2.3) * 0.25; k.near(k.box(5, 22, 'background:#fff3c4;box-shadow:0 0 10px #ffb84d;border-radius:9px'), 0, [[x, y, 0.8, i * 47, 0], [x, y, 1, i * 47, 1, 0.1], [x + Math.sin(i * 1.7) * 0.5, y - 0.45, 1, i * 47 + 60, 1, 0.45], [x + Math.sin(i * 1.7) * 0.8, y + 0.7, 0.3, i * 47 + 120, 0]], 480, 860 + t * 380, { ease: 'ease-out' }); });
      k.shake(1420); k.logo([[0, 0, 1, 0, 0], [0, 0, 1.02, 0, 1, 0.2], [0, 0, 1.3, 0, 1, 0.6], [0, 0]], 660, 1310); k.ring(1700, 12);
    },
    // French Quarter at midnight: the iron gates creak open in the fog and the gold pours through
    NO: function (k) {
      var z = k.zoom, low = (innerHeight - k.top) / k.unit, top = -k.top / k.unit, mid = (low + top) / 2, H = innerHeight / z * 1.0, gh = Math.min(H, innerWidth / z / 2 / 0.33), gw = gh * 430 / 940;
      k.near(k.box(900, 900, 'border-radius:50%;background:radial-gradient(closest-side,#fff8dc,#ffd97a 22%,rgba(211,188,141,.55) 48%,rgba(160,110,30,.2) 72%,transparent)'), 0, [[0, 0, 0.1, 0, 0], [0, 0, 0.28, 0, 0.5, 0.3], [0, 0, 0.5, 0, 0.8, 0.5], [0, 0, 1.7, 0, 1, 0.85], [0, 0, 2.6, 0, 0]], 1650, 60, { under: true });
      k.near(k.box(2000, 2000, 'border-radius:50%;background:repeating-conic-gradient(rgba(255,220,140,.42) 0 4deg,transparent 7deg 13deg,rgba(255,220,140,.25) 16deg 18deg,transparent 22deg 30deg);-webkit-mask:radial-gradient(closest-side,#000,transparent);mask:radial-gradient(closest-side,#000,transparent)'), 0, [[0, 0, 0.3, 0, 0], [0, 0, 0.6, 6, 0.3, 0.4], [0, 0, 1, 18, 1, 0.85], [0, 0, 1.3, 26, 0]], 1650, 60, { under: true });
      function fog(n, front) { times(n, function (i) { var x = -2.6 + i * 5.2 / (n - 1), s = i % 2 ? 1 : -1; k.near(k.paint('puff', 'sepia(.55) brightness(' + (front ? 0.75 : 0.5) + ')'), 560, [[x, low * 0.8, 1, i * 47, 0], [x + s * 0.15, low * 0.74, 1.25, i * 47 + 12, 0.6, 0.25], [x + s * 0.4, low * 0.7, 1.4, i * 47 + 25, 0.55, 0.7], [x * 2, low * 0.9, 1.7, i * 47 + 40, 0]], 1700, i * 20, { under: !front }); }); }
      fog(5, false);
      // each half hangs on its outer post; both swing towards you
      var wall = k.box(0, 0, 'perspective:' + 1100 * z + 'px;transform-style:preserve-3d');
      [1, -1].forEach(function (s) {
        var g = k.pic('gate', gw, gh), hold = k.box(0, 0, 'position:absolute;transform-style:preserve-3d;transform:scaleX(' + s + ')'); g.style.cssText += ';position:absolute;left:0;margin:' + -gh * z / 2 + 'px 0 0 ' + -gw * z * 0.867 + 'px;transform-origin:14.7% 50%';
        g.animate([{ transform: 'rotateY(0)', offset: 0 }, { transform: 'rotateY(0)', offset: 0.27 }, { transform: 'rotateY(4deg)', offset: 0.31 }, { transform: 'rotateY(1deg)', offset: 0.36 }, { transform: 'rotateY(7deg)', offset: 0.42, easing: 'cubic-bezier(.5,0,.4,1)' }, { transform: 'rotateY(88deg)', offset: 0.92 }, { transform: 'rotateY(92deg)', offset: 1 }], { duration: 1450, fill: 'both' });
        hold.appendChild(g); wall.appendChild(hold);
      });
      k.near(wall, 0, [[0, mid, 0.94, 0, 0], [0, mid, 0.96, 0, 1, 0.16], [0, mid, 1, 0, 1, 0.5], [0, mid * 0.5, 1.5, 0, 1, 0.88], [0, 0, 2.1, 0, 0]], 1450, 0);
      fog(6, true); k.shake(420); k.shake(520); k.shake(1180);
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
    // California, 1849: gravel goes round in a miner's pan, the river washes it away, and the gold left behind is the logo
    SF: function (k) {
      var z = k.zoom, m = z / k.unit, P = Math.min(940, innerWidth / z * 1.02, innerHeight / z * 1.02), R = P * m * 0.31, L = k.size, me = 'url(web/logos/SF.webp) 50% 50%/contain no-repeat', cy = (innerHeight / 2 - k.top) / k.unit, clear = 860, shine = 1230;
      var cw = Math.max(innerWidth * 1.25, innerHeight * 1.25 * 1.63), river = document.createElement('div'); river.style.cssText = 'width:' + cw + 'px;height:' + cw * 0.614 + 'px;margin:' + -cw * 0.307 + 'px ' + -cw / 2 + 'px;background:radial-gradient(closest-side,transparent 30%,rgba(2,8,10,.75)),url(web/props/creek.webp) 50% 50%/100% 100%';
      k.near(river, 0, [[0.25, cy, 1, 0, 0], [0.2, cy, 1.01, 0, 1, 0.15], [-0.2, cy, 1.05, 1.5, 1, 0.86], [-0.25, cy, 1.08, 2, 0]], 1480, 0, { under: true, ease: 'linear' });
      function sway(list) { return list.concat(times2(14, function (i, t) { var a = i * 0.95; return [Math.cos(a) * 0.09 * (1 - t), Math.sin(a) * 0.07 * (1 - t), 1, Math.sin(a) * 3 * (1 - t), 1, 0.16 + t * 0.44]; })); }
      k.near(k.pic('goldpan', P, P), 0, sway([[0, 1.6, 1.1, -30, 0], [0.05, 0.5, 1.04, -10, 1, 0.09]]).concat([[0, 0, 1, 0, 1, 0.84], [0, 0, 1.5, 6, 0]]), 1560, 0, { ease: 'linear', under: true });
      // muddy water, slowing down and running clear
      k.near(k.pic('eddy', P * 0.66, P * 0.66), 0, [[0, 0, 0.9, 0, 0], [0, 0, 1, 90, 1, 0.12], [0, 0, 1, 560, 1, 0.6], [0, 0, 1.02, 740, 0]], 900, 230, { under: true, ease: 'linear' });
      times(34, function (i) { // gravel spins out over the rim, gold stays and drifts in
        var gold = i % 3 === 0, r0 = R * (0.25 + (i * 0.618 % 1) * 0.75), a0 = i * 2.4, s = gold ? 40 + i % 4 * 12 : 38 + i % 5 * 15, f = [];
        times(15, function (j, t) { var a = a0 + t * (10 - i % 4), r = gold ? r0 * (1 - t * t * 0.75) : r0 * (1 + Math.pow(Math.max(0, t - 0.45) / 0.55, 2) * 5.5); f.push([Math.cos(a) * r, Math.sin(a) * r, 1, a * 90, j && t < 0.98 ? 1 : 0]); });
        k.near(k.sprite(gold ? 'nugget' : 'rock', 4, s, s, 0, '', i % 4), 0, f, gold ? 1050 : 920 + i % 4 * 40, 230, { ease: 'linear' });
      });
      times(44, function (i) { var r0 = R * (0.4 + (i * 0.618 % 1) * 0.65), a0 = i * 2.1, s = 5 + i % 4 * 4, f = times2(11, function (j, t) { var a = a0 + t * 8, r = r0 * (1 - t * t * 0.7); return [Math.cos(a) * r, Math.sin(a) * r, 1 + Math.sin(j * 2 + i) * 0.4, a * 90, j && t < 1 ? 1 : 0]; }); k.near(k.box(s, s * 0.8, 'background:#ffd95e;box-shadow:0 0 ' + s + 'px #ffb820;border-radius:40% 60%'), 0, f, 1000, 260 + i * 5, { ease: 'linear' }); });
      [300, 480, 660].forEach(k.shake);
      [[0, 60], [130, 40]].forEach(function (w) { k.near(k.box(300, 300, 'border-radius:50%;border:5px solid rgba(190,240,235,.55)'), 0, [[0, 0, 0.3, 0, 0], [0, 0, 1, 0, 0.8, 0.3], [0, 0, P / 300 * 0.62, 0, 0]], 560, clear - 200 + w[0], { ease: OUT, under: true }); });
      // it settles into the shape
      var g = document.createElement('div'), gl = document.createElement('div'), lines = k.paint('../logos/SF', 'grayscale(1) contrast(1.6) brightness(2.1)');
      g.style.cssText = 'position:relative;overflow:hidden;width:' + L + 'px;height:' + L + 'px;margin:' + -L / 2 + 'px;-webkit-mask:' + me + ';mask:' + me + ';background:url(web/props/goldleaf.webp) 50% 50%/' + 230 * z + 'px'; lines.style.cssText += ';position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;opacity:.6'; gl.style.cssText = 'position:absolute;inset:-20%;background:linear-gradient(110deg,transparent 40%,rgba(255,255,240,.95) 50%,transparent 60%)'; g.append(lines, gl);
      gl.animate([{ transform: 'translateX(-90%)' }, { transform: 'translateX(90%)' }], { duration: 330, delay: shine - 270, fill: 'both' });
      k.near(k.box(620, 620, 'border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,90,.9),rgba(255,160,20,.3) 55%,transparent)'), 0, [[0, 0, 0.3, 0, 0], [0, 0, 0.9, 0, 0.8, 0.5], [0, 0, 1.3, 0, 1, 0.8], [0, 0, 2, 0, 0]], 640, clear - 60);
      var gw = k.box(0, 0, 'filter:drop-shadow(0 5px 5px rgba(40,20,0,.8))'); gw.appendChild(g);
      gw.animate([{ clipPath: 'none' }], 1); k.raw(gw, 0, 0, [{ transform: 'rotate(-150deg) scale(.55)', opacity: 0 }, { transform: 'rotate(-60deg) scale(.8)', opacity: 0.7, offset: 0.3 }, { transform: 'none', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1, offset: 0.9 }, { transform: 'scale(1.12)', opacity: 0 }], 520, clear, { ease: 'ease-out' });
      k.near(k.box(300, 300, 'background:conic-gradient(transparent 0 1%,#fff 2%,transparent 3% 24%,#fff 25%,transparent 26% 49%,#fff 50%,transparent 51% 74%,#fff 75%,transparent 76%);border-radius:50%;-webkit-mask:radial-gradient(closest-side,#000,transparent);mask:radial-gradient(closest-side,#000,transparent)'), 0, [[0.45, -0.3, 0, 0], [0.45, -0.3, 1, 50, 1, 0.5], [0.45, -0.3, 0, 100]], 320, shine - 130);
      times(24, function (i) { var a = i * 0.2618, r = 1.5 + i % 4 * 0.5, s = 40 + i % 4 * 18; k.near(k.sprite('nugget', 4, s, s, 0, '', i % 4), 0, [[0, 0, 0.3, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.75 - 0.3, 1, 200, 1, 0.42], [Math.cos(a) * r * 1.5, 3, 1, 520]], 850, shine + 60, { gone: true, ease: 'ease-out' }); });
      k.flash(shine + 50); k.shake(shine + 170); k.logo([[0, 0, 1.1, 0, 0], [0, 0, 1.55, 0, 1, 0.45], [0, 0, 0.96, 0, 1, 0.8], [0, 0]], 480, shine + 30); k.ring(shine + 170, 14);
    },
    // cannon bombs roll in with their fuses burning and go off one by one; the last and biggest blows the logo out of the fire
    TB: function (k) {
      function bomb(size, list, ms, delay) { // the sparks ride on the end of the fuse
        var b = k.box(0, 0, ''), p = k.paint('bomb'), z = size * k.zoom; p.style.cssText += ';position:absolute;width:' + z + 'px;height:' + z + 'px;margin:' + -z / 2 + 'px'; b.appendChild(p);
        var s = k.box(size * 0.3, size * 0.3, 'position:absolute;left:' + z * 0.2 + 'px;top:' + -z * 0.36 + 'px;border-radius:50%;background:radial-gradient(closest-side,#fff,#ffd34d 30%,rgba(255,110,20,.6) 55%,transparent)'); b.appendChild(s);
        s.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.35) rotate(40deg)' }], { duration: 70, iterations: 40, direction: 'alternate' });
        times(6, function (i) { var q = k.box(5, 15, 'position:absolute;left:' + z * 0.2 + 'px;top:' + -z * 0.36 + 'px;border-radius:9px;background:#ffe9a0'), a = i * 60; q.animate([{ transform: 'rotate(' + a + 'deg) translateY(0)', opacity: 1 }, { transform: 'rotate(' + (a + 20) + 'deg) translateY(' + -size * 0.3 * k.zoom + 'px)', opacity: 0 }], { duration: 230, delay: -i * 38, iterations: 12 }); b.appendChild(q); });
        k.near(b, 0, list, ms, delay, { ease: 'linear', gone: true });
      }
      function blast(x, y, size, at, under) {
        k.near(k.sprite('fireball', 10, size, size, 620, '', at), 0, [[x, y, 0.8, 0], [x, y - 0.12, 1.15, 14]], 640, at, { under: under }); k.shake(at + 20);
        times(12, function (i) { var a = i * 0.5236, r = size / 330 * (0.8 + i % 3 * 0.25); k.near(k.box(14 + i % 3 * 7, 12, 'border-radius:35%;background:' + (i % 2 ? '#ff9a2e' : '#2b2d34')), 0, [[x, y, 0.5, 0, 0], [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 - 0.2, 1, 220, 1, 0.45], [x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r + 1.4, 0.6, 500, 0]], 700, at, { ease: OUT }); });
      }
      var e = Math.min(2.1, innerWidth / 2 / k.unit - 0.35), w = innerWidth / 2 / k.unit + 0.6;
      bomb(150, [[-w, -0.3, 1, -300], [-e - 0.2, 0.95, 1, -130, 1, 0.45], [-e, 0.6, 1, -70, 1, 0.65], [-e + 0.1, 0.95, 1, -15, 1, 0.85], [-e + 0.1, 0.95, 1.12, 0]], 560, 0); blast(-e + 0.1, 0.9, 420, 550);
      bomb(150, [[w, -0.9, 1, 320], [e + 0.1, 0.6, 1, 120, 1, 0.5], [e, 0.25, 1, 60, 1, 0.68], [e - 0.1, 0.6, 1, 10, 1, 0.86], [e - 0.1, 0.6, 1.12, 0]], 640, 120); blast(e - 0.1, 0.55, 420, 750);
      bomb(120, [[-0.4, -4, 1, -90], [-e * 0.55, -1, 1, -20, 1, 0.9], [-e * 0.55, -1, 1.15, 0]], 420, 480); blast(-e * 0.55, -1.02, 360, 890);
      // the big one drops, bounces, swells and shakes
      var big = [[0, -5.5, 1, -40], [0, 0.18, 1, 0, 1, 0.24], [0, -0.3, 1, 7, 1, 0.34], [0, 0.18, 1, 0, 1, 0.44]]; times(13, function (i) { big.push([i % 2 ? 0.045 : -0.045, 0.18, 1 + i * 0.022, i % 2 ? 3 : -3, 1, 0.48 + i * 0.042]); });
      big.push([0, 0.1, 1.5, 0]); bomb(400, big, 960, 300); k.shake(540); k.shake(730);
      blast(0, 0, 1250, 1240, true); blast(-0.75, 0.35, 700, 1290, true); blast(0.8, -0.25, 760, 1330, true); k.flash(1240); [1300, 1400, 1500].forEach(k.shake);
      k.logo([[0, 0.1, 0.1, -16, 0], [0, 0.05, 0.35, -12, 1, 0.12], [0, 0, 1.45, 4, 1, 0.55], [0, 0]], 560, 1270); k.ring(1280, 16);
    },
    // a meteor shower pounds the ground, and the last and biggest meteor is the logo
    TEN: function (k) {
      function trail(size) { return k.box(size * 4.2, size * 0.9, 'margin-left:0;transform-origin:0 50%;border-radius:50% 20% 20% 50%/50%;background:linear-gradient(90deg,rgba(255,250,200,.95),#ff9a2a 18%,rgba(240,70,10,.7) 45%,rgba(200,30,0,0));filter:blur(3px);clip-path:polygon(0 0,18% 0,100% 50%,18% 100%,0 100%)'); }
      var fit = Math.min(1, innerWidth / 2 / k.unit / 3); // keeps the hits on a phone's screen
      // from upper left to lower right, x and y are where it hits
      function meteor(x, y, size, delay, ms) {
        var from = [x - 3.4, y - 4.6], tail = trail(size);
        k.near(tail, 0, [[from[0], from[1], 1, -126.5], [x, y, 1, -126.5, 1, 0.97], [x, y, 1, -126.5, 0]], ms, delay, { ease: 'linear', gone: true });
        k.near(k.paint('lava', 'brightness(1.5)'), size, [[from[0], from[1], 1, 0], [x, y, 1, 260, 1, 0.97], [x, y, 1, 260, 0]], ms, delay, { ease: 'linear', gone: true });
        k.near(k.sprite('fireball', 10, size * 3, size * 3, 520, '', delay + ms * 0.93), 0, [[x, y, 0.9, x * 60], [x, y, 1.1, x * 60 + 10]], 520, delay + ms * 0.93); k.shake(delay + ms * 0.95);
      }
      [[-2.2, 0.9, 90, 60], [1.5, 1.2, 80, 190], [-1, -0.6, 70, 300], [2.4, 0.2, 100, 400], [-2.6, -0.2, 80, 520], [2, 1.3, 70, 760], [-1.6, 1.3, 95, 830]].forEach(function (m) { meteor(m[0] * fit, m[1], m[2], m[3], 430); });
      var tail = trail(270);
      k.near(tail, 0, [[-4.4, -5.95, 1.1, -126.5], [0, 0, 1.1, -126.5, 1, 0.85], [0, 0, 1.6, -126.5, 0]], 620, 660, { ease: 'linear', under: true });
      k.logo([[-4.4, -5.95, 1.1, -50], [0, 0, 1.1, 0, 1, 0.55], [0, -0.22, 1, -5, 1, 0.75], [0, 0]], 960, 660, 'linear');
      k.near(k.sprite('fireball', 10, 900, 900, 640, '', 1150), 0, [[0, 0, 1], [0, 0, 1.15]], 640, 1150, { under: true }); k.flash(1170); k.shake(1180); k.shake(1300); k.ring(1180, 16);
      times(22, function (i) { var a = -3.1 + i * 0.142, r = 1.8 + i % 4 * 0.5; k.near(k.box(16 + i % 4 * 8, 14 + i % 3 * 8, 'background:' + (i % 3 ? '#3a2a24' : '#ff7a1f') + ';border-radius:40% 60% 45% 55%'), 0, [[0, 0.5, 0.4, 0, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.9 + 0.3, 1, 200, 1, 0.45], [Math.cos(a) * r * 1.4, 3.2, 1, 500, 0.6]], 850, 1180, { ease: 'ease-out' }); });
    },
    // command radar: the sweep finds targets, brackets lock on to the middle one, and it lights up as the logo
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
      k.flash(1050); k.shake(1080); k.shake(1170); k.ring(1060, 12);
      k.logo([[0, 0, 2.4, 0, 0], [0, 0, 0.9, 0, 1, 0.55], [0, 0, 1.05, 0, 1, 0.8], [0, 0]], 460, 980);
    }
  };

  var loaded = false;
  function preload() { if (loaded) return; loaded = true; PROPS.forEach(function (p) { new Image().src = 'web/props/' + p + '.webp'; }); }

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
      mark: logo, unit: U, zoom: zoom, size: L, top: box.top + L / 2, // top: how far the logo's middle is from the top of the screen
      logo: function (list, ms, delay, ease) { logo.animate(frames(list, U, U, {}), { duration: ms, delay: delay, easing: ease || 'ease-in-out', fill: 'both' }); },
      ring: function (delay, thick) { k.near(k.box(L / zoom, L / zoom, 'border:' + thick + 'px solid var(--turf);border-radius:50%'), 0, [[0, 0, 0.6, 0, 0], [0, 0, 1.2, 0, 1, 0.2], [0, 0, 5, 0, 0]], 750, delay, { ease: OUT }); },
      shake: function (delay) { panel.animate([0, -9, 8, -5, 4, 0].map(function (y) { return { transform: 'translateY(' + y + 'px)' }; }), { duration: 260, delay: delay }); },
      flash: function (delay) { var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0'; layer.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 0.45 }, { opacity: 0 }], { duration: 350, delay: delay }); }
    };
    SCENES[team](k);
  }
  return { LAND: LAND, AFTER: AFTER, SCENES: SCENES, PROPS: PROPS, preload: preload, play: play };
})();
if (typeof module !== 'undefined') module.exports = globalThis.FNG_SCENES;
