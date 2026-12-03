'use client'

import { cerrarSesionAccion } from '@/app/prestador/acciones'
import { MARCA_PORTAL } from '@/lib/prestador/textos'
import { borrarTodosLosBorradores } from './borrador'
import BotonEnviar from './BotonEnviar'
import { btnTexto } from './ui'

/* Salir: antes de cerrar la sesión borra los borradores de este celular
   (puede ser un teléfono compartido). */
export default function BotonSalir() {
  return (
    <form action={cerrarSesionAccion} onSubmit={borrarTodosLosBorradores}>
      <BotonEnviar enviando={MARCA_PORTAL.pie.saliendo} className={btnTexto}>
        {MARCA_PORTAL.pie.salir}
      </BotonEnviar>
    </form>
  )
}
