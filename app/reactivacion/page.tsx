import type { Metadata } from 'next'
import {
  Store, TrendingUp, Database, CheckCircle2, MapPin, ExternalLink, Newspaper,
} from 'lucide-react'
import {
  reactivacionTodos,
  resumenReactivacion,
  directorioDe,
  FUENTES,
  HECHOS_VERIFICADOS,
  NIVEL_LABEL,
  type NivelReactivacion,
} from '@/lib/reactivacion'
import { MARCA } from '@/lib/marca'

export const metadata: Metadata = {
  title: `Índice de reactivación · ${MARCA.nombre}`,
  description:
    'Tablero de reactivación del comercio, la gastronomía y el turismo de Caldas tras el sismo del 10 de agosto de 2026.',
}

export const dynamic = 'force-dynamic'

const NIVEL_COLOR: Record<NivelReactivacion, string> = {
  'sin-afectacion': 'bg-black/[0.06] text-cloud/55',
  critico: 'bg-magenta/15 text-magenta',
  'en-proceso': 'bg-sun/25 text-[#8a6a00]',
  avanzado: 'bg-accent/15 text-accent',
}
const BAR_COLOR: Record<NivelReactivacion, string> = {
  'sin-afectacion': 'bg-black/10',
  critico: 'bg-magenta',
  'en-proceso': 'bg-sun',
  avanzado: 'bg-accent-bright',
}

