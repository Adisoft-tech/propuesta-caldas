import type { Metadata } from 'next'
import { Pantalla } from '@/components/prestador/ui'
import FormConsentimiento from '@/components/prestador/FormConsentimiento'
import { CONSENTIMIENTO } from '@/lib/prestador/textos'
import { requerir } from '../contexto'

export const metadata: Metadata = { title: 'Antes de seguir' }

export default async function Page() {
  await requerir('consentimiento')
  return (
    <Pantalla paso="consentimiento" titulo={CONSENTIMIENTO.titulo} sub={CONSENTIMIENTO.intro}>
      <FormConsentimiento />
    </Pantalla>
  )
}
