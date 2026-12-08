import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { ASPECTOS_EXTERNOS } from '../../types/inspeccion.js';
import { opcionABC } from '../components/opcionABC.js';
import { riskBadge } from '../components/riskBadge.js';
import { helpModal } from '../components/helpModal.js';
import { photoCapture } from '../components/photoCapture.js';
import { claseAcento } from '../components/tarjeta.js';
/** Paso 2 — Inspección Externa (evaluar sin ingresar a la edificación). */
export function renderStep2() {
    const estado = store.getState();
    const { inspeccion } = estado;
    const externa = inspeccion.inspeccionExterna;
    const riesgoExterno = inspeccion.resultados.riesgoExterno;
    const esInvalido = (campo) => estado.camposInvalidos.includes(campo);
    return h('div', { class: 'p-4 pb-16' }, [
        h('div', { class: `bg-white rounded-2xl shadow-sm p-4 ${claseAcento('naranja')}` }, [
            h('div', { class: 'flex justify-between items-center mb-3.5' }, [
                h('p', { class: 'text-[15px] font-bold text-slate-800 flex-1 mr-2' }, ['Evalúe sin ingresar a la edificación']),
                helpModal(),
            ]),
            ...ASPECTOS_EXTERNOS.map((a) => opcionABC({
                titulo: a.label,
                opciones: a.opciones,
                valor: externa[a.key],
                onChange: (v) => store.actualizarAspectoExterno(a.key, v),
                error: esInvalido(a.key),
            })),
            photoCapture({ seccion: 'inspeccion_externa', etiqueta: 'Inspección externa' }),
            h('div', { class: 'flex items-center gap-2.5 mt-2.5' }, [
                h('p', { class: 'font-bold text-slate-600 text-sm' }, ['Riesgo Externo calculado:']),
                riskBadge(riesgoExterno),
            ]),
            riesgoExterno === 'C'
                ? h('div', { class: 'bg-red-50 border border-red-600 rounded-xl p-3.5 mt-3.5' }, [
                    h('p', { class: 'text-red-800 font-bold text-sm' }, [
                        '⚠ CORTE CRÍTICO: no ingrese a la edificación. Se omitirán los pasos 3, 4 y 5. El dictamen final se preseleccionará como C. Alto / Etiqueta ROJA.',
                    ]),
                ])
                : '',
        ]),
    ]);
}
/** Valida los campos obligatorios visibles del Paso 2: los 5 aspectos deben tener respuesta. */
export function validarStep2() {
    const { inspeccion } = store.getState();
    const externa = inspeccion.inspeccionExterna;
    return ASPECTOS_EXTERNOS.filter((a) => externa[a.key] === null).map((a) => a.key);
}
