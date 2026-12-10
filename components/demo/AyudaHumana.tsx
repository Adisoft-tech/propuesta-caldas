'use client'

import { useState } from 'react'
import { LifeBuoy, MessageCircle, Phone } from 'lucide-react'
import { SOPORTE, enlaceTelefonoSoporte, enlaceWhatsAppSoporte, haySoporte } from '@/lib/soporte'
import Modal from './Modal'

/* "Necesito ayuda de una persona" (TER-55). Solo existe si el cliente definió un canal
   (lib/soporte.ts): sin número configurado no renderiza NADA, ni un botón vacío. */

const TXT = {
  es: {
    boton: 'Necesito ayuda de una persona',
    corto: 'Ayuda',
    titulo: 'Habla con una persona',
    intro: 'Si algo no te queda claro, escríbenos o llámanos.',
    horario: 'Horario',
    whatsapp: 'Escribirnos por WhatsApp',
    llamar: 'Llamarnos',
    cerrar: 'Cerrar',
    mensaje: 'Hola, necesito ayuda con mi plan de viaje por Caldas.',
  },
  en: {
    boton: 'I need help from a person',
    corto: 'Help',
    titulo: 'Talk to a person',
    intro: 'If something is not clear, message us or call us.',
    horario: 'Hours',
    whatsapp: 'Message us on WhatsApp',
    llamar: 'Call us',
    cerrar: 'Close',
    mensaje: 'Hi, I need help with my travel plan for Caldas.',
  },
} as const

export default function AyudaHumana({
  lang,
  variante = 'boton',
  className = '',
}: {
  lang: 'es' | 'en'
  /** 'icono': redondo, para la cabecera; 'boton': con texto completo. */
  variante?: 'icono' | 'boton'
  className?: string
}) {
  const [abierto, setAbierto] = useState(false)
  if (!haySoporte) return null
  const t = TXT[lang]
  const wa = enlaceWhatsAppSoporte(t.mensaje)
  const tel = enlaceTelefonoSoporte()

  const base =
    'cursor-pointer items-center justify-center gap-2 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]'
  const grande =
    'inline-flex min-h-[3rem] w-full rounded-full px-5 py-3 text-base'

  return (
    <>
      {variante === 'icono' ? (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label={t.boton}
          title={t.boton}
          className={`${base} inline-flex h-[44px] min-w-[44px] rounded-full border border-cen-verde bg-cen-seleccion px-3 text-[0.82rem] text-cen-verde-hover hover:brightness-95 ${className}`}
        >
          <LifeBuoy className="h-5 w-5 shrink-0" aria-hidden />
          <span className="max-[479px]:sr-only">{t.corto}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className={`${base} ${grande} border border-cen-verde bg-cen-seleccion text-cen-verde-hover hover:brightness-95 ${className}`}
        >
          <LifeBuoy className="h-5 w-5" aria-hidden /> {t.boton}
        </button>
      )}

      <Modal open={abierto} onClose={() => setAbierto(false)} title={t.titulo} closeLabel={t.cerrar}>
        <p className="text-base leading-relaxed text-cen-texto">{t.intro}</p>
        {SOPORTE.horario && (
          <p className="mt-2 text-base text-cen-texto">
            <b>{t.horario}:</b> {SOPORTE.horario}
          </p>
        )}
        <div className="mt-4 flex flex-col gap-2.5">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className={`${base} ${grande} bg-[#1B7F43] text-white hover:brightness-95`}>
              <MessageCircle className="h-5 w-5" aria-hidden /> {t.whatsapp}
            </a>
          )}
          {tel && (
            <a href={tel} className={`${base} ${grande} border border-black/15 bg-white text-cen-texto hover:border-cen-verde/40`}>
              <Phone className="h-5 w-5" aria-hidden /> {t.llamar}
            </a>
          )}
        </div>
      </Modal>
    </>
  )
}
