import { crearInspeccionVacia } from '../types/inspeccion.js';
import {
  calcularRiesgoExterno,
  calcularRiesgoSevero,
  calcularPorcentajesDanoModerado,
  calcularRiesgoDanoModerado,
  calcularRiesgoComponentes,
  calcularDictamenFinal,
  evaluarInspeccion,
} from './riesgoEngine.js';

describe('Paso 2 — Riesgo Externo', () => {
  it('es A. Bajo cuando todos los aspectos son a', () => {
    const r = calcularRiesgoExterno({
      colapsoEstructura: 'a',
      peligroEdificiosAledanos: 'a',
      peligroGeologico: 'a',
      asentamientoEdificio: 'a',
      inclinacionEdificio: 'a',
    });
    expect(r).toBe('A');
  });

  it('es B. Medio cuando hay al menos un b y ningún c', () => {
    const r = calcularRiesgoExterno({
      colapsoEstructura: 'a',
      peligroEdificiosAledanos: 'b',
      peligroGeologico: 'a',
      asentamientoEdificio: 'a',
      inclinacionEdificio: 'a',
    });
    expect(r).toBe('B');
  });

  it('es C. Alto cuando hay al menos un c (aunque también haya b)', () => {
    const r = calcularRiesgoExterno({
      colapsoEstructura: 'c',
      peligroEdificiosAledanos: 'b',
      peligroGeologico: 'a',
      asentamientoEdificio: 'a',
      inclinacionEdificio: 'a',
    });
    expect(r).toBe('C');
  });

  it('devuelve null si falta algún aspecto', () => {
    const r = calcularRiesgoExterno({
      colapsoEstructura: 'a',
      peligroEdificiosAledanos: null,
      peligroGeologico: 'a',
      asentamientoEdificio: 'a',
      inclinacionEdificio: 'a',
    });
    expect(r).toBeNull();
  });
});

describe('Paso 3 — Riesgo por daño severo/completo', () => {
  it('N=0 -> NO_HAY', () => {
    const { totalN, riesgo } = calcularRiesgoSevero({
      columna_union: 0,
      muro_concreto: 0,
      muro_mamposteria: 0,
      viga_arriostramiento: 0,
    });
    expect(totalN).toBe(0);
    expect(riesgo).toBe('NO_HAY');
  });

  it('N>=1 -> ALTO', () => {
    const { totalN, riesgo } = calcularRiesgoSevero({
      columna_union: 1,
      muro_concreto: 0,
      muro_mamposteria: 0,
      viga_arriostramiento: 0,
    });
    expect(totalN).toBe(1);
    expect(riesgo).toBe('ALTO');
  });
});

describe('Paso 4 — Riesgo por daño moderado', () => {
  it('calcula % = M/T*100 por tipo y toma el mayor', () => {
    const porcentajes = calcularPorcentajesDanoModerado({
      columna_union: { sinDanoMenor: 8, danoModerado: 2, estimacionManualPct: null, usaEstimacionManual: false }, // 20%
      muro_concreto: { sinDanoMenor: 9, danoModerado: 1, estimacionManualPct: null, usaEstimacionManual: false }, // 10%
      muro_mamposteria: { sinDanoMenor: 0, danoModerado: 0, estimacionManualPct: null, usaEstimacionManual: false }, // T=0 -> null
      viga_arriostramiento: { sinDanoMenor: 7, danoModerado: 3, estimacionManualPct: null, usaEstimacionManual: false }, // 30%
    });
    expect(porcentajes.porTipo.columna_union).toBeCloseTo(20);
    expect(porcentajes.porTipo.muro_concreto).toBeCloseTo(10);
    expect(porcentajes.porTipo.muro_mamposteria).toBeNull();
    expect(porcentajes.mayorPorcentaje).toBeCloseTo(30);
  });

  it('clasifica A/B/C según el mayor porcentaje (<10, 10-30, >30)', () => {
    expect(calcularRiesgoDanoModerado({ porTipo: {} as any, mayorPorcentaje: 5 })).toBe('A');
    expect(calcularRiesgoDanoModerado({ porTipo: {} as any, mayorPorcentaje: 10 })).toBe('B');
    expect(calcularRiesgoDanoModerado({ porTipo: {} as any, mayorPorcentaje: 30 })).toBe('B');
    expect(calcularRiesgoDanoModerado({ porTipo: {} as any, mayorPorcentaje: 30.1 })).toBe('C');
    expect(calcularRiesgoDanoModerado({ porTipo: {} as any, mayorPorcentaje: null })).toBeNull();
  });

  it('usa la estimación manual cuando los elementos están ocultos', () => {
    const porcentajes = calcularPorcentajesDanoModerado({
      columna_union: { sinDanoMenor: null, danoModerado: null, estimacionManualPct: 45, usaEstimacionManual: true },
      muro_concreto: { sinDanoMenor: 0, danoModerado: 0, estimacionManualPct: null, usaEstimacionManual: false },
      muro_mamposteria: { sinDanoMenor: 0, danoModerado: 0, estimacionManualPct: null, usaEstimacionManual: false },
      viga_arriostramiento: { sinDanoMenor: 0, danoModerado: 0, estimacionManualPct: null, usaEstimacionManual: false },
    });
    expect(porcentajes.porTipo.columna_union).toBe(45);
    expect(porcentajes.mayorPorcentaje).toBe(45);
  });
});

