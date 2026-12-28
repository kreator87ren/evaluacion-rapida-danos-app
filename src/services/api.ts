import type {
  ActualizarReportePayload,
  CrearReportePayload,
  EstadoReporte,
  Reporte,
  ResumenReportes,
  Severidad,
} from '../types/reporte.js';

export class ApiError extends Error {
  status: number;
  detalles?: string[];

  constructor(message: string, status: number, detalles?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detalles = detalles;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor API. Verifica tu conexión e intenta de nuevo.',
      0
    );
  }

  let data: any = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const msg = data?.error || `Error del servidor (HTTP ${res.status})`;
    throw new ApiError(msg, res.status, Array.isArray(data?.detalles) ? data.detalles : undefined);
  }

  return data as T;
}

export interface FiltrosReportes {
  severidad?: Severidad | '';
  estado?: EstadoReporte | '';
  q?: string;
}

export const reportesApi = {
  async listar(filtros: FiltrosReportes = {}): Promise<{ total: number; reportes: Reporte[] }> {
    const params = new URLSearchParams();
    if (filtros.severidad) params.set('severidad', filtros.severidad);
    if (filtros.estado) params.set('estado', filtros.estado);
    if (filtros.q?.trim()) params.set('q', filtros.q.trim());
    const qs = params.toString();
    return request<{ total: number; reportes: Reporte[] }>(`/api/reportes${qs ? `?${qs}` : ''}`);
  },

  async obtener(id: string): Promise<Reporte> {
    const data = await request<{ reporte: Reporte }>(`/api/reportes/${encodeURIComponent(id)}`);
    return data.reporte;
  },

  async crear(payload: CrearReportePayload): Promise<Reporte> {
    const data = await request<{ reporte: Reporte }>('/api/reportes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.reporte;
  },

  async actualizar(id: string, payload: ActualizarReportePayload): Promise<Reporte> {
    const data = await request<{ reporte: Reporte }>(`/api/reportes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.reporte;
  },

  async eliminar(id: string): Promise<{ eliminado: boolean; id: string }> {
    return request<{ eliminado: boolean; id: string }>(`/api/reportes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async resumen(): Promise<ResumenReportes> {
    return request<ResumenReportes>('/api/resumen');
  },
};
