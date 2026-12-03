import type { Metadata } from 'next'
import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import { vistaDeDocumento } from '@/components/prestador/documento'
import { EstadoPill, PorVencerPill } from '@/components/prestador/EstadoPill'
import { fechaDeInstante, fechaLarga, pesoLegible } from '@/components/prestador/formato'
import { Pantalla, btnPrimario, btnSecundario, tarjeta, textoSuave } from '@/components/prestador/ui'
import { hoyISO } from '@/lib/sellos'
import { criteriosQueSirveElDocumento, documentosActuales } from '@/lib/prestador/estado'
import { CRITERIO, DOCUMENTOS, DOC_NOMBRE, noVenceTexto, venceElTexto } from '@/lib/prestador/textos'
import { requerir } from '../contexto'

export const metadata: Metadata = { title: 'Tus documentos' }

export default async function Page() {
  const { expediente } = await requerir('expediente')
  const hoy = hoyISO()
  // Una fila por tipo de documento: la versión que cuenta hoy. El historial completo está en cada tema.
  const docs = documentosActuales(expediente?.documentos ?? [])
    .map((d) => ({ d, v: vistaDeDocumento(d, hoy) }))
    // Los que más urgen primero: vencidos, por vencer, rechazados, el resto.
    .sort((a, b) => rango(a.v) - rango(b.v) || (a.v.dias ?? 99999) - (b.v.dias ?? 99999))

  return (
    <Pantalla paso="expediente" titulo={DOCUMENTOS.titulo} sub={docs.length ? DOCUMENTOS.sub : undefined} volverA="/prestador/expediente" volverTexto={CRITERIO.volverAvance}>
      {docs.length === 0 ? (
        <div className={tarjeta}>
          <p className="text-lg">{DOCUMENTOS.vacio}</p>
          <Link href="/prestador/expediente" className={`${btnPrimario} mt-4`}>
            {DOCUMENTOS.vacioAccion}
          </Link>
        </div>
      ) : (
        <>
          <p className={`mb-3 text-base font-semibold ${textoSuave}`}>{DOCUMENTOS.cuenta(docs.length)}</p>
          <ul className="space-y-4">
            {docs.map(({ d, v }) => {
              const destino = criteriosQueSirveElDocumento(d.tipo, expediente?.modulos ?? [])[0]
              const resaltado = v.porVencer || v.estado === 'vencido'
              return (
                <li key={d.id} className={resaltado ? 'rounded-3xl border-2 border-[#E8871E] bg-[#FFF7E0] p-5' : tarjeta}>
                  <p className="font-display text-xl leading-snug text-ink">{DOC_NOMBRE[d.tipo]}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <EstadoPill estado={v.estado} motivo={d.motivoRechazo} diasVencido={v.estado === 'vencido' && v.dias !== null ? -v.dias : null} />
                    {v.porVencer && v.dias !== null && <PorVencerPill dias={v.dias} />}
                  </div>
                  <p className="mt-3 text-lg font-semibold">{d.vence ? venceElTexto(fechaLarga(d.vence)) : noVenceTexto}</p>
                  <p className={`mt-1 text-base ${textoSuave}`}>
                    {DOCUMENTOS.version(d.version)} · {CRITERIO.subidoEl(fechaDeInstante(d.subidoEn))}
                  </p>
                  <p className={`break-words text-base ${textoSuave}`}>
                    {d.archivo.nombre} · {pesoLegible(d.archivo.bytes)}
                  </p>
                  {d.referencia && <p className={`text-base ${textoSuave}`}>{DOCUMENTOS.referencia(d.referencia)}</p>}
                  <div className="mt-4 grid gap-2">
                    <a
                      href={`/api/prestador/documentos/${encodeURIComponent(d.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={CRITERIO.verArchivoDe(d.archivo.nombre)}
                      className={btnSecundario}
                    >
                      <ExternalLink className="h-5 w-5" aria-hidden /> {DOCUMENTOS.ver}
                    </a>
                    {destino ? (
                      <Link href={`/prestador/expediente/${destino.id}`} className={btnSecundario}>
                        {DOCUMENTOS.gestionar}
                      </Link>
                    ) : (
                      <p className={`text-base ${textoSuave}`}>{DOCUMENTOS.sinTema}</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Pantalla>
  )
}

function rango(v: { estado: string; porVencer: boolean }): number {
  if (v.estado === 'vencido') return 0
  if (v.porVencer) return 1
  if (v.estado === 'rechazado') return 2
  return 3
}
