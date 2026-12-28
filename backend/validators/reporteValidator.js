export const SEVERIDADES_VALIDAS = ['Leve', 'Moderado', 'Grave', 'Crítico'];
export const ESTADOS_VALIDOS = ['Pendiente', 'En revisión', 'Resuelto'];

export function validateCreateReporte(body) {
  const errors = [];

  if (!body || typeof body !== 'object') {
    return { valid: false, errors: ['El cuerpo de la petición debe ser un JSON válido.'] };
  }

  const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : '';
  const descripcion = typeof body.descripcion === 'string' ? body.descripcion.trim() : '';
  const tipo_dano = typeof body.tipo_dano === 'string' ? body.tipo_dano.trim() : '';
  const severidad = typeof body.severidad === 'string' ? body.severidad.trim() : '';
  const ubicacion = typeof body.ubicacion === 'string' ? body.ubicacion.trim() : '';
  const estado = body.estado !== undefined ? String(body.estado).trim() : 'Pendiente';

  if (!titulo || titulo.length < 3) {
    errors.push('El campo "titulo" es obligatorio (mínimo 3 caracteres).');
  }
  if (!descripcion || descripcion.length < 5) {
    errors.push('El campo "descripcion" es obligatorio (mínimo 5 caracteres).');
  }
  if (!tipo_dano) {
    errors.push('El campo "tipo_dano" es obligatorio.');
  }
  if (!SEVERIDADES_VALIDAS.includes(severidad)) {
    errors.push(`El campo "severidad" debe ser uno de: ${SEVERIDADES_VALIDAS.join(', ')}.`);
  }
  if (!ESTADOS_VALIDOS.includes(estado)) {
    errors.push(`El campo "estado" debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.`);
  }
  if (!ubicacion) {
    errors.push('El campo "ubicacion" es obligatorio.');
  }

  let latitud = null;
  if (body.latitud !== undefined && body.latitud !== null && body.latitud !== '') {
    const parsedLat = Number(body.latitud);
    if (Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      errors.push('El campo "latitud" debe ser un número válido entre -90 y 90.');
    } else {
      latitud = parsedLat;
    }
  }

  let longitud = null;
  if (body.longitud !== undefined && body.longitud !== null && body.longitud !== '') {
    const parsedLng = Number(body.longitud);
    if (Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      errors.push('El campo "longitud" debe ser un número válido entre -180 y 180.');
    } else {
      longitud = parsedLng;
    }
  }

  let foto = null;
  if (body.foto !== undefined && body.foto !== null && body.foto !== '') {
    if (typeof body.foto !== 'string') {
      errors.push('El campo "foto" debe ser una cadena (Data URL o URL).');
    } else {
      foto = body.foto;
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      titulo,
      descripcion,
      tipo_dano,
      severidad,
      estado,
      ubicacion,
      latitud,
      longitud,
      foto
    }
  };
}

export function validateUpdateReporte(body) {
  const errors = [];

  if (!body || typeof body !== 'object') {
    return { valid: false, errors: ['El cuerpo de la petición debe ser un JSON válido.'] };
  }

  const updates = {};

  if (body.titulo !== undefined) {
    const titulo = String(body.titulo).trim();
    if (titulo.length < 3) {
      errors.push('El campo "titulo" debe tener al menos 3 caracteres.');
    } else {
      updates.titulo = titulo;
    }
  }

  if (body.descripcion !== undefined) {
    const descripcion = String(body.descripcion).trim();
    if (descripcion.length < 5) {
      errors.push('El campo "descripcion" debe tener al menos 5 caracteres.');
    } else {
      updates.descripcion = descripcion;
    }
  }

  if (body.tipo_dano !== undefined) {
    const tipo_dano = String(body.tipo_dano).trim();
    if (!tipo_dano) {
      errors.push('El campo "tipo_dano" no puede estar vacío.');
    } else {
      updates.tipo_dano = tipo_dano;
    }
  }

  if (body.severidad !== undefined) {
    const severidad = String(body.severidad).trim();
    if (!SEVERIDADES_VALIDAS.includes(severidad)) {
      errors.push(`El campo "severidad" debe ser uno de: ${SEVERIDADES_VALIDAS.join(', ')}.`);
    } else {
      updates.severidad = severidad;
    }
  }

  if (body.estado !== undefined) {
    const estado = String(body.estado).trim();
    if (!ESTADOS_VALIDOS.includes(estado)) {
      errors.push(`El campo "estado" debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.`);
    } else {
      updates.estado = estado;
    }
  }

  if (body.ubicacion !== undefined) {
    const ubicacion = String(body.ubicacion).trim();
    if (!ubicacion) {
      errors.push('El campo "ubicacion" no puede estar vacío.');
    } else {
      updates.ubicacion = ubicacion;
    }
  }

  if (Object.keys(updates).length === 0 && errors.length === 0) {
    errors.push('Debe enviar al menos un campo para actualizar (estado, severidad, descripcion, etc.).');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data: updates };
}
