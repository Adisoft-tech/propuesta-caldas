'use client'

import { Flame, HeartHandshake, Route as RouteIcon, ShieldCheck, Sofa, type LucideIcon } from 'lucide-react'
import type { PlanAlerta, PlanResponse } from '@/lib/plan'
import { fmtMin } from '@/lib/territorio'
import type { SilverPrefs } from '@/lib/silver'
import { fichasDelDia, resumenSellos, type ResumenSellos } from './SellosUI'
import type { X } from './textos'

type Tono = 'trust' | 'warn' | 'local' | 'silver'
const TONO: Record<Tono, { chip: string; ring: string }> = {
  trust: { chip: 'bg-trust-tint text-trust', ring: 'border-trust/20' },
  warn: { chip: 'bg-[#E8871E]/[0.18] text-[#7A4208]', ring: 'border-[#E8871E]/35' },
  local: { chip: 'bg-magenta/[0.12] text-[#A3125F]', ring: 'border-magenta/25' },
  silver: { chip: 'bg-[#8A3FC0]/[0.12] text-[#4F2370]', ring: 'border-[#8A3FC0]/25' },
}

function Tile({
  icon: Icon, tono, titulo, grande, sub, children, onClick,
}: {
  icon: LucideIcon
  tono: Tono
  titulo: string
  grande: string
  sub?: string
  children?: React.ReactNode
  onClick?: () => void
}) {
  const body = (
    <>
      <span className="flex items-center gap-1.5">
        <span className={`grid h-6 w-6 place-items-center rounded-lg ${TONO[tono].chip}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden />
        </span>
        <span className="text-[0.64rem] font-bold uppercase tracking-[0.12em] text-cloud/75">{titulo}</span>
      </span>
      <span className="mt-1.5 block font-display text-[0.98rem] leading-tight text-ink">{grande}</span>
      {sub && <span className="mt-0.5 block text-[0.72rem] leading-snug text-cloud/75">{sub}</span>}
      {children}
    </>
  )
  const cls = `block rounded-2xl border bg-white p-3 text-left ${TONO[tono].ring}`
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} w-full cursor-pointer transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/* "Tu plan con confianza": seguridad, sellos, compra local y (silver) aptitud, de un vistazo.
   Todo sale de datos que ya trae el plan; nada se calcula con supuestos nuevos. */
export default function ConfianzaResumen({
  plan, prefs, X, onLeyenda, onPorQue,
}: {
  plan: PlanResponse
  prefs: SilverPrefs | null
  X: X
  onLeyenda: () => void
  onPorQue: () => void
}) {
  const alertas = [...new Map(plan.days.flatMap((d) => d.alertas ?? []).map((a) => [a.titulo, a])).values()] as PlanAlerta[]
  const al = alertas[0]
  // Resumen de sellos con la misma lógica de la leyenda (incluye operadores y comercios).
  const res: ResumenSellos = resumenDelPlan(plan)
  const exps = plan.days.flatMap((d) => d.items.filter((i) => i.kind === 'experiencia'))
  const facil = exps.filter((i) => (i.dificultad ?? '').toLowerCase().startsWith('f')).length
  const trs = plan.days.flatMap((d) => (d.logistica?.traslado ? [d.logistica.traslado.min] : []))
  const maxTr = trs.length ? Math.max(...trs) : null
  const imp = plan.impacto

  return (
    <section aria-label={X.confTitulo} className="rounded-3xl border border-trust/20 bg-trust-tint/50 p-3">
      <div className="mb-2 flex items-start gap-2 px-1">
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-trust text-white">
          <ShieldCheck className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-[1.02rem] leading-tight text-ink">{X.confTitulo}</h3>
          <p className="text-[0.72rem] leading-snug text-cloud/75">{X.confSub}</p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {/* Seguridad */}
        {al ? (
          <Tile icon={Flame} tono="warn" titulo={X.confSeguridad} grande={`${X.confAvisoVigente}: ${al.titulo.replace(/^Volcán Nevado del Ruiz · /, '')}`}>
            <span className="mt-0.5 block text-[0.72rem] leading-snug text-cloud/80">
              <a href={al.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
                {X.confFuente(`SGC · ${al.fecha}`)}
              </a>
              {!al.enVivo && <span> ({X.confUltimaLectura})</span>}
            </span>
          </Tile>
        ) : (
          <Tile icon={Flame} tono="trust" titulo={X.confSeguridad} grande={X.confSinAviso} sub={X.confSinAvisoSub} />
        )}

        {/* Sellos */}
        <Tile
          icon={ShieldCheck}
          tono="trust"
          titulo={X.confSellos}
          grande={X.confSellosGrande(res.verificados)}
          sub={X.confSellosSub(res.rnt, res.total)}
          onClick={onLeyenda}
        >
          <span className="mt-1 block text-[0.7rem] font-semibold text-accent underline underline-offset-2">{X.confVerSellos}</span>
        </Tile>

        {/* Compra local */}
        {imp && imp.comerciosAfectadosEnRuta > 0 ? (
          <Tile icon={HeartHandshake} tono="local" titulo={X.confLocal} grande={X.confLocalGrande(imp.comerciosAfectadosEnRuta)} sub={X.confLocalSub(imp.municipiosAfectadosEnRuta)}>
            <a href="/reactivacion" target="_blank" rel="noopener noreferrer" className="mt-1 block text-[0.7rem] font-semibold text-[#A3125F] underline underline-offset-2">
              {X.confLocalVer}
            </a>
          </Tile>
        ) : (
          <Tile icon={HeartHandshake} tono="local" titulo={X.confLocal} grande={X.confLocalNinguno} sub={X.confLocalNingunoSub} />
        )}

        {/* Aptitud silver o traslados */}
        {prefs && exps.length > 0 ? (
          <Tile icon={Sofa} tono="silver" titulo={X.confApto} grande={X.confAptoGrande(facil, exps.length)} sub={X.confAptoSub} onClick={onPorQue} />
        ) : maxTr != null ? (
          <Tile icon={RouteIcon} tono="trust" titulo={X.confRuta} grande={X.confRutaGrande(fmtMin(maxTr))} sub={X.confRutaSub} />
        ) : (
          <Tile icon={RouteIcon} tono="trust" titulo={X.confRuta} grande={X.confRutaUno} sub={X.confRutaUnoSub} />
        )}
      </div>
    </section>
  )
}

function resumenDelPlan(plan: PlanResponse): ResumenSellos {
  return resumenSellos(plan.days.flatMap(fichasDelDia))
}
