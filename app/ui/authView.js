import { h, montar } from './helpers.js';
import { COLOR_NARANJA } from './components/tarjeta.js';
import { actualizarClaveRecuperacion, completarInvitacion, iniciarConProveedor, iniciarSesion, registrarCuenta, solicitarRecuperacion, traducirErrorAuth, } from '../services/auth.js';
const ETIQUETA_PROVEEDOR = {
    google: 'Continuar con Google',
    github: 'Continuar con GitHub',
    gitlab: 'Continuar con GitLab',
    bitbucket: 'Continuar con Bitbucket',
};
export function renderAuthView(contenedor, estadoInicial, alAutenticar) {
    const permitirRegistro = estadoInicial.settings ? !estadoInicial.settings.disableSignup : true;
    const proveedoresOAuth = ['google', 'github', 'gitlab', 'bitbucket'].filter((p) => Boolean(estadoInicial.settings?.providers?.[p]));
    let modo = estadoInicial.accionPendiente?.tipo === 'invite'
        ? 'invite'
        : estadoInicial.accionPendiente?.tipo === 'recovery'
            ? 'recovery'
            : 'login';
    let cargando = false;
    let errorMsg = estadoInicial.errorCallback || '';
    let infoMsg = estadoInicial.mensajeAviso || '';
    let nombre = '';
    let email = '';
    let password = '';
    let confirmarPassword = '';
    let verPassword = false;
    let verConfirmar = false;
    const esLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const iconoOjo = (visible) => visible
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const render = () => {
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
        const tabs = modo === 'login' || modo === 'signup'
            ? h('div', { class: 'grid grid-cols-2 bg-slate-100 rounded-xl p-1 mb-5' }, [
                h('button', {
                    type: 'button',
                    class: modo === 'login'
                        ? 'py-2 rounded-lg bg-white text-slate-800 font-extrabold text-xs shadow-sm'
                        : 'py-2 rounded-lg text-slate-500 font-bold text-xs',
                    onclick: () => {
                        modo = 'login';
                        errorMsg = '';
                        infoMsg = '';
                        render();
                    },
                }, ['Iniciar sesión']),
                permitirRegistro
                    ? h('button', {
                        type: 'button',
                        class: modo === 'signup'
                            ? 'py-2 rounded-lg bg-white text-slate-800 font-extrabold text-xs shadow-sm'
                            : 'py-2 rounded-lg text-slate-500 font-bold text-xs',
                        onclick: () => {
                            modo = 'signup';
                            errorMsg = '';
                            infoMsg = '';
                            render();
                        },
                    }, ['Crear cuenta'])
                    : h('span', { class: 'py-2 text-center text-slate-400 text-xs font-semibold' }, ['Solo por invitación']),
            ])
            : null;
        const alertaError = errorMsg
            ? h('div', { class: 'rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium mb-4 leading-relaxed' }, [
                errorMsg,
            ])
            : null;
        const alertaInfo = infoMsg
            ? h('div', { class: 'rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-medium mb-4 leading-relaxed' }, [
                infoMsg,
            ])
            : null;
        const avisoLocal = esLocal
            ? h('div', { class: 'rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 mb-4 leading-relaxed' }, [
                'Modo local detectado: Netlify Identity se valida únicamente en el sitio desplegado en Netlify (HTTPS).',
            ])
            : null;
        const campo = (label, inputEl) => h('div', { class: 'mb-3.5' }, [
            h('label', { class: 'block text-xs font-bold text-slate-700 mb-1.5' }, [label]),
            inputEl,
        ]);
        const claseInput = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none';
        const campoPassword = (label, valor, visible, onToggle, autocomplete, placeholder, onChange) => campo(label, h('div', { class: 'relative' }, [
            h('input', {
                type: visible ? 'text' : 'password',
                value: valor,
                autocomplete,
                placeholder,
                class: `${claseInput} pr-11`,
                oninput: (ev) => onChange(ev.target.value),
            }),
            h('button', {
                type: 'button',
                'aria-label': visible ? 'Ocultar contraseña' : 'Mostrar contraseña',
                title: visible ? 'Ocultar contraseña' : 'Mostrar contraseña',
                class: 'absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition',
                html: iconoOjo(visible),
                onclick: onToggle,
            }),
        ]));
        const manejarSubmit = async (ev) => {
            ev.preventDefault();
            if (cargando)
                return;
            errorMsg = '';
            infoMsg = '';
            if (modo === 'login') {
                if (!email.trim() || !password) {
                    errorMsg = 'Ingresa tu correo y contraseña.';
                    render();
                    return;
                }
                cargando = true;
                render();
                try {
                    const sesion = await iniciarSesion(email, password);
                    alAutenticar(sesion);
                }
                catch (err) {
                    errorMsg = traducirErrorAuth(err);
                    cargando = false;
                    render();
                }
                return;
            }
            if (modo === 'signup') {
                if (nombre.trim().length < 2) {
                    errorMsg = 'Ingresa tu nombre completo (mínimo 2 caracteres).';
                    render();
                    return;
                }
                if (!email.trim() || !email.includes('@')) {
                    errorMsg = 'Ingresa un correo electrónico válido.';
                    render();
                    return;
                }
                if (password.length < 6) {
                    errorMsg = 'La contraseña debe tener al menos 6 caracteres.';
                    render();
                    return;
                }
                if (password !== confirmarPassword) {
                    errorMsg = 'Las contraseñas no coinciden.';
                    render();
                    return;
                }
                cargando = true;
                render();
                try {
                    const res = await registrarCuenta(email, password, nombre);
                    if (res.sesion) {
                        alAutenticar(res.sesion, 'Cuenta creada. ¡Bienvenido!');
                    }
                    else {
                        modo = 'login';
                        password = '';
                        confirmarPassword = '';
                        infoMsg = 'Cuenta creada. Revisa tu correo electrónico y abre el enlace de confirmación para iniciar sesión.';
                        cargando = false;
                        render();
                    }
                }
                catch (err) {
                    errorMsg = traducirErrorAuth(err);
                    cargando = false;
                    render();
                }
                return;
            }
            if (modo === 'forgot') {
                if (!email.trim() || !email.includes('@')) {
                    errorMsg = 'Ingresa el correo electrónico de tu cuenta.';
                    render();
                    return;
                }
                cargando = true;
                render();
                try {
                    await solicitarRecuperacion(email);
                    infoMsg = 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.';
                    modo = 'login';
                }
                catch (err) {
                    errorMsg = traducirErrorAuth(err);
                }
                finally {
                    cargando = false;
                    render();
                }
                return;
            }
            if (modo === 'invite' && estadoInicial.accionPendiente?.tipo === 'invite') {
                if (password.length < 6) {
                    errorMsg = 'Elige una contraseña de al menos 6 caracteres.';
                    render();
                    return;
                }
                if (password !== confirmarPassword) {
                    errorMsg = 'Las contraseñas no coinciden.';
                    render();
                    return;
                }
                cargando = true;
                render();
                try {
                    const sesion = await completarInvitacion(estadoInicial.accionPendiente.token, password);
                    alAutenticar(sesion, 'Invitación aceptada. ¡Bienvenido!');
                }
                catch (err) {
                    errorMsg = traducirErrorAuth(err);
                    cargando = false;
                    render();
                }
                return;
            }
            if (modo === 'recovery') {
                if (password.length < 6) {
                    errorMsg = 'La nueva contraseña debe tener al menos 6 caracteres.';
                    render();
                    return;
                }
                if (password !== confirmarPassword) {
                    errorMsg = 'Las contraseñas no coinciden.';
                    render();
                    return;
                }
                cargando = true;
                render();
                try {
                    const sesion = await actualizarClaveRecuperacion(password);
                    alAutenticar(sesion, 'Contraseña actualizada correctamente.');
                }
                catch (err) {
                    errorMsg = traducirErrorAuth(err);
                    cargando = false;
                    render();
                }
            }
        };
        const campos = [];
        if (modo === 'invite') {
            campos.push(h('p', { class: 'text-sm font-extrabold text-slate-800 mb-1' }, ['Aceptar invitación']), h('p', { class: 'text-xs text-slate-500 mb-4' }, ['Define una contraseña para activar tu cuenta de inspector.']));
        }
        else if (modo === 'recovery') {
            campos.push(h('p', { class: 'text-sm font-extrabold text-slate-800 mb-1' }, ['Nueva contraseña']), h('p', { class: 'text-xs text-slate-500 mb-4' }, ['Ingresa y confirma tu nueva contraseña para continuar.']));
        }
        else if (modo === 'forgot') {
            campos.push(h('p', { class: 'text-sm font-extrabold text-slate-800 mb-1' }, ['Recuperar contraseña']), h('p', { class: 'text-xs text-slate-500 mb-4' }, ['Te enviaremos un enlace de recuperación a tu correo.']));
        }
        if (modo === 'signup') {
            campos.push(campo('Nombre completo', h('input', {
                type: 'text',
                value: nombre,
                autocomplete: 'name',
                placeholder: 'Ej: Ing. Mario Rendón',
                class: claseInput,
                oninput: (ev) => {
                    nombre = ev.target.value;
                },
            })));
        }
        if (modo === 'login' || modo === 'signup' || modo === 'forgot') {
            campos.push(campo('Correo electrónico', h('input', {
                type: 'email',
                value: email,
                autocomplete: 'email',
                placeholder: 'inspector@correo.com',
                class: claseInput,
                oninput: (ev) => {
                    email = ev.target.value;
                },
            })));
        }
        if (modo === 'login' || modo === 'signup' || modo === 'invite' || modo === 'recovery') {
            campos.push(campoPassword(modo === 'recovery' ? 'Nueva contraseña' : 'Contraseña', password, verPassword, () => {
                verPassword = !verPassword;
                render();
            }, modo === 'login' ? 'current-password' : 'new-password', 'Mínimo 6 caracteres', (v) => {
                password = v;
            }));
        }
        if (modo === 'signup' || modo === 'invite' || modo === 'recovery') {
            campos.push(campoPassword('Confirmar contraseña', confirmarPassword, verConfirmar, () => {
                verConfirmar = !verConfirmar;
                render();
            }, 'new-password', 'Repite la contraseña', (v) => {
                confirmarPassword = v;
            }));
        }
        const textoBoton = {
            login: cargando ? 'Ingresando...' : 'Iniciar sesión',
            signup: cargando ? 'Creando cuenta...' : 'Crear cuenta',
            forgot: cargando ? 'Enviando enlace...' : 'Enviar enlace de recuperación',
            invite: cargando ? 'Activando cuenta...' : 'Activar cuenta',
            recovery: cargando ? 'Guardando...' : 'Guardar nueva contraseña',
        };
        const botonPrincipal = h('button', {
            type: 'submit',
            disabled: cargando,
            class: `w-full bg-[${COLOR_NARANJA}] hover:bg-[#EA580C] disabled:opacity-60 text-white font-extrabold py-3.5 rounded-full text-sm mt-2 transition`,
        }, [textoBoton[modo]]);
        const enlaceSecundario = modo === 'login'
            ? h('div', { class: 'text-center mt-4' }, [
                h('button', {
                    type: 'button',
                    class: 'text-xs font-bold text-slate-500 hover:text-orange-600 underline',
                    onclick: () => {
                        modo = 'forgot';
                        errorMsg = '';
                        infoMsg = '';
                        render();
                    },
                }, ['¿Olvidaste tu contraseña?']),
            ])
            : modo === 'forgot'
                ? h('div', { class: 'text-center mt-4' }, [
                    h('button', {
                        type: 'button',
                        class: 'text-xs font-bold text-slate-500 hover:text-orange-600 underline',
                        onclick: () => {
                            modo = 'login';
                            errorMsg = '';
                            infoMsg = '';
                            render();
                        },
                    }, ['← Volver a iniciar sesión']),
                ])
                : null;
        const bloqueOAuth = (modo === 'login' || modo === 'signup') && proveedoresOAuth.length > 0
            ? h('div', { class: 'mt-5 pt-4 border-t border-slate-100 space-y-2' }, [
                h('p', { class: 'text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2' }, [
                    'O continúa con',
                ]),
                ...proveedoresOAuth.map((prov) => h('button', {
                    type: 'button',
                    class: 'w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition',
                    onclick: () => iniciarConProveedor(prov),
                }, [ETIQUETA_PROVEEDOR[prov] || `Continuar con ${prov}`])),
            ])
            : null;
        const pagina = h('div', {}, [
            cintillo,
            hero,
            h('div', { class: 'p-5' }, [
                h('div', { class: 'mb-4 text-center' }, [
                    h('p', { class: 'text-xs font-bold uppercase tracking-wider text-slate-400' }, ['Acceso de inspectores']),
                    h('p', { class: 'text-xs text-slate-500 mt-1' }, [
                        'Inicia sesión con señal antes de salir a campo; luego podrás trabajar 100% sin conexión.',
                    ]),
                ]),
                avisoLocal,
                tabs,
                alertaError,
                alertaInfo,
                h('form', { onsubmit: manejarSubmit }, [...campos, botonPrincipal]),
                enlaceSecundario,
                bloqueOAuth,
                h('p', { class: 'text-center text-slate-300 text-xs mt-8' }, [
                    `© ${new Date().getFullYear()} Ing. Mario Rendón · Funciona 100% sin conexión`,
                ]),
            ]),
        ]);
        montar(contenedor, pagina);
    };
    render();
}
