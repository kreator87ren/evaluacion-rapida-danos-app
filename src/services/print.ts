/**
 * "Generación de PDF" vía la función nativa de impresión del navegador.
 * No se usa ninguna librería de PDF: se construye el HTML de la planilla
 * (o de la etiqueta) dentro de `#print-area` (oculto en pantalla, visible
 * solo en el CSS de impresión — ver index.html) y se llama a
 * `window.print()`. Cualquier navegador moderno permite "Guardar como PDF"
 * desde ese diálogo, así que no se requiere red ni dependencias nativas, y
 * sigue funcionando sin conexión.
 */
import {
  AVISO_LEGAL,
  Inspeccion,
  TIPOS_ELEMENTO_ESTRUCTURAL,
  ASPECTOS_EXTERNOS,
  GRUPOS_COMPONENTES,
} from '../types/inspeccion.js';
import { MENSAJE_ETIQUETA } from '../logic/riesgoEngine.js';
import { COLORES_ETIQUETA } from '../logic/constants.js';
import { escapeHtml } from '../ui/helpers.js';

function obtenerAreaImpresion(): HTMLElement {
  let area = document.getElementById('print-area');
  if (!area) {
    area = document.createElement('div');
    area.id = 'print-area';
    document.body.appendChild(area);
  }
  return area;
}

function filaInspector(i: Inspeccion): string {
  return i.informacionGeneral.inspectores
    .map(
      (insp) => `
      <tr>
        <td>${escapeHtml(insp.nombreApellido)}</td>
        <td>${escapeHtml(insp.cedula)}</td>
        <td>${escapeHtml(insp.profesion)}</td>
        <td>${escapeHtml(insp.institucion)}</td>
        <td>${insp.firmaBase64 ? `<img src="${insp.firmaBase64}" style="height:32px" />` : '—'}</td>
      </tr>`
    )
    .join('');
}