export default function Page() {
  const muni = reactivacionTodos()
  const r = resumenReactivacion()
  const afectados = muni.filter((m) => m.directorio.afectados > 0)
  const detalle = afectados[0] // el de mayor prioridad

  return (
    <div className="h-screen overflow-y-auto bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="mb-8">
          <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-accent">
            <span className="h-px w-6 bg-accent/50" /> {MARCA.nombre} · {MARCA.por}
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">Índice de reactivación</h1>
          <p className="mt-2 max-w-[72ch] text-[0.95rem] leading-relaxed text-cloud/75">
            Comercio, gastronomía y turismo de Caldas tras el sismo del 10 de agosto de 2026. Cada valor sale de
            una fuente citada y se marca <span className="font-semibold text-ink">verificado</span> (dato puntual)
            o <span className="font-semibold text-ink">estimado</span> (cifra departamental de referencia).
          </p>
        </header>

        {/* Cifras clave */}
        <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={Store} value={String(r.comerciosAfectados)} label={`Comercios en el directorio · ${r.municipiosAfectados} municipios`} />
          <Stat icon={TrendingUp} value={`${r.comercioOperativoDepto}%`} label="Comercio operativo en Caldas (censo Confecámaras)" />
          <Stat icon={MapPin} value={`${r.alojamientoOperativoManizales}%`} label="Capacidad hotelera de Manizales (COTELCO)" />
          <Stat icon={Database} value={r.indicePromedio != null ? String(r.indicePromedio) : '—'} label="Índice promedio de municipios afectados" />
        </section>

        {/* Fuentes — todas conectadas */}
        <section className="mb-10">
          <h2 className="mb-3 font-display text-lg text-ink">Fuentes conectadas</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {FUENTES.map((f) => (
              <div key={f.id} className="flex flex-col gap-2 rounded-2xl border border-black/[0.08] bg-white p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                  <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.1em] text-accent">
                    Conectada
                  </span>
                </div>
                <p className="font-display text-[1rem] leading-tight text-ink">{f.nombre}</p>
                <p className="text-[0.78rem] text-cloud/70">{f.entidad}</p>
                <p className="text-[0.78rem] leading-snug text-cloud/70">{f.detalle}</p>
                {f.url && (
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[0.72rem] font-semibold text-accent hover:underline"
                  >
                    Fuente <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Subregiones */}
        <section className="mb-10">
          <h2 className="mb-3 font-display text-lg text-ink">Por subregión</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {r.porSubregion.map((s) => (
              <div key={s.subregion} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                <p className="font-display text-[0.9rem] leading-tight text-ink">{s.subregion}</p>
                <p className="mt-2 font-display text-2xl text-accent">{s.afectados}</p>
                <p className="text-[0.7rem] text-cloud/60">comercios afectados</p>
                <p className="mt-1.5 text-[0.72rem] text-cloud/70">
                  Índice: <span className="font-semibold text-ink">{s.indice != null ? s.indice : '—'}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Municipios */}
        <section className="mb-10">
          <h2 className="mb-1 font-display text-lg text-ink">Los 27 municipios</h2>
          <p className="mb-4 text-[0.8rem] text-cloud/60">
            Ordenados por <span className="font-semibold">prioridad de enrutamiento</span> — dónde más ayudaría
            llevar visitantes (densidad de comercio afectado, cierres declarados y rezago del índice).
          </p>
          <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
            <table className="w-full min-w-[720px] text-left text-[0.85rem]">
              <thead>
                <tr className="border-b border-black/[0.08] text-[0.68rem] uppercase tracking-wide text-cloud/55">
                  <th className="px-4 py-3 font-semibold">Municipio</th>
                  <th className="px-3 py-3 font-semibold">Subregión</th>
                  <th className="px-3 py-3 text-right font-semibold">Afectados</th>
                  <th className="px-3 py-3 text-right font-semibold">Con canal</th>
                  <th className="px-3 py-3 font-semibold">Índice de reactivación</th>
                  <th className="px-3 py-3 text-right font-semibold">Prioridad</th>
                </tr>
              </thead>
              <tbody>
                {muni.map((m) => {
                  const dir = directorioDe(m.slug)
                  return (
                    <tr key={m.slug} className="border-b border-black/[0.05] last:border-0">
                      <td className="px-4 py-3 font-medium text-ink">{m.municipio}</td>
                      <td className="px-3 py-3 text-cloud/70">{m.subregion}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink">{dir.afectados || '—'}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-cloud/70">{dir.afectados ? dir.conCanal : '—'}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/[0.08]">
                            <div className={`h-full rounded-full ${BAR_COLOR[m.nivel]}`} style={{ width: `${m.indice ?? 0}%` }} />
                          </div>
                          <span className="tabular-nums text-[0.8rem] text-ink">{m.indice ?? '—'}</span>
                          {m.indice != null && m.calidad === 'estimado' && (
                            <span className="text-[0.6rem] font-semibold uppercase text-cloud/45">est.</span>
                          )}
                          <span className={`rounded-full px-2 py-0.5 text-[0.6rem] font-semibold ${NIVEL_COLOR[m.nivel]}`}>
                            {NIVEL_LABEL[m.nivel]}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums font-semibold text-accent">{m.prioridad || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Indicadores del municipio de mayor prioridad */}
        {detalle && (
          <section className="mb-10">
            <h2 className="mb-3 font-display text-lg text-ink">
              Cómo se compone el índice — {detalle.municipio} ({detalle.indice})
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {detalle.sub.map((s) => (
                <div key={s.id} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-[0.92rem] text-ink">{s.label}</p>
                    <span className="text-[0.62rem] font-bold uppercase tracking-wide text-cloud/45">peso {Math.round(s.peso * 100)}%</span>
                  </div>
                  <p className="mt-2 font-display text-2xl text-accent">{Math.round(s.valor)}</p>
                  <p className="text-[0.72rem] text-cloud/60">{s.fuente}</p>
                  <p className="mt-1 text-[0.76rem] leading-snug text-cloud/70">{s.detalle}</p>
                  <span
                    className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${
                      s.calidad === 'verificado' ? 'bg-accent/12 text-accent' : 'bg-sun/25 text-[#8a6a00]'
                    }`}
                  >
                    {s.calidad}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Hechos verificados */}
        <section className="mb-12">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg text-ink">
            <Newspaper className="h-4 w-4 text-accent-bright" /> Hechos verificados
          </h2>
          <div className="space-y-3">
            {HECHOS_VERIFICADOS.map((h, i) => (
              <div key={i} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-accent/70">{h.ambito}</p>
                <p className="mt-1 text-[0.9rem] leading-relaxed text-ink/85">{h.texto}</p>
                <a
                  href={h.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-[0.74rem] font-semibold text-accent hover:underline"
                >
                  {h.fuente} · {h.fecha} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </section>

        <footer className="border-t border-black/[0.08] pt-5 text-[0.75rem] leading-relaxed text-cloud/55">
          Actualizado {muni[0]?.actualizado}. El directorio se lee de esnaturalayudaracaldas.com; el índice
          incorpora el Censo Único Empresarial (Confecámaras) y el balance hotelero de COTELCO Caldas. Datos
          municipales finos de la Cámara de Comercio y COTELCO se pueden cargar como CSV en
          <code className="mx-1 rounded bg-black/5 px-1">data/reactivacion/</code>. Los itinerarios de {MARCA.nombre} priorizan los
          municipios de mayor prioridad de enrutamiento.{' '}
          <a href="/" className="font-semibold text-accent hover:underline">Volver a {MARCA.nombre}</a>
        </footer>
      </div>
    </div>
  )
}

function Stat({ icon: Icon, value, label }: { icon: typeof Store; value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
      <Icon className="h-5 w-5 text-accent-bright" />
      <p className="mt-2 font-display text-2xl leading-none text-ink sm:text-3xl">{value}</p>
      <p className="mt-1.5 text-[0.74rem] leading-snug text-cloud/65">{label}</p>
    </div>
  )
}
