/* All the game's music and sound. The browser plays it from the notes below, and the tunes were written for this
   game. Only the animals, the Giants stomp and the Titans fist are recordings (animals.js). Times are in seconds, notes are piano key numbers (60 is middle C). */
(typeof window !== 'undefined' ? window : globalThis).FNG_MUSIC = (function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis;
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function times(n, fn) { for (var i = 0; i < n; i++) fn(i, n > 1 ? i / (n - 1) : 0); }

  /* ---------------- building blocks: o is where the sound goes, t when, v how loud ---------------- */
  // o.over is when the last sound sent there can no longer be heard: one that fades out is as good as gone halfway.
  function heardTo(o, t) { o.over = Math.max(o.over || 0, t); }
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
    g.connect(o); s.start(t); s.stop(end + 0.1); heardTo(o, x.hold ? end + 0.05 : t + a + d / 2);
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
    s.start(t, Math.random()); s.stop(end + 0.05); heardTo(o, t + a + (d - a) / 2);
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
    // the background song's own four: soft and round, so they can loop for an hour without wearing on you
    epiano: function (o, t, m, d, v) { [-4, 4].forEach(function (x) { note(o, t, hz(m), d, v * 0.42, { a: 0.008, det: x }); }); note(o, t, hz(m) * 2, d * 0.6, v * 0.16, { a: 0.006 }); note(o, t, hz(m) * 4, 0.18, v * 0.08); },
    lead: function (o, t, m, d, v) { d = Math.max(d, 0.3) + 0.25; [-5, 5].forEach(function (x) { note(o, t, hz(m), d, v * 0.42, { type: 'triangle', a: 0.012, det: x, lp: [3400, 1100] }); }); note(o, t, hz(m) * 2, d * 0.4, v * 0.12, { a: 0.008 }); },
    pad: function (o, t, m, d, v) { [-8, 8].forEach(function (x) { note(o, t, hz(m), d, v * 0.5, { type: 'triangle', a: 0.5, hold: 1, det: x, lp: [500, 1100, 1.2] }); }); },
    round: function (o, t, m, d, v) { note(o, t, hz(m), d, v * 0.8, { a: 0.008, hold: 1 }); note(o, t, hz(m + 12), d, v * 0.22, { type: 'triangle', a: 0.008, lp: [900, 300] }); }, // the octave above lets a phone speaker carry it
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
  // Real recordings (animals.js), except the cardinal, which is whistled here. They are unpacked as the page opens.
  var clips = {};
  function load(c) {
    return Promise.all(Object.keys(window.FNG_ANIMALS || {}).map(function (n) {
      var b = Uint8Array.from(atob(window.FNG_ANIMALS[n]), function (x) { return x.charCodeAt(0); });
      return c.decodeAudioData(b.buffer).then(function (d) { clips[n] = d; });
    })).catch(function (e) { console.error(e); });
  }
  function clip(o, name, t, over) { // over: how far in it has faded away
    if (!clips[name]) return;
    var s = o.context.createBufferSource(); s.buffer = clips[name]; s.connect(o); heardTo(o, t + s.buffer.duration * (over || 1)); s.start(Math.max(0, t - 0.03)); // an mp3 opens with a sliver of silence
  }
  function piece(o, name, t, from, d) { // only d seconds of a recording, from where it says
    if (!clips[name]) return;
    var s = o.context.createBufferSource(), g = o.context.createGain(); s.buffer = clips[name]; s.connect(g); g.connect(o); heardTo(o, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.setValueAtTime(1, t + d - 0.1); g.gain.linearRampToValueAtTime(0, t + d); s.start(t, from, d);
  }
  function stomp(o, t) { clip(o, 'stomp', t, 0.6); note(o, t, 80, 0.5, 0.35, { to: 30 }); }
  function animal(o, name, t) {
    if (name === 'cardinal') return times(4, function (i) { note(o, t + i * 0.17, 4300, 0.14, 0.42, { type: 'triangle', to: 2000, a: 0.02, hold: 1 }); note(o, t + i * 0.17, 8600, 0.14, 0.07, { to: 4000, a: 0.02, hold: 1 }); });
    clip(o, name, t);
  }
  function flaps(o, t, n, gap, v) { times(n, function (i) { noise(o, t + i * gap, gap * 0.9, v, 'bandpass', 700, 260, { a: gap * 0.3 }); }); }
  function wave(o, t, d, v) { noise(o, t, d, v, 'lowpass', 300, 2200, { a: d * 0.55 }); }
  function jet(o, t, d, v, pan) { noise(o, t, d, v, 'bandpass', 2600, 420, { a: d * 0.55, q: 0.8, pan: pan }); note(o, t, 900, d, v * 0.12, { type: 'sawtooth', to: 240, a: d * 0.5 }); }
  function sparkle(o, t, n, d, v) { times(n, function (i, p) { note(o, t + p * d, 1900 + (i * 733) % 2400, 0.22, v * 0.25); }); }
  function ping(o, t, v) { note(o, t, 1250, 0.45, v * 0.5); note(o, t + 0.13, 1250, 0.3, v * 0.14); }
  function gallop(o, from, to, gap, v) { for (var t = from, i = 0; t < to; t += gap * [1, 0.7, 1.3][i++ % 3]) hoof(o, t, v * (0.35 + 0.65 * (t - from) / (to - from))); }

  /* ---------------- the 32 teams ---------------- */
  // key is the home note, chord is counted up from it, and tag is a few more notes after the chord, . being a rest.
  // lead evens out how loud the sounds are from team to team, where there is no animal.
  // hit is played on every shake of the scene, so it stays on the beat if the scene changes. fx(o, at, land, hits, tune) adds what else is on screen; at(0.5) is halfway to the landing.
  var MAJ = [0, 4, 7, 12], MIN = [0, 3, 7, 12], SEV = [0, 4, 7, 10], FIVE = [0, 7, 12];
  var TEAMS = {
    ARI: { key: 62, chord: MAJ, inst: 'flute', tag: '. 16 19', animal: ['cardinal', 0.2], fx: function (o, at) { function T(ms) { return at(ms / 1560); } whoosh(o, T(0), 1, 0.5, 250, 2600); flaps(o, T(200), 10, 0.07, 0.25); whoosh(o, T(1030), 0.5, 0.6, 2400, 500); } },
    ATL: { key: 41, chord: MIN, inst: 'sub', tag: '. 0 . 3', top: 'brass', animal: ['falcon', 0.04], fx: function (o, at) { function T(ms) { return at(ms / 1500); } [110, 290, 470].forEach(function (t, i) { whoosh(o, T(t - 80), 0.28, 0.6, 500, 2600, i === 1 ? [0.8, -0.8] : [-0.8, 0.8]); slash(o, T(t + 40), 0.9, i === 1 ? -0.7 : 0.7); }); boom(o, T(900), 1); noise(o, T(900), 0.25, 0.6, 'bandpass', 900, 250); flaps(o, T(980), 5, 0.1, 0.55); whoosh(o, T(980), 0.5, 0.5, 400, 1800); } },
    BAL: { key: 48, chord: MIN, inst: 'organ', tag: '. 6 7', animal: ['raven', 0.26], hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1980); } flaps(o, T(50), 3, 0.15, 0.7); note(o, T(500), 58, 0.7, 0.35, { type: 'sawtooth', to: 49, a: 0.03, lp: [900, 200] }); boom(o, T(505), 0.5); times(12, function (i) { flaps(o, T(650 + i * 48), 1, 0.1, 0.25 + i * 0.04); }); noise(o, T(650), 0.65, 0.45, 'bandpass', 500, 1500, { a: 0.5 }); boom(o, T(1340), 0.7); flaps(o, T(1350), 8, 0.05, 0.7); whoosh(o, T(1340), 0.6, 0.8, 1500, 350); } },
    BUF: { key: 43, chord: MAJ, inst: 'low', tag: '. 7 12', hit: hoof, animal: ['buffalo', 0.2], fx: function (o, at) { function T(ms) { return at(ms / 1980); } rumble(o, T(0), 1, 1.8); gallop(o, T(60), T(900), 0.07, 0.6); gallop(o, T(420), T(1900), 0.055, 1); noise(o, T(200), 1.2, 0.35, 'lowpass', 200, 500, { a: 0.7 }); [1000, 1170, 1340, 1510].forEach(function (t) { stomp(o, T(t)); }); whoosh(o, T(1300), 0.65, 0.7, 700, 250, [-0.5, 0.9]); } },
    CAR: { key: 45, chord: MIN, inst: 'synth', tag: '. 10 12', animal: ['panther', 0.41], hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 2000); } gallop(o, T(30), T(620), 0.085, 0.7); rumble(o, T(860), 0.5, 0.6); note(o, T(940), 55, 0.7, 0.35, { type: 'sawtooth', to: 110, a: 0.4, lp: [150, 1400] }); sparkle(o, T(1390), 10, 0.3, 0.35); boom(o, T(1480), 0.8); whoosh(o, T(1480), 0.5, 0.7, 300, 2200); } },
    CHI: { key: 40, chord: MIN, inst: 'low', tag: '. 7 3', animal: ['bear', 0.47], fx: function (o, at) { function T(ms) { return at(ms / 1740); } times(7, function (i) { whoosh(o, T(40 + i * 140), 0.28, 0.2 + i * 0.03, 1800, 400, i % 2 ? [0.2, 0.9] : [-0.2, -0.9]); }); [180, 290, 400].forEach(function (t) { step(o, T(t), 0.4); }); boom(o, T(750), 0.7); whoosh(o, T(1080), 0.25, 0.6, 300, 1200); boom(o, T(1310), 0.8); whoosh(o, T(1330), 0.4, 0.6, 1400, 300); } },
    CIN: { key: 45, chord: MIN, inst: 'mallet', tag: '12 . 10 12', hit: tom, animal: ['tiger', 0.6], fx: function (o, at, L) { times(12, function (i, p) { whoosh(o, at(0.06 + p * 0.5), 0.16, 0.35, 700, 3600, i % 2 ? [0.9, 0] : [-0.9, 0]); }); slash(o, at(0.79), 1, 0.9); slash(o, at(0.8), 1, -0.9); noise(o, at(0.79), 0.35, 0.6, 'bandpass', 1800, 500); } },
    CLE: { key: 40, chord: FIVE, inst: 'rock', lead: 1.91, tag: '. 3 0', hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1560); } note(o, T(40), 62, 0.9, 0.4, { type: 'sawtooth', to: 48, vib: [26, 0.25] }); [330, 530, 720, 950].forEach(function (t, i) { note(o, T(t - 40), 210, 0.16, 0.4, { type: 'sawtooth', to: 85, vib: [40, 0.3] }); boom(o, T(t), 0.6 + i * 0.13); noise(o, T(t), 0.1 + i * 0.04, 0.8, 'bandpass', 900, 250); times(3 + i * 2, function (j) { noise(o, T(t + 20 + j * 28), 0.025, 0.5, 'bandpass', 1800 - j * 120, 900); }); }); crash(o, T(955), 0.6); whoosh(o, T(960), 0.45, 0.7, 400, 2200); } },
    DAL: { key: 52, chord: MAJ, inst: 'twang', lead: 3.5, tag: '. 9 12', hit: tom, fx: function (o, at, L) { [0.06, 0.17, 0.28, 0.38, 0.47].forEach(function (p) { whoosh(o, at(p), L * 0.107, 0.4, 500, 1900, [-0.7, 0.7]); }); gallop(o, at(0.03), at(0.44), 0.09, 0.45); whoosh(o, at(0.665), L * 0.29, 0.6, 400, 4200); sparkle(o, at(1), 7, 0.4, 0.5); } },
    DEN: { key: 45, chord: MIN, inst: 'strings', tag: '. 14 12', hit: function () {}, animal: ['bronco', 0.53], fx: function (o, at) { function T(ms) { return at(ms / 1960); } noise(o, T(0), 0.6, 0.25, 'bandpass', 400, 900, { a: 0.3 }); rumble(o, T(300), 0.75, 1); [330, 520, 720].forEach(function (t, i) { stomp(o, T(t)); }); noise(o, T(980), 0.3, 0.45, 'bandpass', 900, 400); boom(o, T(1040), 0.8); whoosh(o, T(1340), 0.6, 0.7, 300, 2600); sparkle(o, T(1630), 10, 0.5, 0.35); } },
    DET: { key: 43, chord: MIN, inst: 'low', tag: '12 . 7 12', animal: ['lion', 0.47], fx: function (o, at) { function T(ms) { return at(ms / 1820); } times(8, function (i) { whoosh(o, T(110 + i * 78), 0.3, 0.16 + i * 0.04, 300 + i * 80, 900 + i * 150); }); rumble(o, T(860), 0.6, 0.9); whoosh(o, T(1130), 0.7, 0.75, 300, 2600); sparkle(o, T(1710), 10, 0.5, 0.35); } },
    GB: { key: 48, chord: MAJ, inst: 'squeeze', lead: 1.77, tag: '. 7 12', hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1780); } whoosh(o, T(30), 0.2, 0.5, 800, 3000); times(6, function (i) { noise(o, T(190 + i * 137), 0.13, 0.4, 'bandpass', 900 + i * 90, 1900 + i * 120, { a: 0.03 }); }); clang(o, T(1015), 0.2, 900); boom(o, T(1130), 0.8); noise(o, T(1130), 0.2, 0.6, 'bandpass', 900, 300); whoosh(o, T(1150), 0.5, 0.6, 400, 2000); } },
    HOU: { key: 57, chord: MAJ, inst: 'trumpet', tag: '. 11 12', hit: step, animal: ['bull', 0.1], fx: function (o, at) { function T(ms) { return at(ms / 1340); } gallop(o, T(40), T(620), 0.05, 1); rumble(o, T(150), 0.5, 0.9); boom(o, T(640), 0.9); times(3, function (i) { noise(o, T(630 + i * 90), 0.22, 0.8, 'bandpass', 1300, 4400); }); times(10, function (i) { noise(o, T(640 + i * 30), 0.025, 0.5, 'highpass', 2500, 0); }); whoosh(o, T(700), 0.45, 0.7, 500, 2400); } },
    IND: { key: 48, chord: MAJ, inst: 'low', tag: '. 7 12', hit: hoof, animal: ['colt', 0.3], fx: function (o, at) { function T(ms) { return at(ms / 1800); } gallop(o, T(60), T(1300), 0.07, 0.95); rumble(o, T(200), 1.2, 1.1); whoosh(o, T(1290), 0.45, 0.6, 1400, 300); } },
    JAX: { key: 50, chord: MIN, inst: 'keys', tag: '. 7 10', animal: ['jaguar', 0.26], fx: function (o, at) { function T(ms) { return at(ms / 1640); } gallop(o, T(20), T(370), 0.055, 0.75); whoosh(o, T(380), 0.48, 0.55, 1200, 300, [-0.7, 0.7]); rumble(o, T(520), 0.45, 0.6); stomp(o, T(860)); sparkle(o, T(990), 12, 0.5, 0.4); whoosh(o, T(980), 0.7, 0.6, 250, 2200); } },
    KC: { key: 40, chord: MIN, inst: 'low', lead: 2.87, tag: '. 7 12', hit: function () {}, fx: function (o, at, L) { function T(ms) { return at(ms / 2060); } [0, 0.3, 0.6].forEach(function (p, i) { noise(o, at(p * 0.6), L * 0.4, 0.55, 'bandpass', 260 + i * 120, 900 + i * 260, { q: 3, a: L * 0.2, pan: [i % 2 ? 0.8 : -0.8, i % 2 ? -0.8 : 0.8] }); }); rumble(o, T(150), 1.3, 1); whoosh(o, T(380), 0.2, 0.7, 500, 2200, [-0.2, 0.8]); whoosh(o, T(590), 0.23, 0.8, 500, 2400, [0.8, -0.8]); whoosh(o, T(900), 0.64, 0.8, 250, 2000, [-0.5, 0]); boom(o, T(1560), 0.7); [-0.9, 0.9].forEach(function (p) { whoosh(o, T(1570), 0.4, 0.6, 500, 2400, [0, p]); }); } },
    LA: { key: 50, chord: MAJ, inst: 'brass', tag: '. 7 12', animal: ['ram', 0.4], hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1560); } gallop(o, T(30), T(320), 0.045, 0.9); whoosh(o, T(40), 0.29, 0.6, 300, 2400); clang(o, T(330), 0.5, 300); boom(o, T(335), 0.6); gallop(o, T(600), T(750), 0.035, 1); whoosh(o, T(600), 0.16, 0.7, 300, 2800); clang(o, T(760), 0.8, 260); blast(o, T(760), 0.9); boom(o, T(765), 0.8); crash(o, T(880), 0.4); [-0.9, 0.9].forEach(function (p) { whoosh(o, T(890), 0.5, 0.5, 500, 2600, [0, p]); }); } },
    LAC: { key: 45, chord: FIVE, inst: 'rock', lead: 2.36, tag: '. 10 12', hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1760); } whoosh(o, T(20), 0.28, 0.5, 300, 1200); whoosh(o, T(560), 0.08, 0.7, 600, 3000); clang(o, T(640), 0.3, 320); boom(o, T(640), 0.7); note(o, T(645), 110, 0.7, 0.3, { type: 'sawtooth', to: 520, vib: [60, 0.2] }); times(24, function (i) { noise(o, T(645 + i * 27), 0.035, 0.3 + i * 0.37 % 1 * 0.35, 'highpass', 2600 + i * 0.61 % 1 * 2500, 0); }); [750, 880, 1010, 1140].forEach(function (t, i) { crash(o, T(t), 0.25 + i * 0.08); boom(o, T(t), 0.4 + i * 0.08); }); boom(o, T(1300), 0.8); whoosh(o, T(1300), 0.45, 0.7, 400, 3200); } },
    LV: { key: 50, chord: MIN, inst: 'strings', lead: 1.57, tag: '. 6 7', fx: function (o, at) { function T(ms) { return at(ms / 1600); } [170, 310, 440, 550, 660, 760, 860, 960, 1090].forEach(function (t, i) { var d = i % 2 ? -0.8 : 0.8; slash(o, T(t - 70), 0.6 + i * 0.04, d); noise(o, T(t), 0.13, 0.35, 'highpass', 2600, 1400); if (i % 2) clang(o, T(t), 0.22, 1700 + i * 90); }); flaps(o, T(1130), 4, 0.09, 0.45); whoosh(o, T(1100), 0.45, 0.6, 1600, 250); } },
    MIA: { key: 65, chord: MAJ, inst: 'steel', tag: '12 . 16 12', soft: true, animal: ['dolphin', 0.2], fx: function (o, at, L) { function T(ms) { return at(ms / 1700); } wave(o, at(0), L * 0.75, 0.4); [30, 150, 330, 430, 640, 740].forEach(function (t, i) { noise(o, T(t + 20), 0.3, 0.18 + i * 0.05, 'bandpass', 2600, 700); noise(o, T(t + 600), 0.3, 0.2 + i * 0.05, 'bandpass', 1800, 500); }); wave(o, T(900), 0.9, 0.7); } },
    // Only the horn, one long note, and the chord it opens into
    MIN: { key: 43, chord: FIVE, inst: 'low', lead: 1.24, soft: true, fx: function (o, at, L, hits) { var t = hits[0] || at(0.5), d = at(1) - t + 0.75; [[43, 1], [43.12, 0.8], [50, 0.5], [55, 0.35]].forEach(function (n) { note(o, t, hz(n[0]) * 0.94, 0.12, n[1] * 0.2, { type: 'sawtooth', a: 0.08, to: hz(n[0]), hold: 1, lp: [250, 700] }); note(o, t + 0.12, hz(n[0]), d - 0.12, n[1] * 0.42, { type: 'sawtooth', a: 0.05, hold: 1, lp: [500, 1500, 0.3] }); }); whoosh(o, at(0), t - at(0) + 0.05, 0.3, 200, 700); } },
    NE: { key: 74, chord: MAJ, inst: 'fife', lead: 3.2, tag: '12 . 7 12', fx: function (o, at) { function T(ms) { return at(ms / 1740); } times(8, function (i) { snare(o, T(60 + i * 72), i % 2 ? 0.2 : 0.38); }); [100, 295, 490].forEach(function (t) { step(o, T(t), 0.45); }); clang(o, T(660), 0.12, 1500); times(9, function (i) { blast(o, T(800 + i * 22), 0.22); }); noise(o, T(930), 0.85, 0.5, 'lowpass', 900, 250, { a: 0.3 }); } },
    NO: { key: 58, chord: SEV, inst: 'trumpet', lead: 1.9, tag: '. 9 12', hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1580); } [[58, 30, 0.17], [62, 245, 0.17], [63, 460, 0.17], [65, 675, 0.5]].forEach(function (n) { INST.trumpet(o, T(n[1]), n[0] + 12, n[2], 0.5); INST.trumpet(o, T(n[1]), n[0] + (n[0] === 65 ? 5 : 4), n[2], 0.3); INST.low(o, T(n[1]), n[0] - 24, n[2], 0.5); }); times(5, function (i) { kick(o, T(30 + i * 215), 0.8); snare(o, T(137 + i * 215), 0.3); snare(o, T(191 + i * 215), 0.2); }); whoosh(o, T(500), 0.14, 0.8, 500, 2600); noise(o, T(530), 0.06, 0.5, 'bandpass', 900, 0, { q: 1.5 }); whoosh(o, T(700), 0.4, 0.7, 300, 1500); whoosh(o, T(1130), 0.4, 0.9, 2800, 400); crash(o, T(1135), 0.35); } },
    NYG: { key: 36, chord: MAJ, inst: 'low', lead: 2.3, tag: '. 7 12', hit: function () {}, top: 'brass', fx: function (o, at) { function T(ms) { return at(ms / 1760); } [230, 500, 770].forEach(function (t) { stomp(o, T(t)); }); whoosh(o, T(880), 0.36, 0.8, 1400, 200); boom(o, T(1220), 0.9); times(4, function (i) { tom(o, T(1215 + i * 18), 0.5, 100 - i * 9); }); noise(o, T(1310), 0.35, 0.4, 'bandpass', 700, 300); whoosh(o, T(1310), 0.4, 0.5, 250, 1600); } },
    NYJ: { key: 52, chord: MIN, inst: 'synth', lead: 2.58, tag: '. 14 19', hit: function () {}, fx: function (o, at, L) { function T(ms) { return at(ms / 1480); } [[180, -1], [330, 1], [560, -0.6]].forEach(function (p) { jet(o, T(p[0]), L * 0.35, 0.6, [0, p[1]]); }); jet(o, T(620), L * 0.3, 0.7, [0, 0]); blast(o, T(960), 1); boom(o, T(965), 0.9); whoosh(o, T(980), 0.5, 0.6, 400, 2200); } },
    PHI: { key: 53, chord: MAJ, inst: 'brass', tag: '. 9 12', hit: function () {}, animal: ['eagle', 0.66], fx: function (o, at) { function T(ms) { return at(ms / 1640); } [330, 650, 970].forEach(function (t, i) { bell(o, T(t), 0.9, 349 - i % 2 * 4); }); clang(o, T(970), 0.8, 330); noise(o, T(1040), 0.3, 0.7, 'highpass', 2200); boom(o, T(1040), 0.7); flaps(o, T(1080), 5, 0.08, 0.5); } },
    PIT: { key: 40, chord: FIVE, inst: 'rock', lead: 1.41, tag: '. 3 0', hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1600); } [330, 640, 960].forEach(function (t, i) { whoosh(o, T(t - 110), 0.1, 0.5, 1500, 350); clang(o, T(t), 0.55 + i * 0.2, 520 - i * 40); boom(o, T(t), 0.6 + i * 0.15); sizzle(o, T(t + 20), 0.3, 0.25); }); whoosh(o, T(1010), 0.5, 0.6, 400, 2400); } },
    SEA: { key: 45, chord: MIN, inst: 'low', tag: '. 7 12', animal: ['hawk', 0.66], hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1760); } noise(o, T(20), 1.1, 0.5, 'bandpass', 600, 1300, { a: 0.6 }); [[300, 0.4], [660, 0.7], [1010, 1]].forEach(function (q) { boom(o, T(q[0]), q[1]); rumble(o, T(q[0]), 0.35, q[1] * 0.8); }); crash(o, T(1150), 0.5); whoosh(o, T(1160), 0.55, 0.8, 300, 2600); } },
    SF: { key: 60, chord: MAJ, inst: 'chime', lead: 2.6, tag: '. 28 31', soft: true, fx: function (o, at) { function T(ms) { return at(ms / 1760); } noise(o, T(0), 1.55, 0.8, 'bandpass', 240, 2200, { a: 0.8 }); times(12, function (i, t) { whoosh(o, T(60 + 1200 * t), 0.15, 0.25 + t * 0.35, 700, 2200, [i % 2 ? 0.2 : -0.2, i % 2 ? 1 : -1]); }); [260, 560, 860].forEach(function (t) { sparkle(o, T(t), 4, 0.2, 0.25); }); sparkle(o, T(1680), 10, 0.5, 0.4); } },
    TB: { key: 50, chord: MIN, inst: 'squeeze', lead: 1.56, tag: '. 7 0', hit: tom, fx: function (o, at) { function T(ms) { return at(ms / 1800); } wave(o, T(0), 0.8, 0.35); rumble(o, T(420), 0.8, 1); [520, 700, 850, 1000].forEach(function (t, i) { whoosh(o, T(t), 0.35, 0.4, 250 + i * 60, 900, [i % 2 ? 0.7 : -0.7, 0]); noise(o, T(t) + 0.25, 0.12, 0.45, 'lowpass', 900, 200); }); times(5, function (i) { noise(o, T(880 + i * 60), 0.05, 0.5, 'bandpass', 1300 - i * 120); }); boom(o, T(1200), 1); wave(o, T(1270), 0.7, 0.7); } },
    TEN: { key: 52, chord: SEV, inst: 'twang', lead: 2.2, tag: '. 10 12', hit: function () {}, fx: function (o, at) { function T(ms) { return at(ms / 1700); } piece(o, 'fist', T(30), 0.13, 0.8); piece(o, 'fist', T(640), 1, 0.45); piece(o, 'fist', T(740), 1.42, 0.98); } }, // one recording, played in three parts: rumble, fist and rock; the sword; the fire
    WAS: { key: 53, chord: MAJ, inst: 'brass', lead: 2.24, tag: '. 7 12', fx: function (o, at, L, hits) { [0.1, 0.3, 0.4, 0.5].forEach(function (p) { ping(o, at(p), 0.6); }); [0.75, 0.81].forEach(function (p) { note(o, at(p), 1900, 0.06, 0.2, { type: 'square', hold: 1 }); }); glass(o, at(0.875), 1); } }
  };

  // How loud each part is.
  var MIX = { tune: 0.5, fx: 1.05, animal: 2.2 };
  // land: seconds until the logo lands, or 0 for only the landing. hits: when the scene shakes, in seconds.
  // What is on screen sounds alone. The team's tune follows once that is quiet, but not before the logo lands. Returns when the tune starts.
  function team(o, t0, name, land, hits) {
    var T = TEAMS[name], inst = INST[T.inst], high = INST[T.top || T.inst], end = t0 + land, last = -1;
    // Chords written very low turn to mud, so those move up an octave. A distorted guitar only gets the home note (it adds the fifth itself): full chords through it are just noise.
    var home = T.top ? T.key + 24 : T.key, up = home < 50 && !T.soft ? home + 12 : home, chord = T.inst === 'rock' ? [0, 12] : T.chord;
    function part(v) { var g = o.context.createGain(); g.gain.value = v; g.connect(o); return g; }
    var tune = part(MIX.tune), fx = part(MIX.fx * (T.lead || 1)), call = part(MIX.animal);
    function at(p) { return t0 + p * land; }
    if (land) {
      // hits that come right on top of each other, or right on the landing, would only be a blur
      hits = hits.slice().sort(function (a, b) { return a - b; }).filter(function (h) { if (h - last < 0.12) return false; last = h; return h < land - 0.1; }).map(function (h) { return t0 + h; });
      if (!T.soft) hits.forEach(function (h) { (T.hit || boom)(fx, h, 0.6); });
      if (T.fx) T.fx(fx, at, land, hits);
      if (T.animal) animal(call, T.animal[0], at(T.animal[1]));
    }
    if (!T.soft) boom(fx, end, 0.6);
    var go = Math.max(end, fx.over || 0, call.over || 0);
    if (!T.soft) kick(tune, go, 0.8); crash(tune, go, T.soft ? 0.1 : 0.28);
    chord.forEach(function (n) { high(tune, go, up + n, 0.62, 0.42); });
    INST.bass(tune, go, 36 + T.key % 12, 0.7, 0.55);
    (T.tag || '').split(' ').forEach(function (n, i) { if (n && n !== '.') (T.top ? high : inst)(tune, go + i * 0.15, up + +n, 0.14, 0.4); });
    return go;
  }

  /* ---------------- the background music ---------------- */
  // Each song is [how many bars, a function that plays one of them, how long a bar lasts, how loud next to the others]. It is recorded in memory once and looped, which costs almost nothing while animations run.
  var S = 60 / 100 / 4, BAR = 16 * S; // one sixteenth note at 100 beats a minute
  // [bass note, then the chord]. The upper notes barely move from one chord to the next, and every bass note below comes from the chord.
  var CHORDS = { D: [38, 57, 60, 65], B: [34, 57, 62, 65], F: [41, 57, 60, 64], C: [36, 55, 60, 64], G: [43, 58, 62, 65], A: [45, 55, 61, 64] };
  // [sixteenth it starts on, note, how many sixteenths]. No note sits a half step from a note of the chord under it.
  var TUNE = {
    D: [[0, 69, 3], [3, 72, 3], [6, 69, 4], [10, 67, 2], [12, 65, 4]], B: [[2, 65, 2], [4, 67, 2], [6, 69, 8]],
    F: [[0, 72, 3], [3, 69, 3], [6, 67, 2], [8, 69, 2], [10, 72, 5]], C: [[0, 67, 6], [8, 64, 2], [10, 67, 2], [12, 62, 4]]
  };
  // the answer to it, the second time round
  var TUNE2 = {
    D: [[0, 74, 4], [4, 72, 2], [6, 69, 6], [12, 72, 3]], B: [[0, 74, 3], [3, 77, 3], [6, 74, 8]],
    F: [[0, 76, 4], [4, 72, 2], [6, 69, 4], [10, 67, 2], [12, 69, 4]], C: [[0, 67, 3], [3, 72, 3], [6, 74, 2], [8, 76, 6]]
  };
  function side(o, p) { var n = o.context.createStereoPanner(); n.pan.value = p; n.connect(o); return n; } // p: -1 is left, 1 is right
  var SONGS = {
    // sixteen bars, twice: a laid-back groove, the tune over it, a quieter middle, and the tune again with a bell on top
    groove: [32, function (o, bar) {
      var tune = bar > 15 ? TUNE2 : TUNE, left = side(o, -0.45), right = side(o, 0.45); bar %= 16;
      var name = 'DBFCDBFCGDGADBFC'[bar], ch = CHORDS[name], part = bar >> 2, calm = part === 2, up = ch.slice(1);
      function at(s) { return s * S + (s % 2 ? 0.02 : 0); } // a little swing
      (calm ? [0] : bar % 2 ? [0, 7, 10] : [0, 10]).forEach(function (s) { kick(o, at(s), 0.3); });
      if (!calm) [4, 12].forEach(function (s) { snare(o, at(s), 0.13); clap(o, at(s), 0.12); });
      times(8, function (i) { hat(right, at(i * 2), calm ? 0.026 : i % 2 ? 0.065 : 0.036); });
      (calm ? [[0, 0, 7], [8, 0, 7]] : [[0, 0, 5], [6, 12, 1.5], [8, 0, 2], [10, 0, 3], [14, 7, 1.5]]).forEach(function (b) { INST.round(o, at(b[0]), ch[0] + b[1], b[2] * S * 0.9, 0.23); });
      (calm ? [0] : [0, 6, 11]).forEach(function (s, k) { up.forEach(function (m, i) { INST.epiano(left, at(s) + i * 0.012, m, calm ? 2.2 : k ? 0.6 : 1, k ? 0.2 : 0.26); }); });
      up.forEach(function (m) { INST.pad(o, 0, m, 15.5 * S, 0.05); });
      if (calm) [2, 5, 8, 11, 14].forEach(function (s, i) { INST.epiano(right, at(s), up[[0, 1, 2, 1, 2][i]] + 12, 0.7, 0.22); });
      if (part % 2) tune[name].forEach(function (n) { INST.lead(o, at(n[0]), n[1], n[2] * S, 0.36); if (part === 3) INST.epiano(right, at(n[0]), n[1] + 12, 0.6, 0.11); });
      if (bar === 7 || bar === 15) [13, 14, 15].forEach(function (s, i) { tom(o, at(s), 0.14, 170 - i * 28); });
    }, BAR],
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
    }, BAR]
  };

  // The NBA's own theme: an arena organ over a bouncy bass at 120 beats a minute, in F major.
  // That shares its notes with D minor, so the short sounds below fit it too. Same rules for the notes as above.
  var HOOP_CHORDS = { F: [41, 57, 60, 65], B: [34, 58, 62, 65], D: [38, 57, 62, 65], C: [36, 55, 60, 64], G: [43, 58, 62, 67] };
  var HOOP_TUNE = {
    F: [[0, 72, 2], [2, 74, 2], [4, 77, 3], [8, 74, 2], [10, 72, 4]], D: [[0, 69, 2], [2, 72, 2], [4, 74, 3], [8, 72, 2], [10, 69, 4]],
    B: [[0, 74, 3], [3, 77, 3], [6, 74, 2], [8, 70, 2], [10, 74, 4]], C: [[0, 72, 2], [2, 76, 2], [4, 79, 4], [10, 76, 1], [11, 74, 1], [12, 72, 3]]
  };
  var HOOP_TUNE2 = {
    F: [[0, 77, 1], [2, 77, 1], [4, 74, 2], [6, 72, 4], [12, 69, 2], [14, 72, 2]], D: [[0, 74, 1], [2, 74, 1], [4, 72, 2], [6, 69, 4], [12, 65, 2], [14, 69, 2]],
    B: [[0, 70, 2], [2, 74, 2], [4, 77, 4], [10, 74, 1], [11, 77, 1], [12, 74, 3]], C: [[0, 79, 1], [2, 79, 1], [4, 76, 2], [6, 72, 4], [12, 74, 1], [13, 76, 1], [14, 79, 2]]
  };
  function dribble(o, t, v) { note(o, t, 165, 0.13, v, { to: 75 }); noise(o, t, 0.03, v * 0.35, 'bandpass', 800); }
  // sixteen bars, twice: the groove, the organ tune, a break with a ball being dribbled, and the tune again, fuller
  SONGS.organ = [32, function (o, bar) {
    var tune = bar > 15 ? HOOP_TUNE2 : HOOP_TUNE, left = side(o, -0.45), right = side(o, 0.45); bar %= 16;
    var name = 'FBFCFDBCDBGCFDBC'[bar], ch = HOOP_CHORDS[name], part = bar >> 2, calm = part === 2, up = ch.slice(1), s16 = 0.125;
    function at(s) { return s * s16 + (s % 2 ? 0.015 : 0); }
    if (calm) [0, 4, 8, 11, 12].forEach(function (s, i) { dribble(o, at(s), i === 3 ? 0.22 : 0.34); });
    else {
      (bar % 2 ? [0, 3, 10] : [0, 6, 10]).forEach(function (s) { kick(o, at(s), 0.32); });
      (bar % 2 ? [4, 12, 14] : [4, 12]).forEach(function (s) { clap(o, at(s), 0.2); snare(o, at(s), 0.08); });
    }
    times(8, function (i) { hat(right, at(i * 2), calm ? 0.024 : i % 2 ? 0.07 : 0.036); });
    (calm ? [[0, 0, 5], [6, 7, 1.5], [8, 0, 5]] : [[0, 0, 2], [3, 0, 1], [6, 12, 1.5], [8, 0, 2], [11, 7, 1], [14, 12, 1.5]]).forEach(function (b) { INST.round(o, at(b[0]), ch[0] + b[1], b[2] * s16 * 0.85, 0.24); });
    if (calm) {
      up.forEach(function (m) { INST.pad(o, 0, m, 15.5 * s16, 0.07); });
      [0, 3, 6, 8, 11, 14].forEach(function (s, i) { INST.mallet(right, at(s), up[i % 3] + 12, 0.4, 0.17); });
    } else [2, 5, 10, 13].forEach(function (s) { up.forEach(function (m) { INST.organ(left, at(s), m, 0.07, 0.13); }); });
    if (part % 2) tune[name].forEach(function (n) { INST.organ(o, at(n[0]), n[1], n[2] * s16 * 0.8, 0.24); if (part === 3) INST.lead(o, at(n[0]), n[1] - 12, n[2] * s16, 0.2); });
    if (bar === 3 || bar === 11) [67, 69, 72, 74, 76, 79, 81, 84].forEach(function (m, i) { INST.organ(o, at(8 + i), m, 0.09, 0.12 + i * 0.012); }); // the run up into the tune
    if (bar === 7 || bar === 15) [13, 14, 15].forEach(function (s, i) { tom(o, at(s), 0.16, 170 - i * 28); });
  }, 2];

  // Marching band: a drumline, a tuba and trumpets
  var BAND_TUNE = {
    F: [[0, 65, 3], [3, 69, 1], [4, 72, 4], [8, 77, 5], [14, 74, 2]], D: [[0, 74, 3], [3, 72, 1], [4, 69, 4], [8, 74, 5], [14, 72, 2]],
    B: [[0, 70, 3], [3, 74, 1], [4, 77, 4], [8, 74, 6]], C: [[0, 72, 3], [3, 74, 1], [4, 76, 4], [8, 79, 4], [12, 76, 3]]
  };
  SONGS.band = [16, function (o, bar) {
    var name = 'FBFCFDBCDDBCFDBC'[bar], ch = HOOP_CHORDS[name], part = bar >> 2, line = part === 2, up = ch.slice(1), left = side(o, -0.4), right = side(o, 0.4), s16 = 2.125 / 16;
    function at(s) { return s * s16; }
    times(16, function (i) { var loud = [0, 3, 6, 8, 11, 14].indexOf(i) >= 0; if (loud || line || bar % 2 && i > 11) snare(right, at(i), loud ? 0.13 : 0.045); });
    (line ? [0, 3, 8, 11] : [0, 8, 10]).forEach(function (s) { kick(o, at(s), 0.32); });
    if (line) [4, 6, 12, 13, 14].forEach(function (s, i) { tom(left, at(s), 0.18, [190, 150, 190, 170, 140][i]); });
    if (bar % 8 === 4) crash(o, 0, 0.05);
    [[0, 0], [4, 7], [8, 0], [12, 7]].forEach(function (b) { INST.low(o, at(b[0]), ch[0] + b[1], 2.4 * s16, line ? 0.13 : 0.2); INST.round(o, at(b[0]), ch[0] + b[1], 2.4 * s16, 0.12); });
    if (!line) [2, 6, 10, 14].forEach(function (s) { up.forEach(function (m) { INST.brass(left, at(s), m, 0.09, 0.07); }); });
    if (part % 2) BAND_TUNE[name].forEach(function (n) { INST.trumpet(o, at(n[0]), n[1], n[2] * s16 * 0.8, 0.15); if (part === 3) INST.brass(right, at(n[0]), n[1] - 12, n[2] * s16 * 0.8, 0.12); });
  }, 2.125, 1.15];

  // Night game: an eighties synth song, with a steady kick and quick notes running up and down the chord
  var NIGHT_TUNE = {
    D: [[[0, 69, 6], [6, 72, 2], [8, 74, 7]], [[4, 72, 4], [8, 69, 7]]], B: [[[0, 70, 6], [6, 74, 2], [8, 77, 7]], [[4, 74, 4], [8, 70, 7]]],
    F: [[[0, 72, 6], [6, 69, 2], [8, 77, 7]], [[4, 74, 4], [8, 72, 7]]], C: [[[0, 76, 6], [6, 74, 2], [8, 72, 7]], [[4, 74, 4], [8, 67, 7]]]
  };
  SONGS.night = [24, function (o, bar) {
    var name = 'DDBBFFCC'[bar % 8], ch = HOOP_CHORDS[name], part = bar >> 3, up = ch.slice(1), left = side(o, -0.5), right = side(o, 0.5), s16 = 2.25 / 16;
    function at(s) { return s * s16; }
    if (bar > 3) { [0, 4, 8, 12].forEach(function (s) { kick(o, at(s), 0.3); }); [4, 12].forEach(function (s) { snare(o, at(s), 0.13); clap(o, at(s), 0.1); }); }
    [2, 6, 10, 14].forEach(function (s) { hat(o, at(s), 0.05); });
    times(8, function (i) { INST.round(o, at(i * 2), ch[0] + (i % 2 ? 12 : 0), 1.6 * s16, 0.2); });
    up.forEach(function (m) { INST.pad(o, 0, m, 15.5 * s16, 0.1); });
    times(16, function (i) { INST.epiano(i % 2 ? right : left, at(i), up[[0, 1, 2, 1][i % 4]] + (i % 8 > 3 ? 24 : 12), 0.25, part === 1 ? 0.07 : 0.12); });
    if (part) NIGHT_TUNE[name][bar % 2].forEach(function (n) { INST.lead(o, at(n[0]), n[1], n[2] * s16, 0.34); if (part === 2) INST.lead(right, at(n[0]), n[1] - 12, n[2] * s16, 0.16); });
    if (bar === 15 || bar === 23) [12, 13, 14, 15].forEach(function (s, i) { tom(o, at(s), 0.15, 200 - i * 28); });
  }, 2.25];

  // Film room: slow and sleepy, with a little record crackle
  var FILM_TUNE = {
    G: [[2, 74, 2], [4, 77, 3], [8, 74, 6]], C: [[0, 76, 3], [4, 74, 2], [6, 72, 8]], F: [[2, 69, 2], [4, 72, 3], [8, 76, 5]],
    B: [[0, 74, 3], [4, 72, 2], [6, 69, 8]], D: [[2, 69, 2], [4, 72, 2], [6, 74, 8]], A: [[0, 73, 3], [4, 76, 4], [10, 69, 4]]
  };
  SONGS.film = [16, function (o, bar) {
    var name = 'GCFBGADDGCFBGADD'[bar], ch = CHORDS[name], up = ch.slice(1), left = side(o, -0.4), right = side(o, 0.4), s16 = 3 / 16;
    function at(s) { return s * s16 + (s % 2 ? 0.045 : 0); }
    (bar % 2 ? [0, 7, 10] : [0, 10]).forEach(function (s) { kick(o, at(s), 0.28); });
    [4, 12].forEach(function (s) { snare(o, at(s) + 0.015, 0.11); });
    times(8, function (i) { hat(right, at(i * 2) + (i % 2 ? 0.03 : 0), i % 2 ? 0.045 : 0.025); });
    times(9, function (i) { noise(i % 2 ? left : right, 0.1 + (i * 0.733 + bar * 0.41) % 2.8, 0.008, 0.05, 'highpass', 3500); });
    [[0, 0, 6], [7, 0, 1], [10, 0, 4]].forEach(function (b) { INST.round(o, at(b[0]), ch[0] + b[1], b[2] * s16 * 0.9, 0.22); });
    [0, 10].forEach(function (s, k) { up.forEach(function (m, i) { INST.epiano(left, at(s) + i * 0.03, m, k ? 1 : 1.8, k ? 0.17 : 0.25); }); });
    up.forEach(function (m) { INST.pad(o, 0, m, 15.5 * s16, 0.04); });
    if (bar >> 2 & 1) FILM_TUNE[name].forEach(function (n) { INST.lead(right, at(n[0]), n[1], n[2] * s16, 0.3); });
    else if (bar > 7) [3, 6, 11, 14].forEach(function (s, i) { INST.mallet(right, at(s), up[(i + bar) % 3] + 12, 0.4, 0.09); });
  }, 3, 1.2];

  // Street court: a head-nodding beat, a deep bass and a flute, with a ball bouncing in the break
  var STREET_TUNE = {
    D: [[0, 74, 1.5], [2, 77, 1.5], [4, 79, 2], [7, 77, 1], [8, 74, 3], [12, 72, 1.5], [14, 74, 2]], B: [[0, 74, 2], [3, 77, 2], [6, 74, 2], [10, 70, 4]],
    C: [[0, 72, 2], [3, 76, 2], [6, 79, 3], [10, 76, 2], [12, 72, 3]]
  };
  SONGS.street = [16, function (o, bar) {
    var name = 'DDBCDDBCDGBCDDBC'[bar], ch = HOOP_CHORDS[name], part = bar >> 2, calm = part === 2, up = ch.slice(1), left = side(o, -0.4), right = side(o, 0.4), s16 = 2.5 / 16;
    function at(s) { return s * s16 + (s % 2 ? 0.025 : 0); }
    if (calm) [0, 4, 8, 11, 12].forEach(function (s, i) { dribble(o, at(s), i === 3 ? 0.22 : 0.34); });
    else { (bar % 2 ? [0, 3, 10] : [0, 7, 10]).forEach(function (s) { kick(o, at(s), 0.36); }); [4, 12].forEach(function (s) { clap(o, at(s), 0.2); snare(o, at(s), 0.12); }); }
    times(8, function (i) { hat(right, at(i * 2), calm ? 0.025 : 0.05); }); if (bar % 4 === 3) [13, 14.5, 15].forEach(function (s) { hat(right, s * s16, 0.04); });
    [[0, 0, 4], [7, 0, 1.5], [10, 7, 3]].forEach(function (b) { INST.round(o, at(b[0]), ch[0] + b[1], b[2] * s16, 0.24); });
    (calm ? [0] : [0, 3, 6]).forEach(function (s, k) { up.forEach(function (m) { INST.keys(left, at(s), m + 12, calm ? 1.6 : 0.3, k ? 0.1 : 0.14); }); });
    if (part % 2) STREET_TUNE[name].forEach(function (n) { INST.flute(o, at(n[0]), n[1], n[2] * s16 * 0.8, 0.17); if (part === 3) INST.mallet(right, at(n[0]), n[1] - 12, 0.4, 0.13); });
  }, 2.5, 1.2];

  // What the player can choose from: [id, name, what it sounds like]. The picker is web/songs.js.
  var LIST = [
    ['groove', 'Sunday groove', 'Laid-back electric piano'], ['organ', 'Arena organ', 'Bouncy organ and claps'], ['band', 'Marching band', 'Drumline and trumpets'],
    ['night', 'Night game', 'Eighties synths'], ['film', 'Film room', 'Slow and sleepy'], ['street', 'Street court', 'Deep beat and a flute'], ['none', 'No music', 'Only the sound effects']
  ];
  var HOME = G.RND_SPORT === 'nba' ? 'organ' : 'groove'; // the sport's own theme

  /* ---------------- the short sounds ---------------- */
  var STEPS = [62, 65, 67, 69, 72, 74, 77, 79, 81]; // all in D minor, which fits every song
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
    var rate = 32000, bar = song[2] * rate, len = song[0] * bar, Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, out;
    function next(n) {
      if (n === song[0]) return out;
      var c = new Off(2, bar + rate * 1.5, rate); var into = room(c, c.destination); into.gain.value = song[3] || 1; song[1](into, n);
      return c.startRendering().then(function (b) {
        out = out || c.createBuffer(2, len, rate);
        times(2, function (ch) { var a = b.getChannelData(ch), d = out.getChannelData(ch); for (var i = 0; i < a.length; i++) d[(n * bar + i) % len] += a[i]; });
        return next(n + 1);
      });
    }
    return Promise.resolve(next(0));
  }

  var KEY = 'rnd-muted', SONG = G.RND_KEY ? G.RND_KEY('rnd-song') : 'rnd-song', AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext), muted = false, LOUD = 0.42;
  var ctx, fx, bed, tapes = {}, jobs = {}, line = Promise.resolve(), chosen = HOME, want = 'main', loop, scene, lastSmall = 0, taping = false, heard = false;
  try { muted = localStorage.getItem(KEY) === '1'; var saved = localStorage.getItem(SONG); if (LIST.some(function (l) { return l[0] === saved; })) chosen = saved; } catch (e) {}
  function wanted() { return want === 'main' ? chosen : want; }
  // Records a song, one at a time. A song the player has moved on from is let go, as each takes about 10 MB.
  function ready(id) {
    if (!SONGS[id] || jobs[id]) return;
    jobs[id] = line = line.then(function () { return id === chosen || id === 'tense' ? record(SONGS[id]) : null; }).then(function (b) {
      if (!b || id !== chosen && id !== 'tense') { delete jobs[id]; return; }
      tapes[id] = b; if (ctx && id === wanted()) spinUp();
    }).catch(function (e) { delete jobs[id]; console.error(e); });
  }
  // The songs are recorded and the animals unpacked as the page opens, so the first tap doesn't have to wait for them.
  function tape() {
    if (taping) return; taping = true;
    load(new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100));
    ready(chosen); ready('tense');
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
      tape(); if (tapes[wanted()]) spinUp();
    }
    if (ctx.state !== 'running') ctx.resume().catch(function () {}); // refused: the next tap tries again
  }
  function fade(g, to, s) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(to, ctx.currentTime, s / 3); }
  function hush() { if (loop) { fade(loop.g, 0, 0.5); loop.s.stop(ctx.currentTime + 1); loop = null; } }
  function spinUp() { // starts the song that is wanted and lets go of the one that was on
    hush();
    var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = tapes[wanted()]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(bed); s.start(); loop = { s: s, g: g }; fade(g, 1, 0.6);
  }
  function turn() { // to the song that is wanted now, or to silence until it is recorded
    if (taping) ready(wanted());
    if (ctx) { if (tapes[wanted()]) spinUp(); else hush(); }
  }
  function song(name) { if (want === name) return; want = name; turn(); }
  function choose(id) {
    if (id === chosen) return;
    if (tapes[chosen]) { delete tapes[chosen]; delete jobs[chosen]; } chosen = id;
    try { localStorage.setItem(SONG, id); } catch (e) {}
    turn();
  }
  function quiet() { return !ctx || muted || document.hidden; }
  // The end of an animation. A tune that has begun plays out before the background song returns; anything else, as when it is skipped, stops.
  function stop() {
    if (!scene) return;
    if (ctx.currentTime < scene.tune - 0.2) return cut();
    bed.gain.cancelScheduledValues(ctx.currentTime); bed.gain.setTargetAtTime(LOUD, Math.max(ctx.currentTime, scene.tune + 1), 0.4);
  }
  function cut() { if (!scene) return; var g = scene.g; scene = null; fade(g, 0, 0.15); fade(bed, LOUD, 1.2); setTimeout(function () { g.disconnect(); }, 600); }
  if (AC) {
    ['click', 'keydown'].forEach(function (e) { document.addEventListener(e, wake, true); });
    // iPhones send no click for a tap on an empty part of the page. On a button the click still follows, so that one is left to it.
    document.addEventListener('touchend', function (e) { if (!e.target.closest('button,a,input')) wake(); }, true);
    document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) { ctx.suspend(); session('auto'); } else wake(); });
    window.addEventListener('load', function () { if (!muted) tape(); });
  }
  var api = {
    // the drums and noises, for the NBA teams' sounds in web/nba/scenes.js
    FX: { note: note, noise: noise, hz: hz, kick: kick, snare: snare, clap: clap, hat: hat, tom: tom, crash: crash, boom: boom, blast: blast, thunder: thunder, step: step, hoof: hoof, clang: clang, bell: bell, glass: glass, slash: slash, whoosh: whoosh, sizzle: sizzle, rumble: rumble, flaps: flaps, wave: wave, jet: jet, sparkle: sparkle, ping: ping, gallop: gallop },
    TEAMS: TEAMS, MIX: MIX, INST: INST, SONGS: SONGS, SOUNDS: SOUNDS, record: record, room: room, score: team, load: load,
    supported: !!AC,
    // True only while sound can really be heard, so before the first tap it is off. onchange runs when that may have changed.
    on: function () { return !muted && !!ctx && ctx.state === 'running'; }, onchange: function () {},
    // For the speaker button and M. Every tap wakes the sound first, so this goes by what was heard before the tap: silence means turn it on.
    toggle: function () { api.mute(heard); },
    mute: function (on) { muted = on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (on) { if (ctx) { cut(); ctx.suspend(); session('auto'); } } else wake(); api.onchange(); },
    song: song, LIST: LIST, choose: choose, chosen: function () { return chosen; },
    // A team's sounds and then its tune, with the background song silent until both are over. land and hits are in milliseconds.
    team: function (name, land, hits) {
      cut(); if (quiet()) return;
      var g = ctx.createGain(); g.connect(fx); fade(bed, 0, 0.1);
      scene = { g: g, tune: team(g, ctx.currentTime + 0.01, name, land / 1000, hits.map(function (h) { return h / 1000; })) };
    },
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
