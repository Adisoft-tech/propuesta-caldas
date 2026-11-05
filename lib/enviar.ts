/* ============================================================================
 * Envío del itinerario aprobado por correo + archivo de calendario (.ics)
 * ----------------------------------------------------------------------------
 * - buildIcs: un evento de día completo por cada día del plan, desde la fecha
 *   de inicio que ponga el usuario (opcional). Formato iCalendar RFC 5545,
 *   compatible con Gmail, Outlook y Apple Calendar.
 * - buildEmailHtml: cuerpo HTML del correo con el itinerario día por día,
 *   enlaces a las fichas reales y a Google Maps, operadores del directorio del
 *   sismo y el plato típico.
 *
 * Sin dependencias: el .ics es texto plano y el correo es HTML embebido.
 * ==========================================================================*/

import type { PlanResponse, PlanDay, PlanItem, PlanComercio } from './plan'

type Lang = 'es' | 'en'
const L = <T,>(lang: Lang, es: T, en: T) => (lang === 'en' ? en : es)

/* --------------------------------------------------------------------- .ics */
function icsEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}
/** Envuelve líneas largas a 75 octetos (RFC 5545). */
function fold(line: string): string {
  const out: string[] = []
  let cur = line
  while (cur.length > 74) {
    out.push(cur.slice(0, 74))
    cur = ' ' + cur.slice(74)
  }
  out.push(cur)
  return out.join('\r\n')
}
function ymd(d: Date): string {
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}
function stamp(d: Date): string {
  return `${ymd(d)}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}Z`
}

function dayLines(day: PlanDay, lang: Lang): string[] {
  const names = (arr?: PlanItem[]) => (arr ?? []).map((i) => i.title)
  const parts: string[] = []
  if (day.narrative) parts.push(day.narrative)
  const hacer = names(day.items)
  if (hacer.length) parts.push(`${L(lang, 'Qué hacer', 'What to do')}: ${hacer.join(', ')}`)
  if (day.plato) parts.push(`${L(lang, 'Plato típico', 'Typical dish')}: ${day.plato.plato}`)
  const comer = names(day.comer)
  if (comer.length) parts.push(`${L(lang, 'Dónde comer', 'Where to eat')}: ${comer.join(', ')}`)
  const dormir = names(day.dormir)
  if (dormir.length) parts.push(`${L(lang, 'Dónde dormir', 'Where to stay')}: ${dormir.join(', ')}`)
  const ops = (day.operadores ?? []).map((o) => o.negocio)
  if (ops.length) parts.push(`${L(lang, 'Operadores locales', 'Local operators')}: ${ops.join(', ')}`)
  return parts
}

/**
 * @param fechaInicio AAAA-MM-DD. Cada día del plan es un evento de día completo
 *   consecutivo a partir de esa fecha.
 */
