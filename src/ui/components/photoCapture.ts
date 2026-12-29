import { h } from '../helpers.js';
import { SeccionFoto } from '../../types/inspeccion.js';
import { store } from '../../store/store.js';
import { obtenerUbicacionActual } from '../../services/location.js';
import { leerArchivoComoBase64 } from '../../services/photos.js';
import { COLOR_NARANJA } from './tarjeta.js';

interface Props {
  seccion: SeccionFoto;
  etiqueta?: string;
}

/**
 * Captura de fotografías georreferenciadas por sección de daño.
 * `<input type="file" accept="image/*" capture="environment">` abre la
 * cámara directamente en navegadores móviles (Chrome/Safari en Android/iOS)
 * sin necesitar permisos de MediaDevices por separado.
 */
export function photoCapture({ seccion, etiqueta }: Props): HTMLElement {
  const fotos = store.getState().inspeccion.fotos.filter((f) => f.seccion === seccion);

  const input = h('input', {
    type: 'file',
    accept: 'image/*',
    capture: 'environment',
    class: 'hidden',
    onchange: async (ev: Event) => {
      const archivo = (ev.target as HTMLInputElement).files?.[0];
      if (!archivo) return;
      const base64 = await leerArchivoComoBase64(archivo);
      let latitud: number | null = null;
      let longitud: number | null = null;
      try {
        const coords = await obtenerUbicacionActual();
        latitud = coords.latitud;
        longitud = coords.longitud;
      } catch {
        // La foto se guarda igual sin coordenadas si el GPS no está disponible.
      }
      store.agregarFotoLocal({
        seccion,
        uriLocal: base64,
        latitud,
        longitud,
        timestamp: new Date().toISOString(),
        descripcion: etiqueta,
      });
      (ev.target as HTMLInputElement).value = '';
    },
  });

  return h('div', { class: 'my-3' }, [
    h('div', { class: 'flex justify-between items-center mb-2' }, [
      h('p', { class: 'text-sm font-bold text-slate-600' }, [`Fotografías${etiqueta ? ` — ${etiqueta}` : ''}`]),
      h('button', { type: 'button', class: `bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white font-bold text-xs px-3 py-2 rounded-lg`, onclick: () => input.click() }, ['📷 Agregar foto']),
      input,
    ]),
    fotos.length > 0
      ? h(
          'div',
          { class: 'flex gap-2 overflow-x-auto pb-1' },
          fotos.map((f) =>
            h('div', { class: 'flex-shrink-0 w-20' }, [
              h('img', { src: f.uriLocal, class: 'w-20 h-20 object-cover rounded-lg bg-slate-100' }),
              f.latitud !== null
                ? h('p', { class: 'text-[9px] text-slate-400 mt-0.5' }, [`${f.latitud.toFixed(5)}, ${f.longitud?.toFixed(5)}`])
                : '',
              h(
                'button',
                { type: 'button', class: 'text-[10px] text-red-600 font-semibold', onclick: () => store.eliminarFoto(f.id) },
                ['Quitar']
              ),
            ])
          )
        )
      : '',
  ]);
}
