'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { Coffee, ExternalLink, MapPin, Plus, TriangleAlert, Users } from 'lucide-react'
import { fmtMin } from '@/lib/territorio'
import { alertaMasGrave } from '@/lib/mensaje'
import { NIVEL_VOLCAN_INFO, URL_BOLETINES_SGC } from '@/lib/volcan-niveles'
import { RUTA_POR_ID } from '@/lib/rutas'
import { SILVER_DEFAULT, type SilverPrefs } from '@/lib/silver'
import { guardarPlan, leerPlan, type Acompanante } from '@/lib/progreso'
import type { PlanComercio, PlanDay, PlanItem, PlanResponse } from '@/lib/plan'
import { buildShareText } from '@/lib/plan'
import type { X } from '../textos'
import { fichasDelDia, resumenSellos } from '../SellosUI'
import { SilverMarks, SilverPorQue } from '../SilverUI'
import AyudaHumana from '../AyudaHumana'
import EnvioPlan from '../EnvioPlan'
import PlanParaLlevar from '../PlanParaLlevar'
import { useCompartir } from '../useCompartir'
import Hoja from './Hoja'
import { Flecha } from './Preguntas'
import { CargaPlan, ErrorPlan } from './Carga'
import type { C, Lang } from './textos'
import { res as textosRes, type R } from './textosResultado'
import { BTN_BORDE, BTN_PRIMARIO, DISPLAY, ENLACE, Rotulo } from './ui'
import type { Profile } from '../DemoExperience'

const MapaRecorrido = dynamic(() => import('../MapaRecorrido'), { ssr: false })

export type Vista = 'resultado' | 'mapa' | 'apoya' | 'editar' | 'guardar' | 'enviado'

type FetchState = { status: 'loading' } | { status: 'ok'; plan: PlanResponse } | { status: 'error' }
type Seccion = 'items' | 'comer' | 'dormir'

const swap = <T,>(arr: T[], i: number, j: number): T[] => {
  if (i < 0 || j < 0 || i >= arr.length || j >= arr.length) return arr
  const out = [...arr]
  ;[out[i], out[j]] = [out[j]!, out[i]!]
  return out
}

/** Recalcula n de cada día tras reordenar (los traslados los fija el motor al armar el plan). */
const renumerar = (days: PlanDay[]): PlanDay[] => days.map((d, i) => ({ ...d, n: i + 1 }))

const AVISO_CAJA = 'rounded-2xl border-2 border-cen-aviso-borde bg-cen-aviso px-5 py-4 text-cen-aviso-texto'

