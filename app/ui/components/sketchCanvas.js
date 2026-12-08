import { h } from '../helpers.js';
import { COLOR_NARANJA } from './tarjeta.js';
const ANCHO = 340;
const ALTO = 340;
const PASO_GRID = 20;
/** Lienzo de dibujo táctil cuadriculado para el croquis de planta del piso
 * crítico (Paso 7). Canvas HTML5 + Pointer Events, sin dependencias. */
export function sketchCanvas({ imagenBase64, onGuardar }) {
    const canvas = h('canvas', { width: ANCHO, height: ALTO, class: 'bg-white rounded-lg border border-slate-300 mx-auto block touch-none' });
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#263238';
    function dibujarGrilla() {
        ctx.clearRect(0, 0, ANCHO, ALTO);
        ctx.save();
        ctx.strokeStyle = '#E0E0E0';
        ctx.lineWidth = 1;
        for (let x = 0; x <= ANCHO; x += PASO_GRID) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, ALTO);
            ctx.stroke();
        }
        for (let y = 0; y <= ALTO; y += PASO_GRID) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(ANCHO, y);
            ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 2.5;
    }
    dibujarGrilla();
    let dibujando = false;
    let ultimoX = 0;
    let ultimoY = 0;
    function posicion(ev) {
        const rect = canvas.getBoundingClientRect();
        return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    }
    canvas.addEventListener('pointerdown', (ev) => {
        dibujando = true;
        const p = posicion(ev);
        ultimoX = p.x;
        ultimoY = p.y;
    });
    canvas.addEventListener('pointermove', (ev) => {
        if (!dibujando)
            return;
        const p = posicion(ev);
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
    const confirmacion = h('p', { class: 'text-center text-green-700 font-semibold text-xs mt-2' }, [
        imagenBase64 ? '✓ Croquis guardado con la inspección.' : '',
    ]);
    return h('div', { class: 'my-3' }, [
        h('p', { class: 'text-sm font-bold text-slate-600 mb-2' }, ['Croquis de planta del piso crítico']),
        canvas,
        h('div', { class: 'flex gap-2 justify-center mt-2.5' }, [
            h('button', { type: 'button', class: 'px-3 py-2 rounded-lg bg-slate-100 text-slate-600 font-bold text-xs', onclick: dibujarGrilla }, ['Borrar croquis']),
            h('button', {
                type: 'button',
                class: `px-3 py-2 rounded-lg bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white font-bold text-xs`,
                onclick: () => {
                    onGuardar(canvas.toDataURL('image/png'));
                    confirmacion.textContent = '✓ Croquis guardado con la inspección.';
                },
            }, ['Guardar croquis']),
        ]),
        confirmacion,
    ]);
}
