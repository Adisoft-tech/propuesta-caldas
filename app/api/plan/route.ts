import { NextResponse, after } from 'next/server'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash } from 'node:crypto'
import https from 'node:https'
import tls from 'node:tls'
import { GLOBALSIGN_RSA_OV_SSL_CA_2018 } from '@/lib/certs/esnatural'
import { firmarPlan, secretoFirma } from '@/lib/firma'
import { ipDe, limitar } from '@/lib/ratelimit'
import { almacenDisponible, guardarJson, leerJson } from '@/lib/almacen'
import type { PlanRequest, PlanResponse, PlanDay, PlanItem, PlanComercio, PlanAlerta } from '@/lib/plan'
import { buildShareText } from '@/lib/plan'
import {
  MAX_TRASLADO_CORTO_MIN, TIPOS_EXIGENTES, TIPOS_SUAVES, estadoAccesibilidad, haversineKm,
  marcasSilver, sanitizeSilver, type SilverPrefs,
} from '@/lib/silver'
import { TERRITORIO_POR_SLUG, traslado } from '@/lib/territorio'
import { RUTA_POR_ID, idsDeRuta, type Ruta } from '@/lib/rutas'
import { GASTRONOMIA_POR_SLUG, FOTO_POR_SLUG } from '@/lib/gastronomia'
import { estadoPublico } from '@/lib/sellos'
import { lecturaVolcan, NIVEL_VOLCAN_INFO } from '@/lib/seguridad'
import { comerciosSismoDe, operadoresSismoDe, tieneCanal, type ComercioSismo } from '@/lib/comercios-sismo'
import {
  reactivacionDe,
  municipiosPrioritarios,
  resumenReactivacion,
  NIVEL_LABEL,
  MUNICIPIOS as RX_MUNICIPIOS,
} from '@/lib/reactivacion'

/* ============================================================================
 * GENERADOR DE PLAN REAL — Caldas es Natural
 * ----------------------------------------------------------------------------
 * Arma un itinerario día por día con contenido REAL del catálogo WordPress de
 * https://esnatural.caldas.gov.co usando su API REST pública (solo lectura).
 *
 * DESCUBRIMIENTO DE LA API (verificado con curl sobre wp-json/wp/v2):
 *   Custom post types: destinos(27=municipios), experiencia(47), prestadores(841),
 *   rutas(7), pit.
 *   - `experiencia`  → taxonomías: `zonas` (municipio + región) y `tipo_de_experiencia`.
 *       Campos clave: title.rendered, link, featured_media, zonas:[ids], tipo_de_experiencia:[ids].
 *   - `prestadores`  → taxonomías: `zonas` y `categorias_servicios`
 *       (18=Gastronomía, 19=Alojamiento, 20=Agencias). Muchos SIN imagen destacada.
 *   - Con `?_embed` llega la imagen destacada (_embedded['wp:featuredmedia'][0].source_url)
 *     y los términos de taxonomía (_embedded['wp:term']) en una sola llamada.
 *   - `zonas` mezcla municipios (ej. manizales=13) y regiones (occidente=9, norte=11…);
 *     un ítem suele tener [municipioId, regionId].
 *
 * SSL: el host no envía el certificado intermedio ("unable to verify the first
 * certificate"). En vez de desactivar la verificación, el agente HTTPS confía en
 * las raíces de Node + ese intermedio empaquetado (lib/certs/esnatural.ts). Si la
 * cadena no valida, la consulta falla y se sirve lo último que haya en caché
 * (memoria de la instancia o, si no hay, el snapshot del almacén; ver wpGet).
 * ==========================================================================*/

export const runtime = 'nodejs'

const API = 'https://esnatural.caldas.gov.co/wp-json/wp/v2'

// Ver nota SSL arriba: cadena fijada = raíces de Node + intermedio de GlobalSign.
const esnaturalAgent = new https.Agent({
  ca: [...tls.rootCertificates, GLOBALSIGN_RSA_OV_SSL_CA_2018],
  keepAlive: true,
})

/* --- Mapa municipio(slug del demo) → id de taxonomía `zonas` (verificado) --- */
const ZONA_ID: Record<string, number> = {
  aguadas: 44, anserma: 59, aranzazu: 42, belalcazar: 15, chinchina: 35,
  filadelfia: 45, 'la-dorada': 41, 'la-merced': 46, manizales: 13, manzanares: 54,
  marmato: 52, marquetalia: 55, marulanda: 53, neira: 16, norcasia: 14,
  pacora: 43, palestina: 37, pensilvania: 56, riosucio: 49, risaralda: 57,
  salamina: 38, samana: 40, 'san-jose': 39, supia: 48, victoria: 17,
  villamaria: 73, viterbo: 58,
}
const ZONA_LABEL: Record<string, string> = {
  aguadas: 'Aguadas', anserma: 'Anserma', aranzazu: 'Aranzazu', belalcazar: 'Belalcázar',
  chinchina: 'Chinchiná', filadelfia: 'Filadelfia', 'la-dorada': 'La Dorada',
  'la-merced': 'La Merced', manizales: 'Manizales', manzanares: 'Manzanares',
  marmato: 'Marmato', marquetalia: 'Marquetalia', marulanda: 'Marulanda', neira: 'Neira',
  norcasia: 'Norcasia', pacora: 'Pácora', palestina: 'Palestina', pensilvania: 'Pensilvania',
  riosucio: 'Riosucio', risaralda: 'Risaralda', salamina: 'Salamina', samana: 'Samaná',
  'san-jose': 'San José', supia: 'Supía', victoria: 'Victoria', villamaria: 'Villamaría',
  viterbo: 'Viterbo',
}

/* --- Mapa interés del demo → ids de taxonomía `tipo_de_experiencia` (verificado) --- */
const INTEREST_TIPO: Record<string, number[]> = {
  cafe: [102, 86, 98, 100],        // Experiencia Cafetera, Experiencias cafeteras, Paisaje Cultural Cafetero, Agroturismo
  termales: [103, 104, 67, 105],   // Termalismo, Spa, Bienestar, Meditación
  senderismo: [81, 80, 71, 83],    // Hiking, Trekking, Naturaleza y aventura, Áreas Protegidas
  aventura: [76, 78, 77, 79, 71],  // Deportes extremos, Canyoning, Body Rafting, Bicimontañismo, Naturaleza y aventura
  cultura: [70, 93, 89, 90, 88],   // Cultura, Pueblos Patrimonio, Turismo Arquitectónico, Centro Histórico, Turismo Religioso
  gastronomia: [91, 92],           // Gastronomía, Bocados típicos
  aves: [75, 108],                 // Avistamiento de Aves, Aviturismo
  artesanias: [70, 68, 101],       // Cultura, Turismo comunitario, Comunidad indígena
}

// Municipios con contenido para el modo "Sorpréndeme" (orden por riqueza del catálogo).
const DEFAULT_MUNIS = [
  'manizales', 'villamaria', 'chinchina', 'salamina', 'aguadas',
  'riosucio', 'filadelfia', 'neira', 'supia', 'anserma',
]

