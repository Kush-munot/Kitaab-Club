// Only for the daily line notification. It caches nothing, so the app still needs a connection.
self.addEventListener("push", (event) => {
  const { title = "Kitaab Club", body = "" } = event.data?.json() ?? {};
  event.waitUntil(self.registration.showNotification(title, { body, icon: "/icon-192.png", tag: "daily-line" }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/home"));
});
