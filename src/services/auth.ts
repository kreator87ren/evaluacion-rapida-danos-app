import {
  acceptInvite,
  getSettings,
  getUser,
  handleAuthCallback,
  login,
  logout,
  oauthLogin,
  requestPasswordRecovery,
  signup,
  updateUser,
  type AuthProvider,
  type Settings,
  type User,
} from '../vendor/netlify-identity.js';

export interface UsuarioSesion {
  id: string;
  email: string;
  nombre: string;
  roles: string[];
  offline: boolean;
  actualizadoEn: string;
}

export interface EstadoInicialAuth {
  usuario: UsuarioSesion | null;
  settings: Settings | null;
  accionPendiente?: { tipo: 'invite'; token: string } | { tipo: 'recovery' };
  mensajeAviso?: string;
  errorCallback?: string;
}

const STORAGE_KEY = 'funvisis_evr_sesion_v1';

function normalizarUsuario(user: User, offline = false): UsuarioSesion {
  const fullName =
    (typeof user.userMetadata?.full_name === 'string' && user.userMetadata.full_name.trim()) ||
    (typeof user.name === 'string' && user.name.trim()) ||
    '';
  const email = user.email || '';
  return {
    id: user.id,
    email,
    nombre: fullName || (email ? email.split('@')[0] : 'Inspector'),
    roles: Array.isArray(user.roles) ? user.roles : [],
    offline,
    actualizadoEn: new Date().toISOString(),
  };
}

function guardarSesionLocal(sesion: UsuarioSesion): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sesion, offline: false }));
  } catch {
    // Si el almacenamiento está lleno o restringido, seguimos con la sesión en memoria.
  }
}

export function leerSesionLocal(): UsuarioSesion | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.id !== 'string') return null;
    return {
      id: parsed.id,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      nombre: typeof parsed.nombre === 'string' ? parsed.nombre : 'Inspector',
      roles: Array.isArray(parsed.roles) ? parsed.roles : [],
      offline: true,
      actualizadoEn: typeof parsed.actualizadoEn === 'string' ? parsed.actualizadoEn : '',
    };
  } catch {
    return null;
  }
}

function limpiarSesionLocal(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorar
  }
}

/** Extrae código HTTP y mensaje real incluso cuando gotrue-js los envuelve en err.cause. */
function extraerDetalleErrorAuth(err: unknown): { status?: number; texto: string } {
  const e = err as any;
  const cause = e?.cause;
  const status: number | undefined =
    typeof e?.status === 'number'
      ? e.status
      : typeof cause?.status === 'number'
        ? cause.status
        : undefined;

  const candidatos = [
    cause?.json?.error_description,
    cause?.json?.msg,
    cause?.json?.error,
    cause?.message,
    e?.message,
  ];
  const texto = candidatos.find((c) => typeof c === 'string' && c.trim().length > 0)?.trim() || '';
  return { status, texto };
}

