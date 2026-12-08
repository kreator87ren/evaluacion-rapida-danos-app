/**
 * Modelo de datos completo de la Planilla de Evaluación Rápida de Daños en
 * Edificaciones — FUNVISIS, Informe Técnico FUN-001-2022 (v. 02-05-2022).
 *
 * Este archivo es la ÚNICA fuente de verdad para la forma de los datos.
 * La base de datos (src/db), el store (src/store) y las pantallas
 * (src/screens) se derivan de estos tipos.
 */

// ---------------------------------------------------------------------------
// Primitivas y enumeraciones
// ---------------------------------------------------------------------------

/** Nivel de riesgo puntual de un aspecto individual evaluado en campo. */
export type NivelRiesgo = 'a' | 'b' | 'c';

/** Clasificación de riesgo agregada (usada en todos los "semáforos"). */
export type RiesgoGlobal = 'A' | 'B' | 'C';

/** Color de la etiqueta oficial resultante del dictamen final. */
export type EtiquetaColor = 'VERDE' | 'AMARILLA' | 'ROJA';

export type TipoEvento =
  | 'Sismo'
  | 'Deslizamiento de tierra'
  | 'Asentamiento'
  | 'Inundación'
  | 'Explosión'
  | 'Otro';

export type UsoEdificacion =
  | 'Residencial unifamiliar'
  | 'Residencial multifamiliar'
  | 'Educativo'
  | 'Salud / Asistencial'
  | 'Gubernamental / Institucional'
  | 'Comercial'
  | 'Industrial'
  | 'Religioso / Cultural'
  | 'Otro';

export type MaterialEstructura =
  | 'Concreto armado'
  | 'Acero estructural'
  | 'Mampostería confinada'
  | 'Mampostería no confinada'
  | 'Madera'
  | 'Mixto'
  | 'Adobe / Tapia'
  | 'Otro';

export type AccesoElementos = 'Todos' | 'Casi todos' | 'Pocos' | 'Ninguno';

/** Tipos de elemento estructural evaluados en el piso crítico (pasos 3 y 4). */
export type TipoElementoEstructural =
  | 'columna_union'
  | 'muro_concreto'
  | 'muro_mamposteria'
  | 'viga_arriostramiento';

export const TIPOS_ELEMENTO_ESTRUCTURAL: {
  key: TipoElementoEstructural;
  label: string;
}[] = [
  { key: 'columna_union', label: 'Columna / Unión' },
  { key: 'muro_concreto', label: 'Muro (Concreto)' },
  { key: 'muro_mamposteria', label: 'Muro (Mampostería portante)' },
  { key: 'viga_arriostramiento', label: 'Viga / Arriostramiento' },
];

/** Grupos del Paso 5 (otros elementos estructurales y no estructurales). */
export type GrupoComponenteNoEstructural =
  | 'losas_balcones_techos'
  | 'paredes_escaleras_fachadas'
  | 'tanques_antenas_avisos'
  | 'gas_agua_electricidad'
  | 'ascensores_equipos_otros';

export const GRUPOS_COMPONENTES: {
  key: GrupoComponenteNoEstructural;
  label: string;
  opciones: Record<NivelRiesgo, string>;
  alertaC?: string;
}[] = [
  {
    key: 'losas_balcones_techos',
    label: 'Losas / balcones / techos',
    opciones: { a: 'Sin o poco daño', b: 'Grietas / deformación visible', c: 'Riesgo de colapso' },
  },
  {
    key: 'paredes_escaleras_fachadas',
    label: 'Paredes (de relleno) / escaleras / fachadas',
    opciones: { a: 'Sin o poco daño', b: 'Grietas / Separación', c: 'Riesgo de caída' },
  },
  {
    key: 'tanques_antenas_avisos',
    label: 'Tanques / antenas / avisos / similar',
    opciones: { a: 'Sin o poco daño', b: 'Deformación visible', c: 'Riesgo de caída' },
  },
  {
    key: 'gas_agua_electricidad',
    label: 'Gas, agua, electricidad',
    opciones: { a: 'Sin o poco daño', b: 'Separación y/o deformación', c: 'Fuga de gas' },
    alertaC: 'ALERTA: Evacuación inmediata y cierre de válvula de gas.',
  },
  {
    key: 'ascensores_equipos_otros',
    label: 'Ascensores, equipos, otros',
    opciones: { a: 'Sin o poco daño', b: 'Separación y/o deformación', c: 'Riesgo de caída' },
  },
];

