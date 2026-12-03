'use client'

import { Loader2 } from 'lucide-react'
import { useFormStatus } from 'react-dom'
import { btnPrimario } from './ui'

/* Botón de envío de un <form action>: se bloquea y cambia el texto mientras guarda. */
export default function BotonEnviar({ children, enviando, className = btnPrimario }: { children: React.ReactNode; enviando: string; className?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={className}>
      {pending ? (
        <>
          <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden /> {enviando}
        </>
      ) : (
        children
      )}
    </button>
  )
}
