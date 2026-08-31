'use client'

import { motion } from 'framer-motion'
import { Store, Building2, Hotel, Landmark, ClipboardList, TrendingUp, type LucideIcon } from 'lucide-react'
import { SlideShell } from '@/components/ui/SlideShell'
import { Kicker, GradientText, Card } from '@/components/ui/primitives'
import { fadeUp, popIn, stagger } from '@/lib/motion'

type Fuente = { icon: LucideIcon; nombre: string; entidad: string; estado: 'conectada' | 'pendiente' }

const FUENTES: Fuente[] = [
  { icon: Store, nombre: 'Comercios afectados', entidad: 'Directorio "Es natural ayudar a Caldas" · 71 fichas', estado: 'conectada' },
  { icon: Building2, nombre: 'Censo de pérdidas y empleo', entidad: 'Cámara de Comercio de Manizales por Caldas', estado: 'pendiente' },
  { icon: Hotel, nombre: 'Ocupación hotelera', entidad: 'COTELCO Caldas', estado: 'pendiente' },
  { icon: Landmark, nombre: 'Recaudo de Industria y Comercio', entidad: 'Secretarías de Hacienda municipales', estado: 'pendiente' },
  { icon: ClipboardList, nombre: 'Encuesta al prestador', entidad: 'Secretaría de Turismo de Caldas', estado: 'pendiente' },
  { icon: TrendingUp, nombre: 'Demanda turística enrutada', entidad: 'Caldas es Natural · /demo', estado: 'pendiente' },
]

export default function Slide() {
  return (
    <SlideShell ambient="grid" contentClassName="gap-7">
      <motion.div variants={fadeUp}>
        <Kicker>Índice de reactivación</Kicker>
      </motion.div>

      <motion.h2
        variants={fadeUp}
        className="max-w-[26ch] font-display text-3xl leading-[1.1] text-ink sm:text-4xl lg:text-[2.6rem]"
      >
        Un tablero que mide cómo <GradientText>vuelve a levantarse</GradientText> el comercio.
      </motion.h2>

      <motion.p variants={fadeUp} className="max-w-[70ch] text-lg leading-relaxed text-cloud/70">
        Tras el sismo del 10 de agosto, la misma plataforma sigue la reactivación por municipio y
        subregión. Se calcula con los datos disponibles y declara su cobertura; ningún indicador se
        rellena con supuestos. Y los itinerarios de <span className="font-medium text-ink">/demo</span>{' '}
        priorizan los municipios con más comercio afectado.
      </motion.p>

      <motion.div variants={stagger} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FUENTES.map(({ icon: Icon, nombre, entidad, estado }) => (
          <motion.div
            key={nombre}
            variants={popIn}
            className="flex flex-col gap-1.5 rounded-2xl border border-black/[0.08] bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-bright/12 text-accent-bright">
                <Icon className="h-5 w-5" />
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] ${
                  estado === 'conectada' ? 'bg-accent/12 text-accent' : 'bg-black/[0.06] text-cloud/55'
                }`}
              >
                {estado === 'conectada' ? 'Conectada' : 'Pendiente'}
              </span>
            </div>
            <p className="font-display text-[1.02rem] leading-tight text-ink">{nombre}</p>
            <p className="text-[0.8rem] leading-snug text-cloud/70">{entidad}</p>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        variants={fadeUp}
        className="flex items-start gap-4 rounded-2xl border border-accent-bright/30 bg-accent-bright/[0.07] px-6 py-4"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-bright/15 text-accent-bright">
          <TrendingUp className="h-6 w-6" />
        </span>
        <p className="text-base leading-relaxed text-cloud/85">
          <span className="font-semibold text-ink">Cada entidad conecta su dato dejando un CSV</span> —
          sin tocar código. El índice se enciende al ritmo de las fuentes; hoy corre sobre el directorio
          público de comercios afectados.
        </p>
      </motion.div>
    </SlideShell>
  )
}
