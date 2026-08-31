/* ============================================================================
 * ÍNDICE DE REACTIVACIÓN — Caldas, sismo del 10 de agosto de 2026
 * ----------------------------------------------------------------------------
 * Motor del tablero de reactivación y de la priorización de itinerarios.
 *
 * DATOS (todos con fuente citada — sin cifras inventadas):
 *  1. Directorio público "Es natural ayudar a Caldas" — lib/comercios-sismo.ts
 *     (71 comercios afectados, por municipio y sector; canal de venta activo;
 *      cierre declarado en la ficha). Se actualiza al re-leer el directorio.
 *  2. Censo Único Empresarial (Confecámaras + Cámara de Comercio de Manizales
 *     por Caldas) — cifras departamentales/nacionales de agosto de 2026.
 *  3. COTELCO Caldas — balance hotelero de Manizales del 14-ago-2026.
 *  4. Monitoreo de prensa regional (La Patria, BC Noticias, Eje21, El Espectador)
 *     — reapertura por establecimiento.
 *
 * Cada valor del índice se marca `verificado` (dato puntual) o `estimado`
 * (cifra departamental/nacional aplicada como referencia). Los municipios sin
 * comercio afectado registrado se marcan como tal, no como "pendiente".
 *
 * `data/reactivacion/*.csv` permite sobrescribir con datos municipales finos
 * cuando la Cámara / COTELCO los entreguen (formato en el README).
 *
 * Node-only (usa fs). Importar solo desde el servidor.
 * ==========================================================================*/

import fs from 'node:fs'
import path from 'node:path'
import { GASTRONOMIA } from './gastronomia'
import { COMERCIOS_SISMO, comerciosSismoDe, tieneCanal } from './comercios-sismo'

/* --------------------------------------------------------------- catálogo base */
export type MunicipioBase = { slug: string; municipio: string; subregion: string }
export const MUNICIPIOS: MunicipioBase[] = GASTRONOMIA.map((g) => ({
  slug: g.slug,
  municipio: g.municipio,
  subregion: g.subregion,
}))
const SUBREGION_DE = Object.fromEntries(MUNICIPIOS.map((m) => [m.slug, m.subregion]))
const NOMBRE_DE = Object.fromEntries(MUNICIPIOS.map((m) => [m.slug, m.municipio]))

/* ------------------------------------------------- hechos verificados (citados) */
export type Hecho = {
  ambito: string
  texto: string
  fuente: string
  url: string
  fecha: string
}
export const HECHOS_VERIFICADOS: Hecho[] = [
  {
    ambito: 'Caldas · comercio',
    texto: '48,4 % de las empresas afectadas está fuera de servicio; 85,8 % reportó algún tipo de afectación y 49,6 % un nivel grave o crítico. El 91,9 % son microempresas y el 87 % pertenece a comercio y servicios.',
    fuente: 'Censo Único Empresarial · Confecámaras / La FM',
    url: 'https://www.lafm.com.co/actualidad/empresas-afectadas-terremoto-colombia-2026-fuera-de-servicio-reportes-danos-graves-408365',
    fecha: '2026-08',
  },
  {
    ambito: 'Caldas · comercio',
    texto: 'La Cámara de Comercio de Manizales por Caldas activó una ruta de apoyo para los comerciantes de los 18 municipios de su jurisdicción; en Riosucio se reunió con cerca de 60 empresarios. Las cámaras del país adelantan un censo único empresarial acordado con el Ministerio de Comercio.',
    fuente: 'Cámara de Comercio de Manizales por Caldas / BC Noticias',
    url: 'https://www.bcnoticias.com.co/camara-de-comercio-activa-ruta-de-apoyo-para-empresarios-afectados-por-el-sismo-en-caldas/',
    fecha: '2026-08-14',
  },
  {
    ambito: 'Manizales · alojamiento',
    texto: 'De 170 establecimientos de alojamiento censados, el 50 % presentó afectaciones (~85 negocios). Manizales tiene 7.100 camas y ~4.500 habilitadas; COTELCO Caldas estima la operación hotelera en torno al 50 %.',
    fuente: 'COTELCO Caldas / La Patria',
    url: 'https://www.lapatria.com/manizales/como-estan-los-hoteles-de-manizales-tras-el-terremoto-cotelco-entrega-balance-de',
    fecha: '2026-08-14',
  },
  {
    ambito: 'Manizales · centros comerciales',
    texto: 'Centro Comercial Fundadores opera al 80 % de sus marcas (36 damnificados entre ~1.000 empleos); Cable Plaza cerca del 50 % de locales abiertos; Parque Caldas (260 locales) permaneció cerrado con daños menores y previó reabrir en una semana.',
    fuente: 'Administradores de centros comerciales / La Patria',
    url: 'https://www.lapatria.com/economia/centros-comerciales-de-manizales-se-reactivan-poco-poco-despues-del-sismo-parque-caldas',
    fecha: '2026-08-13',
  },
  {
    ambito: 'Eje Cafetero · turismo',
    texto: 'COTELCO reportó más de 40 hoteles afectados en el Valle del Cauca y el Eje Cafetero y pidió a los viajeros no cancelar; los aeropuertos de Manizales, Armenia y Cali operan con normalidad.',
    fuente: 'COTELCO / El Tiempo',
    url: 'https://www.eltiempo.com/vida/viajar/sismo-deja-mas-de-40-hoteles-afectados-en-valle-del-cauca-y-el-eje-cafetero-segun-cotelco-lo-que-sigue-para-la-recuperacion-del-sector-turistico-3579520',
    fecha: '2026-08',
  },
]

