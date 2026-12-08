/**
 * Store central del Wizard (equivalente vanilla del store Zustand usado en
 * la variante React Native). Mismo contrato: mantiene la inspección en
 * edición, recalcula resultados con riesgoEngine después de cada mutación,
 * y decide la navegación condicional (early exit) de FUNVISIS.
 *
 * Implementado como un pequeño pub-sub sin dependencias: `subscribe(fn)`
 * registra un listener que se invoca en cada cambio; `getState()` devuelve
 * el estado actual. La UI (src/ui) vuelve a renderizar el paso activo en
 * cada notificación.
 */
import { crearInspeccionVacia, } from '../types/inspeccion.js';
import { evaluarInspeccion } from '../logic/riesgoEngine.js';
import { guardarInspeccion, obtenerSiguienteNumeroPlanilla } from '../storage/repository.js';
export const PASOS = [
    'Encabezado',
    'Información General',
    'Inspección Externa',
    'Piso Crítico',
    'Daño Moderado',
    'Otros Elementos',
    'Dictamen Final',
    'Acciones y Observaciones',
];
function nuevoId() {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
        return crypto.randomUUID();
    return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
function recalcular(inspeccion) {
    const { resultados, flujo } = evaluarInspeccion(inspeccion);
    return { inspeccion: { ...inspeccion, resultados, updatedAt: new Date().toISOString() }, flujo };
}
class InspeccionStore {
    constructor() {
        this.listeners = new Set();
        const inicial = crearInspeccionVacia(nuevoId(), 'EVR-00000');
        const { flujo } = evaluarInspeccion(inicial);
        this.estado = { inspeccion: inicial, flujo, pasoActual: 0, guardando: false, alertaSeguridad: null, camposInvalidos: [] };
    }
    getState() {
        return this.estado;
    }
    subscribe(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }
    set(parcial) {
        this.estado = { ...this.estado, ...parcial };
        this.listeners.forEach((fn) => fn(this.estado));
    }
    // ---- Ciclo de vida -----------------------------------------------------
    async iniciarNuevaInspeccion() {
        const numero = await obtenerSiguienteNumeroPlanilla().catch(() => 'EVR-00000');
        const nueva = crearInspeccionVacia(nuevoId(), numero);
        const { inspeccion, flujo } = recalcular(nueva);
        this.set({ inspeccion, flujo, pasoActual: 0, alertaSeguridad: null, camposInvalidos: [] });
    }
    cargarInspeccion(inspeccion) {
        const r = recalcular(inspeccion);
        this.set({ inspeccion: r.inspeccion, flujo: r.flujo, pasoActual: inspeccion.pasoActual, alertaSeguridad: null, camposInvalidos: [] });
    }
    async guardarYContinuar() {
        this.set({ guardando: true });
        try {
            const actualizada = { ...this.estado.inspeccion, pasoActual: this.estado.pasoActual };
            const guardada = await guardarInspeccion(actualizada);
            this.set({ inspeccion: guardada });
        }
        finally {
            this.set({ guardando: false });
        }
    }
    // ---- Navegación ---------------------------------------------------------
    irAlPaso(paso) {
        this.set({ pasoActual: Math.max(0, Math.min(7, paso)), camposInvalidos: [] });
    }
    irAlSiguientePaso() {
        const { pasoActual, flujo } = this.estado;
        let siguiente = pasoActual + 1;
        if (pasoActual === 2 && flujo.exitoTempranoExterno)
            siguiente = 6;
        else if (pasoActual === 3 && flujo.exitoTempranoSevero)
            siguiente = 6;
        this.set({ pasoActual: Math.min(7, siguiente), camposInvalidos: [] });
    }
    irAlPasoAnterior() {
        const { pasoActual, flujo } = this.estado;
        let anterior = pasoActual - 1;
        if (pasoActual === 6) {
            if (flujo.exitoTempranoExterno)
                anterior = 2;
            else if (flujo.exitoTempranoSevero)
                anterior = 3;
        }
        this.set({ pasoActual: Math.max(0, anterior), camposInvalidos: [] });
    }
    /** Marca qué campos obligatorios del paso actual están vacíos (o [] si la validación pasó). */
    marcarCamposInvalidos(campos) {
        this.set({ camposInvalidos: campos });
    }
    limpiarAlertaSeguridad() {
        this.set({ alertaSeguridad: null });
    }
    // ---- Paso 0 ---------------------------------------------------------------
    actualizarEncabezado(campos) {
        const { inspeccion } = this.estado;
        this.set(recalcular({ ...inspeccion, encabezado: { ...inspeccion.encabezado, ...campos } }));
    }
    // ---- Paso 1 -----------------------------------------------------------------
    agregarInspector() {
        const { inspeccion } = this.estado;
        const nuevo = { id: nuevoId(), nombreApellido: '', cedula: '', profesion: '', institucion: '', firmaBase64: null };
        this.set(recalcular({
            ...inspeccion,
            informacionGeneral: {
                ...inspeccion.informacionGeneral,
                inspectores: [...inspeccion.informacionGeneral.inspectores, nuevo],
            },
        }));
    }
    actualizarInspector(id, campos) {
        const { inspeccion } = this.estado;
        const inspectores = inspeccion.informacionGeneral.inspectores.map((i) => (i.id === id ? { ...i, ...campos } : i));
        this.set(recalcular({ ...inspeccion, informacionGeneral: { ...inspeccion.informacionGeneral, inspectores } }));
    }
    eliminarInspector(id) {
        const { inspeccion } = this.estado;
        const inspectores = inspeccion.informacionGeneral.inspectores.filter((i) => i.id !== id);
        this.set(recalcular({ ...inspeccion, informacionGeneral: { ...inspeccion.informacionGeneral, inspectores } }));
    }
    actualizarLocalizacion(campos) {
        const { inspeccion } = this.estado;
        this.set(recalcular({
            ...inspeccion,
            informacionGeneral: {
                ...inspeccion.informacionGeneral,
                localizacion: { ...inspeccion.informacionGeneral.localizacion, ...campos },
            },
        }));
    }
    actualizarDatosGenerales(campos) {
        const { inspeccion } = this.estado;
        this.set(recalcular({
            ...inspeccion,
            informacionGeneral: {
                ...inspeccion.informacionGeneral,
                datosGenerales: { ...inspeccion.informacionGeneral.datosGenerales, ...campos },
            },
        }));
    }
    // ---- Paso 2 ------------------------------------------------------------------
    actualizarAspectoExterno(campo, valor) {
        const { inspeccion } = this.estado;
        const actualizado = { ...inspeccion, inspeccionExterna: { ...inspeccion.inspeccionExterna, [campo]: valor } };
        const { inspeccion: recalc, flujo } = recalcular(actualizado);
        const alertaSeguridad = flujo.exitoTempranoExterno
            ? 'RIESGO EXTERNO ALTO: no ingrese a la edificación. Se omitirán los pasos de inspección interna y se preseleccionará la Etiqueta ROJA (PELIGRO - NO ENTRE NI OCUPE).'
            : null;
        this.set({ inspeccion: recalc, flujo, alertaSeguridad });
    }
    // ---- Paso 3 -------------------------------------------------------------------
    actualizarPisoCritico(campos) {
        const { inspeccion } = this.estado;
        this.set(recalcular({ ...inspeccion, pisoCritico: { ...inspeccion.pisoCritico, ...campos } }));
    }
    actualizarConteoDanoSevero(tipo, cantidad) {
        const { inspeccion } = this.estado;
        const conteoDanoSevero = { ...inspeccion.pisoCritico.conteoDanoSevero, [tipo]: Math.max(0, Math.trunc(cantidad) || 0) };
        const actualizado = { ...inspeccion, pisoCritico: { ...inspeccion.pisoCritico, conteoDanoSevero } };
        const { inspeccion: recalc, flujo } = recalcular(actualizado);
        const alertaSeguridad = flujo.exitoTempranoSevero
            ? 'DAÑO SEVERO/COMPLETO DETECTADO (N≥1): se detiene la inspección interna detallada. Se omiten los pasos 4 y 5 y se preselecciona la Etiqueta ROJA (PELIGRO - NO ENTRE NI OCUPE).'
            : null;
        this.set({ inspeccion: recalc, flujo, alertaSeguridad });
    }
    // ---- Paso 4 --------------------------------------------------------------------
    actualizarElementoDanoModerado(tipo, campos) {
        const { inspeccion } = this.estado;
        const danoModerado = { ...inspeccion.danoModerado, [tipo]: { ...inspeccion.danoModerado[tipo], ...campos } };
        this.set(recalcular({ ...inspeccion, danoModerado }));
    }
    // ---- Paso 5 -----------------------------------------------------------------------
    actualizarOtroElemento(grupo, nivel) {
        const { inspeccion } = this.estado;
        this.set(recalcular({ ...inspeccion, otrosElementos: { ...inspeccion.otrosElementos, [grupo]: nivel } }));
    }
    // ---- Paso 6 -----------------------------------------------------------------------
    actualizarDescripcionAreasInseguras(texto) {
        const { inspeccion } = this.estado;
        this.set(recalcular({ ...inspeccion, dictamenFinal: { ...inspeccion.dictamenFinal, descripcionAreasInseguras: texto } }));
    }
    // ---- Paso 7 -----------------------------------------------------------------------
    toggleInspeccionDetallada(valor) {
        const { inspeccion } = this.estado;
        const actual = inspeccion.accionesObservaciones.inspeccionDetallada;
        const inspeccionDetallada = actual.includes(valor) ? actual.filter((v) => v !== valor) : [...actual, valor];
        this.set(recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, inspeccionDetallada } }));
    }
    toggleMedidaPrevencion(valor) {
        const { inspeccion } = this.estado;
        const actual = inspeccion.accionesObservaciones.medidasPrevencion;
        const medidasPrevencion = actual.includes(valor) ? actual.filter((v) => v !== valor) : [...actual, valor];
        this.set(recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, medidasPrevencion } }));
    }
    actualizarObservaciones(texto) {
        const { inspeccion } = this.estado;
        this.set(recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, observaciones: texto } }));
    }
    actualizarCroquis(imagenBase64) {
        const { inspeccion } = this.estado;
        this.set(recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, croquis: { imagenBase64 } } }));
    }
    async cerrarInspeccionFinal() {
        const { inspeccion } = this.estado;
        const horaFin = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
        const finalizada = {
            ...inspeccion,
            encabezado: { ...inspeccion.encabezado, horaFin },
            estadoSync: 'pendiente_sync',
            pasoActual: 7,
        };
        this.set({ guardando: true });
        try {
            const guardada = await guardarInspeccion(finalizada);
            const r = recalcular(guardada);
            this.set({ inspeccion: r.inspeccion, flujo: r.flujo });
        }
        finally {
            this.set({ guardando: false });
        }
    }
    // ---- Fotos ---------------------------------------------------------------------------
    agregarFotoLocal(foto) {
        const { inspeccion } = this.estado;
        const nueva = { id: nuevoId(), inspeccionId: inspeccion.id, ...foto };
        this.set(recalcular({ ...inspeccion, fotos: [...inspeccion.fotos, nueva] }));
    }
    eliminarFoto(id) {
        const { inspeccion } = this.estado;
        this.set(recalcular({ ...inspeccion, fotos: inspeccion.fotos.filter((f) => f.id !== id) }));
    }
}
export const store = new InspeccionStore();
export { nuevoId };
