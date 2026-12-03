import { Mail, MessageCircle } from 'lucide-react'
import { AYUDA, CONTACTO_CORREO } from '@/lib/prestador/textos'

/* Botón "¿Necesitas ayuda?" — visible en todas las pantallas del portal.
 *
 * Variable de entorno (opcional): NEXT_PUBLIC_SOPORTE_WHATSAPP
 *   Número de WhatsApp de soporte, SOLO dígitos con indicativo de país (p. ej. 573001234567).
 *   Si existe, el botón abre https://wa.me/<número>?text=<texto prellenado sin datos personales>.
 *   Si no existe (o no son solo dígitos), abre el correo hello@adisoftco.com.
 *   Nunca hay un número por defecto. Ver .env.example. */

const WHATSAPP = process.env.NEXT_PUBLIC_SOPORTE_WHATSAPP?.trim() ?? ''

export function enlaceAyuda(): { href: string; canal: 'whatsapp' | 'correo' } {
  if (/^\d{8,15}$/.test(WHATSAPP)) {
    return { href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(AYUDA.textoWhatsapp)}`, canal: 'whatsapp' }
  }
  return {
    href: `mailto:${CONTACTO_CORREO}?subject=${encodeURIComponent(AYUDA.asuntoCorreo)}&body=${encodeURIComponent(AYUDA.cuerpoCorreo)}`,
    canal: 'correo',
  }
}

export default function BotonAyuda({ className = '' }: { className?: string }) {
  const { href, canal } = enlaceAyuda()
  const Icon = canal === 'whatsapp' ? MessageCircle : Mail
  return (
    <a
      href={href}
      {...(canal === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      aria-label={canal === 'whatsapp' ? AYUDA.botonWhatsapp : AYUDA.botonCorreo}
      className={`inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full border-2 border-accent bg-white px-4 text-base font-semibold text-accent-hover transition hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 ${className}`}
    >
      <Icon className="h-5 w-5" aria-hidden /> {AYUDA.boton}
    </a>
  )
}
