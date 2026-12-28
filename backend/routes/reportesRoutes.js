import { db } from '../db/database.js';
import {
  SEVERIDADES_VALIDAS,
  ESTADOS_VALIDOS,
  validateCreateReporte,
  validateUpdateReporte
} from '../validators/reporteValidator.js';

export function getAllReportes(urlObj, sendJson) {
  const severidad = urlObj.searchParams.get('severidad');
  const estado = urlObj.searchParams.get('estado');

  if (severidad && !SEVERIDADES_VALIDAS.includes(severidad)) {
    return sendJson(400, {
      error: 'Parámetro inválido',
      detalle: `La severidad debe ser una de: ${SEVERIDADES_VALIDAS.join(', ')}`
    });
  }

  if (estado && !ESTADOS_VALIDOS.includes(estado)) {
    return sendJson(400, {
      error: 'Parámetro inválido',
      detalle: `El estado debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}`
    });
  }

  const conditions = [];
  const params = [];

  if (severidad) {
    conditions.push('severidad = ?');
    params.push(severidad);
  }
  if (estado) {
    conditions.push('estado = ?');
    params.push(estado);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const query = `
    SELECT * FROM reportes
    ${whereClause}
    ORDER BY datetime(fecha_creacion) DESC, id DESC
  `;

  const reportes = db.prepare(query).all(...params);
  return sendJson(200, {
    total: reportes.length,
    reportes
  });
}

export function getReporteById(idParam, sendJson) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return sendJson(400, { error: 'ID inválido', detalle: 'El ID debe ser un número entero positivo.' });
  }

  const reporte = db.prepare('SELECT * FROM reportes WHERE id = ?').get(id);
  if (!reporte) {
    return sendJson(404, { error: 'No encontrado', detalle: `No existe un reporte con ID ${id}.` });
  }

  return sendJson(200, reporte);
}

export function createReporte(body, sendJson) {
  const validation = validateCreateReporte(body);
  if (!validation.valid) {
    return sendJson(400, {
      error: 'Datos inválidos',
      detalles: validation.errors
    });
  }

  const now = new Date().toISOString();
  const payload = {
    ...validation.data,
    fecha_creacion: now,
    fecha_actualizacion: now
  };

  const result = db
    .prepare(`
      INSERT INTO reportes (
        titulo, descripcion, tipo_dano, severidad, estado,
        ubicacion, latitud, longitud, foto, fecha_creacion, fecha_actualizacion
      ) VALUES (
        @titulo, @descripcion, @tipo_dano, @severidad, @estado,
        @ubicacion, @latitud, @longitud, @foto, @fecha_creacion, @fecha_actualizacion
      )
    `)
    .run(payload);

  const created = db.prepare('SELECT * FROM reportes WHERE id = ?').get(result.lastInsertRowid);
  return sendJson(201, created);
}

export function updateReporte(idParam, body, sendJson) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return sendJson(400, { error: 'ID inválido', detalle: 'El ID debe ser un número entero positivo.' });
  }

  const existing = db.prepare('SELECT * FROM reportes WHERE id = ?').get(id);
  if (!existing) {
    return sendJson(404, { error: 'No encontrado', detalle: `No existe un reporte con ID ${id}.` });
  }

  const validation = validateUpdateReporte(body);
  if (!validation.valid) {
    return sendJson(400, {
      error: 'Datos inválidos',
      detalles: validation.errors
    });
  }

  const updates = validation.data;
  const setClauses = Object.keys(updates).map((key) => `${key} = @${key}`);
  setClauses.push('fecha_actualizacion = @fecha_actualizacion');

  db.prepare(`UPDATE reportes SET ${setClauses.join(', ')} WHERE id = @id`).run({
    ...updates,
    fecha_actualizacion: new Date().toISOString(),
    id
  });

  const updated = db.prepare('SELECT * FROM reportes WHERE id = ?').get(id);
  return sendJson(200, updated);
}

export function deleteReporte(idParam, sendJson) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return sendJson(400, { error: 'ID inválido', detalle: 'El ID debe ser un número entero positivo.' });
  }

  const existing = db.prepare('SELECT * FROM reportes WHERE id = ?').get(id);
  if (!existing) {
    return sendJson(404, { error: 'No encontrado', detalle: `No existe un reporte con ID ${id}.` });
  }

  db.prepare('DELETE FROM reportes WHERE id = ?').run(id);
  return sendJson(200, {
    mensaje: `Reporte #${id} eliminado correctamente.`,
    id
  });
}

export function getResumen(sendJson) {
  const totalRow = db.prepare('SELECT COUNT(*) AS total FROM reportes').get();
  const sevRows = db.prepare('SELECT severidad, COUNT(*) AS count FROM reportes GROUP BY severidad').all();
  const estRows = db.prepare('SELECT estado, COUNT(*) AS count FROM reportes GROUP BY estado').all();

  const porSeveridad = {
    Leve: 0,
    Moderado: 0,
    Grave: 0,
    'Crítico': 0
  };
  for (const row of sevRows) {
    if (row.severidad in porSeveridad) {
      porSeveridad[row.severidad] = row.count;
    }
  }

  const porEstado = {
    Pendiente: 0,
    'En revisión': 0,
    Resuelto: 0
  };
  for (const row of estRows) {
    if (row.estado in porEstado) {
      porEstado[row.estado] = row.count;
    }
  }

  return sendJson(200, {
    total: totalRow.total,
    porSeveridad,
    porEstado
  });
}
