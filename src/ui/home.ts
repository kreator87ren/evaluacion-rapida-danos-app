import { h, montar } from './helpers.js';
import { store } from '../store/store.js';
import { listarInspecciones, obtenerInspeccion, eliminarInspeccion } from '../storage/repository.js';
import { COLORES_ETIQUETA } from '../logic/constants.js';
import { COLOR_NARANJA } from './components/tarjeta.js';
import type { Inspeccion } from '../types/inspeccion.js';
import type { UsuarioSesion } from '../services/auth.js';

/** Modal de confirmación antes de borrar una inspección definitivamente. */
function confirmarEliminarInspeccion(item: Inspeccion, alConfirmar: () => void): void {
  const cerrar = () => overlay.remove();
  const nombre = item.informacionGeneral.datosGenerales.nombreONumero || item.encabezado.planillaNumero;
  const overlay = h('div', { class: 'fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-6' }, [
    h('div', { class: 'bg-white rounded-2xl p-5 max-w-sm w-full' }, [
      h('p', { class: 'text-lg font-extrabold text-slate-800 mb-2' }, ['¿Eliminar esta inspección?']),
      h('p', { class: 'text-slate-600 text-sm leading-relaxed mb-5' }, [
        `"${nombre}" se borrará de este dispositivo de forma permanente. Esta acción no se puede deshacer.`,
      ]),
      h('div', { class: 'flex gap-2.5' }, [
        h('button', { type: 'button', class: 'flex-1 py-2.5 rounded-full bg-slate-100 text-slate-600 font-bold text-sm', onclick: cerrar }, ['Cancelar']),
        h(
          'button',
          {
            type: 'button',
            class: 'flex-1 py-2.5 rounded-full bg-red-600 text-white font-bold text-sm',
            onclick: () => {
              cerrar();
              alConfirmar();
            },
          },
          ['Eliminar']
        ),
      ]),
    ]),
  ]);
  document.body.appendChild(overlay);
}

/** Pantalla inicial: lista de inspecciones guardadas offline + nueva inspección. */
export async function renderHome(
  contenedor: HTMLElement,
  alAbrirWizard: () => void,
  usuario?: UsuarioSesion | null,
  alCerrarSesion?: () => void,
  aviso?: string
): Promise<void> {
  const inspecciones = await listarInspecciones().catch(() => []);

  const recargar = () => renderHome(contenedor, alAbrirWizard, usuario, alCerrarSesion);

  const lista =
    inspecciones.length === 0
      ? h('p', { class: 'text-center text-slate-400 mt-10' }, ['Aún no hay inspecciones guardadas en este dispositivo.'])
      : h(
          'div',
          { class: 'flex flex-col gap-2.5' },
          inspecciones.map((item) => {
            const colores = item.resultados.dictamen.etiqueta ? COLORES_ETIQUETA[item.resultados.dictamen.etiqueta] : null;
            return h('div', { class: 'flex items-center gap-2 bg-slate-50 rounded-xl p-3.5' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'flex-1 flex items-center justify-between text-left min-w-0',
                  onclick: async () => {
                    const completa = await obtenerInspeccion(item.id);
                    if (completa) {
                      store.cargarInspeccion(completa);
                      alAbrirWizard();
                    }
                  },
                },
                [
                  h('div', { class: 'flex-1 min-w-0' }, [
                    h('p', { class: 'font-bold text-slate-800 text-sm truncate' }, [`${item.encabezado.planillaNumero} — ${item.informacionGeneral.datosGenerales.nombreONumero || '(sin nombre)'}`]),
                    h('p', { class: 'text-slate-400 text-xs mt-1' }, [
                      `${item.encabezado.fechaInspeccion} · ${item.estadoSync === 'borrador' ? 'Borrador' : item.estadoSync === 'pendiente_sync' ? 'Pendiente de exportar' : 'Cerrada'}`,
                    ]),
                  ]),
                  colores
                    ? h('span', { class: 'px-2.5 py-1.5 rounded-full text-xs font-extrabold ml-2 flex-shrink-0', style: `background:${colores.fondo};color:${colores.texto}` }, [item.resultados.dictamen.etiqueta!])
                    : '',
                ]
              ),
              h(
                'button',
                {
                  type: 'button',
                  class: 'flex-shrink-0 w-9 h-9 rounded-full text-red-600 text-lg',
                  'aria-label': 'Eliminar inspección',
                  onclick: () =>
                    confirmarEliminarInspeccion(item, async () => {
                      await eliminarInspeccion(item.id).catch(() => {});
                      recargar();
                    }),
                },
                ['🗑️']
              ),
            ]);
          })
        );

  const cintillo = h('div', { class: 'fv-cintillo' }, [h('img', { src: './assets/cintillo-institucional.png', alt: 'Ministerio del Poder Popular para Ciencia y Tecnología · FUNVISIS' })]);

  const hero = h('div', { class: 'fv-hero' }, [
    h('h1', {}, ['Evaluación Rápida de Daños']),
    h('p', {}, ['DEPARTAMENTO DE INGENIERÍA SÍSMICA']),
  ]);

  const barraUsuario = usuario
    ? h('div', { class: 'flex items-center justify-between gap-2 px-5 py-2.5 bg-slate-50 border-b border-slate-100' }, [
        h('div', { class: 'min-w-0' }, [
          h('p', { class: 'text-xs font-extrabold text-slate-700 truncate' }, [usuario.nombre]),
          h('p', { class: 'text-[11px] text-slate-400 truncate' }, [
            usuario.offline ? `${usuario.email} · Sesión offline` : usuario.email,
          ]),
        ]),
        alCerrarSesion
          ? h(
              'button',
              {
                type: 'button',
                class: 'flex-shrink-0 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-200 font-bold text-xs transition',
                onclick: alCerrarSesion,
              },
              ['Salir']
            )
          : '',
      ])
    : '';

  const bannerAviso = aviso
    ? h('div', { class: 'rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 mb-4' }, [aviso])
    : '';

  const pagina = h('div', {}, [
    cintillo,
    hero,
    barraUsuario,
    h('div', { class: 'p-5' }, [
      bannerAviso,
      h(
        'button',
        {
          type: 'button',
          class: `w-full bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white font-extrabold py-3.5 rounded-full mb-5`,
          onclick: async () => {
            await store.iniciarNuevaInspeccion();
            alAbrirWizard();
          },
        },
        ['+ Nueva inspección']
      ),
      lista,
      h('p', { class: 'text-center text-slate-300 text-xs mt-10' }, [`© ${new Date().getFullYear()} Ing. Mario Rendón · Funciona 100% sin conexión`]),
    ]),
  ]);

  montar(contenedor, pagina);
}
