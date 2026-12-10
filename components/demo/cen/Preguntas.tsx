'use client'

import { useId, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { Sparkles } from 'lucide-react'
import { fmtMin } from '@/lib/territorio'
import type { SilverPrefs } from '@/lib/silver'
import type { C, Lang } from './textos'
import { BTN_APAGADO, BTN_PRIMARIO, Barras, DISPLAY, ENLACE, Rotulo } from './ui'

/* Pantallas de preguntas del rediseño. Una pregunta por pantalla, con su <fieldset> y <legend>,
   respuestas en casillas o botones de opción nativos (sin tarjetas que se arrastran), y un botón
   «Siguiente» que dice qué falta cuando todavía no se puede avanzar. */

/* ------------------------------------------------------------------ marco */
export function Marco({
  C, n, total, rotulo, derecha, ancho = 'max-w-[720px]', children,
}: {
  C: C
  /** Número de pregunta (1…total). */
  n: number
  total: number
  rotulo: string
  /** Texto a la derecha del encabezado («Parte 1 de 5»). */
  derecha?: string
  ancho?: string
  children: ReactNode
}) {
  return (
    <div className={`mx-auto w-full ${ancho} px-4 pb-12 pt-6 sm:px-8 sm:pt-8`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[0.9375rem]">
        <p className="m-0 flex flex-wrap items-baseline gap-x-3">
          <Rotulo className="whitespace-nowrap">{C.pregunta(n, total)}</Rotulo>
          <span className="text-cen-cuerpo">{rotulo}</span>
        </p>
        {derecha && <span className="whitespace-nowrap font-bold text-cen-cuerpo">{derecha}</span>}
      </div>
      <Barras total={total} actual={n} ancho={ancho === 'max-w-[1120px]' ? 'max-w-[520px]' : 'max-w-full'} />
      <div className="mt-6">{children}</div>
    </div>
  )
}

function Leyenda({ titulo, ayuda, ayudaId }: { titulo: string; ayuda?: string; ayudaId?: string }) {
  return (
    <legend className="mb-2 w-full p-0">
      <h1 className="text-[1.75rem] font-black leading-[1.15] text-cen-texto sm:text-[2.375rem]" style={DISPLAY}>
        {titulo}
      </h1>
      {ayuda && (
        <span id={ayudaId} className="mt-2 block text-lg leading-normal text-cen-suave">
          {ayuda}
        </span>
      )}
    </legend>
  )
}

/** Pie de la pregunta: volver a la izquierda, botón a la derecha. */
export function Pie({
  C, listo, textoListo, textoApagado, onNext, onVolver, volverTexto, estado, pegado = false,
}: {
  C: C
  listo: boolean
  textoListo: string
  textoApagado?: string
  onNext: () => void
  onVolver?: () => void
  volverTexto?: string
  /** Texto de estado a la izquierda («Marcaste 2 opciones»), anunciado con aria-live. */
  estado?: string
  pegado?: boolean
}) {
  const boton = listo ? (
    <button type="button" onClick={onNext} className={`${BTN_PRIMARIO} ${pegado ? 'w-full !px-4' : 'sm:min-w-[200px]'}`}>
      {textoListo} <Flecha />
    </button>
  ) : (
    <button type="button" aria-disabled="true" onClick={(e) => e.preventDefault()} className={`${BTN_APAGADO} ${pegado ? 'w-full !px-4' : 'sm:min-w-[200px]'}`}>
      {textoApagado ?? C.eligeUna}
    </button>
  )
  const volver = onVolver && (
    <button type="button" onClick={onVolver} className={`${ENLACE} self-start`}>
      ‹ {volverTexto ?? C.volver}
    </button>
  )
  if (pegado) {
    // Listas largas. Estado arriba y, debajo, «volver» junto al botón. Solo queda fija abajo si la pantalla
    // tiene al menos 700 px de alto: en pantallas más cortas, o con zoom de 200 % o más, taparía el contenido
    // y va al final de la lista, sin pegarse.
    return (
      <div className="z-10 -mx-4 mt-6 border-t border-cen-linea bg-cen-papel px-4 pb-3 pt-3 sm:-mx-8 sm:px-8 [@media(min-height:700px)]:sticky [@media(min-height:700px)]:bottom-0">
        <div className="mx-auto flex max-w-[720px] flex-col gap-2">
          {estado !== undefined && (
            <p role="status" aria-live="polite" className="m-0 text-center text-base text-cen-cuerpo">{estado}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {volver && <div className="shrink-0">{volver}</div>}
            <div className="min-w-[12rem] flex-1">{boton}</div>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="mt-6 border-t border-cen-linea pt-5">
      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1 sm:items-start">
          {estado !== undefined && (
            <p role="status" aria-live="polite" className="m-0 text-[1.0625rem] text-cen-cuerpo">
              {estado}
            </p>
          )}
          {volver}
        </div>
        {boton}
      </div>
    </div>
  )
}

export function Flecha() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/* ------------------------------------------------------------- 1. intereses */
export type OpcionInteres = { id: string; img?: string }

export function PreguntaIntereses({
  C, lang, opciones, valor, onChange, onNext, n, total,
}: {
  C: C
  lang: Lang
  opciones: OpcionInteres[]
  valor: string[]
  onChange: (ids: string[]) => void
  onNext: () => void
  n: number
  total: number
}) {
  const ayudaId = useId()
  const alternar = (id: string) => onChange(valor.includes(id) ? valor.filter((x) => x !== id) : [...valor, id])
  const cuenta = valor.length === 0 ? C.q1Ninguno : valor.length === 1 ? C.q1Uno : C.q1Varios(valor.length)
  return (
    <Marco C={C} n={n} total={total} rotulo={C.q1Rotulo} ancho="max-w-[1120px]">
      <fieldset aria-describedby={ayudaId} className="m-0 min-w-0 border-0 p-0">
        <Leyenda titulo={C.q1Titulo} ayuda={C.q1Ayuda} ayudaId={ayudaId} />
        <div className="mt-5 grid gap-3.5 md:grid-cols-2">
          {opciones.map((o) => {
            const on = valor.includes(o.id)
            const txt = C.intereses[o.id]
            if (!txt) return null
            return (
              <label
                key={o.id}
                className={`flex min-h-[96px] min-w-0 cursor-pointer items-center gap-3 rounded-[18px] border-2 px-3 py-3 hover:border-cen-verde sm:gap-4 sm:px-4 ${on ? 'border-cen-verde bg-cen-seleccion' : 'border-cen-linea bg-white'}`}
              >
                {o.img ? (
                  <Image src={o.img} alt="" width={72} height={72} className="h-[56px] w-[56px] shrink-0 rounded-[14px] object-cover max-[359px]:hidden sm:h-[72px] sm:w-[72px]" />
                ) : (
                  <span aria-hidden className="h-[56px] w-[56px] shrink-0 rounded-[14px] bg-cen-linea max-[359px]:hidden sm:h-[72px] sm:w-[72px]" />
                )}
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="[overflow-wrap:anywhere] text-[1.1875rem] font-extrabold leading-[1.3]" style={DISPLAY}>{txt.t}</span>
                  <span className="[overflow-wrap:anywhere] text-base leading-[1.4] text-cen-suave">{txt.d}</span>
                </span>
                <input type="checkbox" className="cen-check" checked={on} onChange={() => alternar(o.id)} />
              </label>
            )
          })}
        </div>
      </fieldset>
      <Pie C={C} listo textoListo={valor.length === 0 ? C.q1Elijan : C.continuar} estado={cuenta} onNext={onNext} />
    </Marco>
  )
}

/* -------------------------------------------------- lista de opciones (radio) */
export function Radios({
  nombre, opciones, valor, onChange,
}: {
  nombre: string
  opciones: { id: string; label: string }[]
  valor: string | null
  onChange: (id: string) => void
}) {
  return (
    <div className="border-t border-cen-linea">
      {opciones.map((o) => {
        const on = valor === o.id
        return (
          <label key={o.id} className="flex min-h-[88px] cursor-pointer items-center gap-4 border-b border-cen-linea px-2 py-3 hover:bg-white">
            <input type="radio" name={nombre} className="cen-radio" checked={on} onChange={() => onChange(o.id)} />
            <span className={`text-[1.3125rem] leading-snug ${on ? 'font-bold' : 'font-medium'}`}>{o.label}</span>
          </label>
        )
      })}
    </div>
  )
}

/** Pregunta con una lista de botones de opción: compañía, ritmo, esfuerzo, dormir, comida, transporte. */
export function PreguntaElige({
  C, rotulo, titulo, ayuda, opciones, valor, onChange, onNext, onVolver, n, total, textoSiguiente,
}: {
  C: C
  rotulo: string
  titulo: string
  ayuda?: string
  opciones: { id: string; label: string }[]
  valor: string | null
  onChange: (id: string) => void
  onNext: () => void
  onVolver?: () => void
  n: number
  total: number
  textoSiguiente?: string
}) {
  const ayudaId = useId()
  const nombre = useId()
  return (
    <Marco C={C} n={n} total={total} rotulo={rotulo}>
      <fieldset aria-describedby={ayuda ? ayudaId : undefined} className="m-0 min-w-0 border-0 p-0">
        <Leyenda titulo={titulo} ayuda={ayuda} ayudaId={ayudaId} />
        <div className="mt-5">
          <Radios nombre={nombre} opciones={opciones} valor={valor} onChange={onChange} />
        </div>
      </fieldset>
      <Pie C={C} listo={valor !== null} textoListo={textoSiguiente ?? C.siguiente} onNext={onNext} onVolver={onVolver} />
    </Marco>
  )
}

/* ---------------------------------------------------------------- 2. días */
export const DIAS_OPCIONES = [2, 3, 4, 5] as const
export const DIAS_MIN_MAS = 6
export const DIAS_MAX = 12

export function PreguntaDias({
  C, valor, onChange, onNext, onVolver, n, total,
}: {
  C: C
  valor: number | null
  onChange: (dias: number) => void
  onNext: () => void
  onVolver: () => void
  n: number
  total: number
}) {
  const nombre = useId()
  const esMas = valor !== null && valor >= DIAS_MIN_MAS
  const [mas, setMas] = useState(esMas)
  const opciones = [...DIAS_OPCIONES.map((d, i) => ({ id: String(d), label: C.q2Opciones[i]! })), { id: 'mas', label: C.q2Opciones[4]! }]
  const actual = mas ? 'mas' : valor !== null ? String(valor) : null
  const elegir = (id: string) => {
    if (id === 'mas') {
      setMas(true)
      onChange(valor !== null && valor >= DIAS_MIN_MAS ? valor : 7)
    } else {
      setMas(false)
      onChange(Number(id))
    }
  }
  const dias = valor ?? 7
  const paso = (d: number) => onChange(Math.min(DIAS_MAX, Math.max(DIAS_MIN_MAS, dias + d)))
  const btn = 'grid h-[56px] w-[56px] cursor-pointer place-items-center rounded-full border-2 border-cen-verde bg-white text-2xl font-extrabold text-cen-verde-hover hover:bg-cen-seleccion disabled:cursor-not-allowed disabled:border-cen-linea disabled:text-cen-suave'
  return (
    <Marco C={C} n={n} total={total} rotulo={C.q2Rotulo}>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <Leyenda titulo={C.q2Titulo} />
        <div className="mt-5">
          <Radios nombre={nombre} opciones={opciones} valor={actual} onChange={elegir} />
        </div>
      </fieldset>
      {mas && (
        <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-cen-linea bg-white px-5 py-4">
          <p id="dias-exactos" className="m-0 w-full text-lg font-bold">{C.q2Exactos}</p>
          <button type="button" className={btn} aria-label={C.q2Menos} aria-describedby="dias-exactos" disabled={dias <= DIAS_MIN_MAS} onClick={() => paso(-1)}>−</button>
          <p role="status" aria-live="polite" className="m-0 min-w-[110px] text-center text-2xl font-black" style={DISPLAY}>{C.q2Dias(dias)}</p>
          <button type="button" className={btn} aria-label={C.q2Mas} aria-describedby="dias-exactos" disabled={dias >= DIAS_MAX} onClick={() => paso(1)}>+</button>
          <p className="m-0 text-base text-cen-suave">{C.q2Rango(DIAS_MIN_MAS, DIAS_MAX)}</p>
        </div>
      )}
      <Pie C={C} listo={valor !== null} textoListo={C.siguiente} onNext={onNext} onVolver={onVolver} />
    </Marco>
  )
}

/* --------------------------------------------------- 3. viaje tranquilo */
type ParteId = 'pace' | 'walk' | 'rest' | 'drive' | 'access'
const PARTES: ParteId[] = ['pace', 'walk', 'rest', 'drive', 'access']

/* Respuesta de cada parte → SilverPrefs (lib/silver.ts). El índice de la opción manda. */
function aplicar(p: SilverPrefs, parte: ParteId, i: number): SilverPrefs {
  switch (parte) {
    case 'pace': return { ...p, ritmo: i === 0 ? 'pausado' : 'moderado' }
    case 'walk': return { ...p, movilidad: (['libre', 'sin-pendientes', 'apoyo'] as const)[i]! }
    case 'rest': return { ...p, pausas: i === 0 }
    case 'drive': return { ...p, traslados: i === 0 ? 'cortos' : 'libre' }
    case 'access': return { ...p, priorizarAcc: i === 0 }
  }
}
function indiceDe(p: SilverPrefs, parte: ParteId): number {
  switch (parte) {
    case 'pace': return p.ritmo === 'pausado' ? 0 : 1
    case 'walk': return p.movilidad === 'libre' ? 0 : p.movilidad === 'sin-pendientes' ? 1 : 2
    case 'rest': return p.pausas ? 0 : 1
    case 'drive': return p.traslados === 'cortos' ? 0 : 1
    case 'access': return p.priorizarAcc ? 0 : 1
  }
}

export function PreguntaTranquilo({
  C, inicial, yaRespondio, onDone, onVolver, n, total,
}: {
  C: C
  /** Preferencias actuales (por defecto o ya respondidas). */
  inicial: SilverPrefs
  /** Si es true, las partes arrancan con la respuesta anterior marcada; si no, sin marcar. */
  yaRespondio: boolean
  onDone: (p: SilverPrefs) => void
  /** Volver a la pregunta anterior (cuando se está en la parte 1). */
  onVolver: () => void
  n: number
  total: number
}) {
  const [i, setI] = useState(0)
  const [prefs, setPrefs] = useState<SilverPrefs>(inicial)
  const [resp, setResp] = useState<Partial<Record<ParteId, number>>>(() =>
    yaRespondio ? Object.fromEntries(PARTES.map((p) => [p, indiceDe(inicial, p)])) : {},
  )
  const id = PARTES[i]!
  const txt = { pace: C.tPace, walk: C.tWalk, rest: C.tRest, drive: C.tDrive, access: C.tAccess }[id]
  const nombre = useId()
  const ayudaId = useId()
  const actual = resp[id]
  const ultima = i === PARTES.length - 1
  const elegir = (k: number) => {
    setResp((r) => ({ ...r, [id]: k }))
    setPrefs((p) => aplicar(p, id, k))
  }
  return (
    <Marco C={C} n={n} total={total} rotulo={`· ${C.tRotulo}`} derecha={C.parte(i + 1, PARTES.length)}>
      <p className="m-0 mb-5 text-lg text-cen-suave">{C.tIntro}</p>
      <fieldset aria-describedby={txt.ayuda ? ayudaId : undefined} className="m-0 min-w-0 border-0 p-0">
        <Leyenda titulo={txt.t} ayuda={txt.ayuda || undefined} ayudaId={ayudaId} />
        <div className="mt-5">
          <Radios
            key={id}
            nombre={nombre + id}
            opciones={txt.opts.map((label, k) => ({ id: String(k), label }))}
            valor={actual === undefined ? null : String(actual)}
            onChange={(v) => elegir(Number(v))}
          />
        </div>
      </fieldset>
      <Pie
        C={C}
        listo={actual !== undefined}
        textoListo={C.siguiente}
        onNext={() => (ultima ? onDone(prefs) : setI(i + 1))}
        onVolver={i === 0 ? onVolver : () => setI(i - 1)}
        volverTexto={i === 0 ? C.volver : C.volverParte}
      />
    </Marco>
  )
}

/* -------------------------------------------------------------- pueblos */
export type OpcionPueblo = { id: string; label: string; sub: string; altitud: number }

const ORDEN_SUBREGIONES = ['Centro Sur', 'Norte', 'Alto Oriente', 'Alto Occidente', 'Bajo Occidente', 'Magdalena Caldense']

export function PreguntaPueblos({
  C, lang, pueblos, valor, sorpresa, trayectosCortos, lejos, onToggle, onSorpresa, onQuitarSorpresa, onNext, onVolver, n, total,
}: {
  C: C
  lang: Lang
  pueblos: OpcionPueblo[]
  valor: string[]
  sorpresa: boolean
  /** Si pidió trayectos cortos (viaje tranquilo): se avisa cuando dos pueblos quedan lejos. */
  trayectosCortos: boolean
  lejos: { a: string; b: string; min: number } | null
  onToggle: (id: string) => void
  onSorpresa: () => void
  onQuitarSorpresa: () => void
  onNext: () => void
  onVolver: () => void
  n: number
  total: number
}) {
  const ayudaId = useId()
  const grupos = ORDEN_SUBREGIONES.map((g) => ({ g, items: pueblos.filter((p) => p.sub === g) })).filter((x) => x.items.length)
  const otros = pueblos.filter((p) => !ORDEN_SUBREGIONES.includes(p.sub))
  if (otros.length) grupos.push({ g: '', items: otros })
  const listo = valor.length > 0 || sorpresa
  return (
    <Marco C={C} n={n} total={total} rotulo={C.q9Rotulo}>
      <fieldset aria-describedby={ayudaId} className="m-0 min-w-0 border-0 p-0">
        <Leyenda titulo={C.q9Titulo} ayuda={C.q9Ayuda} ayudaId={ayudaId} />
        {trayectosCortos && <p className="mt-2 text-base text-cen-cuerpo">{C.q9Cortos}</p>}

        <div className="mt-4 rounded-2xl border border-cen-verde bg-cen-seleccion px-4 py-4">
          {sorpresa ? (
            <div role="status">
              <p className="m-0 text-lg font-extrabold" style={DISPLAY}>{C.q9SorpresaListo}</p>
              <p className="mb-2 mt-1 text-base text-cen-cuerpo">{C.q9SorpresaCuerpo}</p>
              <button type="button" onClick={onQuitarSorpresa} className={ENLACE}>{C.q9SorpresaQuitar}</button>
            </div>
          ) : (
            <>
              <p className="m-0 text-lg font-extrabold" style={DISPLAY}>{C.q9SugTitulo}</p>
              <p className="mb-3 mt-1 text-base text-cen-cuerpo">{C.q9SugAyuda}</p>
              <button type="button" onClick={onSorpresa} className={`${BTN_PRIMARIO} w-full`}>
                <Sparkles className="h-5 w-5" aria-hidden /> {C.q9Sorprendeme}
              </button>
            </>
          )}
        </div>

        {lejos && (
          <p role="status" className="mt-4 rounded-xl border-2 border-cen-aviso-borde bg-cen-aviso px-4 py-3 text-base text-cen-aviso-texto">
            <b>{C.q9Ojo}</b> {C.q9Lejos(lejos.a, lejos.b, fmtMin(lejos.min, lang))}
          </p>
        )}

        {grupos.map(({ g, items }) => (
          <div key={g || 'otros'} className="mt-6">
            {g && <h2 className="m-0 text-[0.8125rem] font-extrabold uppercase tracking-[0.15em] text-cen-verde" style={DISPLAY}>{g}</h2>}
            <div className="mt-1 border-t border-cen-linea">
              {items.map((p) => {
                const on = valor.includes(p.id)
                return (
                  <label key={p.id} className="flex min-h-[70px] cursor-pointer items-center gap-4 border-b border-cen-linea px-2 py-2 hover:bg-white">
                    <input type="checkbox" className="cen-check" checked={on} onChange={() => onToggle(p.id)} />
                    {/* El nombre nunca se corta: en pantallas angostas la altitud pasa a la línea de abajo. */}
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <span className={`break-words text-xl ${on ? 'font-bold' : 'font-medium'}`}>{p.label}</span>
                      <span className="text-[0.9375rem] text-cen-suave">{C.q9Altura(p.altitud.toLocaleString(lang === 'es' ? 'es-CO' : 'en'))}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </fieldset>
      <Pie
        C={C}
        pegado
        listo={listo}
        textoListo={C.armarPlan}
        textoApagado={C.armarPlan}
        estado={listo ? (sorpresa ? C.q9SorpresaListo : C.q9Conteo(valor.length)) : C.eligeAlMenosUna}
        onNext={onNext}
        onVolver={onVolver}
      />
    </Marco>
  )
}
