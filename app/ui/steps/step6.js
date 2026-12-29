import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { COLORES_ETIQUETA } from '../../logic/constants.js';
import { MENSAJE_ETIQUETA, requiereDescripcionAreasInseguras } from '../../logic/riesgoEngine.js';
import { claseAcento, COLOR_TITULO } from '../components/tarjeta.js';
function filaResumen(titulo, valor) {
    return h('div', { class: 'flex justify-between py-1.5 border-b border-slate-100' }, [
        h('p', { class: 'text-slate-600 text-[13px]' }, [titulo]),
        h('p', { class: `font-extrabold text-[13px] text-[${COLOR_TITULO}]` }, [valor ?? '—']),
    ]);
}
/** Paso 6 — Dictamen final (peor escenario entre los puntos 2, 3/4 y 5). */
export function renderStep6() {
    const estado = store.getState();
    const { inspeccion } = estado;
    const r = inspeccion.resultados;
    const dictamen = r.dictamen;
    const colores = dictamen.etiqueta ? COLORES_ETIQUETA[dictamen.etiqueta] : null;
    const requiereDescripcion = requiereDescripcionAreasInseguras(dictamen.etiqueta);
    const esInvalido = estado.camposInvalidos.includes('descripcionAreasInseguras');
    const resumen = h('div', { class: 'bg-slate-50 rounded-xl p-3.5 mb-4' }, [
        filaResumen('2. Riesgo Externo', r.riesgoExterno),
        filaResumen('3. Daño Severo/Completo', r.exitoTempranoSevero ? 'C' : r.riesgoSevero === 'NO_HAY' ? '— (N=0)' : '—'),
        filaResumen('4. Daño Moderado', r.riesgoDanoModerado),
        filaResumen('5. Componentes no Estructurales', r.riesgoComponentes),
    ]);
    const tarjetaEtiqueta = colores && dictamen.etiqueta
        ? h('div', { class: 'rounded-2xl p-6 text-center mb-5', style: `background:${colores.fondo};color:${colores.texto}` }, [
            h('p', { class: 'text-sm font-bold opacity-90' }, [
                `${dictamen.riesgoFinal}. ${dictamen.riesgoFinal === 'A' ? 'BAJO' : dictamen.riesgoFinal === 'B' ? 'MEDIO' : 'ALTO'}`,
            ]),
            h('p', { class: 'text-3xl font-black mt-1 tracking-wide' }, [`ETIQUETA ${dictamen.etiqueta}`]),
            h('p', { class: 'text-base font-bold mt-2' }, [MENSAJE_ETIQUETA[dictamen.etiqueta]]),
            h('p', { class: 'text-sm font-semibold mt-2.5' }, [`Acceso: ${dictamen.accesoPermitido}`]),
        ])
        : h('div', { class: 'bg-slate-100 rounded-xl p-5 text-center mb-5' }, [
            h('p', { class: 'text-slate-500 font-semibold' }, ['Complete los pasos anteriores para calcular el dictamen final.']),
        ]);
    const descripcion = h('textarea', {
        class: `w-full border rounded-lg p-2.5 text-sm min-h-[110px] ${esInvalido ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
        placeholder: 'Describa las áreas inseguras, daños estructurales encontrados o restricciones específicas de uso…',
        value: dictamen.descripcionAreasInseguras,
        oninput: (e) => store.actualizarDescripcionAreasInseguras(e.target.value),
    });
    return h('div', { class: 'p-4 pb-16' }, [
        h('div', { class: `bg-white rounded-2xl shadow-sm p-4 ${claseAcento('azul')}` }, [
            h('p', { class: 'text-[15px] font-bold text-slate-800 mb-2.5' }, ['Resumen de riesgos evaluados']),
            resumen,
            tarjetaEtiqueta,
            h('label', { class: 'text-sm font-semibold text-slate-600 block mb-1.5' }, [
                `Descripción de áreas inseguras / daños estructurales / restricciones de uso ${requiereDescripcion ? '(obligatorio)' : '(opcional)'}`,
            ]),
            descripcion,
            requiereDescripcion && dictamen.descripcionAreasInseguras.trim().length === 0
                ? h('p', { class: 'text-red-600 font-semibold text-xs mt-1.5' }, ['Este campo es obligatorio para etiquetas Amarilla y Roja antes de cerrar la inspección.'])
                : '',
        ]),
    ]);
}
/** Valida el Paso 6: la descripción es obligatoria solo si la etiqueta es Amarilla o Roja. */
export function validarStep6() {
    const { inspeccion } = store.getState();
    const dictamen = inspeccion.resultados.dictamen;
    if (requiereDescripcionAreasInseguras(dictamen.etiqueta) && dictamen.descripcionAreasInseguras.trim().length === 0) {
        return ['descripcionAreasInseguras'];
    }
    return [];
}
