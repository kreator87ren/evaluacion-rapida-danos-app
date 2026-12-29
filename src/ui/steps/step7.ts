import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { MedidaPrevencion, TipoInspeccionDetallada } from '../../types/inspeccion.js';
import { AVISO_LEGAL_FIJO } from '../../logic/constants.js';
import { photoCapture } from '../components/photoCapture.js';
import { sketchCanvas } from '../components/sketchCanvas.js';
import { claseAcento, COLOR_TITULO, COLOR_AZUL } from '../components/tarjeta.js';
import { imprimirPlanilla, imprimirEtiqueta } from '../../services/print.js';
import { descargarCsv } from '../../services/exportCsv.js';

const INSPECCIONES_DETALLADAS: TipoInspeccionDetallada[] = ['Estructura', 'Geología o Geotecnia', 'Instalaciones'];
const MEDIDAS: MedidaPrevencion[] = ['Acordonar', 'Cerrar calles', 'Apuntalar', 'Desconectar gas', 'Desconectar electricidad', 'Otra'];

function chipMultiselect(etiqueta: string, seleccionado: boolean, onPress: () => void): HTMLElement {
  return h(
    'button',
    {
      type: 'button',
      class: `px-3.5 py-1.5 rounded-full text-sm font-semibold border-2 ${seleccionado ? `bg-[${COLOR_AZUL}] border-[${COLOR_AZUL}] text-white` : 'bg-white border-slate-200 text-slate-600'}`,
      onclick: onPress,
    },
    [seleccionado ? `✓ ${etiqueta}` : etiqueta]
  );
}

/** Paso 7 — Acciones recomendadas, observaciones, croquis y aviso legal. */
export function renderStep7(): HTMLElement {
  const { inspeccion } = store.getState();
  const acciones = inspeccion.accionesObservaciones;

  return h('div', { class: 'p-4 pb-16' }, [
    h('div', { class: `bg-white rounded-2xl shadow-sm p-4 ${claseAcento('naranja')}` }, [
    h('h2', { class: `text-base font-extrabold mb-2.5 text-[${COLOR_TITULO}]` }, ['Inspección detallada recomendada']),
    h('div', { class: 'flex flex-wrap gap-2 mb-4' }, INSPECCIONES_DETALLADAS.map((item) => chipMultiselect(item, acciones.inspeccionDetallada.includes(item), () => store.toggleInspeccionDetallada(item)))),

    h('h2', { class: `text-base font-extrabold mb-2.5 text-[${COLOR_TITULO}]` }, ['Medidas de prevención']),
    h('div', { class: 'flex flex-wrap gap-2 mb-4' }, MEDIDAS.map((item) => chipMultiselect(item, acciones.medidasPrevencion.includes(item), () => store.toggleMedidaPrevencion(item)))),

    h('h2', { class: `text-base font-extrabold mb-2.5 text-[${COLOR_TITULO}]` }, ['Observaciones']),
    h('textarea', {
      class: 'w-full border border-slate-300 rounded-lg p-2.5 text-sm min-h-[100px] mb-2',
      placeholder: 'Observaciones adicionales…',
      value: acciones.observaciones,
      oninput: (e: Event) => store.actualizarObservaciones((e.target as HTMLTextAreaElement).value),
    }),

    sketchCanvas({ imagenBase64: acciones.croquis.imagenBase64, onGuardar: (b64) => store.actualizarCroquis(b64) }),

    photoCapture({ seccion: 'observaciones', etiqueta: 'Observaciones' }),

    h('div', { class: 'bg-amber-50 border border-amber-200 rounded-lg p-3.5 mt-5' }, [
      h('p', { class: 'font-extrabold text-amber-700 mb-1.5 text-sm' }, ['NOTA IMPORTANTE']),
      h('p', { class: 'text-amber-900 text-xs leading-relaxed' }, [AVISO_LEGAL_FIJO]),
    ]),

    h('h2', { class: `text-base font-extrabold mt-6 mb-2.5 text-[${COLOR_TITULO}]` }, ['Entregables']),
    h('div', { class: 'flex gap-2.5' }, [
      h('button', { type: 'button', class: 'flex-1 bg-slate-100 text-slate-800 font-bold text-xs py-3 rounded-lg', onclick: () => imprimirPlanilla(inspeccion) }, ['📄 Planilla PDF']),
      h('button', { type: 'button', class: 'flex-1 bg-slate-100 text-slate-800 font-bold text-xs py-3 rounded-lg', onclick: () => imprimirEtiqueta(inspeccion) }, ['🏷️ Etiqueta']),
      h('button', { type: 'button', class: 'flex-1 bg-slate-100 text-slate-800 font-bold text-xs py-3 rounded-lg', onclick: () => descargarCsv(inspeccion) }, ['📊 CSV']),
    ]),
    h('p', { class: 'text-xs text-slate-400 mt-2' }, ['"Planilla PDF" y "Etiqueta" abren el diálogo de impresión del navegador — elija "Guardar como PDF" para exportarlos sin conexión.']),
    ]),
  ]);
}
