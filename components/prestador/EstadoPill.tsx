import { AlarmClock, CalendarX2, CircleCheck, CircleDashed, CircleX, History, Hourglass, PenLine } from 'lucide-react'
import type { EstadoCriterioId } from '@/lib/prestador/tipos'
import { ESTADO, porVencerEn, rechazadoCon } from '@/lib/prestador/textos'

/* Estado de un criterio o de un documento: SIEMPRE palabra + ícono + color
   (nunca solo color). "Por vencer" va en ámbar, con borde, para que se note. */

type EstadoMostrable = EstadoCriterioId | 'reemplazado'

const ESTILO: Record<EstadoMostrable, { Icon: typeof CircleCheck; cls: string }> = {
  'sin-evidencia': { Icon: CircleDashed, cls: 'bg-black/[0.07] text-[#3A3F35]' },
  declarado: { Icon: PenLine, cls: 'bg-[#FFEFC0] text-[#5E4500]' },
  'en-revision': { Icon: Hourglass, cls: 'bg-[#DCEBF5] text-[#0B4F7A]' },
  aceptado: { Icon: CircleCheck, cls: 'bg-accent-tint text-[#1D5A0B]' },
  rechazado: { Icon: CircleX, cls: 'bg-[#FFE4E6] text-[#8A0F2F]' },
  vencido: { Icon: CalendarX2, cls: 'bg-[#FFE4E6] text-[#8A0F2F]' },
  reemplazado: { Icon: History, cls: 'bg-black/[0.07] text-[#3A3F35]' },
}

const base = 'inline-flex items-start gap-1.5 rounded-xl px-3 py-1.5 text-base font-semibold leading-snug'

export function EstadoPill({ estado, motivo, diasVencido }: { estado: EstadoMostrable; motivo?: string | null; diasVencido?: number | null }) {
  const { Icon, cls } = ESTILO[estado]
  const texto =
    estado === 'rechazado'
      ? rechazadoCon(motivo ?? null)
      : estado === 'vencido' && diasVencido && diasVencido > 0
        ? `${ESTADO.vencido}, hace ${diasVencido === 1 ? '1 día' : `${diasVencido} días`}`
        : ESTADO[estado]
  return (
    <span className={`${base} ${cls}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">{texto}</span>
    </span>
  )
}

/** "Por vencer en N días": ámbar, con borde grueso, para que destaque. */
export function PorVencerPill({ dias }: { dias: number }) {
  return (
    <span className={`${base} border-2 border-[#E8871E] bg-[#FFE7A8] text-[#5E3200]`}>
      <AlarmClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <span>{porVencerEn(dias)}</span>
    </span>
  )
}
