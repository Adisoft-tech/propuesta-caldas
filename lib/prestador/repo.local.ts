/* ============================================================================
 * PORTAL DEL PRESTADOR — implementación LOCAL del repo (TER-36)
 * ----------------------------------------------------------------------------
 * SOLO DESARROLLO. getRepo() (lib/prestador/index.ts) la usa únicamente si
 * modoPortal() === 'local': NODE_ENV !== 'production' y fuera de Vercel. No tiene
 * ninguna de las garantías de la versión con Supabase (no hay RLS ni correo real):
 * existe para poder probar el portal de punta a punta sin un proyecto Supabase.
 *
 *  - Datos:    `.data/portal/db.json` (ignorado por git), con un candado de carpeta y
 *              escritura atómica (archivo temporal + rename) porque en desarrollo
 *              Next carga el módulo en varios procesos/paquetes a la vez.
 *  - Archivos: `.data/portal/archivos/<prestador_id>/<documento_id>`.
 *  - Sesión:   cookie firmada con HMAC (lib/prestador/sesion-local.ts).
 *  - Código de acceso: 6 dígitos, se DEVUELVE en `codigoDePrueba` (no se envía
 *              nada); vence a los 10 minutos y admite 5 intentos.
 *
 * Aplica las mismas reglas que la base de datos (supabase/migrations): cada método
 * actúa sobre el prestador de la sesión; el prestador nunca fija estado, motivo ni
 * fecha de revisión; reclamar un comercio lo deja 'por-confirmar'; un comercio, un
 * prestador; sin consentimiento vigente no hay ficha ni subida; los documentos no
 * se borran (reemplazar = versión siguiente).
 * ==========================================================================*/

import { createHash, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { cookies } from 'next/headers'
import { hoyISO } from '../sellos.ts'
import type { ModuloId } from '../sellos.ts'
import { buscarEnDirectorio, comercioPorClave } from './directorio.ts'
import {
  errCodigoInvalido, errComercioInexistente, errComercioReclamado, errFichaConfirmada, errInterno,
  errNoEncontrado, errSinConsentimiento, errSinFicha, errSinSesion, errTantosIntentos,
} from './mensajes.ts'
import { CONSENTIMIENTO_VERSION } from './repo.ts'
import type { RepoPrestador } from './repo.ts'
import {
  COOKIE_SESION_LOCAL, DURACION_SESION_LOCAL_SEG, firmarSesionLocal, leerSesionLocal,
} from './sesion-local.ts'
import { fallo, ok } from './tipos.ts'
import type {
  ComercioDirectorio, Consentimiento, DatosFicha, DocumentoSubido, ExpedientePortal, NuevoDocumento, Prestador,
  Resultado, Sesion,
} from './tipos.ts'
import {
  calcularVinculo, esCriterioId, esUuid, validarCodigoOtp, validarCorreo, validarDocumento, validarFicha, validarModulos,
} from './validar.ts'

const OTP_VIGENCIA_MS = 10 * 60_000
const OTP_MAX_INTENTOS = 5

/* ------------------------------------------------------------ base en archivo */
type FilaExpediente = { id: string; prestadorId: string; modulos: ModuloId[]; creadoEn: string }
type FilaDocumento = DocumentoSubido & { ruta: string }
type FilaDeclaracion = { expedienteId: string; criterioId: string; fecha: string }
type Db = {
  /** correo → usuario */
  usuarios: Record<string, { id: string; creadoEn: string }>
  /** correo → código pendiente (se guarda su hash, nunca el código) */
  otps: Record<string, { hash: string; expira: number; intentos: number }>
  consentimientos: { usuarioId: string; version: string; aceptadoEn: string }[]
  prestadores: Prestador[]
  expedientes: FilaExpediente[]
  documentos: FilaDocumento[]
  declaraciones: FilaDeclaracion[]
  /** clave de comercio → id del prestador que lo reclamó */
  reclamos: Record<string, string>
}

const vacia = (): Db => ({
  usuarios: {}, otps: {}, consentimientos: [], prestadores: [], expedientes: [], documentos: [], declaraciones: [], reclamos: {},
})

const raiz = () => path.join(process.cwd(), '.data', 'portal')
const rutaDb = () => path.join(raiz(), 'db.json')
const rutaArchivo = (prestadorId: string, documentoId: string) => path.join(raiz(), 'archivos', prestadorId, documentoId)

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms))
const codigoDe = (e: unknown) => (e as NodeJS.ErrnoException | null)?.code

