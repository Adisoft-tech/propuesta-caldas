import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import QRCode from 'qrcode'
import { Fingerprint, ShieldCheck } from 'lucide-react'
import {
  DOCS, MODULOS, NIVELES, afirmaciones, evaluar, expedienteDemo, hoyISO, huella, EXPEDIENTES_DEMO,
} from '@/lib/sellos'
import { MARCA } from '@/lib/marca'
import Pagina from '@/components/cen/Pagina'
import { Detalle, Parrafo, Rotulo, Subtitulo, Tarjeta, Titulo, RotuloTecnico } from '@/components/cen/textos'
import { NIVEL_LLANO, NivelEtiqueta, NivelEtiquetaTecnica, NivelPasos } from '@/components/cen/niveles'
import { fechaLarga } from '@/components/cen/fecha'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return EXPEDIENTES_DEMO.map((e) => ({ id: e.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const e = expedienteDemo(id)
  return { title: e ? `Certificado de ejemplo · ${e.nombre} · ${MARCA.nombre}` : 'Certificado no encontrado' }
}

/* Nombres llanos de los aspectos (los técnicos van en «Datos técnicos (para auditores)»). */
const ASPECTO: Record<string, string> = {
  origen: 'Origen',
  sostenibilidad: 'Ambiente',
  seguridad: 'Seguridad',
  accesibilidad: 'Accesibilidad',
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const exp = expedienteDemo(id)
  if (!exp) notFound()

  const HOY = hoyISO()
  const ev = evaluar(exp, HOY)
  const af = afirmaciones(ev)
  const h = await huella(exp, ev)

  // Primera fecha de vencimiento entre la evidencia que sigue vigente (documentos y auditorías).
  const vence = [...exp.docs, ...exp.auditorias]
    .map((x) => x.vence)
    .filter((v): v is string => !!v && v >= HOY)
    .sort()[0]

  const hd = await headers()
  const host = hd.get('host') ?? 'localhost:3000'
  const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https'
  const url = `${proto}://${host}/verificar/${exp.id}`
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, width: 140, color: { dark: '#15241A', light: '#0000' } })

  return (
    <Pagina volver="/confianza" volverTexto="Cómo revisamos los lugares">
      <div className="max-w-[712px]">
        <p className="rounded-2xl border-[1.5px] border-cen-aviso-borde bg-cen-aviso px-4 py-3 text-base leading-[1.5] text-cen-aviso-texto">
          <strong>Ejemplo de demostración.</strong> Este negocio no existe: sirve para mostrar cómo se vería un certificado.
        </p>

        <div className="mt-5">
          <Rotulo>Certificado de confianza</Rotulo>
          <Titulo>{exp.nombre}</Titulo>
          <p className="mt-1 text-base text-cen-suave">{exp.tipo} · {exp.municipio}</p>
        </div>

        <div className="mt-4 flex items-center gap-4 rounded-[18px] bg-cen-seleccion px-4 py-3.5">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-content-center rounded-2xl bg-cen-verde">
            <ShieldCheck className="h-6 w-6 text-white" />
          </span>
          <div>
            <span className="block text-sm text-cen-cuerpo">Nivel general</span>
            <strong className="font-display text-xl font-extrabold text-cen-texto">{NIVEL_LLANO[ev.nivelGlobal].nombre}</strong>
            <span className="block text-sm text-cen-cuerpo">Nivel {ev.nivelGlobal} de 3. {NIVEL_LLANO[ev.nivelGlobal].frase}</span>
          </div>
        </div>

        <p className="mt-4 text-base leading-[1.5] text-cen-cuerpo">
          Emitido el {fechaLarga(exp.emitido)}
          {vence ? ` · la primera evidencia vence el ${fechaLarga(vence)}.` : '.'}
        </p>

        {/* ---------------------------------------------------------- lo que sí dice */}
        <Subtitulo className="mt-6">Lo que este certificado sí dice</Subtitulo>
        <Parrafo suave className="mt-1 !text-base">Qué puntos declaró el negocio y en qué nivel está cada uno.</Parrafo>
        <div className="mt-3 space-y-3">
          {ev.modulos.map((m) => (
            <Tarjeta key={m.modulo}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-cen-texto">{ASPECTO[m.modulo]}</h3>
                <NivelEtiqueta n={m.nivel} />
              </div>
              <ul className="mt-2 space-y-1.5">
                {m.criterios.map((c) => (
                  <li key={c.criterio.id} className="text-base leading-snug text-cen-cuerpo">
                    {c.criterio.texto}
                    <span className="font-bold text-cen-texto"> · {c.vencido && c.tier < 2 ? 'El documento venció' : NIVEL_LLANO[c.tier].nombre}</span>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          ))}
        </div>

        {/* ---------------------------------------------------------- lo que no dice */}
        <Subtitulo className="mt-6">Lo que no dice</Subtitulo>
        <Parrafo suave className="mt-1 !text-base">
          No garantiza calidad ni precios, ni que el lugar sea accesible si ese punto no está revisado.
        </Parrafo>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-snug text-cen-cuerpo marker:text-cen-texto">
          {af.no.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>

        {/* ---------------------------------------------------------- para auditores */}
        <Detalle titulo="Datos técnicos (para auditores)" className="mt-6">
          <div className="space-y-4">
            <Tarjeta className="flex flex-wrap items-center gap-5">
              <div
                className="h-[140px] w-[140px] shrink-0 [&>svg]:h-full [&>svg]:w-full"
                role="img"
                aria-label={`Código QR que lleva a ${url}`}
                dangerouslySetInnerHTML={{ __html: qr }}
              />
              <div className="min-w-0 flex-1 basis-56">
                <RotuloTecnico>Código del certificado</RotuloTecnico>
                <p className="font-mono text-base font-bold text-cen-texto">{exp.id}</p>
                <p className="mt-1 text-sm leading-snug text-cen-suave">
                  Escanea el código QR para abrir esta misma página. Evaluado al {fechaLarga(HOY)}.
                </p>
                <div className="mt-2"><NivelEtiquetaTecnica n={ev.nivelGlobal} /></div>
              </div>
            </Tarjeta>

            <Tarjeta>
              <RotuloTecnico>
                <Fingerprint className="mr-1.5 inline h-4 w-4" aria-hidden />
                Huella del expediente (SHA-256)
              </RotuloTecnico>
              <p className="mt-1 break-all font-mono text-sm text-cen-cuerpo">{h}</p>
              <p className="mt-1.5 text-sm leading-snug text-cen-suave">
                Se calcula sobre el expediente completo (documentos, declaraciones, auditorías, fechas) y los niveles resultantes.
                Si la evidencia cambia, la huella cambia: quien guarde la huella emitida puede detectar cualquier alteración.
                Reutilización: {ev.reutilizacion.documentos} documentos acreditan {ev.reutilizacion.criteriosCubiertos} criterios.
              </p>
            </Tarjeta>

            <div>
              <h3 className="text-lg font-extrabold text-cen-texto">Expediente: nivel por módulo</h3>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {ev.modulos.map((m) => {
                  const mod = MODULOS.find((x) => x.id === m.modulo)!
                  const audit = exp.auditorias.find((a) => a.modulo === m.modulo)
                  return (
                    <Tarjeta key={m.modulo}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-base font-extrabold text-cen-texto">{mod.nombre}</h4>
                        <NivelEtiquetaTecnica n={m.nivel} />
                      </div>
                      <div className="mt-2"><NivelPasos n={m.nivel} /></div>
                      <ul className="mt-3 space-y-2">
                        {m.criterios.map((c) => (
                          <li key={c.criterio.id} className="text-sm leading-snug text-cen-cuerpo">
                            <span aria-hidden>{c.tier >= 2 ? '✓' : c.vencido ? '!' : '–'} </span>
                            {c.criterio.texto}
                            <span className="font-bold text-cen-texto">
                              {' '}— {c.vencido ? 'evidencia vencida' : `${NIVELES[c.tier].nombre}`}
                            </span>
                            {c.doc && (
                              <span className="block text-sm text-cen-suave">
                                {DOCS[c.doc.doc]} · {c.doc.fecha}{c.doc.vence ? ` → vence ${c.doc.vence}` : ''}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {audit && (
                        <p className="mt-2 text-sm text-cen-suave">
                          Auditoría de muestreo: {audit.auditor} · {audit.fecha}{audit.vence ? ` → vence ${audit.vence}` : ''}
                        </p>
                      )}
                    </Tarjeta>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Tarjeta className="!border-cen-verde">
                <RotuloTecnico className="!text-cen-verde-hover">Lo que este sello sí afirma</RotuloTecnico>
                {af.si.length === 0 ? (
                  <p className="mt-1 text-base text-cen-suave">Nada: no hay evidencia revisada vigente.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {af.si.map((a) => (
                      <li key={a.texto} className="text-base leading-snug text-cen-texto">
                        ✓ {a.texto} <span className="text-cen-suave">({NIVELES[a.tier].nombre})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Tarjeta>
              <Tarjeta className="!border-cen-aviso-borde">
                <RotuloTecnico className="!text-cen-aviso-texto">Lo que no afirma</RotuloTecnico>
                <ul className="mt-2 space-y-1.5">
                  {af.no.map((t) => (
                    <li key={t} className="text-sm leading-snug text-cen-cuerpo">– {t}</li>
                  ))}
                </ul>
              </Tarjeta>
            </div>
          </div>
        </Detalle>
      </div>
    </Pagina>
  )
}
