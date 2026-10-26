import { ShieldCheck, ShieldQuestion, ShieldAlert, BadgeCheck, FileCheck2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { MODULOS, NIVELES, type ModuloId, type Nivel } from '@/lib/sellos'

export const NIVEL_ESTILO: Record<Nivel, { bg: string; text: string; bar: string; ring: string }> = {
  0: { bg: 'bg-black/[0.06]', text: 'text-cloud/60', bar: 'bg-black/15', ring: 'ring-black/10' },
  1: { bg: 'bg-sun/25', text: 'text-[#8a6a00]', bar: 'bg-sun', ring: 'ring-sun/40' },
  2: { bg: 'bg-[#1E88C7]/15', text: 'text-[#0B4F7A]', bar: 'bg-[#1E88C7]', ring: 'ring-[#1E88C7]/30' },
  3: { bg: 'bg-accent/15', text: 'text-accent', bar: 'bg-accent-bright', ring: 'ring-accent/30' },
}

export function NivelIcon({ n, className = 'h-4 w-4' }: { n: Nivel; className?: string }) {
  if (n === 3) return <BadgeCheck className={className} />
  if (n === 2) return <ShieldCheck className={className} />
  if (n === 1) return <ShieldAlert className={className} />
  return <ShieldQuestion className={className} />
}

export function NivelPill({ n, children }: { n: Nivel; children?: ReactNode }) {
  const e = NIVEL_ESTILO[n]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold ${e.bg} ${e.text}`}>
      <NivelIcon n={n} className="h-3.5 w-3.5" /> {children ?? NIVELES[n].nombre}
    </span>
  )
}

/** Barra de 3 pasos para el nivel de un módulo. */
export function NivelBarra({ n }: { n: Nivel }) {
  const e = NIVEL_ESTILO[n]
  return (
    <div className="flex gap-1" aria-label={`Nivel ${n} de 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-1.5 w-8 rounded-full ${i <= n ? e.bar : 'bg-black/[0.08]'}`} />
      ))}
    </div>
  )
}

export const moduloNombre = (id: ModuloId) => MODULOS.find((m) => m.id === id)!.nombre
export const moduloColor = (id: ModuloId) => MODULOS.find((m) => m.id === id)!.color

export function Seccion({ id, titulo, children, sub }: { id?: string; titulo: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} className="mb-10 scroll-mt-6">
      <h2 className="font-display text-xl text-ink sm:text-2xl">{titulo}</h2>
      {sub && <p className="mt-1 max-w-[78ch] text-[0.88rem] leading-relaxed text-cloud/70">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export { FileCheck2 }
