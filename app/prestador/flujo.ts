/* ============================================================================
 * PORTAL DEL PRESTADOR — orden del flujo y redirecciones (TER-36)
 * ----------------------------------------------------------------------------
 * Funciones PURAS (sin red ni React) que deciden a qué pantalla va cada persona:
 *   sin sesión → entrar; sin consentimiento → consentimiento; sin ficha → ficha;
 *   sin temas → temas; con todo → expediente.
 * Las páginas privadas las llaman en el servidor (defensa en profundidad además
 * de proxy.ts). Sin imports: también corren con `node --test`.
 * ==========================================================================*/

export type Paso = 'entrar' | 'consentimiento' | 'ficha' | 'modulos' | 'expediente'

/** Orden en que se completan los pasos. */
export const ORDEN: readonly Paso[] = ['entrar', 'consentimiento', 'ficha', 'modulos', 'expediente']

export const RUTAS: Record<Paso, string> = {
  entrar: '/prestador/entrar',
  consentimiento: '/prestador/consentimiento',
  ficha: '/prestador/ficha',
  modulos: '/prestador/modulos',
  expediente: '/prestador/expediente',
}

/** Número de paso en la barra "Paso N de 4" (Entrar → Tu negocio → Temas → Documentos). */
export const PASO_EN_BARRA: Record<Paso, number> = {
  entrar: 1,
  consentimiento: 1,
  ficha: 2,
  modulos: 3,
  expediente: 4,
}
export const TOTAL_PASOS_BARRA = 4

/** Lo que el servidor sabe de la persona en este momento. */
export type EstadoFlujo = {
  sesion: boolean
  /** Aceptó la versión vigente del texto de consentimiento. */
  consentimiento: boolean
  /** Ya tiene ficha del negocio. */
  ficha: boolean
  /** Cuántos temas eligió. */
  modulos: number
}

/** El primer paso que aún no completó. */
export function siguientePaso(e: EstadoFlujo): Paso {
  if (!e.sesion) return 'entrar'
  if (!e.consentimiento) return 'consentimiento'
  if (!e.ficha) return 'ficha'
  if (e.modulos < 1) return 'modulos'
  return 'expediente'
}

export const rutaSiguiente = (e: EstadoFlujo): string => RUTAS[siguientePaso(e)]

/** Si la persona puede abrir la pantalla `requerido`: null. Si no: la ruta a la que debe ir. */
export function redireccionPara(requerido: Paso, e: EstadoFlujo): string | null {
  const falta = siguientePaso(e)
  return ORDEN.indexOf(falta) >= ORDEN.indexOf(requerido) ? null : RUTAS[falta]
}
