/* ============================================================================
 * PORTAL DEL PRESTADOR — sesión del modo local (TER-36)
 * ----------------------------------------------------------------------------
 * Cookie firmada con HMAC-SHA256: `<payload base64url>.<firma base64url>`.
 * El secreto es FIJO y público a propósito: solo existe en desarrollo
 * (modoPortal() nunca devuelve 'local' en producción ni en Vercel). No sirve
 * para nada fuera de la máquina de quien desarrolla.
 *
 * Lo comparten repo.local.ts (que la emite) y proxy.ts (que la valida), por eso
 * no importa nada de next.
 * ==========================================================================*/

import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Sesion } from './tipos.ts'

export const COOKIE_SESION_LOCAL = 'prestador_sesion_local'
export const DURACION_SESION_LOCAL_SEG = 7 * 24 * 3600

const SECRETO_LOCAL = 'ruta-confiable:portal-prestador:solo-desarrollo-local'

const firma = (payload: string) => createHmac('sha256', SECRETO_LOCAL).update(payload).digest('base64url')

/** Valor de la cookie para una sesión. */
export function firmarSesionLocal(s: Sesion, ahoraMs: number = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ u: s.usuarioId, e: s.email, x: Math.floor(ahoraMs / 1000) + DURACION_SESION_LOCAL_SEG }),
  ).toString('base64url')
  return `${payload}.${firma(payload)}`
}

/** La sesión de una cookie, o null si falta, está alterada o venció. */
export function leerSesionLocal(valor: string | null | undefined, ahoraMs: number = Date.now()): Sesion | null {
  if (!valor) return null
  const punto = valor.indexOf('.')
  if (punto < 1) return null
  const payload = valor.slice(0, punto)
  const esperada = firma(payload)
  const dada = valor.slice(punto + 1)
  if (dada.length !== esperada.length || !timingSafeEqual(Buffer.from(dada), Buffer.from(esperada))) return null
  try {
    const o = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { u?: unknown; e?: unknown; x?: unknown }
    if (typeof o.u !== 'string' || typeof o.e !== 'string' || typeof o.x !== 'number') return null
    if (o.x * 1000 <= ahoraMs) return null
    return { usuarioId: o.u, email: o.e }
  } catch {
    return null
  }
}
