/* ============================================================================
 * ÍNDICE DE REACTIVACIÓN — Caldas, sismo del 10 de agosto de 2026
 * ----------------------------------------------------------------------------
 * Motor del tablero de reactivación y de la priorización de itinerarios.
 *
 * FILOSOFÍA (sin datos inventados):
 *   - Lo REAL hoy: el directorio público "Es natural ayudar a Caldas"
 *     (lib/comercios-sismo.ts, 71 comercios al 2026-08-31) — nº de comercios
 *     afectados por municipio y sector, si conservan canal de venta, y una
 *     señal débil de "cierre declarado" leída del texto de cada ficha.
 *   - Lo PENDIENTE: censo de la Cámara de Comercio de Manizales por Caldas,
 *     ocupación de COTELCO Caldas, recaudo de las Secretarías de Hacienda,
 *     encuesta de la Secretaría de Turismo, y la demanda enrutada por la
 *     plataforma. Cada una entra por un CSV en `data/reactivacion/` (formato
 *     en el README de esa carpeta). Mientras no exista el archivo, el
 *     indicador se muestra como "pendiente" — nunca se rellena con supuestos.
 *
 * El índice compuesto se calcula SOLO con los indicadores disponibles y
 * reporta su `cobertura` (qué % del peso total está respaldado por un dato).
 *
 * Node-only (usa fs). Importar solo desde el servidor: API routes y Server
 * Components. Nunca desde un componente 'use client'.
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

/* --------------------------------------------------------------------- fuentes */
export type EstadoFuente = 'conectada' | 'pendiente'
export type Fuente = {
  id: string
  nombre: string
  entidad: string
  estado: EstadoFuente
  aporta: string[]
  formato: string
}

export const FUENTES: Fuente[] = [
  {
    id: 'directorio',
    nombre: 'Directorio "Es natural ayudar a Caldas"',
    entidad: 'esnaturalayudaracaldas.com',
    estado: 'conectada',
    aporta: ['Comercios afectados por municipio y sector', 'Canal de venta activo', 'Cierre declarado (señal de texto)'],
    formato: 'Lectura del directorio público — lib/comercios-sismo.ts (71 fichas al 2026-08-31).',
  },
  {
    id: 'camara',
    nombre: 'Censo de pérdidas post-sismo',
    entidad: 'Cámara de Comercio de Manizales por Caldas',
    estado: 'pendiente',
    aporta: ['Negocios afectados y reabiertos', 'Empleo formal (base vs. actual)', 'Pérdida estimada'],
    formato:
      'data/reactivacion/camara-comercio.csv · columnas: municipio, sector, negocios_afectados, negocios_reabiertos, empleos_base, empleos_actuales, perdida_estimada_cop, fecha_corte',
  },
  {
    id: 'cotelco',
    nombre: 'Ocupación hotelera',
    entidad: 'COTELCO Caldas',
    estado: 'pendiente',
    aporta: ['Ocupación hotelera del mes vs. base histórica'],
    formato: 'data/reactivacion/cotelco.csv · columnas: municipio, mes, ocupacion_pct, ocupacion_base_pct, fecha_corte',
  },
  {
    id: 'hacienda',
    nombre: 'Recaudo de Industria y Comercio (ICA)',
    entidad: 'Secretarías de Hacienda municipales',
    estado: 'pendiente',
    aporta: ['Recaudo ICA del periodo vs. base'],
    formato: 'data/reactivacion/hacienda.csv · columnas: municipio, periodo, recaudo_ica_cop, recaudo_base_cop, fecha_corte',
  },
  {
    id: 'turismo',
    nombre: 'Encuesta de reactivación del prestador',
    entidad: 'Secretaría de Turismo de Caldas',
    estado: 'pendiente',
    aporta: ['Estado operativo del prestador', 'Días de operación (base vs. actual)', 'Necesidad para reabrir'],
    formato:
      'data/reactivacion/turismo-encuesta.csv · columnas: negocio, municipio, sector, estado_operacion (cerrado|parcial|reabierto), dias_operacion, dias_base, necesidad, fecha',
  },
  {
    id: 'plataforma',
    nombre: 'Demanda turística enrutada por la plataforma',
    entidad: 'Adisoft · Caldas es Natural',
    estado: 'pendiente',
    aporta: ['Itinerarios generados', 'Planes compartidos', 'Clics a ficha del catálogo'],
    formato:
      'Eventos de /demo (pendiente de conectar el store de analítica). Entretanto: data/reactivacion/plataforma.csv · columnas: municipio, itinerarios, planes_compartidos, clics_ficha, periodo',
  },
]

