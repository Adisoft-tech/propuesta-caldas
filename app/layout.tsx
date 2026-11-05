import type { Metadata } from 'next'
import { Montserrat, Inter } from 'next/font/google'
import './globals.css'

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
  title: 'Adisoft · Demostración para la Gobernación de Caldas',
  description:
    'Demostración: itinerarios personalizados, sellos de confianza y avisos de seguridad sobre el catálogo turístico de Caldas es Natural (27 municipios).',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${bricolage.variable} ${inter.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  )
}
