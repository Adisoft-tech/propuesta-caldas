/* ============================================================================
 * PORTAL DEL PRESTADOR — contrato de la capa de datos (TER-36)
 * ----------------------------------------------------------------------------
 * La interfaz (app/prestador) SOLO habla con esta interfaz; nunca con Supabase
 * ni con archivos directamente. Hay dos implementaciones:
 *
 *   repo.supabase.ts  producción: Supabase Auth (OTP por correo) + Postgres con RLS
 *                     + Storage privado. Es la que debe usarse con datos reales.
 *   repo.local.ts     desarrollo: archivos en `.data/portal/` (ignorado por git) y
 *                     sesión en una cookie firmada. El código del OTP se devuelve
 *                     en pantalla ("modo de prueba"). NUNCA se activa en producción.
 *
 * `getRepo()` (lib/prestador/index.ts) decide cuál usar con `modoPortal()`.
 *
 * Todos los métodos actúan SIEMPRE sobre el prestador de la sesión actual: ninguno
 * recibe un `prestadorId`. Quien llame no puede pedir datos de otro prestador; en
 * Supabase eso lo garantiza además RLS en la base de datos.
 * ==========================================================================*/

import type { ModuloId } from '../sellos.ts'
import type {
  ComercioDirectorio,
  Consentimiento,
  DatosFicha,
  DocumentoSubido,
  ExpedientePortal,
  NuevoDocumento,
  Prestador,
  Resultado,
  Sesion,
} from './tipos.ts'

/** Cómo está el portal en este entorno. */
export type ModoPortal = 'supabase' | 'local' | 'apagado'

export interface RepoPrestador {
  readonly modo: Exclude<ModoPortal, 'apagado'>

  /* ---------------------------------------------------------------- acceso */
  /** Envía un código de 6 dígitos al correo (crea la cuenta si no existe).
   *  En modo local no envía nada y devuelve `codigoDePrueba` para mostrarlo. */
  solicitarCodigo(email: string): Promise<Resultado<{ codigoDePrueba?: string }>>
  /** Valida el código y abre la sesión (cookie). */
  verificarCodigo(email: string, codigo: string): Promise<Resultado<Sesion>>
  sesion(): Promise<Sesion | null>
  cerrarSesion(): Promise<void>

  /* --------------------------------------------------------- consentimiento */
  consentimiento(): Promise<Consentimiento | null>
  /** Registra que la persona aceptó el texto `version` (quién, cuándo, qué versión). */
  aceptarConsentimiento(version: string): Promise<Resultado<Consentimiento>>

  /* ------------------------------------------------------------------ ficha */
  /** Busca en el directorio de 99 comercios (por nombre o municipio). Requiere sesión. */
  buscarComercios(texto: string, municipio?: string): Promise<ComercioDirectorio[]>
  miFicha(): Promise<Prestador | null>
  /** Crea o actualiza la ficha. Con `comercioClave` la VINCULA (vinculo 'por-confirmar');
   *  si otro prestador ya lo reclamó, falla con 'no-permitido'. Exige consentimiento. */
  guardarFicha(datos: DatosFicha): Promise<Resultado<Prestador>>

  /* ------------------------------------------------------------ expediente */
  /** El expediente del prestador (se crea vacío con la ficha). null si aún no hay ficha. */
  miExpediente(): Promise<ExpedientePortal | null>
  elegirModulos(modulos: ModuloId[]): Promise<Resultado<ExpedientePortal>>
  /** Marca o quita la declaración (nivel 1) de un criterio. */
  declarar(criterioId: string, declara: boolean): Promise<Resultado<ExpedientePortal>>
  /** Guarda un documento. Valida tipo real por contenido (PDF/JPEG/PNG/WebP), tamaño ≤ 4 MB,
   *  que el tipo de documento exista y que las fechas sean coherentes. Si ya había uno del mismo
   *  tipo crea la versión siguiente y conserva el historial. Nace 'en-revision'. */
  subirDocumento(d: NuevoDocumento): Promise<Resultado<DocumentoSubido>>
  /** Lee los bytes de un documento PROPIO (para que el prestador lo vea). */
  leerDocumento(documentoId: string): Promise<Resultado<{ bytes: Uint8Array; mime: string; nombre: string }>>
}

/** Texto y versión del consentimiento vigente: borrador hasta que lo revise un abogado (TER-24). */
export const CONSENTIMIENTO_VERSION = 'borrador-2026-12'

/** Límites de subida (Vercel acepta ~4,5 MB por petición). */
export const LIMITE_ARCHIVO_BYTES = 4 * 1024 * 1024
export const TIPOS_PERMITIDOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const
