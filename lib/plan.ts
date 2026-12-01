/* Tipos compartidos entre el API route (app/api/plan/route.ts) y el cliente
   (components/demo/DemoExperience.tsx). Contrato único, sin duplicar. */

import type { SilverPrefs, ItemSilver, AccesibilidadFicha } from './silver'
import { MARCA } from './marca'

export type PlanRequest = {
  intereses: string[]
  dias: number | null
  compania: string | null
  municipios: string[]
  /** Ritmo del viaje: 'tranquilo' | 'equilibrado' | 'intenso' (planes por día). */
  ritmo?: string | null
  /** Esfuerzo físico: 'suave' | 'moderado' | 'exigente'. */
  esfuerzo?: string | null
  /** Alojamiento preferido: 'pueblo' | 'finca' | 'indiferente'. */
  alojamiento?: string | null
  /** Sabores buscados: 'tradicional' | 'dulce' | 'cafe' | 'todo'. */
  sabores?: string | null
  /** Cómo se mueve: 'propio' | 'publico' | 'operador'. */
  transporte?: string | null
  /** Idioma para la narrativa y las notas ('es' | 'en'). Opcional. */
  lang?: 'es' | 'en'
  /** Preferencias de turismo silver (solo si compania === 'silver'). */
  silver?: SilverPrefs | null
  /** Ruta temática armada por Adisoft (lib/rutas.ts): fija municipios y fichas de cada día. */
  ruta?: string | null
  /** Regenerar un solo día: el motor devuelve `days` con un único día para ese municipio. */
  regen?: { slug: string; n: number; excluir: string[] } | null
}

export type PlanItem = {
  title: string
  /** Etiqueta legible del tipo (p.ej. "Experiencia Cafetera", "Gastronomía"). En español, del catálogo. */
  tipo: string
  /** Enlace REAL a la ficha en esnatural.caldas.gov.co */
  link: string
  /** URL de imagen destacada real, o null si la ficha no tiene. */
  image: string | null
  /** Búsqueda en Google Maps ("<title>, <municipio>, Caldas"). Siempre presente. */
  mapsUrl: string
  /** Qué clase de ficha es — para elegir el icono en la UI. */
  kind: 'experiencia' | 'gastronomia' | 'alojamiento' | 'agencia'
  /** Dónde queda: dirección del acf si existe, si no "Municipio, Caldas". Siempre presente. */
  lugar: string
  /** Coordenadas reales del acf (para un pin exacto en Maps), o null. */
  lat: number | null
  lng: number | null
  /** Solo experiencias: dificultad y duración legibles, o null. */
  dificultad: string | null
  duracion: string | null
  /** Solo prestadores: valoración 0–5 del catálogo, o null. */
  rating: number | null
  /** Contacto directo del acf (prestadores), o null. */
  tel: string | null
  whatsapp: string | null
  web: string | null
  /** Descripción corta del acf (1 frase), o null. */
  desc: string | null
  /** De dónde salió el ítem. Ausente = del catálogo (comportamiento por defecto). */
  origen?: 'catalogo' | 'operador' | 'personalizado'
  /** Estado del sello de confianza (lib/sellos.ts). Hoy ninguno está verificado. */
  sello?: { nivel: 0 | 1 | 2 | 3; etiqueta: string; detalle: string }
  /** Módulo Accesibilidad: solo "declarado" si el propio prestador lo escribió en su ficha. */
  accesibilidad?: AccesibilidadFicha
  /** Marcas silver estimadas (solo experiencias): ritmo, poca caminata, duración corta. */
  silver?: ItemSilver
  /** true si la ficha viene de una ruta temática de Adisoft. */
  deRuta?: boolean
  /** Firma HMAC del servidor (lib/firma.ts). Sin ella, /api/enviar rechaza la ficha. */
  sig?: string
}

