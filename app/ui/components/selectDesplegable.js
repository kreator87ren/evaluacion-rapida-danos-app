import { h } from '../helpers.js';
/** Pestaña desplegable (select nativo) para listas cerradas largas (ej. estados). */
export function selectDesplegable({ titulo, opciones, valor, placeholder = 'Seleccione…', onChange, error }) {
    return h('div', { class: 'mb-3.5' }, [
        h('label', { class: `text-sm font-semibold block mb-1 ${error ? 'text-red-600' : 'text-slate-600'}` }, [titulo]),
        h('select', {
            class: `w-full border rounded-lg p-2.5 text-base bg-white text-slate-800 ${error ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
            onchange: (e) => onChange(e.target.value),
        }, [
            h('option', { value: '', selected: !valor, disabled: true }, [placeholder]),
            ...opciones.map((op) => h('option', { value: op, selected: valor === op }, [op])),
        ]),
        error ? h('p', { class: 'text-red-600 text-xs font-semibold mt-1' }, ['Campo obligatorio']) : '',
    ]);
}
