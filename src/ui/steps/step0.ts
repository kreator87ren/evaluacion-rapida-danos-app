import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { TipoEvento } from '../../types/inspeccion.js';
import { opcionSelector } from '../components/opcionSelector.js';
import { claseAcento } from '../components/tarjeta.js';

const TIPOS_EVENTO: TipoEvento[] = ['Sismo', 'Deslizamiento de tierra', 'Asentamiento', 'Inundación', 'Explosión', 'Otro'];

/** Paso 0 — Encabezado de inspección. */
export function renderStep0(): HTMLElement {
  const estado = store.getState();
  const { encabezado } = estado.inspeccion;
  const esInvalido = (campo: string) => estado.camposInvalidos.includes(campo);

  return h('div', { class: 'p-4 pb-16' }, [
    h('div', { class: `bg-white rounded-2xl shadow-sm p-4 border-t-4 ${claseAcento('naranja')}` }, [
    h('label', { class: `text-sm font-bold block mb-1.5 ${esInvalido('planillaNumero') ? 'text-red-600' : 'text-slate-800'}` }, ['Planilla Nº']),
    h('input', {
      class: `w-full border rounded-lg p-2.5 text-base mb-1 ${esInvalido('planillaNumero') ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
      value: encabezado.planillaNumero,
      oninput: (e: Event) => store.actualizarEncabezado({ planillaNumero: (e.target as HTMLInputElement).value }),
    }),
    esInvalido('planillaNumero') ? h('p', { class: 'text-red-600 text-xs font-semibold mb-3' }, ['Campo obligatorio']) : h('div', { class: 'mb-3' }),

    opcionSelector({
      titulo: 'Tipo de evento',
      opciones: TIPOS_EVENTO,
      valor: encabezado.tipoEvento,
      onChange: (v) => store.actualizarEncabezado({ tipoEvento: v }),
    }),

    encabezado.tipoEvento === 'Otro'
      ? h('div', {}, [
          h('label', { class: `text-sm font-semibold block mb-1 ${esInvalido('tipoEventoOtro') ? 'text-red-600' : 'text-slate-600'}` }, ['Especifique']),
          h('input', {
            class: `w-full border rounded-lg p-2.5 text-base mb-1 ${esInvalido('tipoEventoOtro') ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
            value: encabezado.tipoEventoOtro ?? '',
            oninput: (e: Event) => store.actualizarEncabezado({ tipoEventoOtro: (e.target as HTMLInputElement).value }),
          }),
          esInvalido('tipoEventoOtro') ? h('p', { class: 'text-red-600 text-xs font-semibold mb-3' }, ['Campo obligatorio']) : h('div', { class: 'mb-3' }),
        ])
      : '',

    h('label', { class: `text-sm font-semibold block mb-1 ${esInvalido('fechaEvento') ? 'text-red-600' : 'text-slate-600'}` }, ['Fecha del evento (DD/MM/AAAA)']),
    h('input', {
      class: `w-full border rounded-lg p-2.5 text-base mb-1 ${esInvalido('fechaEvento') ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
      value: encabezado.fechaEvento,
      placeholder: 'DD/MM/AAAA',
      oninput: (e: Event) => store.actualizarEncabezado({ fechaEvento: (e.target as HTMLInputElement).value }),
    }),
    esInvalido('fechaEvento') ? h('p', { class: 'text-red-600 text-xs font-semibold mb-3' }, ['Campo obligatorio']) : h('div', { class: 'mb-3' }),

    h('label', { class: `text-sm font-semibold block mb-1 ${esInvalido('fechaInspeccion') ? 'text-red-600' : 'text-slate-600'}` }, ['Fecha de la inspección (DD/MM/AAAA)']),
    h('input', {
      class: `w-full border rounded-lg p-2.5 text-base mb-1 ${esInvalido('fechaInspeccion') ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
      value: encabezado.fechaInspeccion,
      placeholder: 'DD/MM/AAAA',
      oninput: (e: Event) => store.actualizarEncabezado({ fechaInspeccion: (e.target as HTMLInputElement).value }),
    }),
    esInvalido('fechaInspeccion') ? h('p', { class: 'text-red-600 text-xs font-semibold mb-3' }, ['Campo obligatorio']) : h('div', { class: 'mb-3' }),

    h('label', { class: 'text-sm font-semibold text-slate-600 block mb-1' }, ['Hora de inicio']),
    h('input', { class: 'w-full border border-slate-300 rounded-lg p-2.5 text-base bg-slate-100', value: encabezado.horaInicio, disabled: true }),
    h('p', { class: 'text-xs text-slate-400 mt-1' }, ['Capturada automáticamente al iniciar la inspección.']),
    ]),
  ]);
}

/** Valida los campos obligatorios visibles del Paso 0. */
export function validarStep0(): string[] {
  const { encabezado } = store.getState().inspeccion;
  const faltantes: string[] = [];
  if (!encabezado.planillaNumero.trim()) faltantes.push('planillaNumero');
  if (encabezado.tipoEvento === 'Otro' && !(encabezado.tipoEventoOtro ?? '').trim()) faltantes.push('tipoEventoOtro');
  if (!encabezado.fechaEvento.trim()) faltantes.push('fechaEvento');
  if (!encabezado.fechaInspeccion.trim()) faltantes.push('fechaInspeccion');
  return faltantes;
}
