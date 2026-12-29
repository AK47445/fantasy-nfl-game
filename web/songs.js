/* Roll & Draft: the note button next to the sound button, and the box it opens to choose the background song.
   Each song has a cover, drawn here. The songs and the remembered choice (one for each sport) are in web/music.js.
   Any button can open the box with RND.openSongs(). */
(function () {
  'use strict';
  var R = window.RND, M = window.FNG_MUSIC, sound = document.getElementById('mSound');
  if (!R || !M || !M.supported || !sound) return;

  // the same shape a few times over: draw(0), draw(1), ...
  function many(n, draw) { for (var s = '', i = 0; i < n; i++) s += draw(i); return s; }
  function keys(x, y, w, h, n) { // piano keys
    return many(n, function (i) { return '<rect x="' + (x + i * w) + '" y="' + y + '" width="' + (w - 1) + '" height="' + h + '" fill="#FFF6E5"/>'; }) +
      many(n - 1, function (i) { return i % 7 === 2 || i % 7 === 6 ? '' : '<rect x="' + (x + i * w + w * 0.68) + '" y="' + y + '" width="' + w * 0.6 + '" height="' + h * 0.6 + '" fill="#1B1420"/>'; });
  }
  var ART = {
    // a low sun over a piano
    groove: '<path fill="#F2994A" d="M0 0h100v100H0z"/><circle cx="50" cy="52" r="32" fill="#FFD36E"/><path fill="#C8553D" d="M0 58q25-14 50 0t50 0v42H0z"/><path fill="#5B2333" d="M0 70h100v30H0z"/>' + keys(2, 75, 12, 25, 8),
    // organ pipes under arena lights
    organ: '<path fill="#7A1F3D" d="M0 0h100v100H0z"/><path fill="#fff" opacity=".13" d="M14 0h12l28 100H-6zM74 0h12l20 100H46z"/>' +
      many(7, function (i) { var h = [34, 46, 58, 66, 58, 46, 34][i], x = 15 + i * 10.3; return '<path fill="' + (i % 2 ? '#FFC24B' : '#FFDC8A') + '" d="M' + x + ' ' + (78 - h) + 'h8v' + (h - 12) + 'l-4 8-4-8z"/><path fill="#7A1F3D" d="M' + (x + 1.5) + ' ' + (62 - h * 0.12) + 'h5v3h-5z"/>'; }) + '<path fill="#3B0D20" d="M0 78h100v22H0z"/>' + keys(9, 83, 9.2, 17, 9),
    // a marching drum and its sticks
    band: '<path fill="#1D5FA8" d="M0 0h100v100H0z"/>' + many(6, function (i) { return '<path fill="#2B75C6" transform="rotate(' + i * 60 + ' 50 50)" d="M50 50 34-40h32z"/>'; }) +
      '<path fill="#D7263D" d="M20 46h60v34c0 6-13 11-30 11s-30-5-30-11z"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" d="m21 53 10 31 9-26 10 30 10-30 9 26 10-31"/><ellipse cx="50" cy="46" rx="31" ry="11" fill="#F4C542"/><ellipse cx="50" cy="45" rx="27" ry="8.5" fill="#FFF9EC"/>' +
      '<path stroke="#E9B872" stroke-width="4" stroke-linecap="round" d="M14 12 45 43M86 12 55 43"/><circle cx="45" cy="43" r="3.5" fill="#FFF1D6"/><circle cx="55" cy="43" r="3.5" fill="#FFF1D6"/>',
    // an eighties sun over a field of lines
    night: '<path fill="#24104F" d="M0 0h100v100H0z"/><circle cx="50" cy="44" r="29" fill="#FF5FA2"/><path fill="#FFB24D" d="M24 31a29 29 0 0 1 52 0z"/>' + many(4, function (i) { return '<path fill="#24104F" d="M18 ' + (39 + i * 7) + 'h64v' + (1.5 + i) + 'H18z"/>'; }) +
      '<path fill="#120733" d="M0 66h100v34H0z"/><path fill="none" stroke="#3CE0E6" stroke-width="1.5" d="M0 66h100M0 71h100M0 79h100M0 91h100M50 66v34M40 66 18 100M60 66l22 34M28 66l-40 34M72 66l40 34M14 66l-50 26M86 66l50 26"/><path fill="#fff" d="M12 14h2v2h-2zM84 10h2v2h-2zM90 30h2v2h-2zM8 38h2v2H8zM30 7h2v2h-2z"/>',
    // a projector in a dark room
    film: '<path fill="#17323B" d="M0 0h100v100H0z"/><path fill="#F6E7B4" opacity=".85" d="M58 54 100 24v66L58 68z"/><path fill="#0B1D23" d="M0 86h100v14H0z"/><path fill="#5E9CA0" d="M14 50h38v26H14z"/><path fill="#3B7378" d="M52 54h8v16h-8zM22 76h5l-5 12h-5zM39 76h5l5 12h-5z"/>' +
      [[22, 36, 13], [46, 32, 16]].map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#E58E4E"/>' + many(5, function (i) { return '<circle cx="' + c[0] + '" cy="' + (c[1] - c[2] * 0.58) + '" r="' + c[2] * 0.21 + '" fill="#17323B" transform="rotate(' + i * 72 + ' ' + c[0] + ' ' + c[1] + ')"/>'; }); }).join('').replace(/,/g, ''),
    // a street hoop with a ball on its way in
    street: '<path fill="#12805C" d="M0 0h100v100H0z"/><path fill="#0E6A4C" d="M0 74 14 60v-14h12v-10h14v18h10V40h14v16h12V30h14v22h10v48H0z"/><path fill="#F7F3E8" d="M22 24h56v38H22z"/><path fill="none" stroke="#E4572E" stroke-width="3" d="M40 38h20v16H40z"/><path fill="none" stroke="#fff" stroke-width="2" d="m37 61 6 25h14l6-25M41 61l12 25M50 61l-7 25M50 61l7 25M59 61 47 86M39 70h22M41 78h18"/><path stroke="#E4572E" stroke-width="4" stroke-linecap="round" d="M34 60h32"/>' +
      '<circle cx="66" cy="22" r="14" fill="#F2A03D"/><path fill="none" stroke="#5A2A0C" stroke-width="1.8" d="M66 8v28M52 22h28M57 11q8 11 0 22M75 11q-8 11 0 22"/>',
    none: '<path fill="#2A3036" d="M0 0h100v100H0z"/><g transform="translate(20 20) scale(2.5)" fill="none" stroke="#C4CDD3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4zM16.5 9.5l5 5M21.5 9.5l-5 5"/></g>'
  };
  function cover(id) { return '<svg class="cover" viewBox="0 0 100 100" aria-hidden="true">' + ART[id] + '</svg>'; }
  var BARS = '<i class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></i>';

  var box = document.createElement('div');
  box.className = 'modal'; box.id = 'songBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="songT"><div class="gm-head"><h2 id="songT">Music</h2><button type="button" class="gm-x" data-close aria-label="Close">×</button></div>' +
    '<div class="song-now"><span id="songArt"></span><p aria-live="polite"><small id="songState"></small><b id="songName"></b></p><button type="button" id="songSound"></button></div>' +
    '<fieldset class="songs" aria-labelledby="songT">' + M.LIST.map(function (l) {
      return '<label class="song' + (l[0] === 'none' ? ' slim' : '') + '"><input type="radio" name="song" value="' + l[0] + '"><span class="art">' + cover(l[0]) + BARS + '</span><span class="nm"><b>' + l[1] + '</b><small>' + l[2] + '</small></span></label>';
    }).join('') + '</fieldset></div>';
  document.body.appendChild(box);
  function $(id) { return document.getElementById(id); }
  function draw() {
    var id = M.chosen(), on = M.on();
    box.querySelector('[value="' + id + '"]').checked = true;
    box.classList.toggle('playing', on);
    $('songArt').innerHTML = cover(id);
    $('songName').textContent = M.LIST.filter(function (l) { return l[0] === id; })[0][1];
    $('songState').textContent = !on ? 'Sound is off' : id === 'none' ? 'Sound effects only' : 'Now playing';
    $('songSound').textContent = on ? 'Mute' : 'Turn on';
  }
  R.openSongs = function () { draw(); box.hidden = false; box.querySelector('.panel').scrollTop = 0; };
  box.addEventListener('change', function (e) { M.choose(e.target.value); draw(); });
  box.addEventListener('click', function (e) { if (e.target === box || e.target.hasAttribute('data-close')) box.hidden = true; });
  $('songSound').addEventListener('click', function () { M.toggle(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') box.hidden = true; });
  var before = M.onchange;
  M.onchange = function () { before(); draw(); };

  var b = document.createElement('button');
  b.type = 'button'; b.className = 'home-sound'; b.id = 'mSongs'; b.title = 'Choose the music'; b.setAttribute('aria-label', 'Choose the music');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
  b.addEventListener('click', R.openSongs);
  sound.after(b);
})();
