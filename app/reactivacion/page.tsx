import type { Metadata } from 'next'
import { Store, TrendingUp, Database, CheckCircle2, MapPin, ExternalLink, Newspaper } from 'lucide-react'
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
import Pagina from '@/components/cen/Pagina'
import { Detalle, EnlaceExterno, Parrafo, ParaAuditores, Rotulo, Tarjeta, Titulo, RotuloTecnico } from '@/components/cen/textos'

export const metadata: Metadata = {
  title: `Cuánto ayuda tu viaje · ${MARCA.nombre}`,
  description:
    'Cuánto puede ayudar visitar cada municipio de Caldas tras el sismo del 10 de agosto de 2026. Incluye el detalle técnico del índice de reactivación para auditores.',
}

export const dynamic = 'force-dynamic'

/* El nivel se dice con palabras (nunca solo con color). */
const NIVEL_COLOR: Record<NivelReactivacion, string> = {
  'sin-afectacion': 'border-cen-linea bg-[#f1efe5] text-cen-cuerpo',
  critico: 'border-cen-magenta bg-[#FBDDF1] text-[#7A0A5C]',
  'en-proceso': 'border-cen-aviso-borde bg-cen-aviso text-cen-aviso-texto',
  avanzado: 'border-cen-verde bg-cen-seleccion text-cen-verde-hover',
}
const BAR_COLOR: Record<NivelReactivacion, string> = {
  'sin-afectacion': 'bg-cen-linea',
  critico: 'bg-cen-magenta',
  'en-proceso': 'bg-cen-aviso-borde',
  avanzado: 'bg-cen-verde',
}

