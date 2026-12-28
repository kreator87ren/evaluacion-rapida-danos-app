/**
 * Service Worker — cachea el shell de la PWA (HTML, JS, íconos y assets)
 * pero deja pasar SIEMPRE las peticiones a /api/* directo a la red para
 * garantizar datos en tiempo real desde la API REST.
 */
const CACHE_VERSION = 'funvisis-evr-v10';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './assets/cintillo-institucional.png',
  './assets/sismograma-marca-agua.png',
  './app/main.js',
  './app/types/reporte.js',
  './app/services/api.js',
  './app/services/media.js',
  './app/ui/helpers.js',
  './app/ui/toast.js',
  './app/ui/formModal.js',
  './app/ui/detailModal.js',
  './app/ui/dashboard.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.addAll(APP_SHELL).catch((err) => {
        console.warn('SW: no se pudo precachear todo el app shell', err);
      })
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) =>
        Promise.all(claves.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
      )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Nunca cachear respuestas de la API REST
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(request)
      .then((respuesta) => {
        if (respuesta && respuesta.status === 200) {
          const copia = respuesta.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copia));
        }
        return respuesta;
      })
      .catch(() => caches.match(request))
  );
});
