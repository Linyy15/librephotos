/**
 * Registering the service worker (1.6.0.42).
 *
 * Only in a production build, and only where the browser has it: a worker in
 * development would keep its (empty) cache around between edits and make a
 * stale fetch handler a support question. The worker never caches the app, so
 * registration is safe to leave on once it exists.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) {
    return;
  }
  if (!("serviceWorker" in navigator)) {
    return;
  }
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Installability is a bonus: the app works without it.
    });
  });
}
