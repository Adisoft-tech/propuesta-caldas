'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { Accessibility, Check, ExternalLink, Fingerprint, Leaf, ShieldAlert, ShieldCheck, ShieldQuestion, type LucideIcon } from 'lucide-react'
import { MODULOS, NIVELES, type ModuloId, type Nivel } from '@/lib/sellos'
import type { AccesibilidadFicha } from '@/lib/silver'
import type { PlanDay, PlanItem } from '@/lib/plan'
import { estadoPublico } from '@/lib/sellos'
import Modal from './Modal'
import type { Lang, X } from './textos'

/* ------------------------------------------------------------------ estado */
type Sello = NonNullable<PlanItem['sello']>
export type Ficha = { sello: Sello; acc: AccesibilidadFicha }

/** Estado por módulo de una ficha: solo lo que tiene evidencia (hoy: RNT o accesibilidad que el prestador declaró). */
export function estadoModulos(f: Ficha): Record<ModuloId, { nivel: Nivel; nota: string | null }> {
  return {
    origen: { nivel: f.sello.nivel, nota: f.sello.nivel > 0 ? f.sello.etiqueta : null },
    sostenibilidad: { nivel: 0, nota: null },
    seguridad: { nivel: 0, nota: null },
    accesibilidad: { nivel: f.acc.nivel, nota: f.acc.cita },
  }
}

/** Ficha de sellos de un prestador del directorio del sismo (comercio u operador). */
export function fichaDeComercio(negocio: string, producto: string): Ficha {
  const e = estadoPublico(negocio, producto)
  return {
    sello: { nivel: e.nivel, etiqueta: e.etiqueta, detalle: e.detalle },
    acc: { nivel: 0, cita: null },
  }
}

export function fichaDeItem(it: PlanItem): Ficha {
  return {
    sello: it.sello ?? { nivel: 0, etiqueta: 'Sin verificar', detalle: '' },
    acc: it.accesibilidad ?? { nivel: 0, cita: null },
  }
}

export type ResumenSellos = {
  total: number
  verificados: number
  documentados: number
  rnt: number
  accDeclarada: number
}

export function resumenSellos(fichas: Ficha[]): ResumenSellos {
  const r: ResumenSellos = { total: fichas.length, verificados: 0, documentados: 0, rnt: 0, accDeclarada: 0 }
  for (const f of fichas) {
    const m = estadoModulos(f)
    const maxN = Math.max(...Object.values(m).map((x) => x.nivel))
    if (maxN >= 3) r.verificados++
    else if (maxN === 2) r.documentados++
    if (f.sello.nivel === 1) r.rnt++
    if (f.acc.nivel > 0) r.accDeclarada++
  }
  return r
}

/** Fichas con chip de sello de un día (actividades, comer, dormir, operadores y comercios). */
export function fichasDelDia(d: PlanDay): Ficha[] {
  return [
    ...d.items.map(fichaDeItem),
    ...(d.comer ?? []).map(fichaDeItem),
    ...(d.dormir ?? []).map(fichaDeItem),
    ...(d.operadores ?? []).map((c) => fichaDeComercio(c.negocio, c.producto)),
    ...(d.comercios ?? []).map((c) => fichaDeComercio(c.negocio, c.producto)),
  ]
}

/* ---------------------------------------------------------------- contexto */
const LeyendaCtx = createContext<() => void>(() => {})
export const useAbrirLeyenda = () => useContext(LeyendaCtx)
export const LeyendaProvider = ({ open, children }: { open: () => void; children: ReactNode }) => (
  <LeyendaCtx.Provider value={open}>{children}</LeyendaCtx.Provider>
)

/* -------------------------------------------------------------- componentes */
const ICONO_MODULO: Record<ModuloId, LucideIcon> = {
  origen: Fingerprint,
  sostenibilidad: Leaf,
  seguridad: ShieldCheck,
  accesibilidad: Accessibility,
}

/** Chip de estado global de la ficha (Sin verificar / RNT declarado). Abre la leyenda. */
export function SelloChip({ sello, X }: { sello: Sello; X: X }) {
  const abrir = useAbrirLeyenda()
  const declarado = sello.nivel > 0
  const rnt = /RNT\s*(\d+)/i.exec(sello.etiqueta)?.[1]
  const etiqueta = sello.nivel === 0 ? X.selloSin : rnt ? X.selloRnt(rnt) : sello.etiqueta
  const detalle = sello.nivel === 0 ? X.selloDetalle0 : X.selloDetalle1
  return (
    <button
      type="button"
      onClick={abrir}
      title={`${detalle} ${X.selloAbrirLeyenda}`}
      className={`inline-flex min-h-[24px] cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-semibold transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        declarado ? 'bg-sun/25 text-[#6B5000]' : 'bg-black/[0.06] text-cloud/75'
      }`}
    >
      {declarado ? <ShieldAlert className="h-3 w-3" aria-hidden /> : <ShieldQuestion className="h-3 w-3" aria-hidden />}
      {etiqueta}
    </button>
  )
}