export type TipoInspeccionDetallada = 'Estructura' | 'Geología o Geotecnia' | 'Instalaciones';

export type MedidaPrevencion =
  | 'Acordonar'
  | 'Cerrar calles'
  | 'Apuntalar'
  | 'Desconectar gas'
  | 'Desconectar electricidad'
  | 'Otra';

// ---------------------------------------------------------------------------
// Paso 0 — Encabezado de inspección
// ---------------------------------------------------------------------------

export interface Encabezado {
  planillaNumero: string; // autogenerado / editable
  tipoEvento: TipoEvento;
  tipoEventoOtro?: string;
  fechaEvento: string; // DD/MM/AAAA
  fechaInspeccion: string; // DD/MM/AAAA, default hoy
  horaInicio: string; // HH:MM AM/PM, auto al iniciar
  horaFin: string | null; // HH:MM AM/PM, auto al cerrar
}

// ---------------------------------------------------------------------------
// Paso 1 — Información general
// ---------------------------------------------------------------------------

export interface Inspector {
  id: string;
  nombreApellido: string;
  cedula: string;
  profesion: string;
  institucion: string;
  firmaBase64: string | null; // PNG base64 de react-native-signature-canvas
}

export interface Localizacion {
  estado: string;
  municipio: string;
  parroquia: string;
  direccion: string;
  latitud: number | null;
  longitud: number | null;
  precisionMetros?: number | null;
  obtenidoPorGps: boolean;
}

export interface DatosGeneralesEdificacion {
  nombreONumero: string;
  numeroPersonas: number | null;
  numeroPisos: number | null; // niveles sobre el terreno
  numeroSemisotanos: number | null;
  numeroSotanos: number | null;
  anioConstruccion: number | null;
  anioConstruccionNoSabe: boolean;
  anioConstruccionAproximado: boolean; // el año se conoce pero es estimado, no exacto
  usoPredominante: UsoEdificacion;
  usoPredominanteOtro?: string;
  numeroApartamentosPorPiso: number | null; // obligatorio solo si usoPredominante === 'Residencial multifamiliar'
  materialPredominante: MaterialEstructura;
  materialPredominanteOtro?: string;
}

export interface InformacionGeneral {
  inspectores: Inspector[];
  localizacion: Localizacion;
  datosGenerales: DatosGeneralesEdificacion;
}

// ---------------------------------------------------------------------------
// Paso 2 — Inspección externa (5 aspectos, a/b/c)
// ---------------------------------------------------------------------------

export type AspectoExternoKey =
  | 'colapsoEstructura'
  | 'peligroEdificiosAledanos'
  | 'peligroGeologico'
  | 'asentamientoEdificio'
  | 'inclinacionEdificio';

export interface InspeccionExterna {
  colapsoEstructura: NivelRiesgo | null;
  peligroEdificiosAledanos: NivelRiesgo | null;
  peligroGeologico: NivelRiesgo | null;
  asentamientoEdificio: NivelRiesgo | null;
  inclinacionEdificio: NivelRiesgo | null;
}

export const ASPECTOS_EXTERNOS: {
  key: AspectoExternoKey;
  label: string;
  opciones: Record<NivelRiesgo, string>;
}[] = [
  {
    key: 'colapsoEstructura',
    label: 'Colapso de la estructura',
    opciones: { a: 'No', b: 'No', c: 'Posible, Parcial o Total' },
  },
  {
    key: 'peligroEdificiosAledanos',
    label: 'Peligro por edificios aledaños',
    opciones: { a: 'No', b: 'Moderado', c: 'Elevado' },
  },
  {
    key: 'peligroGeologico',
    label: 'Peligro geológico o geotécnico',
    opciones: { a: 'No', b: 'Moderado', c: 'Elevado' },
  },
  {
    key: 'asentamientoEdificio',
    label: 'Asentamiento del edificio',
    opciones: { a: 'No', b: 'Hasta 20 cm', c: '> 20 cm' },
  },
  {
    key: 'inclinacionEdificio',
    label: 'Inclinación del edificio (plomada 60 cm)',
    opciones: { a: 'No', b: 'Hasta 2 cm / 60 cm', c: 'Mayor que 2 cm / 60 cm' },
  },
];

