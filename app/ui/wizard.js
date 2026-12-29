import { h, montar } from './helpers.js';
import { store } from '../store/store.js';
import { progressBar } from './components/progressBar.js';
import { renderStep0, validarStep0 } from './steps/step0.js';
import { renderStep1, validarStep1 } from './steps/step1.js';
import { renderStep2, validarStep2 } from './steps/step2.js';
import { renderStep3, validarStep3 } from './steps/step3.js';
import { renderStep4 } from './steps/step4.js';
import { renderStep5, validarStep5 } from './steps/step5.js';
import { renderStep6, validarStep6 } from './steps/step6.js';
import { renderStep7 } from './steps/step7.js';
import { COLOR_NARANJA, COLOR_AZUL, COLOR_TITULO } from './components/tarjeta.js';
import { intentarSincronizarInspeccion } from '../services/cloudSync.js';
const RENDER_PASO = [renderStep0, renderStep1, renderStep2, renderStep3, renderStep4, renderStep5, renderStep6, renderStep7];
// Pasos 4 (Daño Moderado) y 7 (Acciones/Observaciones) no tienen validador:
// en esos pasos los valores en 0 / vacíos son datos legítimos ("sin daño"),
// no campos sin completar, así que no se bloquea el avance ahí.
const VALIDAR_PASO = [validarStep0, validarStep1, validarStep2, validarStep3, () => [], validarStep5, validarStep6, () => []];
/** Nombres legibles de cada clave de campo, para componer el mensaje de la alerta. */
const ETIQUETA_CAMPO = {
    planillaNumero: 'Planilla Nº',
    tipoEventoOtro: 'Especifique el tipo de evento',
    fechaEvento: 'Fecha del evento',
    fechaInspeccion: 'Fecha de la inspección',
    inspectores: 'Al menos un inspector con nombre y cédula',
    estado: 'Estado',
    municipio: 'Municipio',
    parroquia: 'Parroquia',
    direccion: 'Dirección',
    nombreONumero: 'Nombre / Nº de la edificación',
    numeroPersonas: 'Nº de personas',
    numeroPisos: 'Nº de pisos',
    anioConstruccion: 'Año de construcción',
    usoPredominanteOtro: 'Especifique el uso predominante',
    numeroApartamentosPorPiso: 'Nº de apartamentos por piso',
    materialPredominanteOtro: 'Especifique el material predominante',
    colapsoEstructura: 'Colapso de la estructura',
    peligroEdificiosAledanos: 'Peligro por edificios aledaños',
    peligroGeologico: 'Peligro geológico o geotécnico',
    asentamientoEdificio: 'Asentamiento del edificio',
    inclinacionEdificio: 'Inclinación del edificio',
    pisosInspeccionados: 'Pisos inspeccionados',
    pisoCritico: 'Piso crítico',
    accesoElementos: 'Acceso a miembros estructurales principales',
    losas_balcones_techos: 'Losas / balcones / techos',
    paredes_escaleras_fachadas: 'Paredes / escaleras / fachadas',
    tanques_antenas_avisos: 'Tanques / antenas / avisos',
    gas_agua_electricidad: 'Gas, agua, electricidad',
    ascensores_equipos_otros: 'Ascensores, equipos, otros',
    descripcionAreasInseguras: 'Descripción de áreas inseguras / daños estructurales',
};
/**
 * Orquestador del wizard (equivalente del `WizardScreen` de la variante
 * React Native): decide qué paso mostrar, aplica las guardas de navegación
 * por corte crítico, y muestra la alerta de seguridad bloqueante.
 */
