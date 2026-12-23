/* All the game's music and sound. Everything is played by the browser from the notes below: there are no recordings,
   and the tunes were written for this game. Times are in seconds, notes are piano key numbers (60 is middle C). */
(typeof window !== 'undefined' ? window : globalThis).FNG_MUSIC = (function () {
  'use strict';
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function times(n, fn) { for (var i = 0; i < n; i++) fn(i, n > 1 ? i / (n - 1) : 0); }

  /* ---------------- building blocks: o is where the sound goes, t when, v how loud ---------------- */
  // x: type of wave, a attack, hold (stay loud, then stop) or fade, to a pitch to slide to, det cents off, lp [from, to, time] low-pass, vib vibrato
  function note(o, t, f, d, v, x) {
    x = x || {};
    var c = o.context, s = c.createOscillator(), g = c.createGain(), a = x.a || 0.004, end = t + d;
    s.type = x.type || 'sine'; s.frequency.setValueAtTime(f, t); if (x.det) s.detune.value = x.det;
    if (x.to) s.frequency.exponentialRampToValueAtTime(x.to, end);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    if (x.hold) { g.gain.setValueAtTime(v, Math.max(t + a, end - 0.05)); g.gain.linearRampToValueAtTime(0.0001, end + 0.05); }
    else g.gain.exponentialRampToValueAtTime(0.0001, Math.max(end, t + a + 0.02));
    if (x.vib) { var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = x.vib[0]; lg.gain.value = f * x.vib[1]; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(end + 0.1); }
    if (x.lp) { var q = c.createBiquadFilter(); q.frequency.setValueAtTime(x.lp[0], t); q.frequency.exponentialRampToValueAtTime(x.lp[1], t + (x.lp[2] || d)); s.connect(q); q.connect(g); } else s.connect(g);
    g.connect(o); s.start(t); s.stop(end + 0.1);
  }
  var hiss; // two seconds of noise, made once
  function noise(o, t, d, v, type, from, to, x) {
    x = x || {};
    var c = o.context, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), a = x.a || 0.003, end = t + d;
    if (!hiss) { hiss = c.createBuffer(1, 88200, 44100); var h = hiss.getChannelData(0); for (var k = 0; k < h.length; k++) h[k] = Math.random() * 2 - 1; }
    s.buffer = hiss; s.loop = true; q.type = type; q.Q.value = x.q || 0.7;
    q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(to || from, end);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, Math.max(end, t + a + 0.02));
    s.connect(q); q.connect(g);
    if (x.pan) { var p = c.createStereoPanner(); p.pan.setValueAtTime(x.pan[0], t); p.pan.linearRampToValueAtTime(x.pan[1], end); g.connect(p); p.connect(o); } else g.connect(o);
    s.start(t, Math.random()); s.stop(end + 0.05);
  }

  /* ---------------- instruments: (o, t, note, how long, how loud) ---------------- */
  var INST = {
    brass: function (o, t, m, d, v) { [-7, 6].forEach(function (x) { note(o, t, hz(m), d, v * 0.4, { type: 'sawtooth', a: 0.02, hold: 1, det: x, lp: [500, 2600, 0.07] }); }); },
    low: function (o, t, m, d, v) { [-9, 8].forEach(function (x) { note(o, t, hz(m), d, v * 0.55, { type: 'sawtooth', a: 0.03, hold: 1, det: x, lp: [250, 1100, 0.1] }); }); }, // trombones and tuba
    trumpet: function (o, t, m, d, v) { note(o, t, hz(m), d, v * 0.55, { type: 'sawtooth', a: 0.015, hold: 1, lp: [900, 4200, 0.05], vib: [6, 0.006] }); note(o, t, hz(m), d, v * 0.2, { type: 'square', a: 0.015, hold: 1, lp: [900, 2500, 0.05] }); },
    strings: function (o, t, m, d, v) { [-12, 0, 11].forEach(function (x) { note(o, t, hz(m), d, v * 0.32, { type: 'sawtooth', a: 0.06, hold: 1, det: x, lp: [900, 2400, 0.15] }); }); },
    synth: function (o, t, m, d, v) { [-14, 13].forEach(function (x) { note(o, t, hz(m), d, v * 0.38, { type: 'sawtooth', det: x, lp: [4200, 500] }); }); note(o, t, hz(m - 12), d, v * 0.25, { type: 'square', lp: [1200, 300] }); },
    chip: function (o, t, m, d, v) { note(o, t, hz(m), d, v * 0.4, { type: 'square', lp: [5000, 700] }); note(o, t, hz(m + 12), d * 0.6, v * 0.15, { type: 'square' }); },
    organ: function (o, t, m, d, v) { [0, 12, 19, 24].forEach(function (x, i) { note(o, t, hz(m + x), d, v * [0.4, 0.26, 0.14, 0.12][i], { a: 0.01, hold: 1, vib: [6.5, 0.004] }); }); },
    squeeze: function (o, t, m, d, v) { [-10, 10].forEach(function (x) { note(o, t, hz(m), d, v * 0.25, { type: 'square', a: 0.02, hold: 1, det: x, lp: [1500, 2600, 0.05] }); note(o, t, hz(m + 12), d, v * 0.13, { type: 'sawtooth', a: 0.02, hold: 1, det: x }); }); }, // accordion
    flute: function (o, t, m, d, v) { note(o, t, hz(m), d, v * 0.7, { type: 'triangle', a: 0.03, hold: 1, vib: [5.5, 0.008] }); noise(o, t, Math.min(d, 0.12), v * 0.12, 'bandpass', hz(m) * 2, 0, { q: 3 }); },
    fife: function (o, t, m, d, v) { note(o, t, hz(m), d, v * 0.5, { type: 'triangle', a: 0.012, hold: 1, vib: [6, 0.006] }); note(o, t, hz(m + 12), d, v * 0.12, { a: 0.012, hold: 1 }); },
    twang: function (o, t, m, d, v) { note(o, t, hz(m) * 0.97, Math.max(d, 0.5), v * 0.55, { type: 'sawtooth', to: hz(m), lp: [3800, 350, 0.4] }); note(o, t, hz(m), Math.max(d, 0.5), v * 0.35, { type: 'triangle' }); }, // western guitar
    banjo: function (o, t, m, d, v) { note(o, t, hz(m), 0.32, v * 0.5, { type: 'sawtooth', lp: [6000, 900, 0.15] }); note(o, t, hz(m) * 2.01, 0.12, v * 0.25, { type: 'square' }); },
    rock: function (o, t, m, d, v) { // an electric guitar through a loud amp
      var c = o.context, w = c.createWaveShaper(), q = c.createBiquadFilter(), g = c.createGain(), k = new Float32Array(257);
      times(257, function (i, p) { k[i] = Math.tanh((p * 2 - 1) * 6); }); w.curve = k; q.frequency.value = 2900; g.gain.value = v * 0.38; w.connect(q); q.connect(g); g.connect(o);
      [0, 7].forEach(function (x) { note(w, t, hz(m + x), Math.max(d, 0.18), 0.3, { type: 'sawtooth', hold: 1, det: x }); });
    },
    steel: function (o, t, m, d, v) { note(o, t, hz(m), 0.55, v * 0.7); note(o, t, hz(m) * 2.005, 0.4, v * 0.35); note(o, t, hz(m) * 3.01, 0.14, v * 0.2); note(o, t, hz(m) * 1.02, 0.05, v * 0.3, { type: 'triangle' }); }, // steel drum
    mallet: function (o, t, m, d, v) { note(o, t, hz(m), 0.4, v * 0.8); note(o, t, hz(m) * 4, 0.07, v * 0.35); },
    chime: function (o, t, m, d, v) { note(o, t, hz(m), 1.1, v * 0.5); note(o, t, hz(m) * 2.76, 0.6, v * 0.18); note(o, t, hz(m) * 5.4, 0.25, v * 0.09); },
    keys: function (o, t, m, d, v) { note(o, t, hz(m), d, v * 0.6, { type: 'triangle', a: 0.006 }); note(o, t, hz(m) * 2, d * 0.5, v * 0.15); note(o, t, hz(m) * 7, 0.05, v * 0.06); }, // electric piano
    bass: function (o, t, m, d, v) { note(o, t, hz(m), d, v * 0.7, { type: 'triangle', hold: 1 }); note(o, t, hz(m), d, v * 0.35, { type: 'sawtooth', lp: [900, 180] }); },
    sub: function (o, t, m, d, v) { note(o, t, hz(m) * 1.5, Math.max(d, 0.35), v, { to: hz(m) }); note(o, t, hz(m + 12), 0.2, v * 0.3, { type: 'triangle' }); }
  };

  /* ---------------- drums and noises ---------------- */
  function kick(o, t, v) { note(o, t, 130, 0.22, v, { to: 42 }); noise(o, t, 0.015, v * 0.3, 'highpass', 2500); }
  function snare(o, t, v) { noise(o, t, 0.15, v * 0.7, 'highpass', 1500); note(o, t, 210, 0.1, v * 0.5, { type: 'triangle', to: 150 }); }
  function clap(o, t, v) { [0, 0.011, 0.024].forEach(function (d) { noise(o, t + d, d ? 0.13 : 0.02, v * 0.6, 'bandpass', 1500, 0, { q: 1.2 }); }); }
  function hat(o, t, v, open) { noise(o, t, open ? 0.2 : 0.045, v, 'highpass', 7500); }
  function tom(o, t, v, f) { note(o, t, f || 130, 0.3, v, { to: (f || 130) * 0.55 }); noise(o, t, 0.03, v * 0.25, 'bandpass', 900); }
  function crash(o, t, v) { noise(o, t, 1.1, v, 'highpass', 5000); noise(o, t, 0.5, v * 0.6, 'bandpass', 3300, 0, { q: 2 }); }
  function boom(o, t, v) { note(o, t, 115, 0.6, v, { to: 32 }); noise(o, t, 0.25, v * 0.6, 'lowpass', 700, 80); }
  function blast(o, t, v) { boom(o, t, v); noise(o, t, 0.9, v * 0.9, 'lowpass', 3200, 90); }
  function thunder(o, t, v) { noise(o, t, 0.09, v * 0.8, 'highpass', 2200); noise(o, t + 0.03, 1.1, v * 1.1, 'lowpass', 900, 60); }
  function step(o, t, v) { boom(o, t, v * 1.1); noise(o, t + 0.04, 0.35, v * 0.35, 'bandpass', 500, 180); }
  function hoof(o, t, v) { note(o, t, 95, 0.1, v, { to: 48 }); noise(o, t, 0.05, v * 0.5, 'bandpass', 700); }
  function clang(o, t, v, f) { f = f || 620; [1, 1.52, 2.43, 3.17, 4.6].forEach(function (r, i) { note(o, t, f * r, 0.7 - i * 0.1, v * 0.3 / (1 + i * 0.4), { type: i ? 'sine' : 'triangle' }); }); noise(o, t, 0.04, v * 0.6, 'highpass', 4000); }
  function bell(o, t, v, f) { [0.5, 1, 1.19, 1.5, 2, 2.74].forEach(function (r, i) { note(o, t, f * r, 1.5 - i * 0.18, v * [0.3, 0.35, 0.22, 0.14, 0.2, 0.1][i]); }); noise(o, t, 0.03, v * 0.3, 'bandpass', 2500); }
  function glass(o, t, v) { noise(o, t, 0.25, v * 0.6, 'highpass', 4500); times(9, function (i) { note(o, t + i * 0.028, 2300 + (i * 977) % 3100, 0.16, v * 0.13); }); }
  function slash(o, t, v, pan) { noise(o, t, 0.2, v, 'bandpass', 900, 6500, { q: 1.5, a: 0.05, pan: [-(pan || 0.6), pan || 0.6] }); }
  function whoosh(o, t, d, v, from, to, pan) { noise(o, t, d, v, 'bandpass', from, to, { q: 1.1, a: d * 0.65, pan: pan || [0, 0] }); }
  function sizzle(o, t, d, v) { noise(o, t, d, v, 'highpass', 5200, 3200, { a: 0.02 }); times(8, function (i) { noise(o, t + d * 0.09 * i + i % 3 * 0.013, 0.012, v * 1.2, 'highpass', 3000); }); }
  function rumble(o, t, d, v) { noise(o, t, d, v, 'lowpass', 90, 320, { a: d * 0.8 }); }

  /* ---------------- animals ---------------- */
  // A throat and a mouth: a buzzing voice whose pitch moves through p, shaped by up to three mouth resonances (form), with breath in it.
  // rough is [shakes a second, how deep], the rattle in a roar. wob is a vibrato, [speed, depth], for whinnies.
  function voice(o, t, d, v, x) {
    var c = o.context, throat = c.createGain(), out = c.createGain(), end = t + d, n = x.p.length - 1;
    throat.gain.value = 1; out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(v, t + d * (x.a || 0.12)); out.gain.setValueAtTime(v, t + d * 0.6); out.gain.linearRampToValueAtTime(0.0001, end); out.connect(o);
    function wave(type, f, to, g, bend) { // bend: follow the pitch line, f times as high
      var s = c.createOscillator(), a = c.createGain(); s.type = type; a.gain.value = g; s.connect(a); a.connect(to); s.start(t); s.stop(end + 0.05);
      if (bend) x.p.forEach(function (hz, i) { s.frequency[i ? 'exponentialRampToValueAtTime' : 'setValueAtTime'](hz * f, t + d * i / n); }); else s.frequency.value = f;
      return s;
    }
    var voices = [wave('sawtooth', 1, throat, 0.5, true), wave('sawtooth', 1.013, throat, 0.4, true)];
    if (x.wob) voices.forEach(function (s) { wave('sine', x.wob[0], s.frequency, x.p[1] * x.wob[1]); });
    if (x.rough) { throat.gain.value = 1 - x.rough[1] * 0.5; wave('sawtooth', x.rough[0], throat.gain, x.rough[1] * 0.5); wave('sine', x.rough[0] * 0.37, throat.gain, x.rough[1] * 0.25); }
    noise(throat, t, d * 1.6, x.breath || 0.3, 'lowpass', 5000);
    x.form.forEach(function (f, i) {
      var q = c.createBiquadFilter(), g = c.createGain(); q.type = 'bandpass'; q.Q.value = x.q || 3; g.gain.value = [2.4, 1.8, 1.1][i];
      // the mouth opens and closes again
      q.frequency.setValueAtTime(f * 0.65, t); q.frequency.linearRampToValueAtTime(f, t + d * 0.35); q.frequency.linearRampToValueAtTime(f * 0.7, end); throat.connect(q); q.connect(g); g.connect(out);
    });
  }
  // A bird's whistle: a clear tone sliding from one pitch to another, with an edge to it if it rasps
  function whistle(o, t, d, v, from, to, rasp) {
    note(o, t, from, d, v * 0.7, { type: 'triangle', to: to, a: d * 0.15, hold: 1, vib: rasp ? [55, rasp] : null });
    note(o, t, from * 2, d, v * 0.12, { to: to * 2, a: d * 0.15, hold: 1 });
    if (rasp) noise(o, t, d, v * 0.5, 'bandpass', from * 1.1, to * 1.1, { q: 5, a: d * 0.15 });
  }
  var ANIMALS = {
    tiger: function (o, t, d, v) { voice(o, t, d, v, { p: [95, 190, 165, 80], form: [520, 1150, 2500], rough: [31, 0.75], breath: 0.55 }); },
    lion: function (o, t, d, v) { voice(o, t, d, v, { p: [80, 150, 130, 62], form: [380, 850, 1900], rough: [24, 0.7], breath: 0.4 }); },
    bear: function (o, t, d, v) { voice(o, t, d, v, { p: [70, 118, 98, 60], form: [430, 980, 2100], rough: [19, 0.85], breath: 0.6 }); },
    panther: function (o, t, d, v) { voice(o, t, d, v, { p: [210, 470, 400, 170], form: [850, 1700, 3200], rough: [43, 0.7], breath: 0.6 }); },
    jaguar: function (o, t, d, v) { voice(o, t, d, v, { p: [105, 130, 75], form: [480, 1050, 2300], rough: [36, 0.8], breath: 0.8, a: 0.2 }); }, // its call is a row of rasping coughs, like a saw
    horse: function (o, t, d, v) { voice(o, t, d, v, { p: [620, 1150, 980, 760, 430], form: [1100, 2100, 3400], q: 1.6, wob: [13, 0.11], breath: 0.25, a: 0.08 }); noise(o, t + d, 0.22, v * 0.7, 'bandpass', 900, 350); },
    bull: function (o, t, d, v) { voice(o, t, d, v, { p: [105, 175, 185, 115], form: [420, 900, 2000], rough: [15, 0.3], breath: 0.25 }); },
    buffalo: function (o, t, d, v) { voice(o, t, d, v, { p: [85, 105, 62], form: [330, 760, 1600], rough: [27, 0.8], breath: 0.6 }); },
    ram: function (o, t, d, v) { voice(o, t, d, v, { p: [330, 370, 345, 300], form: [780, 1500, 2700], rough: [11, 0.9], q: 2.2, breath: 0.2, a: 0.06 }); },
    raven: function (o, t, d, v) { voice(o, t, d, v, { p: [390, 520, 430], form: [1250, 1900, 3000], rough: [72, 0.8], breath: 0.35, a: 0.1 }); },
    falcon: function (o, t, d, v) { times(Math.round(d / 0.1), function (i) { whistle(o, t + i * 0.1, 0.075, v, 2500, 2050, 0.09); }); }, // kak-kak-kak
    hawk: function (o, t, d, v) { whistle(o, t, d * 0.2, v, 2100, 3100, 0.05); whistle(o, t + d * 0.2, d * 0.8, v, 3100, 1750, 0.06); }, // the long falling scream
    eagle: function (o, t, d, v) { times(Math.round(d / 0.095), function (i, p) { whistle(o, t + i * 0.095, 0.08, v, 3300 - p * 700, 2500 - p * 500, 0.02); }); }, // really a quick, high chatter
    cardinal: function (o, t, d, v) { times(Math.round(d / 0.17), function (i) { whistle(o, t + i * 0.17, 0.14, v, 4300, 2000); }); },
    dolphin: function (o, t, d, v) { whistle(o, t, d * 0.45, v, 4200, 8800); whistle(o, t + d * 0.45, d * 0.35, v * 0.8, 8800, 5200); times(Math.round(d / 0.022), function (i) { noise(o, t + i * 0.022, 0.006, v * 0.9, 'bandpass', 5200, 0, { q: 2 }); }); }
  };
  function flaps(o, t, n, gap, v) { times(n, function (i) { noise(o, t + i * gap, gap * 0.9, v, 'bandpass', 700, 260, { a: gap * 0.3 }); }); }
  function wave(o, t, d, v) { noise(o, t, d, v, 'lowpass', 300, 2200, { a: d * 0.55 }); }
  function jet(o, t, d, v, pan) { noise(o, t, d, v, 'bandpass', 2600, 420, { a: d * 0.55, q: 0.8, pan: pan }); note(o, t, 900, d, v * 0.12, { type: 'sawtooth', to: 240, a: d * 0.5 }); }
  function sparkle(o, t, n, d, v) { times(n, function (i, p) { note(o, t + p * d, 1900 + (i * 733) % 2400, 0.22, v * 0.25); }); }
  function ping(o, t, v) { note(o, t, 1250, 0.45, v * 0.5); note(o, t + 0.13, 1250, 0.3, v * 0.14); }
  function gallop(o, from, to, gap, v) { for (var t = from, i = 0; t < to; t += gap * [1, 0.7, 1.3][i++ % 3]) hoof(o, t, v * (0.35 + 0.65 * (t - from) / (to - from))); }

  /* ---------------- the 32 teams ---------------- */
  // A tune leads up to the moment the logo lands, then its chord hits. key is the home note and chord is counted up from it.
  // riff: notes up from the key, spread evenly from "from" (0 the start, 1 the landing) to the landing; . is a rest. tag: a few more notes after it.
  // animal(o, at) is the team's animal, the loudest thing in it.
  // lead evens out how loud the animal is, or the other sounds where there is no animal, from team to team.
  // hit is played on every shake of the scene, so it stays on the beat if the scene changes. fx(o, at, land, hits, tune) adds what else is on screen; at(0.5) is halfway to the landing.
  var MAJ = [0, 4, 7, 12], MIN = [0, 3, 7, 12], SEV = [0, 4, 7, 10], FIVE = [0, 7, 12];
  var TEAMS = {
    ARI: { key: 62, chord: MAJ, inst: 'flute', lead: 1.1, from: 0.15, riff: '0 2 4 7 9 7 9 12', tag: '. 16 19', animal: function (o, at) { ANIMALS.cardinal(o, at(0.12), 0.52, 0.8); ANIMALS.cardinal(o, at(0.68), 0.34, 0.8); ANIMALS.cardinal(o, at(1) + 0.2, 0.52, 0.9); }, fx: function (o, at, L) { whoosh(o, at(0), L, 0.5, 250, 2600); flaps(o, at(0.3), 6, 0.08, 0.18); } },
    ATL: { key: 41, chord: MIN, inst: 'sub', lead: 1.15, from: 0, riff: '0 . 0 3 . 0 5 6', tag: '. 0 . 3', top: 'brass', animal: function (o, at) { ANIMALS.falcon(o, at(0.08), 0.4, 0.8); ANIMALS.falcon(o, at(0.55), 0.4, 0.9); ANIMALS.falcon(o, at(1) + 0.12, 0.6, 1); }, fx: function (o, at, L, hits, tune) { times(12, function (i) { hat(tune, at(i / 12), i % 3 ? 0.1 : 0.18); }); clap(tune, at(0.5), 0.5); whoosh(o, at(0.3), L * 0.7, 0.4, 400, 3000); } },
    BAL: { key: 48, chord: MIN, inst: 'organ', lead: 1.24, from: 0, riff: '0 . 3 7 6 3', tag: '. 6 7', animal: function (o, at) { ANIMALS.raven(o, at(0.1), 0.24, 1); ANIMALS.raven(o, at(0.45), 0.24, 1); ANIMALS.raven(o, at(1) + 0.08, 0.26, 1.2); ANIMALS.raven(o, at(1) + 0.4, 0.26, 1.1); }, fx: function (o, at) { flaps(o, at(1), 9, 0.075, 0.35); } },
    BUF: { key: 43, chord: MAJ, inst: 'low', lead: 1.21, from: 0.35, riff: '0 0 4 0 5 7', tag: '. 7 12', hit: hoof, animal: function (o, at) { ANIMALS.buffalo(o, at(0.2), 0.45, 1.2); ANIMALS.buffalo(o, at(0.62), 0.6, 1.6); ANIMALS.buffalo(o, at(1) + 0.2, 0.45, 1.2); }, fx: function (o, at, L) { rumble(o, at(0), L, 1.1); gallop(o, at(0.05), at(0.97), 0.075, 0.7); whoosh(o, at(0), L, 0.18, 700, 1500, [-0.8, 0.8]); } },
    CAR: { key: 45, chord: MIN, inst: 'synth', lead: 1.03, from: 0.1, riff: '0 0 3 0 5 3 6 7', tag: '. 10 12', animal: function (o, at) { ANIMALS.panther(o, at(0.03), 0.42, 1); ANIMALS.panther(o, at(0.48), 0.75, 1.3); }, fx: function (o, at, L, hits) { hits.slice(0, 2).forEach(function (h, i) { slash(o, h - 0.08, 1, i ? -0.7 : 0.7); }); } },
    CHI: { key: 38, chord: MIN, inst: 'low', lead: 1.18, from: 0, riff: '0 . . 1 . 0 3 6', tag: '. 3 0', hit: tom, animal: function (o, at) { ANIMALS.bear(o, at(0.02), 0.4, 0.8); ANIMALS.bear(o, at(0.34), 0.85, 1.8); ANIMALS.bear(o, at(1) + 0.1, 0.5, 1); }, fx: function (o, at) { [0.79, 0.86].forEach(function (p) { clang(o, at(p), 0.3, 300); noise(o, at(p), 0.05, 0.9, 'bandpass', 1300); }); } },
    CIN: { key: 45, chord: MIN, inst: 'mallet', lead: 1.02, from: 0.05, riff: '0 3 5 3 7 5 3 5 7 10', tag: '12 . 10 12', animal: function (o, at) { ANIMALS.tiger(o, at(0.08), 0.42, 0.7); ANIMALS.tiger(o, at(0.38), 1, 1.6); }, fx: function (o, at, L, hits, tune) { [0, 0.15, 0.3, 0.4, 0.5, 0.58, 0.65, 0.71].forEach(function (p, i) { tom(tune, at(p), 0.55, i % 2 ? 100 : 140); }); } },
    CLE: { key: 40, chord: FIVE, inst: 'rock', lead: 1.91, from: 0.2, riff: '0 . 0 3 . 0 5 3', tag: '. 3 0', fx: function (o, at) { whoosh(o, at(0.24), 0.8, 0.5, 300, 900); sizzle(o, at(0.3), 0.8, 0.22); clang(o, at(0.86), 0.7, 480); clang(o, at(1), 0.8, 640); sizzle(o, at(1), 0.7, 0.3); } },
    DAL: { key: 52, chord: MAJ, inst: 'twang', lead: 3.5, from: 0.05, riff: '0 4 7 9 7 4 0 . 0 4 7 9 12 9', tag: '. 9 12', hit: tom, fx: function (o, at) { [0.06, 0.17, 0.28, 0.38, 0.47].forEach(function (p) { whoosh(o, at(p), 0.22, 0.4, 500, 1900, [-0.7, 0.7]); }); gallop(o, at(0.03), at(0.44), 0.09, 0.45); whoosh(o, at(0.68), 0.6, 0.6, 400, 4200); sparkle(o, at(1), 7, 0.4, 0.5); } },
    DEN: { key: 45, chord: MIN, inst: 'strings', lead: 0.38, from: 0.4, riff: '0 3 7 10 12 15', tag: '. 14 12', hit: step, animal: function (o, at) { ANIMALS.horse(o, at(0), 0.55, 1); ANIMALS.horse(o, at(0.8), 0.85, 1.2); }, fx: function (o, at, L) { rumble(o, at(0.4), L * 0.6, 1.3); noise(o, at(0.78), 0.3, 0.6, 'bandpass', 1100, 300); } },
    DET: { key: 43, chord: MIN, inst: 'chip', lead: 0.83, from: 0, riff: '0 . 0 . 3 . 0 . 5 3 0 3 7 10', tag: '12 . 7 12', animal: function (o, at) { ANIMALS.lion(o, at(0.1), 0.4, 0.7); ANIMALS.lion(o, at(0.38), 1.15, 1.8); ANIMALS.lion(o, at(1) + 0.2, 0.3, 1); }, fx: function (o, at, L, hits, tune) { times(8, function (i) { kick(tune, at(i / 8), 0.5); hat(tune, at((i + 0.5) / 8), 0.16, true); }); } },
    GB: { key: 48, chord: MAJ, inst: 'squeeze', lead: 1.77, from: 0, riff: '0 7 4 7 0 7 4 7 9 7 4 2', tag: '. 7 12', fx: function (o, at, L, hits, tune) { [0, 2, 4, 6, 8, 10].forEach(function (i) { INST.bass(tune, at(i / 12), i % 4 ? 43 : 36, 0.12, 0.5); }); whoosh(o, at(0.1), 0.35, 0.4, 300, 1200); sizzle(o, at(0.345), 0.85, 0.5); } },
    HOU: { key: 57, chord: MAJ, inst: 'trumpet', lead: 0.76, from: 0.2, riff: '7 7 7 . 4 5 7 8', tag: '. 11 12', hit: step, animal: function (o, at) { ANIMALS.bull(o, at(0.03), 0.75, 1.3); ANIMALS.bull(o, at(0.68), 0.7, 1.5); }, fx: function (o, at) { glass(o, at(0.9), 1); glass(o, at(1), 0.5); } },
    IND: { key: 55, chord: MAJ, inst: 'banjo', lead: 0.42, from: 0, riff: '0 4 7 4 9 7 4 7 0 4 7 9 12 9 7 4', tag: '12 . 7 12', animal: function (o, at) { ANIMALS.horse(o, at(0.08), 0.75, 0.9); ANIMALS.horse(o, at(0.9), 0.75, 1.1); }, fx: function (o, at, L) { times(10, function (i) { var t = at((90 + i * 125) / 1580); hoof(o, t, 0.8); clang(o, t, 0.22 + i * 0.02, 900 + i % 3 * 130); }); clang(o, at(1), 0.7, 700); } },
    JAX: { key: 50, chord: MIN, inst: 'keys', lead: 1.39, from: 0, riff: '0 6 . 3 . 7 6 . 3', tag: '. 7 10', animal: function (o, at) { ANIMALS.jaguar(o, at(0.02), 0.17, 1); ANIMALS.jaguar(o, at(0.24), 0.17, 1.1); ANIMALS.jaguar(o, at(0.5), 0.45, 1.6); ANIMALS.jaguar(o, at(1) + 0.12, 0.17, 1.2); ANIMALS.jaguar(o, at(1) + 0.36, 0.17, 1.1); }, fx: function (o, at, L, hits, tune) { INST.strings(tune, at(0), 38, L * 0.5, 0.3); jet(o, at(0.5), L * 0.62, 0.7, [-1, 1]); gallop(o, at(0.55), at(1), 0.07, 0.5); } },
    KC: { key: 40, chord: MIN, inst: 'low', lead: 2.87, from: 0.2, riff: '0 0 . 3 0 . 5 6', tag: '. 7 12', hit: tom, fx: function (o, at, L) { [0, 0.45, 0.9].forEach(function (p, i) { noise(o, at(p * 0.6), L * 0.45, 0.55, 'bandpass', 260 + i * 120, 900 + i * 260, { q: 3, a: L * 0.25, pan: [i % 2 ? 0.8 : -0.8, i % 2 ? -0.8 : 0.8] }); }); [0.163, 0.405, 0.667].forEach(function (p) { thunder(o, at(p), 0.8); }); rumble(o, at(0.1), L * 0.9, 0.9); } },
    LA: { key: 50, chord: MAJ, inst: 'brass', lead: 0.76, from: 0.3, riff: '0 7 0 7', tag: '. 7 12', animal: function (o, at) { ANIMALS.ram(o, at(0), 0.42, 1.3); ANIMALS.ram(o, at(1) + 0.16, 0.6, 1.3); }, fx: function (o, at, L) { gallop(o, at(0), at(0.95), 0.05, 0.8); whoosh(o, at(0), L, 0.6, 300, 2600); clang(o, at(1) - 0.18, 0.8, 260); blast(o, at(1) - 0.2, 0.9); } },
    LAC: { key: 45, chord: FIVE, inst: 'rock', lead: 2.36, from: 0.25, riff: '0 3 5 0 3 6 5 7', tag: '. 10 12', fx: function (o, at, L) { [0.303, 0.569, 0.853].forEach(function (p, i) { thunder(o, at(p), 0.8 + i * 0.2); note(o, at(p), 2400, 0.12, 0.2, { type: 'sawtooth', to: 200, vib: [90, 0.3] }); }); noise(o, at(0), L, 0.12, 'highpass', 4000, 0, { a: L * 0.3 }); } },
    LV: { key: 50, chord: MIN, inst: 'strings', lead: 1.57, from: 0.05, riff: '0 0 0 3 2 0 7 6', tag: '. 6 7', fx: function (o, at, L, hits, tune) { hits.slice(0, 2).forEach(function (h, i) { slash(o, h - 0.16, 0.7); clang(o, h, 0.9, 1350 + i * 260); clang(o, h + 0.02, 0.5, 2100); }); [0, 0.5].forEach(function (p) { tom(tune, at(p), 0.6, 85); }); } },
    MIA: { key: 65, chord: MAJ, inst: 'steel', lead: 1.08, from: 0, riff: '0 . 4 7 . 9 7 . 4 5 . 7 9 . 11', tag: '12 . 16 12', soft: true, animal: function (o, at) { ANIMALS.dolphin(o, at(0.14), 0.4, 0.8); ANIMALS.dolphin(o, at(0.5), 0.45, 0.9); ANIMALS.dolphin(o, at(1) + 0.15, 0.5, 0.8); }, fx: function (o, at, L, hits, tune) { wave(o, at(0), L * 0.75, 0.4); wave(o, at(0.6), L * 0.7, 0.4); [0.17, 0.41, 0.6].forEach(function (p) { noise(o, at(p) + 0.1, 0.35, 0.25, 'bandpass', 2600, 700); }); [0, 0.2, 0.33, 0.53, 0.73, 0.86].forEach(function (p) { tom(tune, at(p), 0.35, 190); hat(tune, at(p + 0.07), 0.12); }); } },
    // Only the horn, one long note, and the chord it opens into
    MIN: { key: 43, chord: FIVE, inst: 'low', lead: 1.24, from: 0, riff: '', soft: true, fx: function (o, at, L, hits) { var t = hits[0] || at(0.5), d = at(1) - t + 0.75; [[43, 1], [43.12, 0.8], [50, 0.5], [55, 0.35]].forEach(function (n) { note(o, t, hz(n[0]) * 0.94, 0.12, n[1] * 0.2, { type: 'sawtooth', a: 0.08, to: hz(n[0]), hold: 1, lp: [250, 700] }); note(o, t + 0.12, hz(n[0]), d - 0.12, n[1] * 0.42, { type: 'sawtooth', a: 0.05, hold: 1, lp: [500, 1500, 0.3] }); }); whoosh(o, at(0), t - at(0) + 0.05, 0.3, 200, 700); } },
    NE: { key: 74, chord: MAJ, inst: 'fife', lead: 3.5, from: 0, riff: '0 4 7 4 0 4 7 9 7 4 5 7 9 11', tag: '12 . 7 12', fx: function (o, at, L, hits, tune) { times(24, function (i) { snare(tune, at(i / 24), i % 6 ? (i % 2 ? 0.13 : 0.22) : 0.45); }); [0.035, 0.27, 0.48, 0.69].forEach(function (p) { blast(o, at(p), 0.35); sparkle(o, at(p) + 0.05, 6, 0.3, 0.25); }); sizzle(o, at(0.77), 0.4, 0.25); } },
    NO: { key: 58, chord: SEV, inst: 'trumpet', lead: 3.5, from: 0.36, riff: '0 3 4 7 9 7 10 9', tag: '. 9 12', fx: function (o, at, L, hits, tune) { note(o, at(0.24), 380, 0.3, 0.16, { type: 'sawtooth', to: 620, a: 0.1, vib: [23, 0.05], lp: [1500, 2500] }); note(o, at(0.36), 420, 0.45, 0.16, { type: 'sawtooth', to: 300, a: 0.1, vib: [19, 0.06], lp: [2500, 1200] }); [0.36, 0.52, 0.68, 0.84].forEach(function (p, i) { INST.low(tune, at(p), i % 2 ? 41 : 34, 0.14, 0.6); snare(tune, at(p + 0.1), 0.35); }); } },
    NYG: { key: 36, chord: MAJ, inst: 'low', lead: 3.5, from: 0.06, riff: '0 . 4 . 7 . 5 .', tag: '. 7 12', hit: step, top: 'brass', fx: function (o, at, L, hits) { hits.forEach(function (h) { noise(o, h + 0.05, 0.3, 0.25, 'bandpass', 1500, 500); }); } },
    NYJ: { key: 52, chord: MIN, inst: 'synth', lead: 2.58, from: 0, riff: '0 7 10 12 7 10 12 15', tag: '. 14 19', fx: function (o, at, L) { [[0, -1], [0.18, 1], [0.32, -0.6]].forEach(function (p) { jet(o, at(p[0]), L * 0.62, 0.65, [0, p[1]]); }); blast(o, at(0.84), 0.9); jet(o, at(0.95), 0.7, 0.6, [-1, 1]); } },
    PHI: { key: 53, chord: MAJ, inst: 'brass', lead: 1.13, from: 0.6, riff: '0 4 7 9', tag: '. 9 12', animal: function (o, at) { ANIMALS.eagle(o, at(0.86), 0.5, 0.9); ANIMALS.eagle(o, at(1) + 0.42, 0.4, 0.9); }, fx: function (o, at) { [0.21, 0.387, 0.556].forEach(function (p, i) { bell(o, at(p), 0.9, 349 - i % 2 * 4); }); clang(o, at(0.84), 0.9, 330); noise(o, at(0.84), 0.25, 0.8, 'highpass', 2500); } },
    PIT: { key: 40, chord: FIVE, inst: 'rock', lead: 1.41, from: 0.25, riff: '0 0 5 0 6 5 3 5', tag: '. 3 0', fx: function (o, at, L, hits) { whoosh(o, at(0), 0.32, 0.6, 1500, 250); [hits[0], at(0.504), at(0.876)].forEach(function (t, i) { if (t) { clang(o, t, 0.4 + i * 0.3, 520); boom(o, t, 0.7); } }); sizzle(o, at(0.876), 0.7, 0.35); } },
    SEA: { key: 45, chord: MIN, inst: 'rock', lead: 0.88, from: 0.3, riff: '0 . 3 5 . 3 0 10', tag: '. 10 12', animal: function (o, at) { ANIMALS.hawk(o, at(0.44), 0.85, 1); ANIMALS.hawk(o, at(1) + 0.3, 0.5, 0.8); }, fx: function (o, at, L) { wave(o, at(0), L * 0.6, 0.6); noise(o, at(0.44), 0.5, 0.6, 'bandpass', 3000, 700); [0.09, 0.42].forEach(function (d) { flaps(o, at(1) + d, 1, 0.28, 0.6); }); } },
    SF: { key: 60, chord: MAJ, inst: 'chime', lead: 3.5, from: 0.05, riff: '0 2 4 7 9 12 14 16 19 21 24', tag: '. 28 31', soft: true, fx: function (o, at, L) { noise(o, at(0), L * 0.9, 0.25, 'bandpass', 900, 2600, { a: L * 0.4, pan: [-0.6, 0.6] }); times(10, function (i) { note(o, at(0.1 + i * 0.075), 3100 + (i * 577) % 1500, 0.05, 0.1, { type: 'triangle' }); }); sparkle(o, at(0.87), 14, 0.7, 0.5); } },
    TB: { key: 50, chord: MIN, inst: 'squeeze', lead: 1.56, from: 0, riff: '0 2 3 . 3 5 7 . 8 7 5 2', tag: '. 7 0', hit: tom, fx: function (o, at, L) { sizzle(o, at(0), L * 0.85, 0.22); [0.387, 0.528, 0.627].forEach(function (p) { blast(o, at(p), 0.7); }); blast(o, at(0.88), 1.2); blast(o, at(0.94), 0.7); } },
    TEN: { key: 52, chord: SEV, inst: 'twang', lead: 1.9, from: 0, riff: '0 3 4 7 10 7 4 3', tag: '. 10 12', hit: function (o, t, v) { note(o, t - 0.4 > o.context.currentTime ? t - 0.4 : t, 1500, 0.4, 0.12, { to: 260, a: 0.2 }); blast(o, t, v * 0.6); }, fx: function (o, at) { note(o, at(0.56), 1100, 0.52, 0.25, { type: 'triangle', to: 130, a: 0.3 }); blast(o, at(1), 0.9); } },
    WAS: { key: 53, chord: MAJ, inst: 'brass', lead: 2.24, from: 0.45, riff: '0 . 0 0 5 7 9 11', tag: '. 7 12', fx: function (o, at, L, hits, tune) { [0.1, 0.3, 0.4, 0.5].forEach(function (p) { ping(o, at(p), 0.6); }); times(12, function (i) { snare(tune, at(0.5 + i / 24), 0.08 + i * 0.025); }); [0.75, 0.81].forEach(function (p) { note(o, at(p), 1900, 0.06, 0.2, { type: 'square', hold: 1 }); }); glass(o, at(0.875), 1); } }
  };

  // How loud each part is. What is on screen leads and the tune stays under it, most of all where there is an animal to hear.
  var MIX = { tune: 0.5, tuneUnderAnimal: 0.36, fx: 1.05, fxUnderAnimal: 1.1, animal: 1.5 };
  // land: seconds until the logo lands, or 0 for only the landing. hits: when the scene shakes, in seconds.
  function team(o, t0, name, land, hits) {
    var T = TEAMS[name], inst = INST[T.inst], high = INST[T.top || T.inst], end = t0 + land, up = T.top ? T.key + 24 : T.key;
    function part(v) { var g = o.context.createGain(); g.gain.value = v; g.connect(o); return g; }
    var tune = part(T.animal ? MIX.tuneUnderAnimal : MIX.tune), fx = part(T.animal ? MIX.fxUnderAnimal : MIX.fx * (T.lead || 1));
    function at(p) { return t0 + p * land; }
    function line(text, from, gap, v, play) { text.split(' ').forEach(function (n, i) { if (n && n !== '.') play(tune, from + i * gap, T.key + +n, gap * 0.92, v); }); }
    if (land) {
      var gap = (1 - T.from) * land / T.riff.split(' ').length, last = -1;
      line(T.riff, at(T.from), gap, 0.5, inst);
      // hits that come right on top of each other, or right on the landing, would only be a blur
      hits = hits.slice().sort(function (a, b) { return a - b; }).filter(function (h) { if (h - last < 0.12) return false; last = h; return h < land - 0.1; }).map(function (h) { return t0 + h; });
      if (!T.soft) hits.forEach(function (h) { (T.hit || boom)(fx, h, 0.6); });
      T.fx(fx, at, land, hits, tune);
      if (T.animal) T.animal(part(MIX.animal * (T.lead || 1)), at);
    }
    if (!T.soft) { kick(tune, end, 0.8); boom(fx, end, 0.6); crash(tune, end, 0.28); } else crash(tune, end, 0.1);
    T.chord.forEach(function (n) { high(tune, end, up + n, 0.62, 0.42); });
    INST.bass(tune, end, 36 + T.key % 12, 0.7, 0.55);
    if (T.tag) line(T.tag, end, 0.15, 0.4, T.top ? function (o, t, m, d, v) { high(o, t, m + 24, d, v); } : inst);
  }

  /* ---------------- the background music ---------------- */
  // Each song is [how many bars, a function that plays one of them]. It is recorded in memory once and looped, which costs almost nothing while animations run.
  var S = 60 / 100 / 4, BAR = 16 * S; // one sixteenth note at 100 beats a minute
  var CHORDS = { D: [50, 53, 57, 60], B: [46, 53, 57, 62], F: [53, 57, 60, 64], C: [48, 55, 58, 64], G: [43, 53, 58, 62], A: [45, 55, 61, 64] };
  var TUNE = [[[0, 69, 3], [3, 67, 1], [4, 65, 4], [10, 62, 2], [12, 65, 4]], [[0, 62, 3], [4, 65, 2], [6, 67, 2], [8, 70, 6]], [[0, 69, 3], [3, 72, 3], [6, 69, 2], [8, 67, 2], [10, 65, 5]], [[0, 64, 3], [3, 67, 3], [6, 64, 2], [8, 60, 3], [12, 64, 2], [14, 67, 2]]];
  var SONGS = {
    // sixteen bars: a groove, the tune over it, a quieter middle with a marching snare, and the tune again with harmony
    main: [16, function (o, bar) {
      var name = 'DBFCDBFCGDGADBFC'[bar], ch = CHORDS[name], part = bar >> 2, root = ch[0] > 47 ? ch[0] - 12 : ch[0];
      function at(s) { return s * S + (s % 2 ? 0.022 : 0); } // a little swing
      if (part !== 2) [0, 7, 10].forEach(function (s) { kick(o, at(s), 0.5); }); else [0, 8].forEach(function (s) { kick(o, at(s), 0.35); });
      if (part !== 2) [4, 12].forEach(function (s) { clap(o, at(s), 0.42); snare(o, at(s), 0.16); });
      else [4, 6, 7, 10, 12, 13, 14, 15].forEach(function (s) { snare(o, at(s), s % 4 ? 0.1 : 0.2); });
      times(8, function (i) { hat(o, at(i * 2), i % 2 ? 0.09 : 0.055, part !== 2 && i === 7); }); [3, 11].forEach(function (s) { hat(o, at(s), 0.04); });
      [[0, 0, 3], [3, 0, 1], [6, 12, 1.5], [8, 0, 2], [11, 7, 1], [14, 10, 1.5]].forEach(function (b) { INST.bass(o, at(b[0]), root + b[1] - (name === 'F' && b[1] === 10 ? 1 : 0), b[2] * S * 0.9, 0.5); });
      (part === 2 ? [0, 8] : [2, 5, 10]).forEach(function (s) { ch.slice(1).forEach(function (m) { INST.keys(o, at(s), m + 12, part === 2 ? 1 : 0.32, 0.17); }); });
      if (part === 2) [0, 3, 6, 9, 12].forEach(function (s, i) { INST.mallet(o, at(s), ch[1 + i % 3] + 24, 0.3, 0.14); });
      else ch.slice(1).forEach(function (m) { INST.strings(o, at(0), m, 15 * S, 0.035); });
      if (part % 2) TUNE[bar % 4].forEach(function (n) { INST.brass(o, at(n[0]), n[1], n[2] * S * 0.9, 0.24); if (part === 3) INST.chime(o, at(n[0]), n[1] + 12, 1, 0.08); });
      if (bar === 7 || bar === 15) [12, 13, 14, 15].forEach(function (s, i) { tom(o, at(s), 0.35, 190 - i * 28); });
    }],
    // eight bars under the results countdown: a heartbeat, a ticking hat and strings that keep climbing
    tense: [8, function (o, bar) {
      var ch = [[50, 57, 62], [50, 58, 62], [50, 58, 63], [49, 57, 64], [50, 57, 65], [50, 58, 65], [51, 58, 67], [49, 57, 67]][bar];
      function at(s) { return s * S; }
      times(8, function (i) { INST.bass(o, at(i * 2), ch[0] - 12, S * 1.3, i % 4 ? 0.28 : 0.45); });
      [0, 2.5, 8, 10.5].forEach(function (s, i) { note(o, at(s), 70, 0.2, i % 2 ? 0.4 : 0.6, { to: 40 }); });
      times(16, function (i) { hat(o, at(i), i % 4 ? 0.03 : 0.08); });
      ch.forEach(function (m) { INST.strings(o, at(0), m, 15.5 * S, 0.1); });
      [0, 3, 6, 10].forEach(function (s, i) { INST.mallet(o, at(s), ch[i % 3] + 12, 0.3, 0.16); });
      if (bar === 7) times(8, function (i) { snare(o, at(8 + i), 0.05 + i * 0.03); });
    }]
  };

  /* ---------------- the short sounds ---------------- */
  var STEPS = [62, 65, 67, 69, 72, 74, 77, 79, 81]; // all in D minor, like both songs
  var SOUNDS = {
    tick: function (o, t) { note(o, t, 1500, 0.04, 0.6, { type: 'square', to: 800 }); }, // teams and grades flipping past
    pick: function (o, t) { [62, 69, 74].forEach(function (m, i) { INST.keys(o, t + i * 0.07, m, 0.5, 0.8); }); kick(o, t, 0.6); },
    place: function (o, t) { boom(o, t, 0.8); [50, 57].forEach(function (m) { INST.low(o, t, m, 0.4, 0.35); }); },
    row: function (o, t, n) { INST.mallet(o, t, STEPS[n % 9], 0.3, 1); },
    grade: function (o, t, g) { // rises for a good grade, sinks for a bad one
      var good = 'SAB'.indexOf(g) >= 0, list = g === 'S' ? [65, 69, 72, 77, 81, 84] : good ? [65, 69, 72, 77] : g === 'C' ? [62, 65, 67] : [58, 57, 55, 50];
      list.forEach(function (m, i) { INST[good ? 'brass' : g === 'C' ? 'keys' : 'low'](o, t + i * 0.09, m, i === list.length - 1 ? 0.5 : 0.09, 0.8); });
      kick(o, t, 0.6); if (g === 'S') { crash(o, t + 0.45, 0.25); sparkle(o, t + 0.5, 12, 0.8, 0.5); }
    },
    win: function (o, t) { // the winner's fanfare
      times(10, function (i) { snare(o, t + i * 0.05, 0.08 + i * 0.03); });
      [[0.5, 65, 0.14], [0.65, 65, 0.14], [0.8, 69, 0.14], [0.95, 72, 0.28], [1.25, 69, 0.14], [1.4, 72, 0.14], [1.55, 77, 1.3]].forEach(function (n) { [0, -12].forEach(function (d, i) { INST[i ? 'low' : 'trumpet'](o, t + n[0], n[1] + d, n[2], 0.42 - i * 0.08); }); });
      [0.5, 0.95, 1.55].forEach(function (d) { kick(o, t + d, 0.7); crash(o, t + d, 0.18); });
      [65, 69, 72, 81].forEach(function (m) { INST.brass(o, t + 1.55, m, 1.3, 0.28); }); boom(o, t + 1.55, 0.7); sparkle(o, t + 1.6, 16, 1.2, 0.4);
    }
  };

  /* ---------------- playing it ---------------- */
  // A room for the sound: what goes in comes out dry, plus a short echo
  function room(c, out) {
    var i = c.createGain(), v = c.createConvolver(), w = c.createGain(), n = Math.floor(c.sampleRate * 0.9), b = c.createBuffer(2, n, c.sampleRate);
    times(2, function (ch) { var d = b.getChannelData(ch); for (var k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / n, 3); });
    v.buffer = b; w.gain.value = 0.22; i.connect(out); i.connect(v); v.connect(w); w.connect(out); return i;
  }
  // Records one round of a song, a bar at a time, because one long recording takes phones many times longer.
  // Each bar rings on into the next, and the last one into the first, so the loop has no seam.
  function record(song) {
    var rate = 32000, bar = BAR * rate, len = song[0] * bar, Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, out;
    function next(n) {
      if (n === song[0]) return out;
      var c = new Off(2, bar + rate * 1.5, rate); song[1](room(c, c.destination), n);
      return c.startRendering().then(function (b) {
        out = out || c.createBuffer(2, len, rate);
        times(2, function (ch) { var a = b.getChannelData(ch), d = out.getChannelData(ch); for (var i = 0; i < a.length; i++) d[(n * bar + i) % len] += a[i]; });
        return next(n + 1);
      });
    }
    return Promise.resolve(next(0));
  }

  var KEY = 'rnd-muted', AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext), muted = false, LOUD = 0.42;
  var ctx, fx, bed, tapes = {}, want = 'main', loop, scene, lastSmall = 0, taping = false, heard = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  // The songs are recorded as the page opens, so the first tap doesn't have to wait for them.
  function tape() {
    if (taping) return; taping = true;
    Object.keys(SONGS).reduce(function (before, name) { return before.then(function () { return record(SONGS[name]); }).then(function (b) { tapes[name] = b; if (ctx && name === want) spinUp(); }); }, Promise.resolve()).catch(function (e) { console.error(e); });
  }
  // On an iPhone, sound made by code follows the silent switch unless the page says it plays music. That also pauses
  // music from other apps, so it is given back whenever the game is muted or out of sight.
  function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} }
  // Browsers allow sound only after a tap, click or key press, so the first one starts it.
  function wake() {
    heard = api.on(); if (!AC || muted || document.hidden) return;
    session('playback');
    if (!ctx) {
      ctx = new AC();
      var lim = ctx.createDynamicsCompressor(), end = ctx.createGain(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.15; lim.connect(end); end.gain.value = 0.48; end.connect(ctx.destination); // keeps the loudest hits from crackling
      fx = room(ctx, lim); fx.gain.value = 0.6; bed = ctx.createGain(); bed.gain.value = LOUD; bed.connect(lim);
      ctx.onstatechange = function () { api.onchange(); };
      tape(); if (tapes[want]) spinUp();
    }
    if (ctx.state !== 'running') ctx.resume().catch(function () {}); // refused: the next tap tries again
  }
  function fade(g, to, s) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(to, ctx.currentTime, s / 3); }
  function spinUp() { // starts the song that is wanted and lets go of the one that was on
    if (loop) { fade(loop.g, 0, 0.5); loop.s.stop(ctx.currentTime + 1); }
    var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = tapes[want]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(bed); s.start(); loop = { s: s, g: g }; fade(g, 1, 0.6);
  }
  function song(name) { if (want === name) return; want = name; if (tapes[name]) spinUp(); }
  function quiet() { return !ctx || muted || document.hidden; }
  function stop() { if (!scene) return; var g = scene; scene = null; fade(g, 0, 0.15); fade(bed, LOUD, 1.2); setTimeout(function () { g.disconnect(); }, 600); }
  if (AC) {
    ['click', 'keydown'].forEach(function (e) { document.addEventListener(e, wake, true); });
    // iPhones send no click for a tap on an empty part of the page. On a button the click still follows, so that one is left to it.
    document.addEventListener('touchend', function (e) { if (!e.target.closest('button,a,input')) wake(); }, true);
    document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) { ctx.suspend(); session('auto'); } else wake(); });
    window.addEventListener('load', function () { if (!muted) tape(); });
  }
  var api = {
    TEAMS: TEAMS, MIX: MIX, INST: INST, SONGS: SONGS, SOUNDS: SOUNDS, record: record, room: room, score: team,
    supported: !!AC,
    // True only while sound can really be heard, so before the first tap it is off. onchange runs when that may have changed.
    on: function () { return !muted && !!ctx && ctx.state === 'running'; }, onchange: function () {},
    // For the speaker button and M. Every tap wakes the sound first, so this goes by what was heard before the tap: silence means turn it on.
    toggle: function () { api.mute(heard); },
    mute: function (on) { muted = on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (on) { if (ctx) { stop(); ctx.suspend(); session('auto'); } } else wake(); api.onchange(); },
    song: song,
    // A team's music, with the background turned down until stop(). land and hits are in milliseconds.
    team: function (name, land, hits) { stop(); if (quiet()) return; scene = ctx.createGain(); scene.connect(fx); fade(bed, LOUD * 0.04, 0.15); team(scene, ctx.currentTime + 0.01, name, land / 1000, hits.map(function (h) { return h / 1000; })); },
    stop: stop,
    play: function (name, x) {
      if (quiet()) return; var now = performance.now();
      if (name === 'tick' || name === 'row') { if (now - lastSmall < 35) return; lastSmall = now; } // tapping past the results runs many steps at once
      var t = ctx.currentTime + 0.005, over = { grade: 0.8, win: 2.6 }[name];
      if (over) { fade(bed, LOUD * 0.25, 0.1); bed.gain.setTargetAtTime(LOUD, t + over, 0.4); }
      SOUNDS[name](fx, t, x);
    }
  };
  return api;
})();
if (typeof module !== 'undefined') module.exports = globalThis.FNG_MUSIC;
