/* Roll & Draft friends: a username, friend requests, and one-tap invites to an online room.
   Needs a Google sign-in, so a username follows its owner between devices and can't be lost with a guest account.
   Database (rules in firestore.rules):
     usernames/{name}      {uid}                      who has a name; made together with the profile, so names are unique
     profiles/{uid}        {username, pic, look}      all that other players can see; pic changes whenever the picture does, look is the icon, its ring and team
     avatars/{uid}         {img}                      a small square JPEG as text. Only its owner and their friends can read it
     friendships/{a_b}     {uids, from, status}       one per pair, ids in order; pending until the other person accepts.
                           {w0, w1, ties, last}       their record: wins for uids[0], for uids[1], ties, and the last game counted
       /games/{game}       {winner, sport, hard}      one per online draft they both played, so no draft counts twice
     cards/{uid}           {nfl, nba, badges}         stats, best team and badges. Only their owner and friends can read them
     standings/{uid}       {w, l, t, pair, last}      everyone's wins, losses and ties against all their friends, for who's the king
     invites/{from_to}     {from, to, room, sport}    one per pair, so inviting again replaces the last one
   Until those rules are published the reads are refused, and everything here stays hidden. */
(function () {
  'use strict';
  var R = window.RND;
  if (!R || !R.app || !R.online) return;
  var A = R.app, O = R.online, esc = R.esc;
  var $ = function (id) { return document.getElementById(id); };
  var NAME = /^[a-z0-9_]{3,16}$/, FRESH = 30 * 60000, PKEY = 'rnd-played', AKEY = 'rnd-add';
  var on = false, uid = null, me = undefined, pairs = {}, invites = {}, names = {}, off = [], sent = {}, hiddenBars = {}, view = '', sure = null, kingOn = false, crowns = {}, crownKey = '', favs = [], cardOn = false, cards = {}, saved = '', cardT;
  var picOn = false, stamps = {}, pics = {}, PICS = 'rnd-pics', JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/; // stamps: uid -> the profile's pic number. pics: uid -> image
  var iconOn = false, looks = {}, due = true; // looks: uid -> the icon in their profile. due: mine may need saving there
  // me: undefined while loading, null with no username yet. names: uid -> username ('' for none).

  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function clean(s) { return String(s || '').trim().toLowerCase().replace(/^@/, ''); }
  function pairId(a, b) { return a < b ? a + '_' + b : b + '_' + a; }
  function other(p) { return p.uids[0] === uid ? p.uids[1] : p.uids[0]; }
  function list(fn) { return Object.keys(pairs).map(function (k) { return pairs[k]; }).filter(fn).map(other).sort(function (a, b) { return (names[a] || '').localeCompare(names[b] || ''); }); }
  function fav(u) { return favs.indexOf(u) >= 0; }
  function friends() { return list(function (p) { return p.status === 'friends'; }).sort(function (a, b) { return fav(b) - fav(a); }); } // favorites first, each part by name
  function asking() { return list(function (p) { return p.status === 'pending' && p.from !== uid; }); }
  function asked() { return list(function (p) { return p.status === 'pending' && p.from === uid; }); }
  function isPal(u) { var p = pairs[pairId(uid, u)]; return !!p && p.status === 'friends'; }
  function known(u) { return !!pairs[pairId(uid, u)]; }
  // Your record against a friend, from every online draft you've both finished.
  function record(u) {
    var p = pairs[pairId(uid, u)] || {}, first = p.uids && p.uids[0] === uid, a = (first ? p.w0 : p.w1) || 0, b = (first ? p.w1 : p.w0) || 0, t = p.ties || 0;
    return a + b + t ? { a: a, b: b, score: a + '–' + b + (t ? ', ' + t + (t === 1 ? ' tie' : ' ties') : '') } : null;
  }
  function recordText(u) { var r = record(u); return r ? (r.a > r.b ? 'You lead ' : r.a < r.b ? 'They lead ' : 'Even at ') + (r.a < r.b ? r.b + '–' + r.a + r.score.slice((r.a + '–' + r.b).length) : r.score) : ''; }
  function at(u) { return '@' + esc(names[u] || '…'); }
  // A favorite wears a star on the corner of their icon.
  function starFace(u) { return fav(u) ? '<span class="fv">' + face(u) + '<em class="fav" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800-5.100-4.700 6.900-.8z"/></svg></em></span>' : face(u); }
  function played() { try { return JSON.parse(localStorage.getItem(PKEY)) || []; } catch (e) { return []; } }
  // Redraw only when it's really different, so a button never disappears from under a finger.
  function draw(el, html) { if (el.drawn !== html) { el.innerHTML = html; el.drawn = html; } }
  function fail(e) { console.warn(e); R.toast('That didn\'t work. Check your connection and try again.'); }

  // Usernames come from each person's profile, looked up once, or again with fresh in case someone changed theirs.
  function learn(uids, fresh) {
    var need = uids.filter(function (u) { return u && (fresh || names[u] === undefined); });
    need.forEach(function (u) { names[u] = names[u] || ''; });
    if (!need.length) return Promise.resolve();
    return A.fb().then(function (F) {
      return Promise.all(need.map(function (u) {
        return F.db.collection('profiles').doc(u).get().then(function (d) { names[u] = d.exists ? d.data().username : ''; stamps[u] = d.exists && d.data().pic || 0; looks[u] = d.exists && d.data().look || ''; loadPic(u); }, function () { if (!names[u]) delete names[u]; });
      }));
    }).then(refresh);
  }

  /* ---------- profile pictures ---------- */
  // Pictures are kept on this phone too, and only fetched again when the number in the profile changes.
  function kept() { try { return JSON.parse(localStorage.getItem(PICS)) || {}; } catch (e) { return {}; } }
  function keep1(u, n, img) {
    var k = kept(); delete k[u]; if (img) k[u] = [n, img];
    var ids = Object.keys(k); while (ids.length > 40) delete k[ids.shift()];
    try { localStorage.setItem(PICS, JSON.stringify(k)); } catch (e) {}
  }
  function loadPic(u) {
    var n = stamps[u], had = pics[u];
    if (!picOn || !uid) return;
    if (!n) { if (had) { delete pics[u]; keep1(u); shown(u); } return; }
    if (had && had.n === n) return;
    if (u !== uid && !isPal(u)) return; // friends only
    var k = kept()[u];
    if (k && k[0] === n && JPEG.test(k[1])) { pics[u] = { n: n, img: k[1] }; shown(u); return; }
    A.fb().then(function (F) { return F.db.collection('avatars').doc(u).get(); }).then(function (d) {
      var img = d.exists && d.data().img;
      if (stamps[u] !== n || !JPEG.test(img)) return; // nothing but a plain picture ever reaches the page
      pics[u] = { n: n, img: img }; keep1(u, n, img); shown(u);
    }).catch(function (e) { console.warn('no picture', e); });
  }
  function shown(u) { if (u === uid && R.renderAcct) R.renderAcct(); refresh(); }
  // My public profile, whole, because each save replaces it.
  function profile(name, n, l) { var p = { username: name }; if (n) p.pic = n; if (l) p.look = l; return p; }
  // Friends see the icon I picked. Saved once a visit and after each change, never because another device saved, or two devices could take turns undoing each other.
  function looked() { due = true; saveLook(); saveCard(); }
  function saveLook() {
    if (!due || !iconOn || !uid || !me || !A.lookReady) return;
    var id = uid, l = window.RND_PROFILE.tag(A.look()); due = false;
    if (l === looks[id]) return;
    A.fb().then(function (F) { return F.db.collection('profiles').doc(id).set(profile(me, stamps[id], l)); }).catch(function (e) { console.warn('friends still see the old icon', e); });
  }
  // Stats, best team and badges for the friends' view of my profile: after a draft, a new badge, and once a visit.
  function carded() { clearTimeout(cardT); cardT = setTimeout(saveCard, 500); } // a finished draft changes several at once
  function saveCard() {
    if (!cardOn || !uid || !me || !A.lookReady) return;
    var id = uid, c = A.card(), text = id + JSON.stringify(c), was = saved;
    if (text === saved) return;
    saved = text;
    A.fb().then(function (F) { return F.db.collection('cards').doc(id).set(c, { merge: true }); }).catch(function (e) { if (saved === text) saved = was; console.warn('friends still see the old stats', e); });
  }
  function loadCard(u) {
    if (!cardOn) return;
    var id = uid;
    A.fb().then(function (F) { return F.db.collection('cards').doc(u).get(); }).then(function (d) { if (uid === id) { cards[u] = d.exists ? d.data() : {}; renderPal(); } }).catch(function (e) { console.warn('no stats', e); });
  }
  // The icon they chose, or else their picture, or else their first letter: the same order as everywhere else.
  function face(u) { return window.RND_PROFILE.tagFace(looks[u]) || '<span class="ava">' + (pics[u] ? '<img src="' + pics[u].img + '" alt="">' : esc((names[u] || '?')[0].toUpperCase())) + '</span>'; }
  // Any photo becomes a 192px square from its middle. Drawing it again also leaves out where it was taken.
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var c = document.createElement('canvas'), w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h), out;
        c.width = c.height = 192;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192); x.imageSmoothingQuality = 'high';
        x.drawImage(img, (w - side) / 2, h > w ? (h - side) * 0.35 : 0, side, side, 0, 0, 192, 192); // faces sit a bit above the middle of a tall photo
        URL.revokeObjectURL(url);
        for (var q = 0.86; q > 0.3; q -= 0.12) { out = c.toDataURL('image/jpeg', q); if (out.length < 22000) break; }
        if (JPEG.test(out) && out.length < 30000) ok(out); else no(new Error('That picture couldn\'t be used. Try another.'));
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error('That file isn\'t a picture this phone can open. Try another.')); };
      img.src = url;
    });
  }
  function savePic(img) {
    var id = uid, n = img ? Date.now() : 0;
    return A.fb().then(function (F) {
      var b = F.db.batch(), ref = F.db.collection('avatars').doc(id);
      if (img) b.set(ref, { img: img }); else b.delete(ref);
      b.set(F.db.collection('profiles').doc(id), profile(me, n, looks[id]));
      return b.commit();
    }).then(function () {
      if (uid !== id) return;
      stamps[id] = n; if (img) pics[id] = { n: n, img: img }; else delete pics[id];
      keep1(id, n, img); shown(id);
    });
  }
  var picker = document.createElement('input');
  picker.type = 'file'; picker.accept = 'image/*'; picker.hidden = true; picker.id = 'picFile';
  document.body.appendChild(picker);
  picker.addEventListener('change', function () {
    var f = picker.files && picker.files[0]; picker.value = '';
    if (!f || !uid || !me) return;
    say('Saving your picture…');
    shrink(f).then(savePic).then(function () { say(looks[uid] ? 'Picture saved. Friends see your icon until you pick your picture in Edit profile.' : 'Looking good. Friends can see your picture now.'); }, function (e) { if (e.code) console.warn(e); say(!e.code && e.message || 'Couldn\'t save your picture. Check your connection and try again.', true); });
  });

  /* ---------- start: are the rules in place, and who's signed in ---------- */
  A.fb().then(function (F) {
    return F.db.collection('config').doc('friends').get().then(function () {
      on = true;
      var add = clean(new URLSearchParams(location.search).get('add'));
      if (NAME.test(add)) {
        store(AKEY, add);
        var u = new URL(location.href); u.searchParams.delete('add'); history.replaceState(null, '', u.pathname + u.search);
        var tap = $('tap'); if (tap) tap.click();
        open();
      }
      var from = new URLSearchParams(location.search).get('invite'); // opened from a notification
      if (from) {
        var c = new URL(location.href); c.searchParams.delete('invite'); history.replaceState(null, '', c.pathname + c.search);
        if ($('tap')) $('tap').click();
        accepting = from; setTimeout(function () { if (accepting) { accepting = null; R.toast('That invite is gone. Ask them to send another.'); } }, 12000);
      }
      F.db.collection('config').doc('king').get().then(function () { kingOn = true; crownKey = ''; loadCrowns(); }, function () { /* those rules came later: no king until they're published */ });
      F.db.collection('config').doc('pics').get().then(function () { picOn = true; Object.keys(stamps).forEach(loadPic); refresh(); }, function () { /* those rules came later too */ });
      F.db.collection('config').doc('icons').get().then(function () { iconOn = true; saveLook(); }, function () { /* and these */ });
      F.db.collection('config').doc('cards').get().then(function () { cardOn = true; saveCard(); }, function () { /* and these: profiles leave out stats, badges and best team */ });
      A.onUser(function () { follow(F); });
      follow(F);
      refresh();
    });
  }).catch(function () { /* rules not published yet, or offline: no friends for now */ });

  function follow(F) {
    var id = A.signedIn() ? A.user.uid : null;
    if (id === uid) { refresh(); return; }
    off.forEach(function (fn) { fn(); }); off = [];
    uid = id; me = undefined; pairs = {}; invites = {}; sent = {}; names = {}; crowns = {}; crownKey = ''; stamps = {}; pics = {}; looks = {}; due = true; favs = []; cards = {}; saved = '';
    refresh();
    if (!uid) return;
    function keep(into) {
      return function (q) {
        if (uid !== id) return;
        q.docChanges().forEach(function (c) { if (c.type === 'removed') delete into[c.doc.id]; else into[c.doc.id] = c.doc.data(); });
        learn(Object.keys(into).map(function (k) { return into === pairs ? other(into[k]) : into[k].from; }), into === invites);
        if (into === invites) takeInvite();
        if (into === pairs) { loadCrowns(); Object.keys(stamps).forEach(loadPic); }
        refresh();
      };
    }
    function lost(e) { console.warn('friends stopped updating', e); }
    off.push(F.db.collection('profiles').doc(id).onSnapshot(function (d) { if (uid !== id) return; me = d.exists ? d.data().username : null; names[id] = me || ''; if (R.renderAcct) R.renderAcct(); if (me) A.gotName(); stamps[id] = d.exists && d.data().pic || 0; looks[id] = d.exists && d.data().look || ''; loadPic(id); saveLook(); saveCard(); refresh(); }, lost));
    off.push(F.db.collection('friendships').where('uids', 'array-contains', id).onSnapshot(keep(pairs), lost));
    // Favorites are kept in the player's own record, which nobody else can read.
    off.push(F.db.collection('users').doc(id).onSnapshot(function (d) { if (uid !== id) return; var f = d.exists && d.data().favs; favs = Array.isArray(f) ? f : []; refresh(); }, lost));
    off.push(F.db.collection('invites').where('to', '==', id).onSnapshot(keep(invites), lost));
  }

  /* ---------- who's the king: you and your friends, by wins against friends ---------- */
  // Read again when a friend is added or a draft gets counted, and each time the Friends screen opens.
  function loadCrowns(fresh) {
    if (!kingOn || !uid) return;
    var id = uid, all = [uid].concat(friends().slice(0, 50)), key = Object.keys(pairs).sort().map(function (k) { return k + pairs[k].status + pairs[k].last; }).join();
    if (!fresh && key === crownKey) return;
    crownKey = key;
    A.fb().then(function (F) {
      return Promise.all(all.map(function (u) { return F.db.collection('standings').doc(u).get().then(function (d) { if (uid === id) crowns[u] = d.exists ? d.data() : {}; }, function () {}); }));
    }).then(refresh);
  }
  function table() {
    var rows = [uid].concat(friends()).filter(function (u) { return crowns[u] && names[u]; }).map(function (u) {
      var c = crowns[u], w = c.w || 0, l = c.l || 0, t = c.t || 0, n = w + l + t;
      return { u: u, w: w, n: n, rate: n ? w / n : 0, text: n ? w + '–' + l + (t ? '–' + t : '') : 'No games' };
    });
    function better(a, b) { return b.w - a.w || b.rate - a.rate || b.n - a.n; }
    rows.sort(function (a, b) { return better(a, b) || names[a.u].localeCompare(names[b.u]); });
    rows.forEach(function (r, i) { r.place = i && !better(rows[i - 1], r) ? rows[i - 1].place : i + 1; });
    rows.top = rows.filter(function (r) { return r.place === 1 && r.w; });
    return rows;
  }
  function kingLine(rows) {
    var top = rows.top;
    return !top.length ? 'The crown is up for grabs' : top.length > 1 ? 'Tied for the crown' : top[0].u === uid ? 'You\'re the king' : at(top[0].u) + ' is the king';
  }
  function kingHTML() {
    if (!kingOn || !friends().length) return '';
    var rows = table();
    if (rows.length < 2) return '';
    return '<h3 class="king">👑 ' + kingLine(rows) + '</h3><ol class="lboard">' + rows.map(function (r) {
      return '<li' + (r.u === uid ? ' class="me"' : '') + '><span class="rk">' + (rows.top.indexOf(r) >= 0 ? '👑' : r.place) + '</span>' + (r.u === uid ? face(uid) : faceBtn(r.u)) + '<b>' + at(r.u) + '</b>' + (r.n ? '<small>' + Math.round(r.rate * 100) + '% wins</small>' : '') + '<span class="pt' + (r.n ? '' : ' none') + '">' + r.text + '</span></li>';
    }).join('') + '</ol><p class="fr-note">' + (rows.top.length ? 'Most wins in online drafts against friends. Win rate breaks a tie.' : 'Beat a friend in an online draft to take it.') + '</p>';
  }

  /* ---------- the things you can do ---------- */
  // The username is the player's name everywhere. The database keeps it in small letters, so Sam and sam are the same name;
  // the profile remembers the capitals.
  function saveName(typed) {
    var name = clean(typed);
    if (!NAME.test(name)) return Promise.reject(new Error('Use 3 to 16 letters, numbers or underscores, with no spaces.'));
    if (name === me) return Promise.resolve();
    var id = uid;
    if (window.RND_PROFILE.bad(name)) return Promise.reject(new Error('That name isn\'t allowed. Try another.'));
    return A.fb().then(function (F) {
      var ref = F.db.collection('usernames').doc(name);
      return ref.get().then(function (d) {
        if (d.exists) throw new Error(name + ' is taken. Try another.');
        var b = F.db.batch();
        if (me) b.delete(F.db.collection('usernames').doc(me));
        b.set(ref, { uid: uid });
        b.set(F.db.collection('profiles').doc(uid), profile(name, stamps[uid], looks[uid]));
        return b.commit().then(function () { if (uid === id) me = names[id] = name; });
      });
    }).catch(function (e) { throw e.code ? new Error('Couldn\'t save that name. Someone may have just taken it, or you\'re offline.') : e; });
  }
  function request(to) {
    var p = pairs[pairId(uid, to)];
    if (to === uid) return Promise.reject(new Error('That\'s you!'));
    if (p && p.status === 'friends') return Promise.reject(new Error('You\'re already friends.'));
    if (p && p.from === uid) return Promise.reject(new Error('You already asked. They just need to accept.'));
    if (p) return accept(to).then(function () { return 'You\'re now friends with @' + names[to] + '.'; });
    return A.fb().then(function (F) {
      return F.db.collection('friendships').doc(pairId(uid, to)).set({ uids: [uid, to].sort(), from: uid, status: 'pending', at: F.FieldValue.serverTimestamp() });
    }).then(function () { return 'Request sent to @' + names[to] + '.'; });
  }
  function addByName(name) {
    name = clean(name);
    if (!NAME.test(name)) return Promise.reject(new Error('Type their whole username, like @sam_23.'));
    return A.fb().then(function (F) { return F.db.collection('usernames').doc(name).get(); }).then(function (d) {
      if (!d.exists) throw new Error('Nobody has the username @' + name + '. Check the spelling.');
      names[d.data().uid] = name;
      return request(d.data().uid);
    });
  }
  function accept(u) { return A.fb().then(function (F) { return F.db.collection('friendships').doc(pairId(uid, u)).update({ status: 'friends', at: F.FieldValue.serverTimestamp() }); }); }
  function drop(u) { return A.fb().then(function (F) { return F.db.collection('friendships').doc(pairId(uid, u)).delete(); }); }
  function favorite(u) { return A.fb().then(function (F) { return F.db.collection('users').doc(uid).set({ favs: F.FieldValue[fav(u) ? 'arrayRemove' : 'arrayUnion'](u) }, { merge: true }); }); }
  function clearInvite(from, to) { return A.fb().then(function (F) { return F.db.collection('invites').doc(from + '_' + to).delete(); }).catch(function () {}); }

  // Invite: into the room you're in, or a new one if you aren't in any.
  function invite(u) {
    if (sent[u]) return;
    sent[u] = 'busy'; refresh();
    var room = O.room(), go = room && room.status === 'lobby' ? Promise.resolve(room.code) : O.create(O.name() || me);
    go.then(function (code) {
      shut();
      return A.fb().then(function (F) {
        return F.db.collection('invites').doc(uid + '_' + u).set({ from: uid, to: u, room: code, sport: window.RND_SPORT, hard: !!R.setup.hard, at: F.FieldValue.serverTimestamp() });
      }).then(function () { sent[u] = code; R.toast('Invited @' + names[u]); refresh(); if (R.pushInvite) R.pushInvite(u); });
    }).catch(function (e) { delete sent[u]; refresh(); fail(e); });
  }
  // An invite tapped in a notification joins by itself, as soon as it has loaded. In a draft, it waits in the bar.
  var accepting = null;
  function takeInvite() {
    var v = accepting && invites[accepting + '_' + uid];
    if (!v || Date.now() - when(v) > FRESH || !$('draft').hidden || O.room()) return;
    var from = accepting; accepting = null; joinFrom(from);
  }
  function joinFrom(from) {
    var v = invites[from + '_' + uid]; if (!v) return;
    delete invites[from + '_' + uid]; clearInvite(from, uid); refresh();
    shut();
    O.join(v.room, O.name() || me, v.sport);
  }
  function share() {
    var url = location.origin + location.pathname.replace(/index\.html$/, '') + '?add=' + me;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Roll & Draft', text: 'Add me on Roll & Draft, I\'m @' + me, url: url }).catch(function () {});
    else (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { R.toast('Link copied. Send it to a friend'); }, function () { R.toast('Your username is @' + me); });
  }

  /* ---------- the Friends screen ---------- */
  var box = document.createElement('div');
  box.className = 'modal'; box.id = 'friendsBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="friendsT"><button type="button" class="x fr-x" data-fr="close" aria-label="Close">×</button><h2 id="friendsT">Friends</h2><div id="friendsIn"></div></div>';
  document.body.appendChild(box);
  function open() { view = ''; sure = null; box.hidden = false; if (uid) { learn(played()); learn(Object.keys(pairs).map(function (k) { return other(pairs[k]); }), true); loadCrowns(true); } refresh(); }
  function btn(what, u, label, cls, aria) { return '<button type="button" class="' + (cls || 'ghost') + '" data-fr="' + what + '"' + (u ? ' data-u="' + esc(u) + '"' : '') + (aria ? ' aria-label="' + aria + '"' : '') + '>' + label + '</button>'; }
  function row(u, buttons) { return '<li>' + (isPal(u) ? faceBtn(u) : face(u)) + '<b>' + at(u) + (recordText(u) ? '<button type="button" class="linkish" data-rival="' + esc(u) + '">' + recordText(u) + ' ›</button>' : '') + '</b>' + buttons + '</li>'; }
  function faceBtn(u) { return '<button type="button" class="pal-face" data-fr="pal" data-u="' + esc(u) + '" aria-label="@' + esc(names[u] || '') + '\'s profile' + (fav(u) ? ', favorite' : '') + '">' + starFace(u) + '</button>'; }
  function group(title, uids, buttons) { return uids.length ? '<h3>' + title + '</h3><ul class="pals">' + uids.map(function (u) { return row(u, buttons(u)); }).join('') + '</ul>' : ''; }
  function inviteBtn(u) { return sent[u] ? '<span class="pal-ok">' + (sent[u] === 'busy' ? 'Inviting…' : 'Invited ✓') + '</span>' : btn('invite', u, 'Invite', 'btn', 'Invite @' + names[u] + ' to play'); }
  function say(t, bad) { var e = $('frMsg'); if (e) { e.textContent = t; e.classList.toggle('bad', !!bad); } }

  function myPic() {
    var has = !!pics[uid];
    draw($('frPic'), picOn ? '<button type="button" class="pic-btn" data-fr="pic" aria-label="' + (has ? 'Change your picture' : 'Add a picture') + '">' + face(uid) + '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg></i></button>' : '');
    draw($('frPicTools'), picOn ? btn('pic', '', has ? 'Change picture' : 'Add a picture', 'linkish') + (has ? btn('nopic', '', 'Remove', 'linkish') : '') : '');
  }

  // The frame (with its text boxes) is only redrawn when the screen changes; the lists under it redraw on every update.
  function renderPanel() {
    if (box.hidden) return;
    var now = !uid ? 'out' : me === undefined ? 'wait' : !me || view === 'name' ? 'name' : 'main';
    var el = $('friendsIn');
    if (el.dataset.view !== now + me) {
      el.dataset.view = now + me;
      if (now === 'out') el.innerHTML = '<p>Pick a username, add your friends, and invite them to a draft in one tap.</p><div class="again">' + btn('signin', '', 'Sign in with Google', 'btn') + '</div><p class="fr-note">Friends only see your username, never your Google name or email.</p>';
      else if (now === 'wait') el.innerHTML = '<p>Loading…</p>';
      else if (now === 'name') {
        var idea = me || clean(A.firstName(A.user)).replace(/[^a-z0-9_]/g, '').slice(0, 16);
        el.innerHTML = '<label class="field"><span>' + (me ? 'New player name' : 'Pick your player name') + '</span><input id="frName" maxlength="17" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" value="' + esc(idea) + '"></label><p class="fr-note">3 to 16 letters, numbers or underscores. Nobody else can have the same one, and friends use it to find you.</p><p id="frMsg" class="fr-msg" aria-live="polite"></p><div class="again">' + (me ? btn('back', '', 'Cancel') : '') + btn('save', '', 'Save', 'btn') + '</div>';
      } else {
        el.innerHTML = '<div class="fr-me"><span id="frPic"></span><div class="fr-who"><b>@' + esc(me) + '</b>' + btn('rename', '', 'Change name', 'linkish') + '<span id="frPicTools"></span></div>' + btn('share', '', 'Share my link') + '</div>' +
          (R.bellReady && R.bellReady() ? '<button type="button" class="linkish fr-bell" data-bell="open" id="frBell">🔔 Notifications</button>' : '') +
          '<label class="field" for="frAdd"><span>Add a friend</span></label><div class="fr-add"><input id="frAdd" maxlength="17" placeholder="Their username" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" value="' + esc(store(AKEY) || '') + '">' + btn('add', '', 'Add', 'btn') + '</div><p id="frMsg" class="fr-msg" aria-live="polite"></p><div id="frLists"></div>';
        if (store(AKEY)) { say('Tap Add to send @' + store(AKEY) + ' a friend request.'); store(AKEY, null); }
      }
    }
    if (now !== 'main') return;
    myPic();
    var pals = friends(), met = played().filter(function (u) { return u !== uid && names[u] && !known(u); });
    var html = group('Wants to be friends', asking(), function (u) { return btn('accept', u, 'Accept', 'btn', 'Accept @' + names[u]) + btn('drop', u, '×', 'x', 'Decline @' + names[u]); }) +
      kingHTML() +
      (pals.length ? '<p class="fr-note">Tap a friend\'s icon for their profile. Double-tap it to invite them.</p>' : '') +
      group('Your friends', pals, function (u) { return sure === u ? btn('drop', u, 'Remove?', 'ghost pal-sure') : inviteBtn(u) + btn('sure', u, '×', 'x', 'Remove @' + names[u]); }) +
      (pals.length ? '' : '<p class="fr-empty">No friends yet. Type a username above, or tap <b>Share my link</b> and send it to someone.</p>') +
      group('Played with', met, function (u) { return btn('ask', u, 'Add', 'ghost', 'Add @' + names[u]); }) +
      group('Waiting for them to accept', asked(), function (u) { return btn('drop', u, 'Cancel', 'ghost', 'Cancel request to @' + names[u]); });
    draw($('frLists'), html);
  }

  // One tap opens their profile, two invite them. The profile waits a moment for the second tap. If that one is slower,
  // it lands on the profile that just opened, in the same spot, and still counts. A third tap does nothing, so nobody gets two invites.
  var last = { u: null, at: 0, done: true }, WAIT = 300, DOUBLE = 600;
  function tapFace(u, from, e) {
    var now = Date.now(), keys = !e.detail, again = !keys && last.u === u && now - last.at < DOUBLE, done = last.done;
    clearTimeout(last.wait);
    last = { u: u, at: now, done: again || keys, from: from, x: e.clientX, y: e.clientY }; // a click from the keyboard has no detail
    if (again && done) return;
    if (keys || again && sent[u]) openPal(u, from); // already invited: the profile says so
    else if (again) invite(u);
    else last.wait = setTimeout(function () { openPal(u, from); }, WAIT);
  }

  /* ---------- a friend's profile: tap their icon anywhere in Friends ---------- */
  var pal = document.createElement('div'), palOf = null, leaving = false, backTo = null; // leaving: when Unfriend was tapped, while it waits for a yes. backTo: the list it was opened from
  pal.className = 'modal'; pal.id = 'palBox'; pal.hidden = true;
  pal.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="palT"><div id="palIn"></div><div class="again"><button type="button" class="ghost" data-fr="palclose">Close</button></div></div>';
  document.body.appendChild(pal);
  function openPal(u, from) { if (!uid || !isPal(u)) return; palOf = u; leaving = false; backTo = from; renderPal(); pal.hidden = false; pal.firstChild.scrollTop = 0; loadCrowns(true); loadCard(u); }
  function closePal() {
    var icon = palOf && backTo && backTo.querySelector('[data-fr="pal"][data-u="' + palOf + '"]');
    pal.hidden = true; palOf = null;
    if (icon && icon.offsetParent) icon.focus({ preventScroll: true }); // the list may have been redrawn, so not the same button any more
  }
  function shut() { box.hidden = true; pal.hidden = true; palOf = null; }
  function renderPal() {
    var u = palOf; if (!u) return;
    if (!uid || !isPal(u)) { closePal(); return; } // signed out, or not friends any more
    var look = String(looks[u] || '').split(' '), c = crowns[u] || {}, n = (c.w || 0) + (c.l || 0) + (c.t || 0), vs = recordText(u);
    var html = A.shell(look[1], '', look[2], face(u), '<h2 id="palT">' + at(u) + '</h2>' + A.fan(look[2]) + (n ? '<small>' + (c.w || 0) + '–' + (c.l || 0) + (c.t ? '–' + c.t : '') + ' against all their friends</small>' : '')) +
      '<p class="pal-vs">' + (vs ? '<button type="button" class="linkish" data-rival="' + esc(u) + '">' + vs + ' ›</button>' : 'You two haven\'t finished an online draft together yet.') + '</p>' +
      (leaving ? '<p class="pal-ask">Unfriend ' + at(u) + '?' + (vs ? ' Your record against each other starts over.' : '') + '</p><div class="pal-do">' + btn('drop', u, 'Unfriend', 'ghost pal-sure') + btn('stay', '', 'Keep') + '</div>'
        : '<div class="pal-do">' + inviteBtn(u) + btn('fav', u, fav(u) ? '★ Favorite' : '☆ Favorite').replace('>', ' aria-pressed="' + fav(u) + '">') + btn('leave', '', 'Unfriend') + '</div>') +
      (cards[u] ? A.cardHTML(cards[u]) || '<p class="fr-note">Their stats and badges show here once they\'ve played.</p>' : '');
    var on = pal.contains(document.activeElement) && document.activeElement.getAttribute('data-fr');
    draw($('palIn'), html);
    if (on && !pal.contains(document.activeElement)) (pal.querySelector('[data-fr="' + on + '"]') || pal.querySelector('[data-fr="stay"]') || pal.querySelector('[data-fr="leave"]')).focus(); // the button that was pressed got redrawn
  }

  /* ---------- inside a room: invite friends, add the people you're playing with ---------- */
  function renderRoom() {
    var el = $('roomFriends'), room = O.room();
    if (!el || !room || !on) return;
    var html = '';
    // no sign-in button here: signing in can change who you are, and the seat in this room belongs to the guest
    if (!uid) html = '<p class="muted">Sign in on the main menu next time to invite friends by username.</p>';
    else if (!me) html = '<p class="muted">' + btn('open', '', 'Pick a username', 'linkish') + ' to invite friends without sending a link.</p>';
    else {
      var pals = friends().filter(function (u) { return room.uids.indexOf(u) < 0; }), others = room.uids.filter(function (u) { return u !== uid && names[u] && !known(u); });
      learn(room.uids);
      html = group('Invite a friend', pals, inviteBtn) + group('Add as a friend', others, function (u) { return btn('ask', u, 'Add', 'ghost', 'Add @' + names[u]); }) +
        (pals.length || others.length ? '' : '<p class="muted">' + btn('open', '', 'Add friends', 'linkish') + ' to invite them in one tap.</p>');
    }
    draw(el, html);
  }

  /* ---------- a bar at the top when a friend invites you, or someone asks to be friends ---------- */
  var bar = document.createElement('div');
  bar.id = 'palBar'; bar.hidden = true; bar.setAttribute('role', 'status');
  document.body.appendChild(bar);
  function when(v) { return v.at && v.at.toMillis ? v.at.toMillis() : Date.now(); }
  function renderBar() {
    var html = '', busy = !$('draft').hidden || !!O.room();
    if (uid && me && !busy) {
      var inv = Object.keys(invites).map(function (k) { return invites[k]; }).filter(function (v) { return Date.now() - when(v) < FRESH && names[v.from] && !hiddenBars[v.from + v.room]; }).sort(function (a, b) { return when(b) - when(a); })[0];
      var ask = asking().filter(function (u) { return names[u] && !hiddenBars[u]; })[0];
      if (inv) html = '<div><b>' + at(inv.from) + ' invited you to play</b><small>' + (inv.sport === 'nba' ? 'NBA' : 'NFL') + ' draft' + (inv.hard ? ' · Hard mode' : '') + '</small></div>' + btn('join', inv.from, 'Join', 'btn') + btn('later', inv.from + inv.room, '×', 'x', 'Not now');
      else if (ask && box.hidden && pal.hidden) html = '<div><b>' + at(ask) + ' wants to be friends</b></div>' + btn('accept', ask, 'Accept', 'btn') + btn('later', ask, '×', 'x', 'Not now');
    }
    draw(bar, html && html.replace('<div>', face(inv ? inv.from : ask) + '<div>'));
    if (bar.hidden !== !html) bar.hidden = !html;
  }
  setInterval(function () { if (on) { renderBar(); if (uid && me === null) A.askName(); } }, 1000); // the bar waits for a draft to end, and old invites run out

  /* ---------- the tile on the main menu ---------- */
  var tile = document.createElement('button');
  tile.type = 'button'; tile.id = 'mPals'; tile.hidden = true; tile.setAttribute('data-fr', 'open');
  tile.innerHTML = 'Friends<em id="mPalsTag"></em>';
  if ($('fBtns')) $('fBtns').appendChild(tile);
  var plain = $('mPalsSub') ? $('mPalsSub').textContent : '';
  // you and your friends in a row, the king wearing the crown. Tapping a friend opens their profile.
  function crewHTML(rows) {
    var king = rows && rows.top.length === 1 ? rows.top[0].u : null;
    function one(u) { return starFace(u) + (u === king ? '<i class="cr-king" aria-hidden="true">👑</i>' : '') + '<span class="cr-n">' + (u === uid ? 'You' : at(u)) + '</span>'; }
    var ids = friends().sort(function (a, b) { return fav(b) - fav(a) || (b === king) - (a === king); });
    return '<button type="button" data-fr="open" aria-label="You. Open Friends">' + one(uid) + '</button>' + ids.slice(0, 12).map(function (u) {
      return '<button type="button" data-fr="pal" data-u="' + esc(u) + '" class="' + (sent[u] ? 'sent' : '') + '" aria-label="@' + esc(names[u] || '') + '\'s profile' + (fav(u) ? ', favorite' : '') + '">' + one(u) + '</button>';
    }).join('') + '<button type="button" data-fr="open" aria-label="Add a friend"><span class="ava plus">+</span><span class="cr-n">Add</span></button>';
  }
  function renderTile() {
    if (tile.hidden !== !on) tile.hidden = !on;
    if (!on) return;
    var n = friends().length, a = asking().length;
    var rows = uid && me && kingOn && n ? table() : null, one = rows && rows.top.length === 1 ? rows.top[0].u : null;
    if (one === uid && one && R.badge) R.badge('king');
    if (uid && me && R.badge && friends().some(function (u) { var r = record(u); return r && r.a >= 5; })) R.badge('rival');
    var sub = !uid || !me ? plain : one ? (one === uid ? '👑 You\'re the king. Invite a friend to try and take it.' : '👑 @' + names[one] + ' is the king. Double-tap their icon to challenge them.')
      : n ? n + (n === 1 ? ' friend' : ' friends') + '. Tap one for their profile, double-tap to invite.' : 'You\'re @' + me + '. Add a friend and invite them in one tap.';
    var crew = $('crew');
    if (crew) { var show = !!(uid && me); if (show) draw(crew, crewHTML(rows)); if (crew.hidden !== !show) crew.hidden = !show; }
    var tag = a ? a + ' new' : '';
    if ($('mPalsSub').textContent !== sub) $('mPalsSub').textContent = sub;
    if ($('mPalsTag').textContent !== tag) $('mPalsTag').textContent = tag;
  }
  /* ---------- after an online draft: count it toward your record with each friend who played ---------- */
  var ended = null;
  function count(u, game) {
    var id = pairId(uid, u), p = pairs[id];
    if (!p || p.status !== 'friends' || p.last === game.id) return;
    var mine = game.points[uid], theirs = game.points[u], win = mine > theirs ? uid : mine < theirs ? u : 'tie';
    A.fb().then(function (F) {
      var ref = F.db.collection('friendships').doc(id), b = F.db.batch(), up = { last: game.id };
      up[win === 'tie' ? 'ties' : win === p.uids[0] ? 'w0' : 'w1'] = F.FieldValue.increment(1);
      b.set(ref.collection('games').doc(game.id), { winner: win, sport: game.sport, hard: game.hard, more: JSON.stringify({ p: p.uids.map(function (x) { return game.points[x]; }), t: p.uids.map(function (x) { return game.picks[x]; }) }).slice(0, 3000), at: F.FieldValue.serverTimestamp() });
      b.update(ref, up);
      if (kingOn) p.uids.forEach(function (x) {
        var inc = function (yes) { return F.FieldValue.increment(yes ? 1 : 0); };
        b.set(F.db.collection('standings').doc(x), { w: inc(win === x), l: inc(win !== x && win !== 'tie'), t: inc(win === 'tie'), pair: id, last: game.id }, { merge: true });
      });
      return b.commit();
    }).catch(function () { /* the other phone counted it first */ });
  }
  function renderRecord() {
    if (!ended || $('results').hidden) return;
    var el = $('h2h');
    if (!el) { el = document.createElement('div'); el.id = 'h2h'; }
    var share = $('winner').querySelector('.sharebar'); // it's added after this first runs
    if (!el.parentNode || (share && el.nextElementSibling !== share && !(el.nextElementSibling || {}).id)) $('winner').insertBefore(el, share);
    draw(el, ended.uids.filter(function (u) { return known(u) && record(u); }).map(function (u) { return '<p><span>You vs ' + at(u) + '</span><button type="button" class="linkish" data-rival="' + esc(u) + '">' + recordText(u) + ' ›</button></p>'; }).join('') + (kingOn && table().top.length === 1 ? '<p><span>👑 ' + kingLine(table()) + '</span></p>' : ''));
  }

  function refresh() { renderTile(); renderPanel(); renderPal(); renderRoom(); renderBar(); renderRecord(); }

  /* ---------- taps ---------- */
  function submit(b) {
    var field = $(view === 'name' || !me ? 'frName' : 'frAdd'), naming = field.id === 'frName';
    if (b) b.disabled = true;
    say(naming ? 'Saving…' : 'Looking…');
    (naming ? saveName(field.value).then(function () { A.typedName(field.value.trim().replace(/^@/, '')); }) : addByName(field.value)).then(function (t) {
      if (naming) { view = ''; refresh(); return; }
      field.value = ''; say(t);
    }).catch(function (e) {
      var plain = !e.code && e.message; // ours are written to be read; the database's aren't
      if (!plain) console.warn(e);
      say(plain || (naming ? 'Couldn\'t save that name. Someone may have just taken it.' : 'That didn\'t work. Check your connection and try again.'), true);
    }).then(function () { if (b) b.disabled = false; });
  }
  document.addEventListener('click', function (e) {
    if (!last.done && pal.contains(e.target) && Date.now() - last.at < DOUBLE && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 25) { e.stopImmediatePropagation(); tapFace(last.u, last.from, e); return; }
    if (e.target === box) { box.hidden = true; return; }
    if (e.target === pal) { closePal(); return; }
    var b = e.target.closest('[data-fr]'); if (!b) return;
    var what = b.getAttribute('data-fr'), u = b.getAttribute('data-u');
    if (what === 'open') open();
    else if (what === 'close') { box.hidden = true; refresh(); }
    else if (what === 'signin') A.signIn().catch(function () {});
    else if (what === 'save' || what === 'add') submit(b);
    else if (what === 'rename') { view = 'name'; refresh(); $('frName').focus(); }
    else if (what === 'back') { view = ''; refresh(); }
    else if (what === 'share') share();
    else if (what === 'pic') picker.click();
    else if (what === 'nopic') savePic(null).then(function () { say('Picture removed.'); }, fail);
    else if (what === 'accept') accept(u).then(function () { R.toast('You\'re now friends with @' + names[u]); }).catch(fail);
    else if (what === 'ask') request(u).then(R.toast).catch(fail);
    else if (what === 'sure') { sure = u; refresh(); setTimeout(function () { if (sure === u) { sure = null; refresh(); } }, 4000); }
    else if (what === 'drop') { if (palOf && Date.now() - leaving < 500) return; sure = null; // a double click on Unfriend isn't a yes
      drop(u).catch(fail); }
    else if (what === 'pal') tapFace(u, b.closest('.modal, #crew'), e);
    else if (what === 'palclose') closePal();
    else if (what === 'leave' || what === 'stay') { leaving = what === 'leave' && Date.now(); renderPal(); }
    else if (what === 'fav') favorite(u).catch(fail);
    else if (what === 'invite') invite(u);
    else if (what === 'join') joinFrom(u);
    else if (what === 'later') { hiddenBars[u] = 1; renderBar(); }
  });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); submit(); }
  });
  document.addEventListener('keydown', function (e) { 
    if (e.key !== 'Escape' || $('rivalBox') && !$('rivalBox').hidden) return; // one box at a time, the top one first
    if (!pal.hidden) closePal(); else if (!box.hidden) { box.hidden = true; refresh(); }
  });

  /* ---------- what online.js tells us ---------- */
  // Faces next to the names at the end of a draft: the icon they chose, or else their picture. If nobody has either, nobody gets a circle.
  function whose(p) { return p.isAi ? null : R.isOnline() ? O.uidOf(p) : R.hooks.only && R.hooks.only() === p ? uid : null; }
  function small(p) {
    if (p.isAi) return '';
    var l = R.isOnline() ? O.lookOf(p) : R.hooks.only && R.hooks.only() === p ? A.look() : {}, u = uid && picOn && whose(p);
    return window.RND_PROFILE.face(l.icon, l.team, l.ring) || (u && pics[u] ? '<span class="ava"><img src="' + pics[u].img + '" alt=""></span>' : '');
  }
  R.hooks.face = function (p) {
    if (!R.G || !R.G.participants.some(small)) return '';
    return small(p) || '<span class="ava">' + esc((p.name || '?')[0].toUpperCase()) + '</span>';
  };
  R.friends = {
    rival: function (u) { return uid && known(u) ? { me: uid, pair: pairId(uid, u), uids: pairs[pairId(uid, u)].uids, name: names[u] || '…', mine: me, text: recordText(u), record: record(u), face: face(u), myFace: face(uid) } : null; },
    me: function () { return uid ? me : undefined; }, // undefined: not known yet, null: no name picked
    saveName: saveName,
    accept: function (from) { accepting = from; takeInvite(); accepting = null; },
    finished: function (room, rows) {
      ended = null;
      if (!on || !uid || !me || room.uids.indexOf(uid) < 0) return;
      var game = { id: room.code + '-' + room.round + '-' + room.seed, sport: window.RND_SPORT, hard: !!R.setup.hard, points: {}, picks: {} };
      rows.forEach(function (r) { game.points[r.uid] = r.points; game.picks[r.uid] = r.picks; });
      ended = { uids: room.uids.filter(function (u) { return u !== uid; }) };
      // Both phones know the result. One counts it right away; the other waits, and only steps in if that didn't happen.
      friends().filter(function (u) { return ended.uids.indexOf(u) >= 0; }).forEach(function (u) { if (uid < u) count(u, game); else setTimeout(function () { count(u, game); }, 5000); });
      renderRecord();
    },
    // for the daily leaderboard: you and your friends, by username
    names: function () {
      if (!on || !uid || !me) return null;
      var all = {}; all[uid] = me;
      friends().slice(0, 50).forEach(function (u) { if (names[u]) all[u] = names[u]; });
      return all;
    },
    room: renderRoom,
    looked: looked,
    carded: carded,
    face: face,
    has: function (u) { return !!pics[u]; },
    mine: function () { return uid && pics[uid] ? pics[uid].img : ''; },
    // the lobby closed or the draft started: take back invites nobody can use any more
    over: function (code) { shut(); Object.keys(sent).forEach(function (u) { if (sent[u] === code) clearInvite(uid, u); }); sent = {}; },
    played: function (uids) {
      var all = uids.filter(function (u) { return !/^cpu/.test(u); }).concat(played()).filter(function (u, i, a) { return a.indexOf(u) === i; }).slice(0, 12);
      try { localStorage.setItem(PKEY, JSON.stringify(all)); } catch (e) {}
    }
  };
})();
