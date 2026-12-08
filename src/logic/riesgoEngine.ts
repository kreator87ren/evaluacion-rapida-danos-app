/**
 * Motor de cálculo de riesgo — FUNVISIS FUN-001-2022.
 *
 * Módulo PURO (sin dependencias de React Native, SQLite, ni I/O) para que:
 *  1) Sea 100% testeable con Jest / ts-node.
 *  2) Pueda ejecutarse en tiempo real en cada cambio del formulario desde el
 *     store (src/store/useInspeccionStore.ts) sin efectos secundarios.
 *
 * Cada función implementa literalmente una regla de la planilla oficial.
 */

import {
  AspectoExternoKey,
  DanoModeradoPorTipo,
  DictamenFinal,
  EtiquetaColor,
  GrupoComponenteNoEstructural,
  Inspeccion,
  InspeccionExterna,
  NivelRiesgo,
  OtrosElementos,
  PorcentajesDanoModerado,
  ResultadosCalculados,
  RiesgoGlobal,
  TipoElementoEstructural,
} from '../types/inspeccion.js';

// ---------------------------------------------------------------------------
// Paso 2 — Riesgo Externo
// ---------------------------------------------------------------------------

const ASPECTOS_EXTERNOS_KEYS: AspectoExternoKey[] = [
  'colapsoEstructura',
  'peligroEdificiosAledanos',
  'peligroGeologico',
  'asentamientoEdificio',
  'inclinacionEdificio',
];

/**
 * A. Bajo  : todos los aspectos son 'a'.
 * B. Medio : al menos un aspecto es 'b' (>=1) y ninguno es 'c' (c=0).
 * C. Alto  : al menos un aspecto es 'c' (>=1).
 *
 * Devuelve null si aún no se han respondido todos los aspectos.
 */
export function calcularRiesgoExterno(externa: InspeccionExterna): RiesgoGlobal | null {
  const valores = ASPECTOS_EXTERNOS_KEYS.map((k) => externa[k]);
  if (valores.some((v) => v === null)) return null;

  const niveles = valores as NivelRiesgo[];
  const hayC = niveles.some((v) => v === 'c');
  const hayB = niveles.some((v) => v === 'b');

  if (hayC) return 'C';
  if (hayB) return 'B';
  return 'A';
}

// ---------------------------------------------------------------------------
// Paso 3 — Riesgo por daño severo/completo en el piso crítico
// ---------------------------------------------------------------------------

export function calcularTotalDanoSevero(
  conteo: Record<TipoElementoEstructural, number>
): number {
  return Object.values(conteo).reduce((acc, n) => acc + (n || 0), 0);
}

/**
 * N = 0  -> 'NO_HAY' (continúa la inspección, pasa al Paso 4)
 * N >= 1 -> 'ALTO'   (C. Alto -> corte crítico, Etiqueta Roja)
 */
export function calcularRiesgoSevero(
  conteo: Record<TipoElementoEstructural, number>
): { totalN: number; riesgo: 'NO_HAY' | 'ALTO' } {
  const totalN = calcularTotalDanoSevero(conteo);
  return { totalN, riesgo: totalN >= 1 ? 'ALTO' : 'NO_HAY' };
}

// ---------------------------------------------------------------------------
// Paso 4 — Riesgo por daño moderado
// ---------------------------------------------------------------------------

/**
 * Calcula el % de daño moderado para cada tipo de elemento:
 *   T = S + M
 *   % = (M / T) * 100   (si T > 0)
 * Si el usuario optó por estimación manual (elementos ocultos), se usa
 * directamente ese porcentaje.
 * Si T = 0 y no hay estimación manual, el tipo no participa (null) —
 * no se evaluó ese tipo de elemento en el piso crítico.
 */
export function calcularPorcentajesDanoModerado(
  danoModerado: DanoModeradoPorTipo
): PorcentajesDanoModerado {
  const porTipo: Record<TipoElementoEstructural, number | null> = {
    columna_union: null,
    muro_concreto: null,
    muro_mamposteria: null,
    viga_arriostramiento: null,
  };

  (Object.keys(danoModerado) as TipoElementoEstructural[]).forEach((tipo) => {
    const el = danoModerado[tipo];
    if (el.usaEstimacionManual) {
      porTipo[tipo] = el.estimacionManualPct !== null ? clamp(el.estimacionManualPct, 0, 100) : null;
      return;
    }
    const s = el.sinDanoMenor ?? 0;
    const m = el.danoModerado ?? 0;
    const t = s + m;
    porTipo[tipo] = t > 0 ? (m / t) * 100 : null;
  });

  const valoresValidos = Object.values(porTipo).filter((v): v is number => v !== null);
  const mayorPorcentaje = valoresValidos.length > 0 ? Math.max(...valoresValidos) : null;

  return { porTipo, mayorPorcentaje };
}

