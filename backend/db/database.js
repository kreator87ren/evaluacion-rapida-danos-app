import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'danos.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS reportes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      tipo_dano TEXT NOT NULL,
      severidad TEXT NOT NULL CHECK (severidad IN ('Leve', 'Moderado', 'Grave', 'Crítico')),
      estado TEXT NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'En revisión', 'Resuelto')),
      ubicacion TEXT NOT NULL,
      latitud REAL,
      longitud REAL,
      foto TEXT,
      fecha_creacion TEXT NOT NULL,
      fecha_actualizacion TEXT NOT NULL
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS total FROM reportes').get();
  if (countRow.total === 0) {
    seedMockData();
  }
}

function seedMockData() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

  const mockReportes = [
    {
      titulo: 'Grieta diagonal en muro portante — Ala Norte',
      descripcion:
        'Fisura diagonal de aproximadamente 8 mm de espesor en muro de mampostería confinada del segundo piso, acompañada de desprendimiento parcial de friso.',
      tipo_dano: 'Estructural',
      severidad: 'Crítico',
      estado: 'Pendiente',
      ubicacion: 'Av. Bolívar, Edif. Residencial Los Pinos, Piso 2 (10.4910, -66.8792)',
      latitud: 10.4910,
      longitud: -66.8792,
      foto: null,
      fecha_creacion: hoursAgo(2),
      fecha_actualizacion: hoursAgo(2)
    },
    {
      titulo: 'Desprendimiento de cielo raso en aula 4',
      descripcion:
        'Colapso parcial de láminas de drywall y luminarias suspendidas tras réplica sísmica. Sin afectación aparente en vigas principales.',
      tipo_dano: 'No estructural',
      severidad: 'Moderado',
      estado: 'En revisión',
      ubicacion: 'U.E. Simón Rodríguez, Sector Centro (10.5061, -66.9146)',
      latitud: 10.5061,
      longitud: -66.9146,
      foto: null,
      fecha_creacion: hoursAgo(5),
      fecha_actualizacion: hoursAgo(3)
    },
    {
      titulo: 'Asentamiento diferencial en acera y acceso vehicular',
      descripcion:
        'Hundimiento de 6 cm en losa de acceso principal con fractura de tubería superficial de aguas blancas.',
      tipo_dano: 'Geotécnico / Suelo',
      severidad: 'Grave',
      estado: 'Pendiente',
      ubicacion: 'Calle 3 con Transversal 5, Urb. El Marqués (10.4982, -66.8124)',
      latitud: 10.4982,
      longitud: -66.8124,
      foto: null,
      fecha_creacion: hoursAgo(12),
      fecha_actualizacion: hoursAgo(12)
    },
    {
      titulo: 'Poste eléctrico inclinado sobre vía secundaria',
      descripcion:
        'Poste de media tensión con inclinación aproximada de 15 grados y cables tensados. Se acordonó el perímetro preventivo.',
      tipo_dano: 'Riesgo externo / Eléctrico',
      severidad: 'Grave',
      estado: 'En revisión',
      ubicacion: 'Av. Principal de La Urbina, frente a Galpón 7 (10.4875, -66.8031)',
      latitud: 10.4875,
      longitud: -66.8031,
      foto: null,
      fecha_creacion: hoursAgo(20),
      fecha_actualizacion: hoursAgo(8)
    },
    {
      titulo: 'Fisuras superficiales en tabiquería de pasillo',
      descripcion:
        'Microfisuras en pintura y friso en unión de tabique con columna, sin daño estructural observable.',
      tipo_dano: 'Acabados / Tabiquería',
      severidad: 'Leve',
      estado: 'Resuelto',
      ubicacion: 'Centro de Salud Ambulatorio Norte (10.5123, -66.8987)',
      latitud: 10.5123,
      longitud: -66.8987,
      foto: null,
      fecha_creacion: hoursAgo(36),
      fecha_actualizacion: hoursAgo(10)
    },
    {
      titulo: 'Rotura de ventanales en fachada oeste',
      descripcion:
        'Tres paños de vidrio templado fracturados en planta baja por deformación del marco metálico.',
      tipo_dano: 'No estructural',
      severidad: 'Moderado',
      estado: 'Pendiente',
      ubicacion: 'Torre Empresarial Este, P.B. (10.4955, -66.8490)',
      latitud: 10.4955,
      longitud: -66.8490,
      foto: null,
      fecha_creacion: hoursAgo(48),
      fecha_actualizacion: hoursAgo(48)
    }
  ];

  const insert = db.prepare(`
    INSERT INTO reportes (
      titulo, descripcion, tipo_dano, severidad, estado,
      ubicacion, latitud, longitud, foto, fecha_creacion, fecha_actualizacion
    ) VALUES (
      @titulo, @descripcion, @tipo_dano, @severidad, @estado,
      @ubicacion, @latitud, @longitud, @foto, @fecha_creacion, @fecha_actualizacion
    )
  `);

  for (const r of mockReportes) {
    insert.run(r);
  }
}
