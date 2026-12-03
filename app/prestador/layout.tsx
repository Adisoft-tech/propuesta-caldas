import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import Isotipo from '@/components/marca/Isotipo'
import BotonAyuda from '@/components/prestador/Ayuda'
import BotonSalir from '@/components/prestador/BotonSalir'
import { MARCA_PORTAL } from '@/lib/prestador/textos'
import { sesionOpcional } from './contexto'

export const metadata: Metadata = {
  title: { default: 'Portal del prestador · Ruta Confiable', template: '%s · Portal del prestador' },
  description: 'Reúne los documentos de tu negocio turístico y mira qué te falta. Ruta Confiable, por Adisoft.',
  // El portal no se enlaza desde la portada pública por ahora: tampoco debe indexarse.
  robots: { index: false, follow: false },
}

// Todas las pantallas dependen de la sesión de cada persona: nunca se guardan en caché compartida.
export const dynamic = 'force-dynamic'

export default async function LayoutPortal({ children }: { children: ReactNode }) {
  const s = await sesionOpcional()
  return (
    <div
      id="portal-scroll"
      className="h-dvh overflow-y-auto bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)] text-lg leading-relaxed text-ink"
    >
      <header className="sticky top-0 z-30 border-b border-black/[0.08] bg-[#FBF7F1]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[560px] items-center justify-between gap-3 px-4 py-2">
          <Link
            href="/prestador"
            aria-label={`${MARCA_PORTAL.nombre}: ${MARCA_PORTAL.inicio}`}
            className="flex min-h-[48px] min-w-0 items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
          >
            <Isotipo className="h-9 w-9 shrink-0" />
            <span className="hidden truncate font-display text-base font-bold leading-tight text-ink min-[430px]:inline">{MARCA_PORTAL.nombre}</span>
          </Link>
          <BotonAyuda />
        </div>
      </header>

      <main className="mx-auto max-w-[560px] px-4 pb-12 pt-6">{children}</main>

      <footer className="mx-auto max-w-[560px] border-t border-black/[0.08] px-4 pb-10 pt-6 text-base text-[#4A4F44]">
        <nav aria-label="Más información" className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/prestador/ayuda" className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4">
            {MARCA_PORTAL.pie.ayuda}
          </Link>
          <Link href="/prestador/privacidad" className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4">
            {MARCA_PORTAL.pie.privacidad}
          </Link>
        </nav>
        {s && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 break-all">{MARCA_PORTAL.pie.entraste(s.sesion.email)}</p>
            <BotonSalir />
          </div>
        )}
        <p className="mt-4">{MARCA_PORTAL.pie.por}</p>
      </footer>
    </div>
  )
}