export function buildIcs(plan: PlanResponse, fechaInicio: string, lang: Lang): string {
  const [y, m, d] = fechaInicio.split('-').map(Number)
  const start = new Date(y!, (m! - 1), d!)
  if (Number.isNaN(start.getTime())) throw new Error('fecha inválida')
  const now = new Date()
  const uidBase = `caldas-${ymd(start)}-${Math.random().toString(36).slice(2, 8)}`

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Adisoft//Caldas es Natural//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(L(lang, 'Mi itinerario por Caldas', 'My Caldas itinerary'))}`,
  ]

  plan.days.forEach((day, i) => {
    const ds = new Date(start)
    ds.setDate(start.getDate() + i)
    const de = new Date(ds)
    de.setDate(ds.getDate() + 1) // DTEND es exclusivo para eventos VALUE=DATE
    const summary = `${L(lang, 'Día', 'Day')} ${day.n} · ${day.municipio}`
    const desc = dayLines(day, lang).join('\n')
    lines.push(
      'BEGIN:VEVENT',
      `UID:${uidBase}-${day.n}@adisoft`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${ymd(ds)}`,
      `DTEND;VALUE=DATE:${ymd(de)}`,
      fold(`SUMMARY:${icsEscape(summary)}`),
      fold(`DESCRIPTION:${icsEscape(desc)}`),
      fold(`LOCATION:${icsEscape(`${day.municipio}, Caldas, Colombia`)}`),
      'END:VEVENT',
    )
  })

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

/* -------------------------------------------------------------------- email */
const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function itemRow(it: PlanItem): string {
  const chips: string[] = []
  if (it.dificultad) chips.push(esc(it.dificultad))
  if (it.duracion) chips.push(esc(it.duracion))
  if (it.rating != null) chips.push(`★ ${it.rating}`)
  const meta = chips.length ? ` <span style="color:#8a8f82">· ${chips.join(' · ')}</span>` : ''
  const link = it.link
    ? `<a href="${esc(it.link)}" style="color:#2F7D14;text-decoration:none">${esc(it.title)}</a>`
    : esc(it.title)
  const maps = it.mapsUrl
    ? ` <a href="${esc(it.mapsUrl)}" style="color:#8a8f82;font-size:12px">[mapa]</a>`
    : ''
  return `<li style="margin:2px 0">${link}${meta}<br><span style="color:#8a8f82;font-size:12px">📍 ${esc(it.lugar)}${maps}</span></li>`
}

function comercioRow(c: PlanComercio): string {
  const url = c.contacto || ''
  const name = url
    ? `<a href="${esc(url)}" style="color:#B0176B;text-decoration:none">${esc(c.negocio)}</a>`
    : esc(c.negocio)
  return `<li style="margin:2px 0">${name} <span style="color:#8a8f82;font-size:12px">— ${esc(c.producto)}</span></li>`
}

function section(title: string, emoji: string, body: string): string {
  if (!body) return ''
  return `<p style="margin:12px 0 4px;font-weight:700;color:#1D1F1B;font-size:13px">${emoji} ${esc(title)}</p><ul style="margin:0;padding-left:18px;font-size:14px;color:#33382E">${body}</ul>`
}

export function buildEmailHtml(
  plan: PlanResponse,
  opts: { nombre?: string; fechaInicio?: string | null; lang: Lang },
): string {
  const { nombre, fechaInicio, lang } = opts
  const munis = [...new Set(plan.days.map((d) => d.municipio))]
  const saludo = nombre
    ? L(lang, `Hola ${esc(nombre)},`, `Hi ${esc(nombre)},`)
    : L(lang, 'Hola,', 'Hi,')
  const fechaTxt =
    fechaInicio
      ? L(
          lang,
          ` Empieza el ${esc(fechaInicio)} — te adjuntamos el calendario para agregarlo con un toque.`,
          ` It starts on ${esc(fechaInicio)} — the calendar file is attached so you can add it in one tap.`,
        )
      : ''

  const dias = plan.days
    .map((day) => {
      const mapsDia = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${day.municipio}, Caldas, Colombia`)}`
      const plato = day.plato
        ? `<p style="margin:12px 0 4px;font-weight:700;color:#1D1F1B;font-size:13px">🍽️ ${L(lang, 'Plato típico', 'Typical dish')}</p><p style="margin:0;font-size:14px;color:#33382E"><strong>${esc(day.plato.plato)}</strong> — ${esc(day.plato.nota)}</p>`
        : ''
      const alertas = (day.alertas ?? [])
        .map(
          (al) =>
            `<p style="margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#FFF1E0;color:#7A3E00;font-size:13px">🌋 <strong>${esc(al.titulo)}</strong> — ${esc(al.texto)} <a href="${esc(al.url)}" style="color:#7A3E00">${L(lang, 'Fuente', 'Source')}: ${esc(al.fuente)} · ${esc(al.fecha)}</a>${al.enVivo ? '' : L(lang, ' (última lectura verificada)', ' (last verified reading)')}</p>`,
        )
        .join('')
      return `
      <div style="margin:20px 0;padding:16px;border:1px solid #e6e2d9;border-radius:14px;background:#fff">
        <p style="margin:0;font-size:16px;font-weight:800;color:#1D1F1B">
          ${L(lang, 'Día', 'Day')} ${day.n} · <a href="${mapsDia}" style="color:#2F7D14;text-decoration:none">${esc(day.municipio)}</a>
          ${day.subregion ? `<span style="font-weight:400;color:#8a8f82;font-size:13px"> · ${esc(day.subregion)}</span>` : ''}
        </p>
        ${day.narrative ? `<p style="margin:6px 0 0;font-size:13px;color:#8a8f82">${esc(day.narrative)}</p>` : ''}
        ${alertas}
        ${section(L(lang, 'Qué hacer', 'What to do'), '🧭', (day.items ?? []).map(itemRow).join(''))}
        ${plato}
        ${section(L(lang, 'Dónde comer', 'Where to eat'), '🍴', (day.comer ?? []).map(itemRow).join(''))}
        ${section(L(lang, 'Dónde dormir', 'Where to stay'), '🛏️', (day.dormir ?? []).map(itemRow).join(''))}
        ${section(L(lang, 'Operadores locales afectados por el sismo', 'Local operators hit by the quake'), '🤝', (day.operadores ?? []).map(comercioRow).join(''))}
        ${section(L(lang, 'Comercio local afectado — apóyalo', 'Local business hit — support it'), '🧡', (day.comercios ?? []).map(comercioRow).join(''))}
      </div>`
    })
    .join('')

  return `<!doctype html><html><body style="margin:0;padding:0;background:#F4EFE9">
  <div style="max-width:640px;margin:0 auto;padding:24px 16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
    <p style="font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#2F7D14;margin:0">Caldas es Natural · Adisoft</p>
    <h1 style="font-size:24px;color:#1D1F1B;margin:8px 0 4px">${L(lang, 'Tu itinerario por Caldas', 'Your Caldas itinerary')}</h1>
    <p style="font-size:14px;color:#33382E;margin:0 0 4px">${saludo} ${L(lang, 'este es el plan que armaste', 'here is the plan you built')}: ${plan.days.length} ${L(lang, 'días por', 'days through')} ${esc(munis.join(', '))}.${fechaTxt}</p>
    <p style="font-size:13px;margin:8px 0 0"><a href="${esc(plan.mapsAllUrl)}" style="color:#2F7D14">${L(lang, 'Ver la ruta completa en Google Maps →', 'See the full route on Google Maps →')}</a></p>
    ${dias}
    ${plan.impacto && plan.impacto.municipiosAfectadosEnRuta > 0 ? `<div style="margin:20px 0;padding:14px;border:1px solid #f0c8dc;border-radius:14px;background:#fdf3f8;font-size:13px;color:#33382E">🤝 ${L(lang, 'Tu ruta pasa por', 'Your route passes through')} ${plan.impacto.municipiosAfectadosEnRuta} ${L(lang, 'municipios afectados por el sismo del 10 de agosto y', 'towns hit by the August 10 quake and')} ${plan.impacto.comerciosAfectadosEnRuta} ${L(lang, 'comercios del directorio "Es natural ayudar a Caldas".', 'businesses from the "Es natural ayudar a Caldas" directory.')}</div>` : ''}
    <p style="font-size:12px;color:#8a8f82;margin:24px 0 0">${L(lang, 'Contenido real del catálogo de esnatural.caldas.gov.co. Este correo no reserva ni cotiza: coordina precio y disponibilidad con cada prestador.', 'Real content from the esnatural.caldas.gov.co catalog. This email does not book or quote: confirm price and availability with each provider.')}</p>
  </div></body></html>`
}
