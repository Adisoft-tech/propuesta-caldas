/* ============================================================================
 * Límites de uso de los endpoints públicos (TER-29)
 * ----------------------------------------------------------------------------
 * Con Upstash Redis configurado (UPSTASH_REDIS_REST_URL/TOKEN, o KV_REST_API_URL/
 * TOKEN si viene de la integración de Vercel) el conteo es global entre
 * instancias. Sin Upstash cae a un contador en memoria: sirve en local y como
 * freno parcial, pero en Vercel cada instancia cuenta por separado.
 * ==========================================================================*/

import { Ratelimit, type Duration } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

type Regla = { max: number; ventana: Duration; ms: number }

export const REGLAS = {
  /** /api/plan llama a Groq y al catálogo: armar, regenerar días y cambiar idioma. */
  planIpMin: { max: 20, ventana: '1 m', ms: 60_000 },
  /** /api/enviar por IP. */
  enviarIpMin: { max: 5, ventana: '1 m', ms: 60_000 },
  /** Correos reales enviados por IP al día. */
  correoIpDia: { max: 10, ventana: '1 d', ms: 86_400_000 },
  /** Correos que puede recibir un mismo destinatario al día. */
  correoDestinoDia: { max: 3, ventana: '1 d', ms: 86_400_000 },
} satisfies Record<string, Regla>

export type NombreRegla = keyof typeof REGLAS

function redis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  return url && token ? new Redis({ url, token }) : null
}

const limitadores = new Map<NombreRegla, Ratelimit>()
function upstash(nombre: NombreRegla): Ratelimit | null {
  const hit = limitadores.get(nombre)
  if (hit) return hit
  const r = redis()
  if (!r) return null
  const regla = REGLAS[nombre]
  const rl = new Ratelimit({
    redis: r,
    limiter: Ratelimit.slidingWindow(regla.max, regla.ventana),
    prefix: `rc:${nombre}`,
    // Si Upstash no responde en 1 s, la librería deja pasar la solicitud.
    timeout: 1000,
  })
  limitadores.set(nombre, rl)
  return rl
}

/* Respaldo en memoria (ventana fija). */
const memoria = new Map<string, { n: number; reset: number }>()
function enMemoria(nombre: NombreRegla, clave: string): { ok: boolean; reset: number } {
  const { max, ms } = REGLAS[nombre]
  const k = `${nombre}:${clave}`
  const ahora = Date.now()
  if (memoria.size > 10_000) {
    for (const [kk, v] of memoria) if (v.reset <= ahora) memoria.delete(kk)
  }
  const e = memoria.get(k)
  if (!e || e.reset <= ahora) {
    memoria.set(k, { n: 1, reset: ahora + ms })
    return { ok: true, reset: ahora + ms }
  }
  e.n++
  return { ok: e.n <= max, reset: e.reset }
}

/** Cuenta una solicitud contra la regla. `retryAfter` en segundos si se excede. */
export async function limitar(
  nombre: NombreRegla,
  clave: string,
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const rl = upstash(nombre)
  let ok: boolean
  let reset: number
  if (rl) {
    try {
      const r = await rl.limit(clave)
      ok = r.success
      reset = r.reset
    } catch {
      ;({ ok, reset } = enMemoria(nombre, clave))
    }
  } else {
    ;({ ok, reset } = enMemoria(nombre, clave))
  }
  return ok ? { ok: true } : { ok: false, retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) }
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
