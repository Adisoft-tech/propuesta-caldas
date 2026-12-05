import type { ReactNode } from 'react'
import Cabecera from './Cabecera'

/* Marco de las páginas secundarias del rediseño (confianza, verificar, reactivación, créditos…):
   cabecera, contenido centrado a 1120 px y scroll propio (el <body> del sitio no hace scroll). */
export default function Pagina({
  children,
  ancho = 'max-w-[1120px]',
  volver = '/',
  volverTexto = 'Volver',
}: {
  children: ReactNode
  ancho?: string
  volver?: string | null
  volverTexto?: string
}) {
  return (
    <div className="cen-root h-dvh overflow-y-auto">
      <Cabecera />
      <main className={`mx-auto ${ancho} px-4 pb-16 pt-6 sm:px-8 sm:pt-8`}>
        {volver && (
          <a
            href={volver}
            className="mb-6 inline-flex min-h-[44px] items-center text-base font-bold text-cen-verde-hover underline underline-offset-4"
          >
            ‹ {volverTexto}
          </a>
        )}
        {children}
      </main>
    </div>
  )
}
