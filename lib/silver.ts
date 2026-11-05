/* ============================================================================
 * TURISMO SILVER — preferencias, marcas por ficha y estado de accesibilidad
 * ----------------------------------------------------------------------------
 * Puro (sin red), compartido entre el motor (app/api/plan/route.ts) y la UI.
 *
 * Regla: ninguna marca afirma algo de un lugar concreto que no esté en la ficha
 * del catálogo. Lo que se muestra sale de:
 *   - la dificultad y la duración que declara la ficha (acf del catálogo),
 *   - el tipo de experiencia del catálogo (taxonomía `tipo_de_experiencia`),
 *   - coordenadas de la ficha (distancia en línea recta),
 *   - lib/territorio.ts (altitud y traslados con fuente citada).
 * Todo lo derivado se rotula "estimado" en la UI y explica su base. Del estado de
 * accesibilidad de un prestador solo consta lo que ÉL escribió en su ficha.
 * ==========================================================================*/

export type Movilidad = 'libre' | 'sin-pendientes' | 'apoyo'

export type SilverPrefs = {
  /** Ritmo del día: 'pausado' (2 planes) o 'moderado' (3 planes). */
  ritmo: 'pausado' | 'moderado'
  /** Movilidad: sin restricción / evitar pendientes y escaleras / usa bastón, andador o silla. */
  movilidad: Movilidad
  /** ¿Quiere pausas de descanso marcadas en cada día? */
  pausas: boolean
  /** Traslados entre municipios: cortos (≤ MAX_TRASLADO_CORTO_MIN) o sin preferencia. */
  traslados: 'cortos' | 'libre'
  /** Priorizar prestadores que declaran accesibilidad en su ficha (si hay). */
  priorizarAcc: boolean
}

export const SILVER_DEFAULT: SilverPrefs = {
  ritmo: 'pausado',
  movilidad: 'sin-pendientes',
  pausas: true,
  traslados: 'cortos',
  priorizarAcc: true,
}

/** Umbral EDITORIAL (sugerencia de Adisoft, no norma): un traslado "corto" es ≤ 90 min en carro. */
export const MAX_TRASLADO_CORTO_MIN = 90

/** Altitud desde la que la UI sugiere ir con calma (umbral EDITORIAL, no médico). */
export const ALTITUD_CALMA_M = 2000

export function sanitizeSilver(v: unknown): SilverPrefs {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<SilverPrefs>
  return {
    ritmo: o.ritmo === 'moderado' ? 'moderado' : 'pausado',
    movilidad: o.movilidad === 'libre' || o.movilidad === 'apoyo' ? o.movilidad : 'sin-pendientes',
    pausas: o.pausas !== false,
    traslados: o.traslados === 'libre' ? 'libre' : 'cortos',
    priorizarAcc: o.priorizarAcc !== false,
  }
}

/* --------------------------------------------------------- marcas por ficha */
/** Tipos de experiencia del catálogo (taxonomía `tipo_de_experiencia`) por nivel de exigencia. */
export const TIPOS_EXIGENTES = new Set([76, 77, 78, 79, 80, 81, 84]) // extremos, rafting, canyoning, bici, trekking, hiking, dos ruedas
export const TIPOS_CAMINATA = new Set([80, 81]) // trekking, hiking
export const TIPOS_SUAVES = new Set([69, 90, 93, 97, 94, 99, 70, 91, 92, 103, 67, 105, 98]) // pueblear, centro histórico, cultura, gastronomía, termalismo…

export type ItemSilver = {
  /** Ritmo estimado: suave (Fácil y sin tipos exigentes), moderado, exigente. */
  ritmo: 'suave' | 'moderado' | 'exigente'
  /** true si, por tipo y dificultad de la ficha, se estima poca caminata. */
  pocaCaminata: boolean
  /** Duración en minutos leída del texto de la ficha, o null si no es interpretable. */
  duracionMin: number | null
  /** true si la ficha indica una duración de 3 h o menos. */
  corta: boolean
}

/** "2 horas y 30 minutos" → 150 · "2-3 horas" → 180 · "Medio día" → 240 · "1 día" → null. */
export function parseDuracionMin(txt: string | null | undefined): number | null {
  if (!txt) return null
  const s = txt.toLowerCase()
  if (/medio\s*d[ií]a/.test(s)) return 240
  if (/d[ií]a|noche/.test(s)) return null // pasadía o varios días: no es "corta"
  const h = [...s.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:a|-|–)?\s*(\d+(?:[.,]\d+)?)?\s*h(?:oras?)?/g)][0]
  let min: number | null = null
  if (h) {
    const a = parseFloat(h[1]!.replace(',', '.'))
    const b = h[2] ? parseFloat(h[2].replace(',', '.')) : a
    min = Math.round(Math.max(a, b) * 60)
  }
  const m = /(\d+)\s*min/.exec(s)
  if (m) min = (min ?? 0) + parseInt(m[1]!, 10)
  return min
}

export function marcasSilver(
  tipos: number[],
  dificultad: string | null,
  duracion: string | null,
): ItemSilver {
  const exigente = tipos.some((t) => TIPOS_EXIGENTES.has(t))
  const dif = (dificultad ?? '').toLowerCase()
  const facil = dif.startsWith('f')
  const dificil = dif.startsWith('d')
  const ritmo: ItemSilver['ritmo'] = dificil || exigente ? 'exigente' : facil ? 'suave' : 'moderado'
  const pocaCaminata = facil && !exigente && tipos.some((t) => TIPOS_SUAVES.has(t))
  const duracionMin = parseDuracionMin(duracion)
  return { ritmo, pocaCaminata, duracionMin, corta: duracionMin != null && duracionMin <= 180 }
}

/* ------------------------------------------------- accesibilidad declarada */
/** Palabras con las que un prestador puede declarar accesibilidad en su propia ficha. */
const ACC_RE =
  /(accesibilidad|accesible para|rampas?|movilidad reducida|discapacidad\w*|sillas? de ruedas|ascensor(?:es)?|ba[ñn]os? adaptados?|sin escaleras)/i

export type AccesibilidadFicha = {
  /** 0 = la ficha no dice nada · 1 = el prestador lo declara en su ficha (sin verificar). */
  nivel: 0 | 1
  /** Palabra literal de la ficha que motivó el nivel 1, o null. */
  cita: string | null
}

/** Estado del módulo Accesibilidad de un prestador: solo "Declarado" si él mismo lo escribió. */
export function estadoAccesibilidad(...textos: (string | null | undefined)[]): AccesibilidadFicha {
  const m = ACC_RE.exec(textos.filter(Boolean).join(' '))
  return m ? { nivel: 1, cita: m[1]!.toLowerCase() } : { nivel: 0, cita: null }
}

/* ------------------------------------------------------------------ geometría */
/** Distancia en línea recta (km) entre dos coordenadas (fórmula de haversine). */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371
  const rad = (x: number) => (x * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
