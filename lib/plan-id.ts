/* ============================================================================
 * Identificador de un plan compartido (TER-55)
 * ----------------------------------------------------------------------------
 * El id sale del CONTENIDO (SHA-256 del plan saneado, 12 caracteres): el mismo plan
 * da siempre el mismo enlace, así que tocar «Enviar» varias veces no llena el
 * almacén de copias idénticas. No es un secreto (el plan no lleva datos personales):
 * quien tenga el enlace puede verlo, y eso es lo que se busca al compartirlo.
 * ==========================================================================*/

import { createHash } from 'node:crypto'

/** 12 caracteres de base64url: lo único que se acepta como id en /p/[id]. */
export const ID_PLAN_RE = /^[A-Za-z0-9_-]{12}$/

/** JSON con llaves ordenadas: el mismo contenido da el mismo texto. */
function canon(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null'
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : canon(x))).join(',')}]`
  const o = v as Record<string, unknown>
  const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`
}

export const idDePlan = (valor: unknown): string => createHash('sha256').update(canon(valor)).digest('base64url').slice(0, 12)
