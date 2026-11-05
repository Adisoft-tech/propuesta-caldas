import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import QRCode from 'qrcode'
import { FlaskConical, Fingerprint, CheckCircle2, MinusCircle, AlertTriangle } from 'lucide-react'
import {
  DOCS, MODULOS, NIVELES, afirmaciones, evaluar, expedienteDemo, hoyISO, huella, EXPEDIENTES_DEMO,
} from '@/lib/sellos'
import { NivelBarra, NivelPill, Seccion } from '@/components/confianza/ui'
import { MARCA } from '@/lib/marca'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return EXPEDIENTES_DEMO.map((e) => ({ id: e.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const e = expedienteDemo(id)
  return { title: e ? `Credencial de ejemplo · ${e.nombre} · ${MARCA.nombre}` : 'Credencial no encontrada' }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const exp = expedienteDemo(id)
  if (!exp) notFound()

  const HOY = hoyISO()
  const ev = evaluar(exp, HOY)
  const af = afirmaciones(ev)
  const h = await huella(exp, ev)

  const hd = await headers()
  const host = hd.get('host') ?? 'localhost:3000'
  const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https'
  const url = `${proto}://${host}/verificar/${exp.id}`
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, width: 140, color: { dark: '#1D1F1B', light: '#0000' } })

  return (
    <div className="h-screen overflow-y-auto bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-12">
        <p className="mb-4 inline-flex items-start gap-2 rounded-xl border border-sun/40 bg-sun/[0.14] px-3 py-2 text-[0.78rem] leading-snug text-[#6b5200]">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <b>Credencial de demostración.</b> El prestador es ficticio y no hay auditor real: sirve para mostrar cómo se ve y se verifica un sello.
          </span>
        </p>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-accent">Sello de confianza · {exp.id}</p>
            <h1 className="mt-1 font-display text-3xl leading-tight text-ink">{exp.nombre}</h1>
            <p className="mt-1 text-[0.88rem] text-cloud/70">{exp.tipo} · {exp.municipio}</p>
            <p className="mt-0.5 text-[0.78rem] text-cloud/55">Emitido el {exp.emitido} · evaluado al {HOY}</p>
            <div className="mt-3"><NivelPill n={ev.nivelGlobal}>Nivel global · {NIVELES[ev.nivelGlobal].nombre}</NivelPill></div>
          </div>
          <div className="rounded-2xl border border-black/[0.08] bg-white p-3 text-center">
            <div
              className="mx-auto h-[140px] w-[140px] [&>svg]:h-full [&>svg]:w-full"
              aria-label={`Código QR a ${url}`}
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <p className="mt-1 text-[0.64rem] text-cloud/55">Escanea para verificar</p>
          </div>
        </header>

        <div className="mt-8">
          <Seccion titulo="Nivel por módulo">
            <div className="grid gap-3 sm:grid-cols-2">
              {ev.modulos.map((m) => {
                const mod = MODULOS.find((x) => x.id === m.modulo)!
                const audit = exp.auditorias.find((a) => a.modulo === m.modulo)
                return (
                  <div key={m.modulo} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-lg" style={{ color: mod.color }}>{mod.nombre}</p>
                      <NivelPill n={m.nivel} />
                    </div>
                    <div className="mt-2"><NivelBarra n={m.nivel} /></div>
                    <ul className="mt-3 space-y-1.5">
                      {m.criterios.map((c) => (
                        <li key={c.criterio.id} className="flex items-start gap-1.5 text-[0.76rem] leading-snug">
                          {c.tier >= 2 ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                          ) : c.vencido ? (
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A5510]" />
                          ) : (
                            <MinusCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cloud/40" />
                          )}
                          <span className="text-cloud/80">
                            {c.criterio.texto}
                            <span className="ml-1 text-cloud/45">
                              — {c.vencido ? 'evidencia vencida' : NIVELES[c.tier].nombre}
                            </span>
                            {c.doc && (
                              <span className="block text-[0.66rem] text-cloud/45">
                                {DOCS[c.doc.doc]} · {c.doc.fecha}{c.doc.vence ? ` → vence ${c.doc.vence}` : ''}
                              </span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {audit && (
                      <p className="mt-2 text-[0.7rem] text-cloud/55">
                        Auditoría de muestreo: {audit.auditor} · {audit.fecha}{audit.vence ? ` → vence ${audit.vence}` : ''}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </Seccion>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-accent/25 bg-white p-4">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-accent">Lo que este sello sí afirma</p>
              {af.si.length === 0 ? (
                <p className="mt-1 text-[0.8rem] text-cloud/60">Nada: no hay evidencia revisada vigente.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {af.si.map((a) => (
                    <li key={a.texto} className="text-[0.8rem] leading-snug text-ink">
                      ✓ {a.texto} <span className="text-cloud/50">({NIVELES[a.tier].nombre})</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-2xl border border-magenta/25 bg-white p-4">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-magenta">Lo que no afirma</p>
              <ul className="mt-2 space-y-1.5">
                {af.no.map((t) => (
                  <li key={t} className="text-[0.76rem] leading-snug text-cloud/70">– {t}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-black/[0.08] bg-white p-4">
            <p className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cloud/55">
              <Fingerprint className="h-3.5 w-3.5" /> Huella de la credencial (SHA-256)
            </p>
            <p className="mt-1 break-all font-mono text-[0.72rem] text-cloud/75">{h}</p>
            <p className="mt-1.5 text-[0.72rem] leading-snug text-cloud/55">
              Se calcula sobre el expediente completo (documentos, declaraciones, auditorías, fechas) y los niveles resultantes.
              Si la evidencia cambia, la huella cambia: quien guarde la huella emitida puede detectar cualquier alteración.
              Reutilización: {ev.reutilizacion.documentos} documentos acreditan {ev.reutilizacion.criteriosCubiertos} criterios.
            </p>
          </div>

          <p className="mt-6 text-[0.78rem]">
            <a href="/confianza" className="font-semibold text-accent hover:underline">← Cómo funcionan los sellos</a>
            {' · '}
            <a href="/" className="font-semibold text-accent hover:underline">Volver a {MARCA.nombre}</a>
          </p>
        </div>
      </div>
    </div>
  )
}
