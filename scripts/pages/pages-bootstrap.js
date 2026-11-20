/* The public demo uses a service worker for the offline catalog/cart API. */
(() => {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  const script = new URL(document.currentScript.src);
  const base = new URL('.', script);
  const worker = new URL('pages-worker.js', base);
  worker.search = script.search;
  const hasActiveVersion = () => navigator.serviceWorker.controller?.scriptURL === worker.href;
  if (!hasActiveVersion()) {
    document.documentElement.style.visibility = 'hidden';
    const timeout = setTimeout(() => { document.documentElement.style.visibility = ''; }, 10000);
    const onControllerChange = () => {
      if (!hasActiveVersion()) return;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      clearTimeout(timeout);
      location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
  }
  navigator.serviceWorker.register(worker.href, {scope: base.pathname, updateViaCache: 'none'})
    .catch(() => { document.documentElement.style.visibility = ''; });
})();
