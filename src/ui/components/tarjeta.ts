/**
 * Línea visual institucional de FUNVISIS (tomada de encuesta.funvisis.gob.ve):
 * tarjetas blancas con un borde superior de color — naranja (#F97316) o
 * azul marino (#0033A0) — sobre un fondo gris claro. No tocar los colores
 * oficiales de la etiqueta Verde/Amarilla/Roja (ver constants.ts), que son
 * del instructivo FUNVISIS y no de esta línea de marca.
 */
export const COLOR_NARANJA = '#F97316';
export const COLOR_AZUL = '#0033A0';
export const COLOR_TITULO = '#0F172A';

export type AcentoTarjeta = 'naranja' | 'azul';

export function claseAcento(acento: AcentoTarjeta): string {
  return acento === 'naranja' ? `border-t-[${COLOR_NARANJA}]` : `border-t-[${COLOR_AZUL}]`;
}