/* --------------------------------------------------------- indicadores + pesos */
export type IndicadorId = 'reapertura' | 'empleo' | 'ocupacion' | 'recaudo' | 'demanda'
export const INDICADORES: { id: IndicadorId; label: string; peso: number; fuentes: string[] }[] = [
  { id: 'reapertura', label: 'Reapertura del comercio', peso: 0.4, fuentes: ['camara', 'turismo', 'directorio'] },
  { id: 'empleo', label: 'Empleo formal recuperado', peso: 0.2, fuentes: ['camara'] },
  { id: 'ocupacion', label: 'Ocupación hotelera', peso: 0.15, fuentes: ['cotelco'] },
  { id: 'recaudo', label: 'Recaudo de Industria y Comercio', peso: 0.15, fuentes: ['hacienda'] },
  { id: 'demanda', label: 'Demanda turística enrutada', peso: 0.1, fuentes: ['plataforma'] },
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

/** Modo demostración: con REACTIVACION_DEMO=1 el índice lee un set ILUSTRATIVO
 *  de `data/reactivacion/EJEMPLO/` para poder mostrar el tablero completo. Esas
 *  cifras NO son reales — el tablero lo advierte de forma prominente. */
export const ES_DEMO = process.env.REACTIVACION_DEMO === '1'

const csvCache = new Map<string, { at: number; rows: CsvRow[] }>()
const CSV_TTL = 60_000 // relee los CSV cada minuto (para el tablero "en vivo")
function loadCsv(file: string): CsvRow[] {
  const hit = csvCache.get(file)
  if (hit && Date.now() - hit.at < CSV_TTL) return hit.rows
  let rows: CsvRow[] = []
  const candidates = ES_DEMO ? [path.join(DATA_DIR, 'EJEMPLO', file), path.join(DATA_DIR, file)] : [path.join(DATA_DIR, file)]
  for (const p of candidates) {
    try {
      rows = parseCsv(fs.readFileSync(p, 'utf8'))
      if (rows.length) break
    } catch {
      /* siguiente candidato */
    }
  }
  csvCache.set(file, { at: Date.now(), rows })
  return rows
}

/** ¿La fuente tiene datos cargados hoy? (directorio siempre; el resto según su CSV). */
const FUENTE_ARCHIVO: Record<string, string> = {
  camara: 'camara-comercio.csv',
  cotelco: 'cotelco.csv',
  hacienda: 'hacienda.csv',
  turismo: 'turismo-encuesta.csv',
  plataforma: 'plataforma.csv',
}
export function fuenteConectada(id: string): boolean {
  if (id === 'directorio') return true
  const file = FUENTE_ARCHIVO[id]
  return file ? loadCsv(file).length > 0 : false
}
export function fuentesConectadas(): Fuente[] {
  return FUENTES.map((f) => ({ ...f, estado: fuenteConectada(f.id) ? 'conectada' : 'pendiente' }))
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

/* Empareja un valor de columna "municipio" del CSV con nuestro slug canónico. */
function matchSlug(municipioCsv: string): string | null {
  const s = slugify(municipioCsv)
  if (SUBREGION_DE[s]) return s
  const hit = MUNICIPIOS.find((m) => slugify(m.municipio) === s || m.slug === s)
  return hit ? hit.slug : null
}

/* ------------------------------------------------------ agregados por fuente */
type CamaraAgg = { afectados: number; reabiertos: number; empleosBase: number; empleosActuales: number; perdidaCop: number; corte: string }
function camaraDe(slug: string): CamaraAgg | null {
  const rows = loadCsv('camara-comercio.csv').filter((r) => matchSlug(r.municipio) === slug)
  if (!rows.length) return null
  const acc: CamaraAgg = { afectados: 0, reabiertos: 0, empleosBase: 0, empleosActuales: 0, perdidaCop: 0, corte: '' }
  for (const r of rows) {
    acc.afectados += num(r.negocios_afectados) ?? 0
    acc.reabiertos += num(r.negocios_reabiertos) ?? 0
    acc.empleosBase += num(r.empleos_base) ?? 0
    acc.empleosActuales += num(r.empleos_actuales) ?? 0
    acc.perdidaCop += num(r.perdida_estimada_cop) ?? 0
    if (r.fecha_corte && r.fecha_corte > acc.corte) acc.corte = r.fecha_corte
  }
  return acc
}

function cotelcoDe(slug: string): { ocupacion: number; base: number; mes: string } | null {
  const rows = loadCsv('cotelco.csv').filter((r) => matchSlug(r.municipio) === slug)
  if (!rows.length) return null
  const last = rows.sort((a, b) => (a.mes < b.mes ? -1 : 1)).at(-1)!
  const ocupacion = num(last.ocupacion_pct)
  const base = num(last.ocupacion_base_pct)
  if (ocupacion == null || base == null || base <= 0) return null
  return { ocupacion, base, mes: last.mes ?? '' }
}

function haciendaDe(slug: string): { recaudo: number; base: number; periodo: string } | null {
  const rows = loadCsv('hacienda.csv').filter((r) => matchSlug(r.municipio) === slug)
  if (!rows.length) return null
  const last = rows.sort((a, b) => (a.periodo < b.periodo ? -1 : 1)).at(-1)!
  const recaudo = num(last.recaudo_ica_cop)
  const base = num(last.recaudo_base_cop)
  if (recaudo == null || base == null || base <= 0) return null
  return { recaudo, base, periodo: last.periodo ?? '' }
}

type TurismoAgg = { total: number; reabiertos: number; parciales: number; cerrados: number; diasBase: number; diasActual: number }
function turismoDe(slug: string): TurismoAgg | null {
  const rows = loadCsv('turismo-encuesta.csv').filter((r) => matchSlug(r.municipio) === slug)
  if (!rows.length) return null
  const acc: TurismoAgg = { total: 0, reabiertos: 0, parciales: 0, cerrados: 0, diasBase: 0, diasActual: 0 }
  for (const r of rows) {
    acc.total++
    const e = (r.estado_operacion || '').toLowerCase()
    if (e.startsWith('reab')) acc.reabiertos++
    else if (e.startsWith('parc')) acc.parciales++
    else if (e.startsWith('cerr')) acc.cerrados++
    acc.diasBase += num(r.dias_base) ?? 0
    acc.diasActual += num(r.dias_operacion) ?? 0
  }
  return acc
}

function plataformaDe(slug: string): { itinerarios: number; compartidos: number; clics: number } | null {
  const rows = loadCsv('plataforma.csv').filter((r) => matchSlug(r.municipio) === slug)
  if (!rows.length) return null
  const acc = { itinerarios: 0, compartidos: 0, clics: 0 }
  for (const r of rows) {
    acc.itinerarios += num(r.itinerarios) ?? 0
    acc.compartidos += num(r.planes_compartidos) ?? 0
    acc.clics += num(r.clics_ficha) ?? 0
  }
  return acc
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
export type CalidadDato = 'verificado' | 'estimado' | 'preliminar' | 'pendiente'
export type SubIndicador = {
  id: IndicadorId
  label: string
  peso: number
  valor: number | null // 0–100
  calidad: CalidadDato
  fuente: string // etiqueta legible
  detalle: string | null
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n))

// Máximo de itinerarios entre municipios (para normalizar la demanda).
function maxItinerarios(): number {
  let mx = 0
  for (const m of MUNICIPIOS) mx = Math.max(mx, plataformaDe(m.slug)?.itinerarios ?? 0)
  return mx
}

function subIndicadores(slug: string): SubIndicador[] {
  const dir = directorioDe(slug)
  const cam = camaraDe(slug)
  const tur = turismoDe(slug)
  const cot = cotelcoDe(slug)
  const hac = haciendaDe(slug)
  const pla = plataformaDe(slug)

  const out: SubIndicador[] = []

  // 1) Reapertura — Cámara > encuesta de Turismo. El directorio NO alimenta este
  //    indicador: su señal de "cierre declarado" (texto libre) es demasiado débil
  //    para estimar un % de reapertura y daría una lectura falsamente optimista.
  //    Sin feed oficial, el indicador queda pendiente y el índice no se calcula.
  if (cam && cam.afectados > 0) {
    out.push({
      id: 'reapertura', label: 'Reapertura del comercio', peso: 0.4,
      valor: clamp((cam.reabiertos / cam.afectados) * 100), calidad: 'verificado',
      fuente: 'Cámara de Comercio de Manizales por Caldas',
      detalle: `${cam.reabiertos} de ${cam.afectados} negocios reabiertos${cam.corte ? ` · corte ${cam.corte}` : ''}`,
    })
  } else if (tur && tur.total > 0) {
    out.push({
      id: 'reapertura', label: 'Reapertura del comercio', peso: 0.4,
      valor: clamp(((tur.reabiertos + tur.parciales * 0.5) / tur.total) * 100), calidad: 'estimado',
      fuente: 'Encuesta · Secretaría de Turismo de Caldas',
      detalle: `${tur.reabiertos} reabiertos, ${tur.parciales} parciales de ${tur.total} prestadores`,
    })
  } else {
    out.push({
      id: 'reapertura', label: 'Reapertura del comercio', peso: 0.4, valor: null, calidad: 'pendiente',
      fuente: 'Cámara de Comercio / Secretaría de Turismo',
      detalle: dir.afectados > 0
        ? `Directorio: ${dir.afectados} comercios afectados, ${dir.conCanal} con canal de venta activo, ${dir.cerradosDeclarados} declaran cierre`
        : null,
    })
  }

  // 2) Empleo — solo Cámara.
  out.push(
    cam && cam.empleosBase > 0
      ? {
          id: 'empleo', label: 'Empleo formal recuperado', peso: 0.2,
          valor: clamp((cam.empleosActuales / cam.empleosBase) * 100), calidad: 'verificado',
          fuente: 'Cámara de Comercio de Manizales por Caldas',
          detalle: `${cam.empleosActuales.toLocaleString('es-CO')} de ${cam.empleosBase.toLocaleString('es-CO')} empleos`,
        }
      : { id: 'empleo', label: 'Empleo formal recuperado', peso: 0.2, valor: null, calidad: 'pendiente', fuente: 'Cámara de Comercio de Manizales por Caldas', detalle: null },
  )

  // 3) Ocupación — COTELCO.
  out.push(
    cot
      ? {
          id: 'ocupacion', label: 'Ocupación hotelera', peso: 0.15,
          valor: clamp((cot.ocupacion / cot.base) * 100), calidad: 'verificado',
          fuente: 'COTELCO Caldas',
          detalle: `${cot.ocupacion}% este mes vs. ${cot.base}% base${cot.mes ? ` · ${cot.mes}` : ''}`,
        }
      : { id: 'ocupacion', label: 'Ocupación hotelera', peso: 0.15, valor: null, calidad: 'pendiente', fuente: 'COTELCO Caldas', detalle: null },
  )

  // 4) Recaudo — Hacienda.
  out.push(
    hac
      ? {
          id: 'recaudo', label: 'Recaudo de Industria y Comercio', peso: 0.15,
          valor: clamp((hac.recaudo / hac.base) * 100), calidad: 'verificado',
          fuente: 'Secretaría de Hacienda municipal',
          detalle: `Recaudo ICA al ${hac.recaudo / hac.base < 1 ? Math.round((hac.recaudo / hac.base) * 100) : 100}% de la base${hac.periodo ? ` · ${hac.periodo}` : ''}`,
        }
      : { id: 'recaudo', label: 'Recaudo de Industria y Comercio', peso: 0.15, valor: null, calidad: 'pendiente', fuente: 'Secretaría de Hacienda municipal', detalle: null },
  )

  // 5) Demanda — plataforma (normalizada contra el municipio más buscado).
  const mx = maxItinerarios()
  out.push(
    pla && mx > 0
      ? {
          id: 'demanda', label: 'Demanda turística enrutada', peso: 0.1,
          valor: clamp((pla.itinerarios / mx) * 100), calidad: 'verificado',
          fuente: 'Caldas es Natural · /demo',
          detalle: `${pla.itinerarios} itinerarios, ${pla.compartidos} planes compartidos`,
        }
      : { id: 'demanda', label: 'Demanda turística enrutada', peso: 0.1, valor: null, calidad: 'pendiente', fuente: 'Caldas es Natural · /demo', detalle: null },
  )

  return out
}

/* --------------------------------------------------------------- índice + nivel */
export type NivelReactivacion = 'sin-datos' | 'critico' | 'en-proceso' | 'avanzado'
export type ReactivacionMunicipio = {
  slug: string
  municipio: string
  subregion: string
  directorio: FotoDirectorio
  sub: SubIndicador[]
  indice: number | null // 0–100
  cobertura: number // 0–1 — % del peso respaldado por datos
  nivel: NivelReactivacion
  /** Prioridad para enrutar visitantes (0–100). Solo datos REALES del directorio. */
  prioridad: number
  actualizado: string
}

function nivelDe(indice: number | null, cobertura: number): NivelReactivacion {
  if (indice == null || cobertura < 0.2) return 'sin-datos'
  if (indice < 35) return 'critico'
  if (indice <= 65) return 'en-proceso'
  return 'avanzado'
}

// Prioridad de enrutamiento: dónde más ayuda haría llevar visitantes.
// Solo datos reales (directorio): densidad de comercios afectados + cierres
// declarados; si hay índice, se penaliza a los municipios ya avanzados.
function maxAfectados(): number {
  let mx = 0
  for (const m of MUNICIPIOS) mx = Math.max(mx, directorioDe(m.slug).afectados)
  return mx || 1
}
function prioridadDe(slug: string, indice: number | null): number {
  const dir = directorioDe(slug)
  if (dir.afectados === 0) return 0
  const densidad = (dir.afectados / maxAfectados()) * 70
  const cierres = dir.afectados > 0 ? (dir.cerradosDeclarados / dir.afectados) * 20 : 0
  const rezago = indice == null ? 10 : ((100 - indice) / 100) * 10
  return Math.round(clamp(densidad + cierres + rezago))
}

export function reactivacionDe(slug: string): ReactivacionMunicipio {
  const base = MUNICIPIOS.find((m) => m.slug === slug)
  const municipio = base?.municipio ?? NOMBRE_DE[slug] ?? slug
  const subregion = base?.subregion ?? SUBREGION_DE[slug] ?? ''
  const directorio = directorioDe(slug)
  const sub = subIndicadores(slug)

  let wSum = 0
  let vSum = 0
  for (const s of sub) {
    if (s.valor != null) {
      wSum += s.peso
      vSum += s.valor * s.peso
    }
  }
  const indice = wSum > 0 ? Math.round(vSum / wSum) : null
  const cobertura = Math.round(wSum * 100) / 100
  const prioridad = prioridadDe(slug, indice)

  return {
    slug, municipio, subregion, directorio, sub, indice, cobertura,
    nivel: nivelDe(indice, cobertura),
    prioridad,
    actualizado: new Date().toISOString().slice(0, 10),
  }
}

/** Todos los municipios, ordenados por prioridad de enrutamiento (desc). */
export function reactivacionTodos(): ReactivacionMunicipio[] {
  return MUNICIPIOS.map((m) => reactivacionDe(m.slug)).sort((a, b) => b.prioridad - a.prioridad)
}

/** Municipios afectados (con comercios en el directorio), por prioridad. */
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
  cobertura: number
  porSubregion: { subregion: string; municipios: number; afectados: number; indice: number | null }[]
}

export function resumenReactivacion(): ResumenReactivacion {
  const all = MUNICIPIOS.map((m) => reactivacionDe(m.slug))
  const sectores: Record<string, number> = {}
  for (const c of COMERCIOS_SISMO) sectores[c.categoria] = (sectores[c.categoria] ?? 0) + 1

  const conIndice = all.filter((r) => r.indice != null)
  const indicePromedio = conIndice.length ? Math.round(conIndice.reduce((a, r) => a + (r.indice ?? 0), 0) / conIndice.length) : null
  const cobertura = Math.round((all.reduce((a, r) => a + r.cobertura, 0) / all.length) * 100) / 100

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
    fuentesConectadas: FUENTES.filter((f) => fuenteConectada(f.id)).length,
    fuentesTotal: FUENTES.length,
    indicePromedio,
    cobertura,
    porSubregion: [...bySub.entries()].map(([subregion, e]) => ({
      subregion,
      municipios: e.municipios,
      afectados: e.afectados,
      indice: e.indices.length ? Math.round(e.indices.reduce((a, b) => a + b, 0) / e.indices.length) : null,
    })),
  }
}

export const NIVEL_LABEL: Record<NivelReactivacion, string> = {
  'sin-datos': 'Sin datos suficientes',
  critico: 'Crítico',
  'en-proceso': 'En proceso',
  avanzado: 'Avanzado',
}
