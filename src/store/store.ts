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
import {
  AccesoElementos,
  DanoModeradoPorTipo,
  Encabezado,
  ElementoDanoModerado,
  Fotografia,
  GrupoComponenteNoEstructural,
  Inspeccion,
  InspeccionExterna,
  Inspector,
  MedidaPrevencion,
  NivelRiesgo,
  TipoElementoEstructural,
  TipoInspeccionDetallada,
  crearInspeccionVacia,
} from '../types/inspeccion.js';
import { evaluarInspeccion, FlujoWizard } from '../logic/riesgoEngine.js';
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
] as const;

export interface EstadoStore {
  inspeccion: Inspeccion;
  flujo: FlujoWizard;
  pasoActual: number;
  guardando: boolean;
  alertaSeguridad: string | null;
  /** Claves de los campos obligatorios vacíos del paso actual, tras un intento fallido de avanzar. */
  camposInvalidos: string[];
}

type Listener = (estado: EstadoStore) => void;

function nuevoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function recalcular(inspeccion: Inspeccion): { inspeccion: Inspeccion; flujo: FlujoWizard } {
  const { resultados, flujo } = evaluarInspeccion(inspeccion);
  return { inspeccion: { ...inspeccion, resultados, updatedAt: new Date().toISOString() }, flujo };
}

class InspeccionStore {
  private estado: EstadoStore;
  private listeners: Set<Listener> = new Set();

  constructor() {
    const inicial = crearInspeccionVacia(nuevoId(), 'EVR-00000');
    const { flujo } = evaluarInspeccion(inicial);
    this.estado = { inspeccion: inicial, flujo, pasoActual: 0, guardando: false, alertaSeguridad: null, camposInvalidos: [] };
  }

