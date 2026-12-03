/* ============================================================================
 * HISTORIAL DEL NAVEGADOR — que "Atrás" vuelva a la pregunta anterior
 * ----------------------------------------------------------------------------
 * Sin esto, el botón Atrás del sistema (o el gesto Atrás de Android) saca a la
 * persona del sitio en vez de llevarla a la pregunta anterior. Cada paso que se
 * avanza agrega UNA entrada al historial; Atrás / Adelante la recorren.
 *
 * Cada entrada guarda { rc, sid, d, step }:
 *   sid  identifica la visita (carga de página) que la creó: tras recargar, las
 *        entradas de la visita anterior se descartan volviendo a la base;
 *   d    profundidad (0 = portada), para saber cuántas entradas hay que retroceder.
 * Las funciones devuelven `false` (sin lanzar) si el navegador bloquea la API.
 * ==========================================================================*/

export type HEstado = { rc: 1; sid: string; d: number; step: string }

export const nuevoSid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

export function leerEstado(s: unknown): HEstado | null {
  if (!s || typeof s !== 'object') return null
  const o = s as Record<string, unknown>
  if (o.rc !== 1 || typeof o.sid !== 'string' || typeof o.d !== 'number' || typeof o.step !== 'string') return null
  return { rc: 1, sid: o.sid, d: o.d, step: o.step }
}

export const estadoActual = (): HEstado | null => {
  try {
    return leerEstado(window.history.state)
  } catch {
    return null
  }
}

/* Next.js (App Router) guarda sus propias marcas en el estado del historial y, al ir
   Atrás/Adelante, RECARGA la página entera si una entrada no las trae. Por eso cada
   entrada que escribimos copia esas marcas de la entrada actual. */
function marcasDeNext(): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  try {
    const cur = window.history.state as Record<string, unknown> | null
    if (cur?.__NA) out.__NA = cur.__NA
    if (cur?.__PRIVATE_NEXTJS_INTERNALS_TREE) out.__PRIVATE_NEXTJS_INTERNALS_TREE = cur.__PRIVATE_NEXTJS_INTERNALS_TREE
  } catch {
    /* sin acceso al historial */
  }
  return out
}

export function empujar(sid: string, step: string, d: number): boolean {
  try {
    window.history.pushState({ ...marcasDeNext(), rc: 1, sid, d, step } satisfies HEstado & Record<string, unknown>, '')
    return true
  } catch {
    return false
  }
}

export function reemplazar(sid: string, step: string, d: number): boolean {
  try {
    window.history.replaceState({ ...marcasDeNext(), rc: 1, sid, d, step } satisfies HEstado & Record<string, unknown>, '')
    return true
  } catch {
    return false
  }
}

/** Retrocede `n` entradas (n > 0). */
export function retroceder(n: number): boolean {
  try {
    window.history.go(-Math.abs(n))
    return true
  } catch {
    return false
  }
}