/* ------------------------------------------------------------------ tipos WP */
type WpTerm = { id: number; name: string; taxonomy: string }
type WpItem = {
  id: number
  title: { rendered: string }
  link: string
  zonas?: number[]
  tipo_de_experiencia?: number[]
  categorias_servicios?: number[]
  /** Advanced Custom Fields de la ficha (experiencia o prestador). Tipado laxo a propósito. */
  acf?: Record<string, any>
  content?: { rendered?: string }
  _embedded?: {
    'wp:featuredmedia'?: Array<{ source_url?: string }>
    'wp:term'?: WpTerm[][]
  }
}

/* --------------------------------------------------- cache en memoria (1h) */
type CacheEntry = { at: number; data: WpItem[] }
const cache = new Map<string, CacheEntry>()
const TTL = 3600_000

/* --- Snapshot del catálogo en el almacén (TER-40) ---------------------------
 * La caché en memoria se pierde entre instancias. Por eso, cada vez que una
 * consulta sale bien se guarda su respuesta en el almacén (clave = path). Si
 * esnatural cae y esta instancia no tiene copia en memoria, se sirve ese
 * snapshot y el plan lleva un aviso visible con la fecha de la copia.
 * Para no escribir en cada petición, cada instancia solo reescribe un path si
 * su contenido cambió o si su última escritura tiene más de 24 h. */
type Snapshot = { path: string; guardadoEn: string; data: WpItem[] }
const claveSnapshot = (p: string) => `esnatural/${createHash('sha256').update(p).digest('hex').slice(0, 40)}.json`
const escrito = new Map<string, { hash: string; at: number }>()
const UN_DIA = 86_400_000

function guardarSnapshot(p: string, data: WpItem[]) {
  if (!almacenDisponible()) return
  const hash = createHash('sha256').update(JSON.stringify(data)).digest('hex')
  const prev = escrito.get(p)
  if (prev && prev.hash === hash && Date.now() - prev.at < UN_DIA) return
  escrito.set(p, { hash, at: Date.now() })
  const snap: Snapshot = { path: p, guardadoEn: new Date().toISOString(), data }
  // Después de responder: la escritura no demora el plan.
  after(async () => {
    if (!(await guardarJson(claveSnapshot(p), snap))) escrito.delete(p)
  })
}

/* Por petición: fecha de la copia más antigua del catálogo que se usó (si alguna). */
const usoSnapshot = new AsyncLocalStorage<{ masAntiguo: string | null }>()

async function leerSnapshot(p: string): Promise<WpItem[] | null> {
  const snap = await leerJson<Snapshot>(claveSnapshot(p))
  if (!snap || snap.path !== p || !Array.isArray(snap.data)) return null
  const ctx = usoSnapshot.getStore()
  if (ctx && (!ctx.masAntiguo || snap.guardadoEn < ctx.masAntiguo)) ctx.masAntiguo = snap.guardadoEn
  return snap.data
}

/** Aviso para el usuario cuando el plan se armó con la copia guardada del catálogo. */
function avisoSnapshot(iso: string, lang: 'es' | 'en'): string {
  const fecha = new Date(iso).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-CO', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota',
  })
  return lang === 'en'
    ? `The Caldas es Natural catalog didn't respond, so we used the last saved copy from ${fecha}. Some listings may have changed since then.`
    : `El catálogo de Caldas es Natural no respondió; usamos la última copia guardada del ${fecha}. Algunas fichas pueden haber cambiado desde entonces.`
}

function httpsGetJson(url: string): Promise<WpItem[]> {
  return new Promise((resolve, reject) => {
    const r = https.get(url, { agent: esnaturalAgent, headers: { accept: 'application/json' } }, (res) => {
      if ((res.statusCode ?? 0) >= 400) {
        res.resume()
        reject(new Error(`WP ${url} → ${res.statusCode}`))
        return
      }
      let raw = ''
      res.setEncoding('utf8')
      res.on('data', (c) => (raw += c))
      res.on('end', () => {
        try {
          resolve(JSON.parse(raw) as WpItem[])
        } catch (e) {
          reject(e)
        }
      })
    })
    r.on('error', reject)
    r.setTimeout(12000, () => r.destroy(new Error('timeout')))
  })
}

async function wpGet(path: string): Promise<WpItem[]> {
  const hit = cache.get(path)
  if (hit && Date.now() - hit.at < TTL) return hit.data
  try {
    const data = await httpsGetJson(`${API}${path}`)
    cache.set(path, { at: Date.now(), data })
    if (Array.isArray(data)) guardarSnapshot(path, data)
    return data
  } catch (e) {
    // Catálogo caído o cadena TLS inválida: se degrada a la copia vencida, nunca a inseguro.
    if (hit) return hit.data
    // Sin copia en esta instancia: última respuesta buena guardada en el almacén.
    const snap = await leerSnapshot(path)
    if (snap) return snap
    throw e
  }
}

/* --- Mapa municipio(slug) → id de REGIÓN (taxonomía `zonas`) para secuenciar
 * los días agrupando municipios cercanos de la misma región (verificado). --- */
const REGION_ID: Record<string, number> = {
  // Centro Sur
  manizales: 12, villamaria: 12, chinchina: 12, neira: 12, palestina: 12,
  // Norte
  salamina: 11, aguadas: 11, pacora: 11, aranzazu: 11, filadelfia: 11, 'la-merced': 11, marulanda: 11,
  // Occidente Alto
  riosucio: 9, supia: 9, marmato: 9, 'san-jose': 9,
  // Occidente Bajo
  anserma: 10, belalcazar: 10, risaralda: 10, viterbo: 10,
  // Alto Oriente
  manzanares: 7, marquetalia: 7, pensilvania: 7,
  // Magdalena Caldense
  'la-dorada': 8, victoria: 8, norcasia: 8, samana: 8,
}
/* Nombre humano de cada región (taxonomía `zonas`), con las mismas etiquetas
 * que usa lib/gastronomia.ts en su campo `subregion`. */
const REGION_LABEL: Record<number, string> = {
  12: 'Centro Sur',
  11: 'Norte',
  9: 'Alto Occidente',
  10: 'Bajo Occidente',
  7: 'Alto Oriente',
  8: 'Magdalena Caldense',
}
/* Ordena municipios agrupando por región (los de la misma región quedan juntos)
 * para que la ruta día a día sea geográficamente coherente. Mantiene el orden
 * relativo original dentro de cada región (estable). */
function sequenceByRegion(slugs: string[]): string[] {
  const groups = new Map<number, string[]>()
  const order: number[] = []
  for (const s of slugs) {
    const r = REGION_ID[s] ?? 999
    if (!groups.has(r)) { groups.set(r, []); order.push(r) }
    groups.get(r)!.push(s)
  }
  return order.flatMap((r) => groups.get(r)!)
}

function mapsUrlFor(title: string, municipio: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, ${municipio}, Caldas, Colombia`)}`
}