export function renderWizard(contenedor, alSalir) {
    function render() {
        const estado = store.getState();
        const { pasoActual, flujo, alertaSeguridad, guardando, inspeccion } = estado;
        // Guardia defensiva: si el usuario retrocede y cambia una respuesta que
        // invalida el paso actual, lo reubica automáticamente.
        if (pasoActual === 3 && !flujo.mostrarPaso3) {
            store.irAlPaso(6);
            return;
        }
        if (pasoActual === 4 && !flujo.mostrarPaso4) {
            store.irAlPaso(flujo.mostrarPaso5 ? 5 : 6);
            return;
        }
        if (pasoActual === 5 && !flujo.mostrarPaso5) {
            store.irAlPaso(6);
            return;
        }
        const pasosOmitidos = [
            ...(flujo.exitoTempranoExterno ? [3, 4, 5] : []),
            ...(flujo.exitoTempranoSevero ? [4, 5] : []),
            ...(!flujo.mostrarPaso4 && !flujo.exitoTempranoExterno && !flujo.exitoTempranoSevero ? [4] : []),
        ];
        const esUltimoPaso = pasoActual === 7;
        const esPrimerPaso = pasoActual === 0;
        async function manejarSiguiente() {
            const faltantes = VALIDAR_PASO[pasoActual]();
            if (faltantes.length > 0) {
                store.marcarCamposInvalidos(faltantes);
                const lista = faltantes.map((c) => `• ${ETIQUETA_CAMPO[c] ?? c}`).join('\n');
                alert(`Complete los siguientes campos obligatorios antes de continuar:\n\n${lista}`);
                return;
            }
            await store.guardarYContinuar();
            store.irAlSiguientePaso();
        }
        async function manejarFinalizar() {
            const faltantesPaso6 = validarStep6();
            if (faltantesPaso6.length > 0) {
                alert('Debe describir las áreas inseguras / daños estructurales antes de cerrar una inspección con Etiqueta Amarilla o Roja.');
                store.irAlPaso(6);
                store.marcarCamposInvalidos(faltantesPaso6);
                return;
            }
            await store.cerrarInspeccionFinal();
            const cerrada = store.getState().inspeccion;
            if (navigator.onLine) {
                const res = await intentarSincronizarInspeccion(cerrada);
                if (res.ok) {
                    alert('Inspección cerrada y sincronizada en la nube. Ya está visible para todo el equipo.');
                }
                else {
                    alert(`Inspección cerrada y guardada en este dispositivo. No se pudo subir ahora (${res.error}); podrás sincronizarla desde el inicio.`);
                }
            }
            else {
                alert('Inspección cerrada y guardada offline en este dispositivo. Cuando tengas señal, pulsa "Sincronizar" en el inicio.');
            }
            alSalir();
        }
        const barraInferior = h('div', { class: 'flex gap-3 p-4 border-t border-slate-100 bg-white sticky bottom-0' }, [
            h('button', {
                type: 'button',
                class: `flex-1 py-3.5 rounded-full font-bold ${esPrimerPaso ? 'bg-slate-100 text-slate-300' : 'bg-slate-100 text-slate-600'}`,
                disabled: esPrimerPaso,
                onclick: () => store.irAlPasoAnterior(),
            }, ['Anterior']),
            esUltimoPaso
                ? h('button', { type: 'button', class: 'flex-[1.5] py-3.5 rounded-full font-extrabold bg-green-600 text-white', disabled: guardando, onclick: manejarFinalizar }, [guardando ? 'Guardando…' : 'Finalizar inspección'])
                : h('button', { type: 'button', class: `flex-[1.5] py-3.5 rounded-full font-extrabold bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white`, disabled: guardando, onclick: manejarSiguiente }, [guardando ? 'Guardando…' : 'Siguiente']),
        ]);
        const encabezado = h('div', { class: 'flex items-center gap-3 px-4 py-3 border-b border-slate-100 sticky top-0 bg-white z-10' }, [
            h('button', { type: 'button', class: `text-[${COLOR_AZUL}] font-bold text-sm`, onclick: alSalir }, ['← Salir']),
            h('p', { class: `font-extrabold flex-1 text-center mr-8 text-[${COLOR_TITULO}]` }, ['Evaluación de Daños']),
        ]);
        const pagina = h('div', { class: 'flex flex-col min-h-full' }, [
            encabezado,
            progressBar(pasoActual, pasosOmitidos),
            h('div', { class: 'flex-1 bg-[#F4F6FB]' }, [RENDER_PASO[pasoActual]()]),
            barraInferior,
        ]);
        montar(contenedor, pagina);
        if (alertaSeguridad) {
            mostrarAlertaSeguridad(alertaSeguridad);
        }
    }
    function mostrarAlertaSeguridad(mensaje) {
        if (document.getElementById('funvisis-alerta-seguridad'))
            return;
        const overlay = h('div', { id: 'funvisis-alerta-seguridad', class: 'fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-6' }, [
            h('div', { class: 'bg-white rounded-2xl p-6 max-w-md' }, [
                h('p', { class: 'text-xl font-extrabold text-red-600 mb-2.5' }, ['⚠ Alerta de seguridad']),
                h('p', { class: 'text-slate-700 text-sm leading-relaxed mb-4' }, [mensaje]),
                h('button', {
                    type: 'button',
                    class: 'w-full bg-red-600 text-white font-extrabold py-3 rounded-xl',
                    onclick: () => {
                        overlay.remove();
                        store.limpiarAlertaSeguridad();
                    },
                }, ['Entendido']),
            ]),
        ]);
        document.body.appendChild(overlay);
    }
    render();
    return store.subscribe(render);
}
