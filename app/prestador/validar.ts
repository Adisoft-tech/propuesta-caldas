/* ============================================================================
 * PORTAL DEL PRESTADOR — validación de lo que llega al servidor (TER-36)
 * ----------------------------------------------------------------------------
 * Nada de lo que manda el navegador se da por bueno: las Server Actions pasan
 * todo por aquí antes de llamar al repo. Funciones puras (corren con `node --test`).
 * Los mensajes salen de lib/prestador/textos.ts.
 * ==========================================================================*/

import { CRITERIOS, MODULOS } from '../../lib/sellos.ts'
import type { ModuloId } from '../../lib/sellos.ts'
import { TERRITORIO_POR_SLUG } from '../../lib/territorio.ts'
import { ENTRAR, FICHA, TEMAS } from '../../lib/prestador/textos.ts'
import type { DatosFicha } from '../../lib/prestador/tipos.ts'

/** Quita caracteres de control y espacios sobrantes. */
export const limpiar = (v: unknown, max = 500): string =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''

/* ------------------------------------------------------------------- correo */
export function validarCorreo(v: unknown): { ok: true; valor: string } | { ok: false; mensaje: string } {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if (!s) return { ok: false, mensaje: ENTRAR.errorCorreoVacio }
  if (s.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return { ok: false, mensaje: ENTRAR.errorCorreo }
  return { ok: true, valor: s }
}

export function validarCodigo(v: unknown): { ok: true; valor: string } | { ok: false; mensaje: string } {
  const s = typeof v === 'string' ? v.replace(/[\s-]/g, '') : ''
  if (!s) return { ok: false, mensaje: ENTRAR.errorCodigoVacio }
  if (!/^\d{6}$/.test(s)) return { ok: false, mensaje: ENTRAR.errorCodigo }
  return { ok: true, valor: s }
}

/* -------------------------------------------------------------------- ficha */
export type CampoFicha = 'nombre' | 'tipo' | 'municipio' | 'contacto' | 'rnt' | 'comercio'
export type ErroresFicha = Partial<Record<CampoFicha, string>>

const reClaveComercio = /^[a-z0-9-]{1,60}\/[a-z0-9-]{1,140}$/

export function validarFicha(input: unknown): { ok: true; datos: DatosFicha } | { ok: false; errores: ErroresFicha } {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const errores: ErroresFicha = {}

  const nombre = limpiar(o.nombre, 300)
  if (!nombre) errores.nombre = FICHA.errores.nombre
  else if (nombre.length > 120) errores.nombre = FICHA.errores.nombreLargo

  const tipo = limpiar(o.tipo, 300)
  if (!tipo) errores.tipo = FICHA.errores.tipo
  else if (tipo.length > 80) errores.tipo = FICHA.errores.tipoLargo

  const municipio = typeof o.municipio === 'string' ? o.municipio : ''
  if (!Object.prototype.hasOwnProperty.call(TERRITORIO_POR_SLUG, municipio)) errores.municipio = FICHA.errores.municipio

  const contacto = limpiar(o.contacto, 60)
  if (contacto) {
    const digitos = contacto.replace(/\D/g, '').length
    if (!/^\+?[0-9 ()-]+$/.test(contacto) || digitos < 7 || digitos > 15) errores.contacto = FICHA.errores.contacto
  }

  const rnt = limpiar(o.rnt, 60)
  if (rnt && !/^[A-Za-z0-9]{3,20}$/.test(rnt)) errores.rnt = FICHA.errores.rnt

  const comercioClave = typeof o.comercioClave === 'string' ? o.comercioClave.trim() : ''
  if (comercioClave) {
    const slug = comercioClave.split('/')[0] ?? ''
    if (!reClaveComercio.test(comercioClave) || !Object.prototype.hasOwnProperty.call(TERRITORIO_POR_SLUG, slug)) {
      errores.comercio = FICHA.errores.comercio
    }
  }

  if (Object.keys(errores).length) return { ok: false, errores }
  return {
    ok: true,
    datos: {
      nombre,
      tipo,
      municipio,
      ...(contacto ? { contacto } : {}),
      ...(rnt ? { rnt } : {}),
      ...(comercioClave ? { comercioClave } : {}),
    },
  }
}

/** Búsqueda en el directorio: texto corto y municipio conocido (o vacío). */
export function validarBusqueda(texto: unknown, municipio: unknown): { ok: true; texto: string; municipio?: string } | { ok: false; mensaje: string } {
  const t = limpiar(texto, 200)
  const m = typeof municipio === 'string' ? municipio : ''
  if (m && !Object.prototype.hasOwnProperty.call(TERRITORIO_POR_SLUG, m)) return { ok: false, mensaje: FICHA.errorBuscar }
  if (t.length < 2 && !m) return { ok: false, mensaje: FICHA.errorBuscar }
  return { ok: true, texto: t.slice(0, 80), ...(m ? { municipio: m } : {}) }
}

/* ------------------------------------------------------------------- temas */
export function validarModulos(valores: unknown[]): { ok: true; modulos: ModuloId[] } | { ok: false; mensaje: string } {
  const validos = new Set<string>(MODULOS.map((m) => m.id))
  const pedidos = [...new Set(valores.filter((v): v is string => typeof v === 'string'))]
  if (pedidos.length === 0) return { ok: false, mensaje: TEMAS.error }
  if (pedidos.some((v) => !validos.has(v))) return { ok: false, mensaje: TEMAS.errorTema }
  // Se guardan en el orden oficial de lib/sellos.ts.
  return { ok: true, modulos: MODULOS.filter((m) => pedidos.includes(m.id)).map((m) => m.id) }
}

export const esCriterioConocido = (v: unknown): v is string => typeof v === 'string' && CRITERIOS.some((c) => c.id === v)
