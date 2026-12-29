/* Roll & Draft notifications: a friend's invite, and a warning before a daily streak runs out, even with the game closed.
   Each phone turns them on for itself. push/{uid} holds where to reach the account's phones and what each one wants;
   reminders/{uid} holds the time zone and streaks the evening reminder needs. api/ does the sending.
   The button stays hidden until the server has its key and the database rules are published. */
(function () {
  'use strict';
  var R = window.RND, A = R && R.app, menu = document.querySelector('.home-menu');
  if (!A || !menu || location.protocol !== 'https:' && !window.RND_PUSH_TEST) return;
  var $ = function (id) { return document.getElementById(id); };
  var BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2.5h-15zM10 21h4"/></svg>', HIDE = 'rnd-notify-later';
  var IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var able = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!able && !IOS) return;
  var key = null, ready = false, uid = null, mine = null, want = { inv: false, day: false }, busy = false;

  function bytes(s) { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); }
  function same(a, b) { a = new Uint8Array(a || []); return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function idOf(sub) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub.endpoint)).then(function (h) { return Array.from(new Uint8Array(h).slice(0, 10)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
  function current() { return able ? navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }) : Promise.resolve(null); }

  /* ---------- saving ---------- */
  function boxRef(F) { return F.db.collection('push').doc(uid); }
  function changeSubs(fn) {
    var id = uid;
    return A.fb().then(function (F) {
      return boxRef(F).get().then(function (d) {
        if (id !== uid) return;
        var subs = d.exists && d.data().subs || {}; fn(subs);
        var ids = Object.keys(subs).sort(function (a, b) { return (subs[b].at || 0) - (subs[a].at || 0); });
        ids.slice(5).forEach(function (k) { delete subs[k]; }); // the five phones used last
        return ids.length ? boxRef(F).set({ subs: subs }) : boxRef(F).delete();
      });
    });
  }
  function saveSub(sub) {
    var j = sub.toJSON();
    return idOf(sub).then(function (id) {
      return changeSubs(function (subs) { subs[id] = { endpoint: sub.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, inv: want.inv, day: want.day, at: Date.now() }; });
    });
  }
  function tz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'; } catch (e) { return 'America/New_York'; } }
  // Streaks come from the account, so both sports are covered whichever one is open.
  function saveDaily() {
    var id = uid;
    return A.fb().then(function (F) {
      return F.db.collection('users').doc(id).get().then(function (d) {
        if (id !== uid) return;
        var u = d.exists ? d.data() : {}, out = { tz: tz() };
        [['nfl', u.stats], ['nba', u.statsNba]].forEach(function (x) { var y = x[1] && x[1].daily; if (y && y.last) out[x[0]] = { last: y.last, streak: y.streak || 0 }; });
        return F.db.collection('reminders').doc(id).set(out, { merge: true });
      });
    });
  }
  // After a daily challenge, on any device: keep the saved streak current if this account asked for reminders.
  R.dailySaved = function () {
    if (!ready || !uid) return;
    A.fb().then(function (F) { return F.db.collection('reminders').doc(uid).get(); }).then(function (d) { if (d.exists) return saveDaily(); }).catch(function (e) { console.warn(e); });
  };
  // Signing out: this phone stops getting that account's messages.
  R.pushOff = function () {
    if (!uid || !mine) return Promise.resolve();
    var sub = mine, gone = idOf(sub).then(function (id) { return changeSubs(function (subs) { delete subs[id]; }); }).catch(function () {});
    mine = null; want = { inv: false, day: false };
    return Promise.race([gone, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { return sub.unsubscribe(); }).catch(function () {}).then(render);
  };

  function set(what, on) {
    if (busy) return;
    var old = { inv: want.inv, day: want.day };
    // asked for right in the tap: iPhones refuse otherwise
    var ask = on && Notification.permission !== 'granted' ? Notification.requestPermission() : Promise.resolve(Notification.permission);
    busy = true; want[what] = on; note(''); render();
    ask.then(function (p) {
      if (on && p !== 'granted') throw new Error(p === 'denied' ? 'blocked' : 'closed');
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) {
        if (s && !same(s.options && s.options.applicationServerKey, bytes(key))) return s.unsubscribe().then(function () { return null; });
        return s;
      }).then(function (s) { return s || (want.inv || want.day ? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }) : null); });
    }).then(function (s) {
      if (!s) { mine = null; return; }
      mine = s;
      if (want.inv || want.day) return saveSub(s).then(function () { if (want.day) return saveDaily(); });
      return idOf(s).then(function (id) { return changeSubs(function (subs) { delete subs[id]; }); }).then(function () { mine = null; return s.unsubscribe(); });
    }).then(function () { if (on) note('You\'re set. We\'ll let you know.'); }).catch(function (e) {
      want = old;
      if (e.message === 'closed') return;
      if (e.message !== 'blocked') console.warn(e);
      note(e.message === 'blocked' ? 'Notifications are blocked for this site. Allow them in your ' + (IOS ? 'iPhone\'s Settings under Notifications, Roll & Draft' : 'browser\'s site settings') + ', then try again.' : 'That didn\'t work. Check your connection and try again.');
    }).then(function () { busy = false; render(); });
  }

  /* ---------- the pop-up and its button on the main menu ---------- */
  var tile = document.createElement('div');
  tile.className = 'bellbar'; tile.id = 'bellBar'; tile.hidden = true;
  tile.innerHTML = '<button type="button" data-bell="open">' + BELL + '<span id="bellText"></span></button><button type="button" class="x" data-bell="later" aria-label="Hide this">×</button>';
  menu.appendChild(tile);
  var opt = document.createElement('div'); // the same thing in Settings, where it always stays
  opt.hidden = true; opt.className = 'no-theme';
  opt.innerHTML = '<h3>Notifications</h3><div class="opts"><div class="opt"><div><b id="setBellT"></b><small>Friend invites and streak reminders, even with the game closed.</small></div><button type="button" class="add" data-bell="open" id="setBell"></button></div></div>';
  $('more').appendChild(opt);
  var box = document.createElement('div');
  box.className = 'modal'; box.id = 'bellBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="bellT"><h2 id="bellT">Notifications</h2><div id="bellIn"></div><p class="fr-msg" id="bellNote" aria-live="polite"></p><div class="again"><button type="button" class="btn" data-bell="close">Done</button></div></div>';
  document.body.appendChild(box);
  function note(t) { $('bellNote').textContent = t; }
  function row(what, title, sub) { return '<button type="button" class="qhard" role="switch" data-bell="' + what + '" aria-checked="' + want[what] + '"><span class="qh-t"><b>' + title + '</b><small>' + sub + '</small></span><i class="qh-s" aria-hidden="true"></i></button>'; }
  function hidden() { try { return !!localStorage.getItem(HIDE); } catch (e) { return false; } }
  function render() {
    var on = want.inv || want.day, show = ready && !on && !hidden();
    if (tile.hidden !== !show) tile.hidden = !show;
    opt.hidden = !ready; $('setBellT').textContent = on ? 'On for this device' : 'Off for this device'; $('setBell').textContent = on ? 'Change' : 'Turn on';
    var t = 'Get friend invites and streak reminders'; if ($('bellText').textContent !== t) $('bellText').textContent = t;
    var acct = $('acctBell'); if (acct && acct.hidden !== !ready) acct.hidden = !ready;
    if (box.hidden) return;
    var html = !able ? '<p>On iPhone, notifications only work from your home screen:</p><ol class="bell-steps"><li>Tap <b>Share</b> in Safari, then <b>Add to Home Screen</b>.</li><li>Open Roll &amp; Draft from your home screen and sign in.</li><li>Tap the bell there.</li></ol><p class="fr-note">Needs iOS 16.4 or newer.</p>'
      : !uid ? '<p>Sign in so we know which invites and streak are yours.</p><div class="again"><button type="button" class="btn" data-bell="signin">Sign in with Google</button></div>'
      : '<div class="bell-rows">' + row('inv', 'Friend invites', 'When a friend invites you to a draft.') + row('day', 'Streak reminders', 'In the evening, if your daily streak is about to end. One a day at most.') + '</div><p class="fr-note">Only for this device. Turn them off here any time.</p>';
    var el = $('bellIn'); if (el.drawn !== html) {
      var at = document.activeElement && document.activeElement.getAttribute('data-bell'); el.innerHTML = html; el.drawn = html;
      var back = at && el.querySelector('[data-bell="' + at + '"]'); if (back) back.focus({ preventScroll: true });
    }
  }
  R.bell = render;
  R.bellReady = function () { return ready; };
  R.openBell = function () { note(''); box.hidden = false; render(); };
  document.addEventListener('click', function (e) {
    if (e.target === box) { box.hidden = true; return; }
    var b = e.target.closest('[data-bell]'); if (!b) return;
    var what = b.getAttribute('data-bell');
    if (what === 'open') { $('acctBox').hidden = true; R.openBell(); }
    else if (what === 'close') box.hidden = true;
    else if (what === 'later') { try { localStorage.setItem(HIDE, '1'); } catch (x) {} render(); R.toast('You can turn them on later in Settings'); }
    else if (what === 'signin') A.signIn().catch(function () {});
    else set(what, !want[what]);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') box.hidden = true; });

  /* ---------- tell a friend's phone about an invite (friends.js calls this once the invite is saved) ---------- */
  R.pushInvite = function (to) {
    if (!key || !A.user || !A.user.getIdToken) return;
    A.user.getIdToken().then(function (t) {
      return fetch('api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ to: to }) });
    }).catch(function (e) { console.warn('invite not pushed', e); });
  };
  // A tapped notification while the game is already open
  if (able) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.invite && R.friends && R.friends.accept) R.friends.accept(e.data.invite); });

  /* ---------- start ---------- */
  function follow() {
    var id = A.signedIn() ? A.user.uid : null;
    if (id === uid) return;
    uid = id; mine = null; want = { inv: false, day: false }; render();
    if (!uid || !able || Notification.permission !== 'granted') return;
    current().then(function (s) {
      if (!s) return;
      return Promise.all([idOf(s), A.fb().then(function (F) { return boxRef(F).get(); })]).then(function (x) {
        var saved = x[1].exists && (x[1].data().subs || {})[x[0]];
        if (id !== uid || !saved || busy) return;
        mine = s; want = { inv: !!saved.inv, day: !!saved.day }; render();
        if (Date.now() - (saved.at || 0) > 7 * 864e5) saveSub(s); // still in use
        if (want.day) saveDaily(); // the time zone may have changed
      });
    }).catch(function (e) { console.warn(e); });
  }
  Promise.all([
    fetch('api/push').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
    A.fb().then(function (F) { return F.db.collection('config').doc('push').get(); })
  ]).then(function (x) {
    if (!x[0].key) return;
    key = x[0].key; ready = true; A.onUser(follow); follow(); render();
  }).catch(function () { /* not set up yet, or offline: no notifications for now */ });
})();
