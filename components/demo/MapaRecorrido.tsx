'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { ArrowRight } from 'lucide-react'
import type { PlanDay, PlanItem } from '@/lib/plan'
import { haversineKm } from '@/lib/silver'
import { CATEGORIAS, ORDEN_LEYENDA, TEXTOS, categoriaDe, type CatId, type Lang } from './mapaTextos'
import type { MapaApi, PuntoMapa } from './MapaLeaflet'

/* ============================================================================
 * «Mapa del recorrido» (diseño: MapaWeb / MapaCEN)
 * ----------------------------------------------------------------------------
 * Regla dura «sin datos inventados»:
 *  - Un pin sale solo de PlanItem.lat/lng. Sin coordenadas no hay pin: la parada se
 *    lista igual y dice que no tiene punto en el mapa.
 *  - Distancia y tiempo salen de la ruta por carretera realmente calculada (/api/ruta,
 *    OSRM) y se rotulan estimados. Si el cálculo falla, solo se muestra la distancia
 *    en línea recta, rotulada así, y NINGÚN tiempo.
 *  - La lista de paradas es el camino principal y la alternativa textual del mapa.
 * ==========================================================================*/

const MapaLeaflet = dynamic(() => import('./MapaLeaflet'), {
  ssr: false,
  loading: () => <CargandoMapa />,
})

function CargandoMapa() {
  return <div aria-hidden="true" className="absolute inset-0 bg-cen-linea" />
}

type Rol = 'dormir' | 'actividad' | 'comer'
type Parada = { key: string; it: PlanItem; cat: CatId; rol: Rol; lat: number | null; lng: number | null; num: number | null }

const conPunto = (it: PlanItem) => typeof it.lat === 'number' && typeof it.lng === 'number'

/** Paradas del día en orden: alojamiento con coordenadas (punto de partida), actividades, y un
 *  restaurante sugerido hacia la mitad (el del catálogo con coordenadas, si lo hay). */
function paradasDe(day: PlanDay): Parada[] {
  const mk = (it: PlanItem, rol: Rol, key: string): Parada => ({
    key, it, rol, cat: categoriaDe(it), lat: conPunto(it) ? it.lat : null, lng: conPunto(it) ? it.lng : null, num: null,
  })
  const lista: Parada[] = []
  const cama = (day.dormir ?? []).find(conPunto)
  if (cama) lista.push(mk(cama, 'dormir', `d-${cama.link || cama.title}`))
  const acts = day.items.map((it, k) => mk(it, 'actividad', `a-${k}-${it.link || it.title}`))
  const comida = (day.comer ?? []).find(conPunto) ?? (day.comer ?? [])[0]
  const rest = comida ? mk(comida, 'comer', `c-${comida.link || comida.title}`) : null
  const corte = rest ? Math.ceil(acts.length / 2) : acts.length
  lista.push(...acts.slice(0, corte))
  if (rest) lista.push(rest)
  lista.push(...acts.slice(corte))
  let n = 0
  for (const p of lista) if (p.lat !== null) p.num = ++n
  return lista
}

type RutaOk = { distanciaM: number; duracionS: number; tramos: { distanciaM: number; duracionS: number }[]; linea: [number, number][] }
/** Rutas ya calculadas (por clave de puntos). Sobrevive a cambiar de día y a remontar el componente. */
const RUTAS = new Map<string, RutaOk>()

function fmtKm(m: number, lang: Lang): string {
  const km = m / 1000
  const f = new Intl.NumberFormat(lang === 'es' ? 'es-CO' : 'en-US', { maximumFractionDigits: km < 10 ? 1 : 0 })
  return `${f.format(km < 0.1 ? 0.1 : km)} km`
}
function fmtDur(s: number): string {
  const min = Math.max(1, Math.round(s / 60))
  const h = Math.floor(min / 60)
  const r = min % 60
  return h > 0 ? (r > 0 ? `${h} h ${r} min` : `${h} h`) : `${min} min`
}

