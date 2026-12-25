/* Roll & Draft service worker: lets the game install as an app and open without a connection.
   Always tries the network first, so a new version or today's players show up right away,
   and falls back to the last copy it saw when you're offline. */
var CACHE = 'rnd-v8';
var CORE = ['./', 'index.html', 'web/broadcast.css', 'web/engine.js', 'web/teams.js', 'web/players.js', 'web/data/statlines.js', 'web/app.js', 'web/online.js', 'web/weekly.js', 'web/home.js', 'web/friends.js', 'web/live.js', 'web/reactions.js', 'web/focus.js', 'web/scenes.js', 'web/music.js', 'web/nums.js', 'web/share.js', 'web/resume.js', 'web/sport.js', 'web/icons/icon-192.png', 'favicon.ico'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE).catch(function () {}); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Firebase, ESPN and photos go straight to the network
  var key = url.origin + url.pathname; // one copy per file: the ?v= and hourly &h= parts would otherwise pile up old ones
  e.respondWith(fetch(e.request).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(key).then(function (hit) { return hit || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()); }); // a page can fall back to the game; a missing picture or script can't
  }));
});