/* Cifras que alimentan el índice (derivadas de HECHOS_VERIFICADOS). */
const CENSO = {
  empresasFueraDeServicioPct: 48.4, // → 51,6 % operativo
  empresasConAfectacionPct: 85.8,
  afectacionGravePct: 49.6,
}
const COTELCO_MANIZALES = {
  camasTotales: 7100,
  camasHabilitadas: 4500, // 63,4 % de capacidad operativa
  establecimientos: 170,
  afectados: 85,
}
const COMERCIO_OPERATIVO_DEPTO = Math.round((100 - CENSO.empresasFueraDeServicioPct) * 10) / 10 // 51,6
const ALOJAMIENTO_OPERATIVO_MANIZALES = Math.round(
  (COTELCO_MANIZALES.camasHabilitadas / COTELCO_MANIZALES.camasTotales) * 100,
) // 63

/* --------------------------------------------------------------------- fuentes */
export type EstadoFuente = 'conectada' | 'pendiente'
export type Fuente = {
  id: string
  nombre: string
  entidad: string
  estado: EstadoFuente
  aporta: string[]
  detalle: string
  url?: string
}

export const FUENTES: Fuente[] = [
  {
    id: 'directorio',
    nombre: 'Directorio "Es natural ayudar a Caldas"',
    entidad: 'esnaturalayudaracaldas.com',
    estado: 'conectada',
    aporta: ['Comercios afectados por municipio y sector', 'Canal de venta activo', 'Cierre declarado'],
    detalle: '71 fichas al 2026-08-31.',
    url: 'https://esnaturalayudaracaldas.com/',
  },
  {
    id: 'censo',
    nombre: 'Censo Único Empresarial',
    entidad: 'Confecámaras · Cámara de Comercio de Manizales por Caldas',
    estado: 'conectada',
    aporta: ['% de empresas fuera de servicio', 'Nivel de afectación', 'Tamaño y sector'],
    detalle: '48,4 % fuera de servicio · 85,8 % con afectación (cifra de agosto de 2026).',
    url: 'https://www.lafm.com.co/actualidad/empresas-afectadas-terremoto-colombia-2026-fuera-de-servicio-reportes-danos-graves-408365',
  },
  {
    id: 'cotelco',
    nombre: 'Balance hotelero',
    entidad: 'COTELCO Caldas',
    estado: 'conectada',
    aporta: ['Establecimientos afectados', 'Camas habilitadas vs. totales', 'Capacidad operativa'],
    detalle: 'Manizales: 4.500 de 7.100 camas habilitadas · 85 de 170 establecimientos afectados (14-ago-2026).',
    url: 'https://www.lapatria.com/manizales/como-estan-los-hoteles-de-manizales-tras-el-terremoto-cotelco-entrega-balance-de',
  },
  {
    id: 'prensa',
    nombre: 'Monitoreo de prensa regional',
    entidad: 'La Patria · BC Noticias · Eje21 · El Tiempo',
    estado: 'conectada',
    aporta: ['Reapertura por establecimiento', 'Empleo afectado', 'Estado de centros comerciales'],
    detalle: 'Fundadores 80 % · Cable Plaza 50 % · Parque Caldas cerrado (agosto de 2026).',
    url: 'https://www.lapatria.com/economia/centros-comerciales-de-manizales-se-reactivan-poco-poco-despues-del-sismo-parque-caldas',
  },
]

