'use client'

import { motion } from 'framer-motion'
import { Database, Store, Building2, Globe, Star, Newspaper, type LucideIcon } from 'lucide-react'
import { SlideShell } from '@/components/ui/SlideShell'
import { Kicker, GradientText } from '@/components/ui/primitives'
import { fadeUp, popIn, stagger } from '@/lib/motion'

type Fuente = { icon: LucideIcon; title: string; detail: string; tag: string }

const FUENTES: Fuente[] = [
  {
    icon: Database,
    title: 'Caldas es Natural · API pública',
    detail: 'Destinos, experiencias y prestadores: 266 fichas de Gastronomía, 375 de Alojamiento, 173 de Agencias.',
    tag: 'Base — ya operando',
  },
  {
    icon: Store,
    title: 'Es natural ayudar a Caldas',
    detail: 'Directorio público de 63 comercios afectados por el sismo del 10-ago-2026, en 14 municipios. Ya integrado en el demo.',
    tag: 'Compra local',
  },
  {
    icon: Building2,
    title: 'Cámaras de Comercio · censo post-sismo',
    detail: 'El censo de pérdidas por municipio que levantan las cámaras da la línea base de comercio formal afectado.',
    tag: 'Con convenio',
  },
  {
    icon: Globe,
    title: 'Webs y motores de reserva',
    detail: 'Páginas de hoteles y operadores, widgets de reserva y tarifarios públicos: señal de capacidad y disponibilidad.',
    tag: 'Señal de demanda',
  },
  {
    icon: Star,
    title: 'Reseñas y fichas de mapa',
    detail: 'Google Maps y redes: volumen y fecha de reseñas como proxy de afluencia y estacionalidad por municipio.',
    tag: 'Proxy de afluencia',
  },
  {
    icon: Newspaper,
    title: 'Fuentes gastronómicas documentadas',
    detail: 'Prensa regional y programa "Sabores de Caldas" de la Gobernación para anclar el plato típico de cada municipio.',
    tag: 'Con cita',
  },
]

export default function Slide() {
  return (
    <SlideShell ambient="grid" contentClassName="gap-8">
      <motion.div variants={fadeUp}>
        <Kicker>De dónde sale el dato</Kicker>
      </motion.div>

      <motion.h2
        variants={fadeUp}
        className="max-w-[24ch] font-display text-3xl leading-[1.1] text-ink sm:text-4xl lg:text-[2.75rem]"
      >
        Más allá del catálogo, sin salir de lo <GradientText>público</GradientText>.
      </motion.h2>

      <motion.div variants={stagger} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FUENTES.map(({ icon: Icon, title, detail, tag }) => (
          <motion.div
            key={title}
            variants={popIn}
            className="flex flex-col gap-2.5 rounded-2xl border border-black/[0.08] bg-white p-5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-bright/12 text-accent-bright">
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="font-display text-[1.05rem] leading-tight text-ink">{title}</h3>
            <p className="text-[0.82rem] leading-relaxed text-cloud/70">{detail}</p>
            <span className="mt-auto inline-flex w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-accent">
              {tag}
            </span>
          </motion.div>
        ))}
      </motion.div>

      <motion.p variants={fadeUp} className="max-w-[86ch] text-sm leading-relaxed text-cloud/60">
        Todas son fuentes abiertas o de convenio con entidades públicas. La capa las lee y las cruza; no scrapea
        datos privados ni compra bases de terceros.
      </motion.p>
    </SlideShell>
  )
}