/**
 * A. Bajo  : mayor % < 10%
 * B. Medio : 10% <= mayor % <= 30%
 * C. Alto  : mayor % > 30%
 * Devuelve null si ningún tipo de elemento tiene un porcentaje calculable.
 */
export function calcularRiesgoDanoModerado(
  porcentajes: PorcentajesDanoModerado
): RiesgoGlobal | null {
  const { mayorPorcentaje } = porcentajes;
  if (mayorPorcentaje === null) return null;
  if (mayorPorcentaje > 30) return 'C';
  if (mayorPorcentaje >= 10) return 'B';
  return 'A';
}

// ---------------------------------------------------------------------------
// Paso 5 — Riesgo de componentes no estructurales / otros elementos
// ---------------------------------------------------------------------------

const GRUPOS_COMPONENTES_KEYS: GrupoComponenteNoEstructural[] = [
  'losas_balcones_techos',
  'paredes_escaleras_fachadas',
  'tanques_antenas_avisos',
  'gas_agua_electricidad',
  'ascensores_equipos_otros',
];

/**
 * A. Bajo  : todos 'a', O como máximo un componente es 'b' (b<=1) y c=0.
 * B. Medio : dos o más componentes son 'b' (b>=2) y c=0.
 * C. Alto  : al menos un componente es 'c' (c>=1).
 * Devuelve null si faltan respuestas.
 */
export function calcularRiesgoComponentes(otros: OtrosElementos): RiesgoGlobal | null {
  const valores = GRUPOS_COMPONENTES_KEYS.map((k) => otros[k]);
  if (valores.some((v) => v === null)) return null;

  const niveles = valores as NivelRiesgo[];
  const countC = niveles.filter((v) => v === 'c').length;
  const countB = niveles.filter((v) => v === 'b').length;

  if (countC >= 1) return 'C';
  if (countB >= 2) return 'B';
  // countB es 0 o 1 y countC es 0 -> Bajo
  return 'A';
}

/** true si el grupo "gas, agua, electricidad" está en 'c' (fuga de gas). */
export function requiereAlertaEvacuacionGas(otros: OtrosElementos): boolean {
  return otros.gas_agua_electricidad === 'c';
}

// ---------------------------------------------------------------------------
// Paso 6 — Dictamen final (peor escenario entre los puntos 2, 3/4, 5)
// ---------------------------------------------------------------------------

const ETIQUETA_POR_RIESGO: Record<RiesgoGlobal, EtiquetaColor> = {
  A: 'VERDE',
  B: 'AMARILLA',
  C: 'ROJA',
};

const ACCESO_POR_RIESGO: Record<RiesgoGlobal, DictamenFinal['accesoPermitido']> = {
  A: 'Permitido',
  B: 'Restringido',
  C: 'No Permitido',
};

export const MENSAJE_ETIQUETA: Record<EtiquetaColor, string> = {
  VERDE: 'HABITABLE - ACCESO PERMITIDO',
  AMARILLA: 'ATENCIÓN - USO RESTRINGIDO',
  ROJA: 'PELIGRO - NO ENTRE NI OCUPE',
};

/**
 * Combina los riesgos de los puntos 2 (externo), 3/4 (severo o moderado) y 5
 * (componentes) tomando siempre el peor escenario (orden C > B > A).
 * Los `null` (pasos no evaluados aún, o saltados por diseño) se ignoran.
 */
function peorRiesgo(riesgos: (RiesgoGlobal | null)[]): RiesgoGlobal | null {
  const validos = riesgos.filter((r): r is RiesgoGlobal => r !== null);
  if (validos.length === 0) return null;
  if (validos.includes('C')) return 'C';
  if (validos.includes('B')) return 'B';
  return 'A';
}