export default function Resultado({
  vista, ir, profile, lang, C, X, T, acomp, onAcomp, onAnunciar, onCambiarRespuestas, onReset,
}: {
  vista: Vista
  ir: (v: Vista) => void
  profile: Profile
  lang: Lang
  C: C
  X: X
  /** Diccionario antiguo: solo para los textos del correo y el plan para llevar. */
  T: Record<string, any>
  acomp: Acompanante
  onAcomp: (a: Acompanante) => void
  onAnunciar: (t: string) => void
  onCambiarRespuestas: () => void
  onReset: () => void
}) {
  const R: R = textosRes[lang]
  const [state, setState] = useState<FetchState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [draft, setDraft] = useState<PlanResponse | null>(null)
  const [history, setHistory] = useState<PlanResponse[]>([])
  const [ruta, setRuta] = useState<string | null>(profile.ruta)
  const [dia, setDia] = useState(0)
  const [llevar, setLlevar] = useState(false)
  const [hoja, setHoja] = useState<null | 'aviso' | 'sinVerificar' | 'rnt'>(null)
  const [porQue, setPorQue] = useState(false)
  const [vistoListo, setVistoListo] = useState(false)
  const [enviado, setEnviado] = useState<{ email: string; ics: string | null } | null>(null)
  const draftRef = useRef<PlanResponse | null>(null)
  draftRef.current = draft
  const editedRef = useRef(false)
  const attemptRef = useRef(-1)
  const restoredRef = useRef<Lang | null>(null)
  const llegoDeCarga = useRef(false)

  const sig = firmaPerfil(profile)
  const silverOn = profile.compania === 'silver'
  const prefs: SilverPrefs | null = silverOn ? (profile.silver ?? SILVER_DEFAULT) : null

  const shareText = draft ? buildShareText(draft.days, draft.intro, lang) : ''
  const compartir = useCompartir({ plan: draft, lang, acompanante: acomp.on, nombreViajero: acomp.nombre })

  /* -------- Obtener el plan (o retomar el guardado en este dispositivo) -------- */
  useEffect(() => {
    if ((editedRef.current || restoredRef.current === lang) && attemptRef.current === attempt) return
    if (attemptRef.current === -1 && attempt === 0) {
      const g = leerPlan<PlanResponse>(sig)
      if (g && (g.edited || g.lang === lang)) {
        attemptRef.current = attempt
        editedRef.current = g.edited
        restoredRef.current = g.lang
        setRuta(g.ruta)
        setState({ status: 'ok', plan: g.draft })
        setDraft(g.draft)
        setVistoListo(true)
        return
      }
    }
    attemptRef.current = attempt
    editedRef.current = false
    restoredRef.current = null
    llegoDeCarga.current = true
    let alive = true
    setState({ status: 'loading' })
    setVistoListo(false)
    const ctrl = new AbortController()
    fetch('/api/plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...profile, ruta, lang }),
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json() as Promise<PlanResponse>
      })
      .then((plan) => {
        if (!alive) return
        setState({ status: 'ok', plan })
        setDraft(typeof structuredClone === 'function' ? structuredClone(plan) : JSON.parse(JSON.stringify(plan)))
        setHistory([])
        setDia(0)
      })
      .catch((e) => {
        if (alive && (e as Error).name !== 'AbortError') setState({ status: 'error' })
      })
    return () => {
      alive = false
      ctrl.abort()
    }
    // profile es estable dentro del resultado; attempt fuerza reintento; lang re-pide el texto del plan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, lang])

  /* Anuncio hablado: una vez al cargar y una vez al estar listo. */
  const estadoPlan = state.status
  const planRecibido = state.status === 'ok' ? state.plan : null
  useEffect(() => {
    if (estadoPlan === 'loading') onAnunciar(C.cargaTitulo)
    else if (estadoPlan === 'ok' && planRecibido)
      onAnunciar(X.planListo(planRecibido.days.length, new Set(planRecibido.days.map((d) => d.municipio)).size))
    else onAnunciar('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estadoPlan, planRecibido])
  useEffect(() => () => onAnunciar(''), [onAnunciar])

  /* Guarda el plan (con ediciones) en este dispositivo. */
  useEffect(() => {
    if (!draft) return
    const id = setTimeout(() => guardarPlan({ sig, lang, edited: editedRef.current, ruta, draft }), 400)
    return () => clearTimeout(id)
  }, [draft, ruta, lang, sig])
  useEffect(() => {
    const volcar = () => {
      const d = draftRef.current
      if (d) guardarPlan({ sig, lang, edited: editedRef.current, ruta, draft: d })
    }
    const alOcultar = () => {
      if (document.visibilityState === 'hidden') volcar()
    }
    window.addEventListener('pagehide', volcar)
    document.addEventListener('visibilitychange', alOcultar)
    return () => {
      window.removeEventListener('pagehide', volcar)
      document.removeEventListener('visibilitychange', alOcultar)
    }
  }, [sig, lang, ruta])

  /* -------- Edición con historial para deshacer -------- */
  const commit = useCallback((fn: (p: PlanResponse) => PlanResponse) => {
    const prev = draftRef.current
    if (!prev) return
    editedRef.current = true
    setHistory((h) => [...h.slice(-9), prev])
    setDraft(fn(prev))
  }, [])
  const deshacer = useCallback(() => {
    setHistory((h) => {
      const last = h[h.length - 1]
      if (last) setDraft(last)
      return h.slice(0, -1)
    })
  }, [])
  const mutarDia = useCallback(
    (n: number, fn: (d: PlanDay) => PlanDay) => commit((p) => ({ ...p, days: p.days.map((d) => (d.n === n ? fn(d) : d)) })),
    [commit],
  )

  /* -------- Pantallas de espera -------- */
  if (state.status === 'loading' || (state.status === 'ok' && !vistoListo && llegoDeCarga.current)) {
    return (
      <CargaPlan
        C={C}
        lang={lang}
        intereses={profile.intereses}
        silver={silverOn}
        listo={state.status === 'ok'}
        onVer={() => setVistoListo(true)}
      />
    )
  }
  if (state.status === 'error' || !draft) {
    return <ErrorPlan C={C} onReintentar={() => setAttempt((a) => a + 1)} onVolver={onCambiarRespuestas} />
  }

  const days = draft.days
  const d = days[Math.min(dia, days.length - 1)]!
  const nActs = days.reduce((a, x) => a + x.items.length, 0)
  const lista = new Intl.ListFormat(lang === 'es' ? 'es' : 'en', { style: 'long', type: 'conjunction' })
  const munis = lista.format([...new Set(days.map((x) => x.municipio))])
  const ritmoId = prefs ? (prefs.ritmo === 'pausado' ? 'tranquilo' : 'equilibrado') : profile.ritmo
  const ritmoTxt = ritmoId ? (R.ritmoTexto[ritmoId] ?? null) : null
  const fichas = days.flatMap(fichasDelDia)
  const sellos = resumenSellos(fichas)
  const alerta = alertaMasGrave(days)
  const nAfectados = draft.impacto?.comerciosAfectadosEnRuta ?? 0
  const nivelIdx = alerta ? (['verde', 'amarilla', 'naranja', 'roja'] as const).indexOf(alerta.nivel) : -1
  const alDia = alerta ? alerta.enVivo !== false && alerta.vigente !== false : true

  /* ================================================================ mapa */
  if (vista === 'mapa') {
    return (
      <div className="mx-auto w-full max-w-[1120px] px-4 pb-12 pt-6 sm:px-8">
        <button type="button" onClick={() => ir('resultado')} className={ENLACE}>‹ {R.apoyaVolver}</button>
        <MapaRecorrido days={days} lang={lang} onVerPlan={() => ir('resultado')} mapsAllUrl={draft.mapsAllUrl} />
      </div>
    )
  }

  /* ================================================================ negocios afectados */
  if (vista === 'apoya') {
    return (
      <Apoya
        R={R}
        X={X}
        draft={draft}
        onVolver={() => ir('resultado')}
        onAgregar={(dayN, c) => mutarDia(dayN, (x) => ({ ...x, operadores: [...(x.operadores ?? []), c], opciones: x.opciones ? { ...x.opciones, operadores: x.opciones.operadores.filter((o) => o.negocio !== c.negocio) } : x.opciones }))}
        onQuitar={(dayN, negocio) => mutarDia(dayN, (x) => ({ ...x, operadores: (x.operadores ?? []).filter((o) => o.negocio !== negocio) }))}
      />
    )
  }

  /* ================================================================ editar */
  if (vista === 'editar') {
    return (
      <Editar
        R={R}
        draft={draft}
        canUndo={history.length > 0}
        onUndo={deshacer}
        onListo={() => ir('resultado')}
        quitar={(n, sec, i) => mutarDia(n, (x) => ({ ...x, [sec]: (x[sec] ?? []).filter((_, k) => k !== i) }))}
        mover={(n, sec, i, dir) => mutarDia(n, (x) => ({ ...x, [sec]: swap(x[sec] ?? [], i, i + dir) }))}
        cambiar={(n, i) => {
          const x = draft.days.find((q) => q.n === n)
          const otra = x?.opciones?.items[0]
          if (!x || !otra) return false
          mutarDia(n, (q) => ({
            ...q,
            items: q.items.map((it, k) => (k === i ? otra : it)),
            opciones: q.opciones ? { ...q.opciones, items: [...q.opciones.items.slice(1), q.items[i]!] } : q.opciones,
          }))
          return true
        }}
        agregar={(n, it) =>
          mutarDia(n, (x) => ({
            ...x,
            items: [...x.items, it],
            opciones: x.opciones ? { ...x.opciones, items: x.opciones.items.filter((o) => !it.link || o.link !== it.link) } : x.opciones,
          }))
        }
        onRegen={async (day) => {
          const cur = draftRef.current
          if (!cur || !day.slug) return 'error'
          const excluir = cur.days.flatMap((q) => [...q.items, ...(q.comer ?? []), ...(q.dormir ?? [])]).map((i) => i.link).filter(Boolean)
          try {
            const r = await fetch('/api/plan', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ ...profile, ruta: null, lang, regen: { slug: day.slug, n: day.n, excluir } }),
            })
            if (!r.ok) return 'error'
            const resp = (await r.json()) as PlanResponse
            const nd = resp.days[0]
            if (!nd || nd.items.length === 0) return 'vacio'
            commit((p) => ({
              ...p,
              days: p.days.map((q) =>
                q.n === day.n
                  ? {
                      ...q,
                      items: nd.items,
                      comer: nd.comer,
                      dormir: nd.dormir,
                      opciones: nd.opciones,
                      alertas: nd.alertas,
                      narrative: null,
                      logistica: nd.logistica ? { ...nd.logistica, traslado: q.logistica?.traslado ?? null } : q.logistica,
                    }
                  : q,
              ),
            }))
            return 'ok'
          } catch {
            return 'error'
          }
        }}
      />
    )
  }

  /* ================================================================ guardar */
  if (vista === 'guardar') {
    const tPanel = {
      approveTitle: R.guardaTitulo,
      approveSub: R.guardaCuerpo,
      sendEmail: lang === 'es' ? 'Guardar y enviar mi plan' : 'Save and send my plan',
      sending: T.sending,
      noProviderTitle: T.noProviderTitle,
      noProviderBody: T.noProviderBody,
      downloadIcs: T.downloadIcs,
      sendErr: T.sendErr,
      sendErrLimite: T.sendErrLimite,
      sendErrFirma: T.sendErrFirma,
    }
    return (
      <div className="mx-auto w-full max-w-[1120px] px-4 pb-12 pt-6 sm:px-8 sm:pt-8">
        <p className="m-0"><Rotulo className="text-[0.8125rem]">{R.tuPlan}</Rotulo></p>
        <h1 className="mb-0 mt-1 text-[2rem] font-black leading-tight sm:text-5xl" style={DISPLAY}>{R.guardarTitulo}</h1>
        <p className="mb-0 mt-2 text-xl text-cen-suave">{R.titulo(days.length, munis)}, {R.resumen(nActs, ritmoTxt)}.</p>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <section aria-labelledby="antes-t">
            <h2 id="antes-t" className="m-0 text-[0.8125rem] font-extrabold uppercase tracking-[0.15em] text-cen-suave" style={DISPLAY}>{R.antesDeViajar}</h2>
            <ul className="m-0 mt-4 list-none p-0">
              {alerta && (
                <Punto icono={<TriangleAlert className="h-6 w-6" />} fondo="bg-[#FCE9B6] text-cen-aviso-texto" titulo={R.avisoVolcanTitulo(NIVEL_VOLCAN_INFO[alerta.nivel].etiqueta)} cuerpo={`${R.avisoVolcanTexto(alerta.fuente, alerta.fecha)}${alDia ? '' : ` ${R.avisoDesactualizado}`}`} accion={R.queSignifica} onAccion={() => setHoja('aviso')} />
              )}
              <Punto icono={<ShieldIcon />} fondo="bg-[#D6E5D6] text-cen-bosque" titulo={R.sinVerificarTitulo} cuerpo={sellos.verificados === 0 && sellos.accDeclarada === 0 ? R.sinVerificarTexto(sellos.total) : R.sinVerificarAlgunos(sellos.total, sellos.verificados, sellos.accDeclarada)} accion={R.queSignifica} onAccion={() => setHoja('sinVerificar')} />
              <Punto icono={<DocIcon />} fondo="bg-[#D4EEF9] text-cen-bosque" titulo={R.rntTitulo} cuerpo={sellos.rnt === 0 ? R.rntNinguno : R.rntAlgunos(sellos.rnt)} accion={R.queEs} onAccion={() => setHoja('rnt')} ultimo />
            </ul>
          </section>
          <div className="rounded-3xl border border-cen-linea bg-white p-6 shadow-sm sm:p-8">
            <EnvioPlan
              plan={{ ...draft, shareText }}
              lang={lang}
              T={tPanel}
              X={X}
              openLabel={X.llevarBoton}
              onOpenPlan={() => setLlevar(true)}
              onWhatsApp={compartir.enviarWhatsApp}
              onEnviado={(info) => {
                setEnviado(info)
                ir('enviado')
              }}
            />
            <div className="mt-4 text-center">
              <button type="button" onClick={() => ir('editar')} className={ENLACE}>{R.cambiarAlgo}</button>
            </div>
          </div>
        </div>
        <Glosario R={R} hoja={hoja} setHoja={setHoja} alerta={alerta} nivelIdx={nivelIdx} cerrar={X.cerrar} />
        {llevar && <Llevar draft={draft} shareText={shareText} lang={lang} X={X} T={T} prefs={prefs} onClose={() => setLlevar(false)} />}
      </div>
    )
  }

  /* ================================================================ enviado */
  if (vista === 'enviado') {
    return (
      <div className="mx-auto w-full max-w-[720px] px-4 pb-12 pt-10 sm:px-8">
        <span aria-hidden className="grid h-14 w-14 place-content-center rounded-full bg-cen-verde text-white">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
        <h1 className="mb-0 mt-5 text-[2rem] font-black leading-tight sm:text-4xl" style={DISPLAY}>{R.enviadoTitulo}</h1>
        <p className="mb-0 mt-2 break-words text-xl text-cen-cuerpo">{enviado ? R.enviadoLlego(enviado.email) : ''}</p>
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-cen-linea bg-white px-5 py-4">
          <div>
            <p className="m-0 text-lg font-extrabold" style={DISPLAY}>{R.titulo(days.length, munis)}</p>
            <p className="m-0 text-base text-cen-suave">{R.resumen(nActs, ritmoTxt)}</p>
          </div>
          <button type="button" onClick={() => setLlevar(true)} className={`${ENLACE} shrink-0`}>{R.enviadoVer}</button>
        </div>
        {nAfectados > 0 && (
          <button type="button" onClick={() => ir('apoya')} className="mt-4 block w-full cursor-pointer rounded-2xl bg-cen-bosque px-5 py-5 text-left text-white">
            <span className="inline-block rounded-full bg-cen-sol px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-cen-bosque" style={DISPLAY}>{R.edicion}</span>
            <strong className="mt-2 block text-xl font-black leading-snug" style={DISPLAY}>{R.enviadoApoya(nAfectados)}</strong>
            <span className="mt-1 block text-base text-white/90">{R.enviadoApoyaSub}</span>
          </button>
        )}
        {enviado?.ics && <p className="mb-0 mt-4 text-base text-cen-suave">{R.enviadoCalendario}</p>}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={compartir.enviarWhatsApp} className={`${BTN_BORDE} flex-1`}>{R.whatsapp}</button>
          <button type="button" onClick={() => setLlevar(true)} className={`${BTN_BORDE} flex-1`}>{R.imprimir}</button>
        </div>
        <button type="button" onClick={onReset} className={`${BTN_PRIMARIO} mt-3 w-full`}>{R.enviadoOtro}</button>
        {llevar && <Llevar draft={draft} shareText={shareText} lang={lang} X={X} T={T} prefs={prefs} onClose={() => setLlevar(false)} />}
      </div>
    )
  }

  /* ================================================================ plan (resultado) */
  const eligeDia = (n: number) => setDia(Math.max(0, Math.min(days.length - 1, n)))
  const rutaObj = ruta ? RUTA_POR_ID[ruta] : undefined
  const botonDia = 'inline-flex min-h-[48px] cursor-pointer items-center rounded-full border-2 px-5 text-base font-extrabold disabled:cursor-not-allowed disabled:border-cen-linea disabled:bg-cen-linea disabled:text-cen-suave'
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-12 pt-6 sm:px-8 sm:pt-8">
      <div className="grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-10">
        <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
          <div>
            <p className="m-0"><Rotulo className="text-[0.8125rem]">{R.tuPlan}</Rotulo></p>
            <h1 className="mb-0 mt-1 text-[2rem] font-black leading-[1.05] sm:text-[2.75rem]" style={DISPLAY}>{R.titulo(days.length, munis)}</h1>
            <p className="mb-0 mt-2 text-lg text-cen-suave">{R.resumen(nActs, ritmoTxt)}</p>
            {rutaObj && (
              <p className="mb-0 mt-1 text-base text-cen-cuerpo">
                {R.rutaDe(rutaObj.nombre[lang])}{' '}
                <button type="button" className={`${ENLACE} min-h-[44px]`} onClick={() => { setRuta(null); setAttempt((a) => a + 1) }}>{R.rutaQuitar}</button>
              </p>
            )}
          </div>

          {alerta ? (
            <button type="button" onClick={() => setHoja('aviso')} aria-haspopup="dialog" className={`${AVISO_CAJA} w-full cursor-pointer text-left`}>
              <span className="block text-xs font-extrabold uppercase tracking-[0.15em]" style={DISPLAY}>{R.avisoRotulo}</span>
              <span className="mt-2 flex items-start gap-3">
                <TriangleAlert className="mt-0.5 h-7 w-7 shrink-0" aria-hidden />
                <span>
                  <strong className="block text-lg font-extrabold leading-snug text-cen-texto" style={DISPLAY}>{R.avisoTitulo(NIVEL_VOLCAN_INFO[alerta.nivel].etiqueta)}</strong>
                  <span className="block text-sm">{R.avisoFuente(alerta.fuente, alerta.fecha)}</span>
                  {!alDia && <span className="mt-1 block text-sm font-bold">{R.avisoDesactualizado}</span>}
                </span>
              </span>
              <span className="mt-3 flex items-center justify-between border-t border-cen-aviso-borde/40 pt-3 text-base font-extrabold" style={DISPLAY}>
                {R.avisoSignifica} <span aria-hidden>›</span>
              </span>
            </button>
          ) : (
            <p className="m-0 rounded-2xl border border-cen-linea bg-white px-4 py-3 text-base text-cen-cuerpo">{R.avisoNinguno}</p>
          )}

          {nAfectados > 0 && (
            <button type="button" onClick={() => ir('apoya')} className="w-full cursor-pointer rounded-3xl bg-cen-bosque p-5 text-left text-white">
              <span className="inline-block rounded-full bg-cen-sol px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-cen-bosque" style={DISPLAY}>{R.edicion}</span>
              <strong className="mt-2 block text-[1.375rem] font-black leading-snug" style={DISPLAY}>{R.edicionTitulo}</strong>
              <span className="mt-2 block text-base leading-snug text-white/95">{R.edicionCuerpo(nAfectados)}</span>
              <span className="mt-3 flex min-h-[48px] items-center justify-between rounded-full bg-cen-sol px-5 text-base font-extrabold text-cen-bosque" style={DISPLAY}>
                {R.edicionVer(nAfectados)} <Flecha />
              </span>
            </button>
          )}

          {acomp.on && (
            <div className="rounded-2xl border border-cen-verde/40 bg-cen-seleccion p-4">
              <p className="m-0 flex items-start gap-2 text-base font-bold"><Users className="mt-0.5 h-5 w-5 shrink-0 text-cen-verde-hover" aria-hidden /> {X.acompTitulo}</p>
              <label htmlFor="acomp-nombre" className="mt-3 block text-base font-bold">{R.acompNombre}</label>
              <p id="acomp-nombre-ayuda" className="m-0 text-sm text-cen-cuerpo">{R.acompAyuda}</p>
              <input id="acomp-nombre" type="text" autoComplete="off" maxLength={30} value={acomp.nombre} onChange={(e) => onAcomp({ on: true, nombre: e.target.value })} aria-describedby="acomp-nombre-ayuda" className="mt-1.5 min-h-[52px] w-full rounded-xl border-[1.5px] border-cen-campo bg-white px-4 text-lg" />
              <button type="button" onClick={() => onAcomp({ on: false, nombre: '' })} className={`${ENLACE} mt-1`}>{R.acompSalir}</button>
            </div>
          )}

          <button type="button" onClick={() => ir('guardar')} className={`${BTN_PRIMARIO} w-full`}>{R.guardar}</button>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={compartir.enviarWhatsApp} disabled={compartir.estado === 'preparando'} className={`${BTN_BORDE} min-h-[52px] disabled:opacity-60`}>
              {compartir.estado === 'preparando' ? R.whatsappPreparando : acomp.on ? R.whatsappOtro : R.whatsapp}
            </button>
            <button type="button" onClick={() => setLlevar(true)} className={`${BTN_BORDE} min-h-[52px]`}>{R.imprimir}</button>
          </div>
          <div role="status" aria-live="polite" className="empty:hidden">
            {compartir.copiado !== 'no' && <p className="sr-only">{compartir.copiado === 'si' ? R.enlaceCopiado : R.enlaceError}</p>}
            {compartir.sinEnlace && <p className="m-0 rounded-xl bg-[#FFF4D2] px-3 py-2 text-sm text-cen-aviso-texto">{R.sinEnlace}</p>}
          </div>
          <p className="m-0 text-sm text-cen-suave">{R.whatsappAyuda}</p>
          <div className="flex flex-col items-start">
            <button type="button" onClick={compartir.copiarEnlace} disabled={compartir.estado === 'preparando'} className={ENLACE}>
              {compartir.copiado === 'si' ? R.enlaceCopiado : compartir.copiado === 'error' ? R.enlaceError : R.copiarEnlace}
            </button>
            <button type="button" onClick={() => ir('editar')} className={ENLACE}>{R.cambiarActividades}</button>
            <button type="button" onClick={onCambiarRespuestas} className={ENLACE}>{R.cambiarRespuestas}</button>
            <AyudaHumana lang={lang} />
          </div>
        </aside>

        <section aria-labelledby="dia-t" className="min-w-0">
          <div className="rounded-[28px] border border-cen-linea bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="dia-t" aria-live="polite" className="m-0 text-2xl font-black leading-tight sm:text-[1.75rem]" style={DISPLAY}>{R.diaDe(d.n, days.length, d.municipio)}</h2>
              {days.length > 1 && (
                <div className="flex gap-2">
                  <button type="button" disabled={dia === 0} onClick={() => eligeDia(dia - 1)} className={`${botonDia} border-cen-verde bg-white text-cen-verde-hover`}>{R.anterior}</button>
                  <button type="button" disabled={dia >= days.length - 1} onClick={() => eligeDia(dia + 1)} className={`${botonDia} border-cen-verde bg-white text-cen-verde-hover`}>{R.siguiente}</button>
                </div>
              )}
            </div>
            <DiaDetalle R={R} X={X} lang={lang} d={d} prefs={prefs} irApoya={() => ir('apoya')} />
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-cen-linea pt-4">
              <button type="button" onClick={() => ir('mapa')} className={ENLACE}><MapPin className="mr-1.5 h-4 w-4" aria-hidden /> {R.verMapa}</button>
              <a href={draft.mapsAllUrl} target="_blank" rel="noopener noreferrer" className={ENLACE}>Google Maps <ExternalLink className="ml-1.5 h-4 w-4" aria-hidden /></a>
            </div>
          </div>

          <p className="mt-4 flex items-start gap-3 text-base leading-normal text-cen-suave">
            <InfoIcon />
            <span>
              {sellos.verificados === 0 ? R.sellosNinguno(sellos.total) : R.sellosAlgunos(sellos.total, sellos.verificados)}{' '}
              <a href="/confianza" className="font-bold text-cen-verde-hover underline underline-offset-4">{R.comoRevisamos}</a>
            </span>
          </p>

          {draft.avisoCatalogo && <p role="status" className={`${AVISO_CAJA} mt-3 text-base`}>{draft.avisoCatalogo}</p>}
          {draft.note && <p className="mt-3 rounded-2xl bg-[#F1EFE5] px-4 py-3 text-base text-cen-cuerpo">{draft.note}</p>}
          {draft.avisosSilver?.includes('movilidad-relajada') && prefs && <p className={`${AVISO_CAJA} mt-3 text-base`}>{X.avisoMovRelajada}</p>}
          {draft.avisosSilver?.includes('traslado-largo') && <p className={`${AVISO_CAJA} mt-3 text-base`}>{X.avisoTrasladoLargo(90)}</p>}
          {prefs && (
            <div className="mt-4">
              <SilverPorQue plan={draft} prefs={prefs} X={X} lang={lang} open={porQue} onToggle={() => setPorQue((v) => !v)} />
            </div>
          )}
        </section>
      </div>

      <Glosario R={R} hoja={hoja} setHoja={setHoja} alerta={alerta} nivelIdx={nivelIdx} cerrar={X.cerrar} />
      {llevar && <Llevar draft={draft} shareText={shareText} lang={lang} X={X} T={T} prefs={prefs} onClose={() => setLlevar(false)} />}
    </div>
  )
}

