'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { DISPLAY } from './ui'

/* Hoja modal del rediseño (ruta de ejemplo, glosario «¿Qué significa?», aviso del volcán…).
   <dialog> nativo: atrapa el foco, deja inerte el fondo, cierra con Esc y devuelve el foco.
   En el celular ocupa toda la pantalla; en pantallas grandes es una hoja centrada. */
export default function Hoja({
  open, onClose, titulo, rotulo, cerrar, children, pie,
}: {
  open: boolean
  onClose: () => void
  /** Nombre accesible de la hoja. */
  titulo: string
  /** Texto verde en mayúsculas de la barra superior («Ruta de ejemplo»). */
  rotulo: string
  cerrar: string
  children: ReactNode
  /** Zona fija inferior (botón principal). */
  pie?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="m-auto h-dvh max-h-dvh w-full max-w-full overflow-hidden border-0 bg-cen-papel p-0 text-cen-texto backdrop:bg-black/50 sm:h-auto sm:max-h-[92dvh] sm:max-w-[760px] sm:rounded-3xl sm:shadow-[0_30px_90px_rgba(13,46,22,0.35)]"
    >
      {open && (
        <div className="cen-root flex h-dvh max-h-dvh flex-col sm:h-auto sm:max-h-[92dvh]">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-cen-linea bg-white px-6 py-3">
            <span className="text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde" style={DISPLAY}>{rotulo}</span>
            <button type="button" onClick={onClose} className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-base font-extrabold text-cen-verde-hover" style={DISPLAY}>
              {cerrar}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
          {pie && <div className="shrink-0 border-t border-cen-linea bg-cen-papel px-6 py-4">{pie}</div>}
        </div>
      )}
    </dialog>
  )
}
