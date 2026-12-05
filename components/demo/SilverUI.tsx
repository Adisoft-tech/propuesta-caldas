'use client'

import { motion } from 'framer-motion'
import {
  AlertTriangle, ArrowRight, BedDouble, Check, ChevronDown, Clock, ExternalLink, Feather, Footprints,
  Mountain, Route, Sofa, Timer, type LucideIcon,
} from 'lucide-react'
import {
  ALTITUD_CALMA_M, MAX_TRASLADO_CORTO_MIN, type Movilidad, type SilverPrefs,
} from '@/lib/silver'
import { fmtMin, FUENTE_ALTITUD, FUENTE_TRASLADOS } from '@/lib/territorio'
import type { PlanDay, PlanItem, PlanResponse } from '@/lib/plan'
import OptionArt from './OptionArt'
import { fichaDeItem, resumenSellos } from './SellosUI'
import type { Lang, X } from './textos'

const EASE_OUT = [0.22, 1, 0.36, 1] as const

/* ============================================================ paso del onboarding */
function Segment<T extends string>({
  group, label, hint, value, onChange, options, columns = 2,
}: {
  group: string
  label: string
  hint?: string
  value: T
  onChange: (v: T) => void
  options: { id: T; label: string; art: string }[]
  columns?: 2 | 3
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="font-display text-[1.02rem] leading-tight text-cen-texto">{label}</legend>
      {hint && <p className="mt-0.5 text-[0.875rem] leading-snug text-cen-suave">{hint}</p>}
      <div role="radiogroup" aria-label={label} className={`mt-2 grid gap-2 ${columns === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {options.map((o) => {
          const active = value === o.id
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.id)}
              className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] ${
                active ? 'border-cen-verde bg-cen-verde text-white shadow-md' : 'border-black/[0.1] bg-white text-cen-texto hover:border-cen-verde/40'
              }`}
            >
              <span className={`h-11 w-11 shrink-0 overflow-hidden rounded-xl ${active ? 'bg-white' : 'bg-cen-verde/10'}`}>
                <OptionArt group={group} id={o.art} />
              </span>
              <span className="min-w-0 flex-1 text-[0.95rem] font-semibold leading-tight">{o.label}</span>
              {active && <Check className="h-5 w-5 shrink-0" strokeWidth={3} aria-hidden />}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export function SilverStep({
  X, prefs, onChange, onContinue,
}: {
  X: X
  prefs: SilverPrefs
  onChange: (p: SilverPrefs) => void
  onContinue: () => void
}) {
  const set = <K extends keyof SilverPrefs>(k: K, v: SilverPrefs[K]) => onChange({ ...prefs, [k]: v })
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[720px] flex-1 flex-col">
      <div className="mb-3 shrink-0 text-center">
        <span className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#8A3FC0]/10 px-3 py-1 text-[0.875rem] font-bold uppercase tracking-[0.12em] text-[#6B2E96]">
          <Sofa className="h-3.5 w-3.5" aria-hidden /> {X.silverBadge}
        </span>
        <h2 className="font-display text-2xl text-cen-texto sm:text-3xl">{X.silverTitle}</h2>
        <p className="mt-1 text-sm text-cen-suave">{X.silverHint}</p>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-0.5 pb-2">
        <Segment
          group="silver-ritmo"
          label={X.silverRitmo}
          value={prefs.ritmo}
          onChange={(v) => set('ritmo', v)}
          options={[
            { id: 'pausado', label: X.silverRitmoPausado, art: 'pausado' },
            { id: 'moderado', label: X.silverRitmoModerado, art: 'moderado' },
          ]}
        />
        <Segment<Movilidad>
          group="silver-mov"
          label={X.silverMov}
          hint={X.silverMovHint}
          value={prefs.movilidad}
          onChange={(v) => set('movilidad', v)}
          columns={3}
          options={[
            { id: 'libre', label: X.silverMovLibre, art: 'mov-libre' },
            { id: 'sin-pendientes', label: X.silverMovSin, art: 'mov-pendientes' },
            { id: 'apoyo', label: X.silverMovApoyo, art: 'mov-apoyo' },
          ]}
        />
        <Segment<'si' | 'no'>
          group="silver-pausas"
          label={X.silverPausas}
          value={prefs.pausas ? 'si' : 'no'}
          onChange={(v) => set('pausas', v === 'si')}
          options={[
            { id: 'si', label: X.silverPausasSi, art: 'pausas-si' },
            { id: 'no', label: X.silverPausasNo, art: 'pausas-no' },
          ]}
        />
        <Segment<'cortos' | 'libre'>
          group="silver-tr"
          label={X.silverTraslados}
          hint={X.silverTrasladosHint(MAX_TRASLADO_CORTO_MIN)}
          value={prefs.traslados}
          onChange={(v) => set('traslados', v)}
          options={[
            { id: 'cortos', label: X.silverTrasladosCortos, art: 'traslados-cortos' },
            { id: 'libre', label: X.silverTrasladosLibre, art: 'traslados-libre' },
          ]}
        />

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#8A3FC0]/25 bg-[#8A3FC0]/[0.05] p-3 focus-within:ring-2 focus-within:ring-cen-foco">
          <input
            type="checkbox"
            checked={prefs.priorizarAcc}
            onChange={(e) => set('priorizarAcc', e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 accent-[#6B2E96]"
          />
          <span className="min-w-0">
            <span className="block text-[0.95rem] font-semibold text-cen-texto">{X.silverAcc}</span>
            <span className="mt-0.5 block text-[0.875rem] leading-snug text-cen-cuerpo/75">{X.silverAccHint}</span>
          </span>
        </label>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="mt-3 inline-flex min-h-[52px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-cen-verde px-6 py-3 text-base font-semibold text-white shadow-md transition hover:bg-cen-verde-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
      >
        {X.continuar} <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}

/* =================================================== marcas por ficha (resultado) */
function Marca({ icon: Icon, tone, children, title }: { icon: LucideIcon; tone: 'ok' | 'warn' | 'info'; children: string; title: string }) {
  const cls =
    tone === 'ok'
      ? 'bg-cen-verde/[0.1] text-[#1F5A0C]'
      : tone === 'warn'
        ? 'bg-[#E8871E]/[0.16] text-[#7A4208]'
        : 'bg-[#8A3FC0]/[0.1] text-[#5A2480]'
  return (
    <span title={title} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.875rem] font-semibold ${cls}`}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden />
      {children}
      {/* La base de la estimación estaba solo en title=: se agrega como texto oculto para lectores. */}
      <span className="sr-only">. {title}</span>
    </span>
  )
}

/** Marcas silver de una ficha: ritmo, poca caminata y duración (con su base, rotuladas "estimado"). */
export function SilverMarks({ item, X }: { item: PlanItem; X: X }) {
  const s = item.silver
  if (!s) return null
  return (
    <>
      {s.ritmo === 'suave' && <Marca icon={Feather} tone="ok" title={X.marcaRitmoBase}>{X.marcaRitmoSuave}</Marca>}
      {s.ritmo === 'moderado' && <Marca icon={Footprints} tone="info" title={X.marcaRitmoBase}>{X.marcaRitmoModerado}</Marca>}
      {s.ritmo === 'exigente' && <Marca icon={Mountain} tone="warn" title={X.marcaExigenteBase}>{X.marcaRitmoExigente}</Marca>}
      {s.pocaCaminata && <Marca icon={Footprints} tone="ok" title={X.marcaCaminataBase}>{X.marcaPocaCaminata}</Marca>}
      {s.corta && <Marca icon={Timer} tone="ok" title={X.marcaDuracionBase}>{X.marcaDuracionCorta}</Marca>}
    </>
  )
}

/** Franja de logística del día: traslado, altitud y cercanía (con fuente). */
export function DayLogistica({ day, X, silver }: { day: PlanDay; X: X; silver: boolean }) {
  const l = day.logistica
  if (!l) return null
  const largo = l.traslado && l.traslado.min > MAX_TRASLADO_CORTO_MIN
  const alto = l.altitud && l.altitud.m >= ALTITUD_CALMA_M
  if (!l.traslado && !l.altitud && l.cercaniaKm == null) return null
  return (
    <div className="shrink-0 space-y-1 border-b border-black/[0.06] bg-white px-3.5 py-2">
      <div className="flex flex-wrap gap-1.5">
        {l.traslado && (
          <Marca icon={Route} tone={largo && silver ? 'warn' : 'info'} title={X.logTrasladoFuente}>
            {X.logTraslado(l.traslado.desde, fmtMin(l.traslado.min), l.traslado.km)}
          </Marca>
        )}
        {l.altitud && (
          <a
            href={`https://www.wikidata.org/wiki/${l.altitud.q}`}
            target="_blank"
            rel="noopener noreferrer"
            title={X.logAltitudFuente}
            className="inline-flex items-center gap-1 rounded-full bg-[#1E88C7]/[0.12] px-2 py-0.5 text-[0.875rem] font-semibold text-[#0B4F7A] hover:brightness-95"
          >
            <Mountain className="h-3 w-3 shrink-0" aria-hidden /> {X.logAltitud(l.altitud.m.toLocaleString(X.locale))}
            <span className="sr-only">. {X.logAltitudFuente}</span>
          </a>
        )}
        {l.cercaniaKm != null && (
          <Marca icon={Clock} tone="info" title={X.logCercaniaBase}>
            {X.logCercania(l.cercaniaKm.toLocaleString(X.locale))}
          </Marca>
        )}
      </div>
      {silver && largo && (
        <p className="flex items-start gap-1 text-[0.7rem] leading-snug text-[#7A4208]">
          <AlertTriangle className="mt-[1px] h-3 w-3 shrink-0" aria-hidden /> {X.logTrasladoLargo(MAX_TRASLADO_CORTO_MIN)}
        </p>
      )}
      {silver && alto && (
        <p className="text-[0.7rem] leading-snug text-cen-cuerpo/75">{X.logAltitudCalma}</p>
      )}
    </div>
  )
}

/** Bloque "pausa sugerida" entre actividades del día (sugerencia editorial). */
export function PausaBloque({ X }: { X: X }) {
  return (
    <div className="mx-3 my-1.5 flex items-start gap-2 rounded-xl border border-dashed border-[#8A3FC0]/35 bg-[#8A3FC0]/[0.05] px-2.5 py-1.5">
      <BedDouble className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B2E96]" aria-hidden />
      <p className="text-[0.875rem] leading-snug text-[#4F2370]">
        <span className="font-bold">{X.pausaTitulo}</span> {X.pausaTexto}
      </p>
    </div>
  )
}

/* ==================================================== "Por qué es apto para ti" */
type Punto = { ok: boolean; texto: string }

export function SilverPorQue({
  plan, prefs, X, lang, open, onToggle,
}: {
  plan: PlanResponse
  prefs: SilverPrefs
  X: X
  lang: Lang
  open: boolean
  onToggle: () => void
}) {
  const exps = plan.days.flatMap((d) => d.items.filter((i) => i.kind === 'experiencia'))
  const facil = exps.filter((i) => (i.dificultad ?? '').toLowerCase().startsWith('f')).length
  const noFacil = exps.filter((i) => i.dificultad && !(i.dificultad ?? '').toLowerCase().startsWith('f'))
  const maxPorDia = Math.max(0, ...plan.days.map((d) => d.items.length))
  const cortas = exps.filter((i) => i.silver?.corta).length
  const conDur = exps.filter((i) => i.silver?.duracionMin != null).length
  const trs = plan.days.flatMap((d) => (d.logistica?.traslado ? [{ d, t: d.logistica.traslado }] : []))
  const maxTr = trs.reduce<(typeof trs)[number] | null>((a, b) => (!a || b.t.min > a.t.min ? b : a), null)
  const altos = plan.days.filter((d) => (d.logistica?.altitud?.m ?? 0) >= ALTITUD_CALMA_M)
  const todas = plan.days.flatMap((d) => [...d.items, ...(d.comer ?? []), ...(d.dormir ?? [])])
  const res = resumenSellos(todas.map(fichaDeItem))

  const puntos: Punto[] = []
  puntos.push({ ok: maxPorDia <= (prefs.ritmo === 'pausado' ? 2 : 3), texto: X.porQueRitmo(maxPorDia) })
  if (exps.length) {
    puntos.push({
      ok: noFacil.length === 0,
      texto: noFacil.length === 0 ? X.porQueFacilTodas(exps.length) : X.porQueFacilAlgunas(facil, exps.length, noFacil.map((i) => i.title).slice(0, 2).join(' · ')),
    })
  }
  if (conDur > 0) puntos.push({ ok: cortas >= Math.ceil(conDur / 2), texto: X.porQueCortas(cortas, conDur) })
  if (maxTr) {
    const largo = maxTr.t.min > MAX_TRASLADO_CORTO_MIN
    puntos.push({ ok: !largo, texto: X.porQueTraslado(fmtMin(maxTr.t.min), maxTr.t.desde, maxTr.d.municipio, largo) })
  } else if (plan.days.length > 0) {
    puntos.push({ ok: true, texto: X.porQueSinTraslado })
  }
  if (altos.length) puntos.push({ ok: false, texto: X.porQueAltura(altos.map((d) => `${d.municipio} (${d.logistica!.altitud!.m.toLocaleString(X.locale)} m)`).filter((v, i, a) => a.indexOf(v) === i).join(', ')) })
  puntos.push({ ok: res.accDeclarada > 0, texto: X.porQueAcc(res.accDeclarada, res.total, prefs.priorizarAcc) })

  return (
    <section id="silver-panel" aria-labelledby="silver-porque" className="rounded-2xl border border-[#8A3FC0]/25 bg-[#8A3FC0]/[0.05]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#8A3FC0]/15 text-[#6B2E96]">
          <Sofa className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span id="silver-porque" className="block font-display text-[1rem] leading-tight text-cen-texto">{X.porQueTitulo}</span>
          <span className="block text-[0.875rem] text-cen-suave">{X.porQueSub}</span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-[#6B2E96] transition ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {open && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE_OUT }} className="space-y-3 border-t border-[#8A3FC0]/15 px-3.5 py-3">
          <ul className="space-y-1.5">
            {puntos.map((p, i) => (
              <li key={i} className="flex items-start gap-2 text-[0.82rem] leading-snug text-cen-texto/90">
                {p.ok ? (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-cen-verde-hover" strokeWidth={3} aria-label={lang === 'es' ? 'Cumple' : 'Meets'} />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B8670F]" aria-label={lang === 'es' ? 'Revisa' : 'Check'} />
                )}
                <span>{p.texto}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/[0.06]">
            <p className="text-[0.875rem] font-bold uppercase tracking-[0.1em] text-cen-suave">{X.porQueNoSabemos}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[0.875rem] leading-snug text-cen-suave">
              {X.porQueNoSabemosLista.map((t) => (
                <li key={t}>{t}</li>
              ))}
              <li>
                {X.porQueClima}{' '}
                <a href="https://www.ideam.gov.co/" target="_blank" rel="noopener noreferrer" className="font-semibold text-cen-verde-hover underline underline-offset-2">
                  IDEAM <ExternalLink className="inline h-3 w-3" aria-hidden />
                </a>
              </li>
            </ul>
          </div>

          <p className="text-[0.875rem] leading-snug text-cen-cuerpo/65">
            {X.fuentesTexto}{' '}
            <a href={FUENTE_ALTITUD.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Wikidata</a>
            {' · '}
            <a href={FUENTE_TRASLADOS.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">OSRM / OpenStreetMap</a>
            {' · '}
            {X.fuentesCatalogo}
          </p>
        </motion.div>
      )}
    </section>
  )
}
