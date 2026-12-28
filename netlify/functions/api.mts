import type { Config, Context } from '@netlify/functions';
import { getDeployStore, getStore } from '@netlify/blobs';
import {
  CORS_HEADERS,
  calcularResumen,
  crearDatosMock,
  filtrarReportes,
  validarActualizacionReporte,
  validarNuevoReporte,
} from './lib/reportesCore.mjs';

const STORE_NAME = 'reportes-danos-v1';
const PREFIX_REPORTE = 'reportes/';
const KEY_SEEDED = 'meta/seeded';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS,
  });
}

function getReportesStore(context: Context) {
  const deployContext = context.deploy?.context || 'production';
  // Aisla Deploy Previews/ramas de pruebas de los datos reales de producción.
  if (deployContext === 'production') {
    return getStore({ name: STORE_NAME, consistency: 'strong' });
  }
  return getDeployStore({ name: STORE_NAME, consistency: 'strong' });
}

async function asegurarMockInicial(store: ReturnType<typeof getStore>): Promise<void> {
  const yaInicializado = await store.get(KEY_SEEDED);
  if (yaInicializado !== null) return;

  const { modified } = await store.set(KEY_SEEDED, new Date().toISOString(), {
    onlyIfNew: true,
  });
  if (!modified) return;

  const mocks = crearDatosMock();
  await Promise.all(
    mocks.map((rep) => store.setJSON(`${PREFIX_REPORTE}${rep.id}`, rep))
  );
}

async function listarTodos(store: ReturnType<typeof getStore>): Promise<any[]> {
  await asegurarMockInicial(store);
  const { blobs } = await store.list({ prefix: PREFIX_REPORTE });
  if (blobs.length === 0) return [];

  const registros = await Promise.all(
    blobs.map((b) => store.get(b.key, { type: 'json' }))
  );
  return registros.filter((r) => r !== null);
}

async function leerJsonBody(req: Request): Promise<{ ok: true; data: any } | { ok: false; error: string }> {
  try {
    const texto = await req.text();
    if (!texto.trim()) {
      return { ok: false, error: 'El cuerpo de la petición está vacío.' };
    }
    return { ok: true, data: JSON.parse(texto) };
  } catch {
    return { ok: false, error: 'El cuerpo enviado no es un JSON válido.' };
  }
}

export default async function handler(req: Request, context: Context): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const pathname = url.pathname.replace(/\/+$/, '');
    const store = getReportesStore(context);

    // GET /api/resumen
    if (pathname === '/api/resumen') {
      if (req.method !== 'GET') {
        return json({ error: 'Método no permitido. Usa GET en /api/resumen.' }, 405);
      }
      const todos = await listarTodos(store);
      return json(calcularResumen(todos), 200);
    }

    // GET /api/reportes  |  POST /api/reportes
    if (pathname === '/api/reportes') {
      if (req.method === 'GET') {
        const todos = await listarTodos(store);
        const res = filtrarReportes(todos, {
          severidad: url.searchParams.get('severidad') || undefined,
          estado: url.searchParams.get('estado') || undefined,
          q: url.searchParams.get('q') || undefined,
        });
        if (!res.ok) {
          return json({ error: res.error }, 400);
        }
        return json({ total: res.reportes.length, reportes: res.reportes }, 200);
      }

      if (req.method === 'POST') {
        const parsed = await leerJsonBody(req);
        if (!parsed.ok) return json({ error: 'error' in parsed ? parsed.error : 'JSON inválido.' }, 400);

        const validacion = validarNuevoReporte(parsed.data);
        if (!validacion.ok || !validacion.reporte) {
          return json(
            { error: 'Datos inválidos para crear el reporte.', detalles: validacion.errores },
            400
          );
        }

        await asegurarMockInicial(store);
        await store.setJSON(`${PREFIX_REPORTE}${validacion.reporte.id}`, validacion.reporte);
        return json({ reporte: validacion.reporte }, 201);
      }

      return json({ error: 'Método no permitido en /api/reportes.' }, 405);
    }

    // GET / PUT / DELETE /api/reportes/:id
    const matchId = pathname.match(/^\/api\/reportes\/([^/]+)$/);
    if (matchId) {
      const id = decodeURIComponent(matchId[1]);
      if (!/^[a-zA-Z0-9_-]{3,80}$/.test(id)) {
        return json({ error: 'Identificador de reporte inválido.' }, 400);
      }

      await asegurarMockInicial(store);
      const key = `${PREFIX_REPORTE}${id}`;
      const existente = await store.get(key, { type: 'json' });

      if (req.method === 'GET') {
        if (!existente) return json({ error: `Reporte "${id}" no encontrado.` }, 404);
        return json({ reporte: existente }, 200);
      }

      if (req.method === 'PUT') {
        if (!existente) return json({ error: `Reporte "${id}" no encontrado.` }, 404);

        const parsed = await leerJsonBody(req);
        if (!parsed.ok) return json({ error: 'error' in parsed ? parsed.error : 'JSON inválido.' }, 400);

        const validacion = validarActualizacionReporte(existente, parsed.data);
        if (!validacion.ok || !validacion.reporte) {
          return json(
            { error: 'Datos inválidos para actualizar el reporte.', detalles: validacion.errores },
            400
          );
        }

        await store.setJSON(key, validacion.reporte);
        return json({ reporte: validacion.reporte }, 200);
      }

      if (req.method === 'DELETE') {
        if (!existente) return json({ error: `Reporte "${id}" no encontrado.` }, 404);
        await store.delete(key);
        return json({ eliminado: true, id }, 200);
      }

      return json({ error: 'Método no permitido en /api/reportes/:id.' }, 405);
    }

    return json({ error: `Ruta de API no encontrada: ${pathname}` }, 404);
  } catch (err) {
    console.error('Error en API /api:', err);
    return json(
      {
        error: 'Error interno del servidor al procesar la solicitud.',
        detalle: err instanceof Error ? err.message : 'Error desconocido',
      },
      500
    );
  }
}

export const config: Config = {
  path: ['/api/reportes', '/api/reportes/:id', '/api/resumen'],
};
