'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'
import { ArrowRight, Flame, HeartHandshake, ShieldCheck, Sofa, type LucideIcon } from 'lucide-react'
import { MARCA } from '@/lib/marca'
import { IMAGENES } from '@/lib/imagenes'
import type { Ruta } from '@/lib/rutas'
import Isotipo from '@/components/marca/Isotipo'
import { RutasStrip } from './RutasUI'
import type { Lang, X } from './textos'

/* Atribución discreta de datos: de dónde sale cada cosa, sin protagonismo. */
export function Atribucion({ lang, className = '' }: { lang: Lang; className?: string }) {
  const a = MARCA.atribucion[lang]
  return (
    <p className={`text-[0.68rem] leading-snug text-cloud/70 ${className}`}>
      {a.fichas} · {a.seguridad} · {a.directorio} · {a.fotos} (
      <a href="/creditos" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-accent">
        {a.creditos}
      </a>
      )
    </p>
  )
}

const ICONO_PROMESA: Record<string, LucideIcon> = { sellos: ShieldCheck, seguridad: Flame, local: HeartHandshake }

/* Portada: propuesta de valor en 5 segundos + las tres promesas + entradas rápidas. */
/* Viaje guardado en este dispositivo: lo que la persona dejó a medias. */
export type ResumenViaje = {
  /** "Ibas en el paso 4 de 8: Compañía." */
  paso: string
  /** Respuestas ya dadas, en texto corto. */
  chips: string[]
  hayPlan: boolean
  /** "hace 2 horas" */
  cuando: string
  onContinuar: () => void
  onNuevo: () => void
}

export function Portada({
  lang, X, onStart, onSilver, onPickRuta, onAcompanante, resume,
}: {
  lang: Lang
  X: X
  onStart: () => void
  onSilver: () => void
  onPickRuta: (r: Ruta) => void
  /** Quien ayuda a otra persona arma el plan y se lo envía (modo acompañante). */
  onAcompanante: () => void
  resume?: ResumenViaje | null
}) {
  const fotos = [IMAGENES['nevado-ruiz'], IMAGENES.chinchina, IMAGENES['laguna-nevados']] as const
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="my-auto w-full space-y-6 py-1 sm:space-y-7">
        {resume && (
          <section
            aria-label={X.resumeTitulo}
            className="rounded-2xl border border-trust/30 bg-trust-tint p-4 text-left shadow-sm sm:p-5"
          >
            <h2 className="font-display text-lg leading-tight text-ink sm:text-xl">{X.resumeTitulo}</h2>
            <p className="mt-1 text-[0.95rem] leading-snug text-ink">
              {resume.paso} {resume.hayPlan ? X.resumePlan : ''} <span className="text-cloud/80">{X.resumeGuardadoEl(resume.cuando)}</span>
            </p>
            {resume.chips.length > 0 && (
              <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label={X.previewTitulo}>
                {resume.chips.map((c) => (
                  <li key={c} className="rounded-full border border-trust/25 bg-white px-2.5 py-1 text-[0.8rem] font-medium text-ink">
                    {c}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={resume.onContinuar}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-7 py-3 text-base font-semibold text-white shadow-md transition hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                {X.resumeContinuar} <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={resume.onNuevo}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white px-6 py-3 text-base font-semibold text-ink transition hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                {X.resumeNuevo}
              </button>
            </div>
            <p className="mt-3 text-[0.78rem] leading-snug text-cloud/80">{X.resumeLocal}</p>
          </section>
        )}
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-8">
          <div className="text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full bg-trust-tint px-3 py-1 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-trust">
              <Isotipo className="h-5 w-5" /> {MARCA.nombre} <span className="font-medium normal-case tracking-normal text-trust">· {MARCA.por}</span>
            </p>
            <h1 className="mt-4 max-w-[18ch] font-display text-[2rem] leading-[1.08] text-ink sm:text-5xl lg:mx-0 mx-auto">
              {MARCA.eslogan[lang]}
            </h1>
            <p className="mx-auto mt-3 max-w-[50ch] text-[0.95rem] leading-relaxed text-cloud/80 sm:text-lg lg:mx-0">
              {MARCA.descripcion[lang]}
            </p>

            <div className="mt-6 flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
              <button
                type="button"
                onClick={onStart}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-8 py-3.5 text-base font-semibold text-white shadow-lg transition hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                {X.heroEmpezar} <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={onSilver}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#8A3FC0]/35 bg-white px-6 py-3 text-[0.95rem] font-semibold text-[#4F2370] transition hover:border-[#8A3FC0]/60 hover:bg-[#8A3FC0]/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
                aria-describedby="hero-silver-hint"
              >
                <Sofa className="h-5 w-5" aria-hidden /> {X.heroSilver}
              </button>
              {/* Antes solo estaba en title=; ahora lo lee el lector como descripción del botón. */}
              <span id="hero-silver-hint" className="sr-only">{X.heroSilverHint}</span>
            </div>
            <p className="mt-2.5 text-xs text-cloud/70 sm:text-sm">{X.heroTiempo}</p>
            <button
              type="button"
              onClick={onAcompanante}
              className="mt-3 inline-flex min-h-[2.75rem] cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-1 text-center text-[0.95rem] font-semibold text-trust underline underline-offset-4 transition hover:bg-trust-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:items-start lg:text-left"
            >
              <span>{X.heroAcomp}</span>
              <span className="text-sm font-normal text-cloud/80 no-underline">{X.heroAcompHint}</span>
            </button>

          </div>

          {/* Mosaico de fotos libres (Wikimedia Commons) */}
          <div className="hidden grid-cols-2 gap-2.5 lg:grid" aria-hidden>
            {fotos.map((f, i) => (
              <motion.div
                key={f.src}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i, duration: 0.4 }}
                className={`relative overflow-hidden rounded-2xl ring-1 ring-black/10 ${i === 0 ? 'col-span-2 h-[150px]' : 'h-[125px]'}`}
              >
                <Image src={f.src} alt="" fill sizes="220px" className="object-cover" priority={i === 0} />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Las tres promesas */}
        <ul className="grid gap-2.5 sm:grid-cols-3">
          {MARCA.promesas.map((p) => {
            const Icon = ICONO_PROMESA[p.id] ?? ShieldCheck
            return (
              <li key={p.id} className="rounded-2xl border border-trust/15 bg-white p-3.5 text-left shadow-sm">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-trust-tint text-trust">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-2 font-display text-[1rem] leading-tight text-ink">{p.titulo[lang]}</p>
                <p className="mt-1 text-[0.8rem] leading-snug text-cloud/80">{p.texto[lang]}</p>
              </li>
            )
          })}
        </ul>

        <RutasStrip lang={lang} X={X} onPick={onPickRuta} />
        <Atribucion lang={lang} className="text-center" />
      </div>
    </div>
  )
}
