'use client'

import { motion } from 'framer-motion'
import { UtensilsCrossed, BedDouble, HeartHandshake, TrendingUp, type LucideIcon } from 'lucide-react'
import { SlideShell } from '@/components/ui/SlideShell'
import { Kicker, GradientText } from '@/components/ui/primitives'
import { fadeUp, popIn, stagger } from '@/lib/motion'

type Task = { icon: LucideIcon; title: string; items: string[] }

const TASKS: Task[] = [
  {
    icon: UtensilsCrossed,
    title: 'Gastronomía por municipio',
    items: [
      'lib/gastronomia.ts: 27 municipios, plato típico + fuentes citadas',
      'API /plan: categorias_servicios=18 (Gastronomía) por zona',
      'Demo: bloque "Plato típico" + "Dónde comer" en la tarjeta del día',
    ],
  },
  {
    icon: BedDouble,
    title: 'Alojamiento',
    items: [
      'API /plan: categorias_servicios=19 (Alojamiento) por zona',
      'Demo: sección "Dónde dormir" con fichas reales e imagen',
    ],
  },
  {
    icon: HeartHandshake,
    title: 'Directorio del sismo',
    items: [
      'lib/comercios-sismo.ts: 63 fichas de esnaturalayudaracaldas.com',
      'Cruce por slug de municipio con el itinerario',
      'Demo: bloque "Comercios afectados por el sismo" con contacto',
    ],
  },
  {
    icon: TrendingUp,
    title: 'Agente de señales de demanda',
    items: [
      'Ingesta de webs/reservas/reseñas de hoteles y operadores',
      'Estimación de ocupación y estacionalidad por municipio',
      'Salida al tablero: estimaciones etiquetadas, nunca cifra oficial',
    ],
  },
]

export default function Slide() {
  return (
    <SlideShell ambient="grid" contentClassName="gap-7">
      <motion.div variants={fadeUp}>
        <Kicker>Nueva capa · gastronomía y demanda</Kicker>
      </motion.div>

      <motion.h2
        variants={fadeUp}
        className="max-w-[26ch] font-display text-3xl leading-[1.1] text-ink sm:text-4xl lg:text-[2.4rem]"
      >
        Cuatro frentes sobre el <GradientText>motor que ya existe</GradientText>.
      </motion.h2>

      <motion.div variants={stagger} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TASKS.map(({ icon: Icon, title, items }) => (
          <motion.div
            key={title}
            variants={popIn}
            className="flex flex-col gap-2.5 rounded-2xl border border-black/[0.08] bg-white p-5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-bright/12 text-accent-bright">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-[1.05rem] text-ink">{title}</h3>
            </div>
            <ul className="flex flex-col gap-1.5">
              {items.map((it) => (
                <li key={it} className="flex gap-2 text-[0.8rem] leading-snug text-cloud/75">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-bright" />
                  {it}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </motion.div>

      <motion.p variants={fadeUp} className="max-w-[84ch] text-sm leading-relaxed text-cloud/60">
        Costo marginal por municipio cercano a cero: el trabajo está en el motor y en las fuentes, no en repetir
        27 veces. La gastronomía y el directorio del sismo ya están en el prototipo.
      </motion.p>
    </SlideShell>
  )
}
