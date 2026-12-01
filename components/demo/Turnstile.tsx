'use client'

/* Widget de Cloudflare Turnstile para el envío del plan por correo (TER-29).
 * Solo se muestra si NEXT_PUBLIC_TURNSTILE_SITE_KEY está configurada; sin ella
 * el formulario funciona igual (el servidor tampoco exige el token). */

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let cargando: Promise<void> | null = null
function cargarScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  if (!cargando) {
    cargando = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = SRC
      s.async = true
      s.onload = () => resolve()
      s.onerror = () => {
        cargando = null
        reject(new Error('turnstile'))
      }
      document.head.appendChild(s)
    })
  }
  return cargando
}

export type TurnstileHandle = { reset: () => void }

export const Turnstile = forwardRef<TurnstileHandle, { lang: 'es' | 'en'; onToken: (t: string | null) => void }>(
  function Turnstile({ lang, onToken }, ref) {
    const el = useRef<HTMLDivElement>(null)
    const id = useRef<string | null>(null)
    const cb = useRef(onToken)
    cb.current = onToken

    useImperativeHandle(ref, () => ({
      reset: () => {
        cb.current(null)
        if (id.current && window.turnstile) window.turnstile.reset(id.current)
      },
    }))

    useEffect(() => {
      if (!TURNSTILE_SITE_KEY) return
      let vivo = true
      cargarScript()
        .then(() => {
          if (!vivo || !el.current || !window.turnstile) return
          id.current = window.turnstile.render(el.current, {
            sitekey: TURNSTILE_SITE_KEY,
            language: lang,
            size: 'flexible',
            appearance: 'interaction-only',
            callback: (t: string) => cb.current(t),
            'expired-callback': () => cb.current(null),
            'error-callback': () => cb.current(null),
          })
        })
        .catch(() => cb.current(null))
      return () => {
        vivo = false
        if (id.current && window.turnstile) window.turnstile.remove(id.current)
        id.current = null
      }
    }, [lang])

    if (!TURNSTILE_SITE_KEY) return null
    return <div ref={el} className="mt-3 empty:hidden" />
  },
)
