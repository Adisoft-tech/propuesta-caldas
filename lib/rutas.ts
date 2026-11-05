/* ============================================================================
 * RUTAS TEMÁTICAS ARMADAS POR ADISOFT
 * ----------------------------------------------------------------------------
 * Idea propia: itinerarios de 3 días con un hilo (café, ritmo silver, aves,
 * gastronomía) construidos SOLO con fichas reales del catálogo de
 * https://esnatural.caldas.gov.co (post type `experiencia`).
 *
 *  - `id` es el ID de WordPress de la ficha; el motor (/api/plan) vuelve a pedir
 *    cada ficha al catálogo en cada consulta, así que título, enlace, imagen y
 *    datos que se muestran son los vigentes. Si una ficha desaparece, la ruta
 *    simplemente la omite: nunca se inventa un reemplazo.
 *  - `titulo`, `dificultad` y `duracion` son una INSTANTÁNEA (2026-11-05) solo para
 *    mostrar la ruta antes de armar el plan.
 *  - El orden, el hilo y el "por qué" son una SUGERENCIA EDITORIAL de Adisoft, no
 *    un dato del catálogo ni una verificación de nadie. Ninguna ruta afirma que un
 *    sitio sea accesible: la UI lo dice y remite al prestador.
 * ==========================================================================*/

import type { ImagenId } from './imagenes'
import type { SilverPrefs } from './silver'
import { SILVER_DEFAULT } from './silver'

export type Loc = { es: string; en: string }

export type Parada = {
  id: number
  /** Instantánea del título en el catálogo (se reemplaza por el vigente al armar el plan). */
  titulo: string
  dificultad: string | null
  duracion: string | null
}

export type DiaRuta = { slug: string; municipio: string; paradas: Parada[] }

export type Ruta = {
  id: 'cafe' | 'silver' | 'aves' | 'gastronomica'
  nombre: Loc
  lema: Loc
  /** Por qué esta ruta (sugerencia editorial de Adisoft). */
  porQue: Loc
  cover: ImagenId
  /** Intereses del demo que activa (ids de INTERESES). */
  intereses: string[]
  /** Si es ruta silver, preferencias por defecto. */
  silver?: SilverPrefs
  dias: DiaRuta[]
}

export const RUTAS_FECHA_INSTANTANEA = '2026-11-05'

