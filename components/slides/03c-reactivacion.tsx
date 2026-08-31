'use client'

import { motion } from 'framer-motion'
import { Store, Building2, Hotel, Newspaper, TrendingUp, type LucideIcon } from 'lucide-react'
import { SlideShell } from '@/components/ui/SlideShell'
import { Kicker, GradientText } from '@/components/ui/primitives'
import { fadeUp, popIn, stagger } from '@/lib/motion'

type Fuente = { icon: LucideIcon; nombre: string; entidad: string; dato: string }

const FUENTES: Fuente[] = [
  { icon: Store, nombre: 'Directorio de comercios afectados', entidad: 'Es natural ayudar a Caldas', dato: '71 comercios en 15 municipios' },
  { icon: Building2, nombre: 'Censo Único Empresarial', entidad: 'Confecámaras · Cámara de Comercio de Manizales por Caldas', dato: '48,4 % de las empresas afectadas, fuera de servicio' },
  { icon: Hotel, nombre: 'Balance hotelero', entidad: 'COTELCO Caldas', dato: 'Manizales: 4.500 de 7.100 camas habilitadas' },
  { icon: Newspaper, nombre: 'Monitoreo de prensa regional', entidad: 'La Patria · BC Noticias · Eje21', dato: 'Fundadores 80 % · Cable Plaza 50 % · Parque Caldas cerrado' },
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
        subregión, con datos ya publicados y citados. Y los itinerarios de{' '}
        <span className="font-medium text-ink">/demo</span> priorizan los municipios con más comercio
        afectado.
      </motion.p>

      <motion.div variants={stagger} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FUENTES.map(({ icon: Icon, nombre, entidad, dato }) => (
          <motion.div
            key={nombre}
            variants={popIn}
            className="flex flex-col gap-1.5 rounded-2xl border border-black/[0.08] bg-white p-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-bright/12 text-accent-bright">
                <Icon className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-accent">
                Conectada
              </span>
            </div>
            <p className="font-display text-[1.02rem] leading-tight text-ink">{nombre}</p>
            <p className="text-[0.8rem] leading-snug text-cloud/70">{entidad}</p>
            <p className="mt-0.5 text-[0.8rem] font-medium leading-snug text-accent-bright">{dato}</p>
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
          Cada valor se marca <span className="font-semibold text-ink">verificado</span> (dato puntual) o{' '}
          <span className="font-semibold text-ink">estimado</span> (cifra departamental). Los datos
          municipales finos de la Cámara y COTELCO se cargan como CSV a medida que se publican.
        </p>
      </motion.div>
    </SlideShell>
  )
}