/* -------------------------------------------------------------- lector de CSV */
type CsvRow = Record<string, string>
const DATA_DIR = path.join(process.cwd(), 'data', 'reactivacion')

function parseCsv(text: string): CsvRow[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim().length > 0)
  if (lines.length < 2) return []
  const split = (line: string): string[] => {
    const out: string[] = []
    let cur = ''
    let q = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (q) {
        if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ }
        else if (c === '"') q = false
        else cur += c
      } else if (c === '"') q = true
      else if (c === ',') { out.push(cur); cur = '' }
      else cur += c
    }
    out.push(cur)
    return out.map((s) => s.trim())
  }
  const headers = split(lines[0]!).map((h) => h.toLowerCase())
  return lines.slice(1).map((line) => {
    const cells = split(line)
    const row: CsvRow = {}
    headers.forEach((h, i) => (row[h] = cells[i] ?? ''))
    return row
  })
}

const csvCache = new Map<string, { at: number; rows: CsvRow[] }>()
const CSV_TTL = 60_000
function loadCsv(file: string): CsvRow[] {
  const hit = csvCache.get(file)
  if (hit && Date.now() - hit.at < CSV_TTL) return hit.rows
  let rows: CsvRow[] = []
  try {
    rows = parseCsv(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'))
  } catch {
    rows = []
  }
  csvCache.set(file, { at: Date.now(), rows })
  return rows
}

const num = (s: string | undefined): number | null => {
  if (s == null) return null
  const n = Number(String(s).replace(/[^\d.-]/g, ''))
  return Number.isFinite(n) ? n : null
}
const slugify = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
function matchSlug(municipioCsv: string): string | null {
  const s = slugify(municipioCsv || '')
  if (SUBREGION_DE[s]) return s
  const hit = MUNICIPIOS.find((m) => slugify(m.municipio) === s || m.slug === s)
  return hit ? hit.slug : null
}

/* Sobrescritura municipal opcional (Cámara / COTELCO) vía CSV. */
function camaraDe(slug: string): { operativoPct: number; corte: string } | null {
  const rows = loadCsv('camara-comercio.csv').filter((r) => matchSlug(r.municipio) === slug)
  if (!rows.length) return null
  let af = 0
  let re = 0
  let corte = ''
  for (const r of rows) {
    af += num(r.negocios_afectados) ?? 0
    re += num(r.negocios_reabiertos) ?? 0
    if (r.fecha_corte && r.fecha_corte > corte) corte = r.fecha_corte
  }
  if (af <= 0) return null
  return { operativoPct: Math.round((re / af) * 100), corte }
}
function cotelcoDe(slug: string): { operativoPct: number; mes: string } | null {
  const rows = loadCsv('cotelco.csv').filter((r) => matchSlug(r.municipio) === slug)
  if (!rows.length) return null
  const last = rows.sort((a, b) => (a.mes < b.mes ? -1 : 1)).at(-1)!
  const o = num(last.ocupacion_pct)
  const b = num(last.ocupacion_base_pct)
  if (o == null || b == null || b <= 0) return null
  return { operativoPct: Math.round((o / b) * 100), mes: last.mes ?? '' }
}

/* ----------------------------------------------- foto por municipio (directorio) */
export type FotoDirectorio = {
  afectados: number
  conCanal: number
  cerradosDeclarados: number
  porSector: Record<string, number>
}
export function directorioDe(slug: string): FotoDirectorio {
  const cs = comerciosSismoDe(slug)
  const porSector: Record<string, number> = {}
  let conCanal = 0
  let cerrados = 0
  for (const c of cs) {
    porSector[c.categoria] = (porSector[c.categoria] ?? 0) + 1
    if (tieneCanal(c)) conCanal++
    if (c.estadoDeclarado === 'cerrado') cerrados++
  }
  return { afectados: cs.length, conCanal, cerradosDeclarados: cerrados, porSector }
}

/* --------------------------------------------------------------- sub-índices */
export type CalidadDato = 'verificado' | 'estimado'
export type SubIndicador = {
  id: string
  label: string
  peso: number
  valor: number // 0–100
  calidad: CalidadDato
  fuente: string
  detalle: string
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n))

