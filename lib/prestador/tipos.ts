/* ============================================================================
 * PORTAL DEL PRESTADOR — tipos compartidos (TER-36)
 * ----------------------------------------------------------------------------
 * Contrato entre la interfaz (app/prestador), la capa de datos (lib/prestador/repo*)
 * y la base de datos (supabase/migrations). Sin dependencias de React ni de red.
 *
 * Reglas que este módulo fija:
 *  - Subir evidencia NO da un sello. El portal solo reúne evidencia; el nivel
 *    "confirmado" lo cuentan solo los documentos que un revisor ACEPTÓ.
 *  - El nivel "proyectado" es una estimación para orientar al prestador
 *    ("así quedarías si aceptan lo que subiste"): se calcula con evaluar()
 *    de lib/sellos.ts, el mismo motor de /confianza y /verificar.
 *  - Los documentos no se borran: reemplazar crea una versión nueva y conserva
 *    el historial (incluido el motivo de rechazo).
 * ==========================================================================*/

import type { Auditoria, DocId, ModuloId } from '../sellos'

/** AAAA-MM-DD */
export type FechaISO = string

/* ------------------------------------------------------------------ errores */
export type CodigoError =
  | 'apagado' // el portal no está activo en este entorno
  | 'sin-sesion'
  | 'sin-consentimiento'
  | 'sin-ficha'
  | 'codigo-invalido'
  | 'demasiados-intentos'
  | 'correo-invalido'
  | 'invalido' // datos con forma o valores incorrectos
  | 'archivo-invalido' // tipo de archivo no permitido
  | 'archivo-grande'
  | 'no-permitido' // intenta tocar algo que no es suyo
  | 'no-encontrado'
  | 'interno'

export type ErrorPortal = {
  codigo: CodigoError
  /** Español claro, pensado para mostrarse tal cual a un prestador. */
  mensaje: string
}

export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: ErrorPortal }

export const ok = <T>(valor: T): Resultado<T> => ({ ok: true, valor })
export const fallo = <T = never>(codigo: CodigoError, mensaje: string): Resultado<T> => ({
  ok: false,
  error: { codigo, mensaje },
})

/* ------------------------------------------------------------ sesión y datos */
export type Sesion = { usuarioId: string; email: string }

export type Consentimiento = {
  /** Versión del texto aceptado (p. ej. 'borrador-2026-12'). */
  version: string
  aceptadoEn: string
}

/** Cómo quedó vinculada la ficha del prestador con un comercio del directorio. */
export type Vinculo =
  | 'sin-vincular' // ficha creada desde cero
  | 'por-confirmar' // la reclamó, falta que Adisoft confirme que es quien dice ser
  | 'confirmado'

export type Prestador = {
  id: string
  usuarioId: string
  nombre: string
  /** Texto libre corto: "Finca cafetera", "Agencia de viajes"… */
  tipo: string
  /** slug de lib/territorio.ts */
  municipio: string
  /** WhatsApp o teléfono para contactarlo; null si no lo dio. */
  contacto: string | null
  /** Número de RNT que el propio prestador escribe (sin verificar). */
  rnt: string | null
  /** Clave del comercio del directorio al que se vinculó (ver `claveComercio`). */
  comercioClave: string | null
  vinculo: Vinculo
  creadoEn: string
}

export type DatosFicha = {
  nombre: string
  tipo: string
  municipio: string
  contacto?: string
  rnt?: string
  comercioClave?: string
}

/** Comercio del directorio "Es natural ayudar a Caldas" (lib/comercios-sismo.ts). */
export type ComercioDirectorio = {
  clave: string
  negocio: string
  /** slug del municipio */
  municipio: string
  municipioNombre: string
  categoria: string
  producto: string
  esOperador: boolean
  /** true si ya fue reclamado por otro prestador (no se muestra quién). */
  reclamado: boolean
}

/** Clave estable de un comercio del directorio: `${slug}/${negocio normalizado}`. */
export function claveComercio(slug: string, negocio: string): string {
  const n = negocio
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug}/${n}`
}

/* ---------------------------------------------------------------- documentos */
export type EstadoDocumento =
  | 'en-revision' // recién subido, nadie lo revisó
  | 'aceptado'
  | 'rechazado' // trae `motivoRechazo`
  | 'reemplazado' // una versión más nueva ocupó su lugar (historial)

export type DocumentoSubido = {
  id: string
  expedienteId: string
  tipo: DocId
  /** 1, 2, 3… por tipo: reemplazar un documento crea la versión siguiente. */
  version: number
  archivo: { nombre: string; mime: string; bytes: number; sha256: string }
  emitido: FechaISO
  vence: FechaISO | null
  /** Número o dato de referencia (p. ej. número de RNT). */
  referencia: string | null
  estado: EstadoDocumento
  motivoRechazo: string | null
  subidoEn: string
  revisadoEn: string | null
}

export type NuevoDocumento = {
  tipo: DocId
  emitido: FechaISO
  vence?: FechaISO
  referencia?: string
  archivo: { nombre: string; mime: string; bytes: Uint8Array }
}

export type DeclaracionHecha = { criterioId: string; fecha: FechaISO }

/** Todo lo que el prestador ha reunido: base del cálculo de estados y niveles. */
export type ExpedientePortal = {
  id: string
  prestadorId: string
  /** Módulos a los que se postula. */
  modulos: ModuloId[]
  /** Todas las versiones (el historial completo). */
  documentos: DocumentoSubido[]
  declaraciones: DeclaracionHecha[]
  /** Solo las registra un auditor; el portal del prestador las muestra, no las crea. */
  auditorias: Auditoria[]
  creadoEn: string
}

/* ---------------------------------------------------- estado por criterio */
export type EstadoCriterioId =
  | 'sin-evidencia'
  | 'declarado'
  | 'en-revision'
  | 'aceptado'
  | 'rechazado'
  | 'vencido'

export type EstadoCriterio = {
  criterioId: string
  estado: EstadoCriterioId
  /** Documento aceptado o en revisión que vence en ≤ DIAS_POR_VENCER días. */
  porVencer: boolean
  /** Días que faltan para vencer (negativo si ya venció); null si no hay fecha. */
  diasParaVencer: number | null
  /** Documento que determina el estado (si lo hay). */
  documento: DocumentoSubido | null
  motivoRechazo: string | null
}

/** Aviso de vencimiento de un documento (para resaltarlo en el portal). */
export type AvisoVencimiento = {
  documento: DocumentoSubido
  diasParaVencer: number
}
