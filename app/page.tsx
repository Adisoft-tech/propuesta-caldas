import type { Metadata } from 'next'
import { MARCA } from '@/lib/marca'
import DemoExperience from '@/components/demo/DemoExperience'

export const metadata: Metadata = {
  title: `${MARCA.nombre} · ${MARCA.eslogan.es}`,
  description: `${MARCA.descripcion.es} Con modo turismo silver y rutas temáticas.`,
}

export default function Page() {
  return <DemoExperience />
}
