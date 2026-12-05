/* ============================================================================
 * Límites de uso de los endpoints públicos (TER-29)
 * ----------------------------------------------------------------------------
 * Contador en memoria con ventana fija, sin servicios ni variables externas.
 * En Vercel cada instancia de la función lleva su propia cuenta, así que el
 * tope real puede ser algo mayor bajo mucha carga; para el tráfico del demo
 * (pocas instancias, reutilizadas por Fluid Compute) es un freno suficiente.
 * ==========================================================================*/

type Regla = { max: number; ms: number }

export const REGLAS = {
  /** /api/plan llama a Groq y al catálogo: armar, regenerar días y cambiar idioma. */
  planIpMin: { max: 20, ms: 60_000 },
  /** /api/ruta (mapa del recorrido): consulta de rutas por carretera, por IP. */
  rutaIpMin: { max: 30, ms: 60_000 },
  /** /api/enviar por IP. */
  enviarIpMin: { max: 5, ms: 60_000 },
  /** Correos reales enviados por IP al día. */
  correoIpDia: { max: 10, ms: 86_400_000 },
  /** Correos que puede recibir un mismo destinatario al día. */
  correoDestinoDia: { max: 3, ms: 86_400_000 },
  /** Planes que una misma IP puede guardar para compartir por enlace (TER-55). */
  compartirIpHora: { max: 20, ms: 3_600_000 },
  /** Portal del prestador: subidas de documentos por IP. */
  prestadorDocumentosIpMin: { max: 20, ms: 60_000 },
  /** Portal del prestador: códigos de acceso (OTP) que puede pedir un mismo correo por hora. */
  prestadorCodigoCorreoHora: { max: 5, ms: 3_600_000 },
} satisfies Record<string, Regla>

export type NombreRegla = keyof typeof REGLAS

const memoria = new Map<string, { n: number; reset: number }>()

/** Cuenta una solicitud contra la regla. `retryAfter` en segundos si se excede. */
export async function limitar(
  nombre: NombreRegla,
  clave: string,
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const { max, ms } = REGLAS[nombre]
  const k = `${nombre}:${clave}`
  const ahora = Date.now()
  if (memoria.size > 10_000) {
    for (const [kk, v] of memoria) if (v.reset <= ahora) memoria.delete(kk)
  }
  const e = memoria.get(k)
  if (!e || e.reset <= ahora) {
    memoria.set(k, { n: 1, reset: ahora + ms })
    return { ok: true }
  }
  e.n++
  return e.n <= max ? { ok: true } : { ok: false, retryAfter: Math.max(1, Math.ceil((e.reset - ahora) / 1000)) }
}

/** IP del cliente. En Vercel, x-forwarded-for la fija la plataforma. */
export function ipDe(req: Request): string {
  const xff = req.headers.get('x-forwarded-for')
  const ip = xff?.split(',')[0]?.trim() || req.headers.get('x-real-ip')?.trim()
  return ip || 'desconocida'
}

/** Normaliza el destinatario para que "Ana+1@x.com" y "ana@x.com" cuenten igual. */
export function claveDestinatario(email: string): string {
  const [user = '', dom = ''] = email.toLowerCase().split('@')
  return `${user.split('+')[0]!.replace(/\./g, dom === 'gmail.com' || dom === 'googlemail.com' ? '' : '.')}@${dom}`
}
