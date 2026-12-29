import type { Config, Context } from '@netlify/functions';
import { getDeployStore, getStore } from '@netlify/blobs';
import { getUser, type User } from '@netlify/identity';

const STORE_NAME = 'funvisis-inspecciones-v1';
const PREFIX_INDEX = 'index/';
const PREFIX_FULL = 'full/';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

interface MetadatosNube {
  subidoPorId: string;
  subidoPorEmail: string;
  subidoPorNombre: string;
  sincronizadoEn: string;
}

interface ResumenInspeccionNube {
  id: string;
  planillaNumero: string;
  nombreEdificacion: string;
  tipoEvento: string;
  fechaInspeccion: string;
  estadoGeo: string;
  municipio: string;
  parroquia: string;
  direccion: string;
  latitud: number | null;
  longitud: number | null;
  etiqueta: 'VERDE' | 'AMARILLA' | 'ROJA' | null;
  riesgoFinal: 'A' | 'B' | 'C' | null;
  numFotos: number;
  inspectoresPlanilla: string[];
  subidoPorId: string;
  subidoPorEmail: string;
  subidoPorNombre: string;
  sincronizadoEn: string;
  updatedAt: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS,
  });
}

function obtenerStore(context: Context) {
  const deployContext = context.deploy?.context || 'production';
  if (deployContext === 'production') {
    return getStore({ name: STORE_NAME, consistency: 'strong' });
  }
  return getDeployStore({ name: STORE_NAME, consistency: 'strong' });
}

function nombreDeUsuario(user: User): string {
  const fullName =
    (typeof user.userMetadata?.full_name === 'string' && user.userMetadata.full_name.trim()) ||
    (typeof user.name === 'string' && user.name.trim()) ||
    '';
  if (fullName) return fullName;
  return user.email ? user.email.split('@')[0] : 'Inspector';
}

function construirResumen(inspeccion: any, meta: MetadatosNube): ResumenInspeccionNube {
  const enc = inspeccion?.encabezado ?? {};
  const info = inspeccion?.informacionGeneral ?? {};
  const loc = info?.localizacion ?? {};
  const datos = info?.datosGenerales ?? {};
  const dict = inspeccion?.resultados?.dictamen ?? inspeccion?.dictamenFinal ?? {};
  const inspectores = Array.isArray(info?.inspectores)
    ? info.inspectores
        .map((i: any) => (typeof i?.nombreApellido === 'string' ? i.nombreApellido.trim() : ''))
        .filter(Boolean)
    : [];

  const etiqueta =
    dict?.etiqueta === 'VERDE' || dict?.etiqueta === 'AMARILLA' || dict?.etiqueta === 'ROJA'
      ? dict.etiqueta
      : null;
  const riesgoFinal =
    dict?.riesgoFinal === 'A' || dict?.riesgoFinal === 'B' || dict?.riesgoFinal === 'C'
      ? dict.riesgoFinal
      : null;

  return {
    id: String(inspeccion.id),
    planillaNumero: String(enc.planillaNumero || 'Sin Nº'),
    nombreEdificacion: String(datos.nombreONumero || '(Sin nombre)'),
    tipoEvento: String(enc.tipoEvento || 'Sismo'),
    fechaInspeccion: String(enc.fechaInspeccion || ''),
    estadoGeo: String(loc.estado || ''),
    municipio: String(loc.municipio || ''),
    parroquia: String(loc.parroquia || ''),
    direccion: String(loc.direccion || ''),
    latitud: typeof loc.latitud === 'number' ? loc.latitud : null,
    longitud: typeof loc.longitud === 'number' ? loc.longitud : null,
    etiqueta,
    riesgoFinal,
    numFotos: Array.isArray(inspeccion?.fotos) ? inspeccion.fotos.length : 0,
    inspectoresPlanilla: inspectores,
    subidoPorId: meta.subidoPorId,
    subidoPorEmail: meta.subidoPorEmail,
    subidoPorNombre: meta.subidoPorNombre,
    sincronizadoEn: meta.sincronizadoEn,
    updatedAt: String(inspeccion.updatedAt || meta.sincronizadoEn),
  };
}

