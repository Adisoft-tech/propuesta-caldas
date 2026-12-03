/* ============================================================================
 * Contacto humano configurable (TER-55)
 * ----------------------------------------------------------------------------
 * "¿Necesitas ayuda? Escríbenos por WhatsApp / llámanos". El número y el horario
 * los define el cliente (la Gobernación o Adisoft): NO están en el repositorio y
 * NO se inventan. Se configuran con variables de entorno públicas (se leen al
 * compilar, así que cambiarlas exige un despliegue nuevo):
 *
 *   NEXT_PUBLIC_SOPORTE_WHATSAPP   solo dígitos con indicativo de país, p. ej. 573001234567
 *   NEXT_PUBLIC_SOPORTE_TELEFONO   igual, para llamadas (opcional)
 *   NEXT_PUBLIC_SOPORTE_HORARIO    texto corto, p. ej. "Lunes a viernes, 8:00 a 17:00"
 *
 * Si no hay WhatsApp ni teléfono, `haySoporte` es false y el botón no se muestra.
 * Cada variable se lee con su nombre literal: Next solo sustituye así las NEXT_PUBLIC_.
 * ==========================================================================*/

const soloDigitos = (v: string | undefined) => (v ?? '').replace(/\D/g, '')
/** Un número con indicativo tiene entre 10 y 15 dígitos; cualquier otra cosa se ignora. */
const numero = (v: string | undefined): string | null => {
  const d = soloDigitos(v)
  return d.length >= 10 && d.length <= 15 ? d : null
}

export const SOPORTE = {
  whatsapp: numero(process.env.NEXT_PUBLIC_SOPORTE_WHATSAPP),
  telefono: numero(process.env.NEXT_PUBLIC_SOPORTE_TELEFONO),
  horario: (process.env.NEXT_PUBLIC_SOPORTE_HORARIO ?? '').trim().slice(0, 120) || null,
} as const

/** ¿Hay un canal humano definido? Si no, no se muestra ningún botón de ayuda. */
export const haySoporte = SOPORTE.whatsapp !== null || SOPORTE.telefono !== null

/** Enlace de WhatsApp al soporte con un texto inicial SIN datos personales. */
export const enlaceWhatsAppSoporte = (texto: string): string | null =>
  SOPORTE.whatsapp ? `https://wa.me/${SOPORTE.whatsapp}?text=${encodeURIComponent(texto)}` : null

export const enlaceTelefonoSoporte = (): string | null => (SOPORTE.telefono ? `tel:+${SOPORTE.telefono}` : null)