async function leerDb(): Promise<Db> {
  try {
    return { ...vacia(), ...(JSON.parse(await readFile(rutaDb(), 'utf8')) as Partial<Db>) }
  } catch (e) {
    if (codigoDe(e) === 'ENOENT') return vacia()
    throw e
  }
}

async function guardarDb(db: Db): Promise<void> {
  const tmp = `${rutaDb()}.${process.pid}.${randomUUID()}.tmp`
  await writeFile(tmp, JSON.stringify(db, null, 2), 'utf8')
  await rename(tmp, rutaDb())
}

/** Candado entre procesos: una carpeta que solo uno puede crear. */
async function conCandado<T>(fn: () => Promise<T>): Promise<T> {
  await mkdir(raiz(), { recursive: true })
  const candado = path.join(raiz(), '.candado')
  const inicio = Date.now()
  for (;;) {
    try {
      await mkdir(candado)
      break
    } catch (e) {
      if (codigoDe(e) !== 'EEXIST') throw e
      try {
        // Un candado de más de 10 s es de un proceso que murió.
        if (Date.now() - (await stat(candado)).mtimeMs > 10_000) await rm(candado, { recursive: true, force: true })
      } catch {
        /* otro proceso lo acaba de soltar */
      }
      if (Date.now() - inicio > 8_000) throw new Error('No se pudo obtener el candado de .data/portal')
      await dormir(15)
    }
  }
  try {
    return await fn()
  } finally {
    await rm(candado, { recursive: true, force: true })
  }
}

/** Lee, aplica `fn` y guarda, todo bajo el candado. */
const transaccion = <T>(fn: (db: Db) => Promise<T> | T): Promise<T> =>
  conCandado(async () => {
    const db = await leerDb()
    const r = await fn(db)
    await guardarDb(db)
    return r
  })

/* ---------------------------------------------------------------- utilidades */
const ahora = () => new Date().toISOString()
const hashOtp = (email: string, codigo: string) => createHash('sha256').update(`${email}:${codigo}`).digest('hex')
const tieneConsentimiento = (db: Db, usuarioId: string) =>
  db.consentimientos.some((c) => c.usuarioId === usuarioId && c.version === CONSENTIMIENTO_VERSION)

const prestadorDe = (db: Db, usuarioId: string) => db.prestadores.find((p) => p.usuarioId === usuarioId) ?? null
const expedienteDe = (db: Db, prestadorId: string) => db.expedientes.find((e) => e.prestadorId === prestadorId) ?? null

const sinRuta = ({ ruta: _ruta, ...doc }: FilaDocumento): DocumentoSubido => doc

function armarExpediente(db: Db, e: FilaExpediente): ExpedientePortal {
  return {
    id: e.id,
    prestadorId: e.prestadorId,
    modulos: e.modulos,
    documentos: db.documentos.filter((d) => d.expedienteId === e.id).map(sinRuta),
    declaraciones: db.declaraciones.filter((d) => d.expedienteId === e.id).map((d) => ({ criterioId: d.criterioId, fecha: d.fecha })),
    auditorias: [], // solo las registra un auditor (otra tarea)
    creadoEn: e.creadoEn,
  }
}

/* ======================================================================== repo */
export class RepoLocal implements RepoPrestador {
  readonly modo = 'local' as const

  /* ---------------------------------------------------------------- acceso */
  async solicitarCodigo(email: string): Promise<Resultado<{ codigoDePrueba?: string }>> {
    const c = validarCorreo(email)
    if (!c.ok) return c
    const codigo = String(randomInt(0, 1_000_000)).padStart(6, '0')
    await transaccion((db) => {
      db.otps[c.valor] = { hash: hashOtp(c.valor, codigo), expira: Date.now() + OTP_VIGENCIA_MS, intentos: 0 }
    })
    return ok({ codigoDePrueba: codigo })
  }

