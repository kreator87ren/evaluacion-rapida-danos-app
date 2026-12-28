import { h, montar } from './helpers.js';
import { reportesApi } from '../services/api.js';
import { tiempoRelativo } from '../services/media.js';
import {
  ESTADOS,
  ESTILO_ESTADO,
  ESTILO_SEVERIDAD,
  SEVERIDADES,
  type EstadoReporte,
  type Reporte,
  type ResumenReportes,
  type Severidad,
} from '../types/reporte.js';
import { abrirFormularioNuevoReporte } from './formModal.js';
import { abrirDetalleReporte } from './detailModal.js';
import { mostrarToast } from './toast.js';

interface EstadoDashboard {
  reportes: Reporte[];
  resumen: ResumenReportes | null;
  filtroSeveridad: Severidad | '';
  filtroEstado: EstadoReporte | '';
  busqueda: string;
  cargando: boolean;
  error: string | null;
}

export function iniciarDashboard(contenedor: HTMLElement): void {
  const estado: EstadoDashboard = {
    reportes: [],
    resumen: null,
    filtroSeveridad: '',
    filtroEstado: '',
    busqueda: '',
    cargando: true,
    error: null,
  };

  let timerBusqueda: number | null = null;

  const cargarTodo = async (silencioso = false) => {
    if (!silencioso) {
      estado.cargando = true;
      estado.error = null;
      render();
    }
    try {
      const [resResumen, resLista] = await Promise.all([
        reportesApi.resumen(),
        reportesApi.listar({
          severidad: estado.filtroSeveridad,
          estado: estado.filtroEstado,
          q: estado.busqueda,
        }),
      ]);
      estado.resumen = resResumen;
      estado.reportes = resLista.reportes;
      estado.error = null;
    } catch (err) {
      estado.error = err instanceof Error ? err.message : 'Error al conectar con la API.';
    } finally {
      estado.cargando = false;
      render();
    }
  };

  const abrirDetalle = async (id: string) => {
    try {
      const detalle = await reportesApi.obtener(id);
      abrirDetalleReporte(detalle, {
        alActualizar: () => cargarTodo(true),
        alEliminar: () => cargarTodo(true),
      });
    } catch (err) {
      mostrarToast(
        err instanceof Error ? err.message : 'No se pudo cargar el detalle del reporte.',
        'error'
      );
    }
  };

  const abrirNuevo = () => {
    abrirFormularioNuevoReporte(() => {
      estado.filtroSeveridad = '';
      estado.filtroEstado = '';
      estado.busqueda = '';
      cargarTodo(true);
    });
  };

  const renderResumen = (): HTMLElement => {
    const r = estado.resumen;
    const total = r?.total ?? 0;

    const tarjetasSev = (['Crítico', 'Grave', 'Moderado', 'Leve'] as Severidad[]).map((sev) => {
      const count = r?.porSeveridad[sev] ?? 0;
      const activo = estado.filtroSeveridad === sev;
      const st = ESTILO_SEVERIDAD[sev];
      return h(
        'button',
        {
          type: 'button',
          class: `text-left rounded-2xl border p-3.5 transition ${st.cardBg} ${
            activo ? 'ring-2 ring-slate-900 shadow-sm' : ''
          }`,
          onclick: () => {
            estado.filtroSeveridad = activo ? '' : sev;
            cargarTodo();
          },
        },
        [
          h('div', { class: 'flex items-center justify-between mb-1.5' }, [
            h('span', { class: `text-xs font-extrabold uppercase tracking-wide ${st.text}` }, [sev]),
            h('span', { class: `w-2.5 h-2.5 rounded-full ${st.dot}` }),
          ]),
          h('p', { class: 'text-2xl font-black text-slate-900 leading-none' }, [String(count)]),
        ]
      );
    });

    const pillsEstado = ESTADOS.map((est) => {
      const count = r?.porEstado[est] ?? 0;
      const activo = estado.filtroEstado === est;
      return h(
        'button',
        {
          type: 'button',
          class: `inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold transition ${
            activo
              ? 'bg-[#081B2D] text-white border-[#081B2D]'
              : `${ESTILO_ESTADO[est]} hover:opacity-85`
          }`,
          onclick: () => {
            estado.filtroEstado = activo ? '' : est;
            cargarTodo();
          },
        },
        [
          h('span', {}, [est]),
          h(
            'span',
            {
              class: `px-1.5 py-0.5 rounded-full text-[11px] font-black ${
                activo ? 'bg-white/20 text-white' : 'bg-white/80 text-slate-800'
              }`,
            },
            [String(count)]
          ),
        ]
      );
    });

    return h('section', { class: 'space-y-3' }, [
      h('div', { class: 'flex flex-wrap items-center justify-between gap-2' }, [
        h('div', { class: 'flex items-center gap-2' }, [
          h('h2', { class: 'text-sm font-extrabold text-slate-800' }, ['Resumen en tiempo real']),
          h(
            'span',
            { class: 'px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-xs font-extrabold' },
            [`${total} total`]
          ),
        ]),
        h(
          'button',
          {
            type: 'button',
            class: 'text-xs font-bold text-slate-500 hover:text-orange-600 transition',
            onclick: () => cargarTodo(),
          },
          ['↻ Actualizar']
        ),
      ]),
      h('div', { class: 'grid grid-cols-2 sm:grid-cols-4 gap-2.5' }, tarjetasSev),
      h('div', { class: 'flex flex-wrap items-center gap-2 pt-0.5' }, [
        h('span', { class: 'text-xs font-bold text-slate-400 mr-1' }, ['Por estado:']),
        ...pillsEstado,
      ]),
    ]);
  };

  const renderFiltros = (): HTMLElement => {
    const hayFiltros = Boolean(estado.filtroSeveridad || estado.filtroEstado || estado.busqueda.trim());

    const selectSev = h(
      'select',
      {
        'aria-label': 'Filtrar por severidad',
        class: 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 focus:border-orange-500 focus:outline-none',
        onchange: (ev: Event) => {
          estado.filtroSeveridad = (ev.target as HTMLSelectElement).value as Severidad | '';
          cargarTodo();
        },
      },
      [
        h('option', { value: '', selected: estado.filtroSeveridad === '' }, ['Todas las severidades']),
        ...SEVERIDADES.map((s) => h('option', { value: s, selected: estado.filtroSeveridad === s }, [s])),
      ]
    );

    const selectEst = h(
      'select',
      {
        'aria-label': 'Filtrar por estado',
        class: 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 focus:border-orange-500 focus:outline-none',
        onchange: (ev: Event) => {
          estado.filtroEstado = (ev.target as HTMLSelectElement).value as EstadoReporte | '';
          cargarTodo();
        },
      },
      [
        h('option', { value: '', selected: estado.filtroEstado === '' }, ['Todos los estados']),
        ...ESTADOS.map((e) => h('option', { value: e, selected: estado.filtroEstado === e }, [e])),
      ]
    );

    const inputBuscar = h('input', {
      type: 'search',
      value: estado.busqueda,
      placeholder: 'Buscar por título, dirección o tipo...',
      class: 'flex-1 min-w-[180px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none',
      oninput: (ev: Event) => {
        estado.busqueda = (ev.target as HTMLInputElement).value;
        if (timerBusqueda) window.clearTimeout(timerBusqueda);
        timerBusqueda = window.setTimeout(() => cargarTodo(true), 280);
      },
    });

    return h('section', { class: 'bg-slate-50 border border-slate-200/80 rounded-2xl p-3 flex flex-wrap items-center gap-2' }, [
      inputBuscar,
      selectSev,
      selectEst,
      hayFiltros
        ? h(
            'button',
            {
              type: 'button',
              class: 'px-3 py-2 rounded-xl bg-slate-200/80 hover:bg-slate-300/80 text-slate-700 text-xs font-bold transition',
              onclick: () => {
                estado.filtroSeveridad = '';
                estado.filtroEstado = '';
                estado.busqueda = '';
                cargarTodo();
              },
            },
            ['Limpiar']
          )
        : null,
    ]);
  };

  const renderLista = (): HTMLElement => {
    if (estado.cargando) {
      return h('div', { class: 'grid grid-cols-1 md:grid-cols-2 gap-3' }, [
        ...[1, 2, 3, 4].map(() =>
          h('div', { class: 'h-36 rounded-2xl bg-slate-100 animate-pulse border border-slate-200/60' })
        ),
      ]);
    }

    if (estado.error) {
      return h('div', { class: 'rounded-2xl bg-red-50 border border-red-200 p-5 text-center space-y-3' }, [
        h('p', { class: 'text-sm font-bold text-red-800' }, ['No se pudieron cargar los reportes']),
        h('p', { class: 'text-xs text-red-600' }, [estado.error]),
        h(
          'button',
          {
            type: 'button',
            class: 'px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-extrabold',
            onclick: () => cargarTodo(),
          },
          ['Reintentar conexión']
        ),
      ]);
    }

    if (estado.reportes.length === 0) {
      const hayFiltros = Boolean(estado.filtroSeveridad || estado.filtroEstado || estado.busqueda.trim());
      return h('div', { class: 'rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center space-y-3' }, [
        h('p', { class: 'text-sm font-bold text-slate-700' }, [
          hayFiltros
            ? 'No hay reportes que coincidan con estos filtros.'
            : 'Todavía no hay reportes registrados.',
        ]),
        h('p', { class: 'text-xs text-slate-400' }, [
          hayFiltros
            ? 'Prueba limpiando los filtros o registra un nuevo hallazgo.'
            : 'Crea el primer reporte de daño en campo usando el botón superior.',
        ]),
        hayFiltros
          ? h(
              'button',
              {
                type: 'button',
                class: 'px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold',
                onclick: () => {
                  estado.filtroSeveridad = '';
                  estado.filtroEstado = '';
                  estado.busqueda = '';
                  cargarTodo();
                },
              },
              ['Ver todos los reportes']
            )
          : h(
              'button',
              {
                type: 'button',
                class: 'px-4 py-2.5 rounded-xl bg-[#F97316] text-white text-xs font-extrabold',
                onclick: abrirNuevo,
              },
              ['+ Crear primer reporte']
            ),
      ]);
    }

    return h(
      'div',
      { class: 'grid grid-cols-1 md:grid-cols-2 gap-3' },
      estado.reportes.map((rep) => {
        const st = ESTILO_SEVERIDAD[rep.severidad];
        const tieneGps = rep.latitud !== null && rep.longitud !== null;
        return h(
          'article',
          {
            class: `group cursor-pointer rounded-2xl bg-white border border-slate-200 border-l-4 ${st.border} p-4 shadow-sm hover:shadow-md hover:border-slate-300 transition flex flex-col justify-between gap-3`,
            onclick: () => abrirDetalle(rep.id),
          },
          [
            h('div', { class: 'space-y-2' }, [
              h('div', { class: 'flex items-center justify-between gap-2' }, [
                h('div', { class: 'flex flex-wrap items-center gap-1.5' }, [
                  h('span', { class: `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${st.badge}` }, [
                    h('span', { class: `w-1.5 h-1.5 rounded-full ${st.dot}` }),
                    rep.severidad,
                  ]),
                  h('span', { class: `inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${ESTILO_ESTADO[rep.estado]}` }, [
                    rep.estado,
                  ]),
                ]),
                h('span', { class: 'text-[11px] text-slate-400 font-medium flex-shrink-0' }, [
                  tiempoRelativo(rep.fechaCreacion),
                ]),
              ]),
              h('div', { class: 'flex gap-3' }, [
                h('div', { class: 'flex-1 min-w-0' }, [
                  h('h3', { class: 'font-extrabold text-slate-900 text-sm leading-snug group-hover:text-orange-600 transition line-clamp-2' }, [
                    rep.titulo,
                  ]),
                  h('p', { class: 'text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed' }, [
                    rep.descripcion,
                  ]),
                ]),
                rep.foto
                  ? h('img', {
                      src: rep.foto,
                      alt: 'Evidencia',
                      class: 'w-16 h-16 rounded-xl object-cover border border-slate-200 flex-shrink-0',
                    })
                  : null,
              ]),
            ]),
            h('div', { class: 'pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500' }, [
              h('span', { class: 'font-semibold text-slate-700 truncate max-w-[60%]' }, [
                `🏷️ ${rep.tipoDano}`,
              ]),
              h('span', { class: 'truncate max-w-[38%]' }, [
                tieneGps ? `📍 GPS · ${rep.ubicacion}` : `📍 ${rep.ubicacion}`,
              ]),
            ]),
          ]
        );
      })
    );
  };

  const render = () => {
    const cintillo = h('div', { class: 'fv-cintillo' }, [
      h('img', {
        src: './assets/cintillo-institucional.png',
        alt: 'Ministerio del Poder Popular para Ciencia y Tecnología · FUNVISIS',
      }),
    ]);

    const hero = h('header', { class: 'fv-hero' }, [
      h('div', { class: 'max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10' }, [
        h('div', { class: 'text-center sm:text-left' }, [
          h('span', { class: 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold mb-2 backdrop-blur-sm' }, [
            h('span', { class: 'w-2 h-2 rounded-full bg-emerald-300' }),
            'API REST conectada · Registro en campo',
          ]),
          h('h1', { class: '!text-center sm:!text-left' }, ['Evaluación Rápida de Daños']),
          h('p', { class: '!text-center sm:!text-left' }, [
            'DEPARTAMENTO DE INGENIERÍA SÍSMICA · PANEL OPERATIVO EN CAMPO',
          ]),
        ]),
        h(
          'button',
          {
            type: 'button',
            class: 'w-full sm:w-auto px-5 py-3 rounded-full bg-[#081B2D] hover:bg-slate-900 text-white font-extrabold text-sm shadow-lg active:scale-[0.98] transition flex items-center justify-center gap-2',
            onclick: abrirNuevo,
          },
          ['+ Nuevo reporte']
        ),
      ]),
    ]);

    const main = h('main', { class: 'max-w-5xl mx-auto px-4 sm:px-6 py-5 pb-24 space-y-5' }, [
      renderResumen(),
      renderFiltros(),
      h('section', { class: 'space-y-3' }, [
        h('div', { class: 'flex items-center justify-between' }, [
          h('h2', { class: 'text-sm font-extrabold text-slate-800' }, [
            `Reportes registrados (${estado.reportes.length})`,
          ]),
          h('span', { class: 'text-xs text-slate-400' }, ['Toca una tarjeta para ver o editar']),
        ]),
        renderLista(),
      ]),
      h('footer', { class: 'text-center text-slate-400 text-xs pt-6 border-t border-slate-100' }, [
        `© ${new Date().getFullYear()} FUNVISIS · Ing. Mario Rendón · PWA Full Stack sobre Netlify`,
      ]),
    ]);

    // Botón flotante rápido para uso con una sola mano en móviles
    const fabMobile = h(
      'button',
      {
        type: 'button',
        'aria-label': 'Nuevo reporte de daño',
        class: 'sm:hidden fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-2xl font-black shadow-xl flex items-center justify-center active:scale-95 transition',
        onclick: abrirNuevo,
      },
      ['+']
    );

    montar(contenedor, h('div', { class: 'min-h-screen bg-[#F4F6FB]' }, [cintillo, hero, main, fabMobile]));
  };

  cargarTodo();
}
