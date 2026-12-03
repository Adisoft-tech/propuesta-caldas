/* ============================================================================
 * PORTAL DEL PRESTADOR — validaciones puras (TER-36)
 * ----------------------------------------------------------------------------
 * Todo lo que se valida ANTES de tocar la base de datos o el almacenamiento.
 * Sin red, sin disco y sin reloj implícito (`hoy` se puede pasar): se prueba con
 * `node --test lib/prestador/validar.test.ts`. Las dos implementaciones del repo
 * (repo.local.ts y repo.supabase.ts) usan estas mismas funciones; la base de
 * datos repite lo esencial con CHECK/RLS como segunda barrera.
 *
 * Los mensajes de error están en español sencillo: los ve un prestador.
 * Importa con rutas relativas y extensión (node --test no resuelve el alias @/).
 * ==========================================================================*/

import { createHash } from 'node:crypto'
import { CRITERIOS, DOCS, hoyISO } from '../sellos.ts'
import type { DocId, ModuloId } from '../sellos.ts'
import { TERRITORIO_POR_SLUG } from '../territorio.ts'
import { LIMITE_ARCHIVO_BYTES } from './repo.ts'
import type { TIPOS_PERMITIDOS } from './repo.ts'
import { fallo, ok } from './tipos.ts'
import type { DatosFicha, FechaISO, NuevoDocumento, Resultado, Vinculo } from './tipos.ts'

export type MimePermitido = (typeof TIPOS_PERMITIDOS)[number]

/** Los 4 módulos, en el orden canónico de lib/sellos.ts. */
export const MODULOS_IDS: ModuloId[] = ['origen', 'sostenibilidad', 'seguridad', 'accesibilidad']

/** Máximo de años entre la emisión y el vencimiento de un documento. */
export const MAX_ANIOS_VIGENCIA = 10
export const MAX_REFERENCIA = 80
export const MAX_NOMBRE_ARCHIVO = 120

const SIN_CONTROL = /[\u0000-\u001f\u007f-\u009f]/

/* ------------------------------------------------------------------ texto */
const esTexto = (v: unknown): v is string => typeof v === 'string'

/** Texto limpio: recorta espacios y rechaza caracteres de control. null si no sirve. */
function limpiar(v: unknown): string | null {
  if (!esTexto(v)) return null
  const t = v.normalize('NFC').trim()
  return SIN_CONTROL.test(t) ? null : t
}

