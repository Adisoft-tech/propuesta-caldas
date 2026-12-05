'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/* Diálogo accesible sobre <dialog> nativo: atrapa el foco, cierra con Esc y
   devuelve el foco a quien lo abrió. Cierra también al tocar el fondo. */
export default function Modal({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  closeLabel: string
  children: ReactNode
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
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-label={title}
      className="m-auto max-h-[88dvh] w-[min(640px,94vw)] overflow-hidden rounded-3xl border border-black/10 bg-cen-papel p-0 text-left text-cen-texto shadow-[0_30px_90px_rgba(29,31,27,0.35)] backdrop:bg-black/45 backdrop:backdrop-blur-[2px]"
    >
      {open && (
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
            <h2 className="font-display text-lg leading-tight text-cen-texto sm:text-xl">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.08] bg-white text-cen-cuerpo transition hover:border-cen-verde/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        </div>
      )}
    </dialog>
  )
}
