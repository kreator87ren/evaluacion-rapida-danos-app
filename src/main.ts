import { iniciarDashboard } from './ui/dashboard.js';

const raiz = document.getElementById('app');
if (!raiz) {
  throw new Error('No se encontró el contenedor #app en index.html');
}

iniciarDashboard(raiz);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  });
}
