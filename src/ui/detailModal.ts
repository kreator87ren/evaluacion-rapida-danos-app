import { h } from './helpers.js';
import { ApiError, reportesApi } from '../services/api.js';
import { formatearFecha } from '../services/media.js';
import {
  ESTADOS,
  ESTILO_ESTADO,
  ESTILO_SEVERIDAD,
  SEVERIDADES,
  TIPOS_DANO,
  type EstadoReporte,
  type Reporte,
  type Severidad,
} from '../types/reporte.js';
import { mostrarToast } from './toast.js';

export function abrirDetalleReporte(
  reporteInicial: Reporte,
  callbacks: { alActualizar: (rep: Reporte) => void; alEliminar: (id: string) => void }
): void {
  let reporte = { ...reporteInicial };
  let severidad: Severidad = reporte.severidad;
  let estado: EstadoReporte = reporte.estado;
  let confirmandoEliminar = false;

  const cerrar = () => {
    document.body.style.overflow = '';
    overlay.remove();
  };

  const cuerpo = h('div', { class: 'p-5 space-y-4 overflow-y-auto max-h-[82vh]' });

  const renderContenido = () => {
    cuerpo.innerHTML = '';

    const estiloSev = ESTILO_SEVERIDAD[reporte.severidad];
    const tieneGps = reporte.latitud !== null && reporte.longitud !== null;

    const inputTitulo = h('input', {
      type: 'text',
      value: reporte.titulo,
      maxlength: 160,
      class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
    }) as HTMLInputElement;

    const selectTipo = h(
      'select',
      {
        class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
      },
      [
        ...TIPOS_DANO.map((t) => h('option', { value: t, selected: t === reporte.tipoDano }, [t])),
        ...(TIPOS_DANO.includes(reporte.tipoDano)
          ? []
          : [h('option', { value: reporte.tipoDano, selected: true }, [reporte.tipoDano])]),
      ]
    ) as HTMLSelectElement;

    const selectEstado = h(
      'select',
      {
        class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
        onchange: (ev: Event) => {
          estado = (ev.target as HTMLSelectElement).value as EstadoReporte;
        },
      },
      ESTADOS.map((est) => h('option', { value: est, selected: est === estado }, [est]))
    ) as HTMLSelectElement;

    const selectSeveridad = h(
      'select',
      {
        class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
        onchange: (ev: Event) => {
          severidad = (ev.target as HTMLSelectElement).value as Severidad;
        },
      },
      SEVERIDADES.map((sev) => h('option', { value: sev, selected: sev === severidad }, [sev]))
    ) as HTMLSelectElement;

    const inputUbicacion = h('input', {
      type: 'text',
      value: reporte.ubicacion || '',
      maxlength: 250,
      class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
    }) as HTMLInputElement;

    const inputDescripcion = h('textarea', {
      rows: 4,
      value: reporte.descripcion,
      maxlength: 3000,
      class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none resize-y',
    }) as HTMLTextAreaElement;
    inputDescripcion.value = reporte.descripcion;

    const cajaError = h('div', {
      class: 'hidden rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700',
    });

    const btnGuardar = h(
      'button',
      {
        type: 'button',
        class: 'flex-1 py-2.5 px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-extrabold text-sm shadow-sm transition disabled:opacity-60',
        onclick: async () => {
          cajaError.className = 'hidden';
          btnGuardar.disabled = true;
          btnGuardar.textContent = 'Guardando...';
          try {
            const actualizado = await reportesApi.actualizar(reporte.id, {
              titulo: inputTitulo.value.trim(),
              tipoDano: selectTipo.value,
              estado,
              severidad,
              ubicacion: inputUbicacion.value.trim(),
              descripcion: inputDescripcion.value.trim(),
            });
            reporte = actualizado;
            mostrarToast('Cambios guardados en el reporte.', 'ok');
            callbacks.alActualizar(actualizado);
            cerrar();
          } catch (err) {
            const msg = err instanceof ApiError
              ? (err.detalles?.length ? `${err.message} ${err.detalles.join(' ')}` : err.message)
              : 'Error al actualizar el reporte.';
            cajaError.className = 'rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium';
            cajaError.textContent = msg;
          } finally {
            btnGuardar.disabled = false;
            btnGuardar.textContent = 'Guardar cambios';
          }
        },
      },
      ['Guardar cambios']
    ) as HTMLButtonElement;

    const bloqueEliminar = confirmandoEliminar
      ? h('div', { class: 'rounded-xl bg-red-50 border border-red-200 p-3.5 space-y-2.5' }, [
          h('p', { class: 'text-xs font-bold text-red-800' }, [
            '¿Seguro que deseas eliminar este reporte permanentemente del servidor?',
          ]),
          h('div', { class: 'flex gap-2' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'flex-1 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-xs',
                onclick: () => {
                  confirmandoEliminar = false;
                  renderContenido();
                },
              },
              ['Cancelar']
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs',
                onclick: async (ev: Event) => {
                  const btn = ev.currentTarget as HTMLButtonElement;
                  btn.disabled = true;
                  btn.textContent = 'Eliminando...';
                  try {
                    await reportesApi.eliminar(reporte.id);
                    mostrarToast('Reporte eliminado correctamente.', 'ok');
                    callbacks.alEliminar(reporte.id);
                    cerrar();
                  } catch (err) {
                    mostrarToast(
                      err instanceof Error ? err.message : 'No se pudo eliminar el reporte.',
                      'error'
                    );
                    btn.disabled = false;
                    btn.textContent = 'Sí, eliminar';
                  }
                },
              },
              ['Sí, eliminar']
            ),
          ]),
        ])
      : h(
          'button',
          {
            type: 'button',
            class: 'py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-sm transition',
            onclick: () => {
              confirmandoEliminar = true;
              renderContenido();
            },
          },
          ['🗑️ Eliminar']
        );

    // Badges y metadatos
    cuerpo.appendChild(
      h('div', { class: 'flex flex-wrap items-center gap-2' }, [
        h('span', { class: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-extrabold ${estiloSev.badge}` }, [
          h('span', { class: `w-2 h-2 rounded-full ${estiloSev.dot}` }),
          reporte.severidad,
        ]),
        h('span', { class: `inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-bold ${ESTILO_ESTADO[reporte.estado]}` }, [
          reporte.estado,
        ]),
        h('span', { class: 'text-xs text-slate-400 font-mono ml-auto' }, [reporte.id]),
      ])
    );

    if (reporte.foto) {
      cuerpo.appendChild(
        h('div', { class: 'rounded-2xl overflow-hidden border border-slate-200 bg-slate-100' }, [
          h('img', {
            src: reporte.foto,
            alt: reporte.titulo,
            class: 'w-full max-h-64 object-cover',
          }),
        ])
      );
    }

    cuerpo.appendChild(
      h('div', { class: 'rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-600 space-y-1' }, [
        h('p', {}, [
          h('strong', { class: 'text-slate-800' }, ['Inspector: ']),
          reporte.inspector || 'Inspector en campo',
        ]),
        h('p', {}, [
          h('strong', { class: 'text-slate-800' }, ['Registrado: ']),
          formatearFecha(reporte.fechaCreacion),
        ]),
        h('p', {}, [
          h('strong', { class: 'text-slate-800' }, ['Última actualización: ']),
          formatearFecha(reporte.fechaActualizacion),
        ]),
        tieneGps
          ? h('p', { class: 'pt-1 flex flex-wrap items-center gap-2' }, [
              h('strong', { class: 'text-slate-800' }, ['Coordenadas GPS: ']),
              h('span', { class: 'font-mono text-slate-700' }, [
                `${reporte.latitud}, ${reporte.longitud}${reporte.precisionGps ? ` (±${reporte.precisionGps} m)` : ''}`,
              ]),
              h(
                'a',
                {
                  href: `https://www.google.com/maps?q=${reporte.latitud},${reporte.longitud}`,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  class: 'text-sky-700 font-bold underline',
                },
                ['Ver en mapa ↗']
              ),
            ])
          : h('p', {}, [h('strong', { class: 'text-slate-800' }, ['Coordenadas GPS: ']), 'No registradas']),
      ])
    );

    cuerpo.appendChild(cajaError);

    // Formulario de edición directa (PUT /api/reportes/:id)
    cuerpo.appendChild(
      h('div', { class: 'space-y-3 pt-1' }, [
        h('p', { class: 'text-xs font-extrabold uppercase tracking-wider text-slate-400' }, [
          'Editar reporte',
        ]),
        h('div', { class: 'grid grid-cols-1 sm:grid-cols-2 gap-3' }, [
          h('div', {}, [
            h('label', { class: 'block text-xs font-bold text-slate-700 mb-1' }, ['Estado']),
            selectEstado,
          ]),
          h('div', {}, [
            h('label', { class: 'block text-xs font-bold text-slate-700 mb-1' }, ['Severidad']),
            selectSeveridad,
          ]),
        ]),
        h('div', {}, [
          h('label', { class: 'block text-xs font-bold text-slate-700 mb-1' }, ['Título']),
          inputTitulo,
        ]),
        h('div', { class: 'grid grid-cols-1 sm:grid-cols-2 gap-3' }, [
          h('div', {}, [
            h('label', { class: 'block text-xs font-bold text-slate-700 mb-1' }, ['Tipo de daño']),
            selectTipo,
          ]),
          h('div', {}, [
            h('label', { class: 'block text-xs font-bold text-slate-700 mb-1' }, ['Ubicación']),
            inputUbicacion,
          ]),
        ]),
        h('div', {}, [
          h('label', { class: 'block text-xs font-bold text-slate-700 mb-1' }, ['Descripción']),
          inputDescripcion,
        ]),
      ])
    );

    cuerpo.appendChild(
      confirmandoEliminar
        ? bloqueEliminar
        : h('div', { class: 'flex flex-wrap gap-2.5 pt-3 border-t border-slate-100' }, [
            bloqueEliminar,
            btnGuardar,
          ])
    );
  };

  renderContenido();

  const modal = h(
    'div',
    {
      class: 'bg-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden',
      onclick: (ev: Event) => ev.stopPropagation(),
    },
    [
      h('div', { class: 'flex items-center justify-between px-5 py-4 bg-[#081B2D] text-white' }, [
        h('div', { class: 'min-w-0 pr-3' }, [
          h('h2', { class: 'text-base font-extrabold truncate' }, ['Detalle de reporte']),
          h('p', { class: 'text-xs text-slate-300' }, ['Consulta, actualiza o elimina el registro']),
        ]),
        h(
          'button',
          {
            type: 'button',
            'aria-label': 'Cerrar',
            class: 'w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center flex-shrink-0',
            onclick: cerrar,
          },
          ['✕']
        ),
      ]),
      cuerpo,
    ]
  );

  const overlay = h(
    'div',
    {
      class: 'fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4',
      onclick: cerrar,
    },
    [modal]
  );

  document.body.style.overflow = 'hidden';
  document.body.appendChild(overlay);
}
