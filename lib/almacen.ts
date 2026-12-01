/* ============================================================================
 * Almacén de respaldo (TER-40) — Vercel Blob, acceso privado
 * ----------------------------------------------------------------------------
 * Guarda JSON pequeños que deben sobrevivir entre instancias:
 *  - sgc/volcan.json            → última lectura del boletín del SGC (cron diario).
 *  - esnatural/<hash>.json      → última respuesta buena del catálogo por consulta.
 *
 * Sin base de datos: un blob privado por clave, sobrescrito en su lugar.
 *
 * Degradación: si el proyecto no tiene un Blob store conectado (no hay
 * BLOB_READ_WRITE_TOKEN ni BLOB_STORE_ID, p. ej. en local), `leerJson` devuelve
 * null y `guardarJson` devuelve false, sin lanzar. Todo sigue funcionando como
 * antes de TER-40. Los errores de red o de Blob tampoco se propagan: se
 * registran en consola y se tratan como "no hay dato".
 *
 * Solo en desarrollo local (NODE_ENV !== 'production' y fuera de Vercel) y sin
 * store, se usa la carpeta .almacen-local/ como sustituto para poder probar el
 * flujo completo. Nunca se activa en un despliegue.
 * ==========================================================================*/

import { get, put } from '@vercel/blob'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

type Backend = 'blob' | 'local' | null

function backend(): Backend {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return 'blob'
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) return 'local'
  return null
}

/** true si hay dónde guardar (Blob conectado, o la carpeta local en desarrollo). */
export function almacenDisponible(): boolean {
  return backend() !== null
}

const DIR_LOCAL = path.join(process.cwd(), '.almacen-local')
const rutaLocal = (clave: string) => path.join(DIR_LOCAL, clave.replace(/[^a-zA-Z0-9._-]/g, '_'))

/** Lee un JSON guardado. null si no existe, si no hay almacén o si algo falla. */
export async function leerJson<T>(clave: string, opts: { fresco?: boolean } = {}): Promise<T | null> {
  const b = backend()
  if (!b) return null
  try {
    if (b === 'local') return JSON.parse(await readFile(rutaLocal(clave), 'utf8')) as T
    // `fresco`: lee del origen y no de la caché del CDN (útil para comparar antes de escribir).
    const r = await get(clave, { access: 'private', useCache: !opts.fresco })
    if (!r || r.statusCode !== 200) return null
    return (await new Response(r.stream).json()) as T
  } catch (e) {
    if ((e as NodeJS.ErrnoException)?.code !== 'ENOENT') console.error(`[almacen] no se pudo leer ${clave}:`, String(e))
    return null
  }
}

/** Sobrescribe un JSON. false si no hay almacén o si falla (nunca lanza). */
export async function guardarJson(clave: string, valor: unknown): Promise<boolean> {
  const b = backend()
  if (!b) return false
  const cuerpo = JSON.stringify(valor)
  try {
    if (b === 'local') {
      await mkdir(DIR_LOCAL, { recursive: true })
      await writeFile(rutaLocal(clave), cuerpo, 'utf8')
      return true
    }
    await put(clave, cuerpo, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      // Mínimo permitido: una sobrescritura se ve en ~1 min en lecturas con caché.
      cacheControlMaxAge: 60,
    })
    return true
  } catch (e) {
    console.error(`[almacen] no se pudo guardar ${clave}:`, String(e))
    return false
  }
}
