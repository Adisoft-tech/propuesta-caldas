import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import DeclararCriterio from '@/components/prestador/DeclararCriterio'
import { vistaDeDocumento } from '@/components/prestador/documento'
import { EstadoPill, PorVencerPill } from '@/components/prestador/EstadoPill'
import { fechaDeInstante, fechaLarga, pesoLegible } from '@/components/prestador/formato'
import SubirDocumento from '@/components/prestador/SubirDocumento'
import type { OpcionDocumento } from '@/components/prestador/SubirDocumento'
import { Alerta, Pantalla, btnSecundario, tarjeta, textoSuave } from '@/components/prestador/ui'
import { CRITERIOS, MODULOS, hoyISO } from '@/lib/sellos'
import { documentosActuales, documentosAceptadosPor, estadoDeCriterio, historialDe } from '@/lib/prestador/estado'
import { CRITERIO, CRITERIO_CORTO, CRITERIO_PIDE, DOC_CONSEJO, DOC_NOMBRE, DOC_REFERENCIA, AVANCE, noVenceTexto, venceElTexto, SUBIR } from '@/lib/prestador/textos'
import { requerir } from '../../contexto'

export const metadata: Metadata = { title: 'Un tema de tu avance' }

export default async function Page({ params }: { params: Promise<{ criterio: string }> }) {
  const { criterio: id } = await params
  const c = CRITERIOS.find((x) => x.id === id)
  if (!c) notFound()

  const { expediente } = await requerir('expediente')
  if (!expediente) redirect('/prestador/modulos')
  // Solo se abren criterios de los temas que la persona eligió.
  if (!expediente.modulos.includes(c.modulo)) redirect('/prestador/expediente')

  const hoy = hoyISO()
  const estado = estadoDeCriterio(c, expediente, hoy)
  const declarado = expediente.declaraciones.some((d) => d.criterioId === c.id)
  const modulo = MODULOS.find((m) => m.id === c.modulo)!
  const actuales = documentosActuales(expediente.documentos)

  const opciones: OpcionDocumento[] = documentosAceptadosPor(c.id, expediente.modulos).map((o) => ({
    tipo: o.tipo,
    nombre: DOC_NOMBRE[o.tipo],
    ...(DOC_CONSEJO[o.tipo] ? { consejo: DOC_CONSEJO[o.tipo] } : {}),
    referencia: DOC_REFERENCIA[o.tipo] ?? SUBIR.labelReferencia,
    adelanta: o.sirveParaMas.map((otro) => CRITERIO_CORTO[otro.id] ?? otro.texto),
    version: actuales.find((d) => d.tipo === o.tipo)?.version ?? null,
  }))

  // Qué documento se propone subir: el que está rechazado o vencido; si no, el que ya hay; si no, el primero.
  const tipoInicial = estado.documento && c.acepta.includes(estado.documento.tipo) ? estado.documento.tipo : opciones[0]!.tipo
  const formularioAbierto = estado.estado === 'sin-evidencia' || estado.estado === 'declarado' || estado.estado === 'rechazado' || estado.estado === 'vencido'

  return (
    <Pantalla paso="expediente" titulo={CRITERIO_CORTO[c.id] ?? c.texto} sub={`Tema: ${modulo.nombre}`} volverA="/prestador/expediente" volverTexto={CRITERIO.volver}>
      <div className="space-y-8">
        {/* ------------------------------------------------------ qué se pide */}
        <section aria-labelledby="que-pide">
          <h2 id="que-pide" className="font-display text-xl text-ink">
            {CRITERIO.quePide}
          </h2>
          <p className="mt-2 text-lg">{CRITERIO_PIDE[c.id] ?? c.texto}</p>
          {c.critico && <p className={`mt-2 text-base font-semibold ${textoSuave}`}>{AVANCE.necesario}</p>}
        </section>

        {/* ------------------------------------------------------ cómo vas */}
        <section aria-labelledby="como-vas">
          <h2 id="como-vas" className="font-display text-xl text-ink">
            {CRITERIO.estadoTitulo}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <EstadoPill estado={estado.estado} motivo={estado.motivoRechazo} diasVencido={estado.estado === 'vencido' && estado.diasParaVencer !== null ? -estado.diasParaVencer : null} />
            {estado.porVencer && estado.diasParaVencer !== null && <PorVencerPill dias={estado.diasParaVencer} />}
          </div>
          {estado.documento && (
            <p className={`mt-2 text-base ${textoSuave}`}>
              {DOC_NOMBRE[estado.documento.tipo]} · {estado.documento.vence ? venceElTexto(fechaLarga(estado.documento.vence)) : noVenceTexto}
            </p>
          )}
          {estado.estado === 'rechazado' && (
            <div className="mt-3">
              <Alerta tipo="error">{CRITERIO.rechazadoAviso}</Alerta>
            </div>
          )}
          {estado.estado === 'vencido' && (
            <div className="mt-3">
              <Alerta tipo="aviso">{CRITERIO.vencidoAviso}</Alerta>
            </div>
          )}
        </section>

        {/* ------------------------------------------------- subir documento */}
        <section aria-labelledby="subir-titulo" className={tarjeta}>
          <h2 id="subir-titulo" className="font-display text-xl text-ink">
            {CRITERIO.documentoTitulo}
          </h2>
          <p className={`mt-1 text-base ${textoSuave}`}>{CRITERIO.documentoAyuda(opciones.length)}</p>
          <div className="mt-4">
            <SubirDocumento
              opciones={opciones}
              tipoInicial={tipoInicial}
              abierto={formularioAbierto}
              volverA="/prestador/expediente"
              volverTexto={CRITERIO.volverAvance}
              textoAbrir={CRITERIO.subirNuevo}
            />
          </div>
        </section>

        {/* -------------------------------------------------------- declarar */}
        {estado.estado !== 'aceptado' && estado.estado !== 'en-revision' && (
          <section aria-labelledby="declarar-titulo">
            <h2 id="declarar-titulo" className="font-display text-xl text-ink">
              {CRITERIO.declararTitulo}
            </h2>
            <div className="mt-2">
              <DeclararCriterio criterioId={c.id} declarado={declarado} />
            </div>
          </section>
        )}

        {/* ------------------------------------------------------- historial */}
        <section aria-labelledby="historial">
          <h2 id="historial" className="font-display text-xl text-ink">
            {CRITERIO.historialTitulo}
          </h2>
          {c.acepta.every((t) => historialDe(expediente.documentos, t).length === 0) ? (
            <p className={`mt-2 text-lg ${textoSuave}`}>{CRITERIO.historialVacio}</p>
          ) : (
            <div className="mt-3 space-y-5">
              {c.acepta.map((tipo) => {
                const versiones = historialDe(expediente.documentos, tipo)
                if (versiones.length === 0) return null
                return (
                  <div key={tipo}>
                    {c.acepta.length > 1 && <h3 className="font-display text-lg text-ink">{DOC_NOMBRE[tipo]}</h3>}
                    <ol className="mt-2 space-y-3">
                      {versiones.map((d, i) => {
                        const v = vistaDeDocumento(d, hoy)
                        const esActual = i === 0
                        return (
                          <li key={d.id} className={tarjeta}>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-lg text-ink">{CRITERIO.version(d.version)}</span>
                              {esActual && <span className="rounded-full bg-black/[0.07] px-2.5 py-0.5 text-sm font-semibold text-[#3A3F35]">{CRITERIO.actual}</span>}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <EstadoPill estado={v.estado} motivo={d.motivoRechazo} diasVencido={v.estado === 'vencido' && v.dias !== null ? -v.dias : null} />
                              {esActual && v.porVencer && v.dias !== null && <PorVencerPill dias={v.dias} />}
                            </div>
                            {d.motivoRechazo && v.estado !== 'rechazado' && <p className="mt-2 text-base font-semibold text-[#8A0F2F]">{CRITERIO.motivo(d.motivoRechazo)}</p>}
                            <p className={`mt-2 text-base ${textoSuave}`}>
                              {CRITERIO.subidoEl(fechaDeInstante(d.subidoEn))} · {CRITERIO.emitidoEl(fechaLarga(d.emitido))}
                            </p>
                            <p className={`text-base ${textoSuave}`}>{d.vence ? venceElTexto(fechaLarga(d.vence)) : noVenceTexto}</p>
                            <p className={`break-words text-base ${textoSuave}`}>
                              {d.archivo.nombre} · {pesoLegible(d.archivo.bytes)}
                            </p>
                            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                              <a
                                href={`/api/prestador/documentos/${encodeURIComponent(d.id)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={CRITERIO.verArchivoDe(d.archivo.nombre)}
                                className={btnSecundario}
                              >
                                <ExternalLink className="h-5 w-5" aria-hidden /> {CRITERIO.verArchivo}
                              </a>
                              {esActual && (v.estado === 'rechazado' || v.estado === 'vencido') && (
                                <Link href="#subir" className={btnSecundario}>
                                  {CRITERIO.subirNuevo}
                                </Link>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ol>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </Pantalla>
  )
}
