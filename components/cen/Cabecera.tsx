import type { ReactNode } from 'react'
import Link from 'next/link'
import { MARCA } from '@/lib/marca'
import Logo from './Logo'

/* Cabecera de las páginas del rediseño: logo y nombre a la izquierda; a la derecha, lo que se pase
   (selector de idioma en el demo). Sobre la foto de la portada va transparente y con texto claro. */
export default function Cabecera({
  derecha,
  claro = false,
  alInicio,
}: {
  derecha?: ReactNode
  /** Texto claro sobre fondo oscuro (portada). */
  claro?: boolean
  /** Si se pasa, el logo es un botón (en el demo reinicia o vuelve al inicio); si no, un enlace a «/». */
  alInicio?: { onClick: () => void; etiqueta: string }
}) {
  const marca = (
    <>
      <Logo variante={claro ? 'sol' : 'bosque'} />
      <span className="flex flex-col leading-[1.15]" style={{ fontFamily: 'var(--font-bricolage), system-ui, sans-serif' }}>
        <span className={`text-[1.0625rem] font-extrabold ${claro ? 'text-white' : 'text-cen-texto'}`}>{MARCA.nombre}</span>{' '}
        <span className={`text-[0.6875rem] font-bold uppercase tracking-[0.15em] ${claro ? 'text-white' : 'text-cen-suave'}`}>{MARCA.por}</span>
      </span>
    </>
  )
  const clases = 'flex min-h-[44px] items-center gap-3 rounded-xl'
  return (
    <header className={claro ? '' : 'border-b border-cen-linea bg-white'}>
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
        {alInicio ? (
          <button type="button" onClick={alInicio.onClick} aria-label={`${MARCA.nombre} ${MARCA.por}: ${alInicio.etiqueta}`} className={`${clases} cursor-pointer text-left`}>
            {marca}
          </button>
        ) : (
          <Link href="/" className={clases}>
            {marca}
          </Link>
        )}
        {derecha}
      </div>
    </header>
  )
}