  async verificarCodigo(email: string, codigo: string): Promise<Resultado<Sesion>> {
    const c = validarCorreo(email)
    if (!c.ok) return c
    const k = validarCodigoOtp(codigo)
    if (!k.ok) return k

    const r = await transaccion<Resultado<Sesion>>((db) => {
      const otp = db.otps[c.valor]
      if (!otp) return errCodigoInvalido()
      if (otp.expira <= Date.now()) {
        delete db.otps[c.valor]
        return errCodigoInvalido()
      }
      if (otp.intentos >= OTP_MAX_INTENTOS) return errTantosIntentos()

      const esperado = Buffer.from(otp.hash)
      const dado = Buffer.from(hashOtp(c.valor, k.valor))
      if (esperado.length !== dado.length || !timingSafeEqual(esperado, dado)) {
        otp.intentos++
        return otp.intentos >= OTP_MAX_INTENTOS ? errTantosIntentos() : errCodigoInvalido()
      }

      delete db.otps[c.valor] // un código sirve una sola vez
      const usuario = (db.usuarios[c.valor] ??= { id: randomUUID(), creadoEn: ahora() })
      return ok({ usuarioId: usuario.id, email: c.valor })
    })
    if (!r.ok) return r

    try {
      ;(await cookies()).set(COOKIE_SESION_LOCAL, firmarSesionLocal(r.valor), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: DURACION_SESION_LOCAL_SEG,
      })
    } catch {
      // cookies() solo se puede escribir desde una acción de servidor o una ruta (no al renderizar).
      return errInterno()
    }
    return r
  }

  async sesion(): Promise<Sesion | null> {
    const s = leerSesionLocal((await cookies()).get(COOKIE_SESION_LOCAL)?.value)
    if (!s) return null
    // Si se borró .data/portal, la cookie firmada ya no corresponde a nadie.
    const db = await leerDb()
    return Object.values(db.usuarios).some((u) => u.id === s.usuarioId) ? s : null
  }

  async cerrarSesion(): Promise<void> {
    try {
      ;(await cookies()).delete(COOKIE_SESION_LOCAL)
    } catch {
      /* fuera de una acción de servidor no se puede escribir la cookie */
    }
  }

  /* --------------------------------------------------------- consentimiento */
  async consentimiento(): Promise<Consentimiento | null> {
    const s = await this.sesion()
    if (!s) return null
    const c = (await leerDb()).consentimientos.find((x) => x.usuarioId === s.usuarioId && x.version === CONSENTIMIENTO_VERSION)
    return c ? { version: c.version, aceptadoEn: c.aceptadoEn } : null
  }

  async aceptarConsentimiento(version: string): Promise<Resultado<Consentimiento>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    if (version !== CONSENTIMIENTO_VERSION) {
      return fallo('invalido', 'El texto de privacidad cambió. Recarga la página para leer la versión vigente.')
    }
    return transaccion((db) => {
      let c = db.consentimientos.find((x) => x.usuarioId === s.usuarioId && x.version === version)
      if (!c) {
        c = { usuarioId: s.usuarioId, version, aceptadoEn: ahora() } // la fecha la pone el servidor
        db.consentimientos.push(c)
      }
      return ok({ version: c.version, aceptadoEn: c.aceptadoEn })
    })
  }

  /* ------------------------------------------------------------------ ficha */
  async buscarComercios(texto: string, municipio?: string): Promise<ComercioDirectorio[]> {
    const s = await this.sesion()
    if (!s) return []
    const db = await leerDb()
    const mio = prestadorDe(db, s.usuarioId)?.id
    return buscarEnDirectorio(texto, municipio).map((c) => ({
      ...c,
      reclamado: Boolean(db.reclamos[c.clave]) && db.reclamos[c.clave] !== mio,
    }))
  }

  async miFicha(): Promise<Prestador | null> {
    const s = await this.sesion()
    return s ? prestadorDe(await leerDb(), s.usuarioId) : null
  }

  async guardarFicha(datos: DatosFicha): Promise<Resultado<Prestador>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    const v = validarFicha(datos)
    if (!v.ok) return v
    const f = v.valor

    return transaccion<Resultado<Prestador>>((db) => {
      if (!tieneConsentimiento(db, s.usuarioId)) return errSinConsentimiento()
      const previa = prestadorDe(db, s.usuarioId)

      if (f.comercioClave) {
        if (!comercioPorClave(f.comercioClave)) return errComercioInexistente()
        const dueno = db.reclamos[f.comercioClave]
        if (dueno && dueno !== previa?.id) return errComercioReclamado() // un comercio, un prestador
      }
      const vinculo = calcularVinculo(previa, f) // reclamar deja 'por-confirmar', nunca 'confirmado'
      if (vinculo === 'bloqueado') return errFichaConfirmada()

      const prestador: Prestador = {
        id: previa?.id ?? randomUUID(),
        usuarioId: s.usuarioId,
        nombre: f.nombre,
        tipo: f.tipo,
        municipio: f.municipio,
        contacto: f.contacto,
        rnt: f.rnt,
        comercioClave: f.comercioClave,
        vinculo,
        creadoEn: previa?.creadoEn ?? ahora(),
      }
      if (previa?.comercioClave && previa.comercioClave !== f.comercioClave) delete db.reclamos[previa.comercioClave]
      if (f.comercioClave) db.reclamos[f.comercioClave] = prestador.id

      if (previa) db.prestadores[db.prestadores.indexOf(previa)] = prestador
      else {
        db.prestadores.push(prestador)
        db.expedientes.push({ id: randomUUID(), prestadorId: prestador.id, modulos: [], creadoEn: ahora() })
      }
      return ok(prestador)
    })
  }

  /* ------------------------------------------------------------ expediente */
  async miExpediente(): Promise<ExpedientePortal | null> {
    const s = await this.sesion()
    if (!s) return null
    const db = await leerDb()
    const p = prestadorDe(db, s.usuarioId)
    const e = p && expedienteDe(db, p.id)
    return e ? armarExpediente(db, e) : null
  }

  /** Sesión + ficha + expediente bajo el candado; si falta algo, el error que corresponde. */
  private async conExpediente<T>(
    fn: (db: Db, e: FilaExpediente, p: Prestador) => Promise<Resultado<T>> | Resultado<T>,
  ): Promise<Resultado<T>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    return transaccion<Resultado<T>>((db) => {
      if (!tieneConsentimiento(db, s.usuarioId)) return errSinConsentimiento()
      const p = prestadorDe(db, s.usuarioId)
      const e = p && expedienteDe(db, p.id)
      if (!p || !e) return errSinFicha()
      return fn(db, e, p)
    })
  }

  elegirModulos(modulos: ModuloId[]): Promise<Resultado<ExpedientePortal>> {
    const m = validarModulos(modulos)
    if (!m.ok) return Promise.resolve(m)
    return this.conExpediente((db, e) => {
      e.modulos = m.valor
      return ok(armarExpediente(db, e))
    })
  }

  declarar(criterioId: string, declara: boolean): Promise<Resultado<ExpedientePortal>> {
    if (!esCriterioId(criterioId)) return Promise.resolve(fallo('invalido', 'Ese criterio no existe.'))
    return this.conExpediente((db, e) => {
      const ya = db.declaraciones.some((d) => d.expedienteId === e.id && d.criterioId === criterioId)
      if (declara && !ya) db.declaraciones.push({ expedienteId: e.id, criterioId, fecha: hoyISO() })
      if (!declara) db.declaraciones = db.declaraciones.filter((d) => !(d.expedienteId === e.id && d.criterioId === criterioId))
      return ok(armarExpediente(db, e))
    })
  }

  async subirDocumento(d: NuevoDocumento): Promise<Resultado<DocumentoSubido>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    const v = validarDocumento(d)
    if (!v.ok) return v
    const x = v.valor

    return this.conExpediente(async (db, e, p) => {
      const id = randomUUID()
      const previos = db.documentos.filter((o) => o.expedienteId === e.id && o.tipo === x.tipo)
      const version = previos.reduce((max, o) => Math.max(max, o.version), 0) + 1

      await mkdir(path.dirname(rutaArchivo(p.id, id)), { recursive: true })
      await writeFile(rutaArchivo(p.id, id), x.archivo.bytes)

      // Lo anterior que valía (aceptado o en revisión) pasa a 'reemplazado'; un 'rechazado' se conserva.
      for (const o of previos) if (o.estado === 'aceptado' || o.estado === 'en-revision') o.estado = 'reemplazado'

      const fila: FilaDocumento = {
        id,
        expedienteId: e.id,
        tipo: x.tipo,
        version,
        archivo: { nombre: x.archivo.nombre, mime: x.archivo.mime, bytes: x.archivo.bytes.length, sha256: x.archivo.sha256 },
        emitido: x.emitido,
        vence: x.vence,
        referencia: x.referencia,
        estado: 'en-revision', // el prestador nunca decide el estado
        motivoRechazo: null,
        subidoEn: ahora(),
        revisadoEn: null,
        ruta: `${p.id}/${id}`,
      }
      db.documentos.push(fila)
      return ok(sinRuta(fila))
    })
  }

  async leerDocumento(documentoId: string): Promise<Resultado<{ bytes: Uint8Array; mime: string; nombre: string }>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    if (!esUuid(documentoId)) return errNoEncontrado()

    const db = await leerDb()
    const p = prestadorDe(db, s.usuarioId)
    const e = p && expedienteDe(db, p.id)
    const doc = e && db.documentos.find((x) => x.id === documentoId && x.expedienteId === e.id) // solo documentos PROPIOS
    if (!p || !doc) return errNoEncontrado()
    try {
      const bytes = new Uint8Array(await readFile(rutaArchivo(p.id, doc.id)))
      return ok({ bytes, mime: doc.archivo.mime, nombre: doc.archivo.nombre })
    } catch {
      return errNoEncontrado()
    }
  }
}
