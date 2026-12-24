/* Roll & Draft main menu: the first thing you see, built for a phone.
   Four big choices (play now, play with friends, the daily challenge, the weekly league) instead of one long page.
   Player setup and game settings open as a sheet from the bottom on a phone, and sit beside the menu on a computer.
   It only rearranges what the lobby already has: every button here presses one of the game's own buttons. */
(function () {
  'use strict';
  var R = window.RND;
  if (!R) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = R.esc;
  var lobby = document.querySelector('#lobby .lobby'), setupPanel = document.querySelector('#lobby .setup');
  if (!lobby || !setupPanel) return;

  var ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/></svg>',
    friends: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.4"/><circle cx="17" cy="9.5" r="2.7"/><path d="M2.8 19.5c.7-3.4 3.2-5.3 6.2-5.3s5.5 1.9 6.2 5.3M15.6 14.4c2.7-.3 5 1.3 5.6 4.6"/></svg>',
    daily: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M9 14.5l2 2 4-4"/></svg>',
    weekly: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg>',
    people: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.8 3.6-5.8 7-5.8s6.2 2 7 5.8"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M4.2 7.5l2.2 1.3M17.6 15.2l2.2 1.3M4.2 16.5l2.2-1.3M17.6 8.8l2.2-1.3"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 16.8v.2"/></svg>',
    app: '<svg viewBox="0 0 24 24"><rect x="6.5" y="2.8" width="11" height="18.4" rx="2.2"/><path d="M10.5 18h3"/></svg>'
  };

  var NBA = window.RND_SPORT === 'nba';
  var menu = document.createElement('div');
  menu.className = 'home';
  menu.innerHTML =
    '<div class="home-top"><div class="sport-switch" role="radiogroup" aria-label="Sport">' +
      '<button type="button" role="radio" data-sport="nfl" aria-checked="' + !NBA + '"><span aria-hidden="true">🏈</span>NFL</button>' +
      '<button type="button" role="radio" data-sport="nba" aria-checked="' + NBA + '"><span aria-hidden="true">🏀</span>NBA</button>' +
    '</div><button type="button" class="home-sound" id="mSound" aria-label="Sound" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="on" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="off" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg></button></div>' +
    '<div class="home-hero"><h1>Roll a team.<br>Draft a star.</h1><p>Each turn you get a random ' + (NBA ? 'NBA' : 'NFL') + ' team and pick one of its players. Fill ' + R.slots + ' spots. Most fantasy points wins.</p></div>' +
    '<div class="home-menu">' +
      '<button type="button" class="mtile main resume" id="mResume" hidden><i>' + ICON.play + '</i><span><b>Resume draft</b><small id="mResumeSub"></small></span></button>' +
      '<div class="play-card"><button type="button" class="mtile main" id="mPlay"><i>' + ICON.play + '</i><span><b>Play now</b><small id="mPlaySub"></small></span></button>' +
      '<div class="quick" id="mQuick"><div><span>Opponents</span><div class="qseg" id="qOpp">' + [1, 2, 3].map(function (n) { return '<button type="button" data-n="' + n + '">' + n + ' CPU' + (n > 1 ? 's' : '') + '</button>'; }).join('') + '</div></div>' +
      '<div><span>CPU level</span><div class="qseg" id="qCpu">' + ['easy', 'normal', 'hard'].map(function (k) { return '<button type="button" data-cpu="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></div>' +
      '<button type="button" class="qhard" id="qHard" role="switch" aria-checked="false"><span class="qh-t"><b>Hard mode</b><small>No stats. Pick from what you know.</small></span><i class="qh-s" aria-hidden="true"></i></button></div></div>' +
      '<button type="button" class="mtile" id="mFriends"><i>' + ICON.friends + '</i><span><b>Play with friends</b><small>Send a link. Everyone drafts live on their own phone.</small></span></button>' +
      '<div class="mtile-sub"><button type="button" class="linkish" id="mJoin">Got a code? Join a room</button></div>' +
      '<button type="button" class="mtile" id="mDaily"><i>' + ICON.daily + '</i><span><b>Daily challenge</b><small id="mDailySub"></small></span><em id="mDailyTag"></em></button>' +
      '<button type="button" class="mtile" id="mWeekly" hidden><i>' + ICON.weekly + '</i><span><b id="mWeeklyT">Weekly league</b><small id="mWeeklySub"></small></span><em id="mWeeklyTag"></em></button>' +
    '</div>' +
    '<div class="home-row">' +
      '<button type="button" id="mSetup">' + ICON.people + '<span>Players</span></button>' +
      '<button type="button" id="mSettings">' + ICON.gear + '<span>Settings</span></button>' +
      '<button type="button" id="mHow">' + ICON.help + '<span>How to play</span></button>' +
      '<button type="button" id="mApp" hidden>' + ICON.app + '<span>Get the app</span></button>' +
    '</div>';
  lobby.insertBefore(menu, lobby.firstChild);
  var note = lobby.querySelector(':scope > .note'); if (note) menu.appendChild(note); // Arjit's note right under the menu
  menu.querySelector('.sport-switch').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sport]'); if (!b) return;
    var to = b.getAttribute('data-sport'); if (to === window.RND_SPORT) return;
    menu.querySelectorAll('.sport-switch button').forEach(function (x) { x.setAttribute('aria-checked', x === b); });
    window.RND_SPORT_SWITCH(to);
  });
  document.body.classList.add('has-home');

  /* ---------- what each choice says ---------- */
  function playSub() {
    var ps = R.setup.players || [], cpus = ps.filter(function (p) { return p.ai; }).length, people = ps.length - cpus;
    var who = people <= 1 ? 'You vs ' + (cpus === 1 ? 'the computer' : cpus + ' computers') : people + ' people on this phone' + (cpus ? ' + ' + cpus + ' CPU' + (cpus > 1 ? 's' : '') : '');
    var skill = { easy: 'easy', hard: 'hard' }[R.setup.cpu];
    return who + (cpus && skill ? ' (' + skill + ')' : '') + ' · ' + R.slots + ' rounds';
  }
  function todayDay() { var t = R.today(); return typeof t === 'string' ? t : t.day; }
  // only touch what changed, so watching the lobby for changes can't set itself off
  function text(id, t) { var e = $(id); if (e.textContent !== t) e.textContent = t; }
  function hide(id, h) { var e = $(id); if (e.hidden !== h) e.hidden = h; }
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' days ago'; }
  function render() {
    var ps = R.setup.players || [], cpuN = ps.filter(function (p) { return p.ai; }).length, cpu = R.setup.cpu || 'normal';
    [].forEach.call($('qOpp').children, function (b) { var on = String(+b.getAttribute('data-n') === cpuN); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); });
    [].forEach.call($('qCpu').children, function (b) { var on = String(b.getAttribute('data-cpu') === cpu); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); });
    var qc = $('qCpu').parentNode; if (qc.hidden !== !cpuN) qc.hidden = !cpuN; // setting it again, even to the same value, sets off the observer below forever
    var hard = String(!!R.setup.hard); if ($('qHard').getAttribute('aria-checked') !== hard) $('qHard').setAttribute('aria-checked', hard);
    var sv = R.resume && R.resume.saved();
    hide('mResume', !sv);
    if (sv) text('mResumeSub', sv.picks + (sv.picks === 1 ? ' pick' : ' picks') + ' in, ' + sv.players + ' players · started ' + ago(sv.at));
    text('mPlaySub', playSub());
    var done = R.dailyDone(todayDay());
    text('mDailySub', done ? 'You scored ' + R.fmt(done.points) + ' today. New teams tomorrow.' : ($('dailyS') && $('dailyS').textContent) || 'The same ' + R.slots + ' teams for everyone today.');
    text('mDailyTag', done ? (done.grade || 'Done') : 'New');
    if ($('mDailyTag').className !== (done ? 'done' : '')) $('mDailyTag').className = done ? 'done' : '';
    var wk = $('weeklyTile');
    if (wk) {
      hide('mWeekly', wk.hidden);
      var live = !!wk.dataset.live, tag = $('mWeeklyTag');
      text('mWeeklyT', 'Weekly league');
      text('mWeeklySub', wk.querySelector('small').textContent);
      text('mWeeklyTag', live ? 'Live' : (wk.dataset.week || ''));
      if (tag.className !== (live ? 'live' : '')) tag.className = live ? 'live' : '';
    }
    var app = $('installTile');
    hide('mApp', !app || app.hidden);
  }
  render();
  R.home = render;
  $('mResume').addEventListener('click', function () { R.resume.go(); });
  // keep in step with the lobby: the player list, the settings, the daily card, and tiles that appear later
  new MutationObserver(render).observe(lobby, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'aria-pressed'] });
  setupPanel.addEventListener('input', render);
  setupPanel.addEventListener('click', function () { setTimeout(render, 0); });

  /* ---------- quick choices: how many CPUs and how good, without opening Players ---------- */
  $('qOpp').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var n = +b.getAttribute('data-n'), people = R.setup.players.filter(function (p) { return !p.ai; });
    if (!people.length) people = [{ name: 'You', ai: false }];
    var cpus = []; for (var i = 1; i <= n; i++) cpus.push({ name: 'CPU ' + i, ai: true });
    R.setup.players = people.concat(cpus).slice(0, 12);
    R.saveSetup(); R.renderLobby(); render();
  });
  $('qCpu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var o = document.querySelector('#optCpu [data-cpu="' + b.getAttribute('data-cpu') + '"]');
    if (o) o.click(); else { R.setup.cpu = b.getAttribute('data-cpu'); R.saveSetup(); }
    render();
  });

  $('qHard').addEventListener('click', function () { $('optHard').click(); render(); });

  /* ---------- sound, next to the sport switch ---------- */
  var M = window.FNG_MUSIC;
  function soundState() { var on = !!(M && M.on && M.on()); $('mSound').setAttribute('aria-pressed', String(on)); $('mSound').title = on ? 'Sound on' : 'Sound off'; }
  if (M && M.supported) {
    $('mSound').addEventListener('click', function () { var b = $('soundBtn'); if (b) b.click(); setTimeout(soundState, 50); });
    var prevChange = M.onchange;
    M.onchange = function () { if (prevChange) prevChange(); soundState(); };
    soundState();
  } else $('mSound').hidden = true;

  /* ---------- try a roll: spin for a team and see who you could draft ---------- */
  var TEAMS = window.FNG_TEAMS, rows = window.FNG_PLAYERS || [], tries = 0;
  var tryCard = document.createElement('section');
  tryCard.className = 'tryroll';
  tryCard.innerHTML = '<div class="tr-head"><h2>Try a roll</h2><span>See how it works, no draft needed</span></div>' +
    '<div class="tr-body"><div class="tr-logo" id="trLogo"><span>?</span></div><div class="tr-info" id="trInfo"><b>Which team will you get?</b><small>Every turn starts like this. Tap Roll and see who you could draft.</small></div></div>' +
    '<div class="tr-list" id="trList"></div>' +
    '<div class="tr-actions"><button type="button" class="btn" id="trRoll">Roll a team</button><button type="button" class="ghost" id="trPlay" hidden>Draft for real</button></div>';
  lobby.appendChild(tryCard);
  var teamKeys = Object.keys(TEAMS).filter(function (t) { return rows.some(function (r) { return r[2] === t; }); });
  function logoImg(t) { return '<img src="' + RND_LOGO(t) + '" alt="' + esc(R.teamName(t)) + ' logo">'; }
  function rollTry() {
    var btn = $('trRoll'); if (btn.disabled || !teamKeys.length) return;
    btn.disabled = true; tries++;
    $('trList').innerHTML = ''; $('trPlay').hidden = true;
    var pick = teamKeys[Math.floor(Math.random() * teamKeys.length)], steps = 14, i = 0;
    (function flip() {
      var t = i < steps ? teamKeys[Math.floor(Math.random() * teamKeys.length)] : pick;
      $('trLogo').innerHTML = logoImg(t);
      $('trLogo').classList.toggle('landed', i >= steps);
      if (i < steps) { i++; setTimeout(flip, 45 + Math.pow(i / steps, 2) * 160); return; }
      var best = rows.filter(function (r) { return r[2] === pick; }).sort(function (a, b) { return b[3] - a[3]; }).slice(0, 3);
      $('trInfo').innerHTML = '<b>' + esc(R.teamName(pick)) + '</b><small>Here are the 3 best players you could draft from them. In a real draft you pick one for an open spot.</small>';
      $('trList').innerHTML = best.map(function (r, k) {
        var p = { name: r[0], position: r[1], team: r[2], points: r[3], photo: r[5] };
        return '<div class="tr-p" style="animation-delay:' + k * 90 + 'ms"><span class="face">' + R.mug(p) + '<span class="pos ' + r[1] + '">' + esc(R.sl(r[1])) + '</span></span><span class="nm"><b>' + esc(r[0]) + '</b><small>' + r[4] + ' games</small></span><span class="pts">' + R.fmt(r[3]) + '<small>pts</small></span></div>';
      }).join('');
      if (R.theme) R.theme(pick);
      btn.textContent = 'Roll again'; btn.disabled = false; $('trPlay').hidden = false;
    })();
  }
  $('trRoll').addEventListener('click', rollTry);
  $('trPlay').addEventListener('click', function () { if (R.theme) R.theme(null); play(); });

  /* ---------- the setup sheet ---------- */
  var head = document.createElement('div');
  head.className = 'sheet-head';
  head.innerHTML = '<span class="grab" aria-hidden="true"></span><button type="button" class="x" id="sheetX" aria-label="Close">×</button>';
  setupPanel.insertBefore(head, setupPanel.firstChild);
  var scrim = document.createElement('div');
  scrim.className = 'scrim';
  document.body.appendChild(scrim);
  function phone() { return true; } // the sheet slides up on phones and in from the side on computers
  var opener = null; // the button that opened the sheet gets the focus back
  function openSheet(settings) {
    opener = document.activeElement;
    setTimeout(function () { $('sheetX').focus({ preventScroll: true }); }, 60);
    var more = $('more');
    if (more) more.open = !!settings;
    if (!phone()) { setupPanel.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    document.body.classList.add('sheet-open');
    setupPanel.scrollTop = 0;
    if (settings && more) setTimeout(function () { more.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 250);
  }
  function closeSheet() { document.body.classList.remove('sheet-open'); render(); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; }
  $('sheetX').addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('sheet-open')) closeSheet(); });
  // starting from the sheet closes it first
  $('startBtn').addEventListener('click', function () { document.body.classList.remove('sheet-open'); }, true);

  /* ---------- the choices press the lobby's own buttons ---------- */
  function press(sel) { var b = document.querySelector(sel); if (b) b.click(); }
  // Some settings can't start a draft (no years picked, not enough rookies for everyone). Say why and open them, instead of doing nothing.
  function play() {
    var why = R.cantStart(R.setup.players.length);
    if (why) { openSheet(true); R.toast(why); } else press('#startBtn');
  }
  $('mPlay').addEventListener('click', play);
  $('mFriends').addEventListener('click', function () { press('#onlineTile .ghost'); });
  $('mJoin').addEventListener('click', function () { var b = document.querySelectorAll('#onlineTile .ghost'); if (b[1]) b[1].click(); });
  $('mDaily').addEventListener('click', function () { if (R.dailyDone(todayDay()) && R.app) R.app.openBoard(); else press('#dailyBtn'); });
  $('mWeekly').addEventListener('click', function () {
    var b = document.querySelectorAll('#weeklyTile .ghost'), draft = b[0], follow = b[1];
    if (draft && !draft.hidden) draft.click(); else if (follow) follow.click();
  });
  $('mSetup').addEventListener('click', function () { openSheet(false); });
  $('mSettings').addEventListener('click', function () { openSheet(true); });
  $('mHow').addEventListener('click', function () { press('#howBtn'); });
  $('mApp').addEventListener('click', function () { press('#installTile .ghost'); });

  /* ---------- the numbers explainer folds away on a phone ---------- */
  var nums = document.querySelector('.nums');
  if (nums) {
    var h = nums.querySelector('h2');
    h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0');
    function toggle() { nums.classList.toggle('open'); h.setAttribute('aria-expanded', nums.classList.contains('open')); }
    h.addEventListener('click', toggle);
    h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  }

  if (window.RND_MENU_READY) window.RND_MENU_READY(); // just switched sports: the menu is built, lift the curtain
})();
