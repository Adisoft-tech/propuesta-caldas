'use client'

import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { declararAccion } from '@/app/prestador/acciones'
import { CRITERIO, ERRORES } from '@/lib/prestador/textos'
import { Alerta, btnSecundario, textoSuave } from './ui'

/* Declarar (o quitar la declaración) de un criterio. Declarar NO es evidencia. */
export default function DeclararCriterio({ criterioId, declarado }: { criterioId: string; declarado: boolean }) {
  const [pendiente, empezar] = useTransition()
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  function cambiar() {
    setError('')
    setAviso('')
    empezar(async () => {
      try {
        const r = await declararAccion(criterioId, !declarado)
        if (!r.ok) return setError(r.mensaje)
        setAviso(r.declarado ? CRITERIO.declaradoOk : CRITERIO.declaracionQuitada)
      } catch {
        setError(ERRORES.sinConexion)
      }
    })
  }

  return (
    <div>
      <p className={`text-lg ${textoSuave}`}>{CRITERIO.declararTexto}</p>
      <button type="button" onClick={cambiar} disabled={pendiente} className={`${btnSecundario} mt-4`}>
        {pendiente ? (
          <>
            <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden /> {CRITERIO.declarando}
          </>
        ) : declarado ? (
          CRITERIO.quitarDeclaracion
        ) : (
          CRITERIO.declarar
        )}
      </button>
      <div aria-live="polite" className="mt-3">
        {aviso && <p className="text-base font-semibold text-accent-hover">{aviso}</p>}
        {error && (
          <div role="alert">
            <Alerta tipo="error">{error}</Alerta>
          </div>
        )}
      </div>
    </div>
  )
}
