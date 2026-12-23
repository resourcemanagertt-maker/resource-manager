// Resource Manager service worker, build 3e4bd63796
const CACHE = 'rm-shell-3e4bd63796';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== 'rm-photos'; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Item photos (small thumbnails only) are kept on the phone: seen once, they never load again, so Find stays quick.
var PHOTOS = 'rm-photos';
function trim(c) { return c.keys().then(function (ks) { if (ks.length > 300) return Promise.all(ks.slice(0, ks.length - 300).map(function (k) { return c.delete(k); })); }); }
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method === 'GET' && url.hostname === 'lh3.googleusercontent.com' && url.pathname.indexOf('/d/') === 0) {
    e.respondWith(caches.open(PHOTOS).then(function (c) {
      return c.match(e.request.url).then(function (m) {
        return m || fetch(e.request.url, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (r && r.ok) { c.put(e.request.url, r.clone()).then(function () { return trim(c); }); } return r; }).catch(function () { return fetch(e.request); });
      });
    }));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // a page load always asks the server whether the page changed (a 304 when it did not), so an update is never held back by the browser's own copy
  var req = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request;
  e.respondWith(fetch(req).then(function (r) {
    if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); });
  }));
});
