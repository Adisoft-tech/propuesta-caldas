'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef } from 'react'
import { aceptarConsentimientoAccion } from '@/app/prestador/acciones'
import type { EstadoForm } from '@/app/prestador/acciones'
import { CONSENTIMIENTO } from '@/lib/prestador/textos'
import BotonEnviar from './BotonEnviar'
import { Alerta, ErrorCampo, tarjeta } from './ui'

/* Consentimiento: texto breve, enlace a la política (borrador), casilla grande y botón. */
export default function FormConsentimiento() {
  const [estado, accion] = useActionState<EstadoForm, FormData>(aceptarConsentimientoAccion, {})
  const casilla = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (estado.error) casilla.current?.focus()
  }, [estado.error])

  return (
    <form action={accion} noValidate className="space-y-5">
      <div className="space-y-3">
        {CONSENTIMIENTO.bloques.map((b) => (
          <section key={b.t} className={tarjeta}>
            <h2 className="font-display text-xl text-ink">{b.t}</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-6 marker:text-accent">
              {b.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Alerta tipo="aviso">{CONSENTIMIENTO.borrador}</Alerta>

      <p>
        <Link href="/prestador/privacidad" className="inline-flex min-h-[48px] items-center font-semibold text-accent-hover underline underline-offset-4">
          {CONSENTIMIENTO.enlacePrivacidad}
        </Link>
      </p>

      <div>
        <label className="flex cursor-pointer items-start gap-4 rounded-2xl border-2 border-[#6B6B6B] bg-white p-4">
          <input
            ref={casilla}
            type="checkbox"
            name="acepto"
            aria-describedby={estado.error ? 'acepto-error' : undefined}
            aria-invalid={estado.error ? true : undefined}
            className="mt-0.5 h-8 w-8 shrink-0 cursor-pointer accent-[#2F7D14]"
          />
          <span className="text-lg font-semibold">{CONSENTIMIENTO.casilla}</span>
        </label>
        {estado.error && <ErrorCampo id="acepto-error">{estado.error}</ErrorCampo>}
      </div>

      <BotonEnviar enviando="Guardando…">{CONSENTIMIENTO.boton}</BotonEnviar>
    </form>
  )
}
