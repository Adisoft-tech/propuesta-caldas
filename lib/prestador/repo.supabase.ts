/* ============================================================================
 * PORTAL DEL PRESTADOR — implementación con SUPABASE del repo (TER-36)
 * ----------------------------------------------------------------------------
 * Producción. Se activa cuando existen NEXT_PUBLIC_SUPABASE_URL y
 * NEXT_PUBLIC_SUPABASE_ANON_KEY (lib/prestador/modo.ts).
 *
 *  - Acceso:   Supabase Auth con código de 6 dígitos por correo (OTP):
 *              signInWithOtp + verifyOtp. La sesión vive en cookies que maneja
 *              @supabase/ssr con el adaptador de `cookies()` de Next; proxy.ts
 *              la refresca en cada navegación a /prestador.
 *  - Datos:    Postgres con RLS (supabase/migrations/20261201000000_portal_prestador.sql).
 *  - Archivos: Storage, bucket privado `evidencia`, carpeta `<prestador_id>/`.
 *
 * Todo se hace con el cliente DEL USUARIO (clave anónima + su sesión): lo que el
 * prestador puede ver y escribir lo decide RLS en la base de datos, no este código.
 * NO se usa la service role en ningún punto. Este archivo solo repite las
 * validaciones (lib/prestador/validar.ts) para dar mensajes claros antes de ir a la red.
 *
 * ESTADO: compila contra las versiones instaladas de @supabase/ssr y supabase-js,
 * pero NO se ha podido probar contra un proyecto Supabase real (aún no existe).
 * Sí está probada con Postgres real la migración y su RLS (supabase/tests).
 *
 * Datos personales: nada de esto escribe correos, nombres ni teléfonos en logs.
 * ==========================================================================*/

import { randomUUID } from 'node:crypto'
import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { claveDestinatario, limitar } from '../ratelimit.ts'
import type { Auditoria, DocId, ModuloId } from '../sellos.ts'
import { buscarEnDirectorio, comercioPorClave } from './directorio.ts'
import {
  errCodigoInvalido, errComercioInexistente, errComercioReclamado, errFichaConfirmada, errInterno,
  errNoEncontrado, errSinConsentimiento, errSinFicha, errSinSesion, errTantosIntentos,
} from './mensajes.ts'
import { CONSENTIMIENTO_VERSION } from './repo.ts'
import type { RepoPrestador } from './repo.ts'
import { fallo, ok } from './tipos.ts'
import type {
  ComercioDirectorio, Consentimiento, DatosFicha, DocumentoSubido, EstadoDocumento, ExpedientePortal,
  NuevoDocumento, Prestador, Resultado, Sesion, Vinculo,
} from './tipos.ts'
import {
  calcularVinculo, esCriterioId, esUuid, validarCodigoOtp, validarCorreo, validarDocumento, validarFicha, validarModulos,
} from './validar.ts'

const BUCKET = 'evidencia'

/* ------------------------------------------------------------------- filas */
type FilaPrestador = {
  id: string
  usuario_id: string
  nombre: string
  tipo: string
  municipio: string
  contacto: string | null
  rnt: string | null
  comercio_clave: string | null
  vinculo: Vinculo
  creado_en: string
}
const COLS_PRESTADOR = 'id, usuario_id, nombre, tipo, municipio, contacto, rnt, comercio_clave, vinculo, creado_en'

type FilaDocumento = {
  id: string
  expediente_id: string
  tipo: DocId
  version: number
  archivo_nombre: string
  archivo_mime: string
  archivo_bytes: number
  archivo_sha256: string
  emitido: string
  vence: string | null
  referencia: string | null
  estado: EstadoDocumento
  motivo_rechazo: string | null
  subido_en: string
  revisado_en: string | null
}
const COLS_DOCUMENTO =
  'id, expediente_id, tipo, version, archivo_nombre, archivo_mime, archivo_bytes, archivo_sha256, emitido, vence, referencia, estado, motivo_rechazo, subido_en, revisado_en'

const aPrestador = (f: FilaPrestador): Prestador => ({
  id: f.id,
  usuarioId: f.usuario_id,
  nombre: f.nombre,
  tipo: f.tipo,
  municipio: f.municipio,
  contacto: f.contacto,
  rnt: f.rnt,
  comercioClave: f.comercio_clave,
  vinculo: f.vinculo,
  creadoEn: f.creado_en,
})

const aDocumento = (f: FilaDocumento): DocumentoSubido => ({
  id: f.id,
  expedienteId: f.expediente_id,
  tipo: f.tipo,
  version: f.version,
  archivo: { nombre: f.archivo_nombre, mime: f.archivo_mime, bytes: f.archivo_bytes, sha256: f.archivo_sha256 },
  emitido: f.emitido,
  vence: f.vence,
  referencia: f.referencia,
  estado: f.estado,
  motivoRechazo: f.motivo_rechazo,
  subidoEn: f.subido_en,
  revisadoEn: f.revisado_en,
})