function validarInspeccionBasica(body: any): { ok: true; inspeccion: any } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'El cuerpo debe ser un objeto JSON con la inspección FUN-001-2022.' };
  }
  const insp = body.inspeccion && typeof body.inspeccion === 'object' ? body.inspeccion : body;
  if (typeof insp.id !== 'string' || !/^[a-zA-Z0-9_-]{4,100}$/.test(insp.id)) {
    return { ok: false, error: 'La inspección debe incluir un campo "id" válido.' };
  }
  if (!insp.encabezado || typeof insp.encabezado !== 'object') {
    return { ok: false, error: 'Falta la sección "encabezado" de la planilla FUN-001-2022.' };
  }
  if (!insp.informacionGeneral || typeof insp.informacionGeneral !== 'object') {
    return { ok: false, error: 'Falta la sección "informacionGeneral" de la planilla.' };
  }
  return { ok: true, inspeccion: insp };
}

async function listarIndices(store: ReturnType<typeof getStore>): Promise<ResumenInspeccionNube[]> {
  const { blobs } = await store.list({ prefix: PREFIX_INDEX });
  if (blobs.length === 0) return [];
  const entries = await Promise.all(
    blobs.map((b) => store.get(b.key, { type: 'json' }) as Promise<ResumenInspeccionNube | null>)
  );
  return entries
    .filter((item): item is ResumenInspeccionNube => item !== null)
    .sort((a, b) => (a.sincronizadoEn < b.sincronizadoEn ? 1 : -1));
}

async function leerJsonBody(req: Request): Promise<{ ok: true; data: any } | { ok: false; error: string }> {
  try {
    const raw = await req.text();
    if (!raw.trim()) return { ok: false, error: 'El cuerpo de la petición está vacío.' };
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, error: 'El cuerpo enviado no es un JSON válido.' };
  }
}

