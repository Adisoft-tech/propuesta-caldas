import type { Metadata } from 'next'
import Image from 'next/image'
import { MARCA } from '@/lib/marca'
import { IMAGENES } from '@/lib/imagenes'
import { FUENTE_ALTITUD, FUENTE_TRASLADOS } from '@/lib/territorio'
import { URL_BOLETINES_SGC } from '@/lib/seguridad'
import Pagina from '@/components/cen/Pagina'
import { Detalle, EnlaceExterno, Parrafo, Rotulo, Subtitulo, Titulo } from '@/components/cen/textos'

export const metadata: Metadata = {
  title: `Créditos de imágenes y datos · ${MARCA.nombre}`,
  description: 'Autor, licencia y fuente de cada foto y de los datos de altitud y traslados usados en el demo.',
}

const enlace = 'font-bold text-cen-verde-hover underline underline-offset-4 hover:text-cen-bosque'

export default function Page() {
  const lista = Object.entries(IMAGENES)
  return (
    <Pagina>
      <div className="max-w-[712px]">
        <Rotulo>Créditos</Rotulo>
        <Titulo>Quién tomó las fotos</Titulo>
        <Parrafo className="mt-3">
          Las fotos son de Wikimedia Commons y tienen licencia libre. Aquí está el autor de cada una.
        </Parrafo>
        <Parrafo suave className="mt-2 !text-base">
          Se descargaron a este proyecto (no se enlazan desde otro sitio) el 2026-11-05 y se verificó que cada archivo fuera una
          imagen válida. Las ilustraciones de las opciones del cuestionario son dibujos propios de Adisoft.
        </Parrafo>

        <ul className="mt-4">
          {lista.map(([id, c]) => (
            <li key={id} className="flex gap-4 border-t border-cen-linea py-3.5">
              <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-cen-linea">
                <Image src={c.src} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <div className="min-w-0">
                <strong className="block break-words text-[1.0625rem] leading-snug text-cen-texto">{c.titulo}</strong>
                <span className="text-base text-cen-suave">
                  Autor: {c.autor} · Licencia libre (
                  <a href={c.licenciaUrl} target="_blank" rel="noopener noreferrer" className={enlace}>
                    {c.licencia}
                    <span className="sr-only"> (se abre en otra pestaña)</span>
                  </a>
                  )
                </span>
                <br />
                <EnlaceExterno href={c.fuente}>
                  Ver en Wikimedia Commons<span className="sr-only">: {c.titulo}</span>
                </EnlaceExterno>
              </div>
            </li>
          ))}
        </ul>

        <Subtitulo className="mt-6">De dónde salen los datos</Subtitulo>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-[1.6] text-cen-cuerpo marker:text-cen-texto">
          <li>
            Lugares: catálogo{' '}
            <a href="https://esnatural.caldas.gov.co" target="_blank" rel="noopener noreferrer" className={enlace}>
              Caldas es Natural<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </li>
          <li>
            Avisos de seguridad:{' '}
            <a href={URL_BOLETINES_SGC} target="_blank" rel="noopener noreferrer" className={enlace}>
              Servicio Geológico Colombiano<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </li>
          <li>
            Negocios afectados: directorio{' '}
            <a href="https://esnaturalayudaracaldas.com/" target="_blank" rel="noopener noreferrer" className={enlace}>
              «Es natural ayudar a Caldas»<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </li>
          <li>
            Altura y distancias:{' '}
            <a href={FUENTE_ALTITUD.url} target="_blank" rel="noopener noreferrer" className={enlace}>
              Wikidata<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>{' '}
            y mapas libres (
            <a href={FUENTE_TRASLADOS.url} target="_blank" rel="noopener noreferrer" className={enlace}>
              OpenStreetMap<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
            )
          </li>
        </ul>

        <Detalle titulo="Detalle de las fuentes (para auditores)" className="mt-4">
          <ul className="space-y-3 text-base leading-snug text-cen-cuerpo">
            <li>
              <b className="text-cen-texto">Altitud y coordenadas de los 27 municipios:</b> {FUENTE_ALTITUD.label}. Valores de
              referencia del municipio, no de un atractivo concreto.
            </li>
            <li>
              <b className="text-cen-texto">Tiempos y distancias por carretera entre municipios:</b> {FUENTE_TRASLADOS.label}, con
              datos de OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL). Es una estimación sin tráfico ni cierres de
              vía.
            </li>
            <li>
              <b className="text-cen-texto">Fichas, dificultad, duración y coordenadas de las experiencias:</b> catálogo público de
              esnatural.caldas.gov.co.
            </li>
            <li>
              <b className="text-cen-texto">Consejos y rutas temáticas:</b> ideas editoriales de Adisoft; son sugerencias, no
              verificaciones ni datos del catálogo.
            </li>
          </ul>
        </Detalle>
      </div>
    </Pagina>
  )
}
