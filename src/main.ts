import { renderHome } from './ui/home.js';
import { renderWizard } from './ui/wizard.js';
import { renderAuthView } from './ui/authView.js';
import { h, montar } from './ui/helpers.js';
import {
  cerrarSesion,
  inicializarAuth,
  type EstadoInicialAuth,
  type UsuarioSesion,
} from './services/auth.js';

const raiz = document.getElementById('app');
if (!raiz) throw new Error('No se encontró el contenedor #app en index.html');

let detenerSuscripcionWizard: (() => void) | null = null;
let usuarioActual: UsuarioSesion | null = null;
let ultimoEstadoAuth: EstadoInicialAuth = { usuario: null, settings: null };

function mostrarCargando(): void {
  montar(
    raiz as HTMLElement,
    h('div', { class: 'min-h-screen flex flex-col items-center justify-center p-6 text-center bg-white' }, [
      h('div', { class: 'w-9 h-9 rounded-full border-4 border-orange-200 border-t-[#F97316] animate-spin mb-3' }),
      h('p', { class: 'text-xs font-bold text-slate-400' }, ['Verificando sesión...']),
    ])
  );
}

async function manejarCerrarSesion(): Promise<void> {
  if (detenerSuscripcionWizard) {
    detenerSuscripcionWizard();
    detenerSuscripcionWizard = null;
  }
  usuarioActual = null;
  await cerrarSesion();
  mostrarLogin({ usuario: null, settings: ultimoEstadoAuth.settings });
}

async function mostrarHome(aviso?: string): Promise<void> {
  if (detenerSuscripcionWizard) {
    detenerSuscripcionWizard();
    detenerSuscripcionWizard = null;
  }
  await renderHome(raiz as HTMLElement, mostrarWizard, usuarioActual, manejarCerrarSesion, aviso);
}

function mostrarWizard(): void {
  detenerSuscripcionWizard = renderWizard(raiz as HTMLElement, () => {
    mostrarHome();
  });
}

function mostrarLogin(estado: EstadoInicialAuth): void {
  if (detenerSuscripcionWizard) {
    detenerSuscripcionWizard();
    detenerSuscripcionWizard = null;
  }
  renderAuthView(raiz as HTMLElement, estado, (usuario, aviso) => {
    usuarioActual = usuario;
    mostrarHome(aviso);
  });
}

async function arrancar(): Promise<void> {
  mostrarCargando();
  const estado = await inicializarAuth();
  ultimoEstadoAuth = estado;

  if (estado.accionPendiente) {
    mostrarLogin(estado);
    return;
  }

  if (estado.usuario) {
    usuarioActual = estado.usuario;
    await mostrarHome(estado.mensajeAviso);
    return;
  }

  mostrarLogin(estado);
}

arrancar();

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
