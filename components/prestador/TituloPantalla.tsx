'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/* Título de cada pantalla: al abrirse recibe el foco (lo lee el lector de pantalla)
   y el área de scroll vuelve arriba. El área de scroll vive en el layout del portal. */
export default function TituloPantalla({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.getElementById('portal-scroll')?.scrollTo({ top: 0 })
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1} className={`scroll-mt-24 font-display text-[1.75rem] leading-tight text-ink outline-none sm:text-[2rem] ${className}`}>
      {children}
    </h1>
  )
}
