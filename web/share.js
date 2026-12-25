/* Draws one team as a picture to send to friends. FNG_SHARE.draw returns a canvas; index.html turns it into a file.
   It uses team logos, not player photos: a photo from another site can block the canvas from being saved. */
(function () {
  'use strict';
  var W = 1080, H = 1350, PAD = 60, INK = '#EEF3EF', GOLD = '#F5C451';

  // A weekly team has no grade, so there's no grade box and its name gets the room.
  // t: { name, place, points, grade, season, colors (from FNG.teamTheme), rows: [{ slot, name, logo (a loaded image), points, best }] }
  function draw(t) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), k = t.colors, accent = k['--turf'];
    c.width = W; c.height = H;
    // Shrinks the text until it fits in max, so a long name never runs into what's next to it.
    function text(s, left, y, font, size, color, max, align) {
      x.fillStyle = color; x.textAlign = align || 'left';
      do x.font = font.replace('#', size + 'px'); while (x.measureText(s).width > max && --size > 12);
      x.fillText(s, left, y);
    }
    function box(left, top, w, h, r, fill, stroke) {
      x.beginPath();
      if (x.roundRect) x.roundRect(left, top, w, h, r); else x.rect(left, top, w, h);
      x.fillStyle = fill; x.fill();
      if (stroke) { x.strokeStyle = stroke; x.lineWidth = 4; x.stroke(); }
    }
    var BIG = '900 # Archivo,sans-serif', MID = '800 # Archivo,sans-serif', SMALL = '600 # Inter,sans-serif', mute = k['--mute'];

    x.fillStyle = k['--bg']; x.fillRect(0, 0, W, H);
    var glow = x.createRadialGradient(W / 2, -150, 0, W / 2, -150, 900);
    glow.addColorStop(0, accent); glow.addColorStop(1, 'transparent');
    x.globalAlpha = 0.22; x.fillStyle = glow; x.fillRect(0, 0, W, H); x.globalAlpha = 1;

    text('ROLL & DRAFT', PAD, 92, BIG, 38, INK, 400);
    text(t.season, W - PAD, 90, SMALL, 28, mute, 520, 'right');

    var gold = t.grade === 'S' ? GOLD : accent;
    if (t.grade) {
      box(W - PAD - 250, 130, 250, 250, 32, k['--panel'], gold);
      text(t.grade, W - PAD - 125, 302, BIG, 190, gold, 230, 'center');
      text('DRAFT GRADE', W - PAD - 125, 352, MID, 24, INK, 230, 'center');
    }
    var room = t.grade ? 660 : W - PAD * 2;

    text(t.name, PAD, 215, BIG, 84, INK, room);
    text(t.points + ' points', PAD, 300, BIG, 60, accent, room);
    text(t.place, PAD, 356, SMALL, 32, mute, room);

    t.rows.forEach(function (r, i) {
      var top = 416 + i * 92, mid = top + 41;
      box(PAD, top, W - PAD * 2, 82, 18, k['--panel2'], r.best ? accent : null);
      text(r.slot, PAD + 24, mid + 9, MID, 26, mute, 80);
      x.save(); x.shadowColor = '#fff'; x.shadowBlur = 6; // a light edge, like the site's, so a dark logo still shows
      var s = 62 / Math.max(r.logo.naturalWidth, r.logo.naturalHeight), w = r.logo.naturalWidth * s, h = r.logo.naturalHeight * s;
      if (w) x.drawImage(r.logo, PAD + 146 - w / 2, mid - h / 2, w, h);
      x.restore();
      text(r.name, PAD + 200, mid + 12, SMALL, 34, INK, r.best ? 460 : 570);
      if (r.best) text('MVP', W - PAD - 170, mid + 10, MID, 26, accent, 90, 'right');
      text(r.points, W - PAD - 24, mid + 12, BIG, 34, INK, 130, 'right');
    });
    text('Play it at ayank.org/roll-and-draft', W / 2, 1302, MID, 30, INK, W - PAD * 2, 'center');
    return c;
  }

  window.FNG_SHARE = { draw: draw };
})();
