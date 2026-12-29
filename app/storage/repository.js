import { evaluarInspeccion } from '../logic/riesgoEngine.js';
const DB_NAME = 'funvisis_evaluacion_rapida';
const DB_VERSION = 1;
const STORE = 'inspecciones';
let dbPromise = null;
function abrirBaseDeDatos() {
    if (dbPromise)
        return dbPromise;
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
async function conTransaccion(modo, fn) {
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
export async function guardarInspeccion(inspeccionEntrada) {
    const { resultados } = evaluarInspeccion(inspeccionEntrada);
    const inspeccion = {
        ...inspeccionEntrada,
        resultados,
        updatedAt: new Date().toISOString(),
    };
    await conTransaccion('readwrite', (store) => store.put(inspeccion));
    return inspeccion;
}
export async function obtenerInspeccion(id) {
    const resultado = await conTransaccion('readonly', (store) => store.get(id));
    return resultado ?? null;
}
export async function listarInspecciones() {
    const todas = await conTransaccion('readonly', (store) => store.getAll());
    return todas.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}
export async function eliminarInspeccion(id) {
    await conTransaccion('readwrite', (store) => store.delete(id));
}
export async function obtenerSiguienteNumeroPlanilla() {
    const todas = await listarInspecciones();
    return `EVR-${String(todas.length + 1).padStart(5, '0')}`;
}