// ---------------------------------------------------------------------------
// Paso 3 — Piso crítico y elementos con daño severo/completo
// ---------------------------------------------------------------------------

export interface PisoCritico {
  pisosInspeccionados: string; // ej. "Todos", "PB a Piso 3"
  pisoCritico: string;
  accesoElementos: AccesoElementos | null;
  conteoDanoSevero: Record<TipoElementoEstructural, number>;
}

// ---------------------------------------------------------------------------
// Paso 4 — Elementos con daño moderado (solo si N=0 en paso 3)
// ---------------------------------------------------------------------------

export interface ElementoDanoModerado {
  /** Cantidad sin daño o con daño menor (S). */
  sinDanoMenor: number | null;
  /** Cantidad con daño moderado (M). */
  danoModerado: number | null;
  /** Estimación manual directa del % (si los elementos están ocultos). */
  estimacionManualPct: number | null;
  usaEstimacionManual: boolean;
}

export type DanoModeradoPorTipo = Record<TipoElementoEstructural, ElementoDanoModerado>;

// ---------------------------------------------------------------------------
// Paso 5 — Otros elementos estructurales y componentes no estructurales
// ---------------------------------------------------------------------------

export type OtrosElementos = Record<GrupoComponenteNoEstructural, NivelRiesgo | null>;

// ---------------------------------------------------------------------------
// Paso 6 — Dictamen final
// ---------------------------------------------------------------------------

export interface DictamenFinal {
  riesgoFinal: RiesgoGlobal | null;
  etiqueta: EtiquetaColor | null;
  accesoPermitido: 'Permitido' | 'Restringido' | 'No Permitido' | null;
  descripcionAreasInseguras: string;
}

// ---------------------------------------------------------------------------
// Paso 7 — Acciones recomendadas y observaciones
// ---------------------------------------------------------------------------

export interface Croquis {
  /** PNG base64 capturado del lienzo de dibujo. */
  imagenBase64: string | null;
}

export interface AccionesObservaciones {
  inspeccionDetallada: TipoInspeccionDetallada[];
  medidasPrevencion: MedidaPrevencion[];
  medidaPrevencionOtraTexto?: string;
  observaciones: string;
  croquis: Croquis;
}

export const AVISO_LEGAL =
  'NOTA IMPORTANTE: Pueden existir situaciones no previstas que se escapan al alcance de esta ' +
  'inspección. El responsable de la edificación y sus residentes deben solicitar hacer los ' +
  'estudios adicionales y reparaciones requeridas. Las condiciones de estabilidad de la ' +
  'edificación pueden cambiar y en dicho caso deberán pedir una nueva evaluación a las ' +
  'autoridades.';

// ---------------------------------------------------------------------------
// Fotografías (adjuntas a cualquier sección)
// ---------------------------------------------------------------------------

export type SeccionFoto =
  | 'fachada'
  | 'inspeccion_externa'
  | 'piso_critico'
  | 'dano_moderado'
  | 'otros_elementos'
  | 'observaciones';

export interface Fotografia {
  id: string;
  inspeccionId: string;
  seccion: SeccionFoto;
  uriLocal: string;
  latitud: number | null;
  longitud: number | null;
  timestamp: string; // ISO 8601
  descripcion?: string;
}

// ---------------------------------------------------------------------------
// Resultados calculados (derivados, no editables por el usuario)
// ---------------------------------------------------------------------------

export interface PorcentajesDanoModerado {
  porTipo: Record<TipoElementoEstructural, number | null>; // % o null si T=0 y sin estimación manual
  mayorPorcentaje: number | null;
}

export interface ResultadosCalculados {
  riesgoExterno: RiesgoGlobal | null;
  exitoTempranoExterno: boolean; // true si riesgoExterno === 'C'
  totalNDanoSevero: number;
  riesgoSevero: 'NO_HAY' | 'ALTO' | null;
  exitoTempranoSevero: boolean; // true si riesgoSevero === 'ALTO'
  porcentajesDanoModerado: PorcentajesDanoModerado;
  riesgoDanoModerado: RiesgoGlobal | null;
  riesgoComponentes: RiesgoGlobal | null;
  dictamen: DictamenFinal;
}

// ---------------------------------------------------------------------------
// Estado de sincronización
// ---------------------------------------------------------------------------

export type EstadoSync = 'borrador' | 'completa' | 'pendiente_sync' | 'sincronizada' | 'error_sync';