/* ------------------------------------------------------------------ piezas */
function firmaPerfil(p: Profile) {
  return JSON.stringify([
    p.intereses, p.dias, p.compania, p.ritmo, p.esfuerzo, p.alojamiento, p.sabores, p.transporte, p.municipios,
    p.silver ? [p.silver.ritmo, p.silver.movilidad, p.silver.pausas, p.silver.traslados, p.silver.priorizarAcc] : null,
    p.ruta,
  ])
}

function InfoIcon() {
  return (
    <svg className="mt-1 shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
  )
}
function ShieldIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" /><path d="M12 9v4M12 16h.01" /></svg>
  )
}
function DocIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 3h9l4 4v14H6z" /><path d="M9 12h7M9 16h7" /></svg>
  )
}

function Punto({
  icono, fondo, titulo, cuerpo, accion, onAccion, ultimo = false,
}: {
  icono: ReactNode
  fondo: string
  titulo: string
  cuerpo: string
  accion: string
  onAccion: () => void
  ultimo?: boolean
}) {
  return (
    <li className={`flex gap-4 py-5 ${ultimo ? '' : 'border-b border-cen-linea'}`}>
      <span aria-hidden className={`grid h-[52px] w-[52px] shrink-0 place-content-center rounded-2xl ${fondo}`}>{icono}</span>
      <div>
        <h3 className="m-0 text-xl font-extrabold leading-snug" style={DISPLAY}>{titulo}</h3>
        <p className="mb-0 mt-1 text-base leading-snug text-cen-cuerpo">{cuerpo}</p>
        <button type="button" onClick={onAccion} aria-haspopup="dialog" className={`${ENLACE} mt-1`}>{accion}</button>
      </div>
    </li>
  )
}

