/* ============================================================================
 * PORTAL DEL PRESTADOR — contexto de servidor de cada pantalla (TER-36)
 * ----------------------------------------------------------------------------
 * Todas las páginas privadas llaman a `requerir(paso)`: comprueba en el servidor
 * (defensa en profundidad, además de proxy.ts) que haya sesión, consentimiento,
 * ficha y temas, y si falta algo redirige con la lógica pura de flujo.ts.
 * Solo se lee lo que devuelve getRepo() para LA sesión actual.
 * ==========================================================================*/

import { redirect } from 'next/navigation'
import { getRepo, modoPortal } from '@/lib/prestador'
import { CONSENTIMIENTO_VERSION } from '@/lib/prestador/repo'
import type { RepoPrestador } from '@/lib/prestador/repo'
import type { Consentimiento, ExpedientePortal, Prestador, Sesion } from '@/lib/prestador/tipos'
import { RUTAS, redireccionPara } from './flujo'
import type { EstadoFlujo, Paso } from './flujo'

export const RUTA_INICIO = '/prestador'

export type Contexto = {
  repo: RepoPrestador
  sesion: Sesion
  consentimiento: Consentimiento | null
  ficha: Prestador | null
  expediente: ExpedientePortal | null
  estado: EstadoFlujo
}

/** ¿El portal está encendido en este entorno? (false = solo "disponible pronto"). */
export async function portalEncendido(): Promise<boolean> {
  return (await modoPortal()) !== 'apagado'
}

/** Sesión actual sin exigirla (para las páginas públicas). Nunca lanza. */
export async function sesionOpcional(): Promise<{ repo: RepoPrestador; sesion: Sesion } | null> {
  try {
    if (!(await portalEncendido())) return null
    const repo = await getRepo()
    const sesion = await repo.sesion()
    return sesion ? { repo, sesion } : null
  } catch {
    return null
  }
}

/** Lo que el servidor sabe de la persona (con sesión ya comprobada). */
export async function leerContexto(repo: RepoPrestador, sesion: Sesion): Promise<Contexto> {
  const [consentimiento, ficha, expediente] = await Promise.all([repo.consentimiento(), repo.miFicha(), repo.miExpediente()])
  const estado: EstadoFlujo = {
    sesion: true,
    // Si el texto cambió de versión, se pide aceptar de nuevo.
    consentimiento: !!consentimiento && consentimiento.version === CONSENTIMIENTO_VERSION,
    ficha: !!ficha,
    modulos: expediente?.modulos.length ?? 0,
  }
  return { repo, sesion, consentimiento, ficha, expediente, estado }
}

/** Para pantallas privadas: exige sesión y que los pasos anteriores estén completos. */
export async function requerir(paso: Paso): Promise<Contexto> {
  if (!(await portalEncendido())) redirect(RUTA_INICIO)
  const repo = await getRepo()
  const sesion = await repo.sesion()
  if (!sesion) redirect(RUTAS.entrar)
  const ctx = await leerContexto(repo, sesion)
  const destino = redireccionPara(paso, ctx.estado)
  if (destino) redirect(destino)
  return ctx
}
