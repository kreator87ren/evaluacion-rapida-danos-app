import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { TIPOS_ELEMENTO_ESTRUCTURAL } from '../../types/inspeccion.js';
import { helpModal } from '../components/helpModal.js';
import { riskBadge } from '../components/riskBadge.js';
import { photoCapture } from '../components/photoCapture.js';
import { claseAcento, COLOR_TITULO } from '../components/tarjeta.js';
/** Paso 4 — Elementos con Daño Moderado en el piso crítico (solo si N=0 en Paso 3). */
export function renderStep4() {
    const { inspeccion } = store.getState();
    const { danoModerado } = inspeccion;
    const { porcentajesDanoModerado, riesgoDanoModerado } = inspeccion.resultados;
    const tarjetas = TIPOS_ELEMENTO_ESTRUCTURAL.map((tipo) => {
        const el = danoModerado[tipo.key];
        const pct = porcentajesDanoModerado.porTipo[tipo.key];
        const camposManualOAutomatico = el.usaEstimacionManual
            ? h('div', {}, [
                h('label', { class: 'text-xs font-semibold text-slate-500 block mb-1' }, ['% de daño moderado (estimado)']),
                h('input', {
                    type: 'number',
                    min: '0',
                    max: '100',
                    class: 'w-28 border border-slate-300 rounded-lg p-2 text-base',
                    value: el.estimacionManualPct ?? '',
                    oninput: (e) => {
                        const v = e.target.value;
                        store.actualizarElementoDanoModerado(tipo.key, { estimacionManualPct: v ? Number(v) : null });
                    },
                }),
            ])
            : h('div', { class: 'flex gap-3' }, [
                h('div', { class: 'flex-1' }, [
                    h('label', { class: 'text-xs font-semibold text-slate-500 block mb-1' }, ['Sin daño / Daño menor (S)']),
                    h('input', {
                        type: 'number',
                        min: '0',
                        class: 'w-full border border-slate-300 rounded-lg p-2 text-sm',
                        value: el.sinDanoMenor ?? '',
                        oninput: (e) => {
                            const v = e.target.value;
                            store.actualizarElementoDanoModerado(tipo.key, { sinDanoMenor: v ? Number(v) : null });
                        },
                    }),
                ]),
                h('div', { class: 'flex-1' }, [
                    h('label', { class: 'text-xs font-semibold text-slate-500 block mb-1' }, ['Daño Moderado (M)']),
                    h('input', {
                        type: 'number',
                        min: '0',
                        class: 'w-full border border-slate-300 rounded-lg p-2 text-sm',
                        value: el.danoModerado ?? '',
                        oninput: (e) => {
                            const v = e.target.value;
                            store.actualizarElementoDanoModerado(tipo.key, { danoModerado: v ? Number(v) : null });
                        },
                    }),
                ]),
            ]);
        return h('div', { class: 'bg-slate-50 rounded-xl p-3.5 mb-3' }, [
            h('p', { class: `font-bold text-sm mb-2.5 text-[${COLOR_TITULO}]` }, [tipo.label]),
            h('label', { class: 'flex items-center justify-between gap-2 mb-2.5' }, [
                h('span', { class: 'text-xs text-slate-500 flex-1' }, ['Elementos ocultos (estimar % manualmente)']),
                h('input', {
                    type: 'checkbox',
                    checked: el.usaEstimacionManual,
                    onchange: (e) => store.actualizarElementoDanoModerado(tipo.key, { usaEstimacionManual: e.target.checked }),
                }),
            ]),
            camposManualOAutomatico,
            h('p', { class: 'text-sm text-slate-600 mt-2.5' }, [
                `T = ${(el.sinDanoMenor ?? 0) + (el.danoModerado ?? 0)} · % Daño Moderado = `,
                h('b', { class: `text-[${COLOR_TITULO}]` }, [pct !== null ? `${pct.toFixed(1)}%` : '—']),
            ]),
        ]);
    });
    return h('div', { class: 'p-4 pb-16' }, [
        h('div', { class: `bg-white rounded-2xl shadow-sm p-4 ${claseAcento('azul')}` }, [
            h('div', { class: 'flex justify-between items-center mb-3' }, [
                h('p', { class: 'text-[15px] font-bold text-slate-800 flex-1 mr-2' }, ['Elementos con Daño Moderado (piso crítico)']),
                helpModal(),
            ]),
            ...tarjetas,
            photoCapture({ seccion: 'dano_moderado', etiqueta: 'Daño moderado' }),
            h('div', { class: 'flex justify-between items-center bg-slate-100 rounded-xl p-3.5 mt-2.5' }, [
                h('div', {}, [
                    h('p', { class: 'text-xs font-semibold text-slate-500' }, ['Mayor % entre todos los tipos']),
                    h('p', { class: `text-2xl font-extrabold text-[${COLOR_TITULO}]` }, [porcentajesDanoModerado.mayorPorcentaje !== null ? `${porcentajesDanoModerado.mayorPorcentaje.toFixed(1)}%` : '—']),
                ]),
                riskBadge(riesgoDanoModerado),
            ]),
            h('p', { class: 'text-xs text-slate-400 mt-1.5 text-right' }, ['A. Bajo <10% · B. Medio 10–30% · C. Alto >30%']),
        ]),
    ]);
}
