import { NextResponse } from 'next/server'
import type {
  EnviarRequest, EnviarResponse, PlanAlerta, PlanComercio, PlanDay, PlanItem, PlanResponse,
} from '@/lib/plan'
import { buildEmailHtml, buildIcs } from '@/lib/enviar'
import { MARCA } from '@/lib/marca'
import { TERRITORIO_POR_SLUG } from '@/lib/territorio'
import { secretoFirma, verificar } from '@/lib/firma'
import { claveDestinatario, ipDe, limitar } from '@/lib/ratelimit'
import { verificarTurnstile } from '@/lib/turnstile'

export const runtime = 'nodejs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/
/** Nombre del saludo: solo letras, espacios y . ' - (nada de enlaces ni frases). */
const NOMBRE_RE = /^[\p{L}\p{M} .'-]{1,40}$/u
/** Texto libre de un ítem personalizado: sin enlaces ni dominios. */
const PARECE_ENLACE = /(:\/\/|www\.|[a-z0-9-]+\.(com|co|net|org|io|info|xyz|ly|me|app|link|site|top)\b|@)/i

const MAX_BYTES = 256 * 1024
const MAX_DIAS = 12
const MAX_POR_SECCION = 20
const MAX_COMERCIOS = 10
const MAX_ALERTAS = 3
const MAX_PERSONALIZADOS = 10

type Fallo = 'plan' | 'firma'
class PlanInvalido extends Error {
  constructor(readonly motivo: Fallo) {
    super(motivo)
  }
}

const json = (body: EnviarResponse, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers })

/* Reconstruye el plan solo con piezas firmadas por /api/plan (lib/firma.ts).
 * Lo que no viene firmado se descarta o se recalcula aquí; cualquier pieza con
 * firma inválida rechaza la solicitud completa. */
function sanearPlan(raw: unknown, secret: string): PlanResponse {
  const p = raw as Partial<PlanResponse> | null
  if (!p || typeof p !== 'object' || !Array.isArray(p.days) || p.days.length === 0 || p.days.length > MAX_DIAS) {
    throw new PlanInvalido('plan')
  }
  let personalizados = 0

  const lista = <T,>(v: unknown, max: number): T[] => {
    if (v == null) return []
    if (!Array.isArray(v) || v.length > max) throw new PlanInvalido('plan')
    return v as T[]
  }
  const item = (municipio: string) => (it: PlanItem): PlanItem => {
    if (!it || typeof it !== 'object') throw new PlanInvalido('plan')
    if (it.origen === 'personalizado' && !it.sig) {
      // Escrito por el usuario: solo título y lugar, cortos y sin enlaces.
      if (++personalizados > MAX_PERSONALIZADOS) throw new PlanInvalido('plan')
      const title = typeof it.title === 'string' ? it.title.trim() : ''
      const lugar = typeof it.lugar === 'string' && it.lugar.trim() && it.lugar.trim() !== '—' ? it.lugar.trim() : municipio
      if (!title || title.length > 80 || lugar.length > 80 || PARECE_ENLACE.test(title) || PARECE_ENLACE.test(lugar)) {
        throw new PlanInvalido('plan')
      }
      const kind = (['experiencia', 'gastronomia', 'alojamiento'] as const).includes(it.kind as 'experiencia')
        ? it.kind
        : 'experiencia'
      return {
        title, tipo: '', link: '', image: null, kind, lugar, lat: null, lng: null,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${lugar} Caldas Colombia`)}`,
        dificultad: null, duracion: null, rating: null, tel: null, whatsapp: null, web: null, desc: null,
        origen: 'personalizado',
      }
    }
    if (!verificar.item(it, secret)) throw new PlanInvalido('firma')
    return it
  }
  const comercio = (c: PlanComercio): PlanComercio => {
    if (!c || typeof c !== 'object' || !verificar.comercio(c, secret)) throw new PlanInvalido('firma')
    return c
  }
  const alerta = (a: PlanAlerta): PlanAlerta => {
    if (!a || typeof a !== 'object' || !verificar.alerta(a, secret)) throw new PlanInvalido('firma')
    return a
  }

  const days: PlanDay[] = p.days.map((d, i) => {
    if (!d || typeof d !== 'object' || typeof d.slug !== 'string' || !TERRITORIO_POR_SLUG[d.slug]) {
      throw new PlanInvalido('plan')
    }
    if (!verificar.cabecera(d, secret)) throw new PlanInvalido('firma')
    const narrative = d.narrative && verificar.narrativa(d, secret) ? d.narrative : null
    return {
      n: i + 1,
      slug: d.slug,
      municipio: d.municipio,
      subregion: d.subregion,
      plato: d.plato,
      narrative,
      items: lista<PlanItem>(d.items, MAX_POR_SECCION).map(item(d.municipio)),
      comer: lista<PlanItem>(d.comer, MAX_POR_SECCION).map(item(d.municipio)),
      dormir: lista<PlanItem>(d.dormir, MAX_POR_SECCION).map(item(d.municipio)),
      comercios: lista<PlanComercio>(d.comercios, MAX_COMERCIOS).map(comercio),
      operadores: lista<PlanComercio>(d.operadores, MAX_COMERCIOS).map(comercio),
      alertas: lista<PlanAlerta>(d.alertas, MAX_ALERTAS).map(alerta),
    }
  })

  // Campos de plan completo: se recalculan o se reducen a números acotados.
  const munis = [...new Set(days.map((d) => d.municipio))]
  const entero = (v: unknown, max: number) => Math.min(max, Math.max(0, Math.trunc(Number(v)) || 0))
  const imp = p.impacto
  return {
    days,
    usedInterests: [],
    note: null,
    shareText: '',
    mapsAllUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(munis.join(', ') + ', Caldas, Colombia')}`,
    mapsEmbedUrl: '',
    aiNarrative: false,
    impacto: imp && typeof imp === 'object'
      ? {
          comerciosAfectadosEnRuta: entero(imp.comerciosAfectadosEnRuta, 5000),
          municipiosAfectadosEnRuta: entero(imp.municipiosAfectadosEnRuta, munis.length),
          totalMunicipiosEnRuta: munis.length,
          indicePromedio: null,
          indiceVerificado: false,
          fuentesConectadas: 0,
          fuentesTotal: 0,
          sugeridos: [],
        }
      : undefined,
  }
}

/* Envía el itinerario aprobado por correo. Usa Resend si hay RESEND_API_KEY;
 * si no, devuelve el .ics en base64 para descargarlo desde el cliente. */
export async function POST(req: Request) {
  const ip = ipDe(req)
  const rl = await limitar('enviarIpMin', ip)
  if (!rl.ok) return json({ ok: false, enviado: false, reason: 'limite' }, 429, { 'Retry-After': String(rl.retryAfter) })

  const secret = secretoFirma()
  if (!secret) {
    console.error('[enviar] Falta PLAN_SIGNING_SECRET (≥ 32 caracteres) en producción.')
    return json({ ok: false, enviado: false, reason: 'config' }, 503)
  }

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

  // A partir de aquí sale un correo real con nuestra marca: desafío humano y cupos.
  if (!(await verificarTurnstile(body.turnstileToken, ip))) {
    return json({ ok: false, enviado: false, reason: 'captcha', ics: icsB64 }, 400)
  }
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
