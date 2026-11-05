import type { Metadata } from 'next'
import Deck from '@/components/deck/Deck'
import { slides } from '@/components/slides'
import { MARCA } from '@/lib/marca'

export const metadata: Metadata = {
  title: `${MARCA.completo} · Presentación`,
  description: MARCA.descripcion.es,
}

export default function Page() {
  return <Deck slides={slides} />
}