/** Error de PostgREST/Supabase, solo lo que usamos para decidir qué decirle al prestador. */
type ErrorDb = { code?: string; message?: string } | null

/* ================================================================ el repo */
export class RepoSupabase implements RepoPrestador {
  readonly modo = 'supabase' as const
  private sesionEnCurso: Promise<Sesion | null> | null = null

  /** Un repo por petición: el cliente de Supabase no se comparte entre usuarios. */
  constructor(private readonly sb: SupabaseClient) {}

  /* ---------------------------------------------------------------- acceso */
  async solicitarCodigo(email: string): Promise<Resultado<{ codigoDePrueba?: string }>> {
    const c = validarCorreo(email)
    if (!c.ok) return c
    // Freno propio por correo: evita que se use el portal para llenarle el buzón a alguien.
    const lim = await limitar('prestadorCodigoCorreoHora', claveDestinatario(c.valor))
    if (!lim.ok) return errTantosIntentos()

    const { error } = await this.sb.auth.signInWithOtp({ email: c.valor, options: { shouldCreateUser: true } })
    if (error) {
      if (error.status === 429 || error.code === 'over_email_send_rate_limit') return errTantosIntentos()
      return fallo('interno', 'No pudimos enviar el código. Intenta de nuevo en unos minutos.')
    }
    return ok({}) // en producción nunca se devuelve el código
  }

  async verificarCodigo(email: string, codigo: string): Promise<Resultado<Sesion>> {
    const c = validarCorreo(email)
    if (!c.ok) return c
    const k = validarCodigoOtp(codigo)
    if (!k.ok) return k

    const { data, error } = await this.sb.auth.verifyOtp({ email: c.valor, token: k.valor, type: 'email' })
    if (error) return error.status === 429 ? errTantosIntentos() : errCodigoInvalido()
    const user = data.user
    if (!user?.id) return errCodigoInvalido()

    this.sesionEnCurso = null
    return ok({ usuarioId: user.id, email: user.email ?? c.valor })
  }

  sesion(): Promise<Sesion | null> {
    // getClaims valida la firma del JWT (no confía a ciegas en la cookie).
    this.sesionEnCurso ??= this.sb.auth.getClaims().then(({ data }) => {
      const c = data?.claims
      return c?.sub && c.email ? { usuarioId: c.sub, email: c.email } : null
    })
    return this.sesionEnCurso
  }

  async cerrarSesion(): Promise<void> {
    this.sesionEnCurso = null
    await this.sb.auth.signOut({ scope: 'local' }) // solo este navegador, no los demás dispositivos
  }

  /* --------------------------------------------------------- consentimiento */
  async consentimiento(): Promise<Consentimiento | null> {
    const s = await this.sesion()
    if (!s) return null
    const { data } = await this.sb
      .from('consentimiento')
      .select('version, aceptado_en')
      .eq('usuario_id', s.usuarioId)
      .eq('version', CONSENTIMIENTO_VERSION)
      .maybeSingle<{ version: string; aceptado_en: string }>()
    return data ? { version: data.version, aceptadoEn: data.aceptado_en } : null
  }