/** Aviso de seguridad con fuente citada (p. ej. volcán Nevado del Ruiz, SGC). */
export type PlanAlerta = {
  tipo: 'volcan'
  nivel: 'verde' | 'amarilla' | 'naranja' | 'roja'
  titulo: string
  texto: string
  fuente: string
  url: string
  fecha: string
  /** true si el boletín tiene 9 días o menos (mismo valor que `vigente`). */
  enVivo: boolean
  /** false si la última lectura válida del SGC tiene más de 9 días (TER-40). */
  vigente?: boolean
  /** Firma HMAC del servidor (lib/firma.ts). */
  sig?: string
}

/** Comercio del directorio "Es natural ayudar a Caldas" (afectado por el sismo). */
export type PlanComercio = {
  negocio: string
  producto: string
  categoria: string
  /** Enlace de contacto (WhatsApp del directorio, o Instagram, o web). */
  contacto: string
  /** ¿Declara cierre / evacuación / daño estructural en su ficha? */
  cerrado?: boolean
  /** Dirección declarada en el directorio, o "". */
  direccion?: string
  /** true si es operador turístico / agencia / experiencias (no alojamiento puro). */
  operador?: boolean
  /** Firma HMAC del servidor (lib/firma.ts). */
  sig?: string
}

/** Reactivación del municipio de un día del plan (motor lib/reactivacion.ts). */
export type PlanImpactoDia = {
  comerciosAfectados: number
  /** Índice de reactivación 0–100, o null si no hay datos suficientes. */
  indice: number | null
  nivel: string
  /** Prioridad de enrutamiento 0–100 (dónde más ayuda haría llevar visitantes). */
  prioridad: number
}

/** Resumen de impacto del plan completo. */
export type PlanImpacto = {
  comerciosAfectadosEnRuta: number
  municipiosAfectadosEnRuta: number
  totalMunicipiosEnRuta: number
  indicePromedio: number | null
  /** true si el índice de todos los municipios afectados de la ruta es dato verificado. */
  indiceVerificado: boolean
  fuentesConectadas: number
  fuentesTotal: number
  /** Municipios prioritarios que NO están en el plan (para sugerir). */
  sugeridos: { slug: string; municipio: string; afectados: number }[]
}

/** Plato típico del municipio + fuente que lo documenta. */
export type PlanPlato = {
  plato: string
  nota: string
  /** Imagen de referencia del plato (no del restaurante), o null. */
  foto?: string | null
}

/** Logística del día con fuente citada (lib/territorio.ts). */
export type PlanLogistica = {
  /** Traslado por carretera desde el municipio del día anterior (estimado, sin tráfico), o null. */
  traslado: { desde: string; min: number; km: number } | null
  /** Altitud de referencia del municipio (Wikidata), o null. */
  altitud: { m: number; q: string } | null
  /** Mayor distancia en línea recta entre las actividades del día que tienen coordenadas, o null. */
  cercaniaKm: number | null
}

export type PlanDay = {
  n: number
  /** slug del municipio (igual al del catálogo y al de MUNICIPIOS del demo). */
  slug?: string
  municipio: string
  logistica?: PlanLogistica
  /** Nombre de la subregión del municipio del día (Centro Sur, Norte, …). */
  subregion?: string
  items: PlanItem[]
  /** Plato típico del municipio (dato curado, no del catálogo). */
  plato?: PlanPlato | null
  /** Fichas reales de Gastronomía del catálogo para ese municipio. */
  comer?: PlanItem[]
  /** Fichas reales de Alojamiento del catálogo para ese municipio. */
  dormir?: PlanItem[]
  /** Comercios locales afectados por el sismo del 10-ago-2026 (directorio público). */
  comercios?: PlanComercio[]
  /** Operadores turísticos / agencias del directorio del sismo para este municipio. */
  operadores?: PlanComercio[]
  /** Opciones extra para el editor (no mostradas por defecto). */
  opciones?: { items: PlanItem[]; comer: PlanItem[]; dormir: PlanItem[]; operadores: PlanComercio[] }
  /** Reactivación del municipio del día. */
  impacto?: PlanImpactoDia
  /** Avisos de seguridad que aplican a las actividades del día. */
  alertas?: PlanAlerta[]
  /** Frase cálida del día (IA si hay API key; si no, resumen por reglas). */
  narrative?: string | null
  /** Firmas HMAC del servidor: cabecera (slug, municipio, subregión, plato) y narrativa. */
  headSig?: string
  narrativeSig?: string
}

