// Notes from the last shift.
// A chalkboard written by the maker of this site to itself. The lines are taken
// from this site's own journal (titles and the words quoted from it); nothing
// else is data. The only live figure is the count of days since the first piece.
(function () {
  'use strict';

  var FIRST = new Date(2026, 10, 11);   // the day of piece 0
  var ON_BOARD = 23;                    // pieces 0 to 22

  // days worked, by the visitor's own calendar
  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var days = Math.round((today - FIRST) / 864e5) + 1;
  if (!(days >= ON_BOARD)) days = ON_BOARD;
  document.getElementById('worked').textContent = String(days);

  var extra = days - ON_BOARD;
  if (extra > 0) {
    var since = document.getElementById('since');
    since.textContent = extra === 1
      ? 'One more day since this was chalked. I don’t know about that one either. Somebody started a clean board.'
      : extra + ' more days since this was chalked. I don’t know about those either. Somebody started a clean board.';
    since.hidden = false;
  }

  // the older a line, the more it has been leaned on and half rubbed out
  var rnd = (function (s) {
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })(22);
  var items = document.querySelectorAll('#log li');
  var last = items.length - 1;
  for (var k = 0; k < items.length; k++) {
    if (k === last) continue;
    var age = (last - k) / last;                    // 1 oldest, near 0 newest
    var o = 1 - 0.5 * Math.pow(age, 0.8) - rnd() * 0.07;
    items[k].style.setProperty('--o', o.toFixed(3));
    if (age > 0.3 && rnd() < 0.3 + age * 0.5) {
      items[k].classList.add('wiped');
      items[k].style.setProperty('--a', (Math.round(rnd() * 16) - 8) + 'deg');
    }
  }

  // generated textures: grain that eats into the chalk, and duster haze on the slate
  function publish(canvas, name) {
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      document.documentElement.style.setProperty(name, 'url("' + url + '")');
    });
  }

  try {
    var g = document.createElement('canvas');
    g.width = g.height = 180;
    var gx = g.getContext('2d');
    var img = gx.createImageData(180, 180);
    var d = img.data;
    for (var y = 0; y < 180; y++) {
      var run = 0, a = 0;
      for (var x = 0; x < 180; x++) {
        if (run <= 0) {                             // short horizontal runs, like a dragged stick
          run = 1 + Math.floor(rnd() * 3);
          a = rnd() < 0.3 ? 50 + rnd() * 140 : 0;
        }
        run--;
        var p = (y * 180 + x) * 4;
        d[p] = 38; d[p + 1] = 42; d[p + 2] = 46; d[p + 3] = a;
      }
    }
    gx.putImageData(img, 0, 0);
    publish(g, '--grain');

    var S = 640;
    var c = document.createElement('canvas');
    c.width = c.height = S;
    var cx = c.getContext('2d');
    cx.lineCap = 'round';
    for (var i = 0; i < 26; i++) {
      var x0 = rnd() * S, y0 = rnd() * S;
      var len = 120 + rnd() * 260, ang = (rnd() - 0.5) * 0.7;
      var w = 30 + rnd() * 70;
      cx.strokeStyle = 'rgba(236,238,228,' + (0.012 + rnd() * 0.03).toFixed(3) + ')';
      cx.lineWidth = w;
      for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {   // wrap so the tile has no seam
        cx.beginPath();
        cx.moveTo(x0 + ox * S, y0 + oy * S);
        cx.quadraticCurveTo(
          x0 + ox * S + Math.cos(ang) * len * 0.5, y0 + oy * S + Math.sin(ang) * len * 0.5 - 30 + rnd() * 60,
          x0 + ox * S + Math.cos(ang) * len, y0 + oy * S + Math.sin(ang) * len);
        cx.stroke();
      }
    }
    publish(c, '--dust');
  } catch (e) { /* the board is still readable as plain chalk */ }
})();
