/* ============================================================================
 * CONSEJOS EDITORIALES DE ADISOFT
 * ----------------------------------------------------------------------------
 * Ideas propias: recomendaciones prácticas y generales, redactadas por Adisoft.
 * Son SUGERENCIAS (la UI las rotula así), no datos del catálogo ni verificaciones.
 * Por regla del proyecto no contienen cifras, horarios, precios ni afirmaciones
 * sobre un lugar concreto; donde un consejo necesita un dato real (altitud,
 * traslado) la UI lo toma de lib/territorio.ts con su fuente.
 * ==========================================================================*/

import type { Loc } from './rutas'

/** Consejo por interés del demo (ids de INTERESES). */
export const CONSEJO_POR_INTERES: Record<string, Loc> = {
  cafe: {
    es: 'Reserva la visita a la finca con anticipación y pregunta qué incluye: recorrido, degustación o almuerzo.',
    en: 'Book the farm visit ahead and ask what it includes: tour, tasting or lunch.',
  },
  termales: {
    es: 'Lleva traje de baño, chancletas y una muda seca, y confirma el horario del sitio antes de salir.',
    en: 'Bring swimwear, sandals and a dry change of clothes, and confirm the venue’s hours before leaving.',
  },
  senderismo: {
    es: 'Lleva capa de lluvia y calzado cerrado con buen agarre, y avisa a alguien por dónde vas a caminar.',
    en: 'Bring a rain jacket and closed shoes with good grip, and tell someone where you will be hiking.',
  },
  aventura: {
    es: 'Pide al operador su número de RNT y confírmalo en el Registro Nacional de Turismo antes de reservar.',
    en: 'Ask the operator for its RNT number and check it in the National Tourism Registry before booking.',
  },
  cultura: {
    es: 'Los pueblos se disfrutan mejor a pie y con calma: pregunta en la alcaldía o la casa de la cultura por recorridos guiados.',
    en: 'Towns are best enjoyed on foot and unhurried: ask at the town hall or culture house about guided walks.',
  },
  gastronomia: {
    es: 'Pregunta en el sitio qué es lo típico de la casa: suele ser la mejor guía para pedir.',
    en: 'Ask on the spot what the house specialty is: it is usually the best guide to order.',
  },
  aves: {
    es: 'Lleva binoculares y ropa de colores neutros, y pregunta por los mejores momentos del día para observar.',
    en: 'Bring binoculars and neutral-colored clothes, and ask for the best times of day to watch.',
  },
  artesanias: {
    es: 'Compra directo al artesano y pregunta de qué material y de qué vereda viene la pieza: así apoyas la economía local.',
    en: 'Buy directly from the artisan and ask what material and village the piece comes from: you support the local economy.',
  },
}

/** Consejos pensados para turismo silver (sugerencias de viaje, no consejos médicos). */
export const CONSEJOS_SILVER: Loc[] = [
  {
    es: 'Al reservar alojamiento pregunta directamente por habitación en primer piso o con ascensor, rampas y baño adaptado: ninguna ficha del catálogo lo declara hoy.',
    en: 'When booking lodging, ask directly about a ground-floor or elevator-access room, ramps and an adapted bathroom: no catalog listing states this today.',
  },
  {
    es: 'Lleva tus medicamentos de uso diario en el equipaje de mano y una copia de tu fórmula.',
    en: 'Carry your daily medication in your hand luggage, with a copy of your prescription.',
  },
  {
    es: 'Haz pausas entre actividades, toma agua y ajusta el ritmo a cómo te sientas ese día; el plan se puede acortar.',
    en: 'Take breaks between activities, drink water and adjust the pace to how you feel that day; the plan can be shortened.',
  },
  {
    es: 'Si tienes alguna condición de salud, consúltala con tu médico antes del viaje, sobre todo si vas a municipios de montaña.',
    en: 'If you have a health condition, check with your doctor before the trip, especially if you will visit mountain towns.',
  },
]

/** Consejo para un día, rotando por el índice del día. Primero silver, luego por interés. */
export function consejoDia(opts: { intereses: string[]; silver: boolean; index: number }): Loc | null {
  const pool: Loc[] = []
  if (opts.silver) pool.push(...CONSEJOS_SILVER)
  for (const i of opts.intereses) if (CONSEJO_POR_INTERES[i]) pool.push(CONSEJO_POR_INTERES[i]!)
  if (pool.length === 0) return null
  return pool[opts.index % pool.length]!
}

/** Consejos para la pantalla de carga (generales, sin datos). */
export function consejosCarga(intereses: string[], silver: boolean): Loc[] {
  const out: Loc[] = []
  if (silver) out.push(...CONSEJOS_SILVER.slice(0, 2))
  for (const i of intereses) if (CONSEJO_POR_INTERES[i]) out.push(CONSEJO_POR_INTERES[i]!)
  return out.length ? out : Object.values(CONSEJO_POR_INTERES).slice(0, 3)
}