// ---------------------------------------------------------------------------
// Entidad raíz: Inspección completa
// ---------------------------------------------------------------------------

export interface Inspeccion {
  id: string;
  encabezado: Encabezado;
  informacionGeneral: InformacionGeneral;
  inspeccionExterna: InspeccionExterna;
  pisoCritico: PisoCritico;
  danoModerado: DanoModeradoPorTipo;
  otrosElementos: OtrosElementos;
  dictamenFinal: DictamenFinal;
  accionesObservaciones: AccionesObservaciones;
  fotos: Fotografia[];
  resultados: ResultadosCalculados;
  estadoSync: EstadoSync;
  pasoActual: number; // 0..7, para reanudar inspecciones en borrador
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Fábrica de una inspección vacía
// ---------------------------------------------------------------------------

export function crearElementoDanoModeradoVacio(): ElementoDanoModerado {
  return { sinDanoMenor: null, danoModerado: null, estimacionManualPct: null, usaEstimacionManual: false };
}

export function crearInspeccionVacia(id: string, planillaNumero: string): Inspeccion {
  const ahora = new Date().toISOString();
  const fechaHoy = new Date().toLocaleDateString('es-VE');
  return {
    id,
    encabezado: {
      planillaNumero,
      tipoEvento: 'Sismo',
      fechaEvento: fechaHoy,
      fechaInspeccion: fechaHoy,
      horaInicio: new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }),
      horaFin: null,
    },
    informacionGeneral: {
      inspectores: [],
      localizacion: {
        estado: '',
        municipio: '',
        parroquia: '',
        direccion: '',
        latitud: null,
        longitud: null,
        obtenidoPorGps: false,
      },
      datosGenerales: {
        nombreONumero: '',
        numeroPersonas: null,
        numeroPisos: null,
        numeroSemisotanos: null,
        numeroSotanos: null,
        anioConstruccion: null,
        anioConstruccionNoSabe: false,
        anioConstruccionAproximado: false,
        usoPredominante: 'Residencial unifamiliar',
        numeroApartamentosPorPiso: null,
        materialPredominante: 'Concreto armado',
      },
    },
    inspeccionExterna: {
      colapsoEstructura: null,
      peligroEdificiosAledanos: null,
      peligroGeologico: null,
      asentamientoEdificio: null,
      inclinacionEdificio: null,
    },
    pisoCritico: {
      pisosInspeccionados: '',
      pisoCritico: '',
      accesoElementos: null,
      conteoDanoSevero: {
        columna_union: 0,
        muro_concreto: 0,
        muro_mamposteria: 0,
        viga_arriostramiento: 0,
      },
    },
    danoModerado: {
      columna_union: crearElementoDanoModeradoVacio(),
      muro_concreto: crearElementoDanoModeradoVacio(),
      muro_mamposteria: crearElementoDanoModeradoVacio(),
      viga_arriostramiento: crearElementoDanoModeradoVacio(),
    },
    otrosElementos: {
      losas_balcones_techos: null,
      paredes_escaleras_fachadas: null,
      tanques_antenas_avisos: null,
      gas_agua_electricidad: null,
      ascensores_equipos_otros: null,
    },
    dictamenFinal: {
      riesgoFinal: null,
      etiqueta: null,
      accesoPermitido: null,
      descripcionAreasInseguras: '',
    },
    accionesObservaciones: {
      inspeccionDetallada: [],
      medidasPrevencion: [],
      observaciones: '',
      croquis: { imagenBase64: null },
    },
    fotos: [],
    resultados: {
      riesgoExterno: null,
      exitoTempranoExterno: false,
      totalNDanoSevero: 0,
      riesgoSevero: null,
      exitoTempranoSevero: false,
      porcentajesDanoModerado: {
        porTipo: {
          columna_union: null,
          muro_concreto: null,
          muro_mamposteria: null,
          viga_arriostramiento: null,
        },
        mayorPorcentaje: null,
      },
      riesgoDanoModerado: null,
      riesgoComponentes: null,
      dictamen: {
        riesgoFinal: null,
        etiqueta: null,
        accesoPermitido: null,
        descripcionAreasInseguras: '',
      },
    },
    estadoSync: 'borrador',
    pasoActual: 0,
    createdAt: ahora,
    updatedAt: ahora,
  };
}
