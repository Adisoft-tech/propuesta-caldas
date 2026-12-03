import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { EstadoPill, PorVencerPill } from '@/components/prestador/EstadoPill'
import { fechaLarga } from '@/components/prestador/formato'
import { Alerta, Pantalla, btnSecundario, btnTexto, tarjeta, textoSuave } from '@/components/prestador/ui'
import { NivelBarra } from '@/components/confianza/ui'
import { CRITERIOS, MODULOS, hoyISO } from '@/lib/sellos'
import type { Nivel } from '@/lib/sellos'
import { TERRITORIO_POR_SLUG } from '@/lib/territorio'
import { avisosDeVencimiento, criteriosQueSirveElDocumento, estadosDelExpediente, nivelesDelExpediente } from '@/lib/prestador/estado'
import { AVANCE, CRITERIO_CORTO, DOC_NOMBRE, FICHA, NIVEL_PORTAL, venceElTexto } from '@/lib/prestador/textos'
import { requerir } from '../contexto'

export const metadata: Metadata = { title: 'Tu avance' }

const rutaCriterio = (id: string) => `/prestador/expediente/${id}`

function TarjetaNivel({ titulo, nota, nivel, destacada, extra }: { titulo: string; nota: string; nivel: Nivel; destacada?: boolean; extra?: string }) {
  const n = NIVEL_PORTAL[nivel]
  return (
    <section className={destacada ? 'rounded-3xl border-2 border-accent bg-white p-5' : tarjeta}>
      <h2 className="text-lg font-semibold text-ink">{titulo}</h2>
      <p className="mt-2 font-display text-3xl leading-tight text-ink">
        {AVANCE.nivel(nivel)} <span className="text-accent-hover">· {n.nombre}</span>
      </p>
      <div className="mt-2" aria-hidden>
        <NivelBarra n={nivel} />
      </div>
      <p className="mt-3 text-lg">{n.descripcion}</p>
      <p className={`mt-2 text-base font-semibold ${textoSuave}`}>{nota}</p>
      {extra && <p className={`mt-1 text-base ${textoSuave}`}>{extra}</p>}
    </section>
  )
}