function imageOf(item: WpItem): string | null {
  return item._embedded?.['wp:featuredmedia']?.[0]?.source_url ?? null
}
const NAMED: Record<string, string> = {
  amp: '&', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ',
}
function decode(s: string): string {
  return s
    // Entidades numéricas: &#8220; &#xNN;
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    // Entidades con nombre conocidas
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED[name] ?? m)
    .trim()
}
function tipoLabel(item: WpItem, taxonomy: string, want: Set<number>): string {
  const terms = (item._embedded?.['wp:term']?.flat() ?? []).filter(
    (tr) => tr.taxonomy === taxonomy && tr.name && tr.name !== 'Todas',
  )
  // Prefiere el término que coincide con un interés del usuario; si no, el primero.
  const pref = terms.find((tr) => want.has(tr.id)) ?? terms[0]
  return pref ? decode(pref.name) : 'Experiencia'
}
/* --- Enriquecimiento desde el objeto `acf` (Advanced Custom Fields) ---------
 * Los valores del acf a veces llegan como cadena vacía "": se tratan como null.
 * No se inventan datos: cada campo sale del acf real o de un fallback derivado. */
const CAT_KIND: Record<number, PlanItem['kind']> = {
  18: 'gastronomia', 19: 'alojamiento', 20: 'agencia',
}
function deriveKind(item: WpItem, taxonomy: string, catId: number | null): PlanItem['kind'] {
  if (taxonomy === 'tipo_de_experiencia') return 'experiencia'
  if (catId && CAT_KIND[catId]) return CAT_KIND[catId]!
  for (const c of item.categorias_servicios ?? []) if (CAT_KIND[c]) return CAT_KIND[c]!
  return 'agencia'
}
/** Cadena del acf: decodifica entidades, recorta, "" → null. */
function acfStr(v: unknown): string | null {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  if (typeof v !== 'string') return null
  const t = decode(v).trim()
  return t ? t : null
}
/** Número finito del acf (acepta number o string numérica), si no null. */
function acfNum(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
  return Number.isFinite(n) ? n : null
}

type AcfEnrich = Pick<
  PlanItem,
  'kind' | 'lugar' | 'lat' | 'lng' | 'dificultad' | 'duracion' | 'rating' | 'tel' | 'whatsapp' | 'web' | 'desc'
>

