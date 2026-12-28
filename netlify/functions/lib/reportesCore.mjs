/**
 * Lógica compartida del dominio "Evaluación Rápida de Daños":
 * - Catálogos y validaciones estrictas
 * - Datos iniciales de prueba (mock data) realistas de inspección sísmica en campo
 * - Filtros y cálculo de resumen por severidad y estado
 * - Cabeceras CORS y respuestas HTTP estandarizadas
 *
 * Usado tanto por Netlify Functions (Netlify Blobs en producción) como por
 * el servidor local (_devserver.mjs con persistencia en data/reportes.json).
 */

export const SEVERIDADES = /** @type {const} */ ([
  'Leve',
  'Moderado',
  'Grave',
  'Crítico',
]);

export const ESTADOS = /** @type {const} */ ([
  'Pendiente',
  'En revisión',
  'Resuelto',
]);

export const TIPOS_DANO = /** @type {const} */ ([
  'Estructural (columnas/vigas)',
  'Mampostería / Paredes',
  'Techo / Losa',
  'Fachada / Desprendimiento',
  'Instalaciones (eléctrica/agua/gas)',
  'Suelo / Deslizamiento',
  'Otro',
]);

export const MAX_FOTO_CHARS = 1_800_000; // ~1.3 MB imagen en base64

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

/**
 * Datos de prueba iniciales (mock data) para probar filtros, detalle y resumen de inmediato.
 */
export function crearDatosMock() {
  const ahora = Date.now();
  const haceHoras = (h) => new Date(ahora - h * 3600 * 1000).toISOString();

  return [
    {
      id: 'rep-2026-001',
      titulo: 'Grieta diagonal en columna PB — Edif. Parque Central Torre Este',
      descripcion:
        'Se observa grieta diagonal por corte de aproximadamente 4 mm de abertura en columna C-4 de planta baja, con desprendimiento parcial del recubrimiento de concreto. Se recomienda acordonar el perímetro y evaluación estructural detallada.',
      tipoDano: 'Estructural (columnas/vigas)',
      severidad: 'Crítico',
      estado: 'Pendiente',
      ubicacion: 'Av. Lecuna, Parque Central, Caracas',
      latitud: 10.4994,
      longitud: -66.8998,
      precisionGps: 8,
      inspector: 'Ing. Mario Rendón',
      foto: null,
      fechaCreacion: haceHoras(2),
      fechaActualizacion: haceHoras(2),
    },
    {
      id: 'rep-2026-002',
      titulo: 'Desprendimiento de friso y bloque en fachada norte — Liceo Andrés Bello',
      descripcion:
        'Agrietamiento en X sobre muro de mampostería no confinada del segundo piso con caída de friso hacia el patio interior. Sin compromiso aparente de pórticos principales.',
      tipoDano: 'Mampostería / Paredes',
      severidad: 'Grave',
      estado: 'En revisión',
      ubicacion: 'Av. México, La Candelaria, Caracas',
      latitud: 10.5021,
      longitud: -66.9045,
      precisionGps: 12,
      inspector: 'Ing. Carla Mendoza',
      foto: null,
      fechaCreacion: haceHoras(7),
      fechaActualizacion: haceHoras(3),
    },
    {
      id: 'rep-2026-003',
      titulo: 'Fisuras en losa de entrepiso y filtración — Ambulatorio Chacao',
      descripcion:
        'Fisuras capilares menores a 1 mm paralelas a nervios en pasillo de consulta externa acompañadas de filtración tras ruptura de tubería secundaria de agua fría.',
      tipoDano: 'Techo / Losa',
      severidad: 'Moderado',
      estado: 'En revisión',
      ubicacion: 'Calle Urdaneta, Chacao, Miranda',
      latitud: 10.4958,
      longitud: -66.8536,
      precisionGps: 10,
      inspector: 'Ing. Luis Herrera',
      foto: null,
      fechaCreacion: haceHoras(18),
      fechaActualizacion: haceHoras(10),
    },
    {
      id: 'rep-2026-004',
      titulo: 'Luminarias sueltas y falso techo desplazado — Sede Administrativa',
      descripcion:
        'Desplazamiento de paneles de cielo raso en oficina 3B y dos luminarias colgando del cableado. Riesgo menor de caída sobre puestos de trabajo; personal reubicado temporalmente.',
      tipoDano: 'Instalaciones (eléctrica/agua/gas)',
      severidad: 'Leve',
      estado: 'Resuelto',
      ubicacion: 'El Llanito, Petare, Miranda',
      latitud: 10.4806,
      longitud: -66.8142,
      precisionGps: 15,
      inspector: 'T.S.U. Andrea Rojas',
      foto: null,
      fechaCreacion: haceHoras(36),
      fechaActualizacion: haceHoras(5),
    },
    {
      id: 'rep-2026-005',
      titulo: 'Asentamiento leve en acera de acceso — Residencias Los Palos Grandes',
      descripcion:
        'Hundimiento localizado de 3 cm en losa de acceso peatonal adyacente a muro perimetral. Edificación principal sin daños visibles.',
      tipoDano: 'Suelo / Deslizamiento',
      severidad: 'Moderado',
      estado: 'Pendiente',
      ubicacion: '4ta Av. Los Palos Grandes, Caracas',
      latitud: 10.4979,
      longitud: -66.8424,
      precisionGps: 9,
      inspector: 'Ing. Mario Rendón',
      foto: null,
      fechaCreacion: haceHoras(48),
      fechaActualizacion: haceHoras(48),
    },
  ];
}

