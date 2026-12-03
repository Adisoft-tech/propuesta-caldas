import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CircleAlert, ExternalLink, MapPin } from 'lucide-react'
import { MARCA } from '@/lib/marca'
import { leerPlanCompartido } from '@/lib/plan-compartido'
import type { PlanAlerta, PlanComercio, PlanDay, PlanItem } from '@/lib/plan'
import Isotipo from '@/components/marca/Isotipo'
import { Atribucion } from '@/components/demo/MarcaUI'
import AyudaHumana from '@/components/demo/AyudaHumana'
import ImprimirBoton from '@/components/plan/ImprimirBoton'

/* ============================================================================
 * Vista pública de un plan compartido (TER-55)
 * ----------------------------------------------------------------------------
 * Se abre desde el enlace del chat: solo lectura, pensada para el celular, letra
 * grande y sin pedir registro ni correo. Muestra lo que el servidor firmó al armar
 * el plan (lugares, avisos de seguridad con su fuente, comercio local). No indexable.
 * ==========================================================================*/

export const dynamic = 'force-dynamic'

const TXT = {
  es: {
    titulo: 'Tu plan de viaje por Caldas',
    dias: (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`,
    dia: 'Día',
    aviso: 'Aviso de seguridad',
    fuente: 'Fuente',
    ultima: 'Esta es la última lectura que tenemos y puede no estar al día. Revisa la fuente antes de salir.',
    queHacer: 'Qué hacer',
    plato: 'Plato típico',
    comer: 'Dónde comer',
    dormir: 'Dónde dormir',
    operadores: 'Operadores de turismo afectados por el sismo',
    comercios: 'Comercio local para apoyar',
    comoLlegar: 'Cómo llegar',
    verFicha: 'Ver ficha',
    imprimir: 'Imprimir o guardar en PDF',
    propio: 'Armar mi propio plan',
    limite: 'Este plan no reserva ni cotiza: coordina precio y disponibilidad con cada prestador.',
    cerrado: 'Dice estar cerrado',
  },
  en: {
    titulo: 'Your travel plan for Caldas',
    dias: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
    dia: 'Day',
    aviso: 'Safety notice',
    fuente: 'Source',
    ultima: 'This is the latest reading we have and it may be out of date. Check the source before you go.',
    queHacer: 'What to do',
    plato: 'Typical dish',
    comer: 'Where to eat',
    dormir: 'Where to stay',
    operadores: 'Tour operators hit by the quake',
    comercios: 'Local business to support',
    comoLlegar: 'Directions',
    verFicha: 'See listing',
    imprimir: 'Print or save as PDF',
    propio: 'Build my own plan',
    limite: 'This plan does not book or quote: confirm price and availability with each provider.',
    cerrado: 'Says it is closed',
  },
} as const

type Params = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params
  const c = await leerPlanCompartido(id)
  const base: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' }
  if (!c) return { ...base, title: `Plan de viaje · ${MARCA.nombre}` }
  const t = TXT[c.lang]
  const munis = [...new Set(c.plan.days.map((d) => d.municipio))].join(', ')
  return {
    ...base,
    title: `${t.titulo} · ${MARCA.nombre}`,
    description: `${t.dias(c.plan.days.length)}: ${munis}.`,
    openGraph: { title: `${t.titulo} (${t.dias(c.plan.days.length)})`, description: munis, siteName: MARCA.nombre },
  }
}

const H3 = 'mt-5 text-sm font-bold uppercase tracking-[0.1em] text-cloud/80'

function Fila({ it, t }: { it: PlanItem; t: (typeof TXT)['es'] | (typeof TXT)['en'] }) {
  const meta = [it.dificultad, it.duracion].filter(Boolean).join(' · ')
  return (
    <li className="border-b border-black/[0.06] py-3 last:border-0">
      <p className="text-[1.125rem] font-semibold leading-snug text-ink">{it.title}</p>
      <p className="text-base text-cloud/85">
        {it.tipo}
        {meta ? ` · ${meta}` : ''}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
        <a
          href={it.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-base font-semibold text-accent underline underline-offset-4"
        >
          <MapPin className="h-4 w-4" aria-hidden /> {t.comoLlegar}
        </a>
        {it.link && (
          <a
            href={it.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-base font-semibold text-accent underline underline-offset-4"
          >
            <ExternalLink className="h-4 w-4" aria-hidden /> {t.verFicha}
          </a>
        )}
      </div>
    </li>
  )
}

function FilaComercio({ c, t }: { c: PlanComercio; t: (typeof TXT)['es'] | (typeof TXT)['en'] }) {
  return (
    <li className="py-1.5 text-base leading-snug">
      {c.contacto ? (
        <a href={c.contacto} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline underline-offset-4">
          {c.negocio}
        </a>
      ) : (
        <span className="font-semibold text-ink">{c.negocio}</span>
      )}
      <span className="text-cloud/85"> — {c.producto}</span>
      {c.cerrado && <span className="text-cloud/85"> ({t.cerrado})</span>}
    </li>
  )
}

function Alerta({ a, t }: { a: PlanAlerta; t: (typeof TXT)['es'] | (typeof TXT)['en'] }) {
  const alDia = a.enVivo !== false && a.vigente !== false
  return (
    <div role="note" className="rounded-2xl border border-[#E8871E]/45 bg-[#E8871E]/[0.1] px-4 py-3.5">
      <p className="flex items-start gap-2 text-[1.125rem] font-semibold leading-snug text-[#6B3A08]">
        <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {t.aviso}: {a.titulo}
      </p>
      <p className="mt-1 text-base leading-relaxed text-[#6B3A08]">{a.texto}</p>
      <p className="mt-1 text-base text-[#6B3A08]">
        {t.fuente}:{' '}
        <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
          {a.fuente}
        </a>{' '}
        · {a.fecha}
      </p>
      {!alDia && <p className="mt-1 text-base font-medium text-[#6B3A08]">{t.ultima}</p>}
    </div>
  )
}

function Dia({ d, n, t }: { d: PlanDay; n: number; t: (typeof TXT)['es'] | (typeof TXT)['en'] }) {
  const alertas = d.alertas ?? []
  return (
    <section aria-labelledby={`dia-${n}`} className="rounded-3xl border border-black/[0.08] bg-white px-4 py-5 sm:px-6">
      <h2 id={`dia-${n}`} className="font-display text-2xl leading-tight text-ink">
        {t.dia} {n} · {d.municipio}
      </h2>
      {d.subregion && <p className="text-base text-cloud/85">{d.subregion}</p>}
      {d.narrative && <p className="mt-2 text-[1.125rem] leading-relaxed text-ink">{d.narrative}</p>}

      {alertas.length > 0 && (
        <div className="mt-3 space-y-2.5">
          {alertas.map((a, i) => (
            <Alerta key={i} a={a} t={t} />
          ))}
        </div>
      )}

      {d.items.length > 0 && (
        <>
          <h3 className={H3}>{t.queHacer}</h3>
          <ul>{d.items.map((it, i) => <Fila key={`${it.title}-${i}`} it={it} t={t} />)}</ul>
        </>
      )}
      {d.plato && (
        <>
          <h3 className={H3}>{t.plato}</h3>
          <p className="mt-1 text-[1.125rem] leading-relaxed text-ink">
            <b>{d.plato.plato}</b> — {d.plato.nota}
          </p>
        </>
      )}
      {(d.comer ?? []).length > 0 && (
        <>
          <h3 className={H3}>{t.comer}</h3>
          <ul>{d.comer!.map((it, i) => <Fila key={`${it.title}-${i}`} it={it} t={t} />)}</ul>
        </>
      )}
      {(d.dormir ?? []).length > 0 && (
        <>
          <h3 className={H3}>{t.dormir}</h3>
          <ul>{d.dormir!.map((it, i) => <Fila key={`${it.title}-${i}`} it={it} t={t} />)}</ul>
        </>
      )}
      {(d.operadores ?? []).length > 0 && (
        <>
          <h3 className={H3}>{t.operadores}</h3>
          <ul>{d.operadores!.map((c, i) => <FilaComercio key={`${c.negocio}-${i}`} c={c} t={t} />)}</ul>
        </>
      )}
      {(d.comercios ?? []).length > 0 && (
        <>
          <h3 className={H3}>{t.comercios}</h3>
          <ul>{d.comercios!.map((c, i) => <FilaComercio key={`${c.negocio}-${i}`} c={c} t={t} />)}</ul>
        </>
      )}
    </section>
  )
}

export default async function Page({ params }: Params) {
  const { id } = await params
  const c = await leerPlanCompartido(id)
  if (!c) notFound() // 404 real; app/p/[id]/not-found.tsx muestra el mensaje amable
  const lang = c.lang
  const t = TXT[lang]

  return (
    <div lang={lang} className="min-h-screen bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex items-center gap-2.5">
          <Isotipo className="h-10 w-10" />
          <div className="leading-tight">
            <p className="font-display text-lg text-ink">{MARCA.nombre}</p>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-cloud/80">{MARCA.por}</p>
          </div>
        </header>

          <main className="mt-6">
            <h1 className="font-display text-3xl leading-tight text-ink sm:text-4xl">{t.titulo}</h1>
            <p className="mt-1 text-[1.125rem] text-cloud/85">
              {t.dias(c.plan.days.length)} · {[...new Set(c.plan.days.map((d) => d.municipio))].join(', ')}
            </p>

            <div className="mt-5 space-y-4">
              {c.plan.days.map((d, i) => (
                <Dia key={i} d={d} n={i + 1} t={t} />
              ))}
            </div>

            <p className="mt-5 text-base leading-relaxed text-cloud/85">{t.limite}</p>

            <div className="mt-5 flex flex-col gap-2.5 print:hidden">
              <ImprimirBoton texto={t.imprimir} />
              <AyudaHumana lang={lang} />
              <a
                href="/"
                className="inline-flex min-h-[3rem] w-full items-center justify-center rounded-full bg-accent px-6 py-3 text-base font-semibold text-white transition hover:bg-accent-hover"
              >
                {t.propio}
              </a>
            </div>
          </main>

        <Atribucion lang={lang} className="mt-8 text-center" />
      </div>
    </div>
  )
}
