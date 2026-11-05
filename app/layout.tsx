import type { Metadata } from 'next'
import { Montserrat, Inter } from 'next/font/google'
import './globals.css'
import { MARCA } from '@/lib/marca'

const bricolage = Montserrat({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
})
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: `${MARCA.nombre} · ${MARCA.eslogan.es} | Adisoft`,
  description: `${MARCA.descripcion.es} Demostración de Adisoft para la Gobernación de Caldas (27 municipios).`,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${bricolage.variable} ${inter.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  )
}
