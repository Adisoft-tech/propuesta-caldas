/* ============================================================================
 * Firma HMAC del plan (TER-29)
 * ----------------------------------------------------------------------------
 * /api/plan firma cada pieza que puede terminar en el correo (fichas, comercios,
 * alertas, cabecera y narrativa de cada día). /api/enviar solo acepta piezas con
 * firma válida, así el correo con nuestra marca nunca lleva contenido de un
 * tercero. Se firma por pieza —y no el plan entero— porque el usuario edita el
 * plan en el cliente (quita, mueve, agrega desde "opciones", regenera un día):
 * cualquier combinación de piezas firmadas sigue siendo válida.
 *
 * Los ítems que el usuario escribe a mano (origen 'personalizado') no se firman:
 * /api/enviar los reconstruye solo con título y lugar, acotados y sin enlaces.
 * ==========================================================================*/

import { createHmac, timingSafeEqual } from 'node:crypto'
import type { PlanAlerta, PlanComercio, PlanDay, PlanItem, PlanResponse } from './plan'

/** Secreto de firma, sin variables nuevas: se deriva de RESEND_API_KEY, que es
 *  secreta y es justo la que habilita el envío de correos. Sin Resend no sale
 *  ningún correo (solo se devuelve el .ics a quien lo pidió), así que basta un
 *  valor fijo. Si se rota la clave de Resend, los planes abiertos se rearman. */
const SIN_RESEND = 'ruta-confiable:sin-resend:solo-ics'
export function secretoFirma(): string {
  const resend = process.env.RESEND_API_KEY
  if (!resend) return SIN_RESEND
  return createHmac('sha256', resend).update('ruta-confiable:firma-plan:v1').digest('base64url')
}

/** JSON con llaves ordenadas (estable ante reordenamientos del cliente).
 *  Omite `undefined` igual que JSON.stringify y descarta las llaves de firma. */
function canon(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null'
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : canon(x))).join(',')}]`
  const o = v as Record<string, unknown>
  const keys = Object.keys(o)
    .filter((k) => o[k] !== undefined && k !== 'sig' && k !== 'headSig' && k !== 'narrativeSig')
    .sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`
}

/** `tipo` separa dominios: una firma de comercio no sirve como firma de ficha. */
function hmac(tipo: string, v: unknown, secret: string): string {
  return createHmac('sha256', secret).update(`${tipo}\n${canon(v)}`).digest('base64url')
}

function igual(a: unknown, b: string): boolean {
  if (typeof a !== 'string' || a.length !== b.length) return false
  return timingSafeEqual(Buffer.from(a), Buffer.from(b))
}

const cabecera = (d: PlanDay) => ({ slug: d.slug, municipio: d.municipio, subregion: d.subregion, plato: d.plato })
const narrativa = (d: PlanDay) => ({ slug: d.slug, narrative: d.narrative ?? null })

export const firmas = {
  item: (it: PlanItem, s: string) => hmac('item', it, s),
  comercio: (c: PlanComercio, s: string) => hmac('comercio', c, s),
  alerta: (a: PlanAlerta, s: string) => hmac('alerta', a, s),
  cabecera: (d: PlanDay, s: string) => hmac('dia', cabecera(d), s),
  narrativa: (d: PlanDay, s: string) => hmac('narrativa', narrativa(d), s),
}

export const verificar = {
  item: (it: PlanItem, s: string) => igual(it.sig, firmas.item(it, s)),
  comercio: (c: PlanComercio, s: string) => igual(c.sig, firmas.comercio(c, s)),
  alerta: (a: PlanAlerta, s: string) => igual(a.sig, firmas.alerta(a, s)),
  cabecera: (d: PlanDay, s: string) => igual(d.headSig, firmas.cabecera(d, s)),
  narrativa: (d: PlanDay, s: string) => igual(d.narrativeSig, firmas.narrativa(d, s)),
}

/** Firma en sitio todas las piezas del plan que pueden llegar al correo. */
export function firmarPlan(plan: PlanResponse, secret: string): PlanResponse {
  const fItems = (arr?: PlanItem[]) => arr?.forEach((it) => (it.sig = firmas.item(it, secret)))
  const fCom = (arr?: PlanComercio[]) => arr?.forEach((c) => (c.sig = firmas.comercio(c, secret)))
  for (const d of plan.days) {
    fItems(d.items)
    fItems(d.comer)
    fItems(d.dormir)
    fCom(d.comercios)
    fCom(d.operadores)
    d.alertas?.forEach((a) => (a.sig = firmas.alerta(a, secret)))
    if (d.opciones) {
      fItems(d.opciones.items)
      fItems(d.opciones.comer)
      fItems(d.opciones.dormir)
      fCom(d.opciones.operadores)
    }
    d.headSig = firmas.cabecera(d, secret)
    if (d.narrative) d.narrativeSig = firmas.narrativa(d, secret)
  }
  return plan
}
