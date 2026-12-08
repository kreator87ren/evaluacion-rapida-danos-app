import { h } from '../helpers.js';
import { store } from '../../store/store.js';
import { selectDesplegable } from '../components/selectDesplegable.js';
import { claseAcento, COLOR_TITULO, COLOR_NARANJA } from '../components/tarjeta.js';
import { signaturePad } from '../components/signaturePad.js';
import { obtenerUbicacionActual, PermisoUbicacionDenegadoError } from '../../services/location.js';
import { ESTADOS_VENEZUELA } from '../../logic/constants.js';
import { MUNICIPIOS_POR_ESTADO } from '../../logic/municipios.js';
import { PARROQUIAS_POR_MUNICIPIO } from '../../logic/parroquias.js';
const USOS = [
    'Residencial unifamiliar', 'Residencial multifamiliar', 'Educativo', 'Salud / Asistencial',
    'Gubernamental / Institucional', 'Comercial', 'Industrial', 'Religioso / Cultural', 'Otro',
];
const MATERIALES = [
    'Concreto armado', 'Acero estructural', 'Mampostería confinada', 'Mampostería no confinada',
    'Madera', 'Mixto', 'Adobe / Tapia', 'Otro',
];
function campoTexto(label, valor, onInput, placeholder = '', error = false) {
    return h('div', { class: 'mb-3.5' }, [
        label ? h('label', { class: `text-sm font-semibold block mb-1 ${error ? 'text-red-600' : 'text-slate-600'}` }, [label]) : '',
        h('input', {
            class: `w-full border rounded-lg p-2.5 text-base ${error ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
            value: valor,
            placeholder,
            oninput: (e) => onInput(e.target.value),
        }),
        error ? h('p', { class: 'text-red-600 text-xs font-semibold mt-1' }, ['Campo obligatorio']) : '',
    ]);
}
function campoNumerico(label, valor, onChange, error = false) {
    return h('div', { class: 'flex-1' }, [
        label ? h('label', { class: `text-xs font-semibold block mb-1 ${error ? 'text-red-600' : 'text-slate-500'}` }, [label]) : '',
        h('input', {
            type: 'number',
            class: `w-full border rounded-lg p-2.5 text-base ${error ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300'}`,
            value: valor ?? '',
            oninput: (e) => {
                const v = e.target.value;
                onChange(v ? Number(v) : null);
            },
        }),
        error ? h('p', { class: 'text-red-600 text-xs font-semibold mt-1' }, ['Obligatorio']) : '',
    ]);
}
/** Paso 1 — Información General (inspectores, localización, datos de la edificación). */
export function renderStep1() {
    const { informacionGeneral } = store.getState().inspeccion;
    const { inspectores, localizacion, datosGenerales } = informacionGeneral;
    const invalidos = store.getState().camposInvalidos;
    const esInvalido = (campo) => invalidos.includes(campo);
    const seccionLocalizacion = h('div', {}, [
        h('h2', { class: `text-base font-extrabold mt-5 mb-2.5 text-[${COLOR_TITULO}]` }, ['Localización']),
        selectDesplegable({
            titulo: 'Estado',
            opciones: ESTADOS_VENEZUELA,
            valor: localizacion.estado || null,
            placeholder: 'Seleccione un estado…',
            // Al cambiar el estado se limpian municipio y parroquia: ambas listas
            // dependen en cascada del estado elegido, así que un valor ya
            // seleccionado podría no pertenecer a la nueva selección.
            onChange: (v) => store.actualizarLocalizacion({ estado: v, municipio: '', parroquia: '' }),
            error: esInvalido('estado'),
        }),
        localizacion.estado && MUNICIPIOS_POR_ESTADO[localizacion.estado]
            ? selectDesplegable({
                titulo: 'Municipio',
                opciones: MUNICIPIOS_POR_ESTADO[localizacion.estado],
                valor: localizacion.municipio || null,
                placeholder: 'Seleccione un municipio…',
                // Al cambiar el municipio se limpia la parroquia por la misma
                // razón: la lista de parroquias depende del municipio elegido.
                onChange: (v) => store.actualizarLocalizacion({ municipio: v, parroquia: '' }),
                error: esInvalido('municipio'),
            })
            : h('div', { class: 'mb-3.5' }, [
                h('label', { class: 'text-sm font-semibold text-slate-600 block mb-1' }, ['Municipio']),
                h('select', { class: 'w-full border border-slate-300 rounded-lg p-2.5 text-base bg-slate-100 text-slate-400', disabled: true }, [
                    h('option', {}, ['Seleccione primero un estado…']),
                ]),
            ]),
        // Parroquia: desplegable en cascada Estado → Municipio → Parroquia,
        // con la lista oficial de las 335 municipios de Venezuela (1.139
        // parroquias). Un solo municipio (Sucre/Bolívar) no tiene lista de
        // parroquias en la fuente de datos disponible — para ese caso puntual
        // se cae a un campo de texto libre en vez de bloquear al usuario con
        // un desplegable sin opciones.
        (() => {
            const parroquiasDisponibles = localizacion.estado && localizacion.municipio
                ? PARROQUIAS_POR_MUNICIPIO[localizacion.estado]?.[localizacion.municipio] ?? []
                : null;
            if (parroquiasDisponibles === null) {
                return h('div', { class: 'mb-3.5' }, [
                    h('label', { class: 'text-sm font-semibold text-slate-600 block mb-1' }, ['Parroquia']),
                    h('select', { class: 'w-full border border-slate-300 rounded-lg p-2.5 text-base bg-slate-100 text-slate-400', disabled: true }, [
                        h('option', {}, ['Seleccione primero un estado y un municipio…']),
                    ]),
                ]);
            }
            if (parroquiasDisponibles.length > 0) {
                return selectDesplegable({
                    titulo: 'Parroquia',
                    opciones: parroquiasDisponibles,
                    valor: localizacion.parroquia || null,
                    placeholder: 'Seleccione una parroquia…',
                    onChange: (v) => store.actualizarLocalizacion({ parroquia: v }),
                    error: esInvalido('parroquia'),
                });
            }
            return h('div', {}, [
                campoTexto('Parroquia', localizacion.parroquia, (v) => store.actualizarLocalizacion({ parroquia: v }), 'Parroquia', esInvalido('parroquia')),
                h('p', { class: 'text-xs text-slate-400 -mt-2.5 mb-3.5' }, ['No se encontró una lista oficial de parroquias para este municipio: ingrésela manualmente.']),
            ]);
        })(),
        campoTexto('Dirección', localizacion.direccion, (v) => store.actualizarLocalizacion({ direccion: v }), 'Dirección', esInvalido('direccion')),
        h('button', {
            type: 'button',
            class: `w-full bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white font-bold rounded-lg p-3 mt-1 mb-3`,
            onclick: async (ev) => {
                const boton = ev.target;
                boton.disabled = true;
                boton.textContent = 'Obteniendo…';
                try {
                    const coords = await obtenerUbicacionActual();
                    store.actualizarLocalizacion({ latitud: coords.latitud, longitud: coords.longitud, precisionMetros: coords.precisionMetros, obtenidoPorGps: true });
                }
                catch (e) {
                    alert(e instanceof PermisoUbicacionDenegadoError ? e.message : 'No se pudo obtener la ubicación GPS.');
                }
                finally {
                    boton.disabled = false;
                    boton.textContent = '📍 Obtener GPS actual';
                }
            },
        }, ['📍 Obtener GPS actual']),
        h('div', { class: 'flex gap-3' }, [
            campoNumerico('Latitud', localizacion.latitud, (v) => store.actualizarLocalizacion({ latitud: v, obtenidoPorGps: false })),
            campoNumerico('Longitud', localizacion.longitud, (v) => store.actualizarLocalizacion({ longitud: v, obtenidoPorGps: false })),
        ]),
        localizacion.obtenidoPorGps
            ? h('p', { class: 'text-green-700 font-semibold text-xs mt-1.5' }, [`✓ Obtenido por GPS${localizacion.precisionMetros ? ` (±${localizacion.precisionMetros.toFixed(0)} m)` : ''}`])
            : '',
    ]);
    const seccionDatos = h('div', {}, [
        h('h2', { class: `text-base font-extrabold mt-5 mb-2.5 text-[${COLOR_TITULO}]` }, ['Datos Generales de la Edificación']),
        campoTexto('', datosGenerales.nombreONumero, (v) => store.actualizarDatosGenerales({ nombreONumero: v }), 'Nombre / Nº de la edificación', esInvalido('nombreONumero')),
        h('div', { class: 'flex gap-3 mb-3.5' }, [
            campoNumerico('Nº de personas', datosGenerales.numeroPersonas, (v) => store.actualizarDatosGenerales({ numeroPersonas: v }), esInvalido('numeroPersonas')),
            campoNumerico('Nº de pisos', datosGenerales.numeroPisos, (v) => store.actualizarDatosGenerales({ numeroPisos: v }), esInvalido('numeroPisos')),
        ]),
        h('div', { class: 'flex gap-3 mb-3.5' }, [
            campoNumerico('Nº de semisótanos', datosGenerales.numeroSemisotanos, (v) => store.actualizarDatosGenerales({ numeroSemisotanos: v })),
            campoNumerico('Nº de sótanos', datosGenerales.numeroSotanos, (v) => store.actualizarDatosGenerales({ numeroSotanos: v })),
        ]),
        h('div', { class: 'flex justify-between items-center mb-2 flex-wrap gap-y-1' }, [
            h('label', { class: 'text-sm font-semibold text-slate-600' }, ['Año de construcción']),
            h('div', { class: 'flex items-center gap-3' }, [
                h('label', { class: 'flex items-center gap-1.5 text-sm text-slate-500' }, [
                    h('input', {
                        type: 'checkbox',
                        checked: datosGenerales.anioConstruccionAproximado,
                        disabled: datosGenerales.anioConstruccionNoSabe,
                        onchange: (e) => store.actualizarDatosGenerales({ anioConstruccionAproximado: e.target.checked }),
                    }),
                    'Año aproximado',
                ]),
                h('label', { class: 'flex items-center gap-1.5 text-sm text-slate-500' }, [
                    h('input', {
                        type: 'checkbox',
                        checked: datosGenerales.anioConstruccionNoSabe,
                        onchange: (e) => store.actualizarDatosGenerales({
                            anioConstruccionNoSabe: e.target.checked,
                            anioConstruccion: e.target.checked ? null : datosGenerales.anioConstruccion,
                            anioConstruccionAproximado: e.target.checked ? false : datosGenerales.anioConstruccionAproximado,
                        }),
                    }),
                    'No sabe',
                ]),
            ]),
        ]),
        !datosGenerales.anioConstruccionNoSabe
            ? campoNumerico('', datosGenerales.anioConstruccion, (v) => store.actualizarDatosGenerales({ anioConstruccion: v }), esInvalido('anioConstruccion'))
            : '',
        h('div', { class: 'mt-3.5' }, [
            selectDesplegable({ titulo: 'Uso predominante de la edificación', opciones: USOS, valor: datosGenerales.usoPredominante, onChange: (v) => store.actualizarDatosGenerales({ usoPredominante: v }) }),
            datosGenerales.usoPredominante === 'Otro'
                ? campoTexto('', datosGenerales.usoPredominanteOtro ?? '', (v) => store.actualizarDatosGenerales({ usoPredominanteOtro: v }), 'Especifique el uso', esInvalido('usoPredominanteOtro'))
                : '',
            datosGenerales.usoPredominante === 'Residencial multifamiliar'
                ? campoNumerico('Nº de apartamentos por piso', datosGenerales.numeroApartamentosPorPiso, (v) => store.actualizarDatosGenerales({ numeroApartamentosPorPiso: v }), esInvalido('numeroApartamentosPorPiso'))
                : '',
            selectDesplegable({ titulo: 'Material predominante de la estructura', opciones: MATERIALES, valor: datosGenerales.materialPredominante, onChange: (v) => store.actualizarDatosGenerales({ materialPredominante: v }) }),
            datosGenerales.materialPredominante === 'Otro'
                ? campoTexto('', datosGenerales.materialPredominanteOtro ?? '', (v) => store.actualizarDatosGenerales({ materialPredominanteOtro: v }), 'Especifique el material', esInvalido('materialPredominanteOtro'))
                : '',
        ]),
    ]);
    const tarjetasInspectores = inspectores.map((insp, idx) => h('div', { class: 'bg-slate-50 rounded-xl p-3.5 mb-3' }, [
        h('div', { class: 'flex justify-between items-center mb-2.5' }, [
            h('p', { class: 'font-bold text-slate-800 text-sm' }, [`Inspector ${idx + 1}`]),
            h('button', { type: 'button', class: 'text-red-600 font-bold text-xs', onclick: () => store.eliminarInspector(insp.id) }, ['Eliminar']),
        ]),
        campoTexto('', insp.nombreApellido, (v) => store.actualizarInspector(insp.id, { nombreApellido: v }), 'Nombre y apellido', esInvalido('inspectores') && !insp.nombreApellido.trim()),
        campoTexto('', insp.cedula, (v) => store.actualizarInspector(insp.id, { cedula: v }), 'Cédula de identidad', esInvalido('inspectores') && !insp.cedula.trim()),
        campoTexto('', insp.profesion, (v) => store.actualizarInspector(insp.id, { profesion: v }), 'Profesión'),
        campoTexto('', insp.institucion, (v) => store.actualizarInspector(insp.id, { institucion: v }), 'Institución'),
        signaturePad({ firmaBase64: insp.firmaBase64, onFirmar: (b64) => store.actualizarInspector(insp.id, { firmaBase64: b64 }) }),
    ]));
    return h('div', { class: 'p-4 pb-16' }, [
        h('div', { class: `bg-white rounded-2xl shadow-sm p-4 ${claseAcento('azul')}` }, [
            h('h2', { class: `text-base font-extrabold mb-2.5 text-[${COLOR_TITULO}]` }, ['Inspectores']),
            ...tarjetasInspectores,
            inspectores.length === 0 && esInvalido('inspectores')
                ? h('p', { class: 'text-red-600 text-xs font-semibold mb-2' }, ['Agregue al menos un inspector con nombre y cédula.'])
                : '',
            h('button', { type: 'button', class: `w-full border-2 border-dashed border-[${COLOR_NARANJA}] text-[${COLOR_NARANJA}] font-bold rounded-lg p-3 mb-2`, onclick: () => store.agregarInspector() }, ['+ Agregar inspector']),
            seccionLocalizacion,
            seccionDatos,
        ]),
    ]);
}
/**
 * Valida los campos obligatorios visibles del Paso 1. Devuelve las claves
 * de los campos que faltan (ver `esInvalido` en renderStep1) o [] si todo
 * está completo.
 */
export function validarStep1() {
    const { informacionGeneral } = store.getState().inspeccion;
    const { inspectores, localizacion, datosGenerales } = informacionGeneral;
    const faltantes = [];
    const hayInspectorCompleto = inspectores.some((i) => i.nombreApellido.trim() && i.cedula.trim());
    if (!hayInspectorCompleto)
        faltantes.push('inspectores');
    if (!localizacion.estado.trim())
        faltantes.push('estado');
    if (localizacion.estado.trim() && !localizacion.municipio.trim())
        faltantes.push('municipio');
    if (!localizacion.parroquia.trim())
        faltantes.push('parroquia');
    if (!localizacion.direccion.trim())
        faltantes.push('direccion');
    if (!datosGenerales.nombreONumero.trim())
        faltantes.push('nombreONumero');
    if (datosGenerales.numeroPersonas === null)
        faltantes.push('numeroPersonas');
    if (datosGenerales.numeroPisos === null)
        faltantes.push('numeroPisos');
    if (!datosGenerales.anioConstruccionNoSabe && datosGenerales.anioConstruccion === null)
        faltantes.push('anioConstruccion');
    if (datosGenerales.usoPredominante === 'Otro' && !(datosGenerales.usoPredominanteOtro ?? '').trim())
        faltantes.push('usoPredominanteOtro');
    if (datosGenerales.usoPredominante === 'Residencial multifamiliar' && datosGenerales.numeroApartamentosPorPiso === null)
        faltantes.push('numeroApartamentosPorPiso');
    if (datosGenerales.materialPredominante === 'Otro' && !(datosGenerales.materialPredominanteOtro ?? '').trim())
        faltantes.push('materialPredominanteOtro');
    return faltantes;
}
