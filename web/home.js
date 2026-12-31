/* Roll & Draft main menu: the first thing you see, built for a phone.
   A team rolls at the top so the fun comes first, then the big choices: draft now, friends, the daily challenge, the weekly league.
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
    weekly: '<svg viewBox="0 0 24 24"><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.500c0 3.500 1.500 5 3.800 5M17 6h3.500c0 3.500-1.500 5-3.800 5M12 15v4M8 20h8"/></svg>',
    people: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.8 3.6-5.8 7-5.8s6.2 2 7 5.8"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="12" r="8.8" stroke-width="3" stroke-linecap="butt" stroke-dasharray="3.5 3.412"/></svg>',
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
    '<section class="home-hero" aria-label="Roll a team"><div class="stage-bg" aria-hidden="true"><i class="sg-crowd"></i><i class="sg-beam"></i><i class="sg-lamps l"></i><i class="sg-lamps r"></i><i class="sg-floor"><b></b></i></div><span class="hr-bg" id="trLogo" aria-hidden="true"></span><h1>Roll a team.<br>Draft a star.</h1><p id="hrHow">Roll ' + (NBA ? 'NBA' : 'NFL') + ' teams and take one player from each. Most fantasy points wins.</p>' +
      '<div class="hr-list" id="trList"></div><div class="hr-foot"><p class="hr-team" id="trInfo" aria-live="polite">Rolling…</p><button type="button" class="hr-roll" id="trRoll" aria-label="Roll another team"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/></svg>Roll again</button></div>' +
      '<div class="hr-go">' +
      '<button type="button" class="mtile main resume" id="mResume" hidden><i>' + ICON.play + '</i><span><b>Resume draft</b><small id="mResumeSub"></small></span></button>' +
      '<div class="play-card"><button type="button" class="mtile main" id="mPlay"><i>' + ICON.play + '</i><span><b>Draft your team</b><small id="mPlaySub"></small></span></button>' +
      '<button type="button" class="opts-btn" id="mOpts" aria-expanded="false" aria-controls="mQuick"><b>Options</b><span id="mOptsSub"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<div class="quick" id="mQuick" hidden><div><span>Opponents</span><div class="qseg" id="qOpp">' + [1, 2, 3].map(function (n) { return '<button type="button" data-n="' + n + '">' + n + ' CPU' + (n > 1 ? 's' : '') + '</button>'; }).join('') + '</div></div>' +
      '<div><span>CPU level</span><div class="qseg" id="qCpu">' + ['easy', 'normal', 'hard'].map(function (k) { return '<button type="button" data-cpu="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></div>' +
      '<button type="button" class="qhard" id="qHard" role="switch" aria-checked="false"><span class="qh-t"><b>Hard mode</b><small>No stats, no list, Hard CPUs. Type the names you know.</small></span><i class="qh-s" aria-hidden="true"></i></button><button type="button" class="linkish" id="mMore">All settings</button></div></div></div></section>' +
    '<div class="home-menu">' +
      // friends.js adds the faces and the Friends button
      '<div class="fcard"><button type="button" class="mtile" id="mFriends"><i>' + ICON.friends + '</i><span><b>Play with friends</b><small id="mPalsSub">Send a link. Everyone drafts live on their own phone.</small></span></button>' +
        '<div class="crew" id="crew" hidden></div><div class="fbtns" id="fBtns"><button type="button" id="mJoin">Join with a code</button></div></div>' +
      '<button type="button" class="mtile" id="mDaily"><i>' + ICON.daily + '</i><span><b>Daily challenge</b><small id="mDailySub"></small><span class="d-meta" id="mDailyMeta"></span></span><em id="mDailyTag"></em></button>' +
      '<div class="fcard" id="wkCard" hidden><button type="button" class="mtile" id="mWeekly"><i>' + ICON.weekly + '</i><span><b id="mWeeklyT">Weekly league</b><small id="mWeeklySub"></small></span><em id="mWeeklyTag"></em></button><div class="wk-bar" id="mWeeklyBar"></div></div>' + // weekly.js fills the bar with your players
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
    var skill = { easy: 'easy', hard: 'hard' }[R.rules().cpu];
    return who + (cpus && skill ? ' (' + skill + ')' : '') + ' · ' + R.slots + ' rounds';
  }
  function todayDay() { var t = R.today(); return typeof t === 'string' ? t : t.day; }
  // only touch what changed, so watching the lobby for changes can't set itself off
  function text(id, t) { var e = $(id); if (e.textContent !== t) e.textContent = t; }
  function hide(id, h) { var e = $(id); if (e.hidden !== h) e.hidden = h; }
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' days ago'; }
  /* the daily card: time left, your streak, and the score to beat */
  var top = null, topAt = 0;
  function dailyMeta(done) {
    var now = new Date(), end = new Date(now); end.setHours(24, 0, 0, 0);
    var min = Math.max(1, Math.ceil((end - now) / 60000)), left = min >= 60 ? Math.floor(min / 60) + 'h ' + min % 60 + 'm' : min + 'm';
    var streak = R.app ? R.app.streak() : 0;
    var html = '<span>⏳ ' + (done ? 'New teams in ' : '') + left + (done ? '' : ' left') + '</span>' + (streak ? '<span>🔥 ' + streak + (streak === 1 ? ' day' : ' days') + '</span>' : '') +
      (top && top.day === todayDay() ? '<span>🏆 ' + esc(top.name) + ' ' + R.fmt(top.points) + '</span>' : '');
    var el = $('mDailyMeta'); if (el.drawn !== html) { el.innerHTML = html; el.drawn = html; }
  }
  function topScore() { // one small read, now and then
    if (!R.app || document.hidden || Date.now() - topAt < 10 * 60000) return;
    topAt = Date.now();
    R.app.topToday().then(function (t) { top = t; render(); }).catch(function () {});
  }
  setInterval(function () { if (!document.hidden && !$('lobby').hidden) { render(); topScore(); } }, 30000);

  function render() {
    if (normal) return; // the sheet has a mode's own settings in it, and the menu shows the normal ones
    var ps = R.setup.players || [], cpuN = ps.filter(function (p) { return p.ai; }).length, cpu = R.rules().cpu;
    [].forEach.call($('qOpp').children, function (b) { var on = String(+b.getAttribute('data-n') === cpuN); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); });
    [].forEach.call($('qCpu').children, function (b) { var on = String(b.getAttribute('data-cpu') === cpu); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); if (b.disabled !== !!R.setup.hard) b.disabled = !!R.setup.hard; });
    var qc = $('qCpu').parentNode; if (qc.hidden !== !cpuN) qc.hidden = !cpuN; // setting it again, even to the same value, sets off the observer below forever
    var hard = String(!!R.setup.hard); if ($('qHard').getAttribute('aria-checked') !== hard) $('qHard').setAttribute('aria-checked', hard);
    var sv = R.resume && R.resume.saved();
    hide('mResume', !sv);
    if (sv) text('mResumeSub', sv.picks + (sv.picks === 1 ? ' pick' : ' picks') + ' in, ' + sv.players + ' players · started ' + ago(sv.at));
    text('mPlaySub', playSub());
    text('mOptsSub', [cpuN ? cpuN + (cpuN === 1 ? ' CPU' : ' CPUs') + ' · ' + cpu[0].toUpperCase() + cpu.slice(1) : 'No CPUs'].concat(R.changed()).join(' · '));
    var played = !!(R.app && R.app.games());
    hide('hrHow', played); // they know how it works by now
    var done = R.dailyDone(todayDay());
    text('mDailySub', done ? 'You scored ' + R.fmt(done.points) + ' today.' : 'Name a player from each of ' + R.slots + ' teams. Everyone gets the same ones.');
    dailyMeta(done);
    text('mDailyTag', done ? (done.grade || 'Done') : 'New');
    if ($('mDailyTag').className !== (done ? 'done' : '')) $('mDailyTag').className = done ? 'done' : '';
    var wk = $('weeklyTile');
    if (wk) {
      hide('wkCard', wk.hidden);
      var live = !!wk.dataset.live, tag = $('mWeeklyTag');
      text('mWeeklyT', 'Weekly league');
      text('mWeeklySub', wk.querySelector('small').textContent);
      text('mWeeklyTag', live ? 'Live' : (wk.dataset.week || ''));
      if (tag.className !== (live ? 'live' : '')) tag.className = live ? 'live' : '';
    }
    var app = $('installTile');
    hide('mApp', !app || app.hidden);
  }
  render(); topScore();
  R.home = render;
  $('mOpts').addEventListener('click', function () { var q = $('mQuick'); q.hidden = !q.hidden; $('mOpts').setAttribute('aria-expanded', String(!q.hidden)); });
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

  $('qHard').addEventListener('click', function () { R.setup.hard = !R.setup.hard; R.saveSetup(); R.renderLobby(); render(); });

  /* ---------- sound, next to the sport switch ---------- */
  var M = window.FNG_MUSIC;
  function soundState() { var on = !!(M && M.on && M.on()); $('mSound').setAttribute('aria-pressed', String(on)); $('mSound').title = on ? 'Sound on' : 'Sound off'; }
  if (M && M.supported) {
    $('mSound').addEventListener('click', function () { var b = $('soundBtn'); if (b) b.click(); setTimeout(soundState, 50); });
    var prevChange = M.onchange;
    M.onchange = function () { if (prevChange) prevChange(); soundState(); };
    soundState();
  } else $('mSound').hidden = true;

  /* ---------- the roll at the top: spins once by itself, then on every tap ---------- */
  var TEAMS = window.FNG_TEAMS, rows = window.FNG_PLAYERS || [], rolling = false, lastTeam = null;
  var teamKeys = Object.keys(TEAMS).filter(function (t) { return rows.some(function (r) { return r[2] === t; }); });
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function logoImg(t) { return '<img src="' + RND_LOGO(t) + '" alt="' + esc(R.teamName(t)) + ' logo">'; }
  function rollTry() {
    if (rolling || !teamKeys.length) return;
    rolling = true;
    var pick; do { pick = teamKeys[Math.floor(Math.random() * teamKeys.length)]; } while (pick === lastTeam && teamKeys.length > 1);
    lastTeam = pick;
    var steps = still ? 0 : 14, i = 0, back = '<div class="tc mini back"><div class="tc-in"><i>R&amp;D</i></div></div>';
    $('trList').innerHTML = back + back + back;
    $('trLogo').classList.remove('landed');
    (function flip() {
      var t = i < steps ? teamKeys[Math.floor(Math.random() * teamKeys.length)] : pick;
      $('trLogo').innerHTML = logoImg(t);
      if (i < steps) { i++; setTimeout(flip, 45 + Math.pow(i / steps, 2) * 160); return; }
      $('trLogo').classList.add('landed');
      var best = rows.filter(function (r) { return r[2] === pick && r[1] !== 'DST'; }).sort(function (a, b) { return b[3] - a[3]; }).slice(0, 3);
      $('trInfo').innerHTML = '<b>' + esc(R.teamName(pick)) + '</b> Who\'s your pick?';
      $('trList').innerHTML = best.map(function (r, k) {
        var p = { name: r[0], position: r[1], team: r[2], points: r[3], games: r[4], photo: Array.isArray(r[5]) ? null : r[5] }; // those need a photo credit, and there's no room for one here
        return R.card(p, 'mini deal d' + k, { pts: true, opens: p });
      }).join('');
      if (R.theme && !$('lobby').hidden) R.theme(pick);
      rolling = false;
    })();
  }
  $('trRoll').addEventListener('click', rollTry);
  (function first() { // once the title screen is out of the way, so the spin is seen
    if ($('tap')) { setTimeout(first, 200); return; }
    if (!$('lobby').hidden) setTimeout(rollTry, 150);
  })();

  /* ---------- the setup sheet ---------- */
  var head = document.createElement('div');
  head.className = 'sheet-head';
  head.innerHTML = '<span class="grab" aria-hidden="true"></span><button type="button" class="x" id="sheetX" aria-label="Close">×</button>';
  head.insertBefore($('setupT'), head.lastChild);
  setupPanel.insertBefore(head, setupPanel.firstChild);
  var scrim = document.createElement('div');
  scrim.className = 'scrim';
  document.body.appendChild(scrim);
  var opener = null; // the button that opened the sheet gets the focus back
  var normal = null; // the everyday settings, while the sheet is showing a mode's own ones
  // own: { setup, title } opens the settings of one mode (themes.js), which are kept apart from the normal ones
  function openSheet(settings, own) {
    if (own) { normal = R.setup; R.setup = own.setup; R.renderLobby(); }
    setupPanel.classList.toggle('theme', !!own);
    if (!document.body.classList.contains('sheet-open')) opener = document.activeElement;
    setTimeout(function () { $('sheetX').focus({ preventScroll: true }); }, 60);
    setupPanel.classList.toggle('game', !!settings); setupPanel.classList.toggle('players', !settings); // one or the other, never both
    $('setupT').textContent = own ? own.title : settings ? 'Settings' : 'Who\'s playing?';
    document.body.classList.add('sheet-open');
    setupPanel.scrollTop = 0;
  }
  function closeSheet() {
    if (!document.body.classList.contains('sheet-open')) return;
    document.body.classList.remove('sheet-open');
    if (normal) { R.setup = normal; normal = null; R.renderLobby(); }
    render(); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null;
  }
  R.openSheet = openSheet; R.closeSheet = closeSheet;
  $('sheetX').addEventListener('click', closeSheet);
  $('moreBtn').addEventListener('click', function () { openSheet(true); });
  scrim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('sheet-open')) closeSheet(); });
  // starting from the sheet closes it first
  $('startBtn').addEventListener('click', function () { document.body.classList.remove('sheet-open'); }, true);

  /* ---------- the choices press the lobby's own buttons ---------- */
  function press(sel) { var b = document.querySelector(sel); if (b) b.click(); }
  // Some settings can't start a draft (no years picked, not enough rookies for everyone). Say why and open them, instead of doing nothing.
  function play() {
    var why = R.cantStart(R.setup.players.length);
    if (why) { openSheet(true); R.toast(why); } else { if (R.theme) R.theme(null); press('#startBtn'); }
  }
  $('mPlay').addEventListener('click', play);
  $('mFriends').addEventListener('click', function () { press('#onlineTile .ghost'); });
  $('mJoin').addEventListener('click', function () { var b = document.querySelectorAll('#onlineTile .ghost'); if (b[1]) b[1].click(); });
  $('mDaily').addEventListener('click', function () { if (R.dailyDone(todayDay()) && R.app) R.app.openBoard(); else press('#dailyBtn'); });
  $('wkCard').addEventListener('click', function (e) { if (!e.target.closest('[data-open]')) press('#weeklyTile .ghost'); });
  $('mSetup').addEventListener('click', function () { openSheet(false); });
  $('mSettings').addEventListener('click', function () { openSheet(true); });
  $('mMore').addEventListener('click', function () { openSheet(true); });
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
