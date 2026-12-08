import { h } from '../helpers.js';
import { GUIA_CRITERIOS_DANO } from '../../logic/constants.js';
import { COLOR_AZUL, COLOR_TITULO } from './tarjeta.js';
const OVERLAY_ID = 'funvisis-help-overlay';
function asegurarOverlay() {
    const existente = document.getElementById(OVERLAY_ID);
    if (existente)
        return existente;
    const overlay = h('div', {
        id: OVERLAY_ID,
        class: 'fixed inset-0 bg-black/60 z-50 items-center justify-center p-4',
    });
    overlay.style.display = 'none';
    const cerrar = () => {
        overlay.style.display = 'none';
    };
    const panel = h('div', { class: 'bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 mx-auto my-auto' }, [
        h('div', { class: 'flex justify-between items-center mb-4' }, [
            h('h2', { class: `text-lg font-extrabold text-[${COLOR_TITULO}]` }, ['Guía de Criterios de Daño']),
            h('button', { type: 'button', class: `text-[${COLOR_AZUL}] font-bold`, onclick: cerrar }, ['Cerrar ✕']),
        ]),
        ...GUIA_CRITERIOS_DANO.map((material) => h('div', { class: 'bg-slate-50 rounded-xl p-3.5 mb-3' }, [
            h('p', { class: 'font-bold text-slate-800 mb-2 text-sm' }, [material.titulo]),
            ...material.niveles.map((n) => h('div', { class: 'flex gap-2 mb-1.5 text-sm' }, [
                h('span', { class: `font-bold w-20 flex-shrink-0 text-[${COLOR_TITULO}]` }, [n.nivel]),
                h('span', { class: 'text-slate-600' }, [n.descripcion]),
            ])),
        ])),
    ]);
    overlay.appendChild(panel);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay)
            cerrar();
    });
    document.body.appendChild(overlay);
    return overlay;
}
/** Botón "?" + modal de ayuda con la guía de criterios de daño (Pasos 3, 4 y 5).
 * El overlay es un singleton en <body> (ver `asegurarOverlay`) para que
 * re-renderizar el paso en cada cambio de estado no vaya apilando overlays. */
export function helpModal() {
    return h('button', {
        type: 'button',
        class: `w-8 h-8 rounded-full bg-[${COLOR_AZUL}] text-white font-extrabold flex-shrink-0`,
        onclick: () => {
            const overlay = asegurarOverlay();
            overlay.style.display = 'flex';
        },
        'aria-label': 'Ayuda: criterios de daño',
    }, ['?']);
}
