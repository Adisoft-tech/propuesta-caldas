import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import FormEntrar from '@/components/prestador/FormEntrar'
import { getRepo } from '@/lib/prestador'
import { portalEncendido, sesionOpcional } from '../contexto'
import { RUTAS } from '../flujo'

export const metadata: Metadata = { title: 'Entrar' }

export default async function Page() {
  if (!(await portalEncendido())) redirect('/prestador')
  // Si ya hay sesión, sigue en el paso pendiente (el guard de "expediente" lo resuelve).
  if (await sesionOpcional()) redirect(RUTAS.expediente)
  const repo = await getRepo()
  return <FormEntrar modoPrueba={repo.modo === 'local'} />
}
