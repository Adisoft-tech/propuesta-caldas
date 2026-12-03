import type { Metadata } from 'next'
import FormModulos from '@/components/prestador/FormModulos'
import { Pantalla } from '@/components/prestador/ui'
import { MODULOS, criteriosDe } from '@/lib/sellos'
import { TEMAS } from '@/lib/prestador/textos'
import { requerir } from '../contexto'

export const metadata: Metadata = { title: 'Tus temas' }

export default async function Page() {
  const { expediente } = await requerir('modulos')
  const temas = MODULOS.map((m) => ({ id: m.id, nombre: m.nombre, pregunta: m.pregunta, color: m.color, criterios: criteriosDe(m.id).length }))
  return (
    <Pantalla paso="modulos" titulo={TEMAS.titulo} sub={TEMAS.ayuda}>
      {/* "Origen" es el punto de partida recomendado: pide los datos básicos del negocio. */}
      <FormModulos temas={temas} elegidos={expediente?.modulos ?? []} recomendado="origen" />
    </Pantalla>
  )
}
