/* ============================================================================
 * MARCA DEL PRODUCTO — un solo lugar para cambiar nombre, eslogan y textos de marca
 * ----------------------------------------------------------------------------
 * "Ruta Confiable, por Adisoft": itinerario + sellos que se prueban + seguridad con
 * fuente + compra local que reactiva. Es COPY de marca (no hechos): ninguna frase de
 * aquí afirma que algo esté verificado, seguro o accesible.
 *
 * Para renombrar el producto, edita `nombre` (y, si hace falta, `eslogan`): el demo,
 * los metadatos, el correo, el texto de WhatsApp, el .ics y las páginas
 * /confianza, /reactivacion, /verificar y /creditos lo toman de aquí.
 * El isotipo SVG vive en components/marca/Isotipo.tsx.
 * ==========================================================================*/

export type Loc = { es: string; en: string }

export const MARCA = {
  nombre: 'Ruta Confiable',
  por: 'por Adisoft',
  /** Nombre completo para metadatos y firmas. */
  completo: 'Ruta Confiable · por Adisoft',
  eslogan: {
    es: 'Viaja por Caldas con confianza.',
    en: 'Travel Caldas with confidence.',
  } satisfies Loc,
  descripcion: {
    es: 'Arma tu itinerario por Caldas con sellos que se prueban, seguridad con fuente y compra local que ayuda a reactivar el territorio.',
    en: 'Build your Caldas itinerary with seals backed by evidence, safety information with sources and local shopping that helps the region recover.',
  } satisfies Loc,
  /** Las tres promesas de la portada (claims de producto, sin cifras). */
  promesas: [
    {
      id: 'sellos',
      titulo: { es: 'Sellos que se prueban', en: 'Seals that are proven' } satisfies Loc,
      texto: {
        es: 'Cada prestador muestra qué evidencia tiene, y qué no. Si no hay evidencia, no hay sello.',
        en: 'Every provider shows what evidence it has, and what it lacks. No evidence, no seal.',
      } satisfies Loc,
    },
    {
      id: 'seguridad',
      titulo: { es: 'Seguridad con fuente', en: 'Safety with a source' } satisfies Loc,
      texto: {
        es: 'Los avisos citan quién los emite y de qué fecha, como el boletín del volcán del Servicio Geológico Colombiano.',
        en: 'Notices cite who issues them and their date, like the volcano bulletin from the Colombian Geological Survey.',
      } satisfies Loc,
    },
    {
      id: 'local',
      titulo: { es: 'Compra local que reactiva', en: 'Local shopping that helps recovery' } satisfies Loc,
      texto: {
        es: 'Tu ruta te muestra los negocios del directorio del sismo que podrías apoyar en el camino.',
        en: 'Your route shows the earthquake-directory businesses you could support along the way.',
      } satisfies Loc,
    },
  ],
  /** Atribución de datos, discreta: de dónde sale cada cosa. */
  atribucion: {
    es: {
      fichas: 'Fichas: catálogo público de Caldas es Natural (esnatural.caldas.gov.co)',
      seguridad: 'Seguridad: Servicio Geológico Colombiano',
      directorio: 'Directorio: Es natural ayudar a Caldas',
      fotos: 'Fotos: Wikimedia Commons',
      creditos: 'créditos',
    },
    en: {
      fichas: 'Listings: public Caldas es Natural catalog (esnatural.caldas.gov.co)',
      seguridad: 'Safety: Colombian Geological Survey',
      directorio: 'Directory: Es natural ayudar a Caldas',
      fotos: 'Photos: Wikimedia Commons',
      creditos: 'credits',
    },
  },
  /** Textos de salida (WhatsApp, correo, calendario). */
  salida: {
    compartirTitulo: (dias: number, lang: 'es' | 'en') =>
      lang === 'en' ? `My plan with Ruta Confiable (${dias} days)` : `Mi plan con Ruta Confiable (${dias} días)`,
    compartirPie: {
      es: 'Armado con Ruta Confiable, por Adisoft · fichas del catálogo público de Caldas es Natural',
      en: 'Built with Ruta Confiable, by Adisoft · listings from the public Caldas es Natural catalog',
    } satisfies Loc,
    correoTitulo: { es: 'Tu plan con confianza', en: 'Your plan, with confidence' } satisfies Loc,
    correoAsunto: (dias: number, lang: 'es' | 'en') =>
      lang === 'en' ? `Your Ruta Confiable plan — ${dias} days` : `Tu plan en Ruta Confiable — ${dias} días`,
    correoPie: {
      es: 'Este plan no reserva ni cotiza: coordina precio y disponibilidad con cada prestador. Fichas: catálogo público de Caldas es Natural (esnatural.caldas.gov.co). Seguridad: Servicio Geológico Colombiano. Directorio: Es natural ayudar a Caldas.',
      en: 'This plan does not book or quote: confirm price and availability with each provider. Listings: public Caldas es Natural catalog (esnatural.caldas.gov.co). Safety: Colombian Geological Survey. Directory: Es natural ayudar a Caldas.',
    } satisfies Loc,
    calendario: { es: 'Mi plan en Ruta Confiable', en: 'My Ruta Confiable plan' } satisfies Loc,
    emailFrom: 'Ruta Confiable <onboarding@resend.dev>',
  },
} as const

export const T_MARCA = (lang: 'es' | 'en') => ({
  eslogan: MARCA.eslogan[lang],
  descripcion: MARCA.descripcion[lang],
  atribucion: MARCA.atribucion[lang],
})
