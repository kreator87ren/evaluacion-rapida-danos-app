import { h } from '../helpers.js';
import { COLOR_AZUL } from './tarjeta.js';

interface Props<T extends string> {
  titulo: string;
  opciones: T[];
  valor: T | null;
  onChange: (valor: T) => void;
  /** true cuando el usuario intentó avanzar y este campo obligatorio quedó sin seleccionar. */
  error?: boolean;
}

/** Chips de selección única para listas cerradas de texto. */
export function opcionSelector<T extends string>({ titulo, opciones, valor, onChange, error }: Props<T>): HTMLElement {
  return h('div', { class: 'mb-4' }, [
    h('p', { class: `text-sm font-semibold mb-2 ${error ? 'text-red-600' : 'text-slate-600'}` }, [titulo]),
    h(
      'div',
      { class: `flex flex-wrap gap-2 ${error ? 'ring-2 ring-red-100 rounded-xl p-1.5 -m-1.5' : ''}` },
      opciones.map((op) => {
        const seleccionado = valor === op;
        return h(
          'button',
          {
            type: 'button',
            class: `px-3.5 py-1.5 rounded-full text-sm font-semibold border-2 transition-colors ${
              seleccionado ? `bg-[${COLOR_AZUL}] border-[${COLOR_AZUL}] text-white` : error ? 'bg-white border-red-300 text-slate-600' : 'bg-white border-slate-200 text-slate-600'
            }`,
            onclick: () => onChange(op),
          },
          [op]
        );
      })
    ),
    error ? h('p', { class: 'text-red-600 text-xs font-semibold mt-1' }, ['Campo obligatorio']) : '',
  ]);
}
