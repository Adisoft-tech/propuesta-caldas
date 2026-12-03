'use server'

/* ============================================================================
 * PORTAL DEL PRESTADOR — Server Actions (TER-36)
 * ----------------------------------------------------------------------------
 * Todo lo que llega aquí viene del navegador y NO se da por bueno: pasa por
 * validar.ts. Después se llama a getRepo(), que actúa siempre sobre la sesión
 * actual. Los errores del `Resultado` se devuelven tal cual para mostrarlos.
 * Nada de datos personales en consola.
 * ==========================================================================*/

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getRepo, modoPortal } from '@/lib/prestador'
import { CONSENTIMIENTO_VERSION } from '@/lib/prestador/repo'
import type { RepoPrestador } from '@/lib/prestador/repo'
import type { ComercioDirectorio, Resultado } from '@/lib/prestador/tipos'
import { CONSENTIMIENTO, ERRORES } from '@/lib/prestador/textos'
import { RUTAS, rutaSiguiente } from './flujo'
import { esCriterioConocido, validarBusqueda, validarCodigo, validarCorreo, validarFicha, validarModulos } from './validar'
import type { ErroresFicha } from './validar'

export type EstadoForm = { error?: string }
export type RespuestaCodigo = { ok: true; codigoDePrueba?: string } | { ok: false; mensaje: string }
export type RespuestaBusqueda = { ok: true; comercios: ComercioDirectorio[] } | { ok: false; mensaje: string }
export type RespuestaFicha = { ok: true; ir: string } | { ok: false; mensaje?: string; errores?: ErroresFicha; sinSesion?: boolean }
export type RespuestaDeclarar = { ok: true; declarado: boolean } | { ok: false; mensaje: string }

const MSG_APAGADO = 'El portal todavía no está disponible.'

/** Repo del portal o null si está apagado. */
async function repoOApagado(): Promise<RepoPrestador | null> {
  if ((await modoPortal()) === 'apagado') return null
  return getRepo()
}

/** Corre una operación del repo; si lanza, devuelve un error genérico (sin registrar datos de la persona). */
async function seguro<T>(f: () => Promise<Resultado<T>>): Promise<Resultado<T>> {
  try {
    return await f()
  } catch {
    console.error('[prestador] error inesperado en una acción')
    return { ok: false, error: { codigo: 'interno', mensaje: ERRORES.interno } }
  }
}

/** Ruta a la que sigue la persona después de guardar (usa el mismo orden que las páginas). */
async function rutaDespuesDe(repo: RepoPrestador): Promise<string> {
  const [ficha, exp] = await Promise.all([repo.miFicha(), repo.miExpediente()])
  return rutaSiguiente({ sesion: true, consentimiento: true, ficha: !!ficha, modulos: exp?.modulos.length ?? 0 })
}

/* -------------------------------------------------------------------- acceso */
export async function solicitarCodigoAccion(correo: unknown): Promise<RespuestaCodigo> {
  const v = validarCorreo(correo)
  if (!v.ok) return { ok: false, mensaje: v.mensaje }
  const repo = await repoOApagado()
  if (!repo) return { ok: false, mensaje: MSG_APAGADO }
  const r = await seguro(() => repo.solicitarCodigo(v.valor))
  if (!r.ok) return { ok: false, mensaje: r.error.mensaje }
  // El código de prueba solo se muestra en modo local; en cualquier otro modo se descarta.
  return { ok: true, ...(repo.modo === 'local' && r.valor.codigoDePrueba ? { codigoDePrueba: r.valor.codigoDePrueba } : {}) }
}

