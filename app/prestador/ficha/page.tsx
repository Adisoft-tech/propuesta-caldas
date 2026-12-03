import type { Metadata } from 'next'
import FormFicha from '@/components/prestador/FormFicha'
import { TERRITORIO } from '@/lib/territorio'
import { requerir } from '../contexto'

export const metadata: Metadata = { title: 'Tu negocio' }

const MUNICIPIOS = TERRITORIO.map((t) => ({ slug: t.slug, nombre: t.nombre }))

export default async function Page() {
  const { ficha } = await requerir('ficha')
  return (
    <FormFicha
      ficha={
        ficha && {
          nombre: ficha.nombre,
          tipo: ficha.tipo,
          municipio: ficha.municipio,
          contacto: ficha.contacto ?? '',
          rnt: ficha.rnt ?? '',
          comercioClave: ficha.comercioClave ?? '',
          vinculo: ficha.vinculo,
        }
      }
      municipios={MUNICIPIOS}
    />
  )
}
