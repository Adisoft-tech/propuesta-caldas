import { Check } from 'lucide-react'
import { NIVELES, type Nivel } from '@/lib/sellos'

/* Los 4 niveles de lib/sellos.ts con sus nombres en lenguaje llano (para la persona viajera).
   El nombre técnico (Listado, Declarado, Documentado, Verificado) queda en «Para auditores». */
export const NIVEL_LLANO: Record<Nivel, { nombre: string; frase: string }> = {
  0: { nombre: 'Sin información', frase: 'Aparece en el catálogo, pero nadie ha revisado nada.' },
  1: { nombre: 'Lo dice el negocio', frase: 'El negocio dice que cumple. Es su palabra, no una revisión.' },
  2: { nombre: 'Con documento', frase: 'Cada punto tiene un documento vigente que alguien revisó.' },
  3: { nombre: 'Verificado', frase: 'Un auditor aliado lo comprobó en el lugar.' },
}

const FONDO: Record<Nivel, string> = {
  0: 'bg-[#f1efe5] text-cen-bosque',
  1: 'bg-cen-seleccion text-cen-bosque',
  2: 'bg-[#D3EBD9] text-cen-bosque',
  3: 'bg-cen-verde text-white',
}

/** Círculo con el número del nivel (el número, no el color, es lo que lo distingue). */
export function NivelCirculo({ n, className = 'h-10 w-10' }: { n: Nivel; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-content-center rounded-full font-display text-base font-black ${FONDO[n]} ${className}`}
    >
      {n}
    </span>
  )
}

/** Etiqueta «n · Nombre llano» con borde: legible sin depender del color. */
export function NivelEtiqueta({ n, className = '' }: { n: Nivel; className?: string }) {
  return (
    <span className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full border border-cen-linea px-2.5 py-0.5 text-sm font-bold ${FONDO[n]} ${className}`}>
      {n === 3 && <Check className="h-4 w-4" aria-hidden />}
      {NIVEL_LLANO[n].nombre}
    </span>
  )
}

/** Barra de 3 pasos: el texto («Nivel n de 3») la acompaña siempre, así que no depende del color. */
export function NivelPasos({ n }: { n: Nivel }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`Nivel ${n} de 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-2 w-8 rounded-full ${i <= n ? 'bg-cen-verde' : 'bg-cen-linea'}`} />
      ))}
    </span>
  )
}

/** Para auditores: «n · Nombre técnico (nombre llano)», tal como están en lib/sellos.ts. */
export function NivelEtiquetaTecnica({ n, className = '' }: { n: Nivel; className?: string }) {
  return (
    <span className={`inline-flex min-h-[28px] flex-wrap items-center gap-x-1.5 rounded-2xl leading-tight border border-cen-linea px-2.5 py-1 text-sm font-bold ${FONDO[n]} ${className}`}>
      {n} · {NIVELES[n].nombre}
      <span className="font-normal">({NIVEL_LLANO[n].nombre})</span>
    </span>
  )
}
