/**
 * Modelo de datos completo de la Planilla de Evaluación Rápida de Daños en
 * Edificaciones — FUNVISIS, Informe Técnico FUN-001-2022 (v. 02-05-2022).
 *
 * Este archivo es la ÚNICA fuente de verdad para la forma de los datos.
 * La base de datos (src/db), el store (src/store) y las pantallas
 * (src/screens) se derivan de estos tipos.
 */
export const TIPOS_ELEMENTO_ESTRUCTURAL = [
    { key: 'columna_union', label: 'Columna / Unión' },
    { key: 'muro_concreto', label: 'Muro (Concreto)' },
    { key: 'muro_mamposteria', label: 'Muro (Mampostería portante)' },
    { key: 'viga_arriostramiento', label: 'Viga / Arriostramiento' },
];
export const GRUPOS_COMPONENTES = [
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
export const ASPECTOS_EXTERNOS = [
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
export const AVISO_LEGAL = 'NOTA IMPORTANTE: Pueden existir situaciones no previstas que se escapan al alcance de esta ' +
    'inspección. El responsable de la edificación y sus residentes deben solicitar hacer los ' +
    'estudios adicionales y reparaciones requeridas. Las condiciones de estabilidad de la ' +
    'edificación pueden cambiar y en dicho caso deberán pedir una nueva evaluación a las ' +
    'autoridades.';
// ---------------------------------------------------------------------------
// Fábrica de una inspección vacía
// ---------------------------------------------------------------------------
export function crearElementoDanoModeradoVacio() {
    return { sinDanoMenor: null, danoModerado: null, estimacionManualPct: null, usaEstimacionManual: false };
}
export function crearInspeccionVacia(id, planillaNumero) {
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
