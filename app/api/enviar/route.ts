import { NextResponse } from 'next/server'
import type { EnviarRequest, EnviarResponse, PlanResponse } from '@/lib/plan'
import { buildEmailHtml, buildIcs } from '@/lib/enviar'
import { MARCA } from '@/lib/marca'
import { secretoFirma } from '@/lib/firma'
import { MAX_BYTES, PlanInvalido, sanearPlan } from '@/lib/sanear-plan'
import { claveDestinatario, ipDe, limitar } from '@/lib/ratelimit'

export const runtime = 'nodejs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/
/** Nombre del saludo: solo letras, espacios y . ' - (nada de enlaces ni frases). */
const NOMBRE_RE = /^[\p{L}\p{M} .'-]{1,40}$/u
const json = (body: EnviarResponse, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers })

/* Envía el itinerario aprobado por correo. Usa Resend si hay RESEND_API_KEY;
 * si no, devuelve el .ics en base64 para descargarlo desde el cliente. */
export async function POST(req: Request) {
  const ip = ipDe(req)
  const rl = await limitar('enviarIpMin', ip)
  if (!rl.ok) return json({ ok: false, enviado: false, reason: 'limite' }, 429, { 'Retry-After': String(rl.retryAfter) })

  const secret = secretoFirma()

  // Tamaño acotado: se lee el cuerpo como texto antes de parsearlo.
  if (Number(req.headers.get('content-length') || 0) > MAX_BYTES) {
    return json({ ok: false, enviado: false, reason: 'plan' }, 413)
  }
  let body: EnviarRequest
  try {
    const raw = await req.text()
    if (raw.length > MAX_BYTES) return json({ ok: false, enviado: false, reason: 'plan' }, 413)
    body = JSON.parse(raw) as EnviarRequest
  } catch {
    return json({ ok: false, enviado: false, reason: 'error' }, 400)
  }

  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const nombreRaw = typeof body.nombre === 'string' ? body.nombre.trim() : ''
  const nombre = NOMBRE_RE.test(nombreRaw) ? nombreRaw : undefined
  const lang: 'es' | 'en' = body.lang === 'en' ? 'en' : 'es'
  const fechaInicio = typeof body.fechaInicio === 'string' && FECHA_RE.test(body.fechaInicio) ? body.fechaInicio : null

  if (email.length > 254 || !EMAIL_RE.test(email)) return json({ ok: false, enviado: false, reason: 'email' }, 400)

  let plan: PlanResponse
  try {
    plan = sanearPlan(body.plan, secret)
  } catch (e) {
    const reason = e instanceof PlanInvalido ? e.motivo : 'plan'
    return json({ ok: false, enviado: false, reason }, 400)
  }

  const html = buildEmailHtml(plan, { nombre, fechaInicio, lang })
  let ics: string | null = null
  try {
    if (fechaInicio) ics = buildIcs(plan, fechaInicio, lang)
  } catch {
    ics = null
  }
  const icsB64 = ics ? Buffer.from(ics, 'utf8').toString('base64') : null

  const key = process.env.RESEND_API_KEY
  if (!key) return json({ ok: true, enviado: false, reason: 'sin-proveedor', ics: icsB64 })

  // A partir de aquí sale un correo real con nuestra marca: cupos por IP y por destinatario.
  for (const [regla, clave] of [['correoIpDia', ip], ['correoDestinoDia', claveDestinatario(email)]] as const) {
    const r = await limitar(regla, clave)
    if (!r.ok) {
      return json({ ok: false, enviado: false, reason: 'limite', ics: icsB64 }, 429, { 'Retry-After': String(r.retryAfter) })
    }
  }

  const subject = MARCA.salida.correoAsunto(plan.days.length, lang)
  const from = process.env.RESEND_FROM || MARCA.salida.emailFrom
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        subject,
        html,
        attachments: icsB64
          ? [{ filename: 'itinerario-caldas.ics', content: icsB64, content_type: 'text/calendar' }]
          : undefined,
      }),
    })
    if (!res.ok) {
      console.error('[enviar] Resend respondió', res.status, await res.text().catch(() => ''))
      return json({ ok: false, enviado: false, reason: 'error', ics: icsB64 }, 502)
    }
    return json({ ok: true, enviado: true, ics: icsB64 })
  } catch (e) {
    console.error('[enviar] Error al llamar a Resend', e)
    return json({ ok: false, enviado: false, reason: 'error', ics: icsB64 }, 502)
  }
}
