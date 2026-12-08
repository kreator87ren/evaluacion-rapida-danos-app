import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { GRUPOS_COMPONENTES } from '../../types/inspeccion.js';
import { opcionABC } from '../components/opcionABC.js';
import { riskBadge } from '../components/riskBadge.js';
import { helpModal } from '../components/helpModal.js';
import { photoCapture } from '../components/photoCapture.js';
import { claseAcento } from '../components/tarjeta.js';
import { requiereAlertaEvacuacionGas } from '../../logic/riesgoEngine.js';
/** Paso 5 — Otros elementos estructurales y componentes no estructurales. */
export function renderStep5() {
    const estado = store.getState();
    const { inspeccion } = estado;
    const otros = inspeccion.otrosElementos;
    const riesgoComponentes = inspeccion.resultados.riesgoComponentes;
    const alertaGas = requiereAlertaEvacuacionGas(otros);
    const esInvalido = (campo) => estado.camposInvalidos.includes(campo);
    return h('div', { class: 'p-4 pb-16' }, [
        h('div', { class: `bg-white rounded-2xl shadow-sm p-4 ${claseAcento('naranja')}` }, [
            h('div', { class: 'flex justify-between items-center mb-3.5' }, [
                h('p', { class: 'text-[15px] font-bold text-slate-800 flex-1 mr-2' }, ['Otros elementos estructurales y componentes no estructurales']),
                helpModal(),
            ]),
            ...GRUPOS_COMPONENTES.map((g) => opcionABC({ titulo: g.label, opciones: g.opciones, valor: otros[g.key], onChange: (v) => store.actualizarOtroElemento(g.key, v), alertaC: g.alertaC, error: esInvalido(g.key) })),
            photoCapture({ seccion: 'otros_elementos', etiqueta: 'Otros elementos' }),
            alertaGas
                ? h('div', { class: 'bg-red-50 border border-red-600 rounded-xl p-3.5 mb-3.5' }, [
                    h('p', { class: 'text-red-800 font-extrabold text-center text-sm' }, ['🔥 ALERTA: evacuación inmediata y cierre de la válvula de gas.']),
                ])
                : '',
            h('div', { class: 'flex items-center gap-2.5 mt-2.5' }, [
                h('p', { class: 'font-bold text-slate-600 text-sm' }, ['Riesgo de Componentes calculado:']),
                riskBadge(riesgoComponentes),
            ]),
        ]),
    ]);
}
/** Valida los campos obligatorios visibles del Paso 5: los 5 grupos deben tener respuesta. */
export function validarStep5() {
    const { inspeccion } = store.getState();
    const otros = inspeccion.otrosElementos;
    return GRUPOS_COMPONENTES.filter((g) => otros[g.key] === null).map((g) => g.key);
}