  async aceptarConsentimiento(version: string): Promise<Resultado<Consentimiento>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    if (version !== CONSENTIMIENTO_VERSION) {
      return fallo('invalido', 'El texto de privacidad cambió. Recarga la página para leer la versión vigente.')
    }
    const { data, error } = await this.sb
      .from('consentimiento')
      .insert({ usuario_id: s.usuarioId, version }) // la fecha la pone la base de datos
      .select('version, aceptado_en')
      .single<{ version: string; aceptado_en: string }>()
    if (error) {
      if (error.code === '23505') {
        // Ya lo había aceptado: es idempotente.
        const previo = await this.consentimiento()
        return previo ? ok(previo) : errInterno()
      }
      return errInterno()
    }
    return ok({ version: data.version, aceptadoEn: data.aceptado_en })
  }

  /* ------------------------------------------------------------------ ficha */
  /** Claves reclamadas (de cualquiera), sin saber quién: función SECURITY DEFINER de la migración. */
  private async clavesReclamadas(): Promise<Set<string>> {
    const { data } = await this.sb.rpc('comercios_reclamados')
    return new Set(Array.isArray(data) ? (data as string[]) : [])
  }

  async buscarComercios(texto: string, municipio?: string): Promise<ComercioDirectorio[]> {
    const s = await this.sesion()
    if (!s) return []
    const [reclamadas, mia] = await Promise.all([this.clavesReclamadas(), this.miFicha()])
    return buscarEnDirectorio(texto, municipio).map((c) => ({
      ...c,
      reclamado: reclamadas.has(c.clave) && c.clave !== mia?.comercioClave,
    }))
  }

  async miFicha(): Promise<Prestador | null> {
    const s = await this.sesion()
    if (!s) return null
    const { data } = await this.sb
      .from('prestador')
      .select(COLS_PRESTADOR)
      .eq('usuario_id', s.usuarioId)
      .maybeSingle<FilaPrestador>()
    return data ? aPrestador(data) : null
  }

  async guardarFicha(datos: DatosFicha): Promise<Resultado<Prestador>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    const v = validarFicha(datos)
    if (!v.ok) return v
    const f = v.valor
    if (!(await this.consentimiento())) return errSinConsentimiento()

    const previa = await this.miFicha()
    if (f.comercioClave) {
      if (!comercioPorClave(f.comercioClave)) return errComercioInexistente()
      // Aviso amable. Quien decide de verdad es la restricción UNIQUE de la base de datos.
      if (f.comercioClave !== previa?.comercioClave && (await this.clavesReclamadas()).has(f.comercioClave)) {
        return errComercioReclamado()
      }
    }
    if (calcularVinculo(previa, f) === 'bloqueado') return errFichaConfirmada()

    // `vinculo` no se envía: lo calcula el trigger de la base (reclamar = 'por-confirmar').
    const campos = {
      nombre: f.nombre, tipo: f.tipo, municipio: f.municipio, contacto: f.contacto, rnt: f.rnt, comercio_clave: f.comercioClave,
    }
    const consulta = previa
      ? this.sb.from('prestador').update(campos).eq('id', previa.id)
      : this.sb.from('prestador').insert({ usuario_id: s.usuarioId, ...campos })
    const { data, error } = await consulta.select(COLS_PRESTADOR).single<FilaPrestador>()
    if (error) return this.errorDeFicha(error)
    return ok(aPrestador(data))
  }

  private errorDeFicha(e: NonNullable<ErrorDb>): Resultado<never> {
    const m = e.message ?? ''
    if (m.includes('comercio_ya_reclamado')) return errComercioReclamado()
    if (m.includes('ficha_confirmada')) return errFichaConfirmada()
    if (e.code === '42501') return fallo('no-permitido', 'No tienes permiso para hacer ese cambio.')
    return errInterno()
  }

  /* ------------------------------------------------------------ expediente */
  async miExpediente(): Promise<ExpedientePortal | null> {
    const p = await this.miFicha()
    if (!p) return null
    const { data: e } = await this.sb
      .from('expediente')
      .select('id, prestador_id, modulos, creado_en')
      .eq('prestador_id', p.id)
      .maybeSingle<{ id: string; prestador_id: string; modulos: ModuloId[]; creado_en: string }>()
    if (!e) return null

    const [docs, decl, aud] = await Promise.all([
      this.sb.from('documento').select(COLS_DOCUMENTO).eq('expediente_id', e.id).order('tipo').order('version').returns<FilaDocumento[]>(),
      this.sb.from('declaracion').select('criterio_id, fecha').eq('expediente_id', e.id).returns<{ criterio_id: string; fecha: string }[]>(),
      this.sb
        .from('auditoria')
        .select('modulo, fecha, vence, auditor')
        .eq('expediente_id', e.id)
        .returns<{ modulo: ModuloId; fecha: string; vence: string | null; auditor: string }[]>(),
    ])
    if (docs.error || decl.error || aud.error) throw new Error('No se pudo leer el expediente del prestador')

    const auditorias: Auditoria[] = aud.data.map((a) => ({
      modulo: a.modulo, fecha: a.fecha, auditor: a.auditor, ...(a.vence ? { vence: a.vence } : {}),
    }))
    return {
      id: e.id,
      prestadorId: e.prestador_id,
      modulos: e.modulos,
      documentos: docs.data.map(aDocumento),
      declaraciones: decl.data.map((d) => ({ criterioId: d.criterio_id, fecha: d.fecha })),
      auditorias,
      creadoEn: e.creado_en,
    }
  }

  /** Sesión + consentimiento vigente + ficha + expediente, o el error que corresponde. */
  private async contexto(): Promise<Resultado<{ expedienteId: string; prestadorId: string }>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    if (!(await this.consentimiento())) return errSinConsentimiento()
    const p = await this.miFicha()
    if (!p) return errSinFicha()
    const { data: e } = await this.sb.from('expediente').select('id').eq('prestador_id', p.id).maybeSingle<{ id: string }>()
    if (!e) return errSinFicha()
    return ok({ expedienteId: e.id, prestadorId: p.id })
  }

  private async conExpedienteActualizado(): Promise<Resultado<ExpedientePortal>> {
    const ep = await this.miExpediente()
    return ep ? ok(ep) : errSinFicha()
  }

  async elegirModulos(modulos: ModuloId[]): Promise<Resultado<ExpedientePortal>> {
    const m = validarModulos(modulos)
    if (!m.ok) return m
    const ctx = await this.contexto()
    if (!ctx.ok) return ctx
    const { error } = await this.sb.from('expediente').update({ modulos: m.valor }).eq('id', ctx.valor.expedienteId)
    if (error) return errInterno()
    return this.conExpedienteActualizado()
  }

  async declarar(criterioId: string, declara: boolean): Promise<Resultado<ExpedientePortal>> {
    if (!esCriterioId(criterioId)) return fallo('invalido', 'Ese criterio no existe.')
    const ctx = await this.contexto()
    if (!ctx.ok) return ctx
    const { expedienteId } = ctx.valor
    if (declara) {
      const { error } = await this.sb.from('declaracion').insert({ expediente_id: expedienteId, criterio_id: criterioId })
      if (error && error.code !== '23505') return errInterno() // 23505: ya estaba declarado
    } else {
      const { error } = await this.sb.from('declaracion').delete().eq('expediente_id', expedienteId).eq('criterio_id', criterioId)
      if (error) return errInterno()
    }
    return this.conExpedienteActualizado()
  }

  async subirDocumento(d: NuevoDocumento): Promise<Resultado<DocumentoSubido>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    const v = validarDocumento(d)
    if (!v.ok) return v
    const x = v.valor
    const ctx = await this.contexto()
    if (!ctx.ok) return ctx
    const { expedienteId, prestadorId } = ctx.valor

    // 1) El archivo, con el cliente del usuario: la política de Storage lo limita a su carpeta
    //    y no permite sobrescribir. 2) La fila: la base calcula la versión y marca la anterior.
    const id = randomUUID()
    const ruta = `${prestadorId}/${id}`
    const subida = await this.sb.storage.from(BUCKET).upload(ruta, x.archivo.bytes, {
      contentType: x.archivo.mime, // el tipo REAL (por bytes), no el que declaró el navegador
      upsert: false,
    })
    if (subida.error) return fallo('interno', 'No pudimos guardar el archivo. Intenta de nuevo en unos minutos.')

    const { data, error } = await this.sb
      .from('documento')
      .insert({
        id,
        expediente_id: expedienteId,
        tipo: x.tipo,
        archivo_nombre: x.archivo.nombre,
        archivo_mime: x.archivo.mime,
        archivo_bytes: x.archivo.bytes.length,
        archivo_sha256: x.archivo.sha256,
        archivo_ruta: ruta,
        emitido: x.emitido,
        vence: x.vence,
        referencia: x.referencia,
        // estado, motivo_rechazo y revisado_en NO se envían: la base solo acepta 'en-revision'.
      })
      .select(COLS_DOCUMENTO)
      .single<FilaDocumento>()
    // Si falla aquí queda un archivo huérfano y privado en Storage: el usuario no puede borrarlo
    // (a propósito) y una limpieza periódica con la service role lo retira.
    if (error) return error.code === '42501' ? fallo('no-permitido', 'No tienes permiso para subir ese documento.') : errInterno()
    return ok(aDocumento(data))
  }

  async leerDocumento(documentoId: string): Promise<Resultado<{ bytes: Uint8Array; mime: string; nombre: string }>> {
    const s = await this.sesion()
    if (!s) return errSinSesion()
    if (!esUuid(documentoId)) return errNoEncontrado()

    // RLS: si el documento no es suyo, la consulta no devuelve nada (igual que si no existiera).
    const { data } = await this.sb
      .from('documento')
      .select('archivo_ruta, archivo_mime, archivo_nombre')
      .eq('id', documentoId)
      .maybeSingle<{ archivo_ruta: string; archivo_mime: string; archivo_nombre: string }>()
    if (!data) return errNoEncontrado()

    const { data: blob, error } = await this.sb.storage.from(BUCKET).download(data.archivo_ruta)
    if (error || !blob) return errNoEncontrado()
    return ok({ bytes: new Uint8Array(await blob.arrayBuffer()), mime: data.archivo_mime, nombre: data.archivo_nombre })
  }
}

/* ---------------------------------------------------------------- fábrica */
/** Crea el repo de esta petición con su cliente de Supabase y las cookies de sesión de Next. */
export async function crearRepoSupabase(): Promise<RepoSupabase> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !clave) throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY')

  const jar = await cookies()
  const sb = createServerClient(url, clave, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(lista) {
        try {
          for (const { name, value, options } of lista) jar.set(name, value, options)
        } catch {
          // Al renderizar un componente de servidor no se pueden escribir cookies:
          // proxy.ts ya refresca la sesión en cada navegación a /prestador.
        }
      },
    },
  })
  return new RepoSupabase(sb)
}