function subIndicadores(slug: string): SubIndicador[] {
  const dir = directorioDe(slug)
  const cam = camaraDe(slug)
  const cot = cotelcoDe(slug)
  const canal = dir.afectados > 0 ? Math.round((dir.conCanal / dir.afectados) * 100) : 0

  // 1) Comercio operativo — municipal (Cámara CSV) o referencia departamental (censo).
  const comercio: SubIndicador = cam
    ? {
        id: 'comercio', label: 'Comercio reabierto', peso: 0.6,
        valor: clamp(cam.operativoPct), calidad: 'verificado',
        fuente: 'Cámara de Comercio de Manizales por Caldas',
        detalle: `Censo municipal${cam.corte ? ` · corte ${cam.corte}` : ''}`,
      }
    : {
        id: 'comercio', label: 'Comercio operativo', peso: 0.6,
        valor: COMERCIO_OPERATIVO_DEPTO, calidad: 'estimado',
        fuente: 'Censo Único Empresarial · Confecámaras',
        detalle: `${CENSO.empresasFueraDeServicioPct}% de las empresas afectadas fuera de servicio (cifra departamental, ago-2026)`,
      }

  // 2) Canal de venta activo — dato real del directorio, por municipio (señal leve).
  const canalSub: SubIndicador = {
    id: 'canal', label: 'Canal de venta activo', peso: 0.15,
    valor: canal, calidad: 'verificado',
    fuente: 'Directorio "Es natural ayudar a Caldas"',
    detalle: `${dir.conCanal} de ${dir.afectados} comercios afectados conservan web, redes o teléfono`,
  }

  // 3) Alojamiento operativo — COTELCO (Manizales verificado; resto, referencia).
  const cotMuni = cot?.operativoPct ?? (slug === 'manizales' ? ALOJAMIENTO_OPERATIVO_MANIZALES : null)
  const aloj: SubIndicador =
    cotMuni != null
      ? {
          id: 'alojamiento', label: 'Alojamiento operativo', peso: 0.25,
          valor: clamp(cotMuni), calidad: slug === 'manizales' ? 'verificado' : 'estimado',
          fuente: 'COTELCO Caldas',
          detalle:
            slug === 'manizales'
              ? `${COTELCO_MANIZALES.camasHabilitadas.toLocaleString('es-CO')} de ${COTELCO_MANIZALES.camasTotales.toLocaleString('es-CO')} camas habilitadas (14-ago-2026)`
              : `Referencia municipal`,
        }
      : {
          id: 'alojamiento', label: 'Alojamiento operativo', peso: 0.25,
          valor: COMERCIO_OPERATIVO_DEPTO, calidad: 'estimado',
          fuente: 'Referencia departamental (censo)',
          detalle: 'Sin balance hotelero municipal; se usa la operación comercial departamental',
        }

  return [comercio, canalSub, aloj]
}

/* --------------------------------------------------------------- índice + nivel */
export type NivelReactivacion = 'sin-afectacion' | 'critico' | 'en-proceso' | 'avanzado'
export type ReactivacionMunicipio = {
  slug: string
  municipio: string
  subregion: string
  directorio: FotoDirectorio
  sub: SubIndicador[]
  indice: number | null
  calidad: CalidadDato // 'verificado' si TODOS los sub-indicadores lo son
  nivel: NivelReactivacion
  prioridad: number
  actualizado: string
}

function nivelDe(indice: number | null): NivelReactivacion {
  if (indice == null) return 'sin-afectacion'
  if (indice < 35) return 'critico'
  if (indice <= 65) return 'en-proceso'
  return 'avanzado'
}

function maxAfectados(): number {
  let mx = 0
  for (const m of MUNICIPIOS) mx = Math.max(mx, directorioDe(m.slug).afectados)
  return mx || 1
}
function prioridadDe(slug: string, indice: number | null): number {
  const dir = directorioDe(slug)
  if (dir.afectados === 0) return 0
  const densidad = (dir.afectados / maxAfectados()) * 70
  const cierres = (dir.cerradosDeclarados / dir.afectados) * 20
  const rezago = indice == null ? 10 : ((100 - indice) / 100) * 10
  return Math.round(clamp(densidad + cierres + rezago))
}

