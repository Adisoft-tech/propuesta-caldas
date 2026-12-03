/* ============================================================================
 * Saneamiento del plan que llega del cliente (TER-29, compartido en TER-55)
 * ----------------------------------------------------------------------------
 * Reconstruye el plan SOLO con piezas firmadas por /api/plan (lib/firma.ts). Lo que
 * no viene firmado se descarta o se recalcula; cualquier pieza con firma inválida
 * rechaza la solicitud completa. Lo usan /api/enviar (correo) y /api/plan/compartir
 * (enlace permanente): nada que no haya generado nuestro servidor llega a un
 * correo con nuestra marca ni a una página pública.
 * ==========================================================================*/

import type { PlanAlerta, PlanComercio, PlanDay, PlanItem, PlanResponse } from '@/lib/plan'
import { TERRITORIO_POR_SLUG } from '@/lib/territorio'
import { verificar } from '@/lib/firma'

/** Texto libre de un ítem personalizado: sin enlaces ni dominios. */
const PARECE_ENLACE = /(:\/\/|www\.|[a-z0-9-]+\.(com|co|net|org|io|info|xyz|ly|me|app|link|site|top)\b|@)/i

export const MAX_BYTES = 256 * 1024
const MAX_DIAS = 12
const MAX_POR_SECCION = 20
const MAX_COMERCIOS = 10
const MAX_ALERTAS = 3
const MAX_PERSONALIZADOS = 10

export type Fallo = 'plan' | 'firma'
export class PlanInvalido extends Error {
  constructor(readonly motivo: Fallo) {
    super(motivo)
  }
}


/* Reconstruye el plan solo con piezas firmadas por /api/plan (lib/firma.ts).
 * Lo que no viene firmado se descarta o se recalcula aquí; cualquier pieza con
 * firma inválida rechaza la solicitud completa. */
export function sanearPlan(raw: unknown, secret: string): PlanResponse {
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
