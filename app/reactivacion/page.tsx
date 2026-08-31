import type { Metadata } from 'next'
import {
  AlertTriangle, Store, TrendingUp, Database, CheckCircle2, CircleDashed, MapPin,
} from 'lucide-react'
import {
  reactivacionTodos,
  resumenReactivacion,
  fuentesConectadas,
  directorioDe,
  ES_DEMO,
  NIVEL_LABEL,
  type NivelReactivacion,
} from '@/lib/reactivacion'

export const metadata: Metadata = {
  title: 'Índice de reactivación · Caldas — sismo del 10 de agosto',
  description:
    'Tablero de reactivación del comercio, la gastronomía y el turismo de Caldas tras el sismo del 10 de agosto de 2026.',
}

// Se recalcula en cada visita: lee los CSV de data/reactivacion/ en runtime.
export const dynamic = 'force-dynamic'

const cop = (n: number) =>
  n >= 1_000_000_000 ? `$${(n / 1_000_000_000).toFixed(1)} mil M` : n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(0)} M` : `$${n.toLocaleString('es-CO')}`

const NIVEL_COLOR: Record<NivelReactivacion, string> = {
  'sin-datos': 'bg-black/[0.12] text-cloud/60',
  critico: 'bg-magenta/15 text-magenta',
  'en-proceso': 'bg-sun/20 text-[#8a6a00]',
  avanzado: 'bg-accent/15 text-accent',
}
const BAR_COLOR: Record<NivelReactivacion, string> = {
  'sin-datos': 'bg-black/15',
  critico: 'bg-magenta',
  'en-proceso': 'bg-sun',
  avanzado: 'bg-accent-bright',
}

export default function Page() {
  const muni = reactivacionTodos()
  const r = resumenReactivacion()
  const fuentes = fuentesConectadas()

  return (
    <div className="h-screen overflow-y-auto bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        {/* Encabezado */}
        <header className="mb-8">
          <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-accent">
            <span className="h-px w-6 bg-accent/50" /> Caldas es Natural · Adisoft
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">
            Índice de reactivación
          </h1>
          <p className="mt-2 max-w-[70ch] text-[0.95rem] leading-relaxed text-cloud/75">
            Seguimiento del comercio, la gastronomía y el turismo de Caldas tras el sismo del 10 de
            agosto de 2026. El índice se calcula con los datos disponibles y declara su cobertura;
            los indicadores sin fuente conectada se muestran como pendientes.
          </p>
        </header>

        {ES_DEMO && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-magenta/40 bg-magenta/[0.07] px-5 py-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-magenta" />
            <p className="text-[0.9rem] leading-relaxed text-ink">
              <span className="font-semibold">Modo demostración — datos de ejemplo.</span> Las cifras
              de reapertura, empleo, ocupación y recaudo son ilustrativas para mostrar el tablero
              completo. Reemplazar por los CSV oficiales en <code className="rounded bg-black/5 px-1">data/reactivacion/</code>.
            </p>
          </div>
        )}

        {/* Cifras clave */}
        <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={Store} value={String(r.comerciosAfectados)} label="Comercios en el directorio" />
          <Stat icon={MapPin} value={String(r.municipiosAfectados)} label="Municipios con comercio afectado" />
          <Stat icon={Database} value={`${r.fuentesConectadas} / ${r.fuentesTotal}`} label="Fuentes conectadas" />
          <Stat
            icon={TrendingUp}
            value={r.indicePromedio != null ? String(r.indicePromedio) : '—'}
            label={`Índice promedio · cobertura ${Math.round(r.cobertura * 100)}%`}
          />
        </section>

        {/* Fuentes */}
        <section className="mb-10">
          <h2 className="mb-3 font-display text-lg text-ink">Fuentes de datos</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {fuentes.map((f) => (
              <div key={f.id} className="flex flex-col gap-2 rounded-2xl border border-black/[0.08] bg-white p-4">
                <div className="flex items-center gap-2">
                  {f.estado === 'conectada' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                  ) : (
                    <CircleDashed className="h-4 w-4 shrink-0 text-cloud/45" />
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.1em] ${
                      f.estado === 'conectada' ? 'bg-accent/12 text-accent' : 'bg-black/[0.06] text-cloud/55'
                    }`}
                  >
                    {f.estado === 'conectada' ? 'Conectada' : 'Pendiente'}
                  </span>
                </div>
                <p className="font-display text-[0.98rem] leading-tight text-ink">{f.nombre}</p>
                <p className="text-[0.78rem] text-cloud/70">{f.entidad}</p>
                <ul className="mt-0.5 space-y-0.5">
                  {f.aporta.map((a) => (
                    <li key={a} className="flex gap-1.5 text-[0.76rem] leading-snug text-cloud/70">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-bright" /> {a}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 break-words text-[0.68rem] leading-snug text-cloud/45">{f.formato}</p>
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
            Ordenados por <span className="font-semibold">prioridad de enrutamiento</span> — dónde más
            ayudaría llevar visitantes (densidad de comercio afectado, cierres declarados y rezago).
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
                            <div
                              className={`h-full rounded-full ${BAR_COLOR[m.nivel]}`}
                              style={{ width: `${m.indice ?? 0}%` }}
                            />
                          </div>
                          <span className="tabular-nums text-[0.8rem] text-ink">{m.indice ?? '—'}</span>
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

        {/* Detalle de indicadores del municipio más afectado */}
        <section className="mb-12">
          <h2 className="mb-3 font-display text-lg text-ink">Indicadores — {muni[0]?.municipio}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(muni[0]?.sub ?? []).map((s) => (
              <div key={s.id} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="font-display text-[0.92rem] text-ink">{s.label}</p>
                  <span className="text-[0.62rem] font-bold uppercase tracking-wide text-cloud/45">
                    peso {Math.round(s.peso * 100)}%
                  </span>
                </div>
                <p className="mt-2 font-display text-2xl text-accent">
                  {s.valor != null ? Math.round(s.valor) : '—'}
                </p>
                <p className="text-[0.72rem] text-cloud/60">{s.fuente}</p>
                {s.detalle && <p className="mt-1 text-[0.76rem] leading-snug text-cloud/70">{s.detalle}</p>}
                <span
                  className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${
                    s.calidad === 'pendiente' ? 'bg-black/[0.06] text-cloud/55' : 'bg-accent/12 text-accent'
                  }`}
                >
                  {s.calidad}
                </span>
              </div>
            ))}
          </div>
        </section>

        <footer className="border-t border-black/[0.08] pt-5 text-[0.75rem] leading-relaxed text-cloud/55">
          Actualizado {muni[0]?.actualizado}. El directorio "Es natural ayudar a Caldas" se lee de
          esnaturalayudaracaldas.com; el resto de fuentes se conecta dejando su CSV en
          <code className="mx-1 rounded bg-black/5 px-1">data/reactivacion/</code>
          (formato en el README). Los itinerarios de <code className="rounded bg-black/5 px-1">/demo</code>{' '}
          priorizan los municipios con mayor <span className="font-medium">prioridad de enrutamiento</span>.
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
