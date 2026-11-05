'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ArrowRight, Calendar, Coffee, Bird, Sofa, UtensilsCrossed, MapPin, Gauge, Clock, type LucideIcon } from 'lucide-react'
import { RUTAS, RUTAS_FECHA_INSTANTANEA, idsDeRuta, type Ruta } from '@/lib/rutas'
import { IMAGENES } from '@/lib/imagenes'
import Modal from './Modal'
import type { Lang, X } from './textos'

const ICONO: Record<Ruta['id'], LucideIcon> = { cafe: Coffee, silver: Sofa, aves: Bird, gastronomica: UtensilsCrossed }

/* Tiras de rutas temáticas en la portada: idea propia de Adisoft sobre fichas reales. */
export function RutasStrip({ lang, X, onPick }: { lang: Lang; X: X; onPick: (r: Ruta) => void }) {
  const [sel, setSel] = useState<Ruta | null>(null)
  return (
    <section aria-labelledby="rutas-titulo" className="mx-auto mt-7 w-full max-w-[880px]">
      <div className="mb-2 flex items-end justify-between gap-2 px-1">
        <div className="text-left">
          <h2 id="rutas-titulo" className="font-display text-[1.05rem] text-ink">{X.rutasTitulo}</h2>
          <p className="text-[0.76rem] text-cloud/70">{X.rutasSub}</p>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {RUTAS.map((r) => {
          const Icon = ICONO[r.id]
          const img = IMAGENES[r.cover]
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setSel(r)}
                className="group relative block h-[132px] w-full cursor-pointer overflow-hidden rounded-2xl text-left shadow-sm ring-1 ring-black/10 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                <Image src={img.src} alt="" fill sizes="(min-width:1024px) 210px, 45vw" className="object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/5" />
                <span className="absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-accent">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="absolute inset-x-0 bottom-0 p-2.5 text-white">
                  <span className="block font-display text-[0.95rem] leading-tight">{r.nombre[lang]}</span>
                  <span className="mt-0.5 block text-[0.68rem] text-white/85">{X.rutaDias(r.dias.length)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-1.5 px-1 text-left text-[0.66rem] text-cloud/65">
        {X.rutasNota}{' '}
        <a href="/creditos" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{X.creditosLink}</a>
      </p>

      <RutaSheet ruta={sel} lang={lang} X={X} onClose={() => setSel(null)} onPick={(r) => { setSel(null); onPick(r) }} />
    </section>
  )
}

function RutaSheet({
  ruta, lang, X, onClose, onPick,
}: {
  ruta: Ruta | null
  lang: Lang
  X: X
  onClose: () => void
  onPick: (r: Ruta) => void
}) {
  // Se conserva la última ruta mientras el diálogo se cierra, para no parpadear.
  const [last, setLast] = useState<Ruta | null>(null)
  if (ruta && ruta !== last) setLast(ruta)
  const r = ruta ?? last
  return (
    <Modal open={!!ruta} onClose={onClose} title={r ? r.nombre[lang] : ''} closeLabel={X.cerrar}>
      {r && (
        <div className="space-y-3 text-[0.84rem] leading-snug text-cloud/85">
          <div className="relative h-36 overflow-hidden rounded-2xl">
            <Image src={IMAGENES[r.cover].src} alt="" fill sizes="600px" className="object-cover" />
            <span className="absolute bottom-1 right-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[0.6rem] text-white/90">
              {IMAGENES[r.cover].autor} · {IMAGENES[r.cover].licencia}
            </span>
          </div>
          <p className="font-display text-[1rem] text-ink">{r.lema[lang]}</p>
          <p className="rounded-xl bg-sun/[0.14] px-3 py-2 text-[0.78rem] text-[#5C4600]">
            <b>{X.rutaSugerencia}</b> {r.porQue[lang]}
          </p>

          <ol className="space-y-2">
            {r.dias.map((d, i) => (
              <li key={i} className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/[0.06]">
                <p className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-accent">
                  <Calendar className="h-3.5 w-3.5" aria-hidden /> {X.dia} {i + 1} · <MapPin className="h-3 w-3" aria-hidden /> {d.municipio}
                </p>
                <ul className="mt-1 space-y-1">
                  {d.paradas.map((p) => (
                    <li key={p.id} className="text-[0.82rem] text-ink">
                      {p.titulo}
                      <span className="ml-1 inline-flex flex-wrap gap-1 align-middle">
                        {p.dificultad && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[0.64rem] font-semibold text-cloud/75"><Gauge className="h-2.5 w-2.5" aria-hidden />{p.dificultad}</span>
                        )}
                        {p.duracion && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[0.64rem] font-semibold text-cloud/75"><Clock className="h-2.5 w-2.5" aria-hidden />{p.duracion.trim()}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <p className="text-[0.7rem] text-cloud/65">{X.rutaFuente(idsDeRuta(r).length, RUTAS_FECHA_INSTANTANEA)}</p>
          {r.silver && <p className="text-[0.72rem] font-medium text-[#4F2370]">{X.rutaSilverAviso}</p>}

          <button
            type="button"
            onClick={() => onPick(r)}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-[0.95rem] font-semibold text-white shadow-md transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {X.rutaUsar} <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}
    </Modal>
  )
}
