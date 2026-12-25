// Minimal network-first Service Worker enabling PWA installability for Animenova TV
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Pass all requests through to network so streams/APIs stay fresh
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request));
});
