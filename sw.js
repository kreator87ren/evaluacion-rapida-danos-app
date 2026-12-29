/**
 * Service Worker — cachea el "app shell" para que la aplicación funcione
 * 100% sin conexión después de la primera carga (requisito offline-first).
 * Estrategia: cache-first con actualización en segundo plano para todo lo
 * que ya esté en caché (incluye el script de Tailwind CDN, que solo se
 * necesita una vez — después corre localmente sin red); cualquier petición
 * nueva se cachea al vuelo la primera vez que se completa con éxito.
 */
const CACHE_VERSION = 'funvisis-evr-v15';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './app/main.js',
  './app/vendor/netlify-identity.js',
  './app/services/auth.js',
  './app/services/cloudSync.js',
  './app/ui/authView.js',
  './app/types/inspeccion.js',
  './app/logic/riesgoEngine.js',
  './app/logic/constants.js',
  './app/logic/municipios.js',
  './app/logic/parroquias.js',
  './app/store/store.js',
  './app/storage/repository.js',
  './app/services/location.js',
  './app/services/photos.js',
  './app/services/print.js',
  './app/services/exportCsv.js',
  './app/ui/helpers.js',
  './app/ui/home.js',
  './app/ui/wizard.js',
  './app/ui/components/riskBadge.js',
  './app/ui/components/opcionABC.js',
  './app/ui/components/opcionSelector.js',
  './app/ui/components/helpModal.js',
  './app/ui/components/signaturePad.js',
  './app/ui/components/sketchCanvas.js',
  './app/ui/components/photoCapture.js',
  './app/ui/components/progressBar.js',
  './app/ui/steps/step0.js',
  './app/ui/steps/step1.js',
  './app/ui/steps/step2.js',
  './app/ui/steps/step3.js',
  './app/ui/steps/step4.js',
  './app/ui/steps/step5.js',
  './app/ui/steps/step6.js',
  './app/ui/steps/step7.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.addAll(APP_SHELL).catch((err) => {
        // No bloquear la instalación si, p. ej., Tailwind CDN no respondió
        // en este momento (sin red durante la primera instalación); el
        // resto del app shell local sigue cacheado.
        console.warn('SW: no se pudo precachear todo el app shell', err);
      })
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((claves) => Promise.all(claves.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Nunca cachear endpoints de autenticación ni la API REST de sincronización
  if (url.pathname.startsWith('/.netlify/identity') || url.pathname.startsWith('/api/')) return;

  event.respondWith(
    caches.match(request).then((cacheada) => {
      const red = fetch(request)
        .then((respuesta) => {
          if (respuesta && respuesta.status === 200) {
            const copia = respuesta.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copia));
          }
          return respuesta;
        })
        .catch(() => undefined);

      // Cache-first: si ya está cacheada, se sirve de inmediato (rápido y
      // funciona sin red) y se actualiza en segundo plano; si no, se espera
      // a la red (y se cachea para la próxima vez sin conexión).
      return cacheada || red;
    })
  );
});
