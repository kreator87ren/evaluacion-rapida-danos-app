const API_BASE_URL = window.API_BASE_URL || 'http://localhost:3001/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  };

  const response = await fetch(url, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      (Array.isArray(data.detalles) && data.detalles.join(' ')) ||
      data.detalle ||
      data.error ||
      `Error HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  checkHealth() {
    return request('/health');
  },

  getResumen() {
    return request('/resumen');
  },

  getReportes({ severidad = '', estado = '' } = {}) {
    const params = new URLSearchParams();
    if (severidad) params.set('severidad', severidad);
    if (estado) params.set('estado', estado);
    const qs = params.toString();
    return request(`/reportes${qs ? `?${qs}` : ''}`);
  },

  getReporteById(id) {
    return request(`/reportes/${id}`);
  },

  createReporte(payload) {
    return request('/reportes', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateReporte(id, payload) {
    return request(`/reportes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  deleteReporte(id) {
    return request(`/reportes/${id}`, {
      method: 'DELETE'
    });
  }
};
