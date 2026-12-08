import { h } from '../helpers.js';
import { RiesgoGlobal } from '../../types/inspeccion.js';

const ESTILO: Record<RiesgoGlobal, { bg: string; texto: string; label: string }> = {
  A: { bg: 'bg-green-600', texto: 'text-white', label: 'A. BAJO' },
  B: { bg: 'bg-amber-500', texto: 'text-neutral-900', label: 'B. MEDIO' },
  C: { bg: 'bg-red-600', texto: 'text-white', label: 'C. ALTO' },
};

/** Semáforo A/B/C reutilizado en cada paso. */
export function riskBadge(riesgo: RiesgoGlobal | null, pendienteLabel = 'Pendiente'): HTMLElement {
  if (!riesgo) {
    return h('span', { class: 'inline-block px-3 py-1 rounded-full text-xs font-bold bg-slate-300 text-slate-800' }, [
      pendienteLabel,
    ]);
  }
  const e = ESTILO[riesgo];
  return h('span', { class: `inline-block px-3 py-1 rounded-full text-xs font-bold ${e.bg} ${e.texto}` }, [e.label]);
}