/** Genera un identificador único legible para un nuevo reporte. */
export function generarIdReporte() {
  const anio = new Date().getFullYear();
  const sufijo = Math.random().toString(36).slice(2, 7).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `rep-${anio}-${ts}${sufijo}`;
}

function limpiarTexto(val, maxLen = 2000) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function parsearNumeroOpcional(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : NaN;
}

function validarFoto(foto) {
  if (foto === null || foto === undefined || foto === '') return { ok: true, value: null };
  if (typeof foto !== 'string') {
    return { ok: false, error: 'El campo "foto" debe ser una cadena en formato data URL (imagen).' };
  }
  if (!foto.startsWith('data:image/')) {
    return { ok: false, error: 'El formato de la foto no es válido (se espera data:image/...).' };
  }
  if (foto.length > MAX_FOTO_CHARS) {
    return { ok: false, error: 'La foto excede el tamaño máximo permitido (~1.3 MB).' };
  }
  return { ok: true, value: foto };
}

/**
 * Valida y construye un nuevo reporte para POST /api/reportes.
 */
export function validarNuevoReporte(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errores: ['El cuerpo de la petición debe ser un objeto JSON válido.'] };
  }

  const errores = [];
  const titulo = limpiarTexto(body.titulo, 160);
  const descripcion = limpiarTexto(body.descripcion, 3000);
  const tipoDano = limpiarTexto(body.tipoDano, 100);
  const severidad = limpiarTexto(body.severidad, 30);
  const estado = body.estado ? limpiarTexto(body.estado, 30) : 'Pendiente';
  const ubicacion = limpiarTexto(body.ubicacion, 250);
  const inspector = limpiarTexto(body.inspector, 120);

  if (titulo.length < 3) errores.push('El campo "titulo" es obligatorio (mínimo 3 caracteres).');
  if (descripcion.length < 5) errores.push('El campo "descripcion" es obligatorio (mínimo 5 caracteres).');
  if (!tipoDano) errores.push('El campo "tipoDano" es obligatorio.');
  if (!SEVERIDADES.includes(severidad)) {
    errores.push(`El campo "severidad" debe ser uno de: ${SEVERIDADES.join(', ')}.`);
  }
  if (!ESTADOS.includes(estado)) {
    errores.push(`El campo "estado" debe ser uno de: ${ESTADOS.join(', ')}.`);
  }

  const latitud = parsearNumeroOpcional(body.latitud);
  const longitud = parsearNumeroOpcional(body.longitud);
  const precisionGps = parsearNumeroOpcional(body.precisionGps);

  if (Number.isNaN(latitud) || (latitud !== null && (latitud < -90 || latitud > 90))) {
    errores.push('La latitud debe ser un número entre -90 y 90.');
  }
  if (Number.isNaN(longitud) || (longitud !== null && (longitud < -180 || longitud > 180))) {
    errores.push('La longitud debe ser un número entre -180 y 180.');
  }
  if (Number.isNaN(precisionGps) || (precisionGps !== null && precisionGps < 0)) {
    errores.push('La precisión GPS debe ser un número positivo.');
  }

  const resFoto = validarFoto(body.foto);
  if (!resFoto.ok) errores.push(resFoto.error);

  if (errores.length > 0) {
    return { ok: false, errores };
  }

  const ahora = new Date().toISOString();
  const reporte = {
    id: generarIdReporte(),
    titulo,
    descripcion,
    tipoDano,
    severidad,
    estado,
    ubicacion: ubicacion || 'Ubicación sin especificar',
    latitud,
    longitud,
    precisionGps,
    inspector: inspector || 'Inspector en campo',
    foto: resFoto.value,
    fechaCreacion: ahora,
    fechaActualizacion: ahora,
  };

  return { ok: true, reporte };
}

/**
 * Valida y aplica cambios parciales/totales para PUT /api/reportes/:id.
 */
