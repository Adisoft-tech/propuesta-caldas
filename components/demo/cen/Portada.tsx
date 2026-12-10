'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import { Bell, HeartHandshake, ShieldCheck, Users } from 'lucide-react'
import { IMAGENES } from '@/lib/imagenes'
import { RUTAS, RUTAS_FECHA_INSTANTANEA, idsDeRuta, type Ruta } from '@/lib/rutas'
import Cabecera from '@/components/cen/Cabecera'
import type { X } from '../textos'
import Hoja from './Hoja'
import { Flecha } from './Preguntas'
import type { C, Lang } from './textos'
import { BTN_PRIMARIO, DISPLAY, Rotulo } from './ui'

/* Viaje guardado en este dispositivo: lo que la persona dejó a medias. */
export type ResumenViaje = {
  paso: string
  chips: string[]
  hayPlan: boolean
  cuando: string
  onContinuar: () => void
  onNuevo: () => void
}

const PROMESA_ICONO = [ShieldCheck, Bell, HeartHandshake]
const PROMESA_FONDO = ['bg-cen-verde', 'bg-cen-cielo', 'bg-cen-magenta']

export default function Portada({
  C, X, lang, derecha, resume, onEmpezar, onSilver, onPickRuta, onAcompanante,
}: {
  C: C
  X: X
  lang: Lang
  /** Controles de la cabecera (idioma, texto grande, ayuda). */
  derecha: ReactNode
  resume: ResumenViaje | null
  onEmpezar: () => void
  onSilver: () => void
  onPickRuta: (r: Ruta) => void
  onAcompanante: () => void
}) {
  const [ruta, setRuta] = useState<Ruta | null>(null)
  const [ultima, setUltima] = useState<Ruta | null>(null)
  if (ruta && ruta !== ultima) setUltima(ruta)
  const r = ruta ?? ultima
  return (
    <div>
      <section className="relative text-white">
        <Image src={IMAGENES['nevado-ruiz'].src} alt="" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-cen-bosque/55 to-cen-bosque/90" />
        <div className="relative">
          <Cabecera claro derecha={derecha} />
          <div className="mx-auto flex max-w-[1120px] flex-col gap-5 px-4 pb-16 pt-10 sm:px-8 sm:pb-[72px] sm:pt-16">
            <div className="flex max-w-[660px] flex-col gap-5">
              <h1 className="m-0 text-[2.5rem] font-black leading-[1.04] sm:text-[4rem]" style={{ ...DISPLAY, letterSpacing: '-0.015em' }}>
                {C.heroA} <span className="text-cen-sol">{C.heroB}</span>
              </h1>
              <p className="m-0 max-w-[34ch] text-xl leading-[1.55] text-white/95">{C.heroSub}</p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <button type="button" onClick={onEmpezar} className={`${BTN_PRIMARIO} shadow-[0_12px_32px_rgba(13,46,22,0.3)]`}>
                  {C.heroEmpezar} <Flecha />
                </button>
                <button
                  type="button"
                  onClick={onSilver}
                  className="inline-flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 text-base font-extrabold text-cen-verde-hover transition hover:bg-cen-seleccion"
                  style={DISPLAY}
                >
                  {C.heroSilver}
                </button>
              </div>
              <p className="m-0 text-[0.9375rem] text-white/90">{C.heroNota}</p>
            </div>
          </div>
        </div>
      </section>
      <div className="cen-franja" aria-hidden />

      <main className="mx-auto flex max-w-[1120px] flex-col gap-7 px-4 pb-16 pt-10 sm:px-8 sm:pt-14">
        {resume && (
          <section aria-labelledby="retomar-t" className="rounded-3xl border-2 border-cen-verde bg-cen-seleccion p-5 sm:p-6">
            <h2 id="retomar-t" className="m-0 text-2xl font-black" style={DISPLAY}>{C.retomarTitulo}</h2>
            <p className="mb-0 mt-1 text-lg text-cen-cuerpo">
              {resume.paso} {resume.hayPlan ? X.resumePlan : ''} {C.retomarCuando(resume.cuando)}
            </p>
            {resume.chips.length > 0 && (
              <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0" aria-label={X.previewTitulo}>
                {resume.chips.map((c) => (
                  <li key={c} className="rounded-full border border-cen-verde/40 bg-white px-3 py-1 text-base font-medium">{c}</li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="button" onClick={resume.onContinuar} className={BTN_PRIMARIO}>
                {C.retomarContinuar} <Flecha />
              </button>
              <button type="button" onClick={resume.onNuevo} className="inline-flex min-h-[56px] cursor-pointer items-center justify-center rounded-full border-2 border-cen-verde bg-white px-6 text-base font-extrabold text-cen-verde-hover hover:bg-cen-seleccion" style={DISPLAY}>
                {C.retomarNuevo}
              </button>
            </div>
            <p className="mb-0 mt-3 text-base text-cen-cuerpo">{C.retomarLocal}</p>
          </section>
        )}

        <div className="flex flex-col gap-2">
          <h2 className="m-0 text-[0.8125rem]"><Rotulo>{C.promesasRotulo}</Rotulo></h2>
          <p className="m-0 text-[1.75rem] font-black leading-[1.15] sm:text-4xl" style={DISPLAY}>{C.promesasTitulo}</p>
        </div>
        <ul className="m-0 grid list-none gap-10 p-0 md:grid-cols-3">
          {C.promesas.map((p, i) => {
            const Icono = PROMESA_ICONO[i]!
            return (
              <li key={p.t} className="flex flex-col gap-3">
                <span aria-hidden className={`grid h-14 w-14 place-content-center rounded-[18px] ${PROMESA_FONDO[i]}`}>
                  <Icono className={`h-6 w-6 ${i === 1 ? 'text-cen-texto' : 'text-white'}`} />
                </span>
                <h3 className="m-0 text-xl font-extrabold" style={DISPLAY}>{p.t}</h3>
                <p className="m-0 text-[1.0625rem] leading-[1.55] text-cen-suave">{p.d}</p>
              </li>
            )
          })}
        </ul>

        <section aria-labelledby="rutas-t" className="mt-4 flex flex-col gap-3.5">
          <h2 id="rutas-t" className="m-0 text-[0.8125rem]"><Rotulo>{C.rutasRotulo}</Rotulo></h2>
          <p className="m-0 text-base text-cen-suave">{C.rutasNota}</p>
          <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {RUTAS.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => setRuta(x)} className="flex w-full cursor-pointer flex-col gap-2.5 text-left">
                  <span className="relative block h-[140px] w-full overflow-hidden rounded-[18px] sm:h-[160px]">
                    <Image src={IMAGENES[x.cover].src} alt="" fill sizes="(min-width:1024px) 260px, 45vw" className="object-cover" />
                  </span>
                  <strong className="text-lg font-extrabold" style={DISPLAY}>{x.nombre[lang]}</strong>
                  <span className="text-[0.9375rem] text-cen-suave">{C.rutaVer(x.dias.length)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col items-start gap-1 border-t border-cen-linea pt-5">
          <button type="button" onClick={onAcompanante} className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-left text-base font-bold text-cen-verde-hover">
            <Users className="h-5 w-5 shrink-0" aria-hidden />
            <span className="underline underline-offset-4">{C.heroAcomp}</span>
          </button>
          <p className="m-0 text-[0.9375rem] text-cen-suave">{C.heroAcompHint}</p>
          <p className="m-0 mt-3 text-[0.9375rem] text-cen-suave">
            {C.fotosNota}{' '}
            <a href="/creditos" className="font-bold text-cen-verde-hover underline underline-offset-4">{C.fotosLink}</a>
          </p>
        </div>
      </main>

      <Hoja
        open={!!ruta}
        onClose={() => setRuta(null)}
        titulo={r ? r.nombre[lang] : ''}
        rotulo={X.rutasTitulo}
        cerrar={X.cerrar}
        pie={
          r && (
            <button type="button" onClick={() => { setRuta(null); onPickRuta(r) }} className={`${BTN_PRIMARIO} w-full`}>
              {X.rutaUsar} <Flecha />
            </button>
          )
        }
      >
        {r && (
          <div>
            <div className="relative h-44 overflow-hidden rounded-2xl sm:h-56">
              <Image src={IMAGENES[r.cover].src} alt="" fill sizes="720px" className="object-cover" />
            </div>
            <p className="mb-0 mt-1 text-xs text-cen-suave">{IMAGENES[r.cover].autor} · {IMAGENES[r.cover].licencia}</p>
            <h2 className="mb-0 mt-5 text-[2rem] font-black leading-tight" style={DISPLAY}>{r.nombre[lang]}</h2>
            <p className="mb-0 mt-2 text-lg text-cen-cuerpo">{r.lema[lang]}</p>
            <p className="mb-0 mt-3 rounded-xl bg-[#F1EFE5] px-4 py-3 text-base text-cen-cuerpo">
              <b>{X.rutaSugerencia}</b> {r.porQue[lang]}
            </p>
            {r.silver && <p className="mb-0 mt-3 text-base font-medium text-cen-cuerpo">{X.rutaSilverAviso}</p>}
            <ol className="m-0 mt-4 list-none p-0">
              {r.dias.map((d, i) => (
                <li key={i} className="border-t border-cen-linea py-4">
                  <h3 className="m-0 text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde" style={DISPLAY}>
                    {X.dia} {i + 1} · {d.municipio}
                  </h3>
                  <ul className="m-0 mt-2 list-none p-0">
                    {d.paradas.map((p) => (
                      <li key={p.id} className="py-1.5">
                        <strong className="block text-lg font-extrabold leading-snug" style={DISPLAY}>{p.titulo}</strong>
                        <span className="text-base text-cen-suave">{[p.dificultad, p.duracion?.trim()].filter(Boolean).join(' · ')}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <p className="mb-0 mt-2 text-sm text-cen-suave">{X.rutaFuente(idsDeRuta(r).length, RUTAS_FECHA_INSTANTANEA)}</p>
          </div>
        )}
      </Hoja>
    </div>
  )
}
