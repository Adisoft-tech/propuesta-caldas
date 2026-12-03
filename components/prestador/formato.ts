/* Formato de fechas y pesos para el portal del prestador (español de Colombia). */

/** "10 de diciembre de 2026" a partir de AAAA-MM-DD. */
export function fechaLarga(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

/** Fecha (hora de Colombia) de un instante ISO, p. ej. el momento en que se subió un documento. */
export function fechaDeInstante(isoInstante: string): string {
  const d = new Date(isoInstante)
  if (Number.isNaN(d.getTime())) return isoInstante
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' })
}

/** "850 KB" / "1,4 MB". */
export function pesoLegible(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}
