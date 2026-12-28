import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CORS_HEADERS,
  calcularResumen,
  crearDatosMock,
  filtrarReportes,
  validarActualizacionReporte,
  validarNuevoReporte,
} from './netlify/functions/lib/reportesCore.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_ROOT = path.join(__dirname, 'dist');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'reportes.json');
const PORT = Number(process.env.PORT || 8787);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
};

async function leerStoreLocal() {
  if (!existsSync(DATA_FILE)) {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const iniciales = crearDatosMock();
    await fs.writeFile(DATA_FILE, JSON.stringify({ seeded: true, reportes: iniciales }, null, 2), 'utf8');
    return iniciales;
  }
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed.reportes) ? parsed.reportes : [];
}

async function guardarStoreLocal(reportes) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify({ seeded: true, reportes }, null, 2), 'utf8');
}

function sendJson(res, data, status = 200) {
  res.writeHead(status, CORS_HEADERS);
  res.end(JSON.stringify(data));
}

function leerBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 3 * 1024 * 1024) {
        reject(new Error('El cuerpo de la petición excede el límite de 3 MB.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function manejarApi(req, res, urlObj) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  const pathname = urlObj.pathname.replace(/\/+$/, '');

  try {
    if (pathname === '/api/resumen') {
      if (req.method !== 'GET') {
        sendJson(res, { error: 'Método no permitido. Usa GET en /api/resumen.' }, 405);
        return;
      }
      const reportes = await leerStoreLocal();
      sendJson(res, calcularResumen(reportes), 200);
      return;
    }

    if (pathname === '/api/reportes') {
      if (req.method === 'GET') {
        const todos = await leerStoreLocal();
        const filtrados = filtrarReportes(todos, {
          severidad: urlObj.searchParams.get('severidad') || undefined,
          estado: urlObj.searchParams.get('estado') || undefined,
          q: urlObj.searchParams.get('q') || undefined,
        });
        if (!filtrados.ok) {
          sendJson(res, { error: filtrados.error }, 400);
          return;
        }
        sendJson(res, { total: filtrados.reportes.length, reportes: filtrados.reportes }, 200);
        return;
      }

      if (req.method === 'POST') {
        const raw = await leerBody(req);
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          sendJson(res, { error: 'El cuerpo enviado no es un JSON válido.' }, 400);
          return;
        }
        const validacion = validarNuevoReporte(body);
        if (!validacion.ok) {
          sendJson(res, { error: 'Datos inválidos para crear el reporte.', detalles: validacion.errores }, 400);
          return;
        }
        const reportes = await leerStoreLocal();
        reportes.unshift(validacion.reporte);
        await guardarStoreLocal(reportes);
        sendJson(res, { reporte: validacion.reporte }, 201);
        return;
      }

      sendJson(res, { error: 'Método no permitido en /api/reportes.' }, 405);
      return;
    }

    const matchId = pathname.match(/^\/api\/reportes\/([^/]+)$/);
    if (matchId) {
      const id = decodeURIComponent(matchId[1]);
      if (!/^[a-zA-Z0-9_-]{3,80}$/.test(id)) {
        sendJson(res, { error: 'Identificador de reporte inválido.' }, 400);
        return;
      }

      const reportes = await leerStoreLocal();
      const idx = reportes.findIndex((r) => r.id === id);

      if (req.method === 'GET') {
        if (idx === -1) {
          sendJson(res, { error: `Reporte "${id}" no encontrado.` }, 404);
          return;
        }
        sendJson(res, { reporte: reportes[idx] }, 200);
        return;
      }

      if (req.method === 'PUT') {
        if (idx === -1) {
          sendJson(res, { error: `Reporte "${id}" no encontrado.` }, 404);
          return;
        }
        const raw = await leerBody(req);
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          sendJson(res, { error: 'El cuerpo enviado no es un JSON válido.' }, 400);
          return;
        }
        const validacion = validarActualizacionReporte(reportes[idx], body);
        if (!validacion.ok) {
          sendJson(res, { error: 'Datos inválidos para actualizar el reporte.', detalles: validacion.errores }, 400);
          return;
        }
        reportes[idx] = validacion.reporte;
        await guardarStoreLocal(reportes);
        sendJson(res, { reporte: validacion.reporte }, 200);
        return;
      }

      if (req.method === 'DELETE') {
        if (idx === -1) {
          sendJson(res, { error: `Reporte "${id}" no encontrado.` }, 404);
          return;
        }
        reportes.splice(idx, 1);
        await guardarStoreLocal(reportes);
        sendJson(res, { eliminado: true, id }, 200);
        return;
      }

      sendJson(res, { error: 'Método no permitido en /api/reportes/:id.' }, 405);
      return;
    }

    sendJson(res, { error: `Ruta de API no encontrada: ${pathname}` }, 404);
  } catch (err) {
    console.error('Error en API local:', err);
    sendJson(
      res,
      {
        error: 'Error interno del servidor local.',
        detalle: err instanceof Error ? err.message : 'Error desconocido',
      },
      500
    );
  }
}

async function servirEstatico(req, res, urlObj) {
  let urlPath = decodeURIComponent(urlObj.pathname);
  if (urlPath === '/') urlPath = '/index.html';

  const baseDir = existsSync(DIST_ROOT) ? DIST_ROOT : __dirname;
  const filePath = path.resolve(baseDir, '.' + urlPath);
  if (!filePath.startsWith(baseDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (urlPath === '/sw.js' || urlPath === '/manifest.webmanifest') {
      headers['Cache-Control'] = 'no-cache';
    }
    res.writeHead(200, headers);
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found: ' + urlPath);
  }
}

http
  .createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await manejarApi(req, res, urlObj);
      return;
    }
    await servirEstatico(req, res, urlObj);
  })
  .listen(PORT, () => {
    console.log(`Dev server Full Stack listo en http://127.0.0.1:${PORT} (API + estáticos desde ${existsSync(DIST_ROOT) ? 'dist/' : './'})`);
  });
