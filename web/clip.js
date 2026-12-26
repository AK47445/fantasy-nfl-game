/* Roll & Draft clips: a tall video of your draft, made on your phone, for TikTok, Reels or a group chat.
   It's drawn on a canvas and recorded as it plays, so making one takes as long as watching it. Nothing is uploaded.
   Only team logos, no player photos: a photo from another site stops a canvas from being recorded. */
(function () {
  'use strict';
  var R = window.RND, F = window.FNG, C = document.createElement('canvas');
  var TYPE = window.MediaRecorder && C.captureStream && ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].filter(function (t) { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } })[0];
  if (!R || !TYPE) return;
  var W = 720, H = 1280, INK = '#F4F7F4', GOLD = '#F5C451', esc = R.esc, fmt = R.fmt, T = window.FNG_TEAMS;
  var $ = function (id) { return document.getElementById(id); };
  var box = document.createElement('div'), job = null, file = null;
  box.className = 'modal'; box.id = 'clipBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="clipT"><h2 id="clipT">Your clip</h2><div class="clip-stage" id="clipStage"></div><div class="clip-bar"><i id="clipBar"></i></div><p class="fr-msg" id="clipMsg" aria-live="polite"></p><div class="again"><button type="button" class="ghost" data-clip="close">Close</button><a class="ghost" id="clipSave" hidden>Save</a><button type="button" class="btn" id="clipShare" hidden>Share</button></div></div>';
  document.body.appendChild(box);

  /* ---------- the picture at any moment ---------- */
  function ease(x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); }
  function pop(x) { x = Math.max(0, Math.min(1, x)); return x < 1 ? 1 + 0.9 * Math.pow(1 - x, 3) : 1; }
  function plan() {
    var G = R.G, who = R.hooks.only && R.hooks.only(); if (!G || !who || !G.isComplete()) return null;
    var rev = G.review(who), st = G.standings(), row = st.filter(function (r) { return r.participant === who; })[0], sum = 0;
    var picks = G.log.filter(function (e) { return e.participant === who && !e.void; }).map(function (e) { sum += e.player.points; return { team: e.player.team, name: R.full(e.player), slot: R.sl(e.slot), pts: e.player.points, sum: sum, stole: !!e.stole }; });
    var name = /^you$/i.test(who.name.trim()) ? (R.app.name() || 'My draft') : who.name, other = st.filter(function (r) { return r.participant !== who; })[0];
    var S = R.setup, what = S.theme && R.themes ? R.themes.name(S.theme) : S.daily ? 'Daily challenge' : S.hard ? 'Hard mode' : (window.RND_SPORT === 'nba' ? 'NBA' : 'NFL') + ' draft';
    var place = !other ? '' : row.place === 1 && !st.tie ? 'Beat ' + other.participant.name + ' by ' + fmt(row.points - other.points) : row.place === 1 ? 'Dead even' : 'Lost to ' + st[0].participant.name + ' by ' + fmt(st[0].points - row.points);
    return { name: name, what: what, picks: picks, best: rev.best, grade: rev.grade, total: row.points, place: place, step: 0.72, intro: 1.3 };
  }
  function length(p) { return p.intro + p.picks.length * p.step + 1.9 + 3.1; }
  function frame(x, p, t) {
    var n = p.picks.length, i = Math.floor((t - p.intro) / p.step), inPicks = t >= p.intro && i < n, tb = p.intro + n * p.step, k = inPicks ? p.picks[i] : null, u = inPicks ? (t - p.intro - i * p.step) / p.step : 0;
    var landed = u >= 0.34, team = k ? (landed ? k.team : null) : t >= tb ? p.best.team : p.picks[0].team;
    if (team) frame.team = team;
    var c = T[frame.team || team], col = F.teamTheme(c[3], c[4]), acc = col['--turf'];
    x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = col['--bg']; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W / 2, 470, 20, W / 2, 470, 760); g.addColorStop(0, acc); g.addColorStop(1, 'transparent'); x.globalAlpha = 0.3; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    function text(s, y, size, color, weight, max) { x.fillStyle = color; do x.font = (weight || 'italic 900') + ' ' + size + 'px Archivo,sans-serif'; while (x.measureText(s).width > (max || W - 80) && --size > 14); x.fillText(s, W / 2, y); }
    function logo(tm, y, size, scale, spin) { var im = R.logos[tm]; if (!im || !im.naturalWidth) return; var s = size * (scale || 1) / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; x.save(); x.shadowColor = 'rgba(255,255,255,.75)'; x.shadowBlur = 10; x.globalAlpha = spin ? 0.75 : 1; x.drawImage(im, W / 2 - w / 2, y - h / 2, w, h); x.restore(); }
    text('ROLL & DRAFT', 118, 40, INK); text(p.what.toUpperCase(), 158, 25, acc, '800');
    if (t < p.intro) {
      var a = ease(t / 0.45); x.globalAlpha = a;
      text(p.name.toUpperCase(), 610, 104, INK); text(n + ' ROLLS. ' + n + ' PICKS.', 690, 46, acc); x.globalAlpha = 1; return;
    }
    if (inPicks) {
      if (!landed) { var keys = Object.keys(T), q = Math.floor(t * 22); logo(keys[(q * 7 + i * 5) % keys.length], 440, 330, 1, true); }
      else {
        var v = (u - 0.34) / 0.66; logo(k.team, 440, 350, pop(v * 3));
        x.globalAlpha = ease(v * 4); text(k.name.toUpperCase(), 730, 78, INK); text((k.stole ? 'STOLEN · ' : '') + k.slot + '  ·  +' + fmt(k.pts), 795, 42, acc); x.globalAlpha = 1;
      }
      var from = i ? p.picks[i - 1].sum : 0, now = from + (k.sum - from) * (landed ? ease((u - 0.34) * 3) : 0);
      text(fmt(now), 985, 96, INK); text('POINTS', 1028, 28, col['--mute'], '800');
      for (var d = 0; d < n; d++) { x.fillStyle = d < i || (d === i && landed) ? acc : 'rgba(255,255,255,.2)'; x.fillRect(W / 2 - n * 28 + d * 56 + 5, 1100, 46, 9); }
    } else if (t < tb + 1.9) {
      var b = t - tb; text('BEST PICK', 262, 44, acc); logo(p.best.team, 500, 400, pop(b * 2.4));
      x.globalAlpha = ease(b * 3); text(R.full(p.best).toUpperCase(), 815, 92, INK); text(fmt(p.best.points) + ' POINTS', 890, 50, acc); x.globalAlpha = 1;
    } else {
      var e = t - tb - 1.9, z = pop(e * 2.6); x.save(); x.translate(W / 2, 500); x.scale(z, z); x.translate(-W / 2, -500); text(p.grade, 620, 360, p.grade === 'S' ? GOLD : acc); x.restore();
      text('DRAFT GRADE', 262, 42, INK); x.globalAlpha = ease((e - 0.4) * 3); text(fmt(p.total * ease((e - 0.4) * 1.6)), 810, 118, INK); text('FANTASY POINTS', 856, 30, col['--mute'], '800');
      x.globalAlpha = ease((e - 1) * 3); if (p.place) text(p.place, 930, 44, INK); x.globalAlpha = ease((e - 1.3) * 3);
      x.fillStyle = acc; x.fillRect(110, 1010, W - 220, 92); text('CAN YOU BEAT IT?', 1074, 50, '#07130C'); text('ayank.org/roll-and-draft', 1158, 34, INK, '800'); x.globalAlpha = 1;
    }
  }

  /* ---------- recording it ---------- */
  function make() {
    var p = plan(); if (!p) return;
    stop(); C.width = W; C.height = H; frame.team = null;
    var x = C.getContext('2d'), len = length(p), chunks = [], mine = job = { done: false };
    $('clipStage').replaceChildren(C); box.hidden = false; $('clipSave').hidden = $('clipShare').hidden = true; $('clipT').textContent = 'Making your clip';
    $('clipMsg').textContent = 'Keep this open for ' + Math.round(len) + ' seconds.'; frame(x, p, 0);
    var rec;
    try { rec = mine.rec = new MediaRecorder(C.captureStream(30), { mimeType: TYPE, videoBitsPerSecond: 6000000 }); } catch (e) { console.warn(e); $('clipMsg').textContent = 'This browser can\'t make videos. Team picture works everywhere.'; return; }
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      if (job !== mine || !mine.done) return;
      var kind = TYPE.split(';')[0], blob = new Blob(chunks, { type: kind }), ext = kind === 'video/mp4' ? 'mp4' : 'webm';
      if (!blob.size) { $('clipMsg').textContent = 'That didn\'t work. Try again.'; return; }
      file = new File([blob], 'roll-and-draft.' + ext, { type: kind });
      var v = document.createElement('video'); v.muted = v.loop = v.autoplay = v.playsInline = true; v.setAttribute('playsinline', ''); v.controls = true; mine.url = v.src = URL.createObjectURL(blob);
      $('clipStage').replaceChildren(v); v.play().catch(function () {});
      $('clipT').textContent = 'Your clip'; $('clipMsg').textContent = 'Add a sound when you post it.';
      var can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      $('clipShare').hidden = !can; $('clipSave').hidden = false; $('clipSave').href = v.src; $('clipSave').download = file.name; $('clipSave').className = can ? 'ghost' : 'btn';
    };
    var t0 = performance.now(), last = t0, t = 0;
    rec.start(500);
    (function step(now) {
      if (job !== mine) return;
      if (now - last < 400) t += Math.max(0, now - last) / 1000; // the phone was locked: carry on from here, don't skip
      last = now; $('clipBar').style.transform = 'scaleX(' + Math.min(1, t / len) + ')';
      try { frame(x, p, Math.min(t, len)); } catch (e) { console.error(e); stop(); $('clipMsg').textContent = 'That didn\'t work. Try again.'; return; }
      if (t >= len) { mine.done = true; setTimeout(function () { if (rec.state !== 'inactive') rec.stop(); }, 120); return; }
      requestAnimationFrame(step);
    })(t0);
  }
  function stop() { var j = job; job = null; file = null; if (!j) return; if (j.rec && j.rec.state !== 'inactive') try { j.rec.stop(); } catch (e) {} if (j.url) URL.revokeObjectURL(j.url); }
  function close() { stop(); box.hidden = true; $('clipStage').replaceChildren(); }
  document.addEventListener('click', function (e) {
    if (e.target.id === 'clipBtn') make();
    else if (e.target.closest('[data-clip]')) close();
    else if (e.target.id === 'clipShare' && file) navigator.share({ files: [file] }).catch(function (x) { if (x.name !== 'AbortError') R.toast('Sharing didn\'t work. Save it instead.'); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) close(); });
  R.clip = { make: make, frame: frame, plan: plan, length: length };
})();
