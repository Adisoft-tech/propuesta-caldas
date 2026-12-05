import { NextResponse } from 'next/server'
import { ipDe, limitar } from '@/lib/ratelimit'

export const runtime = 'nodejs'

/* ============================================================================
 * Ruta por carretera para el «Mapa del recorrido» (components/demo/MapaRecorrido)
 * ----------------------------------------------------------------------------
 * Recibe las paradas del día (solo coordenadas reales de las fichas) y devuelve la
 * distancia y el tiempo reales por carretera, tramo a tramo, más la línea para dibujar.
 * Fuente: el servidor público de OSRM (router.project-osrm.org), sin clave. Es un
 * servicio de uso moderado: por eso hay límite de tasa, caché en memoria y un único
 * viaje de ida y vuelta por día del plan. Si falla, responde ok:false y el cliente
 * cae a línea recta SIN inventar ningún tiempo.
 * Los tiempos son estimados (OSRM no conoce el tráfico ni el estado de la vía).
 * ==========================================================================*/

const OSRM = 'https://router.project-osrm.org/route/v1/driving'
const UA = 'RutaConfiable-Adisoft/1.0 (hello@adisoftco.com)'
const MAX_PUNTOS = 12
const MIN_PUNTOS = 2
const MAX_BYTES = 2_000
const TIMEOUT_MS = 8_000
const CACHE_MAX = 300
const CACHE_TTL_MS = 6 * 3_600_000
/** Mismo recuadro de Colombia que usa /api/plan para aceptar coordenadas de las fichas. */
const LAT = [-4.5, 13.5] as const
const LNG = [-82, -66] as const

type Ok = {
  ok: true
  fuente: 'osrm'
  distanciaM: number
  duracionS: number
  tramos: { distanciaM: number; duracionS: number }[]
  /** Línea de la ruta [lat, lng]. */
  linea: [number, number][]
}
type Falla = { ok: false; reason: 'limite' | 'entrada' | 'servicio' }

const json = (b: Ok | Falla, status = 200, headers?: HeadersInit) =>
  NextResponse.json(b, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

const cache = new Map<string, { v: Ok; exp: number }>()
const enVuelo = new Map<string, Promise<Ok | null>>()

type P = { lat: number; lng: number }

/** Valida estrictamente: arreglo de 2–12 objetos {lat,lng} numéricos dentro de Colombia, sin campos extra. */
function validar(body: unknown): P[] | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const keys = Object.keys(body)
  if (keys.length !== 1 || keys[0] !== 'puntos') return null
  const raw = (body as { puntos: unknown }).puntos
  if (!Array.isArray(raw) || raw.length < MIN_PUNTOS || raw.length > MAX_PUNTOS) return null
  const out: P[] = []
  for (const p of raw) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return null
    const k = Object.keys(p)
    if (k.length !== 2 || !k.includes('lat') || !k.includes('lng')) return null
    const { lat, lng } = p as { lat: unknown; lng: unknown }
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
    if (lat < LAT[0] || lat > LAT[1] || lng < LNG[0] || lng > LNG[1]) return null
    out.push({ lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 })
  }
  return out
}

async function consultarOsrm(pts: P[]): Promise<Ok | null> {
  const coords = pts.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';')
  const url = `${OSRM}/${coords}?overview=simplified&geometries=geojson&steps=false&alternatives=false`
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Accept: 'application/json' }, cache: 'no-store' })
    if (!r.ok) return null
    const j = (await r.json()) as {
      code?: string
      routes?: { distance?: number; duration?: number; legs?: { distance?: number; duration?: number }[]; geometry?: { coordinates?: unknown } }[]
    }
    const ruta = j.code === 'Ok' ? j.routes?.[0] : undefined
    if (!ruta || !Array.isArray(ruta.legs) || ruta.legs.length !== pts.length - 1) return null
    const tramos = ruta.legs.map((l) => ({ distanciaM: Number(l.distance), duracionS: Number(l.duration) }))
    if (tramos.some((x) => !Number.isFinite(x.distanciaM) || !Number.isFinite(x.duracionS) || x.distanciaM < 0 || x.duracionS < 0)) return null
    const cc = ruta.geometry?.coordinates
    if (!Array.isArray(cc) || cc.length < 2 || cc.length > 20_000) return null
    const linea: [number, number][] = []
    for (const c of cc) {
      if (!Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'number') return null
      linea.push([Math.round(c[1] * 1e5) / 1e5, Math.round(c[0] * 1e5) / 1e5])
    }
    return {
      ok: true,
      fuente: 'osrm',
      distanciaM: tramos.reduce((a, x) => a + x.distanciaM, 0),
      duracionS: tramos.reduce((a, x) => a + x.duracionS, 0),
      tramos,
      linea,
    }
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

export async function POST(req: Request) {
  const rl = await limitar('rutaIpMin', ipDe(req))
  if (!rl.ok) return json({ ok: false, reason: 'limite' }, 429, { 'Retry-After': String(rl.retryAfter) })

  if (Number(req.headers.get('content-length') || 0) > MAX_BYTES) return json({ ok: false, reason: 'entrada' }, 413)
  let body: unknown
  try {
    const raw = await req.text()
    if (raw.length > MAX_BYTES) return json({ ok: false, reason: 'entrada' }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ ok: false, reason: 'entrada' }, 400)
  }
  const pts = validar(body)
  if (!pts) return json({ ok: false, reason: 'entrada' }, 400)

  const key = pts.map((p) => `${p.lat},${p.lng}`).join('|')
  const ahora = Date.now()
  const hit = cache.get(key)
  if (hit && hit.exp > ahora) return json(hit.v)

  let promesa = enVuelo.get(key)
  if (!promesa) {
    promesa = consultarOsrm(pts).finally(() => enVuelo.delete(key))
    enVuelo.set(key, promesa)
  }
  const r = await promesa
  if (!r) return json({ ok: false, reason: 'servicio' }, 502)

  if (cache.size >= CACHE_MAX) {
    for (const [k, v] of cache) if (v.exp <= ahora) cache.delete(k)
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string)
  }
  cache.set(key, { v: r, exp: ahora + CACHE_TTL_MS })
  return json(r)
}
