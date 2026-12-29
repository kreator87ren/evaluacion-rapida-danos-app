import { h } from '../helpers.js';
import { COLOR_NARANJA } from './tarjeta.js';

interface Props {
  firmaBase64: string | null;
  onFirmar: (base64: string) => void;
}

/**
 * Firma digital por inspector (Paso 1). Canvas HTML5 + Pointer Events (sin
 * librerías externas, para que funcione 100% offline). El modal se crea al
 * pulsar el botón y se destruye al cerrarse — no es un singleton como
 * `helpModal`, porque cada inspector necesita su propia instancia con su
 * propio callback `onFirmar`.
 */
export function signaturePad({ firmaBase64, onFirmar }: Props): HTMLElement {
  function abrirModal() {
    let dibujando = false;
    let ultimoX = 0;
    let ultimoY = 0;

    const canvas = h('canvas', {
      class: 'w-full bg-white rounded-lg border border-slate-300 touch-none',
      width: 600,
      height: 300,
    }) as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1a1a1a';

    function posicion(ev: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      const escalaX = canvas.width / rect.width;
      const escalaY = canvas.height / rect.height;
      return { x: (ev.clientX - rect.left) * escalaX, y: (ev.clientY - rect.top) * escalaY };
    }

    canvas.addEventListener('pointerdown', (ev) => {
      dibujando = true;
      const p = posicion(ev as PointerEvent);
      ultimoX = p.x;
      ultimoY = p.y;
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!dibujando) return;
      const p = posicion(ev as PointerEvent);
      ctx.beginPath();
      ctx.moveTo(ultimoX, ultimoY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ultimoX = p.x;
      ultimoY = p.y;
    });
    const terminar = () => (dibujando = false);
    canvas.addEventListener('pointerup', terminar);
    canvas.addEventListener('pointerleave', terminar);

    const cerrar = () => overlay.remove();

    const overlay = h(
      'div',
      { class: 'fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4' },
      [
        h('div', { class: 'bg-white rounded-2xl w-full max-w-xl p-5' }, [
          h('p', { class: 'font-bold text-slate-800 mb-3' }, ['Firme dentro del recuadro']),
          canvas,
          h('div', { class: 'flex gap-2 mt-4' }, [
            h(
              'button',
              { type: 'button', class: 'flex-1 py-2.5 rounded-lg bg-slate-100 text-slate-600 font-bold text-sm', onclick: () => ctx.clearRect(0, 0, canvas.width, canvas.height) },
              ['Borrar']
            ),
            h('button', { type: 'button', class: 'flex-1 py-2.5 rounded-lg bg-slate-100 text-slate-600 font-bold text-sm', onclick: cerrar }, ['Cancelar']),
            h(
              'button',
              {
                type: 'button',
                class: `flex-[1.3] py-2.5 rounded-lg bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white font-bold text-sm`,
                onclick: () => {
                  onFirmar(canvas.toDataURL('image/png'));
                  cerrar();
                },
              },
              ['Guardar firma']
            ),
          ]),
        ]),
      ]
    );
    document.body.appendChild(overlay);
  }

  if (firmaBase64) {
    return h(
      'button',
      { type: 'button', class: 'w-full bg-green-50 text-green-700 font-bold rounded-lg p-3.5 text-sm', onclick: abrirModal },
      ['✓ Firma capturada — tocar para refirmar']
    );
  }
  return h(
    'button',
    { type: 'button', class: `w-full border-2 border-dashed border-[${COLOR_NARANJA}] text-[${COLOR_NARANJA}] font-bold rounded-lg p-3.5 text-sm`, onclick: abrirModal },
    ['✍️ Capturar firma digital']
  );
}
