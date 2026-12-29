import { renderHome } from './ui/home.js';
import { renderWizard } from './ui/wizard.js';
import { renderAuthView } from './ui/authView.js';
import { h, montar } from './ui/helpers.js';
import { cerrarSesion, inicializarAuth, } from './services/auth.js';
const raiz = document.getElementById('app');
if (!raiz)
    throw new Error('No se encontró el contenedor #app en index.html');
let detenerSuscripcionWizard = null;
let usuarioActual = null;
let ultimoEstadoAuth = { usuario: null, settings: null };
function mostrarCargando() {
    montar(raiz, h('div', { class: 'min-h-screen flex flex-col items-center justify-center p-6 text-center bg-white' }, [
        h('div', { class: 'w-9 h-9 rounded-full border-4 border-orange-200 border-t-[#F97316] animate-spin mb-3' }),
        h('p', { class: 'text-xs font-bold text-slate-400' }, ['Verificando sesión...']),
    ]));
}
async function manejarCerrarSesion() {
    if (detenerSuscripcionWizard) {
        detenerSuscripcionWizard();
        detenerSuscripcionWizard = null;
    }
    usuarioActual = null;
    await cerrarSesion();
    mostrarLogin({ usuario: null, settings: ultimoEstadoAuth.settings });
}
async function mostrarHome(aviso) {
    if (detenerSuscripcionWizard) {
        detenerSuscripcionWizard();
        detenerSuscripcionWizard = null;
    }
    await renderHome(raiz, mostrarWizard, usuarioActual, manejarCerrarSesion, aviso);
}
function mostrarWizard() {
    detenerSuscripcionWizard = renderWizard(raiz, () => {
        mostrarHome();
    });
}
function mostrarLogin(estado) {
    if (detenerSuscripcionWizard) {
        detenerSuscripcionWizard();
        detenerSuscripcionWizard = null;
    }
    renderAuthView(raiz, estado, (usuario, aviso) => {
        usuarioActual = usuario;
        mostrarHome(aviso);
    });
}
async function arrancar() {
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
