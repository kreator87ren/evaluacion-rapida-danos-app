/** Exportación a CSV (descarga directa en el navegador, sin backend). */
import { TIPOS_ELEMENTO_ESTRUCTURAL, ASPECTOS_EXTERNOS, GRUPOS_COMPONENTES, } from '../types/inspeccion.js';
function filaCsv(valores) {
    return valores
        .map((v) => {
        const s = v === null || v === undefined ? '' : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    })
        .join(',');
}
export function construirFilasCsv(i) {
    const r = i.resultados;
    const filas = [
        ['Campo', 'Valor'],
        ['Planilla Nº', i.encabezado.planillaNumero],
        ['Tipo de evento', i.encabezado.tipoEvento],
        ['Fecha del evento', i.encabezado.fechaEvento],
        ['Fecha de inspección', i.encabezado.fechaInspeccion],
        ['Hora inicio', i.encabezado.horaInicio],
        ['Hora fin', i.encabezado.horaFin ?? ''],
        ['Estado', i.informacionGeneral.localizacion.estado],
        ['Municipio', i.informacionGeneral.localizacion.municipio],
        ['Parroquia', i.informacionGeneral.localizacion.parroquia],
        ['Dirección', i.informacionGeneral.localizacion.direccion],
        ['Latitud', String(i.informacionGeneral.localizacion.latitud ?? '')],
        ['Longitud', String(i.informacionGeneral.localizacion.longitud ?? '')],
        ['Nombre de la edificación', i.informacionGeneral.datosGenerales.nombreONumero],
        ['Nº de pisos', String(i.informacionGeneral.datosGenerales.numeroPisos ?? '')],
        [
            'Año de construcción',
            i.informacionGeneral.datosGenerales.anioConstruccionNoSabe
                ? 'No se conoce'
                : `${i.informacionGeneral.datosGenerales.anioConstruccion ?? ''}${i.informacionGeneral.datosGenerales.anioConstruccionAproximado ? ' (aprox.)' : ''}`,
        ],
        ['Uso predominante', i.informacionGeneral.datosGenerales.usoPredominante],
        ['Apartamentos por piso', i.informacionGeneral.datosGenerales.numeroApartamentosPorPiso !== null ? String(i.informacionGeneral.datosGenerales.numeroApartamentosPorPiso) : ''],
        ['Material predominante', i.informacionGeneral.datosGenerales.materialPredominante],
        ['', ''],
        ['Inspección externa', 'Nivel'],
    ];
    ASPECTOS_EXTERNOS.forEach((a) => filas.push([a.label, i.inspeccionExterna[a.key] ?? '']));
    filas.push(['Riesgo Externo', r.riesgoExterno ?? '']);
    filas.push(['', '']);
    filas.push(['Piso crítico', i.pisoCritico.pisoCritico]);
    filas.push(['N (daño severo/completo)', String(r.totalNDanoSevero)]);
    TIPOS_ELEMENTO_ESTRUCTURAL.forEach((t) => filas.push([`Daño severo — ${t.label}`, String(i.pisoCritico.conteoDanoSevero[t.key])]));
    filas.push(['', '']);
    TIPOS_ELEMENTO_ESTRUCTURAL.forEach((t) => filas.push([`% Daño moderado — ${t.label}`, r.porcentajesDanoModerado.porTipo[t.key]?.toFixed(1) ?? '']));
    filas.push(['Riesgo Daño Moderado', r.riesgoDanoModerado ?? '']);
    filas.push(['', '']);
    GRUPOS_COMPONENTES.forEach((g) => filas.push([g.label, i.otrosElementos[g.key] ?? '']));
    filas.push(['Riesgo Componentes', r.riesgoComponentes ?? '']);
    filas.push(['', '']);
    filas.push(['Riesgo Final', r.dictamen.riesgoFinal ?? '']);
    filas.push(['Etiqueta', r.dictamen.etiqueta ?? '']);
    filas.push(['Acceso permitido', r.dictamen.accesoPermitido ?? '']);
    filas.push(['Descripción áreas inseguras', i.dictamenFinal.descripcionAreasInseguras]);
    filas.push(['Observaciones', i.accionesObservaciones.observaciones]);
    return filas;
}
export function descargarCsv(inspeccion) {
    const contenido = '﻿' + construirFilasCsv(inspeccion).map(filaCsv).join('\n');
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inspeccion.encabezado.planillaNumero}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
