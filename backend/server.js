import http from 'node:http';
import { initDatabase } from './db/database.js';
import {
  getAllReportes,
  getReporteById,
  createReporte,
  updateReporte,
  deleteReporte,
  getResumen
} from './routes/reportesRoutes.js';

const PORT = Number(process.env.PORT) || 3001;
const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB para soportar fotografías base64

initDatabase();

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendJson(res, statusCode, payload) {
  setCorsHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error('El cuerpo de la petición excede el límite de 10 MB.');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('JSON malformado en el cuerpo de la petición.');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => reject(err));
  });
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const respond = (statusCode, payload) => sendJson(res, statusCode, payload);

  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname.replace(/\/+$/, '') || '/';

    if (req.method === 'GET' && pathname === '/api/health') {
      return respond(200, { status: 'ok', service: 'evaluacion-rapida-danos-api' });
    }

    if (req.method === 'GET' && pathname === '/api/resumen') {
      return getResumen(respond);
    }

    if (pathname === '/api/reportes') {
      if (req.method === 'GET') {
        return getAllReportes(urlObj, respond);
      }
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        return createReporte(body, respond);
      }
    }

    const detailMatch = pathname.match(/^\/api\/reportes\/([^/]+)$/);
    if (detailMatch) {
      const idParam = detailMatch[1];
      if (req.method === 'GET') {
        return getReporteById(idParam, respond);
      }
      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        return updateReporte(idParam, body, respond);
      }
      if (req.method === 'DELETE') {
        return deleteReporte(idParam, respond);
      }
    }

    return respond(404, { error: 'Ruta no encontrada', ruta: pathname });
  } catch (err) {
    if (err.statusCode === 400 || err.statusCode === 413) {
      return respond(err.statusCode, { error: err.message });
    }
    console.error('[API Error]', err);
    return respond(500, {
      error: 'Error interno del servidor',
      detalle: err.message || 'Error inesperado'
    });
  }
});

server.listen(PORT, () => {
  console.log(`API REST Evaluación Rápida de Daños escuchando en http://localhost:${PORT}`);
});