function Llevar({ draft, shareText, lang, X, T, prefs, onClose }: { draft: PlanResponse; shareText: string; lang: Lang; X: X; T: Record<string, any>; prefs: SilverPrefs | null; onClose: () => void }) {
  return (
    <PlanParaLlevar
      plan={{ ...draft, shareText }}
      lang={lang}
      X={X}
      prefs={prefs}
      T={{ eat: T.eatTitle, stay: T.stayTitle, act: T.activitiesTitle, dish: T.typicalDish, ops: T.operatorsTitle, dir: T.sismoTitle }}
      onClose={onClose}
    />
  )
}

/* Glosario «¿Qué significa?» y explicación del aviso del volcán. */
function Glosario({
  R, hoja, setHoja, alerta, nivelIdx, cerrar,
}: {
  R: R
  hoja: null | 'aviso' | 'sinVerificar' | 'rnt'
  setHoja: (h: null) => void
  alerta: ReturnType<typeof alertaMasGrave>
  nivelIdx: number
  cerrar: string
}) {
  const [ultima, setUltima] = useState<'aviso' | 'sinVerificar' | 'rnt'>('rnt')
  if (hoja && hoja !== ultima) setUltima(hoja)
  const h = hoja ?? ultima
  const cierra = () => setHoja(null)
  if (h === 'aviso') {
    const info = alerta ? NIVEL_VOLCAN_INFO[alerta.nivel] : null
    return (
      <Hoja open={hoja === 'aviso'} onClose={cierra} titulo={info ? R.alertaQue(info.etiqueta) : R.avisoRotulo} rotulo={R.avisoRotulo} cerrar={cerrar}>
        {info && alerta && (
          <div>
            <h2 className="m-0 text-[1.75rem] font-black leading-tight" style={DISPLAY}>{R.alertaQue(info.etiqueta)}</h2>
            <ol aria-label={R.alertaNiveles} className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
              {R.niveles.map((n, i) => (
                <li key={n} aria-current={i === nivelIdx ? 'true' : undefined} className={`rounded-full border-2 px-3.5 py-2 text-base font-bold ${i === nivelIdx ? 'border-cen-aviso-borde bg-cen-aviso text-cen-aviso-texto' : 'border-cen-linea bg-white text-cen-suave'}`}>
                  {n}{i === nivelIdx ? ` · ${R.alertaHoy}` : ''}
                </li>
              ))}
            </ol>
            <p className="mb-0 mt-4 text-lg text-cen-cuerpo">{R.alertaPosicion(nivelIdx + 1)}</p>
            <blockquote className="m-0 mt-2 border-l-4 border-cen-aviso-borde bg-white px-4 py-3 text-lg italic text-cen-cuerpo">«{info.significado}»</blockquote>
            <p className="mb-0 mt-4 text-lg"><strong>{R.alertaQueHacer}</strong> {R.alertaQueHacerTexto}</p>
            <p className="mb-0 mt-2 text-base text-cen-suave">{R.avisoFuente(alerta.fuente, alerta.fecha)}</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={cierra} className={`${BTN_BORDE} flex-1`}>{cerrar}</button>
              <a href={alerta.url || URL_BOLETINES_SGC} target="_blank" rel="noopener noreferrer" className={`${BTN_PRIMARIO} flex-1`}>{R.alertaLeer}</a>
            </div>
          </div>
        )}
      </Hoja>
    )
  }
  const g = R.glosario[h]
  return (
    <Hoja open={hoja === 'sinVerificar' || hoja === 'rnt'} onClose={cierra} titulo={g.t} rotulo={R.glosarioRotulo} cerrar={cerrar}
      pie={<button type="button" onClick={cierra} className={`${BTN_PRIMARIO} w-full`}>{R.entendido}</button>}>
      <h2 className="m-0 text-[1.75rem] font-black leading-tight" style={DISPLAY}>{g.t}</h2>
      <p className="mb-0 mt-3 text-xl leading-normal">{g.d}</p>
      <p className="mb-0 mt-3 text-lg leading-normal text-cen-cuerpo">{g.n}</p>
    </Hoja>
  )
}

