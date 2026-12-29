import { renderHome } from './ui/home.js';
import { renderWizard } from './ui/wizard.js';

const raiz = document.getElementById('app');
if (!raiz) throw new Error('No se encontró el contenedor #app en index.html');

let detenerSuscripcionWizard: (() => void) | null = null;

async function mostrarHome(): Promise<void> {
  if (detenerSuscripcionWizard) {
    detenerSuscripcionWizard();
    detenerSuscripcionWizard = null;
  }
  await renderHome(raiz as HTMLElement, mostrarWizard);
}

function mostrarWizard(): void {
  detenerSuscripcionWizard = renderWizard(raiz as HTMLElement, () => {
    mostrarHome();
  });
}

mostrarHome();

// Registro del Service Worker para funcionamiento offline e instalación
// como PWA. Se registra después de pintar la pantalla inicial para no
// retrasar el primer renderizado.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  });
}
