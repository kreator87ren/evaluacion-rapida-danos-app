/** Geolocalización vía la API estándar del navegador (sin dependencias). */
export interface CoordenadasGps {
  latitud: number;
  longitud: number;
  precisionMetros: number | null;
}

export class PermisoUbicacionDenegadoError extends Error {
  constructor() {
    super('No se pudo obtener la ubicación. Verifique el permiso de ubicación del navegador o ingrese las coordenadas manualmente.');
  }
}

/**
 * El navegador entrega `pos.coords.latitude/longitude` en punto flotante
 * crudo, con 10+ decimales — muchos más de los que un GPS de computadora o
 * celular puede resolver realmente (la exactitud típica es de 3 a 10 m,
 * equivalente a unos 4-5 decimales). Se redondea a 6 decimales (~11 cm): es
 * más que suficiente para ubicar una edificación y evita mostrar una
 * "falsa precisión" en el campo, la Planilla PDF y el CSV.
 */
function redondearCoordenada(valor: number): number {
  return Math.round(valor * 1e6) / 1e6;
}

export function obtenerUbicacionActual(): Promise<CoordenadasGps> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new PermisoUbicacionDenegadoError());
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitud: redondearCoordenada(pos.coords.latitude),
          longitud: redondearCoordenada(pos.coords.longitude),
          precisionMetros: pos.coords.accuracy ?? null,
        }),
      () => reject(new PermisoUbicacionDenegadoError()),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}
