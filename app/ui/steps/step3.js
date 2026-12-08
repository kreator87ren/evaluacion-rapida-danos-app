import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { TIPOS_ELEMENTO_ESTRUCTURAL } from '../../types/inspeccion.js';
import { opcionSelector } from '../components/opcionSelector.js';
import { helpModal } from '../components/helpModal.js';
import { photoCapture } from '../components/photoCapture.js';
import { claseAcento, COLOR_TITULO } from '../components/tarjeta.js';
const ACCESOS = ['Todos', 'Casi todos', 'Pocos', 'Ninguno'];
/** Paso 3 — Piso crítico y conteo de elementos con daño severo/completo (N). */
export function renderStep3() {
    const estado = store.getState();
    const { inspeccion } = estado;
    const { pisoCritico } = inspeccion;
    const totalN = inspeccion.resultados.totalNDanoSevero;
    const esInvalido = (campo) => estado.camposInvalidos.includes(campo);
    return h('div', { class: 'p-4 pb-16' }, [
        h('div', { class: `bg-white rounded-2xl shadow-sm p-4 ${claseAcento('azul')}` }, [
            h('div', { class: 'flex justify-between items-center mb-3' }, [
                h('p', { class: 'text-[15px] font-bold text-slate-800 flex-1 mr-2' }, ['Piso crítico y elementos con daño severo/completo']),
                helpModal(),
            ]),
            h('label', { class: `text-sm font-semibold block mb-1 mt-2 ${esInvalido('pisosInspeccionados') ? 'text-red-600' : 'text-slate-600'}` }, ['Pisos inspeccionados']),
            h('input', {
                class: `w-full border rounded-lg p-2.5 text-base mb-1 ${esInvalido('pisosInspeccionados') ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
                placeholder: 'Ej. "Todos", "PB a Piso 3"',
                value: pisoCritico.pisosInspeccionados,
                oninput: (e) => store.actualizarPisoCritico({ pisosInspeccionados: e.target.value }),
            }),
            esInvalido('pisosInspeccionados') ? h('p', { class: 'text-red-600 text-xs font-semibold mb-2' }, ['Campo obligatorio']) : h('div', { class: 'mb-2' }),
            h('label', { class: `text-sm font-semibold block mb-1 ${esInvalido('pisoCritico') ? 'text-red-600' : 'text-slate-600'}` }, ['Piso crítico (mayor concentración de daños)']),
            h('input', {
                class: `w-full border rounded-lg p-2.5 text-base mb-1 ${esInvalido('pisoCritico') ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
                placeholder: 'Ej. Piso 2',
                value: pisoCritico.pisoCritico,
                oninput: (e) => store.actualizarPisoCritico({ pisoCritico: e.target.value }),
            }),
            esInvalido('pisoCritico') ? h('p', { class: 'text-red-600 text-xs font-semibold mb-2' }, ['Campo obligatorio']) : h('div', { class: 'mb-2' }),
            opcionSelector({
                titulo: 'Acceso a miembros estructurales principales',
                opciones: ACCESOS,
                valor: pisoCritico.accesoElementos,
                onChange: (v) => store.actualizarPisoCritico({ accesoElementos: v }),
                error: esInvalido('accesoElementos'),
            }),
            h('h2', { class: `text-base font-extrabold mt-5 mb-2.5 text-[${COLOR_TITULO}]` }, ['Conteo de elementos con Daño Severo o Completo (N) en el Piso Crítico']),
            ...TIPOS_ELEMENTO_ESTRUCTURAL.map((tipo) => h('div', { class: 'flex justify-between items-center py-2 border-b border-slate-100' }, [
                h('p', { class: 'flex-1 text-sm text-slate-700' }, [tipo.label]),
                h('input', {
                    type: 'number',
                    min: '0',
                    class: 'w-16 border border-slate-300 rounded-lg p-2 text-center text-base',
                    value: pisoCritico.conteoDanoSevero[tipo.key] ?? 0,
                    oninput: (e) => store.actualizarConteoDanoSevero(tipo.key, Number(e.target.value) || 0),
                }),
            ])),
            photoCapture({ seccion: 'piso_critico', etiqueta: 'Piso crítico' }),
            h('div', { class: 'flex items-center gap-2 mt-4' }, [
                h('p', { class: 'font-bold text-slate-600 text-base' }, ['Total N = ']),
                h('p', { class: `font-extrabold text-2xl ${totalN >= 1 ? 'text-red-600' : 'text-green-700'}` }, [String(totalN)]),
            ]),
            totalN >= 1
                ? h('div', { class: 'bg-red-50 border border-red-600 rounded-xl p-3.5 mt-3.5' }, [
                    h('p', { class: 'text-red-800 font-bold text-sm' }, ['⚠ N≥1: se detiene la inspección interna detallada. Se omiten los pasos 4 y 5. Dictamen preseleccionado: C. Alto / Etiqueta ROJA.']),
                ])
                : h('p', { class: 'text-green-700 font-semibold text-sm mt-2.5' }, ['N = 0 → continúa la inspección en el Paso 4 (daño moderado).']),
        ]),
    ]);
}
/** Valida los campos obligatorios visibles del Paso 3 (los conteos pueden ser 0 válidamente, no se exigen). */
export function validarStep3() {
    const { pisoCritico } = store.getState().inspeccion;
    const faltantes = [];
    if (!pisoCritico.pisosInspeccionados.trim())
        faltantes.push('pisosInspeccionados');
    if (!pisoCritico.pisoCritico.trim())
        faltantes.push('pisoCritico');
    if (pisoCritico.accesoElementos === null)
        faltantes.push('accesoElementos');
    return faltantes;
}
