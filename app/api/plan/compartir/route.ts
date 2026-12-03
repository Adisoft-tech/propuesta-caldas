import { NextResponse } from 'next/server'
import { secretoFirma } from '@/lib/firma'
import { MAX_BYTES, PlanInvalido, sanearPlan } from '@/lib/sanear-plan'
import { guardarPlanCompartido } from '@/lib/plan-compartido'
import { ipDe, limitar } from '@/lib/ratelimit'

export const runtime = 'nodejs'

type Respuesta = { ok: true; id: string } | { ok: false; reason: 'limite' | 'plan' | 'firma' | 'sin-almacen' | 'error' }
const json = (b: Respuesta, status = 200, headers?: HeadersInit) =>
  NextResponse.json(b, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

/* Guarda una copia del plan y devuelve el id de su enlace /p/<id> (TER-55).
 * El plan pasa por el mismo saneamiento que el correo: solo piezas firmadas por
 * /api/plan. No se guarda nada personal: el nombre de quien viaja va solo en el
 * texto de WhatsApp, que arma el navegador. */
export async function POST(req: Request) {
  const rl = await limitar('compartirIpHora', ipDe(req))
  if (!rl.ok) return json({ ok: false, reason: 'limite' }, 429, { 'Retry-After': String(rl.retryAfter) })

  if (Number(req.headers.get('content-length') || 0) > MAX_BYTES) return json({ ok: false, reason: 'plan' }, 413)
  let body: { plan?: unknown; lang?: unknown }
  try {
    const raw = await req.text()
    if (raw.length > MAX_BYTES) return json({ ok: false, reason: 'plan' }, 413)
    body = JSON.parse(raw) as typeof body
  } catch {
    return json({ ok: false, reason: 'plan' }, 400)
  }

  let plan
  try {
    plan = sanearPlan(body.plan, secretoFirma())
  } catch (e) {
    return json({ ok: false, reason: e instanceof PlanInvalido ? e.motivo : 'plan' }, 400)
  }

  const r = await guardarPlanCompartido(plan, body.lang === 'en' ? 'en' : 'es')
  if (r.ok) return json({ ok: true, id: r.id })
  return json({ ok: false, reason: r.reason }, r.reason === 'sin-almacen' ? 503 : 502)
}