export default async function Page() {
  const { ficha, expediente } = await requerir('expediente')
  // requerir() ya garantiza ficha y expediente con temas.
  if (!ficha || !expediente) return null

  const hoy = hoyISO()
  const nombreMunicipio = TERRITORIO_POR_SLUG[ficha.municipio]?.nombre ?? ficha.municipio
  const niveles = nivelesDelExpediente(expediente, { nombre: ficha.nombre, municipio: nombreMunicipio, tipo: ficha.tipo }, hoy)
  const estados = estadosDelExpediente(expediente, hoy)
  const porId = new Map(estados.map((e) => [e.criterioId, e]))
  const avisos = avisosDeVencimiento(expediente, hoy)
  const temas = MODULOS.filter((m) => expediente.modulos.includes(m.id))

  // Lo que falta para el siguiente nivel, según evaluar(). Del nivel 2 al 3 no depende del prestador (auditoría de campo).
  const faltan = niveles.proyectado.modulos.filter((m) => m.nivel < 2 && m.falta.length > 0)
  const hayAuditoria = niveles.proyectado.modulos.some((m) => m.nivel === 2)

  return (
    <Pantalla paso="expediente" titulo={AVANCE.titulo} sub={AVANCE.sub(ficha.nombre)}>
      <div className="space-y-8">
        {ficha.vinculo === 'por-confirmar' && <Alerta tipo="info">{FICHA.vinculo['por-confirmar']}</Alerta>}

        {/* ------------------------------------------------ niveles */}
        <div className="space-y-3">
          <TarjetaNivel
            titulo={AVANCE.proyectadoTitulo}
            nota={AVANCE.proyectadoNota}
            nivel={niveles.proyectado.nivelGlobal}
            destacada
            extra={temas.length > 1 ? AVANCE.nivelGlobalNota : undefined}
          />
          <TarjetaNivel titulo={AVANCE.confirmadoTitulo} nota={AVANCE.confirmadoNota} nivel={niveles.confirmado.nivelGlobal} />
          <p className={`text-base ${textoSuave}`}>{AVANCE.explicaNiveles}</p>
        </div>

        {/* ------------------------------------------- por vencer (arriba) */}
        {avisos.length > 0 && (
          <section aria-labelledby="por-vencer" className="rounded-3xl border-2 border-[#E8871E] bg-[#FFF3D6] p-5">
            <h2 id="por-vencer" className="font-display text-xl text-[#5E3200]">
              {AVANCE.porVencerTitulo}
            </h2>
            <p className="mt-1 text-base text-[#5E3200]">{AVANCE.porVencerSub}</p>
            <ul className="mt-4 space-y-3">
              {avisos.map((a) => {
                const destino = criteriosQueSirveElDocumento(a.documento.tipo, expediente.modulos)[0]
                return (
                  <li key={a.documento.id} className="rounded-2xl bg-white p-4">
                    <p className="font-semibold">{DOC_NOMBRE[a.documento.tipo]}</p>
                    <div className="mt-2">
                      {a.diasParaVencer < 0 ? <EstadoPill estado="vencido" diasVencido={-a.diasParaVencer} /> : <PorVencerPill dias={a.diasParaVencer} />}
                    </div>
                    {a.documento.vence && <p className={`mt-1 text-base ${textoSuave}`}>{venceElTexto(fechaLarga(a.documento.vence))}</p>}
                    <Link href={destino ? rutaCriterio(destino.id) : '/prestador/documentos'} className={`${btnSecundario} mt-3`}>
                      {AVANCE.verDocumento}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {/* ------------------------------------------------ tarjetas por tema */}
        <section aria-labelledby="temas">
          <h2 id="temas" className="font-display text-2xl text-ink">
            {AVANCE.temasTitulo}
          </h2>
          <div className="mt-3 space-y-4">
            {temas.map((m) => {
              const lista = CRITERIOS.filter((c) => c.modulo === m.id)
              const conDoc = lista.filter((c) => {
                const e = porId.get(c.id)?.estado
                return e === 'aceptado' || e === 'en-revision'
              }).length
              const nivelTema = niveles.proyectado.modulos.find((x) => x.modulo === m.id)?.nivel ?? 0
              return (
                <section key={m.id} aria-labelledby={`tema-${m.id}`} className={tarjeta}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 id={`tema-${m.id}`} className="font-display text-2xl text-ink">
                      {m.nombre}
                    </h3>
                    <span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: m.color }} aria-hidden />
                  </div>
                  <p className={`mt-1 text-base ${textoSuave}`}>
                    {AVANCE.avanceTema(conDoc, lista.length)} · {AVANCE.nivelTema(nivelTema)}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {lista.map((c) => {
                      const e = porId.get(c.id)
                      if (!e) return null
                      return (
                        <li key={c.id}>
                          <Link
                            href={rutaCriterio(c.id)}
                            className={`flex min-h-[64px] items-center gap-3 rounded-2xl border-2 p-3 transition hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 ${
                              e.porVencer ? 'border-[#E8871E] bg-[#FFF7E0]' : 'border-black/10 bg-white'
                            }`}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold leading-snug">{CRITERIO_CORTO[c.id] ?? c.texto}</span>
                              <span className="mt-1.5 flex flex-wrap gap-2">
                                <EstadoPill estado={e.estado} motivo={e.motivoRechazo} diasVencido={e.estado === 'vencido' && e.diasParaVencer !== null ? -e.diasParaVencer : null} />
                                {e.porVencer && e.diasParaVencer !== null && <PorVencerPill dias={e.diasParaVencer} />}
                              </span>
                            </span>
                            <ChevronRight className="h-6 w-6 shrink-0 text-accent-hover" aria-hidden />
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </div>
        </section>

        {/* ------------------------------------- lo que falta para subir */}
        <section aria-labelledby="falta">
          <h2 id="falta" className="font-display text-2xl text-ink">
            {AVANCE.faltaTitulo}
          </h2>
          {faltan.length === 0 && !hayAuditoria && <p className="mt-2 text-lg">{AVANCE.faltaNada}</p>}
          <div className="mt-3 space-y-4">
            {faltan.map((m) => {
              const tema = MODULOS.find((x) => x.id === m.modulo)!
              return (
                <div key={m.modulo} className={tarjeta}>
                  <h3 className="font-display text-xl text-ink">{AVANCE.faltaTema(tema.nombre)}</h3>
                  <p className={`mt-0.5 text-base ${textoSuave}`}>{AVANCE.faltaSub(Math.min(3, m.nivel + 1) as Nivel)}</p>
                  <ul className="mt-3 space-y-1">
                    {m.falta.map((c) => (
                      <li key={c.id}>
                        <Link href={rutaCriterio(c.id)} className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-2 py-1 hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40">
                          <span>
                            <span className="font-semibold">{CRITERIO_CORTO[c.id] ?? c.texto}</span>
                            {c.critico && <span className={`block text-base ${textoSuave}`}>{AVANCE.necesario}</span>}
                          </span>
                          <ChevronRight className="h-5 w-5 shrink-0 text-accent-hover" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            {hayAuditoria && <Alerta tipo="info">{AVANCE.faltaAuditoria}</Alerta>}
          </div>
        </section>

        {/* ------------------------------------------------------ otras acciones */}
        <nav aria-label="Más opciones" className="space-y-2">
          <Link href="/prestador/documentos" className={btnSecundario}>
            {AVANCE.verDocumentos}
          </Link>
          <div className="flex flex-col items-center">
            <Link href="/prestador/modulos" className={btnTexto}>
              {AVANCE.cambiarTemas}
            </Link>
            <Link href="/prestador/ficha" className={btnTexto}>
              {AVANCE.editarNegocio}
            </Link>
          </div>
        </nav>
      </div>
    </Pantalla>
  )
}
