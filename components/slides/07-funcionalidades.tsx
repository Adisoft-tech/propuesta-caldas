'use client'

import { motion } from 'framer-motion'
import {
  ClipboardList,
  Route,
  MessageCircle,
  MapPin,
  Languages,
  UtensilsCrossed,
  BedDouble,
  HeartHandshake,
  TrendingUp,
  Briefcase,
  Mail,
  CalendarPlus,
  Accessibility,
  ShieldCheck,
  Flame,
  type LucideIcon,
} from 'lucide-react'
import { SlideShell } from '@/components/ui/SlideShell'
import { Kicker, GradientText } from '@/components/ui/primitives'
import { fadeUp, popIn, stagger } from '@/lib/motion'

const FUNCIONES: { icon: LucideIcon; text: string }[] = [
  { icon: ClipboardList, text: 'Perfil en pocas preguntas, sin registro, con vista previa viva' },
  { icon: Accessibility, text: 'Modo silver: ritmo, movilidad, traslados cortos y texto grande' },
  { icon: Route, text: 'Itinerarios de 2 a 12 días: mover, cambiar un día y deshacer' },
  { icon: UtensilsCrossed, text: 'Plato típico y restaurantes por municipio' },
  { icon: BedDouble, text: 'Dónde dormir con fichas reales del catálogo' },
  { icon: HeartHandshake, text: 'Directorio de comercio local afectado por el sismo' },
  { icon: Briefcase, text: 'Operadores de turismo afectados, dentro de cada día' },
  { icon: ShieldCheck, text: 'Sellos por módulo y resumen por plan, con leyenda de niveles' },
  { icon: Flame, text: 'Aviso del volcán en vivo (SGC) en los días que tocan el nevado' },
  { icon: TrendingUp, text: 'Índice de reactivación post-sismo por municipio' },
  { icon: Mail, text: 'Envío del itinerario aprobado al correo del viajero' },
  { icon: CalendarPlus, text: 'Fechas opcionales → calendario (.ics) adjunto al correo' },
  { icon: MessageCircle, text: 'Compartir por WhatsApp' },
  { icon: MapPin, text: 'Mapa de la ruta con cada municipio señalado y su distancia' },
  { icon: Languages, text: 'Demo bilingüe ES / EN' },
]

export default function Slide() {
  return (
    <SlideShell ambient="grid" contentClassName="gap-8">
      <motion.div variants={fadeUp}>
        <Kicker>Funcionalidades</Kicker>
      </motion.div>

      <motion.h2
        variants={fadeUp}
        className="max-w-[24ch] font-display text-3xl leading-[1.1] text-ink sm:text-4xl lg:text-[2.75rem]"
      >
        Lo que ya <GradientText>funciona</GradientText> en Ruta Confiable.
      </motion.h2>

      <motion.div variants={stagger} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-x-6 lg:gap-y-4">
        {FUNCIONES.map(({ icon: Icon, text }) => (
          <motion.div
            key={text}
            variants={popIn}
            className="flex items-center gap-4 rounded-xl border border-black/[0.08] bg-white px-5 py-4 backdrop-blur-sm"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-bright/12 text-accent-bright">
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-base leading-snug text-cloud sm:text-[1.05rem]">{text}</span>
          </motion.div>
        ))}
      </motion.div>
    </SlideShell>
  )
}
