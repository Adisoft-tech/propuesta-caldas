'use client'

import type { ReactNode } from 'react'
import type { Lang } from './textos'

/* Piezas visuales compartidas del rediseño (botones, rótulos, barras, selector de idioma).
   Todas con objetivos de al menos 44 px y foco azul de 3 px (.cen-root en globals.css). */

export const DISPLAY = { fontFamily: 'var(--font-bricolage), system-ui, sans-serif' } as const

/** Botón grande verde del diseño. */
export const BTN_PRIMARIO =
  'inline-flex min-h-[56px] cursor-pointer items-center justify-center gap-2.5 rounded-full bg-cen-verde px-8 text-lg font-extrabold text-white shadow-[0_12px_32px_rgba(13,46,22,0.18)] transition hover:bg-cen-verde-hover disabled:cursor-not-allowed'
/** Botón con borde verde (secundario). */
export const BTN_BORDE =
  'inline-flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-cen-verde bg-white px-6 text-base font-extrabold text-cen-verde-hover transition hover:bg-cen-seleccion'
/** Botón apagado: «Elige una respuesta». Sigue siendo enfocable para que el lector lo lea. */
export const BTN_APAGADO =
  'inline-flex min-h-[56px] cursor-not-allowed items-center justify-center gap-2 rounded-full bg-cen-linea px-8 text-lg font-extrabold text-cen-suave'
/** Enlace en forma de botón de texto, subrayado. */
export const ENLACE =
  'inline-flex min-h-[44px] cursor-pointer items-center text-base font-bold text-cen-verde-hover underline underline-offset-4'

export function Rotulo({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`font-extrabold uppercase tracking-[0.15em] text-cen-verde ${className}`} style={DISPLAY}>
      {children}
    </span>
  )
}

/** Barras de avance (decorativas: el texto «Pregunta N de M» ya lo dice). */
export function Barras({ total, actual, ancho = 'max-w-[520px]' }: { total: number; actual: number; ancho?: string }) {
  return (
    <div className={`mt-2.5 grid gap-1.5 ${ancho}`} style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-2 rounded-lg ${i < actual ? 'bg-cen-verde' : 'bg-cen-linea'}`} />
      ))}
    </div>
  )
}

/** Selector ES/EN con el aspecto del diseño. Dos botones con estado «pulsado». */
export function ToggleIdioma({ lang, onChange, etiqueta, sobreFoto = false }: { lang: Lang; onChange: (l: Lang) => void; etiqueta: string; sobreFoto?: boolean }) {
  const nombres: Record<Lang, string> = { es: 'Español', en: 'English' }
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className={`flex items-center rounded-full p-[1px] sm:p-[3px] ${sobreFoto ? 'bg-white' : 'border border-[#d9d5c6] bg-white'}`}
    >
      {(['es', 'en'] as const).map((l) => {
        const on = lang === l
        return (
          <button
            key={l}
            type="button"
            onClick={() => onChange(l)}
            aria-pressed={on}
            aria-label={`${l.toUpperCase()}, ${nombres[l]}`}
            lang={l}
            className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full px-3 text-[0.8125rem] font-extrabold ${on ? 'bg-cen-verde text-white' : 'text-cen-suave hover:text-cen-texto'}`}
            style={DISPLAY}
          >
            {l.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
