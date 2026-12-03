/* ============================================================================
 * Mensaje corto para compartir el plan por WhatsApp (TER-55)
 * ----------------------------------------------------------------------------
 * Puro (sin red ni React) para poder probarse con `node --test`.
 *
 * Reglas del mensaje:
 *  - 600 caracteres como máximo, enlace incluido: el enlace SIEMPRE se conserva
 *    y lo que se recorta es el resto.
 *  - Empieza con un saludo y el título; después, los municipios por día, UNA línea
 *    de seguridad con su fuente (si el plan toca el volcán) y el enlace al plan.
 *  - Sin emojis ni símbolos raros (viñetas, «!», flechas): solo letras, números y
 *    puntuación común. Los títulos que vienen del catálogo se limpian.
 *  - Sin enlace (cuando no se pudo guardar el plan) incluye unos lugares para que
 *    el mensaje siga siendo útil.
 * ==========================================================================*/

import type { PlanDay } from './plan'

export const LIMITE_MENSAJE = 600

type Alerta = NonNullable<PlanDay['alertas']>[number]

export type OpcionesMensaje = {
  dias: Pick<PlanDay, 'municipio' | 'items' | 'alertas'>[]
  lang: 'es' | 'en'
  /** Enlace permanente al plan; null si no se pudo crear. */
  url: string | null
  /** Quien arma el plan lo manda a otra persona (modo acompañante). */
  acompanante?: boolean
  /** Nombre de quien viaja, para el saludo (solo en modo acompañante). */
  nombreViajero?: string
  /** Nombre del producto, para la firma final si sobra espacio. */
  marca?: string
}

const T = {
  es: {
    propio: (n: number) => `Hola, este es mi plan de viaje por Caldas (${n} ${n === 1 ? 'día' : 'días'}):`,
    paraOtro: (n: number, nombre?: string) =>
      `Hola${nombre ? ` ${nombre}` : ''}, te armé este plan de viaje por Caldas (${n} ${n === 1 ? 'día' : 'días'}):`,
    dia: 'Día',
    municipios: 'Municipios',
    lugares: 'Lugares',
    aviso: (nivel: string, fecha: string, alDia: boolean) =>
      `Aviso de seguridad: alerta ${nivel} del volcán Nevado del Ruiz, según el Servicio Geológico Colombiano (${fecha}).${alDia ? '' : ' Puede no estar al día.'}`,
    enlace: (url: string) => `Mira el plan completo aquí: ${url}`,
    sinEnlace: 'Pídeme el plan completo si lo necesitas.',
    firma: (m: string) => `Hecho con ${m}.`,
  },
  en: {
    propio: (n: number) => `Hi, this is my travel plan for Caldas (${n} ${n === 1 ? 'day' : 'days'}):`,
    paraOtro: (n: number, nombre?: string) =>
      `Hi${nombre ? ` ${nombre}` : ''}, I put together this travel plan for Caldas (${n} ${n === 1 ? 'day' : 'days'}):`,
    dia: 'Day',
    municipios: 'Towns',
    lugares: 'Places',
    aviso: (nivel: string, fecha: string, alDia: boolean) =>
      `Safety notice: ${nivel} alert for the Nevado del Ruiz volcano, per the Colombian Geological Survey (${fecha}).${alDia ? '' : ' It may be out of date.'}`,
    enlace: (url: string) => `See the full plan here: ${url}`,
    sinEnlace: 'Ask me for the full plan if you need it.',
    firma: (m: string) => `Made with ${m}.`,
  },
} as const

const NIVEL_TXT = {
  es: { verde: 'verde', amarilla: 'amarilla', naranja: 'naranja', roja: 'roja' },
  en: { verde: 'green', amarilla: 'yellow', naranja: 'orange', roja: 'red' },
} as const
const GRAVEDAD: Record<Alerta['nivel'], number> = { verde: 0, amarilla: 1, naranja: 2, roja: 3 }