export const RUTAS: Ruta[] = [
  {
    id: 'cafe',
    nombre: { es: 'Ruta del café', en: 'Coffee route' },
    lema: { es: 'De la finca a la taza, en tres municipios cercanos', en: 'From farm to cup, in three nearby towns' },
    porQue: {
      es: 'Une tres experiencias del Paisaje Cultural Cafetero que figuran en el catálogo, en municipios cercanos entre sí, para pasar menos tiempo en la carretera.',
      en: 'Links three Coffee Cultural Landscape experiences listed in the catalog, in towns close to each other, so you spend less time on the road.',
    },
    cover: 'chinchina',
    intereses: ['cafe', 'gastronomia', 'cultura'],
    dias: [
      { slug: 'chinchina', municipio: 'Chinchiná', paradas: [{ id: 1653, titulo: 'Experiencia del café Finca La Gaviota', dificultad: 'Fácil', duracion: '1 a 3 días' }] },
      { slug: 'manizales', municipio: 'Manizales', paradas: [{ id: 5210, titulo: 'Tour de Café Hacienda Venecia', dificultad: 'Fácil', duracion: '2 horas y 30 minutos' }] },
      { slug: 'neira', municipio: 'Neira', paradas: [{ id: 6071, titulo: 'La Juana, Experiencia Mulera', dificultad: 'Fácil', duracion: null }] },
    ],
  },
  {
    id: 'silver',
    nombre: { es: 'Ruta silver pausada', en: 'Relaxed silver route' },
    lema: { es: 'Café, termales y aves a ritmo suave', en: 'Coffee, hot springs and birds at an easy pace' },
    porQue: {
      es: 'Solo incluye fichas que el propio catálogo marca como dificultad "Fácil", sin traslados largos entre días y con dos planes por día. No afirma que ningún sitio sea accesible: eso se confirma con cada prestador.',
      en: 'Only includes listings the catalog itself marks as "Easy" difficulty, with no long transfers between days and two stops a day. It does not claim any site is accessible: confirm that with each provider.',
    },
    cover: 'termales',
    intereses: ['cafe', 'termales', 'aves'],
    silver: { ...SILVER_DEFAULT },
    dias: [
      {
        slug: 'manizales', municipio: 'Manizales',
        paradas: [
          { id: 5210, titulo: 'Tour de Café Hacienda Venecia', dificultad: 'Fácil', duracion: '2 horas y 30 minutos' },
          { id: 5306, titulo: 'Finca Romelia Orchids and Birds', dificultad: 'Fácil', duracion: '3 horas' },
        ],
      },
      {
        slug: 'manizales', municipio: 'Manizales',
        paradas: [
          { id: 5192, titulo: 'Termales el Otoño', dificultad: 'Fácil', duracion: '1 día' },
          { id: 5267, titulo: 'Ecoparque Los Alcázares Arenillo', dificultad: 'Fácil', duracion: '2-3 horas' },
        ],
      },
      {
        slug: 'villamaria', municipio: 'Villamaría',
        paradas: [
          { id: 7019, titulo: 'Sendero Refugio El Cisne', dificultad: 'Fácil', duracion: '1 hora' },
          { id: 4897, titulo: 'Sendero La Soledad', dificultad: 'Fácil', duracion: '4 Horas' },
        ],
      },
    ],
  },
  {
    id: 'aves',
    nombre: { es: 'Ruta de aves', en: 'Bird route' },
    lema: { es: 'Reservas y senderos para observar aves', en: 'Reserves and trails for birdwatching' },
    porQue: {
      es: 'Reúne seis fichas del catálogo con el tipo "Avistamiento de aves" en Manizales y Villamaría, dos municipios vecinos, a razón de dos por día.',
      en: 'Gathers six catalog listings typed "Bird watching" in Manizales and Villamaría, neighboring towns, two per day.',
    },
    cover: 'colibri',
    intereses: ['aves', 'senderismo'],
    dias: [
      {
        slug: 'manizales', municipio: 'Manizales',
        paradas: [
          { id: 5254, titulo: 'Reserva Natural Río Blanco', dificultad: 'Fácil', duracion: '1 día' },
          { id: 5404, titulo: 'Pajareando Manizales', dificultad: 'Fácil', duracion: '6 horas' },
        ],
      },
      {
        slug: 'manizales', municipio: 'Manizales',
        paradas: [
          { id: 6091, titulo: 'Bosques de la Pradera Orchids, Birds and Butterflies', dificultad: 'Fácil', duracion: '3 horas' },
          { id: 5306, titulo: 'Finca Romelia Orchids and Birds', dificultad: 'Fácil', duracion: '3 horas' },
        ],
      },
      {
        slug: 'villamaria', municipio: 'Villamaría',
        paradas: [
          { id: 4889, titulo: 'Corozal, Naturaleza, paisaje y aves.', dificultad: 'Fácil', duracion: '5 horas' },
          { id: 4897, titulo: 'Sendero La Soledad', dificultad: 'Fácil', duracion: '4 Horas' },
        ],
      },
    ],
  },
  {
    id: 'gastronomica',
    nombre: { es: 'Ruta gastronómica', en: 'Food route' },
    lema: { es: 'Cocina, bocados típicos y platos de montaña', en: 'Cooking, local bites and mountain dishes' },
    porQue: {
      es: 'Parte de las fichas de cocina y bocados típicos del catálogo, completa cada día con otras fichas afines y suma el plato característico de cada municipio (dato curado, con fuentes).',
      en: 'Starts from the catalog listings for cooking and local bites, fills each day with related listings and adds each town’s signature dish (curated data, with sources).',
    },
    cover: 'salamina',
    intereses: ['gastronomia', 'cafe', 'cultura'],
    dias: [
      { slug: 'chinchina', municipio: 'Chinchiná', paradas: [{ id: 1653, titulo: 'Experiencia del café Finca La Gaviota', dificultad: 'Fácil', duracion: '1 a 3 días' }] },
      { slug: 'manizales', municipio: 'Manizales', paradas: [{ id: 5150, titulo: 'Torre de Chipre 360°', dificultad: 'Fácil', duracion: '1 día' }] },
      { slug: 'salamina', municipio: 'Salamina', paradas: [{ id: 1755, titulo: 'Estudio de Cocina Óscar Pérez', dificultad: 'Fácil', duracion: 'de 1 a 4 días' }] },
    ],
  },
]

export const RUTA_POR_ID: Record<string, Ruta> = Object.fromEntries(RUTAS.map((r) => [r.id, r]))

/** Todos los IDs de ficha de una ruta. */
export const idsDeRuta = (r: Ruta): number[] => [...new Set(r.dias.flatMap((d) => d.paradas.map((p) => p.id)))]
