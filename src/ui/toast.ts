import { h } from './helpers.js';

export type TipoToast = 'ok' | 'error' | 'info';

let contenedorToast: HTMLElement | null = null;

function obtenerContenedor(): HTMLElement {
  if (contenedorToast && document.body.contains(contenedorToast)) return contenedorToast;
  contenedorToast = h('div', {
    class: 'fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-[92%] max-w-md pointer-events-none',
  });
  document.body.appendChild(contenedorToast);
  return contenedorToast;
}

export function mostrarToast(mensaje: string, tipo: TipoToast = 'info'): void {
  const estilos: Record<TipoToast, string> = {
    ok: 'bg-slate-900 text-white border-emerald-500',
    error: 'bg-red-700 text-white border-red-400',
    info: 'bg-slate-800 text-white border-sky-400',
  };
  const icono: Record<TipoToast, string> = {
    ok: '✓',
    error: '!',
    info: 'i',
  };

  const toast = h(
    'div',
    {
      class: `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border-l-4 text-sm font-medium transition-opacity duration-200 ${estilos[tipo]}`,
      role: 'status',
    },
    [
      h('span', { class: 'w-5 h-5 rounded-full bg-white/15 flex items-center justify-center text-xs font-black flex-shrink-0' }, [
        icono[tipo],
      ]),
      h('span', { class: 'flex-1 leading-snug' }, [mensaje]),
    ]
  );

  obtenerContenedor().appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 220);
  }, 3400);
}
