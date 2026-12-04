'use client'

import { MARCA } from '@/lib/marca'
import type { Lang } from './textos'

/* Atribución discreta de datos: de dónde sale cada cosa, sin protagonismo. */
export function Atribucion({ lang, className = '' }: { lang: Lang; className?: string }) {
  const a = MARCA.atribucion[lang]
  return (
    <p className={`text-sm leading-snug text-cen-suave ${className}`}>
      {a.fichas} · {a.seguridad} · {a.directorio} · {a.fotos} (
      <a href="/creditos" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-cen-verde-hover">
        {a.creditos}
      </a>
      )
    </p>
  )
}