function enrichFromAcf(acf: Record<string, any>, kind: PlanItem['kind'], municipio: string): AcfEnrich {
  const out: AcfEnrich = {
    kind,
    lugar: `${municipio}, Caldas`,
    lat: null, lng: null,
    dificultad: null, duracion: null,
    rating: null,
    tel: null, whatsapp: null, web: null,
    desc: null,
  }

  if (kind === 'experiencia') {
    const ub = acf?.ubicacion
    if (ub && typeof ub === 'object') {
      // Algunas fichas tienen una URL de Google Maps pegada en `address`: se ignora.
      const rawAddr = acfStr(ub.address)
      const addr = (rawAddr && !/^https?:\/\//i.test(rawAddr) ? rawAddr : null) ?? acfStr(ub.name)
      if (addr) out.lugar = addr
      const lat = acfNum(ub.lat)
      const lng = acfNum(ub.lng)
      // Solo coordenadas dentro del recuadro de Colombia (hay fichas con lat/lng erróneos).
      if (lat !== null && lng !== null && lat >= -4.5 && lat <= 13.5 && lng >= -82 && lng <= -66) {
        out.lat = lat
        out.lng = lng
      }
    }
    out.dificultad = acfStr(acf?.dificultad)
    out.duracion = acfStr(acf?.duracion)
    const d = acfStr(acf?.descripcion_corta_experiencia)
    out.desc = d ? (d.length > 160 ? `${d.slice(0, 159).trimEnd()}…` : d) : null
  } else {
    const dir = acfStr(acf?.direccion)
    if (dir) out.lugar = dir
    const r = acfNum(acf?.valoracion)
    out.rating = r !== null && r > 0 && r <= 5 ? r : null
    out.tel = acfStr(acf?.telefono)
    const wa = typeof acf?.whatsapp === 'string' ? acf.whatsapp.trim() : ''
    if (wa) {
      if (/^https?:\/\//i.test(wa)) out.whatsapp = wa
      else if (/wa\.me/i.test(wa)) out.whatsapp = `https://${wa.replace(/^\/+/, '')}`
      else {
        const digits = wa.replace(/\D/g, '')
        out.whatsapp = digits ? `https://wa.me/${digits}` : null
      }
    }
    const w = typeof acf?.web === 'string' ? acf.web.trim() : ''
    out.web = w ? (/^https?:\/\//i.test(w) ? w : `https://${w}`) : null
  }
  return out
}

/** Texto plano del cuerpo de la ficha (para buscar lo que el prestador declaró). */
function plainText(item: WpItem): string {
  return decode((item.content?.rendered ?? '').replace(/<[^>]+>/g, ' ')).slice(0, 6000)
}

function toPlanItem(
  item: WpItem,
  taxonomy: string,
  want: Set<number>,
  municipio: string,
  catId: number | null = null,
  deRuta = false,
): PlanItem {
  const title = decode(item.title.rendered)
  const kind = deriveKind(item, taxonomy, catId)
  const enrich = enrichFromAcf(item.acf ?? {}, kind, municipio)
  // RNT que el propio prestador/guía publicó en su ficha (campo `rnt_publico`): sigue siendo "declarado".
  const rntFicha = acfStr(item.acf?.rnt_publico)
  const cuerpo = plainText(item)
  return {
    title,
    tipo: tipoLabel(item, taxonomy, want),
    link: item.link,
    image: imageOf(item),
    mapsUrl:
      enrich.lat !== null && enrich.lng !== null
        ? `https://www.google.com/maps/search/?api=1&query=${enrich.lat}%2C${enrich.lng}`
        : mapsUrlFor(title, municipio),
    ...enrich,
    sello: estadoPublico(title, enrich.desc, rntFicha ? `RNT ${rntFicha}` : null),
    accesibilidad: estadoAccesibilidad(title, enrich.desc, cuerpo),
    ...(kind === 'experiencia' ? { silver: marcasSilver(item.tipo_de_experiencia ?? [], enrich.dificultad, enrich.duracion) } : {}),
    ...(deRuta ? { deRuta: true } : {}),
  }
}

/* Aviso del volcán Nevado del Ruiz (boletín semanal del SGC) para un día cuyas
 * actividades mencionan el nevado o el parque. Se consulta una sola vez por
 * solicitud y solo si hace falta. */
const TOCA_VOLCAN = /nevado del ruiz|los nevados|volc[aá]n/i
async function alertaVolcan(): Promise<PlanAlerta> {
  const v = await lecturaVolcan()
  const info = NIVEL_VOLCAN_INFO[v.nivel]
  return {
    tipo: 'volcan',
    nivel: v.nivel,
    titulo: `Volcán Nevado del Ruiz · alerta ${info.etiqueta}`,
    texto: v.vigente
      ? `${info.significado} Consulta el boletín semanal del SGC antes de ir.`
      : `${info.significado} Ojo: esta es la última lectura verificada (boletín del ${v.fechaBoletin}) y tiene más de 9 días, así que puede no reflejar el estado actual. Consulta el boletín más reciente del SGC antes de ir.`,
    fuente: v.fuente,
    url: v.urlBoletin,
    fecha: v.fechaBoletin,
    enVivo: v.vigente,
    vigente: v.vigente,
  }
}

/* "Qué hacer": SOLO actividades, tours y experiencias del municipio.
 *  - No incluye alojamiento (va en "Dónde dormir") ni restaurantes (van en
 *    "Dónde comer"). El único prestador admitido como relleno es una agencia /
 *    operador turístico, que sí es un plan ("hacer un tour").
 *  - Puntúa cada experiencia por coincidencias con los intereses; la imagen
 *    desempata. Evita repetir el mismo `tipo` dentro del día.
 *  - `seen` evita repetir ítems entre días.
 *  - Turismo silver: según la movilidad elegida, descarta o penaliza lo exigente
 *    (por tipo de experiencia y dificultad de la ficha, no por suposiciones) y
 *    puede priorizar fichas que declaren accesibilidad. */
/* Tipos de experiencia de alto esfuerzo físico (deportes extremos, canyoning,
 * body rafting, bicimontañismo, hiking, trekking, turismo en dos ruedas). */
const HARD_TIPOS = TIPOS_EXIGENTES
/* Tipos suaves / de bajo esfuerzo (pueblear, centro histórico, pueblos
 * patrimonio, cultura, gastronomía, termalismo, bienestar). */
const GENTLE_TIPOS = TIPOS_SUAVES

type ItemsOpts = {
  maxItems: number
  esfuerzo: string | null
  silver?: SilverPrefs | null
  /** Fichas (ya pedidas al catálogo) de una ruta temática para este día: van primero, en orden. */
  rutaItems?: WpItem[]
  /** Si se tuvo que relajar el filtro de movilidad porque no quedaba nada. */
  onRelaxed?: () => void
}

async function itemsForMuni(
  zonaId: number,
  wantTipos: Set<number>,
  seen: Set<string>,
  municipio: string,
  opts: ItemsOpts = { maxItems: 3, esfuerzo: null },
): Promise<PlanItem[]> {
  const [experiencias, agencias] = await Promise.all([
    wpGet(`/experiencia?zonas=${zonaId}&per_page=30&_embed`).catch(() => []),
    // Relleno permitido: solo agencias / operadores turísticos (categoría 20).
    wpGet(`/prestadores?zonas=${zonaId}&categorias_servicios=20&per_page=12&_embed`).catch(() => []),
  ])
  const sv = opts.silver ?? null

  const aptaMovilidad = (e: WpItem, nivel: 'estricta' | 'normal') => {
    if (!sv || sv.movilidad === 'libre') return true
    const tipos = e.tipo_de_experiencia ?? []
    const dif = acfStr(e.acf?.dificultad)?.toLowerCase() ?? ''
    if (tipos.some((id) => HARD_TIPOS.has(id)) || dif.startsWith('d')) return false
    if (sv.movilidad === 'apoyo' && nivel === 'estricta' && !dif.startsWith('f')) return false
    return true
  }

  const score = (e: WpItem) => {
    const tipos = e.tipo_de_experiencia ?? []
    const match = tipos.reduce((acc, id) => acc + (wantTipos.has(id) ? 1 : 0), 0)
    // Esfuerzo físico: 'suave' penaliza lo exigente y premia lo suave; 'exigente' al revés.
    let effort = 0
    if (opts.esfuerzo === 'suave') {
      effort += tipos.some((id) => HARD_TIPOS.has(id)) ? -3 : 0
      effort += tipos.some((id) => GENTLE_TIPOS.has(id)) ? 2 : 0
    } else if (opts.esfuerzo === 'exigente') {
      effort += tipos.some((id) => HARD_TIPOS.has(id)) ? 3 : 0
    }
    // Turismo silver: además del esfuerzo, prioriza lo pausado y la dificultad "Fácil" de la ficha.
    if (sv) {
      effort += tipos.some((id) => HARD_TIPOS.has(id)) ? -4 : 0
      effort += tipos.some((id) => GENTLE_TIPOS.has(id)) ? 3 : 0
      const dif = acfStr(e.acf?.dificultad)?.toLowerCase() ?? ''
      effort += dif.startsWith('f') ? 2 : dif.startsWith('i') ? -2 : 0
      // Duración corta declarada en la ficha (≤ 3 h) suma para ritmo pausado.
      if (sv.ritmo === 'pausado' && marcasSilver(tipos, null, acfStr(e.acf?.duracion)).corta) effort += 1
      // "Priorizar accesibilidad": lo que declara accesibilidad en su ficha va primero.
      if (sv.priorizarAcc && estadoAccesibilidad(decode(e.title.rendered), acfStr(e.acf?.descripcion_corta_experiencia), plainText(e)).nivel > 0) effort += 6
    }
    return match * 2 + (imageOf(e) ? 1 : 0) + effort
  }

  const chosen: PlanItem[] = []
  // En una ruta temática el día lo marcan sus fichas (mínimo 2): no se rellena con temas ajenos a la ruta.
  const MAX = opts.rutaItems?.length
    ? Math.max(2, Math.min(4, opts.rutaItems.length))
    : Math.max(2, Math.min(4, opts.maxItems))

  // 0) Ruta temática: las fichas de la ruta para este día, en su orden.
  for (const e of opts.rutaItems ?? []) {
    if (seen.has(e.link)) continue
    seen.add(e.link)
    chosen.push(toPlanItem(e, 'tipo_de_experiencia', wantTipos, municipio, null, true))
  }

  const build = (nivel: 'estricta' | 'normal') =>
    experiencias
      .filter((e) => !seen.has(e.link) && aptaMovilidad(e, nivel))
      .map((e) => ({ e, score: score(e) }))
      .sort((a, b) => b.score - a.score)

  let scored = build(sv?.movilidad === 'apoyo' ? 'estricta' : 'normal')
  // Si el filtro de movilidad no deja nada, se relaja un paso (y se avisa).
  if (scored.length === 0 && sv?.movilidad === 'apoyo') {
    scored = build('normal')
    if (scored.length) opts.onRelaxed?.()
  }

  const tiposUsados = new Set<string>(chosen.map((c) => c.tipo)) // variedad: no repetir tipo dentro del día

  // 1) Experiencias: prioriza puntaje alto y tipos NO repetidos en el día.
  for (const s of scored) {
    if (chosen.length >= MAX) break
    const it = toPlanItem(s.e, 'tipo_de_experiencia', wantTipos, municipio)
    if (tiposUsados.has(it.tipo)) continue // salta duplicados de tipo en primera pasada
    seen.add(s.e.link)
    tiposUsados.add(it.tipo)
    chosen.push(it)
  }
  // 1b) Segunda pasada: si aún hay hueco, admite tipos repetidos (mejor llenar).
  if (chosen.length < 2) {
    for (const s of scored) {
      if (chosen.length >= MAX) break
      if (seen.has(s.e.link)) continue
      seen.add(s.e.link)
      chosen.push(toPlanItem(s.e, 'tipo_de_experiencia', wantTipos, municipio))
    }
  }

  // 2) Si el día quedó corto, se completa con hasta 2 agencias / operadores
  //    locales (un tour cuenta como plan). Nunca alojamiento ni restaurantes.
  if (chosen.length < Math.min(3, MAX)) {
    const withImg = [...agencias].sort((a, b) => (imageOf(b) ? 1 : 0) - (imageOf(a) ? 1 : 0))
    let agAdded = 0
    for (const p of withImg) {
      if (chosen.length >= MAX || agAdded >= 2) break
      if (seen.has(p.link)) continue
      seen.add(p.link)
      agAdded++
      chosen.push(toPlanItem(p, 'categorias_servicios', wantTipos, municipio, 20))
    }
  }
  return chosen
}

/* Categorías de servicio del catálogo (taxonomía `categorias_servicios`). */
const CAT_GASTRONOMIA = 18
const CAT_ALOJAMIENTO = 19
const CAT_AGENCIAS = 20

/* Fichas reales de una categoría de prestador (Gastronomía / Alojamiento) para
 * un municipio. Prioriza las que tienen imagen; respeta `seen` para no repetir. */
async function prestadoresForCat(
  zonaId: number,
  catId: number,
  seen: Set<string>,
  municipio: string,
  max: number,
  bias: RegExp | null = null,
  priorizarAcc = false,
): Promise<PlanItem[]> {
  const list = await wpGet(
    `/prestadores?zonas=${zonaId}&categorias_servicios=${catId}&per_page=20&_embed`,
  ).catch(() => [] as WpItem[])
  // Puntúa: primero las que coinciden con la preferencia del perfil, luego con imagen.
  const rank = (p: WpItem) =>
    (bias && bias.test(decode(p.title.rendered)) ? 2 : 0) +
    (imageOf(p) ? 1 : 0) +
    // Accesibilidad declarada por el propio prestador en su ficha (hoy ninguna lo hace en el catálogo).
    (priorizarAcc && estadoAccesibilidad(decode(p.title.rendered), plainText(p)).nivel > 0 ? 4 : 0)
  const withImg = [...list].sort((a, b) => rank(b) - rank(a))
  const out: PlanItem[] = []
  for (const p of withImg) {
    if (out.length >= max) break
    if (seen.has(p.link)) continue
    seen.add(p.link)
    out.push(toPlanItem(p, 'categorias_servicios', new Set([catId]), municipio, catId))
  }
  return out
}

/* Un ComercioSismo → PlanComercio (para la respuesta). */
function toPlanComercio(c: ComercioSismo): PlanComercio {
  return {
    negocio: c.negocio,
    producto: c.producto,
    categoria: c.categoria,
    contacto: c.instagram || c.web || (c.tel ? `tel:${c.tel}` : ''),
    cerrado: c.estadoDeclarado === 'cerrado',
    direccion: c.direccion || undefined,
    operador: c.esOperador || undefined,
  }
}

/* Comercios locales del directorio "Es natural ayudar a Caldas" para un
 * municipio (dato estático de esnaturalayudaracaldas.com, solo lectura).
 * `sinOperadores` los excluye (se muestran aparte). */
function comerciosDe(slug: string, max: number, sinOperadores = false): PlanComercio[] {
  // Prioriza los que conservan canal de venta (accionables) y varía el sector.
  const list = [...comerciosSismoDe(slug)]
    .filter((c) => !sinOperadores || !c.esOperador)
    .sort((a, b) => (tieneCanal(b) ? 1 : 0) - (tieneCanal(a) ? 1 : 0))
  const out: PlanComercio[] = []
  const cats = new Set<string>()
  for (const pass of [true, false]) {
    for (const c of list) {
      if (out.length >= max) break
      if (out.some((o) => o.negocio === c.negocio)) continue
      if (pass && cats.has(c.categoria)) continue
      cats.add(c.categoria)
      out.push(toPlanComercio(c))
    }
  }
  return out
}

/* Operadores turísticos / agencias / experiencias afectados del municipio. */
function operadoresDe(slug: string): PlanComercio[] {
  return operadoresSismoDe(slug)
    .sort((a, b) => (tieneCanal(b) ? 1 : 0) - (tieneCanal(a) ? 1 : 0))
    .map(toPlanComercio)
}

/* Opciones extra del catálogo para el editor del itinerario (offline).
 * Trae más fichas de cada tipo, EXCLUYENDO las que ya se muestran ese día. */
async function opcionesForMuni(
  zonaId: number,
  slug: string,
  municipio: string,
  yaMostrados: Set<string>,
  operadoresMostrados: Set<string>,
): Promise<{ items: PlanItem[]; comer: PlanItem[]; dormir: PlanItem[]; operadores: PlanComercio[] }> {
  const [exp, gas, alo] = await Promise.all([
    wpGet(`/experiencia?zonas=${zonaId}&per_page=20&_embed`).catch(() => [] as WpItem[]),
    wpGet(`/prestadores?zonas=${zonaId}&categorias_servicios=${CAT_GASTRONOMIA}&per_page=15&_embed`).catch(() => [] as WpItem[]),
    wpGet(`/prestadores?zonas=${zonaId}&categorias_servicios=${CAT_ALOJAMIENTO}&per_page=15&_embed`).catch(() => [] as WpItem[]),
  ])
  const pick = (list: WpItem[], tax: string, cat: number | null, n: number) => {
    const out: PlanItem[] = []
    for (const p of list) {
      if (out.length >= n) break
      if (yaMostrados.has(p.link)) continue
      out.push(toPlanItem(p, tax, new Set(cat ? [cat] : []), municipio, cat))
    }
    return out
  }
  return {
    items: pick(exp, 'tipo_de_experiencia', null, 8),
    comer: pick(gas, 'categorias_servicios', CAT_GASTRONOMIA, 6),
    dormir: pick(alo, 'categorias_servicios', CAT_ALOJAMIENTO, 6),
    operadores: operadoresDe(slug).filter((o) => !operadoresMostrados.has(o.negocio)),
  }
}

/* ----------------------------------------------- orden por cercanía real */
/* Ordena los municipios en una cadena de "vecino más cercano" usando el tiempo de
 * traslado por carretera (OSRM/OSM, lib/territorio.ts). Parte del primero de la
 * secuencia por región. Sin dato de traslado, conserva el orden recibido. */
function ordenarPorCercania(slugs: string[]): string[] {
  const rest = [...new Set(slugs)]
  if (rest.length <= 2) return rest
  const out: string[] = [rest.shift()!]
  while (rest.length) {
    const last = out[out.length - 1]!
    let best = 0
    let bestMin = Infinity
    rest.forEach((c, i) => {
      const m = traslado(last, c)?.min ?? 9999
      if (m < bestMin) { bestMin = m; best = i }
    })
    out.push(rest.splice(best, 1)[0]!)
  }
  return out
}

/* ------------------------------------------------------------------- POST */
export async function POST(req: Request) {
  // Contexto por petición para saber si el plan usó la copia guardada del catálogo.
  return usoSnapshot.run({ masAntiguo: null }, () => armarPlan(req))
}

async function armarPlan(req: Request) {
  const rl = await limitar('planIpMin', ipDe(req))
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes. Intenta de nuevo en un momento.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } },
    )
  }
  const secret = secretoFirma()

  let body: PlanRequest
  try {
    body = (await req.json()) as PlanRequest
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 })
  }

  const ruta: Ruta | undefined = typeof body.ruta === 'string' ? RUTA_POR_ID[body.ruta] : undefined
  const regen =
    body.regen && typeof body.regen.slug === 'string' && ZONA_ID[body.regen.slug]
      ? { slug: body.regen.slug, n: Number(body.regen.n) || 1, excluir: Array.isArray(body.regen.excluir) ? body.regen.excluir.filter((x) => typeof x === 'string') : [] }
      : null

  const dias = ruta ? ruta.dias.length : Math.min(12, Math.max(2, Math.round(Number(body.dias)) || 3))
  const reqIntereses = Array.isArray(body.intereses) ? body.intereses.filter((i) => INTEREST_TIPO[i]) : []
  const intereses = reqIntereses.length || !ruta ? reqIntereses : ruta.intereses
  const wantTipos = new Set<number>(intereses.flatMap((i) => INTEREST_TIPO[i] ?? []))

  const lang: 'es' | 'en' = body.lang === 'en' ? 'en' : 'es'
  const compania = typeof body.compania === 'string' ? body.compania : null
  // Turismo silver: adultos mayores. Con sus preferencias (movilidad, pausas, traslados,
  // accesibilidad) ajusta la selección, el ritmo y las notas del plan.
  const silver = compania === 'silver'
  const sv: SilverPrefs | null = silver ? sanitizeSilver(body.silver ?? ruta?.silver) : null

  // --- Preferencias adicionales del perfil (preguntas 4–8 del demo) ---
  const str = (v: unknown) => (typeof v === 'string' && v ? v : null)
  const ritmo = sv ? (sv.ritmo === 'pausado' ? 'tranquilo' : 'equilibrado') : str(body.ritmo)
  const esfuerzo = sv ? 'suave' : str(body.esfuerzo)
  const alojamiento = str(body.alojamiento)
  const sabores = str(body.sabores)
  const transporte = str(body.transporte)

  // Ritmo → nº de planes por día.
  const maxItems = ritmo === 'tranquilo' ? 2 : ritmo === 'intenso' ? 4 : 3

  // Alojamiento → sesga qué ficha de Alojamiento se muestra (por palabras del título).
  // Turismo silver sin preferencia explícita ("me es indiferente"): prioriza
  // hotel en el pueblo (más cómodo que finca/glamping/camping, según el nombre de la ficha).
  const alojBias =
    alojamiento === 'pueblo'
      ? /hotel|hostal|hospedaje|boutique|posada|casa/i
      : alojamiento === 'finca'
        ? /finca|glamping|glamp|campestre|caba|eco|hacienda|domo|carpa|tent|lodge|granja/i
        : silver
          ? /hotel|hostal|hospedaje|boutique|posada|casa/i
          : null

  // Sabores → sesga qué ficha de Gastronomía se muestra.
  const saboresBias =
    sabores === 'dulce'
      ? /dulce|postre|reposter|paster|panader|pan de|bizcoch|choco|helad|caf(é|e)/i
      : sabores === 'cafe'
        ? /caf(é|e)|coffee|tost|grano|barista|catac/i
        : sabores === 'tradicional'
          ? /restaurante|fond|saz(ó|o)n|t(í|i)pic|parrilla|asad|cocina|arrier|comida/i
          : null

  // Municipios elegidos por el usuario (válidos); si no eligió, modo sorpresa.
  const picked = (Array.isArray(body.municipios) ? body.municipios : []).filter((m) => ZONA_ID[m])
  // Modo sorpresa: prioriza los municipios con más comercio afectado por el sismo
  // (dato real del directorio), dentro de los que sí tienen contenido de catálogo.
  const surtido = [...DEFAULT_MUNIS].sort(
    (a, b) => reactivacionDe(b).prioridad - reactivacionDe(a).prioridad,
  )
  // Secuencia: agrupa por región y luego encadena por tiempo de traslado real
  // (vecino más cercano), para que la ruta día a día pierda poco tiempo en carretera.
  const base = ordenarPorCercania(sequenceByRegion(picked.length ? picked : surtido))
  let note: string | null = picked.length || ruta
    ? null
    : lang === 'en'
      ? 'Route prioritizing the towns with the most earthquake-hit businesses (Es natural ayudar a Caldas directory), based on your interests.'
      : 'Ruta que prioriza los municipios con más comercio afectado por el sismo (directorio Es natural ayudar a Caldas), según tus intereses.'

  // Un municipio por día; si hay menos municipios que días, se reparten cíclicamente.
  // Con ruta temática, los días y municipios los fija la ruta.
  const perDay: string[] = regen
    ? [regen.slug]
    : ruta
      ? ruta.dias.map((d) => d.slug)
      : Array.from({ length: dias }, (_, d) => base[d % base.length]!)

  try {
    // Fichas de la ruta temática, pedidas al catálogo (vigentes, no la instantánea).
    let rutaItems: WpItem[] = []
    if (ruta) {
      const ids = idsDeRuta(ruta)
      rutaItems = await wpGet(`/experiencia?include=${ids.join(',')}&per_page=${ids.length}&_embed`).catch(() => [] as WpItem[])
    }

    const avisos = new Set<'movilidad-relajada' | 'traslado-largo'>()
    const days: PlanDay[] = []
    const seen = new Set<string>(regen?.excluir ?? [])
    const seenMunis = new Set<string>()
    for (let d = 0; d < perDay.length; d++) {
      const slug = perDay[d]!
      const prevSlug = d > 0 ? perDay[d - 1]! : null
      const muniLabel = ZONA_LABEL[slug] ?? slug
      const zonaId = ZONA_ID[slug]!
      const rutaDia = ruta?.dias[d]
      const items = await itemsForMuni(zonaId, wantTipos, seen, muniLabel, {
        maxItems: ruta ? Math.max(2, maxItems) : maxItems,
        esfuerzo,
        silver: sv,
        rutaItems: rutaDia ? rutaDia.paradas.map((p) => rutaItems.find((x) => x.id === p.id)).filter((x): x is WpItem => !!x) : undefined,
        onRelaxed: () => avisos.add('movilidad-relajada'),
      })
      // Con operador turístico: suma una agencia local del municipio al plan del día.
      if (transporte === 'operador') {
        const ag = await prestadoresForCat(zonaId, CAT_AGENCIAS, seen, muniLabel, 1, null, !!sv?.priorizarAcc)
        items.push(...ag)
      }
      // Capa de gastronomía y economía del visitante (contenido real + dato curado).
      const [comer, dormir] = await Promise.all([
        prestadoresForCat(zonaId, CAT_GASTRONOMIA, seen, muniLabel, 2, saboresBias, !!sv?.priorizarAcc),
        prestadoresForCat(zonaId, CAT_ALOJAMIENTO, seen, muniLabel, 2, alojBias, !!sv?.priorizarAcc),
      ])
      const g = GASTRONOMIA_POR_SLUG[slug]
      const plato = g
        ? { plato: g.plato, nota: g.nota, foto: FOTO_POR_SLUG[slug] ?? null }
        : null
      // El directorio del sismo solo la primera vez que aparece el municipio.
      const primeraVez = !seenMunis.has(slug) && !regen
      const comercios = primeraVez ? comerciosDe(slug, 3, true) : []
      const operadoresTodos = primeraVez ? operadoresDe(slug) : []
      const operadores = operadoresTodos.slice(0, 3)
      seenMunis.add(slug)
      const subregion = REGION_LABEL[REGION_ID[slug] ?? -1]
      // Reactivación del municipio (motor lib/reactivacion.ts).
      const rx = reactivacionDe(slug)
      const impacto = {
        comerciosAfectados: rx.directorio.afectados,
        indice: rx.indice,
        nivel: NIVEL_LABEL[rx.nivel],
        prioridad: rx.prioridad,
      }
      // Opciones extra para el editor del itinerario (offline).
      const yaMostrados = new Set<string>([...items, ...comer, ...dormir].map((x) => x.link))
      const operadoresMostrados = new Set<string>(operadores.map((o) => o.negocio))
      const opciones = await opcionesForMuni(zonaId, slug, muniLabel, yaMostrados, operadoresMostrados)
      const tocaVolcan = items.some((i) => TOCA_VOLCAN.test(`${i.title} ${i.lugar} ${i.desc ?? ''}`))
      const alertas = tocaVolcan ? [await alertaVolcan()] : undefined

      // Logística con fuente citada: traslado desde el día anterior, altitud y cercanía.
      const tr = prevSlug && prevSlug !== slug ? traslado(prevSlug, slug) : null
      if (tr && sv?.traslados === 'cortos' && tr.min > MAX_TRASLADO_CORTO_MIN) avisos.add('traslado-largo')
      const conCoord = items.filter((i) => i.lat !== null && i.lng !== null)
      let cercaniaKm: number | null = null
      for (let i = 0; i < conCoord.length; i++)
        for (let j = i + 1; j < conCoord.length; j++) {
          const km = haversineKm({ lat: conCoord[i]!.lat!, lng: conCoord[i]!.lng! }, { lat: conCoord[j]!.lat!, lng: conCoord[j]!.lng! })
          cercaniaKm = Math.max(cercaniaKm ?? 0, km)
        }
      const terr = TERRITORIO_POR_SLUG[slug]
      const logistica = {
        traslado: tr && prevSlug ? { desde: ZONA_LABEL[prevSlug] ?? prevSlug, min: tr.min, km: tr.km } : null,
        altitud: terr ? { m: terr.altitud, q: terr.q } : null,
        cercaniaKm: cercaniaKm !== null ? Math.round(cercaniaKm * 10) / 10 : null,
      }
      days.push({
        n: regen ? regen.n : d + 1, slug, municipio: muniLabel, subregion, items, plato, comer, dormir,
        comercios, operadores, opciones, impacto, alertas, logistica,
      })
    }

    // ¿Se armó con la copia guardada del catálogo? Aviso visible para el usuario.
    const snapshotDe = usoSnapshot.getStore()?.masAntiguo ?? null
    const avisoCatalogo = snapshotDe ? avisoSnapshot(snapshotDe, lang) : undefined

    // Regenerar un solo día: no hace falta narrativa, impacto ni mapa.
    if (regen) {
      const payload: PlanResponse = {
        days, usedInterests: intereses, note: null, intro: null, shareText: '', mapsAllUrl: '', mapsEmbedUrl: '',
        aiNarrative: false, ruta: ruta?.id ?? null, avisoCatalogo,
      }
      return NextResponse.json(firmarPlan(payload, secret))
    }

    if (!note && days.every((dd) => dd.items.length === 0)) {
      note = lang === 'en'
        ? 'We found no listings for this combination; try other towns or interests.'
        : 'No encontramos fichas para esta combinación; prueba con otros municipios o intereses.'
    } else if (days.some((dd) => dd.items.length < 2)) {
      note = note ?? (lang === 'en'
        ? 'Some days show fewer activities because the catalog still has few listings for that town.'
        : 'Algunos días muestran menos actividades porque el catálogo aún tiene pocas fichas para ese municipio.')
    }

    // Nota según cómo se mueve el viajero.
    const moveNote =
      transporte === 'publico'
        ? lang === 'en'
          ? 'You travel by public transport: check intercity bus schedules between these towns in advance.'
          : 'Viajas en transporte público: revisa con antelación los horarios de buses intermunicipales entre estos municipios.'
        : transporte === 'operador'
          ? lang === 'en'
            ? 'Each day includes a local tour operator so you can book the logistics with them.'
            : 'Cada día incluye un operador turístico local para que coordines con él la logística.'
          : null
    if (moveNote) note = note ? `${note} ${moveNote}` : moveNote

    // Nota para turismo silver: qué se ajustó (y con qué base) pensando en adultos mayores.
    if (sv) {
      const silverNote = lang === 'en'
        ? 'Route adjusted for silver tourism: we prioritized listings the catalog rates “Easy”, gentler experience types and hotel-style lodging (judged by the listing name). Nothing here is certified as accessible: confirm ramps, stairs and bathrooms with each provider.'
        : 'Ruta ajustada para turismo silver: priorizamos fichas que el catálogo marca como dificultad “Fácil”, tipos de experiencia más pausados y alojamiento tipo hotel (según el nombre de la ficha). Nada aquí está certificado como accesible: confirma rampas, escaleras y baños con cada prestador.'
      note = note ? `${note} ${silverNote}` : silverNote
    }

    // --- Impacto del plan en la reactivación post-sismo ---
    const uniqueSlugs = [...new Set(perDay)]
    const rxBySlug = new Map(uniqueSlugs.map((s) => [s, reactivacionDe(s)]))
    const afectadosEnRuta = uniqueSlugs.reduce((a, s) => a + (rxBySlug.get(s)?.directorio.afectados ?? 0), 0)
    const municipiosAfectadosEnRuta = uniqueSlugs.filter((s) => (rxBySlug.get(s)?.directorio.afectados ?? 0) > 0).length
    const indices = uniqueSlugs.map((s) => rxBySlug.get(s)?.indice).filter((x): x is number => x != null)
    const afectadosRx = uniqueSlugs.map((s) => rxBySlug.get(s)!).filter((r) => r.directorio.afectados > 0)
    const todoVerificado = afectadosRx.length > 0 && afectadosRx.every((r) => r.calidad === 'verificado')
    const resumen = resumenReactivacion()
    const sugeridos = municipiosPrioritarios()
      .filter((s) => !uniqueSlugs.includes(s))
      .slice(0, 3)
      .map((s) => {
        const m = RX_MUNICIPIOS.find((x) => x.slug === s)!
        return { slug: s, municipio: m.municipio, afectados: reactivacionDe(s).directorio.afectados }
      })
    const impacto = {
      comerciosAfectadosEnRuta: afectadosEnRuta,
      municipiosAfectadosEnRuta,
      totalMunicipiosEnRuta: uniqueSlugs.length,
      indicePromedio: indices.length ? Math.round(indices.reduce((a, b) => a + b, 0) / indices.length) : null,
      indiceVerificado: todoVerificado,
      fuentesConectadas: resumen.fuentesConectadas,
      fuentesTotal: resumen.fuentesTotal,
      sugeridos,
    }
    // Empujón si la selección del usuario no toca comercio afectado.
    if (picked.length && municipiosAfectadosEnRuta === 0 && sugeridos.length) {
      const nombres = sugeridos.map((s) => s.municipio).join(', ')
      const push = lang === 'en'
        ? `Your towns have no businesses in the earthquake directory; adding ${nombres} would put your visit toward the recovery.`
        : `Tu selección no incluye municipios con comercio en el directorio del sismo; sumar ${nombres} haría que tu visita apoye la reactivación.`
      note = note ? `${note} ${push}` : push
    }

    // Narrativa: IA si hay GROQ_API_KEY; si no o si falla, fallback por reglas.
    const { intro, aiNarrative } = await narrate(days, intereses, compania, lang, {
      ritmo, esfuerzo, alojamiento, sabores, transporte, silver,
    })

    // Enlaces para compartir.
    const uniqueMunis = [...new Set(days.map((d) => d.municipio))]
    const mapsAllUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(uniqueMunis.join(', ') + ', Caldas, Colombia')}`
    const shareText = buildShareText(days, intro, lang)

    // Mapa embebido (sin API key). Con 1 municipio: un marcador. Con 2+: la ruta
    // en coche que los une, con cada municipio señalado (A, B, C…) y las
    // distancias entre ellos — así el turista ve qué tan lejos está cada uno.
    const q = (m: string) => encodeURIComponent(`${m}, Caldas, Colombia`)
    // Google Maps embed acepta ~9-10 paradas; si la ruta tiene más municipios se recorta.
    const rutaMapa = uniqueMunis.slice(0, 10)
    const mapsEmbedUrl =
      rutaMapa.length <= 1
        ? `https://www.google.com/maps?q=${q(rutaMapa[0] ?? 'Caldas, Colombia')}&z=9&output=embed`
        : `https://www.google.com/maps?saddr=${q(rutaMapa[0]!)}&daddr=${rutaMapa.slice(1).map(q).join('+to:')}&output=embed`

    const payload: PlanResponse = {
      days, usedInterests: intereses, note, intro, shareText, mapsAllUrl, mapsEmbedUrl, aiNarrative, impacto,
      ruta: ruta?.id ?? null,
      avisosSilver: avisos.size ? [...avisos] : undefined,
      avisoCatalogo,
    }
    return NextResponse.json(firmarPlan(payload, secret))
  } catch (e) {
    return NextResponse.json(
      { error: 'No pudimos consultar el catálogo en este momento.', detail: String(e) },
      { status: 502 },
    )
  }
}

