/* ============================================================================
 * Formulario de envío del plan — validación pura (TER-58)
 * ----------------------------------------------------------------------------
 * Sin React ni red, para poder probarse con `node --test`. Lo que se valida aquí
 * debe coincidir con lo que /api/enviar acepta (app/api/enviar/route.ts): mismo
 * formato de correo y fecha AAAA-MM-DD.
 * ==========================================================================*/

/** Mismo patrón que /api/enviar: algo@dominio.ext, sin espacios. */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type ErrorCorreo = 'vacio' | 'sin-arroba' | 'formato'

/** `null` si el correo sirve; si no, qué le pasa (para decirlo con palabras claras). */
export function errorDeCorreo(valor: string): ErrorCorreo | null {
  const v = valor.trim()
  if (!v) return 'vacio'
  if (v.length > 254) return 'formato'
  if (!v.includes('@')) return 'sin-arroba'
  return EMAIL_RE.test(v) ? null : 'formato'
}

/** Días que tiene un mes (mes de 1 a 12), con años bisiestos. */
export const diasDelMes = (mes: number, anio: number): number => new Date(Date.UTC(anio, mes, 0)).getUTCDate()

/** Lo que la persona eligió en los tres selectores ('' = todavía no eligió). */
export type FechaSel = { dia: string; mes: string; anio: string }

export type MotivoFecha = 'incompleta' | 'no-existe' | 'pasada'
export type ResultadoFecha = { ok: true; iso: string } | { ok: false; motivo: MotivoFecha }

const dos = (n: number) => String(n).padStart(2, '0')

/** Convierte día/mes/año a AAAA-MM-DD, o dice por qué no sirve. `hoyISO` es AAAA-MM-DD. */
export function fechaDeSelectores(s: FechaSel, hoyISO: string): ResultadoFecha {
  if (!s.dia || !s.mes || !s.anio) return { ok: false, motivo: 'incompleta' }
  const d = Number(s.dia)
  const m = Number(s.mes)
  const y = Number(s.anio)
  if (![d, m, y].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || d > diasDelMes(m, y)) {
    return { ok: false, motivo: 'no-existe' }
  }
  const iso = `${y}-${dos(m)}-${dos(d)}`
  if (iso < hoyISO) return { ok: false, motivo: 'pasada' }
  return { ok: true, iso }
}

/** Años que se ofrecen: el actual y el siguiente (un viaje se planea con poca anticipación). */
export const aniosDisponibles = (hoyISO: string): number[] => {
  const y = Number(hoyISO.slice(0, 4))
  return [y, y + 1]
}

/** Si cambió el mes o el año y el día elegido ya no existe (31 en abril), lo borra. */
export function ajustarDia(s: FechaSel): FechaSel {
  if (!s.dia || !s.mes || !s.anio) return s
  return Number(s.dia) > diasDelMes(Number(s.mes), Number(s.anio)) ? { ...s, dia: '' } : s
}
