'use client'

import { Printer } from 'lucide-react'

/* Imprimir o guardar en PDF la vista del plan compartido (el navegador ofrece "Guardar como PDF"). */
export default function ImprimirBoton({ texto }: { texto: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex min-h-[3rem] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-trust/40 bg-white px-5 py-3 text-base font-semibold text-trust transition hover:bg-trust-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
    >
      <Printer className="h-5 w-5" aria-hidden /> {texto}
    </button>
  )
}