export async function verificarCodigoAccion(correo: unknown, codigo: unknown): Promise<{ ok: false; mensaje: string }> {
  const c = validarCorreo(correo)
  if (!c.ok) return { ok: false, mensaje: c.mensaje }
  const k = validarCodigo(codigo)
  if (!k.ok) return { ok: false, mensaje: k.mensaje }
  const repo = await repoOApagado()
  if (!repo) return { ok: false, mensaje: MSG_APAGADO }
  const r = await seguro(() => repo.verificarCodigo(c.valor, k.valor))
  if (!r.ok) return { ok: false, mensaje: r.error.mensaje }
  // Con la sesión abierta, "expediente" resuelve solo el paso que falta (consentimiento, ficha, temas…).
  redirect(RUTAS.expediente)
}

export async function cerrarSesionAccion(): Promise<void> {
  try {
    const repo = await repoOApagado()
    await repo?.cerrarSesion()
  } catch {
    console.error('[prestador] error al cerrar la sesión')
  }
  redirect('/prestador')
}

/* ------------------------------------------------------------ consentimiento */
export async function aceptarConsentimientoAccion(_prev: EstadoForm, formData: FormData): Promise<EstadoForm> {
  if (formData.get('acepto') !== 'on') return { error: CONSENTIMIENTO.error }
  const repo = await repoOApagado()
  if (!repo) return { error: MSG_APAGADO }
  const r = await seguro(() => repo.aceptarConsentimiento(CONSENTIMIENTO_VERSION))
  if (!r.ok) return { error: r.error.mensaje }
  redirect(await rutaDespuesDe(repo))
}

/* --------------------------------------------------------------------- ficha */
export async function buscarComerciosAccion(texto: unknown, municipio: unknown): Promise<RespuestaBusqueda> {
  const v = validarBusqueda(texto, municipio)
  if (!v.ok) return { ok: false, mensaje: v.mensaje }
  const repo = await repoOApagado()
  if (!repo) return { ok: false, mensaje: MSG_APAGADO }
  try {
    if (!(await repo.sesion())) return { ok: false, mensaje: ERRORES.sinSesion }
    const lista = await repo.buscarComercios(v.texto, v.municipio)
    return { ok: true, comercios: lista.slice(0, 12) }
  } catch {
    console.error('[prestador] error al buscar en el directorio')
    return { ok: false, mensaje: ERRORES.interno }
  }
}

export async function guardarFichaAccion(datos: unknown): Promise<RespuestaFicha> {
  const v = validarFicha(datos)
  if (!v.ok) return { ok: false, errores: v.errores, mensaje: ERRORES.formaInvalida }
  const repo = await repoOApagado()
  if (!repo) return { ok: false, mensaje: MSG_APAGADO }
  const r = await seguro(() => repo.guardarFicha(v.datos))
  if (!r.ok) return { ok: false, mensaje: r.error.mensaje, ...(r.error.codigo === 'sin-sesion' ? { sinSesion: true } : {}) }
  revalidatePath('/prestador', 'layout')
  return { ok: true, ir: await rutaDespuesDe(repo) }
}

/* --------------------------------------------------------------------- temas */
export async function elegirModulosAccion(_prev: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const v = validarModulos(formData.getAll('modulo'))
  if (!v.ok) return { error: v.mensaje }
  const repo = await repoOApagado()
  if (!repo) return { error: MSG_APAGADO }
  const r = await seguro(() => repo.elegirModulos(v.modulos))
  if (!r.ok) return { error: r.error.mensaje }
  revalidatePath('/prestador', 'layout')
  redirect(RUTAS.expediente)
}

/* ---------------------------------------------------------------- declaración */
export async function declararAccion(criterioId: unknown, declara: unknown): Promise<RespuestaDeclarar> {
  if (!esCriterioConocido(criterioId) || typeof declara !== 'boolean') return { ok: false, mensaje: ERRORES.formaInvalida }
  const repo = await repoOApagado()
  if (!repo) return { ok: false, mensaje: MSG_APAGADO }
  const r = await seguro(() => repo.declarar(criterioId, declara))
  if (!r.ok) return { ok: false, mensaje: r.error.mensaje }
  revalidatePath('/prestador', 'layout')
  return { ok: true, declarado: declara }
}
