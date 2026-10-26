'use client'

import { motion } from 'framer-motion'
import { ShieldCheck, Flame, Fingerprint, Layers, type LucideIcon } from 'lucide-react'
import { SlideShell } from '@/components/ui/SlideShell'
import { Kicker, GradientText } from '@/components/ui/primitives'
import { fadeUp, popIn, stagger } from '@/lib/motion'

const PILARES: { icon: LucideIcon; titulo: string; texto: string }[] = [
  {
    icon: ShieldCheck,
    titulo: 'Sellos por evidencia',
    texto: 'Origen, sostenibilidad, seguridad y accesibilidad (turismo silver). Cuatro niveles: listado, declarado, documentado, verificado.',
  },
  {
    icon: Layers,
    titulo: 'Auditoría accesible',
    texto: 'Un documento acredita criterios de varios módulos y la auditoría de campo es de muestreo: sin sobrecostos para el prestador.',
  },
  {
    icon: Fingerprint,
    titulo: 'Anti-greenwashing',
    texto: 'El sello solo afirma lo que tiene evidencia vigente, publica lo que no afirma y tiene huella SHA-256 verificable.',
  },
  {
    icon: Flame,
    titulo: 'Seguridad del destino',
    texto: 'Boletín semanal del SGC sobre el Nevado del Ruiz en el itinerario, más operación post-sismo por municipio. Solo fuentes citadas.',
  },
]

export default function Slide() {
  return (
    <SlideShell ambient="grid" contentClassName="gap-7">
      <motion.div variants={fadeUp}>
        <Kicker>Sellos de confianza · Reto 3.3</Kicker>
      </motion.div>

      <motion.h2
        variants={fadeUp}
        className="max-w-[26ch] font-display text-3xl leading-[1.1] text-ink sm:text-4xl lg:text-[2.6rem]"
      >
        Confianza que se <GradientText>prueba</GradientText>, no se declara.
      </motion.h2>

      <motion.p variants={fadeUp} className="max-w-[70ch] text-lg leading-relaxed text-cloud/70">
        La misma plataforma suma un sistema de sellos verificables y una capa de seguridad del destino.
        Prototipo en <span className="font-medium text-ink">/confianza</span>: simulador de sellos,
        credenciales con QR en <span className="font-medium text-ink">/verificar</span> y aviso del
        volcán dentro del itinerario.
      </motion.p>

      <motion.div variants={stagger} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PILARES.map(({ icon: Icon, titulo, texto }) => (
          <motion.div
            key={titulo}
            variants={popIn}
            className="flex gap-3 rounded-2xl border border-black/[0.08] bg-white p-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-bright/12 text-accent-bright">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-[1.02rem] leading-tight text-ink">{titulo}</p>
              <p className="mt-1 text-[0.82rem] leading-snug text-cloud/70">{texto}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        variants={fadeUp}
        className="rounded-2xl border border-accent-bright/30 bg-accent-bright/[0.07] px-6 py-4 text-base leading-relaxed text-cloud/85"
      >
        Honestidad de base: hoy <span className="font-semibold text-ink">ningún prestador real está verificado</span>.
        Esa es la línea base del piloto, y el sello lo emite un tercero: Adisoft opera la plataforma.
      </motion.div>
    </SlideShell>
  )
}