/** Cuatro indicadores (uno por módulo) con el estado REAL de la ficha en cada uno. */
export function ModulosDots({ ficha, X, lang }: { ficha: Ficha; X: X; lang: Lang }) {
  const abrir = useAbrirLeyenda()
  const est = estadoModulos(ficha)
  // La nota del origen trae el texto en español del catálogo ("RNT 123 declarado"): se traduce aquí.
  const nota = (id: ModuloId) => {
    const n = est[id].nota
    if (id !== 'origen' || !n) return n
    const rnt = /RNT\s*(\d+)/i.exec(n)?.[1]
    return rnt ? X.selloRnt(rnt) : n
  }
  return (
    <button
      type="button"
      onClick={abrir}
      className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-full py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      aria-label={X.modulosAria(
        MODULOS.map((m) => `${X.modulo[m.id].nombre}: ${X.nivelNombre[est[m.id].nivel]}${nota(m.id) ? ` (${nota(m.id)})` : ''}`).join('. '),
      )}
    >
      {MODULOS.map((m) => {
        const e = est[m.id]
        const Icon = ICONO_MODULO[m.id]
        const on = e.nivel > 0
        return (
          <span
            key={m.id}
            title={`${X.modulo[m.id].nombre}: ${X.nivelNombre[e.nivel]}${nota(m.id) ? ` · ${nota(m.id)}` : ''}`}
            className="relative grid h-6 w-6 place-items-center rounded-full border"
            style={{
              borderColor: on ? m.color : 'rgba(51,56,46,0.22)',
              background: on ? `${m.color}${e.nivel >= 2 ? '' : '26'}` : 'transparent',
              color: on ? (e.nivel >= 2 ? '#fff' : m.color) : 'rgba(51,56,46,0.5)',
            }}
          >
            <Icon className="h-3 w-3" aria-hidden />
            {e.nivel >= 3 && <Check className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-white text-accent" strokeWidth={4} aria-hidden />}
          </span>
        )
      })}
      <span className="sr-only">{lang === 'es' ? 'Estado de los 4 módulos' : 'Status of the 4 modules'}</span>
    </button>
  )
}

/** Línea de resumen: "De N prestadores y lugares: 0 verificados · K con RNT declarado · …". */
export function ResumenSellosLinea({ res, X, compact = false }: { res: ResumenSellos; X: X; compact?: boolean }) {
  const abrir = useAbrirLeyenda()
  return (
    <p className={`leading-snug text-cloud/80 ${compact ? 'text-[0.68rem]' : 'text-[0.78rem]'}`}>
      <span className="font-semibold text-ink">{X.resumenDe(res.total)}</span>{' '}
      <span className="font-semibold text-ink">{X.resumenVerificados(res.verificados)}</span>
      {' · '}
      {X.resumenRnt(res.rnt)}
      {' · '}
      {X.resumenAcc(res.accDeclarada)}
      {!compact && (
        <>
          {' '}
          <button
            type="button"
            onClick={abrir}
            className="cursor-pointer font-semibold text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {X.resumenComoLeer}
          </button>
        </>
      )}
    </p>
  )
}

/* ------------------------------------------------------------------ leyenda */
const BARRA: Record<Nivel, string> = { 0: 'bg-black/15', 1: 'bg-sun', 2: 'bg-[#0EA5A0]', 3: 'bg-accent' }

export function SellosLeyenda({
  open,
  onClose,
  res,
  X,
  lang,
}: {
  open: boolean
  onClose: () => void
  res: ResumenSellos
  X: X
  lang: Lang
}) {
  const porModulo: Record<ModuloId, number> = {
    origen: res.rnt,
    sostenibilidad: 0,
    seguridad: 0,
    accesibilidad: res.accDeclarada,
  }
  return (
    <Modal open={open} onClose={onClose} title={X.leyendaTitulo} closeLabel={X.cerrar}>
      <div className="space-y-4 text-[0.84rem] leading-snug text-cloud/85">
        <p className="rounded-xl border border-sun/40 bg-sun/[0.14] px-3 py-2 text-[#5C4600]">
          <b>{X.leyendaHoyTitulo}</b> {X.leyendaHoy}
        </p>

        <section>
          <h3 className="mb-2 font-display text-[0.95rem] text-ink">{X.leyendaNiveles}</h3>
          <ol className="space-y-2">
            {NIVELES.map((n) => (
              <li key={n.n} className="flex gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-black/[0.06]">
                <span className="mt-1 flex shrink-0 gap-0.5" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={`h-4 w-1.5 rounded-sm ${i < n.n ? BARRA[n.n] : 'bg-black/10'}`} />
                  ))}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">
                    {n.n} · {X.nivelNombre[n.n]} <span className="font-normal text-cloud/65">— {X.nivelQuien[n.n]}</span>
                  </span>
                  <span className="block text-[0.78rem] text-cloud/75">{X.nivelDesc[n.n]}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h3 className="mb-2 font-display text-[0.95rem] text-ink">{X.leyendaModulos}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {MODULOS.map((m) => {
              const Icon = ICONO_MODULO[m.id]
              const n = porModulo[m.id]
              return (
                <li key={m.id} className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/[0.06]">
                  <span className="flex items-center gap-1.5 font-semibold" style={{ color: m.color }}>
                    <Icon className="h-4 w-4" aria-hidden /> {X.modulo[m.id].nombre}
                  </span>
                  <span className="block text-[0.76rem] italic text-cloud/70">{X.modulo[m.id].pregunta}</span>
                  <span className="mt-1 block text-[0.76rem] font-medium text-ink">
                    {X.leyendaEnTuPlan}: {m.id === 'origen' || m.id === 'accesibilidad' ? X.leyendaDeclarados(n, res.total) : X.leyendaSinEvidencia}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>

        <p className="text-[0.76rem] text-cloud/70">{X.leyendaNota}</p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <a
            href="/confianza"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[0.82rem] font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <ShieldCheck className="h-4 w-4" /> {X.leyendaConfianza} <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
          <a
            href="/verificar/DEMO-FINCA"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-accent/30 bg-white px-4 py-2 text-[0.82rem] font-semibold text-accent transition hover:bg-accent/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {X.leyendaEjemplo} <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
        </div>
        <p className="text-center text-[0.7rem] text-cloud/65">{lang === 'es' ? 'El expediente de ejemplo es ficticio y está rotulado como tal.' : 'The sample file is fictional and labeled as such.'}</p>
      </div>
    </Modal>
  )
}
