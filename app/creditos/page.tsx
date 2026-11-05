import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { MARCA } from '@/lib/marca'
import { IMAGENES } from '@/lib/imagenes'
import { FUENTE_ALTITUD, FUENTE_TRASLADOS } from '@/lib/territorio'

export const metadata: Metadata = {
  title: `Créditos de imágenes y datos · ${MARCA.nombre}`,
  description: 'Autor, licencia y fuente de cada foto y de los datos de altitud y traslados usados en el demo.',
}

export default function Page() {
  const lista = Object.entries(IMAGENES)
  return (
    <div className="h-screen overflow-y-auto bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <a href="/" className="inline-flex items-center gap-1.5 text-[0.85rem] font-semibold text-accent underline-offset-2 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Volver a {MARCA.nombre}
        </a>
        <h1 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-4xl">Créditos de imágenes y datos</h1>
        <p className="mt-2 max-w-[70ch] text-[0.95rem] leading-relaxed text-cloud/80">
          Las fotos de municipios, rutas y tarjetas del demo son de Wikimedia Commons, con licencia libre. Se descargaron a este
          proyecto (no se enlazan desde otro sitio) el 2026-11-05 y se verificó que cada archivo fuera una imagen válida. Las
          ilustraciones de las opciones del cuestionario son dibujos propios de Adisoft.
        </p>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {lista.map(([id, c]) => (
            <li key={id} className="flex gap-3 rounded-2xl border border-black/[0.08] bg-white p-3">
              <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-black/[0.05]">
                <Image src={c.src} alt="" fill sizes="96px" className="object-cover" />
              </span>
              <div className="min-w-0 text-[0.8rem] leading-snug text-cloud/85">
                <p className="font-semibold text-ink">{c.titulo}</p>
                <p>Autor: {c.autor}</p>
                <p>
                  Licencia:{' '}
                  <a href={c.licenciaUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline underline-offset-2">
                    {c.licencia}
                  </a>
                </p>
                <a href={c.fuente} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[0.74rem] font-semibold text-accent underline underline-offset-2">
                  Página en Commons <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 font-display text-2xl text-ink">Datos</h2>
        <ul className="mt-3 space-y-2 text-[0.88rem] leading-snug text-cloud/85">
          <li>
            <b>Altitud y coordenadas de los 27 municipios:</b>{' '}
            <a href={FUENTE_ALTITUD.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline underline-offset-2">{FUENTE_ALTITUD.label}</a>.
            Valores de referencia del municipio, no de un atractivo concreto.
          </li>
          <li>
            <b>Tiempos y distancias por carretera entre municipios:</b>{' '}
            <a href={FUENTE_TRASLADOS.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline underline-offset-2">{FUENTE_TRASLADOS.label}</a>
            , con datos de OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL). Es una estimación sin tráfico ni cierres de vía.
          </li>
          <li>
            <b>Fichas, dificultad, duración y coordenadas de las experiencias:</b> catálogo público de{' '}
            <a href="https://esnatural.caldas.gov.co" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline underline-offset-2">esnatural.caldas.gov.co</a>.
          </li>
          <li>
            <b>Consejos y rutas temáticas:</b> ideas editoriales de Adisoft; son sugerencias, no verificaciones ni datos del catálogo.
          </li>
        </ul>
      </div>
    </div>
  )
}