function construirHtmlPlanilla(i: Inspeccion): string {
  const r = i.resultados;
  const colores = r.dictamen.etiqueta ? COLORES_ETIQUETA[r.dictamen.etiqueta] : { fondo: '#ccc', texto: '#000' };
  return `
  <div class="hoja">
    <h1>Planilla de Evaluación Rápida de Daños en Edificaciones</h1>
    <div class="sub">FUNVISIS — Informe Técnico FUN-001-2022 (v. 02-05-2022) · Planilla Nº ${escapeHtml(i.encabezado.planillaNumero)}</div>

    <h2>0. Encabezado</h2>
    <table>
      <tr><td><b>Tipo de evento</b></td><td>${escapeHtml(i.encabezado.tipoEvento)}</td>
          <td><b>Fecha del evento</b></td><td>${escapeHtml(i.encabezado.fechaEvento)}</td></tr>
      <tr><td><b>Fecha de inspección</b></td><td>${escapeHtml(i.encabezado.fechaInspeccion)}</td>
          <td><b>Hora inicio / fin</b></td><td>${escapeHtml(i.encabezado.horaInicio)} — ${escapeHtml(i.encabezado.horaFin)}</td></tr>
    </table>

    <h2>1. Información General</h2>
    <table><tr><th>Nombre</th><th>Cédula</th><th>Profesión</th><th>Institución</th><th>Firma</th></tr>${filaInspector(i)}</table>
    <table>
      <tr><td><b>Localización</b></td><td>${escapeHtml(i.informacionGeneral.localizacion.estado)}, ${escapeHtml(i.informacionGeneral.localizacion.municipio)}, ${escapeHtml(i.informacionGeneral.localizacion.parroquia)} — ${escapeHtml(i.informacionGeneral.localizacion.direccion)}</td></tr>
      <tr><td><b>Coordenadas</b></td><td>${i.informacionGeneral.localizacion.latitud ?? '—'}, ${i.informacionGeneral.localizacion.longitud ?? '—'}</td></tr>
      <tr><td><b>Edificación</b></td><td>${escapeHtml(i.informacionGeneral.datosGenerales.nombreONumero)}</td></tr>
      <tr><td><b>Año de construcción</b></td><td>${
        i.informacionGeneral.datosGenerales.anioConstruccionNoSabe
          ? 'No se conoce'
          : i.informacionGeneral.datosGenerales.anioConstruccion
          ? `${i.informacionGeneral.datosGenerales.anioConstruccion}${i.informacionGeneral.datosGenerales.anioConstruccionAproximado ? ' (aprox.)' : ''}`
          : '—'
      }</td></tr>
      <tr><td><b>Uso / Material</b></td><td>${escapeHtml(i.informacionGeneral.datosGenerales.usoPredominante)} / ${escapeHtml(i.informacionGeneral.datosGenerales.materialPredominante)}</td></tr>
      ${
        i.informacionGeneral.datosGenerales.usoPredominante === 'Residencial multifamiliar' && i.informacionGeneral.datosGenerales.numeroApartamentosPorPiso !== null
          ? `<tr><td><b>Apartamentos por piso</b></td><td>${i.informacionGeneral.datosGenerales.numeroApartamentosPorPiso}</td></tr>`
          : ''
      }
    </table>

    <h2>2. Inspección Externa — Riesgo: ${r.riesgoExterno ?? '—'}</h2>
    <table><tr><th>Aspecto</th><th>Nivel</th></tr>
      ${ASPECTOS_EXTERNOS.map((a) => `<tr><td>${a.label}</td><td>${(i.inspeccionExterna as any)[a.key] ?? '—'}</td></tr>`).join('')}
    </table>

    <h2>3. Piso Crítico — N (daño severo/completo) = ${r.totalNDanoSevero}</h2>
    <table><tr><th>Elemento</th><th>Daño Severo/Completo</th></tr>
      ${TIPOS_ELEMENTO_ESTRUCTURAL.map((t) => `<tr><td>${t.label}</td><td>${i.pisoCritico.conteoDanoSevero[t.key]}</td></tr>`).join('')}
    </table>

    <h2>4. Daño Moderado — Riesgo: ${r.riesgoDanoModerado ?? '—'} (mayor % = ${r.porcentajesDanoModerado.mayorPorcentaje?.toFixed(1) ?? '—'}%)</h2>
    <table><tr><th>Elemento</th><th>% Daño Moderado</th></tr>
      ${TIPOS_ELEMENTO_ESTRUCTURAL.map((t) => `<tr><td>${t.label}</td><td>${r.porcentajesDanoModerado.porTipo[t.key]?.toFixed(1) ?? '—'}%</td></tr>`).join('')}
    </table>

    <h2>5. Otros Elementos — Riesgo: ${r.riesgoComponentes ?? '—'}</h2>
    <table><tr><th>Grupo</th><th>Nivel</th></tr>
      ${GRUPOS_COMPONENTES.map((g) => `<tr><td>${g.label}</td><td>${(i.otrosElementos as any)[g.key] ?? '—'}</td></tr>`).join('')}
    </table>

    <h2>6. Dictamen Final</h2>
    <div class="etiqueta" style="background:${colores.fondo};color:${colores.texto}">
      <div class="color">ETIQUETA ${r.dictamen.etiqueta ?? '—'}</div>
      <div>${r.dictamen.etiqueta ? MENSAJE_ETIQUETA[r.dictamen.etiqueta] : ''}</div>
      <div>Acceso: ${r.dictamen.accesoPermitido ?? '—'}</div>
    </div>
    <p><b>Áreas inseguras / restricciones:</b> ${escapeHtml(r.dictamen.descripcionAreasInseguras) || '—'}</p>

    <h2>7. Acciones y Observaciones</h2>
    <p><b>Inspección detallada:</b> ${i.accionesObservaciones.inspeccionDetallada.join(', ') || '—'}</p>
    <p><b>Medidas de prevención:</b> ${i.accionesObservaciones.medidasPrevencion.join(', ') || '—'}</p>
    <p><b>Observaciones:</b> ${escapeHtml(i.accionesObservaciones.observaciones) || '—'}</p>
    ${i.accionesObservaciones.croquis.imagenBase64 ? `<p><b>Croquis:</b></p><img class="croquis" src="${i.accionesObservaciones.croquis.imagenBase64}" />` : ''}

    <div class="aviso"><b>NOTA IMPORTANTE:</b> ${AVISO_LEGAL}</div>
  </div>`;
}

export function imprimirPlanilla(inspeccion: Inspeccion): void {
  obtenerAreaImpresion().innerHTML = construirHtmlPlanilla(inspeccion);
  window.print();
}

export function imprimirEtiqueta(inspeccion: Inspeccion): void {
  const r = inspeccion.resultados;
  const colores = r.dictamen.etiqueta ? COLORES_ETIQUETA[r.dictamen.etiqueta] : { fondo: '#ccc', texto: '#000' };
  obtenerAreaImpresion().innerHTML = `
    <div class="hoja-etiqueta" style="background:${colores.fondo};color:${colores.texto}">
      <div style="font-size:16px;font-weight:700;opacity:.85">EVALUACIÓN RÁPIDA DE DAÑOS — FUNVISIS</div>
      <div style="font-size:40px;font-weight:900;margin-top:16px;letter-spacing:2px">ETIQUETA ${r.dictamen.etiqueta ?? '—'}</div>
      <div style="font-size:20px;font-weight:700;margin-top:14px">${r.dictamen.etiqueta ? MENSAJE_ETIQUETA[r.dictamen.etiqueta] : ''}</div>
      <div style="font-size:13px;margin-top:24px">Planilla ${escapeHtml(inspeccion.encabezado.planillaNumero)} · ${escapeHtml(inspeccion.informacionGeneral.datosGenerales.nombreONumero)}</div>
      <div style="font-size:11px;margin-top:4px">${escapeHtml(inspeccion.encabezado.fechaInspeccion)}</div>
    </div>`;
  window.print();
}
