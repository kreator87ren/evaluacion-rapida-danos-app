import { h } from './helpers.js';
import { ApiError, reportesApi } from '../services/api.js';
import { comprimirImagen, obtenerUbicacionGPS } from '../services/media.js';
import {
  ESTILO_SEVERIDAD,
  SEVERIDADES,
  TIPOS_DANO,
  type Reporte,
  type Severidad,
} from '../types/reporte.js';
import { mostrarToast } from './toast.js';

export function abrirFormularioNuevoReporte(alCrear: (nuevo: Reporte) => void): void {
  let severidad: Severidad = 'Moderado';
  let fotoDataUrl: string | null = null;
  let precisionGps: number | null = null;
  let guardando = false;

  const cerrar = () => {
    document.body.style.overflow = '';
    overlay.remove();
  };

  const inputTitulo = h('input', {
    type: 'text',
    required: true,
    maxlength: 160,
    placeholder: 'Ej: Grieta en columna planta baja — Edif. Norte',
    class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
  }) as HTMLInputElement;

  const selectTipo = h(
    'select',
    {
      class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
    },
    TIPOS_DANO.map((t) => h('option', { value: t }, [t]))
  ) as HTMLSelectElement;

  const inputDescripcion = h('textarea', {
    rows: 3,
    required: true,
    maxlength: 3000,
    placeholder: 'Describe el daño observado, ubicación exacta en la estructura y riesgos inmediatos...',
    class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none resize-y',
  }) as HTMLTextAreaElement;

  const inputUbicacion = h('input', {
    type: 'text',
    maxlength: 250,
    placeholder: 'Dirección, sector o referencia del inmueble',
    class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
  }) as HTMLInputElement;

  const inputLat = h('input', {
    type: 'number',
    step: 'any',
    placeholder: 'Latitud (ej. 10.4994)',
    class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:bg-white focus:border-orange-500 focus:outline-none',
  }) as HTMLInputElement;

  const inputLng = h('input', {
    type: 'number',
    step: 'any',
    placeholder: 'Longitud (ej. -66.8998)',
    class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:bg-white focus:border-orange-500 focus:outline-none',
  }) as HTMLInputElement;

  const inputInspector = h('input', {
    type: 'text',
    maxlength: 120,
    value: localStorage.getItem('evr_ultimo_inspector') || '',
    placeholder: 'Nombre del evaluador (opcional)',
    class: 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
  }) as HTMLInputElement;

  const gpsEstado = h('p', { class: 'text-xs text-slate-500 mt-1' }, [
    'Toca el botón GPS para capturar coordenadas automáticamente.',
  ]);

  const btnGps = h(
    'button',
    {
      type: 'button',
      class: 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 font-bold text-xs hover:bg-sky-100 active:scale-[0.98] transition',
      onclick: async () => {
        btnGps.setAttribute('disabled', 'true');
        btnGps.textContent = 'Buscando señal GPS...';
        try {
          const coords = await obtenerUbicacionGPS();
          inputLat.value = String(coords.latitud);
          inputLng.value = String(coords.longitud);
          precisionGps = coords.precisionGps;
          gpsEstado.textContent = `GPS capturado: ${coords.latitud}, ${coords.longitud} (±${coords.precisionGps} m)`;
          gpsEstado.className = 'text-xs text-emerald-700 font-medium mt-1';
        } catch (err) {
          gpsEstado.textContent = err instanceof Error ? err.message : 'Error al leer GPS.';
          gpsEstado.className = 'text-xs text-red-600 mt-1';
        } finally {
          btnGps.removeAttribute('disabled');
          btnGps.textContent = '📍 Obtener GPS actual';
        }
      },
    },
    ['📍 Obtener GPS actual']
  );

  // Selector táctil de severidad
  const botonesSev = new Map<Severidad, HTMLElement>();
  const actualizarBotonesSev = () => {
    for (const sev of SEVERIDADES) {
      const btn = botonesSev.get(sev);
      if (!btn) continue;
      const activo = sev === severidad;
      btn.className = activo
        ? `py-2.5 px-2 rounded-xl border font-extrabold text-xs transition ring-2 ring-offset-1 ${ESTILO_SEVERIDAD[sev].ring}`
        : 'py-2.5 px-2 rounded-xl border border-slate-200 bg-white text-slate-600 font-bold text-xs hover:bg-slate-50 transition';
    }
  };

  const gridSeveridad = h(
    'div',
    { class: 'grid grid-cols-2 sm:grid-cols-4 gap-2' },
    SEVERIDADES.map((sev) => {
      const btn = h(
        'button',
        {
          type: 'button',
          onclick: () => {
            severidad = sev;
            actualizarBotonesSev();
          },
        },
        [sev]
      );
      botonesSev.set(sev, btn);
      return btn;
    })
  );
  actualizarBotonesSev();

  // Foto de evidencia
  const previewFoto = h('div', { class: 'mt-2 hidden' });
  const inputFoto = h('input', {
    type: 'file',
    accept: 'image/*',
    capture: 'environment',
    class: 'hidden',
    onchange: async (ev: Event) => {
      const target = ev.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) return;
      try {
        fotoDataUrl = await comprimirImagen(file);
        previewFoto.className = 'mt-2 relative inline-block';
        previewFoto.innerHTML = '';
        previewFoto.appendChild(
          h('img', {
            src: fotoDataUrl,
            alt: 'Vista previa de daño',
            class: 'max-h-44 rounded-xl border border-slate-200 object-cover',
          })
        );
        previewFoto.appendChild(
          h(
            'button',
            {
              type: 'button',
              class: 'absolute top-2 right-2 bg-slate-900/80 text-white text-xs font-bold px-2.5 py-1 rounded-full',
              onclick: () => {
                fotoDataUrl = null;
                inputFoto.value = '';
                previewFoto.className = 'mt-2 hidden';
                previewFoto.innerHTML = '';
              },
            },
            ['✕ Quitar']
          )
        );
      } catch (err) {
        mostrarToast(err instanceof Error ? err.message : 'No se pudo procesar la foto.', 'error');
      }
    },
  }) as HTMLInputElement;

  const cajaError = h('div', {
    class: 'hidden rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700',
  });

  const btnGuardar = h(
    'button',
    {
      type: 'submit',
      class: 'w-full sm:w-auto flex-1 py-3 px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-extrabold text-sm shadow-sm transition disabled:opacity-60',
    },
    ['Guardar reporte']
  ) as HTMLButtonElement;

  const form = h(
    'form',
    {
      class: 'p-5 space-y-4 overflow-y-auto max-h-[82vh]',
      onsubmit: async (ev: Event) => {
        ev.preventDefault();
        if (guardando) return;

        cajaError.className = 'hidden';
        cajaError.innerHTML = '';

        const titulo = inputTitulo.value.trim();
        const descripcion = inputDescripcion.value.trim();
        if (titulo.length < 3 || descripcion.length < 5) {
          cajaError.className = 'rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium';
          cajaError.textContent = 'Completa el título (mín. 3 caracteres) y la descripción del daño (mín. 5 caracteres).';
          return;
        }

        guardando = true;
        btnGuardar.disabled = true;
        btnGuardar.textContent = 'Enviando reporte...';

        try {
          if (inputInspector.value.trim()) {
            localStorage.setItem('evr_ultimo_inspector', inputInspector.value.trim());
          }
          const nuevo = await reportesApi.crear({
            titulo,
            descripcion,
            tipoDano: selectTipo.value,
            severidad,
            ubicacion: inputUbicacion.value.trim() || undefined,
            latitud: inputLat.value !== '' ? Number(inputLat.value) : null,
            longitud: inputLng.value !== '' ? Number(inputLng.value) : null,
            precisionGps,
            inspector: inputInspector.value.trim() || undefined,
            foto: fotoDataUrl,
          });
          mostrarToast('Reporte registrado correctamente en el servidor.', 'ok');
          cerrar();
          alCrear(nuevo);
        } catch (err) {
          const msg = err instanceof ApiError
            ? (err.detalles?.length ? `${err.message} ${err.detalles.join(' ')}` : err.message)
            : 'No se pudo guardar el reporte.';
          cajaError.className = 'rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium';
          cajaError.textContent = msg;
        } finally {
          guardando = false;
          btnGuardar.disabled = false;
          btnGuardar.textContent = 'Guardar reporte';
        }
      },
    },
    [
      cajaError,
      h('div', {}, [
        h('label', { class: 'block text-xs font-bold text-slate-700 mb-1.5' }, ['Título del reporte *']),
        inputTitulo,
      ]),
      h('div', {}, [
        h('label', { class: 'block text-xs font-bold text-slate-700 mb-1.5' }, ['Nivel de severidad *']),
        gridSeveridad,
      ]),
      h('div', { class: 'grid grid-cols-1 sm:grid-cols-2 gap-3' }, [
        h('div', {}, [
          h('label', { class: 'block text-xs font-bold text-slate-700 mb-1.5' }, ['Tipo de daño *']),
          selectTipo,
        ]),
        h('div', {}, [
          h('label', { class: 'block text-xs font-bold text-slate-700 mb-1.5' }, ['Inspector / Evaluador']),
          inputInspector,
        ]),
      ]),
      h('div', {}, [
        h('label', { class: 'block text-xs font-bold text-slate-700 mb-1.5' }, ['Descripción del daño *']),
        inputDescripcion,
      ]),
      h('div', { class: 'rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5' }, [
        h('div', { class: 'flex flex-wrap items-center justify-between gap-2' }, [
          h('label', { class: 'text-xs font-bold text-slate-700' }, ['Ubicación y coordenadas GPS']),
          btnGps,
        ]),
        inputUbicacion,
        h('div', { class: 'grid grid-cols-2 gap-2' }, [inputLat, inputLng]),
        gpsEstado,
      ]),
      h('div', {}, [
        h('label', { class: 'block text-xs font-bold text-slate-700 mb-1.5' }, ['Fotografía de evidencia (opcional)']),
        inputFoto,
        h(
          'button',
          {
            type: 'button',
            class: 'w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-slate-300 text-slate-600 hover:border-orange-400 hover:text-orange-600 font-bold text-xs transition',
            onclick: () => inputFoto.click(),
          },
          ['📷 Tomar foto o adjuntar imagen']
        ),
        previewFoto,
      ]),
      h('div', { class: 'flex flex-col-reverse sm:flex-row gap-2.5 pt-2 border-t border-slate-100' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition',
            onclick: cerrar,
          },
          ['Cancelar']
        ),
        btnGuardar,
      ]),
    ]
  );

  const modal = h(
    'div',
    {
      class: 'bg-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-slide-up',
      onclick: (ev: Event) => ev.stopPropagation(),
    },
    [
      h('div', { class: 'flex items-center justify-between px-5 py-4 bg-[#081B2D] text-white' }, [
        h('div', {}, [
          h('h2', { class: 'text-base font-extrabold leading-tight' }, ['Nuevo reporte de daño']),
          h('p', { class: 'text-xs text-slate-300' }, ['Registro ágil en campo · API REST']),
        ]),
        h(
          'button',
          {
            type: 'button',
            'aria-label': 'Cerrar',
            class: 'w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center',
            onclick: cerrar,
          },
          ['✕']
        ),
      ]),
      form,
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
  inputTitulo.focus();
}
