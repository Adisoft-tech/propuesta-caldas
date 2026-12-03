/* ============================================================================
 * PORTAL DEL PRESTADOR — directorio de comercios (TER-36)
 * ----------------------------------------------------------------------------
 * Lectura del directorio "Es natural ayudar a Caldas" (lib/comercios-sismo.ts,
 * 99 comercios) como `ComercioDirectorio`. Es puro y sin estado: si un comercio
 * está reclamado o no lo decide cada repo (local o Supabase) con su fuente.
 * ==========================================================================*/

import { COMERCIOS_SISMO } from '../comercios-sismo.ts'
import { TERRITORIO_POR_SLUG } from '../territorio.ts'
import { claveComercio } from './tipos.ts'
import type { ComercioDirectorio } from './tipos.ts'

export type ComercioBase = Omit<ComercioDirectorio, 'reclamado'>

/** Comercios del directorio con su clave estable. */
export const DIRECTORIO: ComercioBase[] = COMERCIOS_SISMO.map((c) => ({
  clave: claveComercio(c.slug, c.negocio),
  negocio: c.negocio,
  municipio: c.slug,
  municipioNombre: TERRITORIO_POR_SLUG[c.slug]?.nombre ?? c.municipio,
  categoria: c.categoria,
  producto: c.producto,
  esOperador: c.esOperador,
}))

const POR_CLAVE = new Map(DIRECTORIO.map((c) => [c.clave, c]))

export const comercioPorClave = (clave: string): ComercioBase | undefined => POR_CLAVE.get(clave)

/** Minúsculas y sin tildes, para buscar "cafe" y encontrar "Café". */
const plano = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/** Máximo de resultados que devuelve una búsqueda. */
export const MAX_RESULTADOS = 50

/** Busca por nombre, municipio o categoría. Sin texto ni municipio, devuelve los primeros por nombre. */
export function buscarEnDirectorio(texto: string, municipio?: string): ComercioBase[] {
  const q = plano(String(texto ?? '').slice(0, 80)).trim()
  const partes = q.split(/\s+/).filter(Boolean)
  return DIRECTORIO.filter((c) => {
    if (municipio && c.municipio !== municipio) return false
    if (partes.length === 0) return true
    const pajar = plano(`${c.negocio} ${c.municipioNombre} ${c.categoria}`)
    return partes.every((p) => pajar.includes(p))
  })
    .sort((a, b) => a.negocio.localeCompare(b.negocio, 'es'))
    .slice(0, MAX_RESULTADOS)
}
