'use client'

import { useEffect, useRef } from 'react'
import { CircleAlert, Lightbulb } from 'lucide-react'
import { consejosCarga } from '@/lib/consejos'
import type { C, Lang } from './textos'
import { BTN_PRIMARIO, DISPLAY, ENLACE } from './ui'
import { Flecha } from './Preguntas'

/* Pantallas de espera y de error al armar el plan. El consejo se elige UNA vez (no rota): el diseño
   quita el texto que cambiaba cada segundos, que los lectores de pantalla leían sin parar. */

export function CargaPlan({
  C, lang, intereses, silver, listo, onVer,
}: {
  C: C
  lang: Lang
  intereses: string[]
  silver: boolean
  /** El plan ya llegó: se avisa y se espera a que la persona toque «Ver mi plan». */
  listo: boolean
  onVer: () => void
}) {
  const consejo = useRef(consejosCarga(intereses, silver)[0]).current
  const boton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (listo) boton.current?.focus()
  }, [listo])
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-[720px] flex-col justify-center px-4 py-10 sm:px-8">
      {listo ? (
        <span aria-hidden className="grid h-[52px] w-[52px] place-content-center rounded-full bg-cen-verde text-white">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
      ) : (
        <span aria-hidden className="block h-[52px] w-[52px] animate-spin rounded-full border-[6px] border-cen-linea border-t-cen-verde motion-reduce:animate-none" />
      )}
      <h1 className="mb-0 mt-5 text-[2rem] font-black leading-tight" style={DISPLAY}>{listo ? C.cargaListoTitulo : C.cargaTitulo}</h1>
      <p className="mb-0 mt-2 text-xl leading-normal text-cen-suave">{listo ? C.cargaListoSub : C.cargaSub}</p>
      {consejo && !listo && (
        <div className="mt-6 flex gap-4 border-t border-cen-linea pt-5">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-content-center rounded-2xl bg-cen-seleccion text-cen-verde-hover">
            <Lightbulb className="h-6 w-6" />
          </span>
          <div>
            <p className="m-0 text-base font-extrabold" style={DISPLAY}>{C.cargaConsejoRotulo}</p>
            <p className="m-0 mt-0.5 text-lg leading-snug text-cen-cuerpo">{consejo[lang]}</p>
            <p className="m-0 mt-1 text-sm text-cen-suave">{C.cargaConsejoFuente}</p>
          </div>
        </div>
      )}
      {listo && (
        <button ref={boton} type="button" onClick={onVer} className={`${BTN_PRIMARIO} mt-7 w-full sm:w-auto sm:self-start`}>
          {C.verPlan} <Flecha />
        </button>
      )}
    </div>
  )
}

export function ErrorPlan({ C, onReintentar, onVolver }: { C: C; onReintentar: () => void; onVolver: () => void }) {
  return (
    <div role="alert" className="mx-auto flex min-h-[60vh] w-full max-w-[720px] flex-col justify-center px-4 py-10 sm:px-8">
      <span aria-hidden className="grid h-16 w-16 place-content-center rounded-[20px] bg-[#FCE9B6] text-cen-aviso-texto">
        <CircleAlert className="h-7 w-7" />
      </span>
      <h1 className="mb-0 mt-5 text-[2rem] font-black leading-tight" style={DISPLAY}>{C.errTitulo}</h1>
      <p className="mb-0 mt-2 text-xl leading-normal text-cen-cuerpo">{C.errCuerpo}</p>
      <p className="mb-0 mt-3 text-base text-cen-suave">{C.errGuardado}</p>
      <button type="button" onClick={onReintentar} className={`${BTN_PRIMARIO} mt-6 w-full`}>{C.errReintentar}</button>
      <button type="button" onClick={onVolver} className={`${ENLACE} mt-3 self-center`}>‹ {C.errVolver}</button>
    </div>
  )
}