export default function Page() {
  const muni = reactivacionTodos()
  const r = resumenReactivacion()
  const afectados = muni.filter((m) => m.directorio.afectados > 0)
  const detalle = afectados[0] // el de mayor prioridad (hoy, Manizales)

  return (
    <Pagina>
      {/* ================================================== parte de la persona viajera */}
      <div className="max-w-[712px]">
        <Rotulo>Cuánto ayuda tu viaje</Rotulo>
        <Titulo>Comprar local ayuda a Caldas a recuperarse</Titulo>
        <Parrafo className="mt-3">
          El sismo del 10 de agosto de 2026 afectó a muchos negocios. El directorio «Es natural ayudar a Caldas» reúne{' '}
          {r.comerciosAfectados} negocios afectados en {r.municipiosAfectados} municipios.
        </Parrafo>

        {detalle && (
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-4 border-y border-cen-linea py-4">
            <div className="min-w-[200px] flex-1">
              <p className="font-display text-4xl font-black leading-tight text-cen-verde">{detalle.indice ?? '—'}</p>
              <p className="text-base text-cen-cuerpo">
                de 100 en {detalle.municipio}
                {detalle.calidad === 'estimado' ? ' (estimado)' : ''}
              </p>
            </div>
            <div className="min-w-[200px] flex-1">
              <p className="font-display text-4xl font-black leading-tight text-cen-verde">{detalle.directorio.afectados}</p>
              <p className="text-base text-cen-cuerpo">negocios afectados en {detalle.municipio}</p>
            </div>
          </div>
        )}

        <p className="mt-4 text-base leading-[1.5] text-cen-suave">
          El número de 0 a 100 es un cálculo aproximado de Adisoft sobre cuánto puede ayudar visitar cada municipio. Mientras más
          alto, más ayuda tu visita.
        </p>
      </div>

      {/* ================================================== detalle técnico */}
      <ParaAuditores
        titulo="Cómo se calcula (detalle técnico)"
        intro={
          <p>
            Cada valor sale de una fuente citada y se marca <b>verificado</b> (dato puntual) o <b>estimado</b> (cifra
            departamental de referencia). Definición del método en una frase:{' '}
            <b className="rounded border border-cen-aviso-borde bg-cen-aviso px-1.5 text-cen-aviso-texto">Por confirmar con la Gobernación</b>.
          </p>
        }
      >
        {/* Cifras clave */}
        <Detalle titulo="Cifras clave" abierto>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat icon={Store} value={String(r.comerciosAfectados)} label={`Comercios en el directorio · ${r.municipiosAfectados} municipios`} />
            <Stat icon={TrendingUp} value={`${r.comercioOperativoDepto}%`} label="Comercio operativo en Caldas (censo Confecámaras)" />
            <Stat icon={MapPin} value={`${r.alojamientoOperativoManizales}%`} label="Capacidad hotelera de Manizales (COTELCO)" />
            <Stat icon={Database} value={r.indicePromedio != null ? String(r.indicePromedio) : '—'} label="Índice promedio de municipios afectados" />
          </ul>
        </Detalle>

        {/* Fuentes */}
        <Detalle titulo="Fuentes conectadas">
          <ul className="grid gap-3 sm:grid-cols-2">
            {FUENTES.map((f) => (
              <li key={f.id}>
                <Tarjeta className="flex h-full flex-col gap-1.5">
                  <p className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.08em] text-cen-verde-hover">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden /> Conectada
                  </p>
                  <h3 className="text-lg font-extrabold leading-tight text-cen-texto">{f.nombre}</h3>
                  <p className="text-base text-cen-cuerpo">{f.entidad}</p>
                  <p className="text-base leading-snug text-cen-cuerpo">{f.detalle}</p>
                  {f.url && (
                    <EnlaceExterno href={f.url} className="self-start">
                      Ver la fuente de «{f.nombre}» <ExternalLink className="ml-1 inline h-4 w-4" aria-hidden />
                    </EnlaceExterno>
                  )}
                </Tarjeta>
              </li>
            ))}
          </ul>
        </Detalle>

        {/* Subregiones */}
        <Detalle titulo="Por subregión">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {r.porSubregion.map((s) => (
              <li key={s.subregion}>
                <Tarjeta className="h-full">
                  <h3 className="text-base font-extrabold leading-tight text-cen-texto">{s.subregion}</h3>
                  <p className="mt-2 font-display text-2xl font-black text-cen-verde-hover">{s.afectados}</p>
                  <p className="text-sm text-cen-cuerpo">comercios afectados</p>
                  <p className="mt-1.5 text-sm text-cen-cuerpo">
                    Índice: <span className="font-bold text-cen-texto">{s.indice != null ? s.indice : '—'}</span>
                  </p>
                </Tarjeta>
              </li>
            ))}
          </ul>
        </Detalle>

        {/* Municipios */}
        <Detalle titulo="Los 27 municipios">
          <Parrafo suave className="mb-3 !text-base">
            Ordenados por <b>prioridad de enrutamiento</b>: dónde más ayudaría llevar visitantes (densidad de comercio afectado,
            cierres declarados y rezago del índice).
          </Parrafo>
          <div
            className="overflow-x-auto rounded-2xl border border-cen-linea bg-white"
            role="region"
            aria-label="Tabla de los 27 municipios (desplazable)"
            tabIndex={0}
          >
            <table className="w-full min-w-[760px] text-left text-base">
              <caption className="sr-only">Los 27 municipios de Caldas por prioridad de enrutamiento</caption>
              <thead>
                <tr className="border-b border-cen-linea text-xs uppercase tracking-[0.08em] text-cen-suave">
                  <th scope="col" className="px-4 py-3 font-extrabold">Municipio</th>
                  <th scope="col" className="px-3 py-3 font-extrabold">Subregión</th>
                  <th scope="col" className="px-3 py-3 text-right font-extrabold">Afectados</th>
                  <th scope="col" className="px-3 py-3 text-right font-extrabold">Con canal</th>
                  <th scope="col" className="px-3 py-3 font-extrabold">Índice de reactivación</th>
                  <th scope="col" className="px-3 py-3 text-right font-extrabold">Prioridad</th>
                </tr>
              </thead>
              <tbody>
                {muni.map((m) => {
                  const dir = directorioDe(m.slug)
                  return (
                    <tr key={m.slug} className="border-b border-cen-linea last:border-0">
                      <th scope="row" className="px-4 py-3 font-bold text-cen-texto">{m.municipio}</th>
                      <td className="px-3 py-3 text-cen-cuerpo">{m.subregion}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-cen-texto">{dir.afectados || '—'}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-cen-cuerpo">{dir.afectados ? dir.conCanal : '—'}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-cen-linea" aria-hidden>
                            <div className={`h-full rounded-full ${BAR_COLOR[m.nivel]}`} style={{ width: `${m.indice ?? 0}%` }} />
                          </div>
                          <span className="tabular-nums text-cen-texto">{m.indice ?? '—'}</span>
                          {m.indice != null && m.calidad === 'estimado' && <span className="text-sm text-cen-suave">(estimado)</span>}
                          <span className={`rounded-full border px-2 py-0.5 text-sm font-bold ${NIVEL_COLOR[m.nivel]}`}>{NIVEL_LABEL[m.nivel]}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-bold tabular-nums text-cen-verde-hover">{m.prioridad || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Detalle>

        {/* Indicadores del municipio de mayor prioridad */}
        {detalle && (
          <Detalle titulo={`Cómo se compone el índice: ${detalle.municipio} (${detalle.indice})`}>
            <ul className="grid gap-3 sm:grid-cols-3">
              {detalle.sub.map((s) => (
                <li key={s.id}>
                  <Tarjeta className="h-full">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-extrabold text-cen-texto">{s.label}</h3>
                      <span className="shrink-0 text-xs font-extrabold uppercase tracking-wide text-cen-suave">peso {Math.round(s.peso * 100)}%</span>
                    </div>
                    <p className="mt-2 font-display text-2xl font-black text-cen-verde-hover">{Math.round(s.valor)}</p>
                    <p className="text-sm text-cen-suave">{s.fuente}</p>
                    <p className="mt-1 text-sm leading-snug text-cen-cuerpo">{s.detalle}</p>
                    <span
                      className={`mt-2 inline-block rounded-full border px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide ${
                        s.calidad === 'verificado'
                          ? 'border-cen-verde bg-cen-seleccion text-cen-verde-hover'
                          : 'border-cen-aviso-borde bg-cen-aviso text-cen-aviso-texto'
                      }`}
                    >
                      {s.calidad}
                    </span>
                  </Tarjeta>
                </li>
              ))}
            </ul>
          </Detalle>
        )}

        {/* Hechos verificados */}
        <Detalle
          titulo={
            <>
              <Newspaper className="mr-1 inline h-5 w-5 align-text-bottom" aria-hidden /> Hechos verificados
            </>
          }
        >
          <ul className="space-y-3">
            {HECHOS_VERIFICADOS.map((h, i) => (
              <li key={`${h.url}-${i}`}>
                <Tarjeta>
                  <RotuloTecnico>{h.ambito}</RotuloTecnico>
                  <p className="mt-1 text-base leading-relaxed text-cen-texto">{h.texto}</p>
                  <EnlaceExterno href={h.url} className="mt-1">
                    {h.fuente} · {h.fecha} <ExternalLink className="ml-1 inline h-4 w-4" aria-hidden />
                  </EnlaceExterno>
                </Tarjeta>
              </li>
            ))}
          </ul>
        </Detalle>

        <p className="mt-4 text-sm leading-relaxed text-cen-suave">
          Actualizado {muni[0]?.actualizado}. El directorio se lee de esnaturalayudaracaldas.com; el índice incorpora el Censo Único
          Empresarial (Confecámaras) y el balance hotelero de COTELCO Caldas. Datos municipales finos de la Cámara de Comercio y
          COTELCO se pueden cargar como CSV en{' '}
          <code className="rounded bg-[#f1efe5] px-1">data/reactivacion/</code>. Los itinerarios de {MARCA.nombre} priorizan los
          municipios de mayor prioridad de enrutamiento.
        </p>
      </ParaAuditores>
    </Pagina>
  )
}

function Stat({ icon: Icon, value, label }: { icon: typeof Store; value: string; label: string }) {
  return (
    <li>
      <Tarjeta className="h-full">
        <Icon className="h-6 w-6 text-cen-verde" aria-hidden />
        <p className="mt-2 font-display text-2xl font-black leading-none text-cen-texto sm:text-3xl">{value}</p>
        <p className="mt-1.5 text-sm leading-snug text-cen-cuerpo">{label}</p>
      </Tarjeta>
    </li>
  )
}
