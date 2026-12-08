/**
 * Persistencia offline con IndexedDB (equivalente web del SQLite usado en la
 * variante React Native). Se eligió IndexedDB sobre localStorage porque las
 * inspecciones incluyen fotos, firmas y croquis en base64 que pueden pesar
 * varios MB cada uno; localStorage tiene cuotas típicas de ~5-10 MB por
 * origen, mientras que IndexedDB soporta cientos de MB en la mayoría de
 * navegadores — necesario para que un inspector guarde varias inspecciones
 * con fotos sin quedarse sin espacio en campo.
 *
 * Una sola "object store" (`inspecciones`) guarda el objeto `Inspeccion`
 * completo por id. Es deliberadamente simple (sin índices secundarios):
 * para los volúmenes esperados (decenas de inspecciones por evento), un
 * `getAll()` + ordenar en memoria es más que suficiente y evita la
 * complejidad de índices compuestos de IndexedDB.
 */
import { Inspeccion } from '../types/inspeccion.js';
import { evaluarInspeccion } from '../logic/riesgoEngine.js';

const DB_NAME = 'funvisis_evaluacion_rapida';
const DB_VERSION = 1;
const STORE = 'inspecciones';

let dbPromise: Promise<IDBDatabase> | null = null;

function abrirBaseDeDatos(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function conTransaccion<T>(
  modo: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await abrirBaseDeDatos();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, modo);
    const store = tx.objectStore(STORE);
    const request = fn(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Recalcula siempre los resultados antes de persistir (misma garantía que
 * la variante móvil): la UI nunca puede guardar algo inconsistente con las
 * reglas oficiales de FUNVISIS. */
export async function guardarInspeccion(inspeccionEntrada: Inspeccion): Promise<Inspeccion> {
  const { resultados } = evaluarInspeccion(inspeccionEntrada);
  const inspeccion: Inspeccion = {
    ...inspeccionEntrada,
    resultados,
    updatedAt: new Date().toISOString(),
  };
  await conTransaccion('readwrite', (store) => store.put(inspeccion));
  return inspeccion;
}

export async function obtenerInspeccion(id: string): Promise<Inspeccion | null> {
  const resultado = await conTransaccion<Inspeccion | undefined>('readonly', (store) => store.get(id));
  return resultado ?? null;
}

export async function listarInspecciones(): Promise<Inspeccion[]> {
  const todas = await conTransaccion<Inspeccion[]>('readonly', (store) => store.getAll());
  return todas.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export async function eliminarInspeccion(id: string): Promise<void> {
  await conTransaccion('readwrite', (store) => store.delete(id));
}

export async function obtenerSiguienteNumeroPlanilla(): Promise<string> {
  const todas = await listarInspecciones();
  return `EVR-${String(todas.length + 1).padStart(5, '0')}`;
}
