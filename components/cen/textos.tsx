import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

/* Piezas de texto compartidas por las páginas secundarias del rediseño (confianza, verificar,
   reactivación, créditos). Rótulo verde en mayúsculas, título Montserrat 900, texto a 18 px. */

/** Rótulo verde en mayúsculas sobre el título (no es un encabezado: lo acompaña el <h1>). */
export function Rotulo({ children }: { children: ReactNode }) {
  return <p className="font-display text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde">{children}</p>
}

export function Titulo({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h1 id={id} className="mt-1 text-[1.875rem] font-black leading-[1.15] text-cen-texto sm:text-[2.25rem]">
      {children}
    </h1>
  )
}

export function Subtitulo({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <h2 id={id} className={`text-[1.1875rem] font-extrabold leading-snug text-cen-texto sm:text-[1.3125rem] ${className}`}>
      {children}
    </h2>
  )
}

/** Párrafo de lectura (17–18 px, color de cuerpo). */
export function Parrafo({ children, suave = false, className = '' }: { children: ReactNode; suave?: boolean; className?: string }) {
  return <p className={`text-[1.0625rem] leading-[1.55] ${suave ? 'text-cen-suave' : 'text-cen-cuerpo'} ${className}`}>{children}</p>
}

/** Tarjeta blanca con borde suave: contenedor de los bloques técnicos. */
export function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-cen-linea bg-white p-4 ${className}`}>{children}</div>
}

/** Rótulo pequeño dentro de una tarjeta técnica (mayúsculas con tracking). */
export function RotuloTecnico({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-xs font-extrabold uppercase tracking-[0.12em] text-cen-suave ${className}`}>{children}</p>
}

/** Bloque desplegable (<details>) con título de al menos 44 px de alto. */
export function Detalle({
  titulo,
  children,
  id,
  className = '',
  abierto = false,
}: {
  titulo: ReactNode
  children: ReactNode
  id?: string
  className?: string
  abierto?: boolean
}) {
  return (
    <details id={id} open={abierto} className={`group border-t border-cen-linea ${className}`}>
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-2 py-1 text-base font-bold text-cen-verde-hover marker:hidden [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-5 w-5 shrink-0 transition-transform group-open:rotate-90" aria-hidden />
        <span>{titulo}</span>
      </summary>
      <div className="pb-5 pt-2">{children}</div>
    </details>
  )
}

/** Sección «Para auditores»: todo lo técnico del Reto, fuera del flujo de la persona viajera. */
export function ParaAuditores({ titulo, intro, children }: { titulo: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby="para-auditores" className="mt-12 rounded-3xl border border-cen-linea bg-white px-4 py-5 sm:px-8 sm:py-7">
      <p className="font-display text-xs font-extrabold uppercase tracking-[0.15em] text-cen-verde">Para auditores</p>
      <h2 id="para-auditores" className="mt-1 text-[1.375rem] font-black leading-tight text-cen-texto sm:text-[1.625rem]">
        {titulo}
      </h2>
      {intro && <div className="mt-2 max-w-[75ch] text-base leading-relaxed text-cen-cuerpo">{intro}</div>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

/** Enlace externo: se abre en otra pestaña y lo dice (texto solo para lector de pantalla). */
export function EnlaceExterno({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-[44px] items-center font-bold text-cen-verde-hover underline underline-offset-4 hover:text-cen-bosque ${className}`}
    >
      <span>
        {children}
        <span className="sr-only"> (se abre en otra pestaña)</span>
      </span>
    </a>
  )
}