export default async function handler(req: Request, context: Context): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    // Verificación server-side del usuario autenticado con Netlify Identity (cookie nf_jwt / Bearer)
    const user = await getUser();
    if (!user) {
      return json(
        { error: 'Sesión no autenticada o expirada. Inicia sesión nuevamente para sincronizar con la nube.' },
        401
      );
    }

    const url = new URL(req.url);
    const pathname = url.pathname.replace(/\/+$/, '');
    const store = obtenerStore(context);

    // GET /api/resumen
    if (pathname === '/api/resumen') {
      if (req.method !== 'GET') {
        return json({ error: 'Método no permitido en /api/resumen.' }, 405);
      }
      const indices = await listarIndices(store);
      const porEtiqueta = { VERDE: 0, AMARILLA: 0, ROJA: 0, SIN_ETIQUETA: 0 };
      const inspectoresSet = new Set<string>();
      for (const item of indices) {
        if (item.etiqueta === 'VERDE') porEtiqueta.VERDE += 1;
        else if (item.etiqueta === 'AMARILLA') porEtiqueta.AMARILLA += 1;
        else if (item.etiqueta === 'ROJA') porEtiqueta.ROJA += 1;
        else porEtiqueta.SIN_ETIQUETA += 1;
        if (item.subidoPorEmail) inspectoresSet.add(item.subidoPorEmail);
      }
      return json(
        {
          total: indices.length,
          porEtiqueta,
          inspectoresActivos: inspectoresSet.size,
          ultimaSincronizacion: indices[0]?.sincronizadoEn || null,
        },
        200
      );
    }

    // GET / POST /api/inspecciones
    if (pathname === '/api/inspecciones') {
      if (req.method === 'GET') {
        const etiquetaFiltro = (url.searchParams.get('etiqueta') || '').trim().toUpperCase();
        const qFiltro = (url.searchParams.get('q') || '').trim().toLowerCase();
        const soloMias = url.searchParams.get('mias') === '1';

        const indices = await listarIndices(store);
        const filtrados = indices.filter((item) => {
          if (soloMias && item.subidoPorId !== user.id) return false;
          if (etiquetaFiltro && item.etiqueta !== etiquetaFiltro) return false;
          if (qFiltro) {
            const texto = [
              item.planillaNumero,
              item.nombreEdificacion,
              item.estadoGeo,
              item.municipio,
              item.parroquia,
              item.direccion,
              item.subidoPorNombre,
              item.subidoPorEmail,
              ...item.inspectoresPlanilla,
            ]
              .join(' ')
              .toLowerCase();
            if (!texto.includes(qFiltro)) return false;
          }
          return true;
        });

        return json({ total: filtrados.length, inspecciones: filtrados }, 200);
      }

      if (req.method === 'POST') {
        const parsed = await leerJsonBody(req);
        if (!parsed.ok) return json({ error: 'error' in parsed ? parsed.error : 'JSON inválido.' }, 400);

        const validacion = validarInspeccionBasica(parsed.data);
        if (!validacion.ok) {
          return json({ error: 'error' in validacion ? validacion.error : 'Planilla inválida.' }, 400);
        }

        const ahora = new Date().toISOString();
        const meta: MetadatosNube = {
          subidoPorId: user.id,
          subidoPorEmail: user.email || '',
          subidoPorNombre: nombreDeUsuario(user),
          sincronizadoEn: ahora,
        };
        const completa = {
          ...validacion.inspeccion,
          estadoSync: 'sincronizada',
          _nube: meta,
        };
        const resumen = construirResumen(completa, meta);

        await Promise.all([
          store.setJSON(`${PREFIX_FULL}${resumen.id}`, completa),
          store.setJSON(`${PREFIX_INDEX}${resumen.id}`, resumen),
        ]);

        return json({ resumen, sincronizadoEn: ahora }, 201);
      }

      return json({ error: 'Método no permitido en /api/inspecciones.' }, 405);
    }

    // GET / PUT / DELETE /api/inspecciones/:id
    const matchId = pathname.match(/^\/api\/inspecciones\/([^/]+)$/);
    if (matchId) {
      const id = decodeURIComponent(matchId[1]);
      if (!/^[a-zA-Z0-9_-]{4,100}$/.test(id)) {
        return json({ error: 'Identificador de inspección inválido.' }, 400);
      }

      const keyFull = `${PREFIX_FULL}${id}`;
      const keyIndex = `${PREFIX_INDEX}${id}`;

      if (req.method === 'GET') {
        const completa = await store.get(keyFull, { type: 'json' });
        if (!completa) {
          return json({ error: `Inspección "${id}" no encontrada en la nube.` }, 404);
        }
        return json({ inspeccion: completa }, 200);
      }

      if (req.method === 'PUT') {
        const parsed = await leerJsonBody(req);
        if (!parsed.ok) return json({ error: 'error' in parsed ? parsed.error : 'JSON inválido.' }, 400);

        const validacion = validarInspeccionBasica({ ...parsed.data, id });
        if (!validacion.ok) {
          return json({ error: 'error' in validacion ? validacion.error : 'Planilla inválida.' }, 400);
        }

        const existenteIndex = (await store.get(keyIndex, { type: 'json' })) as ResumenInspeccionNube | null;
        const esAdmin = Array.isArray(user.roles) && user.roles.includes('admin');
        if (existenteIndex && existenteIndex.subidoPorId !== user.id && !esAdmin) {
          return json(
            { error: 'Solo el inspector que subió esta planilla (o un administrador) puede sobrescribirla en la nube.' },
            403
          );
        }

        const ahora = new Date().toISOString();
        const meta: MetadatosNube = {
          subidoPorId: existenteIndex?.subidoPorId || user.id,
          subidoPorEmail: existenteIndex?.subidoPorEmail || user.email || '',
          subidoPorNombre: existenteIndex?.subidoPorNombre || nombreDeUsuario(user),
          sincronizadoEn: ahora,
        };
        const completa = {
          ...validacion.inspeccion,
          id,
          estadoSync: 'sincronizada',
          _nube: meta,
        };
        const resumen = construirResumen(completa, meta);

        await Promise.all([
          store.setJSON(keyFull, completa),
          store.setJSON(keyIndex, resumen),
        ]);

        return json({ resumen, sincronizadoEn: ahora }, existenteIndex ? 200 : 201);
      }

      if (req.method === 'DELETE') {
        const existenteIndex = (await store.get(keyIndex, { type: 'json' })) as ResumenInspeccionNube | null;
        if (!existenteIndex) {
          return json({ error: `Inspección "${id}" no encontrada en la nube.` }, 404);
        }
        const esAdmin = Array.isArray(user.roles) && user.roles.includes('admin');
        if (existenteIndex.subidoPorId !== user.id && !esAdmin) {
          return json(
            { error: 'Solo el inspector que subió esta planilla (o un administrador) puede eliminarla de la nube.' },
            403
          );
        }

        await Promise.all([store.delete(keyFull), store.delete(keyIndex)]);
        return json({ eliminado: true, id }, 200);
      }

      return json({ error: 'Método no permitido en /api/inspecciones/:id.' }, 405);
    }

    return json({ error: `Ruta de API no encontrada: ${pathname}` }, 404);
  } catch (err) {
    console.error('Error en API /api/inspecciones:', err);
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
  path: ['/api/inspecciones', '/api/inspecciones/:id', '/api/resumen'],
};