/* ------------------------------------------------------------------ correo */
const CORREO_RE = /^[^\s@,;<>()[\]\\"]+@[^\s@,;<>()[\]\\"]+\.[^\s@,;<>()[\]\\"]{2,}$/

/** Correo en minúsculas y sin espacios, o 'correo-invalido'. */
export function validarCorreo(v: unknown): Resultado<string> {
  const t = esTexto(v) ? v.trim().toLowerCase() : ''
  if (t.length === 0 || t.length > 254 || !CORREO_RE.test(t) || SIN_CONTROL.test(t)) {
    return fallo('correo-invalido', 'Escribe un correo válido, por ejemplo nombre@dominio.com.')
  }
  return ok(t)
}

/** Código de 6 dígitos (se aceptan espacios, como cuando se copia "123 456"). */
export function validarCodigoOtp(v: unknown): Resultado<string> {
  const t = esTexto(v) ? v.replace(/\s+/g, '') : ''
  if (!/^\d{6}$/.test(t)) return fallo('codigo-invalido', 'El código tiene 6 números. Revisa que lo hayas copiado completo.')
  return ok(t)
}

/* ------------------------------------------------------------------ fechas */
const FECHA_RE = /^(\d{4})-(\d{2})-(\d{2})$/

const diasDelMes = (anio: number, mes: number) => new Date(Date.UTC(anio, mes, 0)).getUTCDate()

/** ¿Es una fecha AAAA-MM-DD que existe en el calendario? ("2026-02-30" no.) */
export function esFechaISO(v: unknown): v is FechaISO {
  if (!esTexto(v)) return false
  const m = FECHA_RE.exec(v)
  if (!m) return false
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  return anio >= 1900 && mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDelMes(anio, mes)
}

/** Suma años a una fecha; si el día no existe (29 de febrero) cae al último día del mes,
 *  igual que `date + interval 'N years'` en Postgres (así la app y el CHECK coinciden). */
export function sumarAnios(fecha: FechaISO, anios: number): FechaISO {
  const [a, m, d] = fecha.split('-').map(Number) as [number, number, number]
  const dia = Math.min(d, diasDelMes(a + anios, m))
  return `${String(a + anios).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

/* ------------------------------------------------------------------ archivo */
const empieza = (b: Uint8Array, firma: number[], desde = 0) => firma.every((x, i) => b[desde + i] === x)

/** Tipo REAL del archivo por sus primeros bytes (nunca por el `mime` ni la extensión declarados). */
export function detectarMime(b: Uint8Array): MimePermitido | null {
  if (b.length >= 5 && empieza(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'application/pdf' // %PDF-
  if (b.length >= 3 && empieza(b, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (b.length >= 8 && empieza(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  // WebP: "RIFF" + tamaño (4 bytes) + "WEBP"
  if (b.length >= 12 && empieza(b, [0x52, 0x49, 0x46, 0x46]) && empieza(b, [0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp'
  return null
}

/** Nombre de archivo seguro para guardar y mostrar: sin rutas, sin caracteres raros, ≤ 120. */
export function sanearNombreArchivo(nombre: unknown): string {
  let n = esTexto(nombre) ? nombre.normalize('NFC') : ''
  n = n.split(/[\\/]/).pop() ?? '' // fuera cualquier ruta ("C:\\x\\a.pdf", "../../a.pdf")
  n = n
    .replace(new RegExp(SIN_CONTROL.source, 'g'), '')
    .replace(/[^\p{L}\p{N} ._()-]/gu, '_')
    .replace(/\s+/g, ' ')
    .replace(/_{2,}/g, '_')
    .trim()
    .replace(/^[.\s]+/, '') // sin archivos ocultos ni "..": no empieza con punto
  if (n.length > MAX_NOMBRE_ARCHIVO) {
    const punto = n.lastIndexOf('.')
    const ext = punto > 0 && n.length - punto <= 10 ? n.slice(punto) : ''
    n = n.slice(0, MAX_NOMBRE_ARCHIVO - ext.length).trimEnd() + ext
  }
  return n || 'documento'
}

export const sha256Hex = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex')

/* --------------------------------------------------------------- documento */
export type DocumentoValidado = {
  tipo: DocId
  emitido: FechaISO
  vence: FechaISO | null
  referencia: string | null
  archivo: { nombre: string; mime: MimePermitido; bytes: Uint8Array; sha256: string }
}

export const esTipoDocumento = (v: unknown): v is DocId =>
  esTexto(v) && Object.prototype.hasOwnProperty.call(DOCS, v)

/** Valida un documento nuevo. `hoy` es la fecha de Colombia (por defecto, la de hoy). */
export function validarDocumento(d: NuevoDocumento, hoy: FechaISO = hoyISO()): Resultado<DocumentoValidado> {
  if (!d || typeof d !== 'object') return fallo('invalido', 'Faltan los datos del documento.')

  if (!esTipoDocumento(d.tipo)) return fallo('invalido', 'Elige qué tipo de documento estás subiendo.')

  if (!esFechaISO(d.emitido)) return fallo('invalido', 'Escribe la fecha en que se emitió el documento.')
  if (d.emitido > hoy) return fallo('invalido', 'La fecha de emisión no puede ser futura.')

  let vence: FechaISO | null = null
  if (d.vence !== undefined && d.vence !== null && d.vence !== '') {
    if (!esFechaISO(d.vence)) return fallo('invalido', 'La fecha de vencimiento no es válida.')
    if (d.vence <= d.emitido) return fallo('invalido', 'El vencimiento debe ser posterior a la fecha de emisión.')
    if (d.vence > sumarAnios(d.emitido, MAX_ANIOS_VIGENCIA)) {
      return fallo('invalido', `El vencimiento no puede pasar de ${MAX_ANIOS_VIGENCIA} años desde la emisión.`)
    }
    vence = d.vence
  }

  let referencia: string | null = null
  if (d.referencia !== undefined && d.referencia !== null) {
    const r = limpiar(d.referencia)
    if (r === null) return fallo('invalido', 'La referencia tiene caracteres que no podemos guardar.')
    if (r.length > MAX_REFERENCIA) return fallo('invalido', `La referencia puede tener hasta ${MAX_REFERENCIA} caracteres.`)
    referencia = r || null
  }

  const a = d.archivo
  if (!a || !(a.bytes instanceof Uint8Array)) return fallo('archivo-invalido', 'Adjunta el archivo del documento.')
  if (a.bytes.length === 0) return fallo('archivo-invalido', 'El archivo está vacío.')
  if (a.bytes.length > LIMITE_ARCHIVO_BYTES) {
    return fallo('archivo-grande', `El archivo pesa más de ${LIMITE_ARCHIVO_BYTES / 1024 / 1024} MB. Súbelo comprimido o más liviano.`)
  }
  const mime = detectarMime(a.bytes)
  if (!mime) return fallo('archivo-invalido', 'Solo recibimos PDF o imágenes JPG, PNG o WebP.')

  return ok({
    tipo: d.tipo,
    emitido: d.emitido,
    vence,
    referencia,
    archivo: { nombre: sanearNombreArchivo(a.nombre), mime, bytes: a.bytes, sha256: sha256Hex(a.bytes) },
  })
}

/* -------------------------------------------------------------------- ficha */
export type FichaValida = {
  nombre: string
  tipo: string
  municipio: string
  contacto: string | null
  rnt: string | null
  comercioClave: string | null
}

const CLAVE_COMERCIO_RE = /^[a-z0-9-]{1,60}\/[a-z0-9-]{1,100}$/
const RNT_RE = /^[A-Za-z0-9 ./-]{3,30}$/
const CONTACTO_RE = /^[0-9+()\-. ]{7,40}$/

/** Texto opcional: vacío o ausente → null; si no sirve → undefined (error). */
function opcional(v: unknown): string | null | undefined {
  if (v === undefined || v === null) return null
  const t = limpiar(v)
  if (t === null) return undefined
  return t === '' ? null : t
}

export function validarFicha(d: DatosFicha): Resultado<FichaValida> {
  if (!d || typeof d !== 'object') return fallo('invalido', 'Faltan los datos de tu ficha.')

  const nombre = limpiar(d.nombre)
  if (!nombre || nombre.length < 2 || nombre.length > 120) {
    return fallo('invalido', 'Escribe el nombre de tu negocio (entre 2 y 120 letras).')
  }
  const tipo = limpiar(d.tipo)
  if (!tipo || tipo.length < 2 || tipo.length > 60) {
    return fallo('invalido', 'Cuéntanos qué tipo de negocio es (por ejemplo "Finca cafetera"; hasta 60 letras).')
  }
  if (!esTexto(d.municipio) || !Object.prototype.hasOwnProperty.call(TERRITORIO_POR_SLUG, d.municipio)) {
    return fallo('invalido', 'Elige el municipio de tu negocio de la lista.')
  }

  const contacto = opcional(d.contacto)
  if (contacto === undefined || (contacto !== null && (!CONTACTO_RE.test(contacto) || contacto.replace(/\D/g, '').length < 7))) {
    return fallo('invalido', 'El teléfono o WhatsApp solo puede tener números, +, espacios y guiones (mínimo 7 números).')
  }
  const rnt = opcional(d.rnt)
  if (rnt === undefined || (rnt !== null && !RNT_RE.test(rnt))) {
    return fallo('invalido', 'El número de RNT solo puede tener letras, números y guiones (entre 3 y 30 caracteres).')
  }
  const clave = opcional(d.comercioClave)
  if (clave === undefined || (clave !== null && !CLAVE_COMERCIO_RE.test(clave))) {
    return fallo('invalido', 'El comercio elegido no es válido. Búscalo de nuevo en la lista.')
  }

  return ok({ nombre, tipo, municipio: d.municipio, contacto, rnt, comercioClave: clave })
}

/* ------------------------------------------------- vínculo con el directorio */
/** Cómo queda el vínculo con un comercio al guardar la ficha. Es el MISMO cálculo que hace el
 *  trigger `prestador_antes` de la migración: reclamar deja 'por-confirmar'; nadie queda
 *  'confirmado' por reclamar (solo un revisor, TER-38). 'bloqueado' = el prestador no puede
 *  soltar ni cambiar un comercio que Adisoft ya confirmó. */
export function calcularVinculo(
  previa: { vinculo: Vinculo; comercioClave: string | null; nombre: string; municipio: string } | null,
  nueva: { comercioClave: string | null; nombre: string; municipio: string },
): Vinculo | 'bloqueado' {
  if (previa?.vinculo === 'confirmado') {
    if (nueva.comercioClave !== previa.comercioClave) return 'bloqueado'
    // Si cambia el nombre o el municipio, ya no es lo que se confirmó: vuelve a revisión.
    return nueva.nombre === previa.nombre && nueva.municipio === previa.municipio ? 'confirmado' : 'por-confirmar'
  }
  if (nueva.comercioClave === null) return 'sin-vincular'
  return previa?.comercioClave === nueva.comercioClave ? previa.vinculo : 'por-confirmar'
}

/* ------------------------------------------------------------ módulos y criterios */
/** Lista de módulos válida (sin repetidos, en orden canónico), o 'invalido'. */
export function validarModulos(v: unknown): Resultado<ModuloId[]> {
  if (!Array.isArray(v) || v.length > MODULOS_IDS.length || v.some((x) => !MODULOS_IDS.includes(x as ModuloId))) {
    return fallo('invalido', 'Elige solo los módulos de la lista: Origen, Sostenibilidad, Seguridad o Accesibilidad.')
  }
  const elegidos = new Set(v as ModuloId[])
  return ok(MODULOS_IDS.filter((m) => elegidos.has(m)))
}

export const esCriterioId = (v: unknown): v is string => esTexto(v) && CRITERIOS.some((c) => c.id === v)

/** ¿Es un UUID? (para ids de documentos que llegan por la URL). */
export const esUuid = (v: unknown): v is string =>
  esTexto(v) && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