  getState(): EstadoStore {
    return this.estado;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private set(parcial: Partial<EstadoStore>) {
    this.estado = { ...this.estado, ...parcial };
    this.listeners.forEach((fn) => fn(this.estado));
  }

  // ---- Ciclo de vida -----------------------------------------------------
  async iniciarNuevaInspeccion(): Promise<void> {
    const numero = await obtenerSiguienteNumeroPlanilla().catch(() => 'EVR-00000');
    const nueva = crearInspeccionVacia(nuevoId(), numero);
    const { inspeccion, flujo } = recalcular(nueva);
    this.set({ inspeccion, flujo, pasoActual: 0, alertaSeguridad: null, camposInvalidos: [] });
  }

  cargarInspeccion(inspeccion: Inspeccion): void {
    const r = recalcular(inspeccion);
    this.set({ inspeccion: r.inspeccion, flujo: r.flujo, pasoActual: inspeccion.pasoActual, alertaSeguridad: null, camposInvalidos: [] });
  }

  async guardarYContinuar(): Promise<void> {
    this.set({ guardando: true });
    try {
      const actualizada = { ...this.estado.inspeccion, pasoActual: this.estado.pasoActual };
      const guardada = await guardarInspeccion(actualizada);
      this.set({ inspeccion: guardada });
    } finally {
      this.set({ guardando: false });
    }
  }

  // ---- Navegación ---------------------------------------------------------
  irAlPaso(paso: number): void {
    this.set({ pasoActual: Math.max(0, Math.min(7, paso)), camposInvalidos: [] });
  }

  irAlSiguientePaso(): void {
    const { pasoActual, flujo } = this.estado;
    let siguiente = pasoActual + 1;
    if (pasoActual === 2 && flujo.exitoTempranoExterno) siguiente = 6;
    else if (pasoActual === 3 && flujo.exitoTempranoSevero) siguiente = 6;
    this.set({ pasoActual: Math.min(7, siguiente), camposInvalidos: [] });
  }

  irAlPasoAnterior(): void {
    const { pasoActual, flujo } = this.estado;
    let anterior = pasoActual - 1;
    if (pasoActual === 6) {
      if (flujo.exitoTempranoExterno) anterior = 2;
      else if (flujo.exitoTempranoSevero) anterior = 3;
    }
    this.set({ pasoActual: Math.max(0, anterior), camposInvalidos: [] });
  }

  /** Marca qué campos obligatorios del paso actual están vacíos (o [] si la validación pasó). */
  marcarCamposInvalidos(campos: string[]): void {
    this.set({ camposInvalidos: campos });
  }

  limpiarAlertaSeguridad(): void {
    this.set({ alertaSeguridad: null });
  }

  // ---- Paso 0 ---------------------------------------------------------------
  actualizarEncabezado(campos: Partial<Encabezado>): void {
    const { inspeccion } = this.estado;
    this.set(recalcular({ ...inspeccion, encabezado: { ...inspeccion.encabezado, ...campos } }));
  }

  // ---- Paso 1 -----------------------------------------------------------------
  agregarInspector(): void {
    const { inspeccion } = this.estado;
    const nuevo: Inspector = { id: nuevoId(), nombreApellido: '', cedula: '', profesion: '', institucion: '', firmaBase64: null };
    this.set(
      recalcular({
        ...inspeccion,
        informacionGeneral: {
          ...inspeccion.informacionGeneral,
          inspectores: [...inspeccion.informacionGeneral.inspectores, nuevo],
        },
      })
    );
  }

  actualizarInspector(id: string, campos: Partial<Inspector>): void {
    const { inspeccion } = this.estado;
    const inspectores = inspeccion.informacionGeneral.inspectores.map((i) => (i.id === id ? { ...i, ...campos } : i));
    this.set(recalcular({ ...inspeccion, informacionGeneral: { ...inspeccion.informacionGeneral, inspectores } }));
  }

  eliminarInspector(id: string): void {
    const { inspeccion } = this.estado;
    const inspectores = inspeccion.informacionGeneral.inspectores.filter((i) => i.id !== id);
    this.set(recalcular({ ...inspeccion, informacionGeneral: { ...inspeccion.informacionGeneral, inspectores } }));
  }

  actualizarLocalizacion(campos: Partial<Inspeccion['informacionGeneral']['localizacion']>): void {
    const { inspeccion } = this.estado;
    this.set(
      recalcular({
        ...inspeccion,
        informacionGeneral: {
          ...inspeccion.informacionGeneral,
          localizacion: { ...inspeccion.informacionGeneral.localizacion, ...campos },
        },
      })
    );
  }

  actualizarDatosGenerales(campos: Partial<Inspeccion['informacionGeneral']['datosGenerales']>): void {
    const { inspeccion } = this.estado;
    this.set(
      recalcular({
        ...inspeccion,
        informacionGeneral: {
          ...inspeccion.informacionGeneral,
          datosGenerales: { ...inspeccion.informacionGeneral.datosGenerales, ...campos },
        },
      })
    );
  }

  // ---- Paso 2 ------------------------------------------------------------------
  actualizarAspectoExterno(campo: keyof InspeccionExterna, valor: NivelRiesgo): void {
    const { inspeccion } = this.estado;
    const actualizado = { ...inspeccion, inspeccionExterna: { ...inspeccion.inspeccionExterna, [campo]: valor } };
    const { inspeccion: recalc, flujo } = recalcular(actualizado);
    const alertaSeguridad = flujo.exitoTempranoExterno
      ? 'RIESGO EXTERNO ALTO: no ingrese a la edificación. Se omitirán los pasos de inspección interna y se preseleccionará la Etiqueta ROJA (PELIGRO - NO ENTRE NI OCUPE).'
      : null;
    this.set({ inspeccion: recalc, flujo, alertaSeguridad });
  }

  // ---- Paso 3 -------------------------------------------------------------------
  actualizarPisoCritico(campos: Partial<Inspeccion['pisoCritico']>): void {
    const { inspeccion } = this.estado;
    this.set(recalcular({ ...inspeccion, pisoCritico: { ...inspeccion.pisoCritico, ...campos } }));
  }

  actualizarConteoDanoSevero(tipo: TipoElementoEstructural, cantidad: number): void {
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
  actualizarElementoDanoModerado(tipo: TipoElementoEstructural, campos: Partial<ElementoDanoModerado>): void {
    const { inspeccion } = this.estado;
    const danoModerado: DanoModeradoPorTipo = { ...inspeccion.danoModerado, [tipo]: { ...inspeccion.danoModerado[tipo], ...campos } };
    this.set(recalcular({ ...inspeccion, danoModerado }));
  }

  // ---- Paso 5 -----------------------------------------------------------------------
  actualizarOtroElemento(grupo: GrupoComponenteNoEstructural, nivel: NivelRiesgo): void {
    const { inspeccion } = this.estado;
    this.set(recalcular({ ...inspeccion, otrosElementos: { ...inspeccion.otrosElementos, [grupo]: nivel } }));
  }

  // ---- Paso 6 -----------------------------------------------------------------------
  actualizarDescripcionAreasInseguras(texto: string): void {
    const { inspeccion } = this.estado;
    this.set(recalcular({ ...inspeccion, dictamenFinal: { ...inspeccion.dictamenFinal, descripcionAreasInseguras: texto } }));
  }

  // ---- Paso 7 -----------------------------------------------------------------------
  toggleInspeccionDetallada(valor: TipoInspeccionDetallada): void {
    const { inspeccion } = this.estado;
    const actual = inspeccion.accionesObservaciones.inspeccionDetallada;
    const inspeccionDetallada = actual.includes(valor) ? actual.filter((v) => v !== valor) : [...actual, valor];
    this.set(recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, inspeccionDetallada } }));
  }

  toggleMedidaPrevencion(valor: MedidaPrevencion): void {
    const { inspeccion } = this.estado;
    const actual = inspeccion.accionesObservaciones.medidasPrevencion;
    const medidasPrevencion = actual.includes(valor) ? actual.filter((v) => v !== valor) : [...actual, valor];
    this.set(recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, medidasPrevencion } }));
  }

  actualizarObservaciones(texto: string): void {
    const { inspeccion } = this.estado;
    this.set(recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, observaciones: texto } }));
  }

  actualizarCroquis(imagenBase64: string): void {
    const { inspeccion } = this.estado;
    this.set(
      recalcular({ ...inspeccion, accionesObservaciones: { ...inspeccion.accionesObservaciones, croquis: { imagenBase64 } } })
    );
  }

  async cerrarInspeccionFinal(): Promise<void> {
    const { inspeccion } = this.estado;
    const horaFin = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
    const finalizada: Inspeccion = {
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
    } finally {
      this.set({ guardando: false });
    }
  }

  // ---- Fotos ---------------------------------------------------------------------------
  agregarFotoLocal(foto: Omit<Fotografia, 'id' | 'inspeccionId'>): void {
    const { inspeccion } = this.estado;
    const nueva: Fotografia = { id: nuevoId(), inspeccionId: inspeccion.id, ...foto };
    this.set(recalcular({ ...inspeccion, fotos: [...inspeccion.fotos, nueva] }));
  }

  eliminarFoto(id: string): void {
    const { inspeccion } = this.estado;
    this.set(recalcular({ ...inspeccion, fotos: inspeccion.fotos.filter((f) => f.id !== id) }));
  }
}

export const store = new InspeccionStore();
export { nuevoId };
