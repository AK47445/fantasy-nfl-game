/* Roll & Draft reactions: tap an emoji during an online draft and it pops up on everyone's phone.
   Each person has one document, rooms/{code}/reactions/{uid} = {e, n}, written over each time, so a room never fills up.
   If the database refuses (rules not published yet) the bar just never shows. online.js starts and stops this. */
(function () {
  'use strict';
  var R = window.RND;
  if (!R || !R.online) return;
  var O = R.online, SET = [['🔥', 'Fire'], ['😂', 'Laughing'], ['🗑️', 'Trash'], ['😱', 'Shocked'], ['👏', 'Clapping']];
  var ref = null, off = null, n = 0, last = 0, live = false;

  var bar = document.createElement('div');
  bar.id = 'reactBar'; bar.hidden = true; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'React');
  bar.innerHTML = SET.map(function (s) { return '<button type="button" data-e="' + s[0] + '" aria-label="' + s[1] + '">' + s[0] + '</button>'; }).join('');
  var sky = document.createElement('div');
  sky.id = 'reactSky'; sky.setAttribute('aria-live', 'polite');
  document.body.appendChild(sky); document.body.appendChild(bar);

  function pop(e, name) {
    if (!SET.some(function (s) { return s[0] === e; })) return;
    var d = document.createElement('div');
    d.innerHTML = '<span></span><b></b>'; d.firstChild.textContent = e; d.lastChild.textContent = name;
    d.style.setProperty('--x', Math.round(Math.random() * 50) + 'px');
    sky.appendChild(d);
    while (sky.children.length > 6) sky.firstChild.remove();
    setTimeout(function () { d.remove(); }, 2600);
  }
  bar.addEventListener('click', function (ev) {
    ev.stopPropagation(); // a tap elsewhere skips the animation on screen
    var b = ev.target.closest('[data-e]');
    if (!b || !ref || Date.now() - last < 700) return;
    last = Date.now();
    var e = b.getAttribute('data-e');
    pop(e, 'You');
    ref.set({ e: e, n: ++n }).catch(function (x) { console.warn('reaction not sent', x); });
  });

  // Out of the way while you're choosing a player; there the whole phone is the list.
  setInterval(function () {
    var results = !document.getElementById('results').hidden, show = live && !!R.G && (results || (R.busy && !document.getElementById('draft').hidden));
    // on the results page it sits under the score, so it never covers the buttons
    var duel = document.getElementById('duel'), racing = results && duel && !duel.hidden;
    var home = show && results && !racing ? document.getElementById('winner') : document.body;
    if (bar.parentNode !== home) { var share = home.querySelector(':scope > .sharebar'); if (share) home.insertBefore(bar, share); else home.appendChild(bar); }
    bar.classList.toggle('up', !!racing); // clear of the Skip button
    if (bar.hidden !== !show) bar.hidden = !show;
  }, 300);

  R.reactions = {
    start: function (F, code, uid) {
      R.reactions.stop();
      var col = F.db.collection('rooms').doc(code).collection('reactions'), first = true;
      ref = col.doc(uid); n = Date.now();
      off = col.onSnapshot(function (q) {
        live = true;
        var old = first; first = false;
        if (old) return; // whatever was sent before this phone got here
        q.docChanges().forEach(function (c) {
          if (c.type === 'removed' || c.doc.id === uid) return;
          var room = O.room(), p = room && room.players.filter(function (x) { return x.uid === c.doc.id; })[0];
          if (p) pop(c.doc.data().e, p.name);
        });
      }, function (e) { live = false; console.warn('no reactions', e); });
    },
    stop: function () { if (off) off(); off = null; ref = null; live = false; }
  };
})();