export function validarActualizacionReporte(actual, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errores: ['El cuerpo de la petición debe ser un objeto JSON válido.'] };
  }

  const errores = [];
  const actualizado = { ...actual };
  let huboCambios = false;

  if (body.titulo !== undefined) {
    const titulo = limpiarTexto(body.titulo, 160);
    if (titulo.length < 3) errores.push('El campo "titulo" debe tener al menos 3 caracteres.');
    else {
      actualizado.titulo = titulo;
      huboCambios = true;
    }
  }

  if (body.descripcion !== undefined) {
    const descripcion = limpiarTexto(body.descripcion, 3000);
    if (descripcion.length < 5) errores.push('El campo "descripcion" debe tener al menos 5 caracteres.');
    else {
      actualizado.descripcion = descripcion;
      huboCambios = true;
    }
  }

  if (body.tipoDano !== undefined) {
    const tipoDano = limpiarTexto(body.tipoDano, 100);
    if (!tipoDano) errores.push('El campo "tipoDano" no puede estar vacío.');
    else {
      actualizado.tipoDano = tipoDano;
      huboCambios = true;
    }
  }

  if (body.severidad !== undefined) {
    const severidad = limpiarTexto(body.severidad, 30);
    if (!SEVERIDADES.includes(severidad)) {
      errores.push(`El campo "severidad" debe ser uno de: ${SEVERIDADES.join(', ')}.`);
    } else {
      actualizado.severidad = severidad;
      huboCambios = true;
    }
  }

  if (body.estado !== undefined) {
    const estado = limpiarTexto(body.estado, 30);
    if (!ESTADOS.includes(estado)) {
      errores.push(`El campo "estado" debe ser uno de: ${ESTADOS.join(', ')}.`);
    } else {
      actualizado.estado = estado;
      huboCambios = true;
    }
  }

  if (body.ubicacion !== undefined) {
    actualizado.ubicacion = limpiarTexto(body.ubicacion, 250) || 'Ubicación sin especificar';
    huboCambios = true;
  }

  if (body.inspector !== undefined) {
    actualizado.inspector = limpiarTexto(body.inspector, 120) || 'Inspector en campo';
    huboCambios = true;
  }

  if (body.latitud !== undefined) {
    const latitud = parsearNumeroOpcional(body.latitud);
    if (Number.isNaN(latitud) || (latitud !== null && (latitud < -90 || latitud > 90))) {
      errores.push('La latitud debe ser un número entre -90 y 90.');
    } else {
      actualizado.latitud = latitud;
      huboCambios = true;
    }
  }

  if (body.longitud !== undefined) {
    const longitud = parsearNumeroOpcional(body.longitud);
    if (Number.isNaN(longitud) || (longitud !== null && (longitud < -180 || longitud > 180))) {
      errores.push('La longitud debe ser un número entre -180 y 180.');
    } else {
      actualizado.longitud = longitud;
      huboCambios = true;
    }
  }

  if (body.precisionGps !== undefined) {
    const precisionGps = parsearNumeroOpcional(body.precisionGps);
    if (Number.isNaN(precisionGps) || (precisionGps !== null && precisionGps < 0)) {
      errores.push('La precisión GPS debe ser un número positivo.');
    } else {
      actualizado.precisionGps = precisionGps;
      huboCambios = true;
    }
  }

  if (body.foto !== undefined) {
    const resFoto = validarFoto(body.foto);
    if (!resFoto.ok) errores.push(resFoto.error);
    else {
      actualizado.foto = resFoto.value;
      huboCambios = true;
    }
  }

  if (!huboCambios && errores.length === 0) {
    errores.push('Debes enviar al menos un campo válido para actualizar.');
  }

  if (errores.length > 0) {
    return { ok: false, errores };
  }

  actualizado.fechaActualizacion = new Date().toISOString();
  return { ok: true, reporte: actualizado };
}

/**
 * Filtra y ordena (más recientes primero) el listado de reportes.
 */
export function filtrarReportes(reportes, { severidad, estado, q } = {}) {
  const sevFiltro = severidad ? String(severidad).trim() : '';
  const estFiltro = estado ? String(estado).trim() : '';
  const qFiltro = q ? String(q).trim().toLowerCase() : '';

  if (sevFiltro && !SEVERIDADES.includes(sevFiltro)) {
    return {
      ok: false,
      error: `Filtro "severidad" inválido. Valores permitidos: ${SEVERIDADES.join(', ')}.`,
    };
  }
  if (estFiltro && !ESTADOS.includes(estFiltro)) {
    return {
      ok: false,
      error: `Filtro "estado" inválido. Valores permitidos: ${ESTADOS.join(', ')}.`,
    };
  }

  const filtrados = reportes
    .filter((r) => {
      if (sevFiltro && r.severidad !== sevFiltro) return false;
      if (estFiltro && r.estado !== estFiltro) return false;
      if (qFiltro) {
        const texto = `${r.titulo} ${r.descripcion} ${r.ubicacion} ${r.tipoDano} ${r.inspector || ''}`.toLowerCase();
        if (!texto.includes(qFiltro)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime());

  return { ok: true, reportes: filtrados };
}

/**
 * Calcula las tarjetas de resumen para GET /api/resumen.
 */
export function calcularResumen(reportes) {
  const porSeveridad = {
    Leve: 0,
    Moderado: 0,
    Grave: 0,
    Crítico: 0,
  };
  const porEstado = {
    Pendiente: 0,
    'En revisión': 0,
    Resuelto: 0,
  };

  for (const r of reportes) {
    if (r.severidad in porSeveridad) porSeveridad[r.severidad] += 1;
    if (r.estado in porEstado) porEstado[r.estado] += 1;
  }

  return {
    total: reportes.length,
    porSeveridad,
    porEstado,
    actualizadoEn: new Date().toISOString(),
  };
}