/* Una jornada: actividades numeradas, descanso, dónde comer y dormir, avisos y logística. */
function DiaDetalle({ R, X, lang, d, prefs, irApoya }: { R: R; X: X; lang: Lang; d: PlanDay; prefs: SilverPrefs | null; irApoya: () => void }) {
  const negocios = (d.operadores?.length ?? 0) + (d.comercios?.length ?? 0)
  const l = d.logistica
  const otros = (x: PlanItem[] | undefined) => (x ?? []).slice(1)
  const comer = d.comer?.[0]
  const dormir = d.dormir?.[0]
  return (
    <div className="mt-5">
      {d.narrative && <p className="mb-4 mt-0 text-lg leading-normal text-cen-cuerpo">{d.narrative}</p>}
      {(l?.traslado || l?.altitud) && (
        <p className="mb-4 mt-0 rounded-xl bg-[#F1EFE5] px-4 py-2.5 text-base text-cen-cuerpo">
          {l.traslado && R.traslado(l.traslado.desde, fmtMin(l.traslado.min, lang), l.traslado.km)}
          {l.traslado && l.altitud && ' '}
          {l.altitud && R.altitud(l.altitud.m.toLocaleString(X.locale))}
        </p>
      )}
      {d.items.length === 0 && <p className="text-lg text-cen-suave">{R.sinActividades}</p>}
      <ol className="m-0 list-none p-0">
        {d.items.map((it, i) => (
          <li key={`${it.title}-${i}`}>
            <div className="flex gap-4">
              <div className="flex flex-col items-center">
                <span aria-hidden className="grid h-[34px] w-[34px] shrink-0 place-content-center rounded-full bg-cen-verde text-base font-extrabold text-white" style={DISPLAY}>{i + 1}</span>
                {(i < d.items.length - 1 || false) && <span aria-hidden className="my-1 w-0.5 flex-1 bg-cen-linea" />}
              </div>
              <div className="min-w-0 pb-5">
                <strong className="block text-xl font-extrabold leading-snug" style={DISPLAY}>{it.title}</strong>
                <span className="block text-base text-cen-suave">{[it.tipo, it.dificultad, it.duracion?.trim()].filter(Boolean).join(' · ')}</span>
                {it.silver && prefs && <span className="mt-1 flex flex-wrap gap-1.5"><SilverMarks item={it} X={X} /></span>}
                <span className="mt-1 flex flex-wrap gap-x-5">
                  <a href={it.mapsUrl} target="_blank" rel="noopener noreferrer" className={ENLACE}>{R.comoLlegar}</a>
                  {it.link && <a href={it.link} target="_blank" rel="noopener noreferrer" className={ENLACE}>{R.verFicha}</a>}
                </span>
              </div>
            </div>
            {prefs?.pausas && i === 0 && d.items.length > 1 && (
              <div className="flex gap-4 pb-5">
                <div className="flex w-[34px] flex-col items-center">
                  <span aria-hidden className="grid h-[34px] w-[34px] place-content-center rounded-full bg-[#F1EFE5] text-cen-suave"><Coffee className="h-4 w-4" /></span>
                  <span aria-hidden className="my-1 w-0.5 flex-1 bg-cen-linea" />
                </div>
                <p className="m-0 pt-1 text-lg text-cen-suave">{R.descanso}</p>
              </div>
            )}
          </li>
        ))}
      </ol>

      {(d.alertas ?? []).length > 0 && (
        <div className="mt-1 flex flex-col gap-3">
          {d.alertas!.map((a, i) => (
            <div key={i} role="note" className={AVISO_CAJA}>
              <p className="m-0 text-lg font-extrabold text-cen-texto" style={DISPLAY}>{R.avisosDia}: {a.titulo}</p>
              <p className="mb-0 mt-1 text-base">{a.texto}</p>
              <p className="mb-0 mt-1 text-sm">{R.avisoFuente('', '').replace(/ ·\s*$/, '').replace('Fuente: ', lang === 'es' ? 'Fuente: ' : 'Source: ')}<a href={a.url} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">{a.fuente}</a> · {a.fecha}</p>
            </div>
          ))}
        </div>
      )}

      {(comer || dormir) && (
        <div className="mt-4 grid gap-6 border-t border-cen-linea pt-5 sm:grid-cols-2">
          {[
            { rot: R.dondeComer, it: comer, mas: otros(d.comer) },
            { rot: R.dondeDormir, it: dormir, mas: otros(d.dormir) },
          ].map(({ rot, it, mas }) =>
            it ? (
              <div key={rot}>
                <h3 className="m-0 text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde" style={DISPLAY}>{rot}</h3>
                <strong className="mt-1 block text-xl font-extrabold leading-snug" style={DISPLAY}>{it.title}</strong>
                <span className="block text-base text-cen-suave">{it.lugar}</span>
                <span className="flex flex-wrap gap-x-5">
                  <a href={it.mapsUrl} target="_blank" rel="noopener noreferrer" className={ENLACE}>{R.comoLlegar}</a>
                  {it.link && <a href={it.link} target="_blank" rel="noopener noreferrer" className={ENLACE}>{R.verFicha}</a>}
                </span>
                {mas.length > 0 && (
                  <details className="mt-1">
                    <summary className="min-h-[44px] cursor-pointer py-2 text-base font-bold text-cen-verde-hover underline underline-offset-4">{R.masOpciones(mas.length)}</summary>
                    <ul className="m-0 list-none p-0">
                      {mas.map((m, k) => (
                        <li key={k} className="border-t border-cen-linea py-2">
                          <strong className="block text-lg" style={DISPLAY}>{m.title}</strong>
                          <span className="block text-base text-cen-suave">{m.lugar}</span>
                          <a href={m.mapsUrl} target="_blank" rel="noopener noreferrer" className={ENLACE}>{R.comoLlegar}</a>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            ) : null,
          )}
        </div>
      )}

      {d.plato && (
        <div className="mt-4 border-t border-cen-linea pt-4">
          <h3 className="m-0 text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde" style={DISPLAY}>{R.platoTipico}</h3>
          <p className="mb-0 mt-1 text-lg"><strong>{d.plato.plato}</strong> — {d.plato.nota}</p>
        </div>
      )}

      {negocios > 0 && (
        <p className="mb-0 mt-4 border-t border-cen-linea pt-4 text-base text-cen-cuerpo">
          <Users className="mr-1.5 inline h-4 w-4" aria-hidden />
          {R.negociosDia}: <b>{negocios}</b>.{' '}
          <button type="button" onClick={irApoya} className="cursor-pointer font-bold text-cen-verde-hover underline underline-offset-4">{R.edicionVer(negocios)}</button>
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------- negocios afectados */
function Apoya({
  R, X, draft, onVolver, onAgregar, onQuitar,
}: {
  R: R
  X: X
  draft: PlanResponse
  onVolver: () => void
  onAgregar: (dayN: number, c: PlanComercio) => void
  onQuitar: (dayN: number, negocio: string) => void
}) {
  type Fila = { c: PlanComercio; dayN: number; municipio: string; enPlan: boolean; editable: boolean }
  const filas: Fila[] = []
  const vistos = new Set<string>()
  for (const day of draft.days) {
    for (const c of day.operadores ?? []) if (!vistos.has(c.negocio)) { vistos.add(c.negocio); filas.push({ c, dayN: day.n, municipio: day.municipio, enPlan: true, editable: true }) }
    for (const c of day.comercios ?? []) if (!vistos.has(c.negocio)) { vistos.add(c.negocio); filas.push({ c, dayN: day.n, municipio: day.municipio, enPlan: true, editable: false }) }
    for (const c of day.opciones?.operadores ?? []) if (!vistos.has(c.negocio)) { vistos.add(c.negocio); filas.push({ c, dayN: day.n, municipio: day.municipio, enPlan: false, editable: true }) }
  }
  const munis = [...new Set(draft.days.map((x) => x.municipio))].join(', ')
  const enPlan = filas.filter((f) => f.enPlan).length
  const imp = draft.impacto
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-12 pt-6 sm:px-8">
      <button type="button" onClick={onVolver} className={ENLACE}>‹ {R.apoyaVolver}</button>
      <section className="mt-4 rounded-[28px] bg-cen-bosque p-6 text-white sm:p-10">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <span className="inline-block rounded-full bg-cen-sol px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-cen-bosque" style={DISPLAY}>{R.edicion}</span>
            <h1 className="mb-0 mt-3 text-[2rem] font-black leading-[1.05] sm:text-5xl" style={DISPLAY}>{R.apoyaTitulo}</h1>
            <p className="mb-0 mt-4 max-w-[60ch] text-lg leading-normal text-white/95">
              {R.apoyaCuerpo(filas.filter((f) => !f.c.cerrado).length, munis)} <b className="text-white">{R.apoyaCuerpo2}</b>
            </p>
          </div>
          {imp && (
            <ul className="m-0 flex list-none gap-3 p-0">
              <li className="rounded-2xl bg-white/10 px-5 py-4"><span className="block text-4xl font-black text-cen-sol" style={DISPLAY}>{imp.comerciosAfectadosEnRuta}</span><span className="block max-w-[14ch] text-sm">{X.confLocalSub(imp.municipiosAfectadosEnRuta)}</span></li>
            </ul>
          )}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="m-0 text-[1.75rem] font-black" style={DISPLAY}>{R.apoyaVisitar(filas.length)}</h2>
          <p className="mb-0 mt-1 max-w-[60ch] text-lg text-cen-suave">{R.apoyaAgrega}</p>
        </div>
        <div className="flex items-center gap-4">
          <p role="status" aria-live="polite" className="m-0 text-base text-cen-cuerpo">{R.apoyaAgregados(enPlan, filas.length)}</p>
          <button type="button" onClick={onVolver} className={BTN_PRIMARIO}>{R.apoyaGuardar}</button>
        </div>
      </div>

      {filas.length === 0 && <p className="mt-6 text-lg text-cen-suave">{R.apoyaNinguno}</p>}
      <ul className="m-0 mt-5 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
        {filas.map((f, i) => (
          <li key={f.c.negocio} className="flex flex-col rounded-3xl border border-cen-linea bg-white p-5 shadow-sm">
            <p className="m-0 text-sm font-bold text-cen-suave">{i + 1} · {f.c.categoria}</p>
            <h3 className="m-0 mt-1 text-xl font-extrabold leading-snug" style={DISPLAY}>{f.c.negocio}</h3>
            <p className="mb-0 mt-1 text-base text-cen-cuerpo">{f.c.producto}</p>
            <p className="mb-0 mt-1 flex items-start gap-1.5 text-sm text-cen-suave"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {f.municipio}{f.c.direccion ? ` · ${f.c.direccion}` : ''}</p>
            <p className="mb-0 mt-3 flex flex-wrap gap-2 text-sm font-bold">
              <span className={`rounded-full px-2.5 py-1 ${f.c.cerrado ? 'bg-[#FFF4D2] text-cen-aviso-texto' : 'bg-[#E1F1E4] text-cen-bosque'}`}>{f.c.cerrado ? R.apoyaCerrado : R.apoyaAtiende}</span>
              <span className="rounded-full bg-[#FFF4D2] px-2.5 py-1 text-cen-aviso-texto">{R.edicion}</span>
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-cen-linea pt-4">
              {f.editable ? (
                f.enPlan ? (
                  <button type="button" onClick={() => onQuitar(f.dayN, f.c.negocio)} aria-label={`${R.apoyaQuitar}: ${f.c.negocio}`} className={`${BTN_PRIMARIO} min-h-[48px] px-5 text-base`}>✓ {R.apoyaEnPlan}</button>
                ) : (
                  <button type="button" onClick={() => onAgregar(f.dayN, f.c)} aria-label={`${R.apoyaAgregar}: ${f.c.negocio}`} className={`${BTN_BORDE} min-h-[48px] px-5`}><Plus className="h-5 w-5" aria-hidden /> {R.apoyaAgregar}</button>
                )
              ) : (
                <span className="inline-flex min-h-[48px] items-center rounded-full bg-[#E1F1E4] px-4 text-base font-bold text-cen-bosque">✓ {R.apoyaEnPlan}</span>
              )}
              {f.c.contacto && (
                <a href={f.c.contacto} target="_blank" rel="noopener noreferrer" className={ENLACE}>{R.apoyaContactar}<ExternalLink className="ml-1.5 h-4 w-4" aria-hidden /></a>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-cen-linea pt-5">
        <p className="m-0 max-w-[70ch] text-sm text-cen-suave">{R.apoyaFuente}</p>
        <a href="/reactivacion" className={ENLACE}>{R.apoyaCuanto}</a>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ editar */
function Editar({
  R, draft, canUndo, onUndo, onListo, quitar, mover, cambiar, agregar, onRegen,
}: {
  R: R
  draft: PlanResponse
  canUndo: boolean
  onUndo: () => void
  onListo: () => void
  quitar: (n: number, sec: Seccion, i: number) => void
  mover: (n: number, sec: Seccion, i: number, dir: -1 | 1) => void
  cambiar: (n: number, i: number) => boolean
  agregar: (n: number, it: PlanItem) => void
  onRegen: (d: PlanDay) => Promise<'ok' | 'vacio' | 'error'>
}) {
  const [msg, setMsg] = useState<Record<number, string>>({})
  const [regen, setRegen] = useState<number | null>(null)
  const [abierto, setAbierto] = useState<Record<number, null | 'catalogo' | 'mano'>>({})
  const [form, setForm] = useState({ nombre: '', tipo: '', lugar: '' })
  const btn = 'inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-full border-2 px-4 text-base font-extrabold'
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-32 pt-6 sm:px-8 sm:pt-8">
      <p className="m-0"><Rotulo className="text-xs">{R.editarRotulo}</Rotulo></p>
      <h1 className="mb-0 mt-1 text-[2rem] font-black leading-tight" style={DISPLAY}>{R.editarRotulo}</h1>
      <p className="mb-0 mt-1 text-lg text-cen-suave">{R.editarAyuda}</p>
      {draft.days.map((d) => (
        <section key={d.n} aria-labelledby={`ed-${d.n}`} className="mt-6 border-t border-cen-linea pt-5">
          <h2 id={`ed-${d.n}`} className="m-0 text-2xl font-black" style={DISPLAY}>{R.editarDia(d.n, d.municipio)}</h2>
          {d.items.length === 0 && <p className="mt-2 text-lg text-cen-suave">{R.sinActividades}</p>}
          <ul className="m-0 list-none p-0">
            {d.items.map((it, i) => (
              <li key={`${it.title}-${i}`} className="border-b border-cen-linea py-4">
                <strong className="block text-xl font-extrabold leading-snug" style={DISPLAY}>{it.title}</strong>
                <span className="block text-base text-cen-suave">{[it.tipo, it.dificultad, it.duracion?.trim()].filter(Boolean).join(' · ')}{it.origen === 'personalizado' ? ` · ${R.personalizada}` : ''}</span>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button type="button" className={`${btn} border-cen-verde bg-white text-cen-verde-hover hover:bg-cen-seleccion`} onClick={() => setMsg((m) => ({ ...m, [d.n]: cambiar(d.n, i) ? '' : R.sinOtra }))}>{R.cambiarPorOtra}</button>
                  <button type="button" className={`${btn} border-cen-linea bg-white text-cen-cuerpo hover:border-cen-campo`} onClick={() => quitar(d.n, 'items', i)}>{R.quitar}</button>
                </div>
                {d.items.length > 1 && (
                  <div className="mt-1 flex gap-4">
                    <button type="button" disabled={i === 0} className={`${ENLACE} disabled:opacity-40`} onClick={() => mover(d.n, 'items', i, -1)} aria-label={`${R.moverArriba}: ${it.title}`}>↑ {R.moverArriba}</button>
                    <button type="button" disabled={i === d.items.length - 1} className={`${ENLACE} disabled:opacity-40`} onClick={() => mover(d.n, 'items', i, 1)} aria-label={`${R.moverAbajo}: ${it.title}`}>↓ {R.moverAbajo}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p role="status" aria-live="polite" className="m-0 mt-2 text-base font-bold text-cen-aviso-texto empty:hidden">{msg[d.n]}</p>

          <h3 className="mb-2 mt-5 text-xl font-extrabold" style={DISPLAY}>{R.agregar}</h3>
          <div className="grid gap-3">
            <button type="button" aria-expanded={abierto[d.n] === 'catalogo'} onClick={() => setAbierto((a) => ({ ...a, [d.n]: a[d.n] === 'catalogo' ? null : 'catalogo' }))} className={`${btn} min-h-[52px] border-cen-verde bg-white text-cen-verde-hover hover:bg-cen-seleccion`}>{R.elegirCatalogo(d.municipio)}</button>
            {abierto[d.n] === 'catalogo' && (
              <ul className="m-0 list-none rounded-2xl border border-cen-linea bg-white p-2">
                {(d.opciones?.items ?? []).length === 0 && <li className="p-3 text-base text-cen-suave">{R.noMas}</li>}
                {(d.opciones?.items ?? []).map((o, k) => (
                  <li key={`${o.link}-${k}`}>
                    <button type="button" onClick={() => agregar(d.n, o)} className="flex min-h-[56px] w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2 text-left hover:bg-cen-seleccion">
                      <Plus className="mt-1 h-5 w-5 shrink-0 text-cen-verde-hover" aria-hidden />
                      <span><strong className="block text-lg" style={DISPLAY}>{o.title}</strong><span className="block text-sm text-cen-suave">{[o.tipo, o.lugar].filter(Boolean).join(' · ')}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" aria-expanded={abierto[d.n] === 'mano'} onClick={() => setAbierto((a) => ({ ...a, [d.n]: a[d.n] === 'mano' ? null : 'mano' }))} className={`${btn} min-h-[52px] border-cen-linea bg-white text-cen-cuerpo hover:border-cen-campo`}>{R.escribirla}</button>
            {abierto[d.n] === 'mano' && (
              <form
                className="grid gap-3 rounded-2xl border border-cen-linea bg-white p-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  const title = form.nombre.trim()
                  if (!title) return
                  agregar(d.n, {
                    title, tipo: form.tipo.trim() || R.personalizada, link: '', image: null,
                    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${form.lugar} Caldas Colombia`)}`,
                    kind: 'experiencia', lugar: form.lugar.trim() || '—', lat: null, lng: null, dificultad: null, duracion: null,
                    rating: null, tel: null, whatsapp: null, web: null, desc: null, origen: 'personalizado',
                  })
                  setForm({ nombre: '', tipo: '', lugar: '' })
                  setAbierto((a) => ({ ...a, [d.n]: null }))
                }}
              >
                {([['nombre', R.campoNombre], ['tipo', R.campoTipo], ['lugar', R.campoLugar]] as const).map(([k, et]) => (
                  <label key={k} className="grid gap-1 text-base font-bold">
                    {et}
                    <input value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} required={k === 'nombre'} className="min-h-[52px] rounded-xl border-[1.5px] border-cen-campo bg-white px-4 text-lg font-normal" />
                  </label>
                ))}
                <button type="submit" disabled={!form.nombre.trim()} className={`${BTN_PRIMARIO} disabled:opacity-50`}>{R.agregarBoton}</button>
              </form>
            )}
            <button
              type="button"
              disabled={regen === d.n}
              onClick={async () => {
                setRegen(d.n)
                const r = await onRegen(d)
                setRegen(null)
                setMsg((m) => ({ ...m, [d.n]: r === 'vacio' ? R.regenVacio : r === 'error' ? R.regenError : '' }))
              }}
              className={`${btn} min-h-[52px] border-cen-linea bg-white text-cen-cuerpo hover:border-cen-campo disabled:opacity-60`}
            >
              {regen === d.n ? R.cambiandoDia : R.cambiarDia}
            </button>
          </div>
        </section>
      ))}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-cen-linea bg-cen-papel">
        <div className="mx-auto grid max-w-[760px] grid-cols-2 gap-3 px-4 py-3 sm:px-8">
          <button type="button" onClick={onUndo} disabled={!canUndo} className={`${btn} min-h-[56px] border-cen-linea bg-white text-cen-cuerpo disabled:opacity-50`}>↶ {R.deshacer}</button>
          <button type="button" onClick={onListo} className={BTN_PRIMARIO}>{R.guardarCambios}</button>
        </div>
      </div>
    </div>
  )
}
