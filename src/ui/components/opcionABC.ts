import { h } from '../helpers.js';
import { NivelRiesgo } from '../../types/inspeccion.js';

const COLOR: Record<NivelRiesgo, string> = { a: 'border-green-600 bg-green-50', b: 'border-amber-500 bg-amber-50', c: 'border-red-600 bg-red-50' };
const PUNTO: Record<NivelRiesgo, string> = { a: 'bg-green-600', b: 'bg-amber-500', c: 'bg-red-600' };

interface Props {
  titulo: string;
  opciones: Record<NivelRiesgo, string>;
  valor: NivelRiesgo | null;
  onChange: (valor: NivelRiesgo) => void;
  alertaC?: string;
  /** true cuando el usuario intentó avanzar y este aspecto quedó sin responder. */
  error?: boolean;
}

/** Control a/b/c (Paso 2 y Paso 5), coloreado por severidad. */
export function opcionABC({ titulo, opciones, valor, onChange, alertaC, error }: Props): HTMLElement {
  const niveles: NivelRiesgo[] = ['a', 'b', 'c'];
  return h('div', { class: `mb-5 ${error ? 'ring-2 ring-red-100 rounded-xl p-2 -m-2' : ''}` }, [
    h('p', { class: `text-sm font-bold mb-2 ${error ? 'text-red-600' : 'text-slate-800'}` }, [titulo]),
    ...niveles.map((nivel) => {
      const seleccionado = valor === nivel;
      return h(
        'button',
        {
          type: 'button',
          class: `w-full flex items-center gap-3 border-2 rounded-xl px-3 py-2.5 mb-1.5 text-left transition-colors ${
            seleccionado ? COLOR[nivel] : 'border-slate-200 bg-white'
          }`,
          onclick: () => onChange(nivel),
        },
        [
          h('span', {
            class: `w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
              seleccionado ? 'border-slate-700' : 'border-slate-300'
            }`,
          }, [seleccionado ? h('span', { class: `w-2.5 h-2.5 rounded-full ${PUNTO[nivel]}` }) : '']),
          h('span', { class: 'text-sm text-slate-800' }, [
            h('b', {}, [`${nivel.toUpperCase()}. `]),
            opciones[nivel],
          ]),
        ]
      );
    }),
    valor === 'c' && alertaC
      ? h('p', { class: 'mt-1.5 text-sm font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg p-2' }, [`⚠ ${alertaC}`])
      : '',
    error ? h('p', { class: 'text-red-600 text-xs font-semibold mt-1' }, ['Seleccione una opción']) : '',
  ]);
}
