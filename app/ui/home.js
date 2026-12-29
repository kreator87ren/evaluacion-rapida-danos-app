import { h, montar } from './helpers.js';
import { store } from '../store/store.js';
import { listarInspecciones, obtenerInspeccion, eliminarInspeccion } from '../storage/repository.js';
import { COLORES_ETIQUETA } from '../logic/constants.js';
import { COLOR_NARANJA } from './components/tarjeta.js';
import { imprimirPlanilla, imprimirEtiqueta } from '../services/print.js';
import { descargarCsv } from '../services/exportCsv.js';
import { eliminarInspeccionNube, listarInspeccionesNube, obtenerInspeccionNube, obtenerResumenNube, sincronizarInspeccion, sincronizarPendientes, } from '../services/cloudSync.js';
/** Modal de confirmación antes de borrar una inspección definitivamente. */
function confirmarEliminar(titulo, mensaje, alConfirmar) {
    const cerrar = () => overlay.remove();
    const overlay = h('div', { class: 'fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-6' }, [
        h('div', { class: 'bg-white rounded-2xl p-5 max-w-sm w-full' }, [
            h('p', { class: 'text-lg font-extrabold text-slate-800 mb-2' }, [titulo]),
            h('p', { class: 'text-slate-600 text-sm leading-relaxed mb-5' }, [mensaje]),
            h('div', { class: 'flex gap-2.5' }, [
                h('button', { type: 'button', class: 'flex-1 py-2.5 rounded-full bg-slate-100 text-slate-600 font-bold text-sm', onclick: cerrar }, ['Cancelar']),
                h('button', {
                    type: 'button',
                    class: 'flex-1 py-2.5 rounded-full bg-red-600 text-white font-bold text-sm',
                    onclick: () => {
                        cerrar();
                        alConfirmar();
                    },
                }, ['Eliminar']),
            ]),
        ]),
    ]);
    document.body.appendChild(overlay);
}
/** Modal con acciones sobre una planilla descargada desde la nube. */
function abrirModalInspeccionNube(resumenItem, completa, puedeEliminar, callbacks) {
    const cerrar = () => overlay.remove();
    const colores = resumenItem.etiqueta ? COLORES_ETIQUETA[resumenItem.etiqueta] : null;
    const ubicacionTexto = [resumenItem.estadoGeo, resumenItem.municipio, resumenItem.parroquia]
        .filter(Boolean)
        .join(' · ');
    const overlay = h('div', {
        class: 'fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4',
        onclick: cerrar,
    }, [
        h('div', {
            class: 'bg-white rounded-2xl p-5 max-w-sm w-full space-y-4 shadow-xl',
            onclick: (e) => e.stopPropagation(),
        }, [
            h('div', { class: 'flex items-start justify-between gap-2' }, [
                h('div', { class: 'min-w-0' }, [
                    h('p', { class: 'text-xs font-extrabold uppercase tracking-wider text-slate-400' }, [
                        `${resumenItem.planillaNumero} · ${resumenItem.tipoEvento}`,
                    ]),
                    h('h3', { class: 'text-base font-extrabold text-slate-800 leading-snug mt-0.5' }, [
                        resumenItem.nombreEdificacion,
                    ]),
                ]),
                h('button', {
                    type: 'button',
                    'aria-label': 'Cerrar',
                    class: 'w-8 h-8 rounded-full bg-slate-100 text-slate-500 font-bold flex-shrink-0',
                    onclick: cerrar,
                }, ['✕']),
            ]),
            colores
                ? h('div', {
                    class: 'rounded-xl px-3.5 py-2.5 text-center font-extrabold text-xs',
                    style: `background:${colores.fondo};color:${colores.texto}`,
                }, [`ETIQUETA ${resumenItem.etiqueta} · ${completa.resultados.dictamen.accesoPermitido || ''}`])
                : '',
            h('div', { class: 'rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1' }, [
                ubicacionTexto ? h('p', {}, [h('strong', { class: 'text-slate-800' }, ['Ubicación: ']), ubicacionTexto]) : '',
                resumenItem.direccion
                    ? h('p', {}, [h('strong', { class: 'text-slate-800' }, ['Dirección: ']), resumenItem.direccion])
                    : '',
                h('p', {}, [
                    h('strong', { class: 'text-slate-800' }, ['Inspección: ']),
                    resumenItem.fechaInspeccion || 'Sin fecha',
                ]),
                h('p', {}, [
                    h('strong', { class: 'text-slate-800' }, ['Subido por: ']),
                    `${resumenItem.subidoPorNombre}${resumenItem.subidoPorEmail ? ` (${resumenItem.subidoPorEmail})` : ''}`,
                ]),
                resumenItem.latitud !== null && resumenItem.longitud !== null
                    ? h('p', {}, [
                        h('strong', { class: 'text-slate-800' }, ['GPS: ']),
                        `${resumenItem.latitud.toFixed(5)}, ${resumenItem.longitud.toFixed(5)} `,
                        h('a', {
                            href: `https://www.google.com/maps?q=${resumenItem.latitud},${resumenItem.longitud}`,
                            target: '_blank',
                            rel: 'noopener noreferrer',
                            class: 'text-sky-700 font-bold underline',
                        }, ['Mapa ↗']),
                    ])
                    : '',
            ]),
            h('div', { class: 'space-y-2' }, [
                h('button', {
                    type: 'button',
                    class: `w-full py-2.5 rounded-full bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white font-extrabold text-xs`,
                    onclick: () => {
                        cerrar();
                        callbacks.alAbrirEnWizard(completa);
                    },
                }, ['📋 Abrir planilla completa']),
                h('div', { class: 'grid grid-cols-3 gap-2' }, [
                    h('button', {
                        type: 'button',
                        class: 'py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs',
                        onclick: () => imprimirPlanilla(completa),
                    }, ['📄 PDF']),
                    h('button', {
                        type: 'button',
                        class: 'py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs',
                        onclick: () => imprimirEtiqueta(completa),
                    }, ['🏷️ Etiqueta']),
                    h('button', {
                        type: 'button',
                        class: 'py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs',
                        onclick: () => descargarCsv(completa),
                    }, ['📊 CSV']),
                ]),
                puedeEliminar
                    ? h('button', {
                        type: 'button',
                        class: 'w-full py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs mt-1',
                        onclick: () => {
                            cerrar();
                            confirmarEliminar('¿Eliminar de la nube?', `"${resumenItem.planillaNumero} — ${resumenItem.nombreEdificacion}" se eliminará del servidor central para todo el equipo.`, () => callbacks.alEliminarNube(resumenItem.id));
                        },
                    }, ['🗑️ Eliminar de la nube'])
                    : '',
            ]),
        ]),
    ]);
    document.body.appendChild(overlay);
}
function etiquetaEstadoSync(item) {
    switch (item.estadoSync) {
        case 'sincronizada':
            return { texto: '☁️ Sincronizada', clase: 'text-emerald-700 font-bold' };
        case 'pendiente_sync':
        case 'completa':
            return { texto: '⏳ Pendiente de subir', clase: 'text-amber-700 font-bold' };
        case 'error_sync':
            return { texto: '⚠️ Error al subir', clase: 'text-red-600 font-bold' };
        default:
            return { texto: 'Borrador local', clase: 'text-slate-400' };
    }
}
/** Pantalla inicial: inspecciones locales offline + pestaña Nube (equipo) sincronizada. */
export async function renderHome(contenedor, alAbrirWizard, usuario, alCerrarSesion, avisoInicial) {
    let pestana = 'local';
    let locales = await listarInspecciones().catch(() => []);
    let nube = [];
    let resumenNube = null;
    let filtroEtiqueta = '';
    let busquedaNube = '';
    let soloMias = false;
    let cargandoNube = false;
    let errorNube = '';
    let sincronizandoTodo = false;
    let sincronizandoId = null;
    let bannerMsg = avisoInicial || '';
    let bannerTipo = 'ok';
    let timerBusqueda = null;
    const recargarLocales = async () => {
        locales = await listarInspecciones().catch(() => []);
    };
    const cargarNube = async () => {
        cargandoNube = true;
        errorNube = '';
        pintar();
        try {
            const [resResumen, resLista] = await Promise.all([
                obtenerResumenNube(),
                listarInspeccionesNube({
                    etiqueta: filtroEtiqueta,
                    q: busquedaNube,
                    mias: soloMias,
                }),
            ]);
            resumenNube = resResumen;
            nube = resLista.inspecciones;
        }
        catch (err) {
            errorNube = err instanceof Error ? err.message : 'No se pudieron cargar las inspecciones de la nube.';
        }
        finally {
            cargandoNube = false;
            pintar();
        }
    };
    const subirUna = async (item) => {
        if (sincronizandoId)
            return;
        sincronizandoId = item.id;
        bannerMsg = '';
        pintar();
        try {
            const completa = (await obtenerInspeccion(item.id)) || item;
            await sincronizarInspeccion(completa);
            await recargarLocales();
            bannerTipo = 'ok';
            bannerMsg = `Planilla ${item.encabezado.planillaNumero} sincronizada en la nube.`;
        }
        catch (err) {
            bannerTipo = 'error';
            bannerMsg = err instanceof Error ? err.message : 'No se pudo subir la planilla.';
        }
        finally {
            sincronizandoId = null;
            pintar();
        }
    };
    const subirPendientes = async () => {
        if (sincronizandoTodo)
            return;
        sincronizandoTodo = true;
        bannerMsg = '';
        pintar();
        try {
            const res = await sincronizarPendientes(false);
            await recargarLocales();
            if (res.fallidas === 0 && res.subidas > 0) {
                bannerTipo = 'ok';
                bannerMsg = `Se sincronizaron ${res.subidas} planilla(s) en la nube.`;
            }
            else if (res.subidas > 0 && res.fallidas > 0) {
                bannerTipo = 'error';
                bannerMsg = `Se subieron ${res.subidas} y fallaron ${res.fallidas}: ${res.ultimoError || ''}`;
            }
            else if (res.fallidas > 0) {
                bannerTipo = 'error';
                bannerMsg = res.ultimoError || 'No se pudieron sincronizar las planillas pendientes.';
            }
            else {
                bannerTipo = 'ok';
                bannerMsg = 'Todas tus planillas cerradas ya están sincronizadas.';
            }
        }
        finally {
            sincronizandoTodo = false;
            pintar();
        }
    };
    const abrirItemNube = async (item) => {
        bannerMsg = '';
        try {
            const completa = await obtenerInspeccionNube(item.id);
            const puedeEliminar = Boolean(usuario && (usuario.id === item.subidoPorId || usuario.roles.includes('admin')));
            abrirModalInspeccionNube(item, completa, puedeEliminar, {
                alAbrirEnWizard: (insp) => {
                    store.cargarInspeccion(insp);
                    alAbrirWizard();
                },
                alEliminarNube: async (id) => {
                    try {
                        await eliminarInspeccionNube(id);
                        bannerTipo = 'ok';
                        bannerMsg = 'Inspección eliminada de la nube.';
                        await cargarNube();
                    }
                    catch (err) {
                        bannerTipo = 'error';
                        bannerMsg = err instanceof Error ? err.message : 'No se pudo eliminar de la nube.';
                        pintar();
                    }
                },
            });
        }
        catch (err) {
            bannerTipo = 'error';
            bannerMsg = err instanceof Error ? err.message : 'No se pudo abrir la inspección desde la nube.';
            pintar();
        }
    };
    const pintarLocales = () => {
        const pendientes = locales.filter((i) => i.estadoSync === 'pendiente_sync' || i.estadoSync === 'completa' || i.estadoSync === 'error_sync').length;
        const barraPendientes = pendientes > 0
            ? h('div', { class: 'flex items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 mb-4' }, [
                h('p', { class: 'text-xs font-bold text-amber-900' }, [
                    `${pendientes} planilla${pendientes > 1 ? 's' : ''} pendiente${pendientes > 1 ? 's' : ''} de subir`,
                ]),
                h('button', {
                    type: 'button',
                    disabled: sincronizandoTodo,
                    class: 'flex-shrink-0 px-3 py-1.5 rounded-full bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-extrabold text-xs',
                    onclick: subirPendientes,
                }, [sincronizandoTodo ? 'Subiendo…' : '☁️ Sincronizar']),
            ])
            : '';
        const lista = locales.length === 0
            ? h('p', { class: 'text-center text-slate-400 mt-8 text-sm' }, [
                'Aún no hay inspecciones guardadas en este dispositivo.',
            ])
            : h('div', { class: 'flex flex-col gap-2.5' }, locales.map((item) => {
                const colores = item.resultados.dictamen.etiqueta
                    ? COLORES_ETIQUETA[item.resultados.dictamen.etiqueta]
                    : null;
                const syncInfo = etiquetaEstadoSync(item);
                const subiendoEsta = sincronizandoId === item.id;
                return h('div', { class: 'flex items-center gap-1.5 bg-slate-50 rounded-xl p-3.5' }, [
                    h('button', {
                        type: 'button',
                        class: 'flex-1 flex items-center justify-between text-left min-w-0',
                        onclick: async () => {
                            const completa = await obtenerInspeccion(item.id);
                            if (completa) {
                                store.cargarInspeccion(completa);
                                alAbrirWizard();
                            }
                        },
                    }, [
                        h('div', { class: 'flex-1 min-w-0' }, [
                            h('p', { class: 'font-bold text-slate-800 text-sm truncate' }, [
                                `${item.encabezado.planillaNumero} — ${item.informacionGeneral.datosGenerales.nombreONumero || '(sin nombre)'}`,
                            ]),
                            h('p', { class: 'text-xs mt-1 flex flex-wrap items-center gap-1.5' }, [
                                h('span', { class: 'text-slate-400' }, [item.encabezado.fechaInspeccion]),
                                h('span', { class: 'text-slate-300' }, ['·']),
                                h('span', { class: syncInfo.clase }, [syncInfo.texto]),
                            ]),
                        ]),
                        colores
                            ? h('span', {
                                class: 'px-2.5 py-1 rounded-full text-[11px] font-extrabold ml-2 flex-shrink-0',
                                style: `background:${colores.fondo};color:${colores.texto}`,
                            }, [item.resultados.dictamen.etiqueta])
                            : '',
                    ]),
                    h('button', {
                        type: 'button',
                        disabled: subiendoEsta,
                        title: item.estadoSync === 'sincronizada' ? 'Volver a sincronizar en la nube' : 'Subir a la nube',
                        'aria-label': 'Subir inspección a la nube',
                        class: `flex-shrink-0 w-9 h-9 rounded-full text-sm font-bold flex items-center justify-center ${item.estadoSync === 'sincronizada'
                            ? 'text-emerald-600 hover:bg-emerald-100'
                            : 'text-sky-700 bg-sky-50 hover:bg-sky-100'}`,
                        onclick: () => subirUna(item),
                    }, [subiendoEsta ? '…' : '☁️']),
                    h('button', {
                        type: 'button',
                        class: 'flex-shrink-0 w-9 h-9 rounded-full text-red-600 text-base hover:bg-red-50 flex items-center justify-center',
                        'aria-label': 'Eliminar inspección local',
                        onclick: () => confirmarEliminar('¿Eliminar esta inspección?', `"${item.informacionGeneral.datosGenerales.nombreONumero || item.encabezado.planillaNumero}" se borrará de este dispositivo de forma permanente.`, async () => {
                            await eliminarInspeccion(item.id).catch(() => { });
                            await recargarLocales();
                            pintar();
                        }),
                    }, ['🗑️']),
                ]);
            }));
        return h('div', {}, [barraPendientes, lista]);
    };
    const pintarNube = () => {
        const r = resumenNube;
        const pillEtiqueta = (etiqueta, label, count) => {
            const activo = filtroEtiqueta === etiqueta;
            const col = COLORES_ETIQUETA[etiqueta];
            return h('button', {
                type: 'button',
                class: `flex-1 rounded-xl p-2 text-center border transition ${activo ? 'ring-2 ring-slate-800' : 'border-transparent'}`,
                style: `background:${col.fondo};color:${col.texto}`,
                onclick: () => {
                    filtroEtiqueta = activo ? '' : etiqueta;
                    cargarNube();
                },
            }, [
                h('p', { class: 'text-lg font-black leading-none' }, [String(count)]),
                h('p', { class: 'text-[10px] font-extrabold mt-1 tracking-wide' }, [label]),
            ]);
        };
        const resumenCards = h('div', { class: 'space-y-2 mb-3.5' }, [
            h('div', { class: 'flex items-center justify-between text-xs' }, [
                h('span', { class: 'font-extrabold text-slate-700' }, [
                    `Total en la nube: ${r ? r.total : '—'}${r && r.inspectoresActivos ? ` · ${r.inspectoresActivos} inspector${r.inspectoresActivos > 1 ? 'es' : ''}` : ''}`,
                ]),
                h('button', {
                    type: 'button',
                    class: 'font-bold text-sky-700 hover:underline',
                    onclick: () => cargarNube(),
                }, ['↻ Actualizar']),
            ]),
            h('div', { class: 'flex gap-2' }, [
                pillEtiqueta('VERDE', 'VERDE', r?.porEtiqueta.VERDE ?? 0),
                pillEtiqueta('AMARILLA', 'AMARILLA', r?.porEtiqueta.AMARILLA ?? 0),
                pillEtiqueta('ROJA', 'ROJA', r?.porEtiqueta.ROJA ?? 0),
            ]),
        ]);
        const barraFiltros = h('div', { class: 'flex gap-2 mb-3.5' }, [
            h('input', {
                type: 'search',
                value: busquedaNube,
                placeholder: 'Buscar planilla, edificio, municipio o inspector…',
                class: 'flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none',
                oninput: (ev) => {
                    busquedaNube = ev.target.value;
                    if (timerBusqueda)
                        window.clearTimeout(timerBusqueda);
                    timerBusqueda = window.setTimeout(() => cargarNube(), 300);
                },
            }),
            h('button', {
                type: 'button',
                class: `px-3 py-2 rounded-xl border text-xs font-bold flex-shrink-0 ${soloMias
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-200'}`,
                onclick: () => {
                    soloMias = !soloMias;
                    cargarNube();
                },
            }, ['Solo mías']),
        ]);
        let contenidoLista;
        if (cargandoNube) {
            contenidoLista = h('div', { class: 'space-y-2.5' }, [
                h('div', { class: 'h-16 rounded-xl bg-slate-100 animate-pulse' }),
                h('div', { class: 'h-16 rounded-xl bg-slate-100 animate-pulse' }),
            ]);
        }
        else if (errorNube) {
            contenidoLista = h('div', { class: 'rounded-xl bg-red-50 border border-red-200 p-4 text-center space-y-2' }, [
                h('p', { class: 'text-xs font-bold text-red-700' }, [errorNube]),
                h('button', {
                    type: 'button',
                    class: 'px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold',
                    onclick: () => cargarNube(),
                }, ['Reintentar']),
            ]);
        }
        else if (nube.length === 0) {
            contenidoLista = h('p', { class: 'text-center text-slate-400 text-xs mt-8 leading-relaxed' }, [
                filtroEtiqueta || busquedaNube || soloMias
                    ? 'No hay planillas en la nube que coincidan con estos filtros.'
                    : 'Aún no hay inspecciones sincronizadas en la nube. Finaliza o sube una planilla desde "En este dispositivo".',
            ]);
        }
        else {
            contenidoLista = h('div', { class: 'flex flex-col gap-2.5' }, nube.map((item) => {
                const colores = item.etiqueta ? COLORES_ETIQUETA[item.etiqueta] : null;
                const loc = [item.estadoGeo, item.municipio].filter(Boolean).join(', ');
                return h('button', {
                    type: 'button',
                    class: 'w-full text-left bg-slate-50 hover:bg-slate-100/80 rounded-xl p-3.5 flex items-center justify-between gap-2 transition',
                    onclick: () => abrirItemNube(item),
                }, [
                    h('div', { class: 'flex-1 min-w-0' }, [
                        h('p', { class: 'font-bold text-slate-800 text-sm truncate' }, [
                            `${item.planillaNumero} — ${item.nombreEdificacion}`,
                        ]),
                        h('p', { class: 'text-slate-500 text-xs mt-0.5 truncate' }, [
                            `${item.fechaInspeccion}${loc ? ` · ${loc}` : ''}`,
                        ]),
                        h('p', { class: 'text-slate-400 text-[11px] mt-0.5 truncate' }, [
                            `Por ${item.subidoPorNombre}${item.numFotos ? ` · 📷 ${item.numFotos}` : ''}`,
                        ]),
                    ]),
                    colores
                        ? h('span', {
                            class: 'px-2.5 py-1 rounded-full text-[11px] font-extrabold flex-shrink-0',
                            style: `background:${colores.fondo};color:${colores.texto}`,
                        }, [item.etiqueta])
                        : h('span', { class: 'px-2 py-1 rounded-full text-[11px] font-bold bg-slate-200 text-slate-600 flex-shrink-0' }, ['Sin dictamen']),
                ]);
            }));
        }
        return h('div', {}, [resumenCards, barraFiltros, contenidoLista]);
    };
    const pintar = () => {
        const cintillo = h('div', { class: 'fv-cintillo' }, [
            h('img', {
                src: './assets/cintillo-institucional.png',
                alt: 'Ministerio del Poder Popular para Ciencia y Tecnología · FUNVISIS',
            }),
        ]);
        const hero = h('div', { class: 'fv-hero' }, [
            h('h1', {}, ['Evaluación Rápida de Daños']),
            h('p', {}, ['DEPARTAMENTO DE INGENIERÍA SÍSMICA']),
        ]);
        const barraUsuario = usuario
            ? h('div', { class: 'flex items-center justify-between gap-2 px-5 py-2.5 bg-slate-50 border-b border-slate-100' }, [
                h('div', { class: 'min-w-0' }, [
                    h('p', { class: 'text-xs font-extrabold text-slate-700 truncate' }, [usuario.nombre]),
                    h('p', { class: 'text-[11px] text-slate-400 truncate' }, [
                        usuario.offline ? `${usuario.email} · Sesión offline` : usuario.email,
                    ]),
                ]),
                alCerrarSesion
                    ? h('button', {
                        type: 'button',
                        class: 'flex-shrink-0 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-200 font-bold text-xs transition',
                        onclick: alCerrarSesion,
                    }, ['Salir'])
                    : '',
            ])
            : '';
        const banner = bannerMsg
            ? h('div', {
                class: bannerTipo === 'ok'
                    ? 'rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 mb-4'
                    : 'rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700 mb-4',
            }, [bannerMsg])
            : '';
        const tabs = h('div', { class: 'grid grid-cols-2 bg-slate-100 rounded-xl p-1 mb-4' }, [
            h('button', {
                type: 'button',
                class: pestana === 'local'
                    ? 'py-2 rounded-lg bg-white text-slate-800 font-extrabold text-xs shadow-sm'
                    : 'py-2 rounded-lg text-slate-500 font-bold text-xs',
                onclick: async () => {
                    pestana = 'local';
                    await recargarLocales();
                    pintar();
                },
            }, [`📱 Dispositivo (${locales.length})`]),
            h('button', {
                type: 'button',
                class: pestana === 'nube'
                    ? 'py-2 rounded-lg bg-white text-slate-800 font-extrabold text-xs shadow-sm'
                    : 'py-2 rounded-lg text-slate-500 font-bold text-xs',
                onclick: () => {
                    pestana = 'nube';
                    cargarNube();
                },
            }, [`☁️ Nube · Equipo${resumenNube ? ` (${resumenNube.total})` : ''}`]),
        ]);
        const pagina = h('div', {}, [
            cintillo,
            hero,
            barraUsuario,
            h('div', { class: 'p-5' }, [
                banner,
                h('button', {
                    type: 'button',
                    class: `w-full bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] text-white font-extrabold py-3.5 rounded-full mb-4`,
                    onclick: async () => {
                        await store.iniciarNuevaInspeccion();
                        alAbrirWizard();
                    },
                }, ['+ Nueva inspección']),
                tabs,
                pestana === 'local' ? pintarLocales() : pintarNube(),
                h('p', { class: 'text-center text-slate-300 text-xs mt-10' }, [
                    `© ${new Date().getFullYear()} Ing. Mario Rendón · Funciona 100% sin conexión`,
                ]),
            ]),
        ]);
        montar(contenedor, pagina);
    };
    pintar();
}