/** Traduce errores comunes de Netlify Identity / GoTrue a mensajes claros en español. */
export function traducirErrorAuth(err: unknown): string {
  const { status, texto: raw } = extraerDetalleErrorAuth(err);
  const lower = raw.toLowerCase();

  if (status === 404 || lower.includes('404') || lower.includes('not found') || lower.includes('identity is not available')) {
    const esLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (esLocal) {
      return 'Netlify Identity solo funciona en el sitio desplegado en Netlify (HTTPS), no en localhost.';
    }
    return 'Netlify Identity aún no está activado en este sitio (HTTP 404). Actívalo en app.netlify.com/projects/jovial-stardust-00a1a8/identity → Enable Identity.';
  }
  if (lower.includes('invalid login credentials') || lower.includes('invalid_grant') || lower.includes('no user found')) {
    return 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Tu correo aún no está confirmado. Revisa tu bandeja de entrada y abre el enlace de confirmación.';
  }
  if (lower.includes('already registered') || lower.includes('user already exists') || lower.includes('a user with this email')) {
    return 'Ya existe una cuenta registrada con ese correo electrónico. Prueba iniciar sesión.';
  }
  if (lower.includes('signups not allowed') || lower.includes('signup is disabled') || lower.includes('signups not enabled')) {
    return 'El registro abierto está desactivado en Netlify Identity. Actívalo en Registration → Open o solicita una invitación.';
  }
  if (lower.includes('password should be at least') || lower.includes('at least 6')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (!navigator.onLine || lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Sin conexión a internet. Necesitas señal para iniciar sesión o crear cuenta por primera vez.';
  }
  if (raw) {
    return status ? `${raw} (HTTP ${status})` : raw;
  }
  return status
    ? `Error de autenticación (HTTP ${status}). Verifica la configuración de Netlify Identity.`
    : 'Ocurrió un error al autenticar. Intenta nuevamente.';
}

/**
 * Inicializa la autenticación al abrir la app:
 * 1. Procesa callbacks de Netlify Identity en el hash de la URL (confirmación, OAuth, recuperación, invitación).
 * 2. Verifica la sesión activa en Netlify Identity; si no hay conexión en campo, mantiene la sesión guardada localmente.
 * 3. Consulta getSettings() para detectar proveedores habilitados y preferencias de registro.
 */
export async function inicializarAuth(): Promise<EstadoInicialAuth> {
  let settings: Settings | null = null;
  let accionPendiente: EstadoInicialAuth['accionPendiente'];
  let mensajeAviso: string | undefined;
  let errorCallback: string | undefined;
  let usuarioOnline: UsuarioSesion | null = null;

  // 1. Procesar tokens de callback en el hash (#confirmation_token, #recovery_token, #invite_token, OAuth)
  if (navigator.onLine) {
    try {
      const cb = await handleAuthCallback();
      if (cb) {
        if (cb.type === 'invite' && cb.token) {
          accionPendiente = { tipo: 'invite', token: cb.token };
        } else if (cb.type === 'recovery') {
          accionPendiente = { tipo: 'recovery' };
          if (cb.user) {
            usuarioOnline = normalizarUsuario(cb.user, false);
            guardarSesionLocal(usuarioOnline);
          }
        } else if (cb.user) {
          usuarioOnline = normalizarUsuario(cb.user, false);
          guardarSesionLocal(usuarioOnline);
          if (cb.type === 'confirmation') {
            mensajeAviso = 'Correo confirmado correctamente. ¡Bienvenido!';
          } else if (cb.type === 'email_change') {
            mensajeAviso = 'Correo actualizado correctamente.';
          }
        }
      }
    } catch (err) {
      errorCallback = traducirErrorAuth(err);
    }

    // 2. Consultar settings reales del proyecto (sin hardcodear proveedores OAuth)
    try {
      settings = await getSettings();
    } catch {
      settings = null;
    }

    // 3. Consultar usuario actual si aún no lo obtuvimos del callback
    if (!usuarioOnline) {
      try {
        const current = await getUser();
        if (current) {
          usuarioOnline = normalizarUsuario(current, false);
          guardarSesionLocal(usuarioOnline);
        }
      } catch {
        // Si falló por red intermitente, caeremos al fallback offline abajo.
      }
    }
  }

  if (accionPendiente) {
    return { usuario: usuarioOnline, settings, accionPendiente, mensajeAviso, errorCallback };
  }

  if (usuarioOnline) {
    return { usuario: usuarioOnline, settings, mensajeAviso, errorCallback };
  }

  // Continuidad offline en campo: si ya inició sesión previamente en este dispositivo
  // y ahora no hay conexión (o Identity no respondió por red), conservamos acceso offline.
  const local = leerSesionLocal();
  if (local && (!navigator.onLine || !settings)) {
    return { usuario: local, settings, mensajeAviso, errorCallback };
  }

  // Si estamos online, Identity respondió correctamente y no hay sesión activa, limpiamos caché vieja.
  if (navigator.onLine && settings) {
    limpiarSesionLocal();
  }

  return { usuario: null, settings, mensajeAviso, errorCallback };
}

export async function iniciarSesion(email: string, password: string): Promise<UsuarioSesion> {
  const user = await login(email.trim(), password);
  const sesion = normalizarUsuario(user, false);
  guardarSesionLocal(sesion);
  return sesion;
}

export async function registrarCuenta(
  email: string,
  password: string,
  nombreCompleto: string
): Promise<{ sesion: UsuarioSesion | null; requiereConfirmacion: boolean }> {
  const user = await signup(email.trim(), password, {
    full_name: nombreCompleto.trim(),
  });

  // Si autoconfirm está activo, Netlify Identity ya dejó al usuario logueado.
  const activo = await getUser().catch(() => null);
  if (activo || user.confirmedAt) {
    const sesion = normalizarUsuario(activo || user, false);
    guardarSesionLocal(sesion);
    return { sesion, requiereConfirmacion: false };
  }

  return { sesion: null, requiereConfirmacion: true };
}

export async function solicitarRecuperacion(email: string): Promise<void> {
  await requestPasswordRecovery(email.trim());
}

export async function completarInvitacion(token: string, password: string): Promise<UsuarioSesion> {
  const user = await acceptInvite(token, password);
  const sesion = normalizarUsuario(user, false);
  guardarSesionLocal(sesion);
  return sesion;
}

export async function actualizarClaveRecuperacion(nuevaPassword: string): Promise<UsuarioSesion> {
  const user = await updateUser({ password: nuevaPassword });
  const sesion = normalizarUsuario(user, false);
  guardarSesionLocal(sesion);
  return sesion;
}

export function iniciarConProveedor(proveedor: AuthProvider): void {
  oauthLogin(proveedor);
}

export async function cerrarSesion(): Promise<void> {
  limpiarSesionLocal();
  try {
    await logout();
  } catch {
    // Aunque esté sin señal, la sesión local ya quedó cerrada limpiamente.
  }
}
