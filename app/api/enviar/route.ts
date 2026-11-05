import { NextResponse } from 'next/server'
import type { EnviarRequest, EnviarResponse, PlanResponse } from '@/lib/plan'
import { buildEmailHtml, buildIcs } from '@/lib/enviar'
import { MARCA } from '@/lib/marca'

export const runtime = 'nodejs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/

/* Envía el itinerario aprobado por correo. Usa Resend si hay RESEND_API_KEY;
 * si no, devuelve el .ics en base64 para descargarlo desde el cliente. */
export async function POST(req: Request) {
  let body: EnviarRequest
  try {
    body = (await req.json()) as EnviarRequest
  } catch {
    return NextResponse.json({ ok: false, enviado: false, reason: 'error' } satisfies EnviarResponse, { status: 400 })
  }

  const email = (body.email || '').trim()
  const nombre = (body.nombre || '').trim() || undefined
  const lang: 'es' | 'en' = body.lang === 'en' ? 'en' : 'es'
  const fechaInicio = body.fechaInicio && FECHA_RE.test(body.fechaInicio) ? body.fechaInicio : null
  const plan = body.plan as PlanResponse | undefined

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, enviado: false, reason: 'email' } satisfies EnviarResponse, { status: 400 })
  }
  if (!plan || !Array.isArray(plan.days) || plan.days.length === 0) {
    return NextResponse.json({ ok: false, enviado: false, reason: 'plan' } satisfies EnviarResponse, { status: 400 })
  }

  const html = buildEmailHtml(plan, { nombre, fechaInicio, lang })
  let ics: string | null = null
  try {
    if (fechaInicio) ics = buildIcs(plan, fechaInicio, lang)
  } catch {
    ics = null
  }
  const icsB64 = ics ? Buffer.from(ics, 'utf8').toString('base64') : null

  const subject =
    lang === 'en'
      ? MARCA.salida.correoAsunto(plan.days.length, 'en')
      : MARCA.salida.correoAsunto(plan.days.length, 'es')

  const key = process.env.RESEND_API_KEY
  if (!key) {
    return NextResponse.json({
      ok: true,
      enviado: false,
      reason: 'sin-proveedor',
      ics: icsB64,
    } satisfies EnviarResponse)
  }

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
      const detail = await res.text().catch(() => '')
      return NextResponse.json(
        { ok: false, enviado: false, reason: 'error', ics: icsB64, detail } as EnviarResponse & { detail: string },
        { status: 502 },
      )
    }
    return NextResponse.json({ ok: true, enviado: true, ics: icsB64 } satisfies EnviarResponse)
  } catch (e) {
    return NextResponse.json(
      { ok: false, enviado: false, reason: 'error', ics: icsB64, detail: String(e) } as EnviarResponse & { detail: string },
      { status: 502 },
    )
  }
}
