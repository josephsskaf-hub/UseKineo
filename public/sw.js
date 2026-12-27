/* Push #427 — Kineo service worker.
 * Purpose: receive Web Push and show the "video ready" notification.
 * Pushes are sent WITHOUT payload (no encryption needed server-side),
 * so the notification text lives here. Click opens the film that is ready.
 */

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  // Payload-less push → static notification. If a payload ever gets added
  // server-side, prefer it.
  let title = '🎬 Your film is ready'
  let body = 'Tap to watch it.'
  let url = '/api/push/filme'
  try {
    if (event.data) {
      const d = event.data.json()
      if (d.title) title = d.title
      if (d.body) body = d.body
      if (d.url) url = d.url
    }
  } catch {
    /* keep defaults */
  }

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'video-ready',
      data: { url },
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/api/push/filme'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      // A page that makes films is already showing this one: bring it back as it is.
      const making = list.find((c) => /^\/(create|studio|generate)(\/|$)/.test(new URL(c.url).pathname))
      if (making) return making.focus()
      if (list.length) return list[0].navigate(url).then((c) => (c || list[0]).focus())
      return self.clients.openWindow(url)
    })
  )
})
