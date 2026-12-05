'use client'

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ExternalLink, Printer, X as XIcon } from 'lucide-react'
import { MARCA } from '@/lib/marca'
import { fmtMin } from '@/lib/territorio'
import type { PlanComercio, PlanDay, PlanItem, PlanResponse } from '@/lib/plan'
import type { SilverPrefs } from '@/lib/silver'
import Isotipo from '@/components/marca/Isotipo'
import { fichasDelDia, resumenSellos } from './SellosUI'
import { Atribucion } from './MarcaUI'
import type { Lang, X } from './textos'

/* Vista limpia e imprimible del plan aprobado: enlaces, avisos de seguridad con fuente,
   logística y comercios locales por apoyar. Se pinta en un portal para que, al imprimir,
   el CSS (.print-root en globals.css) oculte el resto de la página. */
function Fila({ it, X }: { it: PlanItem; X: X }) {
  const meta = [it.dificultad, it.duracion].filter(Boolean).join(' · ')
  return (
    <li className="print-avoid py-1 text-[0.95rem] leading-snug">
      {it.link ? (
        <a href={it.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-cen-verde-hover underline underline-offset-2">{it.title}</a>
      ) : (
        <span className="font-semibold text-ink">{it.title}</span>
      )}
      <span className="text-cen-suave"> — {it.tipo}{meta ? ` · ${meta}` : ''}</span>
      <br />
      <span className="text-[0.875rem] text-cen-suave">
        {it.lugar} ·{' '}
        <a href={it.mapsUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{X.llevarVerMapa}</a>
        {it.link && (<> · <a href={it.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{X.llevarFicha}</a></>)}
      </span>
    </li>
  )
}

function FilaComercio({ c }: { c: PlanComercio }) {
  return (
    <li className="print-avoid py-0.5 text-[0.95rem] leading-snug">
      {c.contacto ? (
        <a href={c.contacto} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#A3125F] underline underline-offset-2">{c.negocio}</a>
      ) : (
        <span className="font-semibold">{c.negocio}</span>
      )}
      <span className="text-cen-suave"> — {c.producto}</span>
    </li>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="mt-3">
      <h4 className="text-[0.875rem] font-bold uppercase tracking-[0.14em] text-cen-suave">{titulo}</h4>
      {children}
    </div>
  )
}

function Dia({ d, X, T }: { d: PlanDay; X: X; T: { eat: string; stay: string; act: string; dish: string; ops: string; dir: string } }) {
  const l = d.logistica
  const r = resumenSellos(fichasDelDia(d))
  return (
    <section className="print-avoid mt-5 rounded-2xl border border-black/10 p-4">
      <h3 className="font-display text-[1.15rem] leading-tight text-ink">
        {X.dia} {d.n} · {d.municipio}
        {d.subregion && <span className="text-[0.95rem] font-normal text-cen-suave"> · {d.subregion}</span>}
      </h3>
      {l && (l.traslado || l.altitud) && (
        <p className="mt-1 text-[0.875rem] text-cen-cuerpo">
          <b>{X.llevarLogistica}:</b>{' '}
          {l.traslado && X.logTraslado(l.traslado.desde, fmtMin(l.traslado.min), l.traslado.km)}
          {l.traslado && l.altitud && ' · '}
          {l.altitud && X.logAltitud(l.altitud.m.toLocaleString(X.locale))}
        </p>
      )}

      <Bloque titulo={X.llevarSeguridad}>
        {d.alertas && d.alertas.length > 0 ? (
          d.alertas.map((a) => (
            <p key={a.titulo} className="mt-1 rounded-lg bg-[#FFF1E0] px-3 py-2 text-[0.95rem] leading-snug text-[#6B3A08]">
              <b>{a.titulo}.</b> {a.texto}{' '}
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
                {X.confFuente(`${a.fuente} · ${a.fecha}`)}
              </a>
              {!a.enVivo && <> ({X.confUltimaLectura})</>}
            </p>
          ))
        ) : (
          <p className="text-[0.95rem] text-cen-cuerpo">{X.llevarSinAvisos}</p>
        )}
      </Bloque>

      {d.items.length > 0 && (
        <Bloque titulo={T.act}>
          <ul className="divide-y divide-black/[0.06]">{d.items.map((it, i) => <Fila key={i} it={it} X={X} />)}</ul>
        </Bloque>
      )}
      {d.plato && (
        <Bloque titulo={T.dish}>
          <p className="text-[0.95rem] leading-snug"><b>{d.plato.plato}</b> — {d.plato.nota}</p>
        </Bloque>
      )}
      {d.comer && d.comer.length > 0 && (
        <Bloque titulo={T.eat}><ul className="divide-y divide-black/[0.06]">{d.comer.map((it, i) => <Fila key={i} it={it} X={X} />)}</ul></Bloque>
      )}
      {d.dormir && d.dormir.length > 0 && (
        <Bloque titulo={T.stay}><ul className="divide-y divide-black/[0.06]">{d.dormir.map((it, i) => <Fila key={i} it={it} X={X} />)}</ul></Bloque>
      )}
      {((d.operadores?.length ?? 0) > 0 || (d.comercios?.length ?? 0) > 0) && (
        <Bloque titulo={X.llevarApoyar}>
          <ul>
            {[...(d.operadores ?? []), ...(d.comercios ?? [])].map((c, i) => <FilaComercio key={i} c={c} />)}
          </ul>
        </Bloque>
      )}
      <p className="mt-3 text-[0.875rem] text-cen-suave">
        {X.resumenDe(r.total)} {X.resumenVerificados(r.verificados)} · {X.resumenRnt(r.rnt)} · {X.resumenAcc(r.accDeclarada)}
      </p>
    </section>
  )
}

export default function PlanParaLlevar({
  plan, lang, X, prefs, T, onClose,
}: {
  plan: PlanResponse
  lang: Lang
  X: X
  prefs: SilverPrefs | null
  T: { eat: string; stay: string; act: string; dish: string; ops: string; dir: string }
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  /* <dialog> nativo en modo modal: el navegador deja inerte todo lo de detrás, atrapa el
     Tab dentro del diálogo y cierra con Esc (evento 'close'). Al cerrar, el foco vuelve a
     quien lo abrió: lo guardamos aquí porque el componente se desmonta sin llamar a close(). */
  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    const opener = document.activeElement as HTMLElement | null
    if (!d.open) d.showModal()
    closeRef.current?.focus()
    // El evento 'close' llega en una tarea aparte: si el diálogo ya se reabrió (StrictMode monta,
    // desmonta y vuelve a montar el efecto) ese evento es del cierre anterior y se ignora.
    const alCerrar = () => {
      if (!d.open) onCloseRef.current()
    }
    d.addEventListener('close', alCerrar)
    return () => {
      d.removeEventListener('close', alCerrar)
      if (d.open) d.close()
      if (opener?.isConnected) opener.focus?.()
    }
  }, [])

  const fecha = new Date().toLocaleDateString(X.locale, { day: 'numeric', month: 'long', year: 'numeric' })
  const res = resumenSellos(plan.days.flatMap(fichasDelDia))
  const munis = [...new Set(plan.days.map((d) => d.municipio))].join(', ')

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={X.llevarTitulo}
      lang={lang}
      className="print-root fixed inset-0 z-[60] m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-white p-0 text-ink backdrop:bg-transparent"
    >
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-black/10 bg-white/95 px-4 py-2.5 backdrop-blur">
        <p className="flex items-center gap-2 font-display text-[0.95rem]"><Isotipo className="h-7 w-7" /> {MARCA.nombre}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-cen-verde px-4 text-[0.95rem] font-semibold text-white transition hover:bg-cen-verde-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco focus-visible:ring-offset-2"
          >
            <Printer className="h-4 w-4" aria-hidden /> <span className="max-sm:hidden">{X.llevarImprimir}</span><span className="sm:hidden">PDF</span>
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={X.llevarCerrar}
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-black/10 bg-white transition hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <article className="mx-auto max-w-[760px] px-4 py-6 sm:px-6">
        <header className="border-b border-black/10 pb-4">
          <p className="flex items-center gap-2 text-[0.875rem] font-bold uppercase tracking-[0.14em] text-cen-verde-hover">
            <Isotipo className="h-6 w-6" /> {MARCA.nombre} · {MARCA.por}
          </p>
          <h2 className="mt-2 font-display text-[1.7rem] leading-tight">{X.llevarTitulo}</h2>
          <p className="mt-1 text-[0.9rem] text-cen-cuerpo">
            {X.resumenDias(plan.days.length)} · {munis}
          </p>
          <p className="text-[0.875rem] text-cen-suave">{X.llevarGenerado(fecha)}</p>
          {plan.intro && <p className="mt-2 text-[0.95rem] leading-snug">{plan.intro}</p>}
          <p className="mt-2 text-[0.95rem] leading-snug">
            <b>{X.confSellos}:</b> {X.resumenDe(res.total)} {X.resumenVerificados(res.verificados)} · {X.resumenRnt(res.rnt)} · {X.resumenAcc(res.accDeclarada)}
          </p>
          {plan.impacto && plan.impacto.comerciosAfectadosEnRuta > 0 && (
            <p className="mt-1 text-[0.95rem] leading-snug">
              <b>{X.confLocal}:</b> {X.confLocalGrande(plan.impacto.comerciosAfectadosEnRuta)} {X.confLocalSub(plan.impacto.municipiosAfectadosEnRuta)}.
            </p>
          )}
          {plan.note && <p className="mt-2 rounded-lg bg-black/[0.04] px-3 py-2 text-[0.95rem] leading-snug">{plan.note}</p>}
          {prefs && (
            <p className="mt-2 rounded-lg bg-[#8A3FC0]/[0.08] px-3 py-2 text-[0.95rem] leading-snug text-[#3F1D5C]">
              <b>{X.porQueNoSabemos}:</b> {X.porQueNoSabemosLista.join(' ')}
            </p>
          )}
        </header>

        {plan.days.map((d) => (
          <Dia key={d.n} d={d} X={X} T={T} />
        ))}

        <footer className="mt-6 space-y-2 border-t border-black/10 pt-3">
          <p className="text-[0.875rem] leading-snug text-cen-cuerpo">{X.llevarNoReserva}</p>
          <p className="text-[0.875rem]">
            <a href={plan.mapsAllUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-cen-verde-hover underline underline-offset-2">
              Google Maps <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          </p>
          <Atribucion lang={lang} />
        </footer>
      </article>
    </dialog>,
    document.body,
  )
}