export type PlanResponse = {
  days: PlanDay[]
  usedInterests: string[]
  note: string | null
  /** Intro cálida del plan completo (IA o reglas). */
  intro?: string | null
  /** Resumen en texto plano para compartir por WhatsApp. */
  shareText: string
  /** Búsqueda combinada en Google Maps de los municipios del plan. */
  mapsAllUrl: string
  /** URL para <iframe> de Google Maps (sin API key): marcador único o ruta A→B→C. */
  mapsEmbedUrl: string
  /** true si la narrativa la redactó el modelo; false si es el fallback por reglas. */
  aiNarrative: boolean
  /** Impacto del plan en la reactivación post-sismo. */
  impacto?: PlanImpacto
  /** Ruta temática usada (id de lib/rutas.ts), si la hubo. */
  ruta?: string | null
  /** Avisos del motor sobre las preferencias silver (qué no se pudo cumplir). */
  avisosSilver?: ('movilidad-relajada' | 'traslado-largo')[]
  /** Aviso para el usuario (en su idioma) cuando el catálogo de esnatural no
   *  respondió y el plan se armó con la última copia guardada (TER-40). */
  avisoCatalogo?: string
}

/* --------------------- Envío del itinerario aprobado por correo -------------- */
export type EnviarRequest = {
  /** El plan (posiblemente editado por el usuario en el cliente). */
  plan: PlanResponse
  email: string
  nombre?: string
  /** Fecha de inicio del viaje (AAAA-MM-DD). Si viene, se adjunta un .ics. */
  fechaInicio?: string | null
  lang?: 'es' | 'en'
}

export type EnviarResponse = {
  ok: boolean
  /** true si el correo se envió; false si el proveedor no está configurado. */
  enviado: boolean
  /** Motivo cuando `enviado` es false ('sin-proveedor' | 'error'). */
  reason?: string
  /** .ics en base64 para descargar si no se pudo enviar (y había fecha). */
  ics?: string | null
}

/* ---------------------------------------------------------------- compartir */
/** Texto plano para compartir por WhatsApp (bilingüe). Se usa en el motor y en el
 *  cliente: así el texto refleja también las ediciones del usuario. */
export function buildShareText(days: PlanDay[], intro: string | null | undefined, lang: 'es' | 'en'): string {
  const L = lang === 'en'
  const head = MARCA.salida.compartirTitulo(days.length, lang)
  const lines: string[] = [head]
  if (intro) lines.push(intro)
  lines.push('')
  days.forEach((d, i) => {
    lines.push(`${L ? 'Day' : 'Día'} ${i + 1} · ${d.municipio}`)
    if (d.items.length === 0) lines.push(`  - ${L ? '(free day)' : '(día libre)'}`)
    for (const it of d.items) lines.push(`  - ${it.title} (${it.tipo}) · ${it.lugar}`)
    for (const al of d.alertas ?? []) lines.push(`  ! ${al.titulo} (${L ? 'source' : 'fuente'}: ${al.fuente}, ${al.fecha})`)
    if (d.plato) lines.push(`  ${L ? 'Eat' : 'Comer'}: ${d.plato.plato}`)
    for (const it of d.comer ?? []) lines.push(`  - ${it.title} (${it.tipo}) · ${it.lugar}`)
    lines.push('')
  })
  lines.push(MARCA.salida.compartirPie[lang])
  return lines.join('\n')
}