function urlGoogleMaps(pts: { lat: number; lng: number }[]): string | null {
  const q = (p: { lat: number; lng: number }) => `${p.lat},${p.lng}`
  if (pts.length === 0) return null
  if (pts.length === 1) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q(pts[0]!))}`
  const medio = pts.slice(1, -1).slice(0, 9)
  const base = `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${q(pts[0]!)}&destination=${q(pts[pts.length - 1]!)}`
  return medio.length ? `${base}&waypoints=${medio.map((p) => encodeURIComponent(q(p))).join('%7C')}` : base
}

function Icono({ cat, size = 24, sw = 2.2 }: { cat: CatId; size?: number; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={CATEGORIAS[cat].d} fill="none" stroke="#fff" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function MapaRecorrido({
  days,
  lang,
  initialDay = 0,
  onVerPlan,
  mapsAllUrl,
}: {
  days: PlanDay[]
  lang: Lang
  /** Día que se abre primero (índice desde 0). */
  initialDay?: number
  /** «Ver mi plan completo». */
  onVerPlan: () => void
  /** Búsqueda en Google Maps de todos los municipios (PlanResponse.mapsAllUrl): solo se usa si el día no tiene ningún punto. */
  mapsAllUrl?: string
}) {
  const T = TEXTOS[lang]
  const grupo = useId()
  const [sel, setSel] = useState(initialDay)
  const [, repintar] = useState(0)
  const fallas = useRef(new Set<string>())
  const mapaApi = useRef<MapaApi | null>(null)

  const idx = Math.min(Math.max(0, sel), Math.max(0, days.length - 1))
  const day = days[idx]

  const todas = useMemo(() => days.map(paradasDe), [days])
  const paradas = todas[idx] ?? []
  const pins = useMemo(() => paradas.filter((p): p is Parada & { lat: number; lng: number; num: number } => p.lat !== null && p.lng !== null && p.num !== null), [paradas])
  const clave = pins.length >= 2 ? pins.map((p) => `${p.lat},${p.lng}`).join('|') : ''

  // Ruta real por carretera (solo con 2 o más puntos).
  useEffect(() => {
    if (!clave || RUTAS.has(clave) || fallas.current.has(clave)) return
    const ctrl = new AbortController()
    fetch('/api/ruta', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ puntos: clave.split('|').map((s) => { const [lat, lng] = s.split(',').map(Number); return { lat, lng } }) }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((j: { ok?: boolean } & Partial<RutaOk>) => {
        if (j.ok && j.tramos && j.linea && typeof j.distanciaM === 'number' && typeof j.duracionS === 'number') {
          RUTAS.set(clave, { distanciaM: j.distanciaM, duracionS: j.duracionS, tramos: j.tramos, linea: j.linea })
        } else fallas.current.add(clave)
        repintar((n) => n + 1)
      })
      .catch((e: unknown) => {
        if ((e as { name?: string })?.name === 'AbortError') return
        fallas.current.add(clave)
        repintar((n) => n + 1)
      })
    return () => ctrl.abort()
  }, [clave])

  const ruta = clave ? RUTAS.get(clave) : undefined
  const fallo = !!clave && !ruta && fallas.current.has(clave)
  const cargando = !!clave && !ruta && !fallo

  // Distancia de cada tramo entre pines consecutivos: por carretera si hay ruta, si no en línea recta.
  const tramoDe = (j: number): { m: number; s: number | null } | null => {
    if (j <= 0 || j >= pins.length) return null
    if (ruta?.tramos[j - 1]) return { m: ruta.tramos[j - 1]!.distanciaM, s: ruta.tramos[j - 1]!.duracionS }
    if (cargando) return null
    const a = pins[j - 1]!
    const b = pins[j]!
    return { m: haversineKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }) * 1000, s: null }
  }

  const rectaTotalM = pins.slice(1).reduce((acc, p, k) => acc + haversineKm({ lat: pins[k]!.lat, lng: pins[k]!.lng }, { lat: p.lat, lng: p.lng }) * 1000, 0)
  let resumen: string
  if (!day) resumen = ''
  else if (pins.length === 0) resumen = T.sinPuntos
  else if (pins.length === 1) resumen = T.unSoloPunto
  else if (ruta) resumen = T.carro(fmtKm(ruta.distanciaM, lang), fmtDur(ruta.duracionS))
  else if (cargando) resumen = T.calculando
  else resumen = T.recta(fmtKm(rectaTotalM, lang))

  const puntosMapa: PuntoMapa[] = useMemo(() => pins.map((p) => ({ lat: p.lat, lng: p.lng, cat: p.cat, num: p.num })), [pins])
  const linea = ruta?.linea ?? null
  const aproximada = !ruta

  const urlDia = urlGoogleMaps(pins.map((p) => ({ lat: p.lat, lng: p.lng })))
  const urlFallback = !urlDia && mapsAllUrl ? mapsAllUrl : null

  const usados = new Set<CatId>(todas.flat().map((p) => p.cat))
  const leyenda: CatId[] = [...ORDEN_LEYENDA, ...(usados.has('lugar') ? (['lugar'] as CatId[]) : [])]

  if (!day) return null
  const nombres = [...new Set(days.map((d) => d.municipio))]
  const municipios = nombres.length <= 1 ? (nombres[0] ?? '') : `${nombres.slice(0, -1).join(', ')}${T.y}${nombres[nombres.length - 1]}`
  const descMapa = T.mapaDe(T.dia(idx + 1), day.municipio, pins.length, pins.map((p) => `${p.num}. ${p.it.title}`).join('; '))
  const nuevaPestana = <span className="sr-only"> {T.nuevaPestana}</span>
  const display = { fontFamily: 'var(--font-bricolage), system-ui, sans-serif' }

  return (
    <section className="cen-root mx-auto w-full max-w-[1120px]" aria-label={T.eyebrow}>
      <div className="flex flex-wrap items-start gap-8">
        {/* Columna del mapa */}
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde" style={display}>{T.eyebrow}</span>
            <h2 className="m-0 text-[2rem] font-black leading-[1.15] sm:text-[2.5rem]">{T.titulo(days.length, municipios)}</h2>
            <p className="m-0 text-base leading-normal text-cen-suave">{days.length > 1 ? T.sub : T.subUno}</p>
          </div>

          {days.length > 1 && (
            <div
              role="radiogroup"
              aria-label={T.dias}
              className="grid gap-1 rounded-[28px] bg-cen-linea p-1"
              style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))' }}
            >
              {days.map((d, k) => (
                <label
                  key={`${d.n}-${k}`}
                  className="relative grid min-h-12 cursor-pointer place-content-center rounded-full px-2 text-base font-extrabold text-cen-cuerpo has-[:checked]:bg-white has-[:checked]:text-cen-bosque has-[:checked]:shadow-[0_1px_3px_rgba(13,46,22,0.2)] has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cen-foco"
                  style={display}
                >
                  <input
                    type="radio"
                    name={grupo}
                    value={k}
                    checked={k === idx}
                    onChange={() => setSel(k)}
                    className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <span>{T.dia(k + 1)}</span>
                </label>
              ))}
            </div>
          )}

          <p aria-live="polite" aria-busy={cargando} className="m-0 flex items-center gap-2 text-[0.9375rem] leading-snug text-cen-cuerpo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0a7a31" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
              <path d="M5 17h14M6 17l1.5-5h9L18 17M8 12l1-3h6l1 3" /><circle cx="8" cy="18" r="1.5" /><circle cx="16" cy="18" r="1.5" />
            </svg>
            <span>{resumen}</span>
          </p>

          {pins.length > 0 ? (
            <div className="relative isolate aspect-[342/380] w-full max-w-[560px] overflow-hidden rounded-[22px] bg-cen-linea shadow-[0_12px_32px_rgba(13,46,22,0.12)]">
              <div role="img" aria-label={descMapa} className="mapa-rec absolute inset-0">
                <MapaLeaflet puntos={puntosMapa} linea={linea} aproximada={aproximada} apiRef={mapaApi} />
              </div>
              <div className="absolute right-2.5 top-2.5 z-[1000] flex flex-col overflow-hidden rounded-xl border border-cen-campo bg-white shadow-[0_2px_8px_rgba(13,46,22,0.2)]">
                <button type="button" onClick={() => mapaApi.current?.zoomIn()} aria-label={T.acercar} className="grid size-11 place-content-center border-b border-cen-linea text-2xl font-bold leading-none text-cen-texto hover:bg-cen-seleccion">
                  <span aria-hidden="true">+</span>
                </button>
                <button type="button" onClick={() => mapaApi.current?.zoomOut()} aria-label={T.alejar} className="grid size-11 place-content-center text-2xl font-bold leading-none text-cen-texto hover:bg-cen-seleccion">
                  <span aria-hidden="true">−</span>
                </button>
              </div>
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-2.5 left-2.5 z-[1000] inline-flex min-h-6 items-center rounded-lg bg-[rgba(252,251,246,0.94)] px-2 text-[0.6875rem] text-cen-cuerpo underline"
              >
                {T.atribucion}
                {nuevaPestana}
              </a>
            </div>
          ) : (
            <div className="grid w-full max-w-[560px] place-content-center rounded-[22px] bg-cen-linea px-6 py-12 text-center text-base text-cen-cuerpo">{T.sinMapa}</div>
          )}
        </div>

        {/* Columna de la lista de paradas (alternativa textual del mapa) */}
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 pt-2">
          <h3 className="m-0 text-xl font-extrabold">{T.diaTitulo(idx + 1, day.municipio)}</h3>
          {paradas.length === 0 ? (
            <p className="m-0 text-base text-cen-cuerpo">{T.sinParadas}</p>
          ) : (
            <ol className="m-0 flex list-none flex-col p-0">
              {paradas.map((p) => {
                const j = p.num !== null ? pins.findIndex((q) => q.key === p.key) : -1
                const tr = j > 0 ? tramoDe(j) : null
                const how = p.num === null
                  ? p.rol === 'comer' ? T.restSinPunto : T.sinPunto
                  : tr ? (tr.s !== null ? T.enCarro(fmtKm(tr.m, lang), fmtDur(tr.s)) : T.enRecta(fmtKm(tr.m, lang))) : ''
                const que =
                  p.rol === 'dormir' ? T.dormirQue
                  : p.rol === 'comer' ? T.comerQue(p.it.lugar)
                  : [p.it.tipo, p.it.duracion].filter(Boolean).join(' · ')
                const c = CATEGORIAS[p.cat]
                return (
                  <li key={p.key} className="flex items-center gap-3.5 border-b border-cen-linea py-3">
                    <span aria-hidden="true" className="relative grid size-11 flex-none place-content-center rounded-[14px]" style={{ background: c.c }}>
                      <Icono cat={p.cat} />
                      {p.num !== null && (
                        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-content-center rounded-full border border-cen-texto bg-white text-[0.6875rem] font-extrabold leading-none text-cen-texto">{p.num}</span>
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <strong className="text-[1.0625rem] leading-[1.3]">
                        {p.num !== null && <span className="sr-only">{T.paradaN(p.num)}: </span>}
                        {p.it.title}
                        <span className="sr-only"> ({c[lang]})</span>
                      </strong>
                      <span className="text-[0.9375rem] leading-snug text-cen-suave">{que}</span>
                      {how && <span className="text-sm font-bold leading-snug text-cen-verde-hover">{how}</span>}
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
          {(ruta || fallo) && (
            <p className="m-0 -mt-2 text-sm leading-snug text-cen-suave">{ruta ? T.notaEstimado : T.notaRecta}</p>
          )}

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onVerPlan}
              className="flex min-h-14 items-center justify-center gap-2.5 rounded-full bg-cen-verde text-lg font-extrabold text-white shadow-[0_12px_32px_rgba(13,46,22,0.18)] hover:bg-cen-verde-hover"
              style={display}
            >
              {T.verPlan} <ArrowRight size={20} strokeWidth={2.6} aria-hidden="true" />
            </button>
            {(urlDia || urlFallback) && (
              <a
                href={(urlDia ?? urlFallback)!}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[52px] items-center justify-center rounded-full border-2 border-cen-verde bg-white px-4 text-center text-base font-bold text-cen-verde-hover no-underline hover:bg-cen-seleccion"
              >
                {urlDia ? T.abrirDia : T.abrirTodo}
                {nuevaPestana}
              </a>
            )}
          </div>

          <div>
            <h3 className="m-0 mb-2 text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde" style={display}>{T.leyenda}</h3>
            <ul className="m-0 grid list-none grid-cols-4 gap-x-1.5 gap-y-2.5 p-0">
              {leyenda.map((id) => (
                <li key={id} className="flex flex-col items-center gap-1 text-center text-[0.8125rem] leading-tight text-cen-cuerpo">
                  <span aria-hidden="true" className="grid size-9 place-content-center rounded-xl" style={{ background: CATEGORIAS[id].c }}>
                    <Icono cat={id} size={20} />
                  </span>
                  {CATEGORIAS[id][lang]}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
