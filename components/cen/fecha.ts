/** «2026-11-02» → «2 de noviembre de 2026» (sin depender de la zona horaria del servidor). */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  if (!a || !m || !d) return iso
  return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}