/** Solo letras, números y puntuación común: sin emojis, viñetas, flechas, comillas rizadas ni «!». */
export function limpiarTexto(t: string): string {
  return t
    .normalize('NFC')
    .replace(/[‘’‛]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\p{L}\p{N} .,:;()/'"\-+&@#%?¿\n]/gu, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
}

/** Corta en el último espacio antes de `max` y agrega «...» (tres puntos simples). */
function acortar(t: string, max: number): string {
  if (t.length <= max) return t
  if (max <= 3) return t.slice(0, Math.max(0, max))
  const corte = t.slice(0, max - 3)
  const sp = corte.lastIndexOf(' ')
  return `${(sp > max * 0.5 ? corte.slice(0, sp) : corte).replace(/[ ,;:]+$/, '')}...`
}

/** La alerta más grave de todo el plan, o null. */
export function alertaMasGrave(dias: OpcionesMensaje['dias']): Alerta | null {
  let mejor: Alerta | null = null
  for (const d of dias) for (const a of d.alertas ?? []) if (!mejor || GRAVEDAD[a.nivel] > GRAVEDAD[mejor.nivel]) mejor = a
  return mejor
}

/** Arma el mensaje (≤ LIMITE_MENSAJE caracteres). */
export function mensajeWhatsApp(o: OpcionesMensaje): string {
  const t = T[o.lang]
  const n = o.dias.length
  const nombre = o.nombreViajero ? limpiarTexto(o.nombreViajero).slice(0, 30) : undefined
  const saludo = o.acompanante ? t.paraOtro(n, nombre || undefined) : t.propio(n)

  const al = alertaMasGrave(o.dias)
  const aviso = al
    ? t.aviso(NIVEL_TXT[o.lang][al.nivel], limpiarTexto(al.fecha), al.enVivo !== false && al.vigente !== false)
    : null

  const cola = o.url ? t.enlace(o.url) : t.sinEnlace
  const presupuestoCabeza = LIMITE_MENSAJE - cola.length - 1 // -1: el salto de línea antes de la cola

  const lineas: string[] = [saludo]
  const cabe = (extra: string) => [...lineas, extra].join('\n').length <= presupuestoCabeza

  // 1) La línea de seguridad pesa más que el detalle por día.
  if (aviso) {
    const a = cabe(aviso) ? aviso : acortar(aviso, Math.max(0, presupuestoCabeza - lineas.join('\n').length - 1))
    if (a.length > 20) lineas.push(a)
  }

  // 2) Los días: lista completa; si no cabe, solo municipios sin repetir; si no, recortada.
  const porDia = o.dias.map((d, i) => `${t.dia} ${i + 1}: ${limpiarTexto(d.municipio)}`).join('. ') + '.'
  const unicos = [...new Set(o.dias.map((d) => limpiarTexto(d.municipio)))]
  const soloMunis = `${t.municipios}: ${unicos.join(', ')}.`
  const diasLinea = [porDia, soloMunis].find(cabe) ?? acortar(soloMunis, Math.max(0, presupuestoCabeza - lineas.join('\n').length - 1))
  // Los días van antes del aviso en la lectura, pero se decidieron después para no quitarle sitio.
  lineas.splice(1, 0, diasLinea)

  // 3) Sin enlace: unos lugares para que el mensaje sirva por sí solo.
  if (!o.url) {
    const lugares = o.dias
      .flatMap((d) => d.items.slice(0, 1).map((it) => limpiarTexto(it.title)))
      .filter(Boolean)
      .slice(0, 6)
    if (lugares.length) {
      const l = `${t.lugares}: ${lugares.join('; ')}.`
      if (cabe(l)) lineas.push(l)
      else {
        const hueco = presupuestoCabeza - lineas.join('\n').length - 1
        if (hueco > 40) lineas.push(acortar(l, hueco))
      }
    }
  }

  // 4) Firma, si sobra espacio.
  if (o.marca) {
    const f = t.firma(limpiarTexto(o.marca))
    if (cabe(f)) lineas.push(f)
  }

  const cuerpo = lineas.join('\n')
  // Garantía final: nunca más del límite; el enlace no se recorta.
  const salida = `${cuerpo}\n${cola}`
  return salida.length <= LIMITE_MENSAJE ? salida : `${acortar(cuerpo, presupuestoCabeza)}\n${cola}`
}
