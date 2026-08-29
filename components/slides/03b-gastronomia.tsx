'use client'

import { motion } from 'framer-motion'
import { UtensilsCrossed, TrendingUp, HeartHandshake, type LucideIcon } from 'lucide-react'
import { SlideShell } from '@/components/ui/SlideShell'
import { Kicker, GradientText, Card } from '@/components/ui/primitives'
import { fadeUp, stagger } from '@/lib/motion'

type Block = { icon: LucideIcon; title: string; body: string; foot: string }

const BLOCKS: Block[] = [
  {
    icon: UtensilsCrossed,
    title: 'Gastronomía por municipio',
    body: 'Cada municipio suma su plato típico documentado —del pionono de Aguadas a la macana de Salamina o el viudo de pescado de La Dorada— y sus fichas reales de restaurantes y cafés del catálogo.',
    foot: '27 municipios · plato típico + fichas de Gastronomía',
  },
  {
    icon: TrendingUp,
    title: 'Señales de demanda para hoteles y operadores',
    body: 'Un agente lee lo que ya es público —webs de hoteles y operadores, motores de reserva, reseñas, redes— y estima presión de demanda y ocupación por municipio y temporada. Son estimaciones, no cifras oficiales.',
    foot: 'Alojamiento y agencias del catálogo + señales web',
  },
  {
    icon: HeartHandshake,
    title: 'Directorio del sismo integrado',
    body: 'Los comercios de "Es natural ayudar a Caldas" —afectados por el sismo del 10 de agosto— se cruzan con el itinerario: el visitante ve a quién comprarle en cada municipio que visita.',
    foot: '63 comercios en 14 municipios · compra local',
  },
]

export default function Slide() {
  return (
    <SlideShell ambient="mesh" contentClassName="justify-center gap-8">
      <motion.div variants={fadeUp}>
        <Kicker>La capa se amplía</Kicker>
      </motion.div>

      <motion.h2
        variants={fadeUp}
        className="max-w-[26ch] font-display text-4xl leading-[1.08] text-ink sm:text-5xl"
      >
        Del destino al <GradientText>plato</GradientText> y a la economía del visitante.
      </motion.h2>

      <motion.p variants={fadeUp} className="max-w-[64ch] text-lg leading-relaxed text-cloud/70">
        La misma capa de sólo lectura, con tres frentes nuevos: qué comer en cada municipio, qué dicen las
        señales de demanda de hoteles y operadores, y a quién apoyar en el comercio local.
      </motion.p>

      <motion.div variants={stagger} className="grid gap-5 md:grid-cols-3">
        {BLOCKS.map(({ icon: Icon, title, body, foot }) => (
          <Card key={title} className="flex flex-col gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent-bright/25 bg-accent/30 text-accent-bright">
              <Icon size={24} />
            </span>
            <h3 className="font-display text-xl leading-tight text-ink">{title}</h3>
            <p className="text-sm leading-relaxed text-cloud/70">{body}</p>
            <p className="mt-auto text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-accent-bright/80">
              {foot}
            </p>
          </Card>
        ))}
      </motion.div>

      <motion.p variants={fadeUp} className="max-w-[80ch] text-sm leading-relaxed text-cloud/60">
        El plato típico de cada municipio es un dato curado con fuentes citadas; el resto sale del catálogo y de
        fuentes públicas. Ni una cifra inventada.
      </motion.p>
    </SlideShell>
  )
}
