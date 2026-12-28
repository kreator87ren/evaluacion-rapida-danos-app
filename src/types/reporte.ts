export type Severidad = 'Leve' | 'Moderado' | 'Grave' | 'Crítico';
export type EstadoReporte = 'Pendiente' | 'En revisión' | 'Resuelto';

export const SEVERIDADES: readonly Severidad[] = ['Leve', 'Moderado', 'Grave', 'Crítico'];
export const ESTADOS: readonly EstadoReporte[] = ['Pendiente', 'En revisión', 'Resuelto'];

export const TIPOS_DANO: readonly string[] = [
  'Estructural (columnas/vigas)',
  'Mampostería / Paredes',
  'Techo / Losa',
  'Fachada / Desprendimiento',
  'Instalaciones (eléctrica/agua/gas)',
  'Suelo / Deslizamiento',
  'Otro',
];

export interface Reporte {
  id: string;
  titulo: string;
  descripcion: string;
  tipoDano: string;
  severidad: Severidad;
  estado: EstadoReporte;
  ubicacion: string;
  latitud: number | null;
  longitud: number | null;
  precisionGps: number | null;
  inspector: string;
  foto: string | null;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface CrearReportePayload {
  titulo: string;
  descripcion: string;
  tipoDano: string;
  severidad: Severidad;
  estado?: EstadoReporte;
  ubicacion?: string;
  latitud?: number | null;
  longitud?: number | null;
  precisionGps?: number | null;
  inspector?: string;
  foto?: string | null;
}

export interface ActualizarReportePayload {
  titulo?: string;
  descripcion?: string;
  tipoDano?: string;
  severidad?: Severidad;
  estado?: EstadoReporte;
  ubicacion?: string;
  latitud?: number | null;
  longitud?: number | null;
  precisionGps?: number | null;
  inspector?: string;
  foto?: string | null;
}

export interface ResumenReportes {
  total: number;
  porSeveridad: Record<Severidad, number>;
  porEstado: Record<EstadoReporte, number>;
  actualizadoEn: string;
}

export interface EstiloBadge {
  badge: string;
  border: string;
  dot: string;
  ring: string;
  cardBg: string;
  text: string;
}

export const ESTILO_SEVERIDAD: Record<Severidad, EstiloBadge> = {
  Crítico: {
    badge: 'bg-red-100 text-red-800 border-red-200',
    border: 'border-l-red-600',
    dot: 'bg-red-600',
    ring: 'ring-red-500 bg-red-600 text-white border-red-600',
    cardBg: 'bg-red-50/80 border-red-200 hover:border-red-400',
    text: 'text-red-700',
  },
  Grave: {
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    border: 'border-l-orange-500',
    dot: 'bg-orange-500',
    ring: 'ring-orange-500 bg-orange-500 text-white border-orange-500',
    cardBg: 'bg-orange-50/80 border-orange-200 hover:border-orange-400',
    text: 'text-orange-700',
  },
  Moderado: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    border: 'border-l-amber-500',
    dot: 'bg-amber-500',
    ring: 'ring-amber-500 bg-amber-500 text-white border-amber-500',
    cardBg: 'bg-amber-50/80 border-amber-200 hover:border-amber-400',
    text: 'text-amber-700',
  },
  Leve: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    border: 'border-l-emerald-500',
    dot: 'bg-emerald-500',
    ring: 'ring-emerald-500 bg-emerald-600 text-white border-emerald-600',
    cardBg: 'bg-emerald-50/80 border-emerald-200 hover:border-emerald-400',
    text: 'text-emerald-700',
  },
};

export const ESTILO_ESTADO: Record<EstadoReporte, string> = {
  Pendiente: 'bg-slate-100 text-slate-700 border-slate-200',
  'En revisión': 'bg-sky-100 text-sky-800 border-sky-200',
  Resuelto: 'bg-teal-100 text-teal-800 border-teal-200',
};
