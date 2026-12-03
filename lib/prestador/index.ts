/* ============================================================================
 * PORTAL DEL PRESTADOR — punto de entrada de la capa de datos (TER-36)
 * ----------------------------------------------------------------------------
 * La interfaz (app/prestador, rutas de app/api/prestador) pide el repo aquí:
 *
 *   const repo = await getRepo()          // lanza PortalApagadoError si el portal está apagado
 *   const sesion = await repo.sesion()
 *
 * `modoPortal()` decide cuál implementación se usa (ver lib/prestador/modo.ts).
 * En producción, sin Supabase, el portal queda 'apagado' y nunca cae al modo local.
 * Las implementaciones se cargan bajo demanda: un portal apagado no toca disco ni red.
 * ==========================================================================*/

import { MENSAJE_APAGADO } from './mensajes.ts'
import { modoPortal } from './modo.ts'
import type { ModoPortal, RepoPrestador } from './repo.ts'

export { modoPortal }
export type { ModoPortal, RepoPrestador }

/** El portal no está activo en este entorno (producción sin Supabase configurado). */
export class PortalApagadoError extends Error {
  constructor() {
    super(MENSAJE_APAGADO)
    this.name = 'PortalApagadoError'
  }
}

/** El repo de ESTA petición. Usa `cookies()` de next/headers (asíncrono en Next 16). */
export async function getRepo(): Promise<RepoPrestador> {
  switch (modoPortal()) {
    case 'supabase': {
      const { crearRepoSupabase } = await import('./repo.supabase.ts')
      return crearRepoSupabase()
    }
    case 'local': {
      const { RepoLocal } = await import('./repo.local.ts')
      return new RepoLocal()
    }
    default:
      throw new PortalApagadoError()
  }
}