describe('Paso 5 — Riesgo de componentes no estructurales', () => {
  it('A. Bajo: todos a', () => {
    const r = calcularRiesgoComponentes({
      losas_balcones_techos: 'a',
      paredes_escaleras_fachadas: 'a',
      tanques_antenas_avisos: 'a',
      gas_agua_electricidad: 'a',
      ascensores_equipos_otros: 'a',
    });
    expect(r).toBe('A');
  });

  it('A. Bajo: exactamente un b y cero c', () => {
    const r = calcularRiesgoComponentes({
      losas_balcones_techos: 'b',
      paredes_escaleras_fachadas: 'a',
      tanques_antenas_avisos: 'a',
      gas_agua_electricidad: 'a',
      ascensores_equipos_otros: 'a',
    });
    expect(r).toBe('A');
  });

  it('B. Medio: dos o mas b y cero c', () => {
    const r = calcularRiesgoComponentes({
      losas_balcones_techos: 'b',
      paredes_escaleras_fachadas: 'b',
      tanques_antenas_avisos: 'a',
      gas_agua_electricidad: 'a',
      ascensores_equipos_otros: 'a',
    });
    expect(r).toBe('B');
  });

  it('C. Alto: al menos un c', () => {
    const r = calcularRiesgoComponentes({
      losas_balcones_techos: 'a',
      paredes_escaleras_fachadas: 'a',
      tanques_antenas_avisos: 'a',
      gas_agua_electricidad: 'c',
      ascensores_equipos_otros: 'a',
    });
    expect(r).toBe('C');
  });
});

describe('Paso 6 — Dictamen final (peor escenario)', () => {
  it('ROJA si cualquiera de los puntos es C', () => {
    const d = calcularDictamenFinal('A', 'C', 'A', '');
    expect(d.etiqueta).toBe('ROJA');
    expect(d.accesoPermitido).toBe('No Permitido');
  });

  it('AMARILLA si ninguno es C pero alguno es B', () => {
    const d = calcularDictamenFinal('A', 'B', 'A', '');
    expect(d.etiqueta).toBe('AMARILLA');
  });

  it('VERDE si todos son A', () => {
    const d = calcularDictamenFinal('A', 'A', 'A', '');
    expect(d.etiqueta).toBe('VERDE');
  });
});

describe('Orquestador evaluarInspeccion — flujo e early exits', () => {
  it('corta en el Paso 2 (Riesgo Externo C) y preselecciona Roja', () => {
    const insp = crearInspeccionVacia('id-1', 'P-0001');
    insp.inspeccionExterna = {
      colapsoEstructura: 'c',
      peligroEdificiosAledanos: 'a',
      peligroGeologico: 'a',
      asentamientoEdificio: 'a',
      inclinacionEdificio: 'a',
    };
    const { resultados, flujo } = evaluarInspeccion(insp);
    expect(flujo.exitoTempranoExterno).toBe(true);
    expect(flujo.mostrarPaso3).toBe(false);
    expect(flujo.mostrarPaso4).toBe(false);
    expect(flujo.mostrarPaso5).toBe(false);
    expect(resultados.dictamen.etiqueta).toBe('ROJA');
  });

  it('corta en el Paso 3 (N>=1) y preselecciona Roja, omitiendo 4 y 5', () => {
    const insp = crearInspeccionVacia('id-2', 'P-0002');
    insp.inspeccionExterna = {
      colapsoEstructura: 'a',
      peligroEdificiosAledanos: 'a',
      peligroGeologico: 'a',
      asentamientoEdificio: 'a',
      inclinacionEdificio: 'a',
    };
    insp.pisoCritico.conteoDanoSevero = {
      columna_union: 1,
      muro_concreto: 0,
      muro_mamposteria: 0,
      viga_arriostramiento: 0,
    };
    const { resultados, flujo } = evaluarInspeccion(insp);
    expect(flujo.exitoTempranoExterno).toBe(false);
    expect(flujo.exitoTempranoSevero).toBe(true);
    expect(flujo.mostrarPaso4).toBe(false);
    expect(flujo.mostrarPaso5).toBe(false);
    expect(resultados.dictamen.etiqueta).toBe('ROJA');
  });

  it('flujo completo sin cortes termina en VERDE cuando todo es bajo', () => {
    const insp = crearInspeccionVacia('id-3', 'P-0003');
    insp.inspeccionExterna = {
      colapsoEstructura: 'a',
      peligroEdificiosAledanos: 'a',
      peligroGeologico: 'a',
      asentamientoEdificio: 'a',
      inclinacionEdificio: 'a',
    };
    insp.pisoCritico.conteoDanoSevero = {
      columna_union: 0,
      muro_concreto: 0,
      muro_mamposteria: 0,
      viga_arriostramiento: 0,
    };
    insp.danoModerado.columna_union = {
      sinDanoMenor: 10,
      danoModerado: 0,
      estimacionManualPct: null,
      usaEstimacionManual: false,
    };
    insp.otrosElementos = {
      losas_balcones_techos: 'a',
      paredes_escaleras_fachadas: 'a',
      tanques_antenas_avisos: 'a',
      gas_agua_electricidad: 'a',
      ascensores_equipos_otros: 'a',
    };
    const { resultados, flujo } = evaluarInspeccion(insp);
    expect(flujo.mostrarPaso4).toBe(true);
    expect(flujo.mostrarPaso5).toBe(true);
    expect(resultados.dictamen.etiqueta).toBe('VERDE');
  });
});
