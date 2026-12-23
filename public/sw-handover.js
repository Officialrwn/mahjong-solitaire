// Runs inside the service worker. Releases before the new-version notice never ask a waiting version to start:
// they reload by themselves once one has taken over. So take over at once on a phone where no game with the
// notice has run yet (such a game leaves the mark, src/updates.ts); from then on a new version waits for it.
self.addEventListener('install', (event) => {
  const handOver = async () => {
    if (self.registration.active && !(await caches.has('mahjong-notice'))) await self.skipWaiting()
  }
  event.waitUntil(handOver())
})
