// Offline support: the app and all six books are saved on install;
// tafsir surahs are saved the first time you open each one.
const VERSION = "ilm-v9";
const SHELL = [
  "./", "index.html", "style.css", "app.js", "manifest.webmanifest",
  "fonts/Amiri-Regular.ttf", "fonts/Amiri-Bold.ttf",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "data/catalog.json", "data/audio.json", "data/names.json", "data/quiz.json", "data/terms.json", "data/jalalayn/index.json",
  "data/books/tibyan.json", "data/books/nur-yaqin.json", "data/books/sanusiyya.json",
  "data/books/abishuja.json", "data/books/arbain.json", "data/books/bidaya.json", "data/books/maqsad.json",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Audio streams straight from the network (Safari needs real range requests for audio).
  if (e.request.destination === "audio" || url.pathname.endsWith(".mp3")) return;
  // App code and all data (.json): network first so updates always arrive; saved copy only when offline.
  const isCode = /\/(index\.html|app\.js|style\.css|sw\.js)?$/.test(url.pathname) || url.pathname.endsWith("/") || url.pathname.endsWith(".json");
  if (isCode) {
    e.respondWith(
      fetch(e.request).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res; })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  // Fonts and icons: cache first.
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return res;
    }))
  );
});
