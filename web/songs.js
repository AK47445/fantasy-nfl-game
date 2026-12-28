/* Roll & Draft: the note button next to the sound button, and the box it opens to choose the background song.
   The songs and the remembered choice (one for each sport) are in web/music.js. Any button can open it with RND.openSongs(). */
(function () {
  'use strict';
  var R = window.RND, M = window.FNG_MUSIC, sound = document.getElementById('mSound');
  if (!R || !M || !M.supported || !sound) return;
  var box = document.createElement('div');
  box.className = 'modal'; box.id = 'songBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="songT"><h2 id="songT">Music</h2><p class="how-p" id="songOff">Sound is off. Turn it on to hear the songs.</p>' +
    '<fieldset class="songs" aria-labelledby="songT">' + M.LIST.map(function (l) {
      return '<label><input type="radio" name="song" value="' + l[0] + '"><b>' + l[1] + '</b><small>' + l[2] + '</small></label>';
    }).join('') + '</fieldset><button class="btn" type="button" data-close>Done</button></div>';
  document.body.appendChild(box);
  function draw() {
    box.querySelector('[value="' + M.chosen() + '"]').checked = true;
    document.getElementById('songOff').hidden = M.on();
  }
  R.openSongs = function () { draw(); box.hidden = false; };
  box.addEventListener('change', function (e) { M.choose(e.target.value); });
  box.addEventListener('click', function (e) { if (e.target === box || e.target.hasAttribute('data-close')) box.hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') box.hidden = true; });
  var before = M.onchange;
  M.onchange = function () { before(); draw(); };

  var b = document.createElement('button');
  b.type = 'button'; b.className = 'home-sound'; b.id = 'mSongs'; b.title = 'Choose the music'; b.setAttribute('aria-label', 'Choose the music');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
  b.addEventListener('click', R.openSongs);
  sound.after(b);
})();
