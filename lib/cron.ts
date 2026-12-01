/* ============================================================================
 * Autenticación de las rutas de cron (TER-40)
 * ----------------------------------------------------------------------------
 * Vercel Schedules (target `path`) llama a la ruta con
 * `Authorization: Bearer ${CRON_SECRET}`. Sin ese encabezado exacto → 401.
 * Si CRON_SECRET no está configurada, se responde 401 siempre (falla cerrada),
 * también en local: para probar, se define CRON_SECRET al arrancar el servidor.
 * ==========================================================================*/

import { createHash, timingSafeEqual } from 'node:crypto'

/** Compara en tiempo constante (sobre el hash, para no filtrar la longitud). */
function igual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function cronAutorizado(req: Request): boolean {
  const secreto = process.env.CRON_SECRET
  if (!secreto) return false
  const auth = req.headers.get('authorization') ?? ''
  return igual(auth, `Bearer ${secreto}`)
}
