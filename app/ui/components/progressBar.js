import { h } from '../helpers.js';
import { PASOS } from '../../store/store.js';
import { COLOR_AZUL } from './tarjeta.js';
/** Barra de progreso del wizard; marca con un patrón punteado los pasos
 * omitidos por un corte crítico (early exit) de FUNVISIS. */
export function progressBar(pasoActual, pasosOmitidos) {
    return h('div', { class: 'px-4 pt-2 pb-1' }, [
        h('div', { class: 'flex gap-1' }, PASOS.map((_, idx) => {
            const omitido = pasosOmitidos.includes(idx);
            const activo = idx === pasoActual;
            const completado = idx < pasoActual && !omitido;
            let clase = 'flex-1 h-1.5 rounded-full bg-slate-200';
            if (activo)
                clase = `flex-1 h-1.5 rounded-full bg-[${COLOR_AZUL}]`;
            else if (completado)
                clase = `flex-1 h-1.5 rounded-full bg-[${COLOR_AZUL}]/50`;
            else if (omitido)
                clase = 'flex-1 h-1.5 rounded-full bg-slate-100 border border-dashed border-slate-300';
            return h('div', { class: clase });
        })),
        h('p', { class: 'mt-1.5 text-[13px] font-semibold text-slate-500' }, [
            `Paso ${pasoActual + 1} de ${PASOS.length} · ${PASOS[pasoActual]}`,
        ]),
    ]);
}
