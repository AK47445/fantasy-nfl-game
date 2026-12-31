/* Roll & Draft add-ons, loaded after the game: Google sign-in, saved stats, the daily leaderboard, sharing results,
   player stat lines and installing the game as an app. Everything here is optional: if Firebase or this
   file fails to load, the game plays exactly as before. It talks to the game only through window.RND (end of index.html). */
(function () {
  'use strict';
  var R = window.RND;
  if (!R) return;
  var H = R.hooks;
  var $ = function (id) { return document.getElementById(id); };
  var esc = R.esc, fmt = R.fmt;
  var P = window.RND_PROFILE;
  function todayDay() { var t = R.today(); return typeof t === 'string' ? t : t.day; }

  /* ---------- Firebase (project roll-and-draft). This config is public on purpose: the database rules guard the data. ---------- */
  var CONFIG = {
    apiKey: 'AIzaSyAWaPWAyPY6G0NIukqz9TCny-wljYU8oJM',
    authDomain: 'roll-and-draft.firebaseapp.com',
    projectId: 'roll-and-draft',
    storageBucket: 'roll-and-draft.firebasestorage.app',
    messagingSenderId: '896557055256',
    appId: '1:896557055256:web:790cbe9c6fe4c256eab26d'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  function script(src) {
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  var fbReady = null;
  function fb() {
    if (!fbReady) fbReady = script(SDK + 'firebase-app-compat.js')
      .then(function () { return Promise.all([script(SDK + 'firebase-auth-compat.js'), script(SDK + 'firebase-firestore-compat.js')]); })
      .then(function () {
        var app = firebase.initializeApp(CONFIG);
        return { auth: firebase.auth(), db: firebase.firestore(), FieldValue: firebase.firestore.FieldValue, firebase: firebase, app: app };
      }).catch(function (e) { fbReady = null; throw e; }); // offline just now: the next try downloads it again
    return fbReady;
  }

  /* ---------- who's signed in ---------- */
  var user = null, listeners = [];
  function signedIn() { return !!(user && !user.isAnonymous); }
  function firstName(u) { return ((u && u.displayName) || 'Player').split(' ')[0]; }
  function onUser(fn) { listeners.push(fn); if (fbReady) fn(user); }
  fb().then(function (F) {
    F.auth.getRedirectResult().catch(function () {});
    F.auth.onAuthStateChanged(function (u) {
      user = u; look = myLook();
      renderAcct();
      if (signedIn()) syncStats(F).then(submitPending); asked = false;
      listeners.forEach(function (fn) { try { fn(u); } catch (e) { console.error(e); } });
    });
  }).catch(function (e) { console.warn('Sign-in is unavailable right now', e); });

  function signIn() {
    return fb().then(function (F) {
      var provider = new F.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      var cur = F.auth.currentUser;
      // a guest who signs in keeps their seat in an online room: link the Google account to the guest account
      var go = cur && cur.isAnonymous ? cur.linkWithPopup(provider).catch(function (e) {
        if (e.code === 'auth/credential-already-in-use' && e.credential) return F.auth.signInWithCredential(e.credential);
        throw e;
      }) : F.auth.signInWithPopup(provider);
      return go.catch(function (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return F.auth.signInWithRedirect(provider);
        if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') R.toast('Sign-in didn\'t work. Try again.');
        throw e;
      });
    });
  }
  function signOut() { return (R.pushOff ? R.pushOff() : Promise.resolve()).then(fb).then(function (F) { return F.auth.signOut(); }); }
  // Online rooms need an account, but not a Google one: guests get a quiet anonymous one.
  function ensureUser() {
    return fb().then(function (F) { return F.auth.currentUser || F.auth.signInAnonymously().then(function (c) { return c.user; }); });
  }

  /* ---------- header button and account box ---------- */
  var acct = $('acctBtn');
  function myFace() { return R.friends && R.friends.mine() || user.photoURL; } // the picture they added, or their Google one
  function faceOf(l) { return P.face(l.icon, l[SPORT]) || (myFace() ? '<img src="' + esc(myFace()) + '" alt="" referrerpolicy="no-referrer">' : '<i class="ava">' + esc((nameOf(l) || '?')[0]) + '</i>'); }
  function renderAcct() {
    acct.hidden = false;
    if (signedIn()) {
      acct.classList.add('in');
      acct.innerHTML = faceOf(look) + '<span>' + esc(nameOf(look)) + '</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
      acct.title = 'Your profile';
    } else {
      acct.classList.remove('in');
      acct.innerHTML = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg><span>Sign in</span>';
      acct.title = 'Sign in with Google';
    }
  }

  /* ---------- your look: name, icon, favorite team in each sport, and title. On this device and in the account; the newest wins ---------- */
  var LOOK = 'rnd-look', SPORT = window.RND_SPORT, look = {}, lookFor = null, edit = null; // edit: the look being changed, until it's saved
  function myLook() { try { var l = JSON.parse(localStorage.getItem(LOOK)); return signedIn() && l && l.uid === user.uid ? l : {}; } catch (e) { return {}; } }
  // The name is the player's username, so no two people have the same one. l.name is how they typed it, with its capitals.
  function mine() { return R.friends && R.friends.me(); }
  function myName() { var me = mine(), typed = look.name || ''; return me ? (typed.toLowerCase() === me ? typed : me) : ''; }
  function nameOf(l) { return l === look ? myName() || firstName(user) : l.name ? P.nice(l.name) : 'Your name'; }
  var named = [submitPending], asked = false; // run once the player has a name: scores wait for it
  function gotName() { named.forEach(function (fn) { fn(); }); }
  function typedName(t) { keepLook(Object.assign({}, look, { name: t, uid: user.uid, at: Date.now() }), true); gotName(); }
  // Everyone who signs in gets asked for a name once a visit, between other things, until they have one.
  function askName() {
    if (asked || !signedIn() || $('tap') || $('lobby').hidden || document.querySelector('.modal:not([hidden])') || document.body.classList.contains('sheet-open')) return;
    asked = true; openEdit(true); $('acctBox').hidden = false;
  }
  function pickName() { openEdit(true); $('acctBox').hidden = false; }
  function keepLook(l, up) {
    look = l;
    try { localStorage.setItem(LOOK, JSON.stringify(l)); } catch (e) {}
    renderAcct();
    if (lookFor === l.uid && R.friends) R.friends.looked();
    if (up) fb().then(function (F) { return F.db.collection('users').doc(l.uid).set({ look: l }, { merge: true }); }).catch(function (e) { console.warn(e); });
  }
  function syncLook(saved) {
    if (saved && (saved.at || 0) > (look.at || 0)) keepLook(saved);
    else if (look.at && look.at > (saved && saved.at || 0)) keepLook(look, true);
  }
  function hasAll(list) { return list.every(function (b) { return badges[b[0]]; }); }
  function hasTitle(id) { return id === 'rookie' || (id === 'legend' ? hasAll(BADGES.slice(0, 10)) : id === 'goat' ? hasAll(BADGES) : !!badges[id]); }
  function canUse(kind, id) { var b = P.lock(kind, id); return !b || !!badges[b]; }
  // Up to three badges to show off, saved as 'win,s'. It can come from another player, so only ones we know.
  function pinned(t) { return String(t || '').split(','); }
  function pins(t) { return BADGES.filter(function (b) { return pinned(t).indexOf(b[0]) >= 0; }).slice(0, 3).map(function (b) { return '<span role="img" aria-label="' + b[2] + ' badge" title="' + b[2] + '">' + b[1] + '</span>'; }).join(''); }
  function myPins(t) { return pinned(t).filter(function (k) { return badges[k]; }); }
  function titleOf(l) { return P.title(l.title && hasTitle(l.title) ? l.title : 'rookie'); }
  // What the others in an online room see next to your name.
  function seatLook() { return signedIn() ? { icon: look.icon || '', team: P.team(look[SPORT]), title: hasTitle(look.title) ? look.title : 'rookie', ring: look.ring || '', style: look.style || '', line: look.line || '', pins: myPins(look.pins).join() } : {}; }

  // The card at the top, in the favorite team's colors
  function shell(ring, style, team, face, inner) {
    var t = P.team(team), c = t && FNG_TEAMS[t], vars = c ? FNG.teamTheme(c[3], c[4]) : {};
    return '<div class="pf-card' + P.ring(ring) + P.style(style) + '" style="' + Object.keys(vars).map(function (k) { return k + ':' + vars[k]; }).join(';') + '">' + face + '<div>' + inner + '</div>' + P.logo(t) + '</div>';
  }
  function fan(t) { t = P.team(t); return t ? '<small>' + esc(R.teamName(t)) + ' fan</small>' : ''; }
  function card(l) {
    return shell(l.ring, l.style, l[SPORT], faceOf(l), '<h2 id="acctT">' + esc(nameOf(l)) + '</h2><b class="pf-title">' + titleOf(l) + '</b>' + fan(l[SPORT]) + (pins(l.pins) ? '<p class="pins">' + pins(l.pins) + '</p>' : ''));
  }
  function bestTeam(t) {
    if (!t) return '<h3>Best team</h3><p class="muted">Only Hard mode drafts against CPUs or in an online room count. Finish one and your team shows here.</p>';
    var vs = [[t.vs.people, 'player'], [t.vs.cpus, 'CPU']].filter(function (x) { return x[0]; }).map(function (x) { return x[0] + '\u00a0' + x[1] + (x[0] > 1 ? 's' : ''); }).join(', ');
    return '<h3>Best team <span>Hard mode · ' + fmt(t.points) + ' pts · vs\u00a0' + esc(vs) + (t.era ? ' · ' + esc(t.era) : '') + ' · ' + esc(t.grade) + ' grade</span></h3><ul class="pf-team">' + t.picks.map(function (p) { return '<li><small>' + esc(p.s) + '</small><b>' + esc(p.n) + '</b></li>'; }).join('') + '</ul>';
  }
  function badgeRow(got) { return '<h3>Badges <span>' + got.length + ' of ' + BADGES.length + '</span></h3><p class="pf-badges">' + (got.map(function (b) { return '<span role="img" title="' + b[2] + '" aria-label="' + b[2] + '">' + b[1] + '</span>'; }).join('') || '<small>Finish a draft to earn your first.</small>') + '</p>'; }
  // Stats, best team and badges for friends (friends.js saves and reads them, as cards/{uid}). Your Google name and the rest of your account stay private.
  function myCard() { var c = { badges: BADGES.map(function (b) { return b[0]; }).filter(function (k) { return badges[k]; }).join() }; c[SPORT] = P.packCard(stats, vsTop(stats)); return c; }
  function cardHTML(c) {
    var s = P.readCard(c[SPORT]), ids = String(c.badges || '').split(','), got = BADGES.filter(function (b) { return ids.indexOf(b[0]) >= 0; });
    if (s) s.daily.streak = streakOf(s.daily);
    return (s ? '<h3>' + SPORT.toUpperCase() + ' stats</h3>' + statTiles(s) + (s.hardTop ? bestTeam(s.hardTop) : '') : '') + (got.length ? badgeRow(got) : '');
  }
  function openProfile() {
    var got = BADGES.filter(function (b) { return badges[b[0]]; });
    edit = null;
    $('acctIn').innerHTML = card(look) + '<button type="button" class="ghost pf-edit" id="pfEdit">Edit profile</button>' + statTiles(stats) + bestTeam(vsTop(stats)) + badgeRow(got) +
      '<small class="pf-note">Your stats and daily scores are saved to this account. <a href="privacy.html">What\'s saved</a></small>' +
      '<button type="button" class="linkish" id="acctBell" data-bell="open" hidden>🔔 Notifications</button>' + '<div class="again"><button class="ghost" type="button" id="signOutBtn">Sign out</button><button class="btn" type="button" data-close>Done</button></div>';
    $('acctBox').hidden = false;
    if (R.bell) R.bell();
  }
  function choice(kind, id, on, html, label, off) { return '<button type="button" data-pf="' + kind + '" data-v="' + id + '" aria-pressed="' + on + '"' + (label ? ' aria-label="' + esc(label) + '" title="' + esc(label) + '"' : '') + (off ? ' disabled' : '') + '>' + html + '</button>'; }
  // A row of choices with names, and what to do for the ones that come with a badge
  function options(kind, list, how, none) {
    return '<div class="pf-titles">' + (none ? choice(kind, '', !edit[kind], '<b>' + none + '</b>') : '') + Object.keys(list).map(function (k) {
      var ok = canUse(kind, k), b = P.lock(kind, k);
      return choice(kind, k, edit[kind] === k, '<b>' + list[k] + '</b>' + (b ? '<small>' + (ok ? '' : '🔒 ') + how[b] + '</small>' : ''), '', !ok);
    }).join('') + '</div>';
  }
  function openEdit(first) {
    var want = String(look.name || firstName(user)).normalize('NFKD').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
    edit = Object.assign({}, look, { name: myName() || want });
    var how = { rookie: 'Yours from the start', legend: 'Earn the first 10 badges', goat: 'Earn every badge' }; BADGES.forEach(function (b) { how[b[0]] = b[3]; });
    var t = P.team(edit[SPORT]), now = hasTitle(edit.title) ? edit.title : 'rookie';
    $('acctIn').innerHTML = '<div id="pfCard">' + card(edit) + '</div>' + (first ? '<p class="pf-first"><b>Pick your player name.</b> Nobody else can have the same one. It shows in online rooms and on the leaderboards.</p>' : '') +
      '<label class="field"><span>Player name</span><input id="pfName" maxlength="16" autocapitalize="words" autocomplete="off" autocorrect="off" spellcheck="false" value="' + esc(edit.name) + '"></label><p class="fr-note">3 to 16 letters, numbers or underscores. Friends add you with it too.</p><p class="fr-msg bad" id="pfErr" aria-live="polite"></p>' +
      '<h3>Icon</h3><div class="pf-icons">' + choice('icon', '', !edit.icon, myFace() ? '<img src="' + esc(myFace()) + '" alt="" referrerpolicy="no-referrer">' : esc(nameOf(edit)[0]), 'My picture') +
        Object.keys(P.ICONS).filter(function (k) { return !P.lock('icon', k); }).map(function (k) { return choice('icon', k, edit.icon === k, P.icon(k, t), k); }).join('') + '</div>' +
      '<h3>Icons you earn</h3>' + options('icon', Object.keys(P.EARN.icon).reduce(function (o, k) { o[k] = '<i aria-label="' + k + '">' + P.icon(k) + '</i>'; return o; }, {}), how) +
      '<h3>Ring</h3>' + options('ring', P.RINGS, how, 'Team color') +
      '<h3>Card style</h3>' + options('style', P.STYLES, how, 'Plain') +
      '<h3>Favorite ' + (NBA ? 'NBA' : 'NFL') + ' team</h3><div class="pf-icons pf-logos">' + choice(SPORT, '', !t, 'None') +
        Object.keys(FNG_TEAMS).map(function (k) { return choice(SPORT, k, t === k, '<img src="' + RND_LOGO(k) + '" alt="" loading="lazy">', R.teamName(k)); }).join('') + '</div>' +
      '<h3>Title</h3><div class="pf-titles">' + Object.keys(P.TITLES).map(function (k) { var ok = hasTitle(k); return choice('title', k, now === k, '<b>' + P.TITLES[k] + '</b><small>' + (ok ? '' : '🔒 ') + how[k] + '</small>', '', !ok); }).join('') + '</div>' +
      '<h3>Badges to show off <span>up to 3</span></h3>' + (BADGES.some(function (b) { return badges[b[0]]; }) ? '<div class="pf-icons">' + BADGES.filter(function (b) { return badges[b[0]]; }).map(function (b) { return choice('pin', b[0], pinned(edit.pins).indexOf(b[0]) >= 0, b[1], b[2]); }).join('') + '</div>' : '<p class="fr-note">Finish a draft to earn your first.</p>') +
      '<h3>Walk-in line</h3><p class="fr-note">Shows with your favorite team\'s animation when you join an online room.</p>' + options('line', P.LINES, how, 'None') +
      '<div class="again pf-save"><button class="ghost" type="button" id="pfBack">Cancel</button><button class="btn" type="button" id="pfSave">Save</button></div>';
    $('acctBox').querySelector('.panel').scrollTop = 0;
  }
  function saveLook() {
    var name = $('pfName').value.trim().replace(/^@/, ''), l = edit, id = user.uid, b = $('pfSave');
    if (!R.friends || mine() === undefined) { $('pfErr').textContent = 'Still connecting. Try again in a moment.'; return; }
    b.disabled = true;
    R.friends.saveName(name).then(function () {
      if (!user || user.uid !== id) return;
      l.name = name; l.uid = id; l.at = Date.now();
      keepLook(l, true); gotName(); R.toast('Profile saved');
      if (edit === l) openProfile();
    }).catch(function (e) { b.disabled = false; $('pfErr').textContent = e.message; $('pfName').focus(); });
  }
  $('acctIn').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'pfEdit') openEdit();
    else if (b.id === 'pfBack') openProfile();
    else if (b.id === 'pfSave') saveLook();
    else if (b.getAttribute('data-pf') === 'pin') {
      var id = b.getAttribute('data-v'), on = myPins(edit.pins), i = on.indexOf(id);
      if (i >= 0) on.splice(i, 1); else if (on.length < 3) on.push(id); else { R.toast('Three at most. Tap one to take it off first.'); return; }
      edit.pins = on.join(); b.setAttribute('aria-pressed', String(i < 0)); $('pfCard').innerHTML = card(edit);
    } else if (b.hasAttribute('data-pf')) {
      edit[b.getAttribute('data-pf')] = b.getAttribute('data-v');
      [].forEach.call($('acctIn').querySelectorAll('[data-pf="' + b.getAttribute('data-pf') + '"]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('pfCard').innerHTML = card(edit);
      [].forEach.call($('acctIn').querySelectorAll('[data-pf="icon"] > svg'), function (x) { var b = x.parentNode; b.innerHTML = P.icon(b.getAttribute('data-v'), edit[SPORT]); }); // in the new team's colors
    }
  });
  $('acctIn').addEventListener('input', function (e) { if (e.target.id !== 'pfName') return; edit.name = e.target.value.trim(); $('pfErr').textContent = ''; $('pfCard').innerHTML = card(edit); });
  $('acctIn').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'pfName') saveLook(); });
  acct.addEventListener('click', function () { if (signedIn()) openProfile(); else signIn().catch(function () {}); });
  document.addEventListener('click', function (e) {
    if (e.target.id === 'signOutBtn') { signOut().then(function () { $('acctBox').hidden = true; R.toast('Signed out'); }); return; }
    var m = e.target.closest('.modal');
    if (!m || !/^(acctBox|boardBox)$/.test(m.id)) return;
    if (e.target === m || e.target.closest('[data-close]')) m.hidden = true;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ['acctBox', 'boardBox'].forEach(function (id) { $(id).hidden = true; }); });

  /* ---------- stats: on this device, and in the account when signed in ---------- */
  // each sport keeps its own stats and leaderboard: NBA ones are saved as statsNba and daily/<day>-nba
  var NBA = window.RND_SPORT === 'nba', SKEY = RND_KEY('rnd-stats-v1'), SFIELD = NBA ? 'statsNba' : 'stats', ORDER = 'SABCDF';
  function boardDay(day) { return NBA ? day + '-nba' : day; }
  function blank() { return { games: 0, wins: 0, best: 0, bestGrade: '', grades: {}, daily: { played: 0, streak: 0, bestStreak: 0, last: '', best: 0 } }; }
  var stats = (function () { try { var s = JSON.parse(localStorage.getItem(SKEY)); return s && s.daily ? s : blank(); } catch (e) { return blank(); } })();
  function better(a, b) { if (!a) return b || ''; if (!b) return a; return ORDER.indexOf(a) <= ORDER.indexOf(b) ? a : b; }
  function vsTop(s) { return s.hardTop && s.hardTop.vs ? s.hardTop : null; } // one without opponents is from before they counted
  function merge(a, b) {
    var m = blank(), ta = vsTop(a), tb = vsTop(b);
    m.games = Math.max(a.games, b.games); m.wins = Math.max(a.wins, b.wins); m.best = Math.max(a.best, b.best);
    m.bestGrade = better(a.bestGrade, b.bestGrade);
    ORDER.split('').forEach(function (g) { var n = Math.max((a.grades || {})[g] || 0, (b.grades || {})[g] || 0); if (n) m.grades[g] = n; });
    var da = a.daily || blank().daily, db = b.daily || blank().daily, late = (da.last || '') >= (db.last || '') ? da : db;
    var top = !tb || ta && ta.points >= tb.points ? ta : tb; if (top) m.hardTop = top; // the database refuses undefined
    if (a.top || b.top) m.top = a.top || b.top; // the best team from before only Hard mode counted: kept, never shown
    if (a.themes || b.themes) m.themes = Object.assign({}, a.themes, b.themes);
    m.daily = { played: Math.max(da.played, db.played), streak: late.streak, last: late.last, bestStreak: Math.max(da.bestStreak, db.bestStreak), best: Math.max(da.best, db.best) };
    return m;
  }
  function saveStats() {
    try { localStorage.setItem(SKEY, JSON.stringify(stats)); } catch (e) {}
    renderStats();
    if (R.friends) R.friends.carded();
    if (signedIn()) fb().then(function (F) {
      F.db.collection('users').doc(user.uid).set({ name: user.displayName || '', photo: user.photoURL || '', [SFIELD]: stats, updated: F.FieldValue.serverTimestamp() }, { merge: true }).then(function () { if (R.dailySaved) R.dailySaved(); }).catch(function (e) { console.warn(e); });
    });
  }
  function syncStats(F) {
    return F.db.collection('users').doc(user.uid).get().then(function (d) {
      if (d.exists && d.data()[SFIELD]) stats = merge(stats, d.data()[SFIELD]);
      saveStats();
      syncLook(d.exists && d.data().look);
      lookFor = user.uid; if (R.friends) R.friends.looked();
      var had = d.exists && d.data().badges || {}, more = Object.keys(badges).some(function (k) { return !had[k]; });
      Object.keys(had).forEach(function (k) { badges[k] = Math.min(badges[k] || Infinity, had[k]); });
      keepBadges(more); backfill(); fresh = []; renderStats();
    }).catch(function (e) { console.warn(e); });
  }
  function dayBefore(day) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); // in UTC throughout, or places far ahead of it (New Zealand) land two days back
    return d.toISOString().slice(0, 10); }
  function streakOf(d) { var t = todayDay(); return d.last === t || d.last === dayBefore(t) ? d.streak : 0; } // over once a day is missed
  function statTiles(s) {
    var tiles = [[s.games, 'Drafts'], [s.wins, 'Wins'], [s.best ? fmt(s.best) : '–', 'Best score'], [s.bestGrade || '–', 'Best grade'], [s.daily.streak, 'Daily streak']];
    return '<div class="stat-tiles">' + tiles.map(function (t) { return '<div><b>' + t[0] + '</b><span>' + t[1] + '</span></div>'; }).join('') + '</div>';
  }
  /* ---------- badges: the same set for both sports, on this device and in the account ---------- */
  var BKEY = 'rnd-badges', BADGES = [
    ['first', '🏈', 'First draft', 'Finish a draft'],
    ['win', '🏆', 'Winner', 'Win a draft'],
    ['s', '💎', 'S grade', 'Get an S grade: nearly every point, with no weak picks'],
    ['hardcpu', '🤖', 'Bot beater', 'Beat a CPU set to Hard'],
    ['hardmode', '🧠', 'Big brain', 'Win a draft in Hard mode, with no stats showing'],
    ['friend', '🤝', 'Bragging rights', 'Win an online draft against a friend'],
    ['king', '👑', 'The king', 'Have the most wins of all your friends'],
    ['streak', '🔥', 'On fire', 'Play the daily challenge 7 days in a row'],
    ['both', '🌟', 'Two-sport star', 'Finish a draft in both NFL and NBA'],
    ['regular', '🎖️', 'Regular', 'Finish 25 drafts'],
    // the Legend title takes the ten above, so new ones go below here
    ['steal', '🥷', 'Thief', 'Steal a player in an online draft'],
    ['beat', '🌪️', 'Beat that', 'Beat the score on a friend\'s Beat my draft link'],
    ['theme', '🎪', 'Theme winner', 'Win a themed draft'],
    ['week', '📅', 'All seven', 'Finish a themed draft from every day of the week'],
    ['rival', '⚔️', 'Own a rival', 'Beat the same friend 5 times'],
    ['blowout', '💥', 'Blowout', 'Win by more than 20%'],
    ['clutch', '🧊', 'Photo finish', 'Win by less than 1%'],
    ['crowd', '🏟️', 'Full house', 'Win a draft with 8 or more teams'],
    ['dynasty', '🏰', 'Dynasty', 'Win 25 drafts'],
    ['hundred', '💯', '100 drafts', 'Finish 100 drafts']
  ];
  var badges = (function () { try { return JSON.parse(localStorage.getItem(BKEY)) || {}; } catch (e) { return {}; } })(), fresh = [], picked = null;
  function other(k) { try { return JSON.parse(localStorage.getItem(NBA ? 'rnd-stats-v1' : 'rnd-nba-stats-v1'))[k] || 0; } catch (e) { return 0; } }
  function keepBadges(up) {
    try { localStorage.setItem(BKEY, JSON.stringify(badges)); } catch (e) {}
    if (up && signedIn()) fb().then(function (F) { return F.db.collection('users').doc(user.uid).set({ badges: badges }, { merge: true }); }).catch(function (e) { console.warn(e); });
  }
  // Earn one. Returns whether it's new.
  function badge(id) {
    if (badges[id]) return false;
    badges[id] = Date.now(); fresh.push(id); keepBadges(true); renderStats(); if (R.friends) R.friends.carded();
    return true;
  }
  // What else a badge opens up: ", new ring, new card style"
  function gifts(id) {
    return [['icon', 'icon'], ['ring', 'ring'], ['style', 'card style']].filter(function (k) { return Object.keys(P.EARN[k[0]]).some(function (x) { return P.EARN[k[0]][x] === id; }); }).map(function (k) { return ', new ' + k[1]; }).join('');
  }
  // The ones the saved stats already prove, for people who played before there were badges.
  function backfill() {
    var all = stats.games + other('games'), days = Object.assign({}, other('themes'), stats.themes);
    [['first', all], ['win', stats.wins], ['s', (stats.grades || {}).S], ['streak', stats.daily.bestStreak >= 7], ['both', stats.games && other('games')], ['regular', all >= 25], ['hundred', all >= 100], ['dynasty', stats.wins + other('wins') >= 25], ['week', Object.keys(days).length === 7]].forEach(function (x) { if (x[1]) badge(x[0]); });
  }
  // How far along a badge that counts something is: [have, need]
  function goal(id) {
    var all = stats.games + other('games'), x = { regular: [all, 25], hundred: [all, 100], dynasty: [stats.wins + other('wins'), 25], streak: [stats.daily.streak, 7], week: [Object.keys(Object.assign({}, other('themes'), stats.themes)).length, 7], both: [(stats.games ? 1 : 0) + (other('games') ? 1 : 0), 2] }[id];
    return x && [Math.min(x[0], x[1]), x[1]];
  }
  function badgeGrid() {
    var got = BADGES.filter(function (b) { return badges[b[0]]; }).length, next = BADGES.filter(function (b) { return !badges[b[0]]; })[0], show = BADGES.filter(function (b) { return b[0] === picked; })[0] || next;
    var on = show && badges[show[0]], g = show && !on && goal(show[0]);
    // the one you tapped, or the next to earn, gets the big stand beside the shelves
    var stand = '<div class="bd-show' + (on || !show ? ' got' : '') + '" aria-live="polite"><i aria-hidden="true">' + (show ? show[1] : '🐐') + '</i><div><small>' + (!show ? 'All ' + BADGES.length : on ? 'Earned' : picked ? 'To earn it' : 'Next up') + '</small><b>' + (show ? show[2] : 'You have them all') + '</b><p>' + (show ? show[3] + '.' : 'Respect.') + '</p>' +
      (g ? '<span class="bd-bar"><u style="width:' + g[0] / g[1] * 100 + '%"></u></span><em>' + g[0] + ' of ' + g[1] + '</em>' : '') + '</div></div>';
    return '<div class="case"><h3 class="bd-h">Trophy case <span>' + got + ' of ' + BADGES.length + ' badges</span></h3>' + stand + '<div class="badges">' + BADGES.map(function (b) {
      return '<button type="button" data-badge="' + b[0] + '" class="' + (badges[b[0]] ? 'got' : '') + (show === b ? ' on' : '') + '" aria-label="' + b[2] + (badges[b[0]] ? ', earned' : ', not earned yet') + '"><i aria-hidden="true">' + b[1] + '</i><span>' + b[2] + '</span></button>';
    }).join('') + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-badge]'); if (!b) return;
    picked = b.getAttribute('data-badge'); renderStats();
    var again = document.querySelector('[data-badge="' + picked + '"]'); if (again) again.focus({ preventScroll: true });
  });
  R.badge = badge;

  function renderStats() {
    var box = $('myStats');
    if (!box) return;
    box.innerHTML = (stats.games ? '<div class="sboard"><h2 id="statsT">Your stats</h2>' + statTiles(stats) + '</div>' : '<h2 id="statsT" class="vh">Things to earn</h2>') + badgeGrid() +
      (signedIn() ? '' : '<p><button type="button" class="linkish" id="statsSign">Sign in with Google</button> to keep ' + (stats.games ? 'them' : 'your badges and stats') + ' on every device and get on the daily leaderboard.</p>');
  }
  document.addEventListener('click', function (e) { if (e.target.id === 'boardName') { $('boardBox').hidden = true; pickName(); } if (e.target.id === 'statsSign' || e.target.id === 'boardSign') signIn().catch(function () {}); });
  backfill(); fresh = [];
  renderStats();
  onUser(renderStats);

  /* ---------- who "me" is on this device: the one person playing, or my seat online ---------- */
  function me(G) {
    var mine = G.participants.filter(function (p) { return !p.isAi && !(H.away && H.away(p)); });
    return mine.length === 1 ? mine[0] : null;
  }

  H.only = function () { return R.G ? me(R.G) : null; }; // the one person playing on this phone
  R.renderAcct = renderAcct;
  var firstDaily = false;
  var prevStart = H.start;
  H.start = function (G) {
    firstDaily = !!(R.setup.daily && !R.dailyDone(R.setup.daily.day));
    if (prevStart) prevStart(G);
  };

  /* ---------- after every draft: stats, the daily leaderboard, a result to share ---------- */
  var prevFinish = H.finish;
  H.finish = function (st) {
    if (prevFinish) prevFinish(st);
    var G = R.G, who = me(G), row = who && st.filter(function (r) { return r.participant === who; })[0];
    if (!row || R.setup.weekly) return; // a weekly team has no score yet
    var rev = G.review(who), share = Math.floor(rev.share * 100);
    stats.games++;
    if (G.participants.length > 1 && row.place === 1 && !st.tie) stats.wins++;
    stats.best = Math.max(stats.best, row.points);
    var cpus = G.participants.filter(function (p) { return p.isAi; }).length, others = G.participants.length - 1 - cpus;
    // Best team: Hard mode with all its fixed settings, against CPUs on your own or anyone in an online room
    if (R.hardPlay && (R.isOnline && R.isOnline() ? cpus + others : cpus && !others) && (!vsTop(stats) || row.points > stats.hardTop.points)) stats.hardTop = { points: row.points, vs: { people: others, cpus: cpus }, era: R.era(), grade: rev.grade, picks: Object.keys(who.roster.slots).filter(function (s) { return who.roster.slots[s]; }).map(function (s) { return { s: R.sl(s), n: R.full(who.roster.slots[s]) }; }) };
    stats.grades[rev.grade] = (stats.grades[rev.grade] || 0) + 1;
    stats.bestGrade = better(stats.bestGrade, rev.grade);
    if (firstDaily) {
      var d = stats.daily, day = R.setup.daily.day;
      d.played++; d.streak = d.last === dayBefore(day) ? d.streak + 1 : 1; d.last = day;
      d.bestStreak = Math.max(d.bestStreak, d.streak); d.best = Math.max(d.best, row.points);
      submitScore({ day: day, points: row.points, grade: rev.grade, share: share });
    }
    if (R.setup.theme) (stats.themes = stats.themes || {})[new Date(R.setup.theme + 'T12:00:00Z').getUTCDay()] = 1;
    saveStats();
    var won = G.participants.length > 1 && row.place === 1 && !st.tie, humans = G.participants.filter(function (p) { return !p.isAi; }).length;
    fresh = []; badge('first'); backfill();
    if (rev.grade === 'S') badge('s');
    if (won && G.cpu === 'hard' && G.participants.some(function (p) { return p.isAi; })) badge('hardcpu');
    if (won && R.setup.hard) badge('hardmode');
    if (won && (R.setup.beat || R.isOnline && R.isOnline()) && humans > 1) badge('friend');
    P.earned({ won: won, gap: won ? (row.points - st[1].points) / row.points : 0, teams: G.participants.length, theme: !!R.setup.theme,
      beat: !!R.setup.beat && !(user && user.uid === R.setup.beat.uid), stole: G.log.some(function (e) { return e.participant === who && e.stole; }) }).forEach(badge);
    if (fresh.length) {
      var b = document.createElement('div'); b.className = 'new-badges';
      b.innerHTML = BADGES.filter(function (x) { return fresh.indexOf(x[0]) >= 0; }).map(function (x) { return '<p><i aria-hidden="true">' + x[1] + '</i><span><small>New badge</small><b>' + x[2] + '</b><small>New title: ' + P.TITLES[x[0]] + gifts(x[0]) + '</small></span></p>'; }).join('');
      $('winner').appendChild(b);
    }
    addShareBar(G, who, row, rev, share, st);
  };

  // squares for the share text: green = the best pick that roll offered, yellow = close, red = a miss
  function squares(G, who) {
    return G.log.filter(function (e) { return e.participant === who && !e.void; }).map(function (e) {
      if (!e.next || e.player.points >= e.next.points) return '🟩';
      return e.player.points >= e.next.points * 0.8 ? '🟨' : '🟥';
    }).join('');
  }
  function link() { return location.origin + location.pathname.replace(/index\.html$/, '') + (NBA ? '?sport=nba' : ''); }
  function addShareBar(G, who, row, rev, share, st) {
    var daily = R.setup.daily, won = G.participants.length > 1 && row.place === 1 && !st.tie;
    var text = daily
      ? 'Roll & Draft ' + (NBA ? '🏀 ' : '') + 'daily · ' + R.dayText(daily.day) + '\n' + rev.grade + ' grade · ' + fmt(row.points) + ' pts (' + share + '%)\n' + squares(G, who) + '\n' + link()
      : 'Roll & Draft ' + (NBA ? '🏀 ' : '') + '· ' + fmt(row.points) + ' pts, ' + rev.grade + ' grade' + (R.setup.hard ? ' on hard mode' : '') + (won ? ', and I won' : '') + '\n' + squares(G, who) + '\n' + link();
    var bar = document.createElement('div');
    bar.className = 'sharebar';
    bar.innerHTML = '<pre aria-label="Your result">' + esc(text) + '</pre><div class="again">' + (!daily && R.beat ? '<button class="btn" type="button" data-beat="send">Challenge a friend</button><button class="ghost"' : '<button class="btn"') + ' type="button" id="shareText">Share result</button>' + (R.clip ? '<button class="ghost" type="button" id="clipBtn">Make a clip</button>' : '') + '<button class="ghost" type="button" data-share="' + who.id + '">Team picture</button>' + (daily ? '<button class="ghost" type="button" id="shareBoard">Leaderboard</button>' : '') + '</div>';
    $('winner').appendChild(bar);
    $('shareText').addEventListener('click', function () {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ text: text }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { R.toast('Copied. Paste it anywhere.'); }, function () { R.toast('Couldn\'t copy. Select the text above instead.'); });
    });
    if (daily) $('shareBoard').addEventListener('click', function () { openBoard(daily.day); });
  }

  /* ---------- daily leaderboard: everyone's first try, top 50 ---------- */
  var PKEY = RND_KEY('rnd-daily-pending');
  function submitScore(s) {
    if (!signedIn() || !myName()) { try { localStorage.setItem(PKEY, JSON.stringify(s)); } catch (e) {} return; } // sent once they have a name
    fb().then(function (F) {
      return F.db.collection('daily').doc(boardDay(s.day)).collection('scores').doc(user.uid).set({
        name: myName(), photo: P.pack(look.icon, look[SPORT], user.photoURL), points: Math.round(s.points * 10) / 10, grade: s.grade, share: s.share, at: F.FieldValue.serverTimestamp()
      });
    }).then(function () { try { localStorage.removeItem(PKEY); } catch (e) {} }).catch(function () { /* already on the board today: the first try is the one that counts */ });
  }
  function submitPending() {
    try { var s = JSON.parse(localStorage.getItem(PKEY)); if (s && s.day === todayDay()) submitScore(s); else localStorage.removeItem(PKEY); } catch (e) {}
  }
  // Friends: the same scores, for just the people you've added, and who still has to play.
  var boardOf = null, boardFor = null;
  function friendsBoard(day, pals) {
    return fb().then(function (F) {
      var col = F.db.collection('daily').doc(boardDay(day)).collection('scores');
      return Promise.all(Object.keys(pals).map(function (u) { return col.doc(u).get().then(function (d) { return { uid: u, name: pals[u], x: d.exists ? d.data() : null }; }); }));
    }).then(function (all) {
      var rows = all.filter(function (r) { return r.x; }).sort(function (a, b) { return b.x.points - a.x.points; }), rest = all.filter(function (r) { return !r.x; });
      return '<ol class="lboard">' + rows.map(function (r, i) {
        var l = P.row(r.x);
        return '<li' + (r.uid === user.uid ? ' class="me"' : '') + '><span class="rk">' + (i + 1) + '</span>' + (P.face(l.icon, l.team) || R.friends.face(r.uid)) + '<b>@' + esc(r.name) + '</b>' + P.logo(l.team) + '<span class="gd">' + esc(r.x.grade || '') + '</span><span class="pt">' + fmt(r.x.points || 0) + '</span></li>';
      }).join('') + rest.map(function (r) {
        return '<li class="wait"><span class="rk">–</span>' + R.friends.face(r.uid) + '<b>@' + esc(r.name) + '</b><small>' + (r.uid === user.uid ? 'Your turn' : 'Not yet') + '</small></li>';
      }).join('') + '</ol>' + (all.length < 2 ? '<p class="muted"><button type="button" class="linkish" data-fr="open">Add friends</button> to see how you stack up.</p>' : '');
    });
  }
  $('boardIn').addEventListener('click', function (e) {
    var b = e.target.closest('[data-board]');
    if (e.target.closest('[data-fr]')) $('boardBox').hidden = true;
    if (b) { boardOf = b.getAttribute('data-board'); openBoard(boardFor); }
  });
  function openBoard(day) {
    day = boardFor = day || todayDay();
    var pals = R.friends && R.friends.names(), of = pals ? boardOf || (Object.keys(pals).length > 1 ? 'friends' : 'all') : 'all';
    var tabs = pals ? '<div class="qseg board-tabs">' + [['friends', 'Friends'], ['all', 'Everyone']].map(function (t) { return '<button type="button" data-board="' + t[0] + '" aria-pressed="' + (t[0] === of) + '">' + t[1] + '</button>'; }).join('') + '</div>' : '';
    var ask = openBoard.n = (openBoard.n || 0) + 1; // a slow answer never replaces a newer one
    function put(html) { if (ask === openBoard.n) $('boardIn').innerHTML = tabs + html; }
    $('boardT').textContent = 'Daily leaderboard · ' + R.dayText(day);
    put('<p class="muted">Loading…</p>');
    $('boardBox').hidden = false;
    (of === 'friends' ? friendsBoard(day, pals).then(put) : fb().then(function (F) {
      return F.db.collection('daily').doc(boardDay(day)).collection('scores').orderBy('points', 'desc').limit(50).get();
    }).then(function (q) {
      var rows = q.docs.map(function (d) { var x = d.data(); x.uid = d.id; return x; });
      var mine = user && rows.filter(function (r) { return r.uid === user.uid; })[0];
      put((rows.length ? '<ol class="lboard">' + rows.map(function (r, i) {
        var l = P.row(r);
        return '<li' + (mine === r ? ' class="me"' : '') + '><span class="rk">' + (i + 1) + '</span>' + (P.face(l.icon, l.team) || (l.photo ? '<img src="' + esc(l.photo) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : '<i></i>')) +
          '<b>' + esc(l.name) + '</b>' + P.logo(l.team) + '<span class="gd">' + esc(r.grade || '') + '</span><span class="pt">' + fmt(r.points || 0) + '</span></li>';
      }).join('') + '</ol>' : '<p class="muted">Nobody\'s on the board yet today. Be the first.</p>') +
        (signedIn() ? (mine ? '' : !myName() ? '<p class="muted"><button type="button" class="linkish" id="boardName">Pick a player name</button> to put your score on the board.</p>' : '<p class="muted">Play today\'s challenge to get on the board. Your first try is the one that counts.</p>')
          : '<p class="muted"><button type="button" class="linkish" id="boardSign">Sign in with Google</button> to put your score on the board.</p>'));
    })).catch(function () { put('<p class="muted">The leaderboard couldn\'t load. Check your connection and try again.</p>'); });
  }
  $('boardBtn').addEventListener('click', function () { openBoard(); });

  /* ---------- stat lines: tap a player to see the numbers behind his points ---------- */
  var LINES = window.FNG_LINES || {};
  function lineFor(p) {
    if (p.season && p.season !== (window.FNG_DATA || {}).season) return null;
    var v = LINES[p.name + '|' + p.team];
    if (!v) return null;
    var n = function (x) { return Number(x).toLocaleString('en-US'); };
    var parts;
    switch (p.position) {
      case 'QB': parts = [n(v[0]) + ' pass yds', v[1] + ' pass TD', v[2] + ' INT', n(v[3]) + ' rush yds', v[4] + ' rush TD']; break;
      case 'RB': parts = [n(v[0]) + ' rush yds', v[1] + ' rush TD', v[2] + ' catches', n(v[3]) + ' rec yds', v[4] + ' rec TD']; break;
      case 'WR': case 'TE': parts = [v[0] + ' catches', n(v[1]) + ' yds', v[2] + ' TD'].concat(v[3] ? [n(v[3]) + ' rush yds'] : [], v[4] ? [v[4] + ' rush TD'] : []); break;
      case 'K': parts = [v[0] + '/' + v[1] + ' field goals', 'long ' + v[2], v[3] + '/' + v[4] + ' extra points']; break;
      case 'DST': parts = [v[0] + ' sacks', v[1] + ' INT', v[2] + ' fumble recoveries', v[3] + ' TD']; break;
      // NBA: [games, points, rebounds, assists, steals, blocks, turnovers], shown a game at a time
      case 'G': case 'F': case 'C':
        var g = v[0] || 1, a = function (x) { return (x / g).toFixed(1); };
        parts = [a(v[1]) + ' pts', a(v[2]) + ' reb', a(v[3]) + ' ast', a(v[4]) + ' stl', a(v[5]) + ' blk', 'in ' + v[0] + ' games']; break;
      default: return null;
    }
    return parts.join(' · ');
  }
  function playerById(id) {
    var G = R.G; if (!G) return null;
    for (var t in G.playersByTeam) { var hit = G.playersByTeam[t].filter(function (p) { return p.id === id; })[0]; if (hit) return hit; }
    return null;
  }
  ['optsList', 'myPicks'].forEach(function (id) { $(id).addEventListener('click', statLine); });
  function statLine(e) {
    var row = e.target.closest('.pl');
    if (!row || e.target.closest('button') || R.statsHidden()) return;
    var open = row.querySelector('.line');
    if (open) { open.remove(); return; }
    var p = playerById(row.getAttribute('data-id')); if (!p) return;
    var line = lineFor(p) || (p.games ? fmt(p.points) + ' points in ' + p.games + ' games, ' + fmt(p.points / p.games) + ' a game' : null);
    if (!line) return;
    var d = document.createElement('div'); d.className = 'line'; d.textContent = line;
    row.appendChild(d);
  }
  // the pick card gets the stat line too
  new MutationObserver(function () {
    var box = $('pickBox'), pts = box && box.querySelector('.pick-pts');
    if (!pts || R.statsHidden() || box.querySelector('.pick-line') || !R.G || !R.G.log.length) return;
    var p = R.G.log[R.G.log.length - 1].player, line = lineFor(p);
    if (!line) return;
    var d = document.createElement('div'); d.className = 'pick-line'; d.textContent = line;
    pts.insertAdjacentElement('afterend', d);
  }).observe($('pickBox'), { childList: true, subtree: true });

  /* ---------- install as an app ---------- */
  var deferred = null;
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; renderInstall(); });
  addEventListener('appinstalled', function () { deferred = null; renderInstall(); R.toast('Installed. Find Roll & Draft on your home screen.'); });
  function standalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone; }
  function ios() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function renderInstall() {
    var t = $('installTile');
    if (t) t.hidden = !!standalone(); // always offered, unless this already is the app
  }
  function extra(id, title, sub, btn) {
    var d = document.createElement('div');
    d.className = 'extra'; d.id = id;
    d.innerHTML = '<div><b>' + title + '</b><small>' + sub + '</small></div><button class="ghost" type="button">' + btn + '</button>';
    $('extras').appendChild(d);
    return d;
  }
  var tile = extra('installTile', 'Get the app', 'Put Roll & Draft on your home screen. It opens full screen, like any other app.', 'How to');
  // The steps for each kind of phone. It opens on the one you're holding, and you can switch to the other.
  var SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M7 10.5H5.5v10h13v-10H17"/></svg>', DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path style="stroke-width:4.5" d="M12 5v.01M12 12v.01M12 19v.01"/></svg>', PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>', OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var GUIDE = {
    ios: { steps: [[SHARE, 'Open this page in <b>Safari</b> and tap <b>Share</b>. Don&rsquo;t see it? Tap the <b>&bull;&bull;&bull;</b> button first.'], [PLUS, 'Scroll down and tap <b>Add to Home Screen</b>.'], [OK, 'Tap <b>Add</b>.']] },
    android: { steps: [[DOTS, 'Open this page in <b>Chrome</b> and tap the <b>three dots</b> at the top right.'], [PLUS, 'Tap <b>Add to Home screen</b> or <b>Install app</b>.'], [OK, 'Tap <b>Install</b>.']] }
  };
  function showGuide(k, focus) {
    var can = k === 'android' && deferred; // Chrome can install it with one tap
    $('acctIn').innerHTML = '<h2 id="acctT">Get the app</h2><p class="ig-sub">It&rsquo;s free and there&rsquo;s no app store. Pick your phone:</p>' +
      '<div class="qseg ig-tabs" role="group" aria-label="Your phone">' + [['ios', 'iPhone'], ['android', 'Android']].map(function (o) { return '<button type="button" data-os="' + o[0] + '" aria-pressed="' + (o[0] === k) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      (can ? '<button class="btn ig-now" type="button" id="igNow">Install now</button><p class="ig-sub">Or do it yourself:</p>' : '') +
      '<ol class="ig-steps">' + GUIDE[k].steps.map(function (s) { return '<li><i>' + s[0] + '</i><span>' + s[1] + '</span></li>'; }).join('') + '</ol>' +
      '<p class="ig-sub">Roll &amp; Draft is then on your home screen. If you opened this link inside Instagram, Snapchat or another app, open it in ' + (k === 'ios' ? 'Safari' : 'Chrome') + ' first.</p>' +
      '<button class="btn" type="button" data-close>Got it</button>';
    $('acctBox').hidden = false;
    if (focus) $('acctIn').querySelector('[data-os="' + k + '"]').focus();
  }
  $('acctIn').addEventListener('click', function (e) {
    var b = e.target.closest('[data-os]');
    if (b) showGuide(b.getAttribute('data-os'), true);
    else if (e.target.id === 'igNow' && deferred) {
      var d = deferred; deferred = null; // the browser lets each offer be used once
      d.prompt(); d.userChoice.then(function (c) { if (c.outcome === 'accepted') $('acctBox').hidden = true; else showGuide('android'); });
    }
  });
  tile.querySelector('button').addEventListener('click', function () { showGuide(/android/i.test(navigator.userAgent) || (deferred && !ios()) ? 'android' : 'ios'); });
  renderInstall();

  // for online.js and weekly.js
  R.app = { lineFor: lineFor, fb: fb, ensureUser: ensureUser, signIn: signIn, onUser: onUser, get user() { return user; }, signedIn: signedIn, firstName: firstName, name: myName, look: seatLook, get lookReady() { return signedIn() && lookFor === user.uid; }, pins: pins, shell: shell, fan: fan, card: myCard, cardHTML: cardHTML, named: named, gotName: gotName, typedName: typedName, askName: askName, pickName: pickName, extra: extra, openBoard: openBoard,
    games: function () { return stats.games; },
    streak: function () { return streakOf(stats.daily); },
    topToday: function () {
      var day = todayDay();
      return fb().then(function (F) { return F.db.collection('daily').doc(boardDay(day)).collection('scores').orderBy('points', 'desc').limit(1).get(); }).then(function (q) {
        var x = q.docs[0] && q.docs[0].data();
        return x ? { day: day, name: P.row(x).name, points: x.points || 0 } : null;
      });
    } };
})();
