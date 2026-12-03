'use client'

import { useCallback, useRef, useState } from 'react'
import { MARCA } from '@/lib/marca'
import { mensajeWhatsApp } from '@/lib/mensaje'
import type { PlanResponse } from '@/lib/plan'

/* ============================================================================
 * Compartir el plan por WhatsApp con un enlace permanente (TER-55)
 * ----------------------------------------------------------------------------
 * Al tocar «Enviar por WhatsApp»:
 *   1) se guarda una copia del plan en el servidor (POST /api/plan/compartir) y
 *      se recibe su enlace /p/<id>;
 *   2) se arma el mensaje corto (lib/mensaje.ts, ≤ 600 caracteres) con ese enlace;
 *   3) se abre WhatsApp en `wa.me`, sin número: la persona elige a quién se lo manda.
 * Si el enlace no se pudo crear (p. ej. aún no hay almacén en el servidor), el
 * mensaje sale igual, sin enlace y con unos lugares: compartir nunca queda bloqueado.
 * ==========================================================================*/

/** Solo lo necesario para la copia pública: sin las «opciones» del editor ni la logística. */
export function planLiviano(plan: PlanResponse) {
  return {
    days: plan.days.map((d) => ({
      n: d.n,
      slug: d.slug,
      municipio: d.municipio,
      subregion: d.subregion,
      plato: d.plato,
      narrative: d.narrative,
      narrativeSig: d.narrativeSig,
      headSig: d.headSig,
      items: d.items,
      comer: d.comer,
      dormir: d.dormir,
      comercios: d.comercios,
      operadores: d.operadores,
      alertas: d.alertas,
    })),
  }
}

/** Abre WhatsApp. Si el navegador bloquea la ventana (el aviso llegó tras una espera), navega en la misma pestaña. */
function abrir(href: string) {
  const w = window.open(href, '_blank')
  if (w) w.opener = null
  else window.location.href = href
}

export type EstadoCompartir = 'libre' | 'preparando'

export function useCompartir({
  plan,
  lang,
  acompanante,
  nombreViajero,
}: {
  /** null mientras el plan se está armando. */
  plan: PlanResponse | null
  lang: 'es' | 'en'
  acompanante: boolean
  nombreViajero: string
}) {
  const [estado, setEstado] = useState<EstadoCompartir>('libre')
  const [sinEnlace, setSinEnlace] = useState(false)
  const [copiado, setCopiado] = useState<'no' | 'si' | 'error'>('no')
  const cache = useRef<{ clave: string; url: string } | null>(null)

  /** Enlace /p/<id> del plan actual (o null si no se pudo crear). Se reutiliza si el plan no cambió. */
  const crearEnlace = useCallback(async (): Promise<string | null> => {
    if (!plan) return null
    const liviano = planLiviano(plan)
    const clave = `${lang}|${JSON.stringify(liviano)}`
    if (cache.current?.clave === clave) return cache.current.url
    try {
      const res = await fetch('/api/plan/compartir', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ plan: liviano, lang }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; id?: string } | null
      if (data?.ok && data.id) {
        const url = `${window.location.origin}/p/${data.id}`
        cache.current = { clave, url }
        return url
      }
    } catch {
      /* sin red: se manda sin enlace */
    }
    return null
  }, [plan, lang])

  const enviarWhatsApp = useCallback(async () => {
    if (!plan) return
    setEstado('preparando')
    setSinEnlace(false)
    const url = await crearEnlace()
    setEstado('libre')
    setSinEnlace(url === null)
    const texto = mensajeWhatsApp({
      dias: plan.days,
      lang,
      url,
      acompanante,
      nombreViajero: acompanante ? nombreViajero : undefined,
      marca: MARCA.nombre,
    })
    abrir(`https://wa.me/?text=${encodeURIComponent(texto)}`)
  }, [crearEnlace, plan, lang, acompanante, nombreViajero])

  const copiarEnlace = useCallback(async () => {
    setEstado('preparando')
    const url = await crearEnlace()
    setEstado('libre')
    if (!url) return setCopiado('error')
    try {
      await navigator.clipboard.writeText(url)
      setCopiado('si')
    } catch {
      setCopiado('error')
    }
    setTimeout(() => setCopiado('no'), 2500)
  }, [crearEnlace])

  return { estado, sinEnlace, copiado, enviarWhatsApp, copiarEnlace }
}