/* ---------------------------------------------------- narrativa (IA + fallback)
 * Redacta una intro cálida y 1 frase por día, ANCLADA solo a las fichas reales
 * ya seleccionadas. Usa el SDK de Anthropic (carga dinámica) si hay API key; si
 * no hay key o si algo falla, cae a un resumen por reglas. El demo funciona igual
 * sin key. Muta `days[i].narrative`. */
async function narrate(
  days: PlanDay[],
  intereses: string[],
  compania: string | null,
  lang: 'es' | 'en',
  prefs: {
    ritmo: string | null
    esfuerzo: string | null
    alojamiento: string | null
    sabores: string | null
    transporte: string | null
    silver?: boolean
  } = { ritmo: null, esfuerzo: null, alojamiento: null, sabores: null, transporte: null },
): Promise<{ intro: string | null; aiNarrative: boolean }> {
  // Fallback por reglas (siempre disponible).
  const ruleFallback = (): { intro: string | null; aiNarrative: false } => {
    for (const d of days) {
      const titles = d.items.map((i) => i.title)
      d.narrative = titles.length
        ? lang === 'en'
          ? `In ${d.municipio}: ${titles.slice(0, 3).join(', ')}.`
          : `En ${d.municipio}: ${titles.slice(0, 3).join(', ')}.`
        : lang === 'en'
          ? `Free day to explore ${d.municipio}.`
          : `Día libre para explorar ${d.municipio}.`
    }
    const munis = [...new Set(days.map((d) => d.municipio))]
    const intro = prefs.silver
      ? lang === 'en'
        ? `A ${days.length}-day route through ${munis.join(', ')} for silver tourism: comfortable pace, listings rated “Easy” and real Caldas es Natural content.`
        : `Una ruta de ${days.length} días por ${munis.join(', ')} pensada para turismo silver: ritmo cómodo, fichas de dificultad “Fácil” y contenido real de Caldas es Natural.`
      : lang === 'en'
        ? `A ${days.length}-day route through ${munis.join(', ')} with real Caldas es Natural listings.`
        : `Una ruta de ${days.length} días por ${munis.join(', ')} con fichas reales de Caldas es Natural.`
    return { intro, aiNarrative: false }
  }

  const key = process.env.GROQ_API_KEY
  if (!key) return ruleFallback()

  try {
    const facts = days.map((d) => ({
      day: d.n,
      town: d.municipio,
      items: d.items.map((i) => ({ title: i.title, type: i.tipo })),
      typicalDish: d.plato?.plato ?? null,
      eat: (d.comer ?? []).map((i) => i.title),
    }))
    const langName = lang === 'en' ? 'English' : 'Spanish'
    const system =
      `You write warm, concise travel copy for a Caldas (Colombia) tourism demo. ` +
      `Write ONLY in ${langName}. Use EXCLUSIVELY the real listings given by the user; ` +
      `do NOT invent places, prices, hours or facts. If a day has no items, say it is a free/open day. ` +
      (prefs.silver
        ? `The traveler is a silver-tourism segment (older adults): keep the tone reassuring, ` +
          `mention comfort and pace where relevant, never suggest extreme effort, and NEVER claim that any place is accessible or adapted (no accessibility data exists). `
        : '') +
      `Return STRICT JSON ONLY (no markdown), shape: ` +
      `{"intro": string (<=2 sentences), "days": [{"day": number, "line": string (1 sentence)}]}.`
    const prefLine = [
      prefs.ritmo && `pace: ${prefs.ritmo}`,
      prefs.esfuerzo && `physical effort: ${prefs.esfuerzo}`,
      prefs.alojamiento && `lodging: ${prefs.alojamiento}`,
      prefs.sabores && `food focus: ${prefs.sabores}`,
      prefs.transporte && `transport: ${prefs.transporte}`,
      prefs.silver && 'traveler segment: silver tourism (older adults) — comfort, accessibility, gentle pace',
    ].filter(Boolean).join(', ')
    const user =
      `Traveler interests: ${intereses.join(', ') || 'general'}. Company: ${compania || 'unspecified'}.\n` +
      (prefLine ? `Preferences: ${prefLine}.\n` : '') +
      `Listings (use only these):\n${JSON.stringify(facts)}`

    const callGroq = async (model: string) => {
      const ctrl = new AbortController()
      const to = setTimeout(() => ctrl.abort(), 6000)
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            temperature: 0.4,
            max_tokens: 500,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user },
            ],
          }),
          signal: ctrl.signal,
        })
        if (!res.ok) return null
        return (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
      } catch {
        return null
      } finally {
        clearTimeout(to)
      }
    }

    // Modelo principal; respaldo a un modelo más ligero si el primero no responde.
    const data = (await callGroq('llama-3.3-70b-versatile')) ?? (await callGroq('llama-3.1-8b-instant'))
    const text = data?.choices?.[0]?.message?.content ?? ''
    if (!text) return ruleFallback()

    const jsonStr = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
    const parsed = JSON.parse(jsonStr) as { intro?: string; days?: Array<{ day: number; line: string }> }
    const byDay = new Map((parsed.days ?? []).map((x) => [x.day, x.line]))
    for (const d of days) {
      const line = byDay.get(d.n)
      if (line && typeof line === 'string') d.narrative = line
    }
    // Si el modelo no cubrió ningún día, considera fallo → reglas.
    if (days.every((d) => !d.narrative)) return ruleFallback()
    return { intro: parsed.intro ?? ruleFallback().intro, aiNarrative: true }
  } catch {
    return ruleFallback()
  }
}
