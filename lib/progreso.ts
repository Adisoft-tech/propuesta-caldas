/* ============================================================================
 * PROGRESO EN EL DISPOSITIVO — guardar y retomar el viaje sin servidor
 * ----------------------------------------------------------------------------
 * Todo se guarda SOLO en el navegador de la persona (localStorage); no se envía
 * a ningún servidor. Está pensado para quien cambia de app a media pregunta (por
 * ejemplo para contestar un WhatsApp), recarga, o a quien el sistema le mata la
 * pestaña: al volver puede continuar donde quedó.
 *
 * Reglas:
 *  - Cada registro lleva versión (`v`) y fecha (`t`); caduca a los 7 días.
 *  - Si el almacenamiento está bloqueado (modo privado, política del navegador) o
 *    lleno, TODAS las funciones fallan en silencio: la app funciona igual, solo que
 *    sin guardar.
 *  - Cualquier dato con forma inesperada se descarta (nunca se confía en lo leído).
 * ==========================================================================*/

const VERSION = 1
/** Un viaje sin terminar se conserva 7 días. */
export const VIDA_MS = 7 * 24 * 60 * 60 * 1000

const K_PROGRESO = 'rc.progreso.v1'
const K_PLAN = 'rc.plan.v1'
const K_TEXTO = 'rc.texto-grande.v1'
const K_ACOMP = 'rc.acompanante.v1'

function almacen(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

function leerJSON(clave: string): Record<string, unknown> | null {
  const ls = almacen()
  if (!ls) return null
  try {
    const raw = ls.getItem(clave)
    if (!raw) return null
    const o = JSON.parse(raw) as unknown
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null
    const r = o as Record<string, unknown>
    if (r.v !== VERSION || typeof r.t !== 'number') {
      ls.removeItem(clave)
      return null
    }
    if (Date.now() - r.t > VIDA_MS || r.t > Date.now() + 60_000) {
      ls.removeItem(clave)
      return null
    }
    return r
  } catch {
    return null
  }
}

function escribirJSON(clave: string, valor: Record<string, unknown>): boolean {
  const ls = almacen()
  if (!ls) return false
  try {
    ls.setItem(clave, JSON.stringify({ ...valor, v: VERSION, t: Date.now() }))
    return true
  } catch {
    return false // lleno o bloqueado
  }
}

function borrar(clave: string) {
  try {
    almacen()?.removeItem(clave)
  } catch {
    /* sin almacenamiento: nada que borrar */
  }
}

/* ------------------------------------------------------------------ viaje */
export type ProgresoGuardado = {
  /** Paso en que quedó la persona. */
  step: string
  /** Pasos recorridos (índice 0 = portada): permite reconstruir el botón Atrás. */
  path: string[]
  /** Perfil tal como se leyó: quien lo use debe sanearlo. */
  profile: unknown
  lang: 'es' | 'en'
  /** Cuándo se guardó (ms desde 1970). */
  t: number
}

export function leerProgreso(): ProgresoGuardado | null {
  const r = leerJSON(K_PROGRESO)
  if (!r) return null
  if (typeof r.step !== 'string' || !Array.isArray(r.path)) return null
  const path = r.path.filter((p): p is string => typeof p === 'string')
  return {
    step: r.step,
    path,
    profile: r.profile,
    lang: r.lang === 'en' ? 'en' : 'es',
    t: r.t as number,
  }
}

export const guardarProgreso = (p: Omit<ProgresoGuardado, 't'>) =>
  escribirJSON(K_PROGRESO, { step: p.step, path: p.path, profile: p.profile, lang: p.lang })

export const borrarProgreso = () => borrar(K_PROGRESO)

/* --------------------------------------------------- plan (con ediciones) */
export type PlanGuardado<P> = {
  /** Firma del perfil con que se generó: si el perfil cambia, el plan guardado ya no aplica. */
  sig: string
  lang: 'es' | 'en'
  /** ¿La persona lo editó (quitar / agregar / mover)? */
  edited: boolean
  ruta: string | null
  draft: P
}

export function leerPlan<P extends { days: unknown[] }>(sig: string): PlanGuardado<P> | null {
  const r = leerJSON(K_PLAN)
  if (!r || r.sig !== sig) return null
  const d = r.draft as { days?: unknown } | undefined
  if (!d || !Array.isArray(d.days) || d.days.length === 0) return null
  return {
    sig,
    lang: r.lang === 'en' ? 'en' : 'es',
    edited: r.edited === true,
    ruta: typeof r.ruta === 'string' ? r.ruta : null,
    draft: d as P,
  }
}

export const guardarPlan = <P>(p: PlanGuardado<P>) =>
  escribirJSON(K_PLAN, { sig: p.sig, lang: p.lang, edited: p.edited, ruta: p.ruta, draft: p.draft })

export const borrarPlan = () => borrar(K_PLAN)

/* --------------------------------------------------- modo acompañante */
/** Quien arma el plan para otra persona (TER-55). Solo en este dispositivo; el nombre nunca viaja al servidor. */
export type Acompanante = { on: boolean; nombre: string }

export function leerAcompanante(): Acompanante | null {
  const r = leerJSON(K_ACOMP)
  if (!r) return null
  return { on: r.on === true, nombre: typeof r.nombre === 'string' ? r.nombre.slice(0, 30) : '' }
}

export const guardarAcompanante = (a: Acompanante) => escribirJSON(K_ACOMP, { on: a.on, nombre: a.nombre.slice(0, 30) })
export const borrarAcompanante = () => borrar(K_ACOMP)

/** Borra todo lo del viaje (no toca la preferencia de tamaño de letra). */
export function borrarViaje() {
  borrarProgreso()
  borrarPlan()
  borrarAcompanante()
}

/* ------------------------------------------------ preferencia: texto grande */
/** `null` = la persona nunca lo ha elegido (el modo silver puede activarlo solo). */
export function leerTextoGrande(): boolean | null {
  const ls = almacen()
  if (!ls) return null
  try {
    const raw = ls.getItem(K_TEXTO)
    if (raw === '1') return true
    if (raw === '0') return false
    return null
  } catch {
    return null
  }
}

export function guardarTextoGrande(v: boolean) {
  try {
    almacen()?.setItem(K_TEXTO, v ? '1' : '0')
  } catch {
    /* sin almacenamiento: la preferencia vale solo en esta visita */
  }
}
