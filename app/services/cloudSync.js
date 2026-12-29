import { refreshSession } from '../vendor/netlify-identity.js';
import { guardarInspeccion, listarInspecciones } from '../storage/repository.js';
export class ErrorNube extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'ErrorNube';
        this.status = status;
    }
}
async function fetchNube(url, init) {
    if (!navigator.onLine) {
        throw new ErrorNube('Sin conexión a internet. Conéctate a la red para sincronizar con la nube.', 0);
    }
    // Refresca el JWT si está cerca de expirar (no-op si aún es válido)
    await refreshSession().catch(() => null);
    let res;
    try {
        res = await fetch(url, {
            ...init,
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
                ...(init?.headers || {}),
            },
        });
    }
    catch {
        throw new ErrorNube('No se pudo conectar con el servidor de sincronización.', 0);
    }
    const texto = await res.text();
    let data = null;
    if (texto) {
        try {
            data = JSON.parse(texto);
        }
        catch {
            data = { error: texto };
        }
    }
    if (!res.ok) {
        const msg = data?.error ||
            (res.status === 401
                ? 'Tu sesión expiró. Pulsa "Salir" y vuelve a iniciar sesión.'
                : res.status === 404
                    ? 'Servicio de nube no disponible en modo local (funciona en el sitio desplegado en Netlify).'
                    : `Error del servidor (HTTP ${res.status}).`);
        throw new ErrorNube(msg, res.status);
    }
    return data;
}
/** Sube o actualiza una inspección FUN-001-2022 completa en la nube y actualiza su estado local. */
export async function sincronizarInspeccion(inspeccion) {
    const payload = { ...inspeccion, estadoSync: 'sincronizada' };
    const data = await fetchNube(`/api/inspecciones/${encodeURIComponent(inspeccion.id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
    await guardarInspeccion({ ...inspeccion, estadoSync: 'sincronizada' }).catch(() => { });
    return data.resumen;
}
/** Intento silencioso/seguro de sincronización (nunca lanza excepción, ideal al cerrar planilla en campo). */
export async function intentarSincronizarInspeccion(inspeccion) {
    try {
        await sincronizarInspeccion(inspeccion);
        return { ok: true };
    }
    catch (err) {
        await guardarInspeccion({ ...inspeccion, estadoSync: 'pendiente_sync' }).catch(() => { });
        return {
            ok: false,
            error: err instanceof Error ? err.message : 'No se pudo sincronizar ahora.',
        };
    }
}
/** Sube en lote todas las inspecciones locales no sincronizadas (pendientes o con error). */
export async function sincronizarPendientes(incluirBorradores = false) {
    const locales = await listarInspecciones();
    const candidatas = locales.filter((item) => {
        if (item.estadoSync === 'sincronizada')
            return false;
        if (!incluirBorradores && item.estadoSync === 'borrador')
            return false;
        return true;
    });
    let subidas = 0;
    let fallidas = 0;
    let ultimoError;
    for (const item of candidatas) {
        try {
            await sincronizarInspeccion(item);
            subidas += 1;
        }
        catch (err) {
            fallidas += 1;
            ultimoError = err instanceof Error ? err.message : 'Error al sincronizar';
            await guardarInspeccion({ ...item, estadoSync: 'error_sync' }).catch(() => { });
        }
    }
    return { subidas, fallidas, ultimoError };
}
export async function listarInspeccionesNube(filtros) {
    const params = new URLSearchParams();
    if (filtros?.etiqueta)
        params.set('etiqueta', filtros.etiqueta);
    if (filtros?.q?.trim())
        params.set('q', filtros.q.trim());
    if (filtros?.mias)
        params.set('mias', '1');
    const qs = params.toString();
    return fetchNube(`/api/inspecciones${qs ? `?${qs}` : ''}`);
}
export async function obtenerResumenNube() {
    return fetchNube('/api/resumen');
}
export async function obtenerInspeccionNube(id) {
    const data = await fetchNube(`/api/inspecciones/${encodeURIComponent(id)}`);
    return data.inspeccion;
}
export async function eliminarInspeccionNube(id) {
    await fetchNube(`/api/inspecciones/${encodeURIComponent(id)}`, {
        method: 'DELETE',
    });
}