export function calcularDictamenFinal(
  riesgoExterno: RiesgoGlobal | null,
  riesgoEstructural: RiesgoGlobal | null, // severo ('C' si N>=1) o moderado, lo que aplique
  riesgoComponentes: RiesgoGlobal | null,
  descripcionAreasInseguras: string
): DictamenFinal {
  const riesgoFinal = peorRiesgo([riesgoExterno, riesgoEstructural, riesgoComponentes]);
  if (riesgoFinal === null) {
    return { riesgoFinal: null, etiqueta: null, accesoPermitido: null, descripcionAreasInseguras };
  }
  return {
    riesgoFinal,
    etiqueta: ETIQUETA_POR_RIESGO[riesgoFinal],
    accesoPermitido: ACCESO_POR_RIESGO[riesgoFinal],
    descripcionAreasInseguras,
  };
}

/** La descripción de áreas inseguras es obligatoria para Amarilla y Roja. */
export function requiereDescripcionAreasInseguras(etiqueta: EtiquetaColor | null): boolean {
  return etiqueta === 'AMARILLA' || etiqueta === 'ROJA';
}

// ---------------------------------------------------------------------------
// Orquestador: evalúa TODA la inspección y devuelve resultados + banderas de
// salto/corte crítico (early exit), para que el store sepa qué pasos mostrar.
// ---------------------------------------------------------------------------

export interface FlujoWizard {
  /** true si el Paso 2 arrojó Riesgo Externo C -> se omiten pasos 3,4,5 */
  exitoTempranoExterno: boolean;
  /** true si el Paso 3 arrojó N>=1 -> se omiten pasos 4 y 5 */
  exitoTempranoSevero: boolean;
  /** Paso 3 visible (siempre, salvo exitoTempranoExterno) */
  mostrarPaso3: boolean;
  /** Paso 4 visible solo si N=0 en paso 3 */
  mostrarPaso4: boolean;
  /** Paso 5 visible solo si no hubo corte crítico en 2 ni 3 */
  mostrarPaso5: boolean;
}

export function evaluarInspeccion(inspeccion: Inspeccion): {
  resultados: ResultadosCalculados;
  flujo: FlujoWizard;
} {
  const riesgoExterno = calcularRiesgoExterno(inspeccion.inspeccionExterna);
  const exitoTempranoExterno = riesgoExterno === 'C';

  const { totalN, riesgo: riesgoSeveroRaw } = calcularRiesgoSevero(
    inspeccion.pisoCritico.conteoDanoSevero
  );
  // riesgoSevero solo es significativo si llegamos a evaluarlo (no hubo exit en Paso 2)
  const riesgoSevero = exitoTempranoExterno ? null : riesgoSeveroRaw;
  const exitoTempranoSevero = !exitoTempranoExterno && riesgoSevero === 'ALTO';

  const porcentajesDanoModerado = calcularPorcentajesDanoModerado(inspeccion.danoModerado);
  const riesgoDanoModeradoRaw = calcularRiesgoDanoModerado(porcentajesDanoModerado);
  const riesgoDanoModerado =
    exitoTempranoExterno || exitoTempranoSevero ? null : riesgoDanoModeradoRaw;

  const riesgoComponentesRaw = calcularRiesgoComponentes(inspeccion.otrosElementos);
  const riesgoComponentes =
    exitoTempranoExterno || exitoTempranoSevero ? null : riesgoComponentesRaw;

  // Riesgo estructural a usar en el dictamen final: si hubo exit severo, es 'C'
  // directo (N>=1); si no, es el de daño moderado (puede ser null si no se
  // completó el paso 4).
  const riesgoEstructuralParaDictamen: RiesgoGlobal | null = exitoTempranoSevero
    ? 'C'
    : riesgoDanoModerado;

  const dictamen = calcularDictamenFinal(
    riesgoExterno,
    riesgoEstructuralParaDictamen,
    riesgoComponentes,
    inspeccion.dictamenFinal.descripcionAreasInseguras
  );

  const resultados: ResultadosCalculados = {
    riesgoExterno,
    exitoTempranoExterno,
    totalNDanoSevero: totalN,
    riesgoSevero: exitoTempranoExterno ? null : riesgoSeveroRaw,
    exitoTempranoSevero,
    porcentajesDanoModerado,
    riesgoDanoModerado,
    riesgoComponentes,
    dictamen,
  };

  const flujo: FlujoWizard = {
    exitoTempranoExterno,
    exitoTempranoSevero,
    mostrarPaso3: !exitoTempranoExterno,
    mostrarPaso4: !exitoTempranoExterno && riesgoSeveroRaw === 'NO_HAY',
    mostrarPaso5: !exitoTempranoExterno && !exitoTempranoSevero,
  };

  return { resultados, flujo };
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
