'use client'

import { useActionState, useEffect, useRef } from 'react'
import { elegirModulosAccion } from '@/app/prestador/acciones'
import type { EstadoForm } from '@/app/prestador/acciones'
import type { ModuloId } from '@/lib/sellos'
import { TEMAS } from '@/lib/prestador/textos'
import BotonEnviar from './BotonEnviar'
import { ErrorCampo, textoSuave } from './ui'

export type TemaOpcion = { id: ModuloId; nombre: string; pregunta: string; color: string; criterios: number }

/* Elegir temas: tarjetas grandes con casilla. Se recomienda empezar por uno y viene marcado. */
export default function FormModulos({ temas, elegidos, recomendado }: { temas: TemaOpcion[]; elegidos: ModuloId[]; recomendado: ModuloId }) {
  const [estado, accion] = useActionState<EstadoForm, FormData>(elegirModulosAccion, {})
  const primera = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (estado.error) primera.current?.focus()
  }, [estado.error])
  const marcados = elegidos.length ? elegidos : [recomendado]

  return (
    <form action={accion} noValidate>
      <fieldset aria-describedby={estado.error ? 'temas-error' : undefined}>
        <legend className="sr-only">{TEMAS.leyenda}</legend>
        <div className="space-y-3">
          {temas.map((t, i) => (
            <label
              key={t.id}
              className="relative block cursor-pointer rounded-3xl border-2 border-[#6B6B6B] bg-white p-4 transition has-[:checked]:border-accent has-[:checked]:bg-accent-tint has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/40"
            >
              <span className="flex items-start gap-4">
                <input
                  ref={i === 0 ? primera : undefined}
                  type="checkbox"
                  name="modulo"
                  value={t.id}
                  defaultChecked={marcados.includes(t.id)}
                  className="mt-1 h-8 w-8 shrink-0 cursor-pointer accent-[#2F7D14]"
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-2xl text-ink">{t.nombre}</span>
                    {t.id === recomendado && (
                      <span className="rounded-full bg-sun px-3 py-0.5 text-base font-bold text-[#4A3600]">{TEMAS.recomendado}</span>
                    )}
                  </span>
                  <span className="mt-1 block text-lg text-ink">{t.pregunta}</span>
                  <span className={`mt-1 block text-base ${textoSuave}`}>
                    {t.id === recomendado ? `${TEMAS.recomendadoPorque} ` : ''}
                    {TEMAS.cosas(t.criterios)}
                  </span>
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {estado.error && <ErrorCampo id="temas-error">{estado.error}</ErrorCampo>}
      <div className="mt-6">
        <BotonEnviar enviando="Guardando…">{TEMAS.boton}</BotonEnviar>
      </div>
    </form>
  )
}