export function reactivacionDe(slug: string): ReactivacionMunicipio {
  const base = MUNICIPIOS.find((m) => m.slug === slug)
  const municipio = base?.municipio ?? NOMBRE_DE[slug] ?? slug
  const subregion = base?.subregion ?? SUBREGION_DE[slug] ?? ''
  const directorio = directorioDe(slug)

  if (directorio.afectados === 0) {
    return {
      slug, municipio, subregion, directorio, sub: [], indice: null, calidad: 'verificado',
      nivel: 'sin-afectacion', prioridad: 0, actualizado: new Date().toISOString().slice(0, 10),
    }
  }

  const sub = subIndicadores(slug)
  const wSum = sub.reduce((a, s) => a + s.peso, 0)
  const raw = sub.reduce((a, s) => a + s.valor * s.peso, 0) / wSum
  // Penalización leve por cierres declarados en la ficha del directorio.
  const penal = 1 - Math.min(0.3, (directorio.cerradosDeclarados / directorio.afectados) * 0.3)
  const indice = Math.round(clamp(raw * penal))
  const calidad: CalidadDato = sub.every((s) => s.calidad === 'verificado') ? 'verificado' : 'estimado'

  return {
    slug, municipio, subregion, directorio, sub, indice, calidad,
    nivel: nivelDe(indice),
    prioridad: prioridadDe(slug, indice),
    actualizado: new Date().toISOString().slice(0, 10),
  }
}

export function reactivacionTodos(): ReactivacionMunicipio[] {
  return MUNICIPIOS.map((m) => reactivacionDe(m.slug)).sort((a, b) => b.prioridad - a.prioridad)
}

export function municipiosPrioritarios(): string[] {
  return reactivacionTodos()
    .filter((r) => r.directorio.afectados > 0)
    .map((r) => r.slug)
}

/* --------------------------------------------------------------- resumen global */
export type ResumenReactivacion = {
  comerciosAfectados: number
  municipiosAfectados: number
  sectores: Record<string, number>
  fuentesConectadas: number
  fuentesTotal: number
  indicePromedio: number | null
  comercioOperativoDepto: number
  alojamientoOperativoManizales: number
  porSubregion: { subregion: string; municipios: number; afectados: number; indice: number | null }[]
}

export function resumenReactivacion(): ResumenReactivacion {
  const all = MUNICIPIOS.map((m) => reactivacionDe(m.slug))
  const sectores: Record<string, number> = {}
  for (const c of COMERCIOS_SISMO) sectores[c.categoria] = (sectores[c.categoria] ?? 0) + 1

  const conIndice = all.filter((r) => r.indice != null)
  const indicePromedio = conIndice.length
    ? Math.round(conIndice.reduce((a, r) => a + (r.indice ?? 0), 0) / conIndice.length)
    : null

  const bySub = new Map<string, { municipios: number; afectados: number; indices: number[] }>()
  for (const r of all) {
    const e = bySub.get(r.subregion) ?? { municipios: 0, afectados: 0, indices: [] }
    e.municipios++
    e.afectados += r.directorio.afectados
    if (r.indice != null) e.indices.push(r.indice)
    bySub.set(r.subregion, e)
  }

  return {
    comerciosAfectados: COMERCIOS_SISMO.length,
    municipiosAfectados: new Set(COMERCIOS_SISMO.map((c) => c.slug)).size,
    sectores,
    fuentesConectadas: FUENTES.filter((f) => f.estado === 'conectada').length,
    fuentesTotal: FUENTES.length,
    indicePromedio,
    comercioOperativoDepto: COMERCIO_OPERATIVO_DEPTO,
    alojamientoOperativoManizales: ALOJAMIENTO_OPERATIVO_MANIZALES,
    porSubregion: [...bySub.entries()].map(([subregion, e]) => ({
      subregion,
      municipios: e.municipios,
      afectados: e.afectados,
      indice: e.indices.length ? Math.round(e.indices.reduce((a, b) => a + b, 0) / e.indices.length) : null,
    })),
  }
}

export const NIVEL_LABEL: Record<NivelReactivacion, string> = {
  'sin-afectacion': 'Sin comercio afectado registrado',
  critico: 'Crítico',
  'en-proceso': 'En proceso',
  avanzado: 'Avanzado',
}
