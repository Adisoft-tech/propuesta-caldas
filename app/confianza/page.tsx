import type { Metadata } from 'next'
import {
  ShieldCheck, Flame, ExternalLink, Scale, Layers, Fingerprint, FlaskConical, Route as RouteIcon,
  ClipboardCheck, ArrowRight, CircleSlash,
} from 'lucide-react'
import { COMERCIOS_SISMO } from '@/lib/comercios-sismo'
import { reactivacionTodos, NIVEL_LABEL } from '@/lib/reactivacion'
import {
  CRITERIOS, DOCS, EXPEDIENTES_DEMO, MODULOS, NIVELES, estadoPublico, evaluar, hoyISO,
} from '@/lib/sellos'
import {
  FUENTES_POR_CONECTAR, NIVEL_VOLCAN_INFO, URL_BOLETINES_SGC, lecturaVolcan, operacionMunicipal,
} from '@/lib/seguridad'
import { MARCA } from '@/lib/marca'
import Simulador from '@/components/confianza/Simulador'
import { NivelBarra, NivelPill, Seccion, NIVEL_ESTILO } from '@/components/confianza/ui'

export const metadata: Metadata = {
  title: `Sellos de confianza y seguridad del destino · ${MARCA.nombre}`,
  description:
    'Prototipo: sellos de origen, sostenibilidad, seguridad y accesibilidad respaldados por evidencia y auditorías de muestreo, con inteligencia territorial de seguridad.',
}

export const dynamic = 'force-dynamic'

const VOLCAN_COLOR = {
  verde: 'bg-accent/15 text-accent',
  amarilla: 'bg-sun/30 text-[#8a6a00]',
  naranja: 'bg-[#E8871E]/25 text-[#9A5510]',
  roja: 'bg-magenta/20 text-magenta',
} as const

export default async function Page() {
  const volcan = await lecturaVolcan()
  const infoVolcan = NIVEL_VOLCAN_INFO[volcan.nivel]

  // Línea base real: nadie está verificado; solo hay RNT escrito por el propio prestador.
  const universo = COMERCIOS_SISMO.length
  const operadores = COMERCIOS_SISMO.filter((c) => c.esOperador).length
  const conRnt = COMERCIOS_SISMO.filter((c) => estadoPublico(c.negocio, c.producto, c.detalle).rnt).length

  const munis = reactivacionTodos()
    .filter((m) => m.directorio.afectados > 0)
    .sort((a, b) => b.prioridad - a.prioridad)
    .slice(0, 8)
    .map((m) => ({ ...operacionMunicipal(m.slug, m.municipio), subregion: m.subregion }))

  return (
    <div className="h-screen overflow-y-auto bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        {/* ------------------------------------------------------------ encabezado */}
        <header className="mb-8">
          <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-accent">
            <span className="h-px w-6 bg-accent/50" /> {MARCA.nombre} · {MARCA.por} · Reto 3.3
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">
            Sellos de confianza y seguridad del destino
          </h1>
          <p className="mt-2 max-w-[74ch] text-[0.95rem] leading-relaxed text-cloud/75">
            Un sistema donde la confianza se <span className="font-semibold text-ink">prueba con evidencia</span>, no se
            declara: cada sello muestra qué afirma, con qué documento, quién lo revisó y cuándo vence — y también lo que
            <span className="font-semibold text-ink"> no</span> afirma. La inteligencia territorial de seguridad usa solo fuentes citadas.
          </p>
          <p className="mt-3 inline-flex items-start gap-2 rounded-xl border border-sun/40 bg-sun/[0.14] px-3 py-2 text-[0.78rem] leading-snug text-[#6b5200]">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <b>Prototipo.</b> No emite sellos reales. Los criterios son una propuesta que se valida con el aliado auditor y las
              normas vigentes. Los prestadores de los ejemplos son ficticios y están rotulados “ejemplo”.
            </span>
          </p>
        </header>

        {/* ------------------------------------------------------ línea base honesta */}
        <Seccion
          id="estado"
          titulo="Dónde estamos hoy"
          sub="Línea base real del piloto: ningún prestador está verificado todavía. Esa es la cifra que el piloto debe mover."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { v: '0', l: 'prestadores reales con sello verificado' },
              { v: String(conRnt), l: 'con RNT escrito por el propio prestador (sin verificar)' },
              { v: String(universo), l: 'negocios del directorio del sismo (universo del piloto)' },
              { v: String(operadores), l: 'operadores de turismo en ese universo' },
            ].map((s) => (
              <div key={s.l} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                <p className="font-display text-3xl text-accent">{s.v}</p>
                <p className="mt-1 text-[0.76rem] leading-snug text-cloud/70">{s.l}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[0.78rem] text-cloud/65">
            En el itinerario del demo cada ficha muestra ese estado (“Sin verificar” o “RNT declarado”) y enlaza aquí.
          </p>
        </Seccion>

        {/* ------------------------------------------------------------- niveles */}
        <Seccion
          titulo="Cuatro niveles, cada uno exige más evidencia"
          sub="El nivel no se compra ni se declara: lo determina la evidencia vigente de cada criterio."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {NIVELES.map((n) => (
              <div key={n.n} className={`rounded-2xl bg-white p-4 ring-1 ${NIVEL_ESTILO[n.n].ring}`}>
                <NivelPill n={n.n} />
                <p className="mt-2 text-[0.8rem] font-semibold text-ink">Lo valida: {n.quien}</p>
                <p className="mt-1 text-[0.78rem] leading-snug text-cloud/70">{n.descripcion}</p>
                <p className="mt-2 text-[0.7rem] font-medium text-cloud/55">{n.costo}</p>
                <div className="mt-2"><NivelBarra n={n.n} /></div>
              </div>
            ))}
          </div>
        </Seccion>

        {/* ------------------------------------------------------------- módulos */}
        <Seccion
          titulo="Cuatro módulos de verificación"
          sub="Los tres de la ficha del reto (origen, sostenibilidad, seguridad) y un cuarto para turismo silver: accesibilidad."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {MODULOS.map((m) => (
              <div key={m.id} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                <p className="font-display text-lg" style={{ color: m.color }}>{m.nombre}</p>
                <p className="text-[0.78rem] italic text-cloud/65">{m.pregunta}</p>
                <ul className="mt-2 space-y-1">
                  {CRITERIOS.filter((c) => c.modulo === m.id).map((c) => (
                    <li key={c.id} className="flex items-start gap-1.5 text-[0.78rem] leading-snug text-cloud/80">
                      <ClipboardCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: m.color }} />
                      <span>
                        {c.texto}
                        {c.critico && <span className="ml-1 rounded bg-black/[0.06] px-1 text-[0.58rem] font-bold uppercase text-cloud/55">crítico</span>}
                        <span className="block text-[0.68rem] text-cloud/50">
                          Se acredita con: {c.acepta.map((d) => DOCS[d]).join(' · ')}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Seccion>

        {/* ---------------------------------------------------- seguridad territorial */}
        <Seccion
          id="seguridad"
          titulo="Inteligencia territorial de seguridad"
          sub="Solo muestra lo que tiene fuente citada y fecha. Lo que aún no está conectado aparece más abajo como hoja de ruta, no como dato."
        >
          <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
            {/* Volcán */}
            <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-[#9A5510]" />
                <p className="font-display text-lg text-ink">Volcán Nevado del Ruiz</p>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-[0.78rem] font-bold ${VOLCAN_COLOR[volcan.nivel]}`}>
                  Alerta {infoVolcan.etiqueta}
                </span>
                <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[0.68rem] font-semibold text-cloud/65">
                  {volcan.vigente ? 'Boletín vigente' : 'Última lectura verificada · más de 9 días, puede no estar vigente'} · {volcan.fechaBoletin}
                </span>
              </div>
              <p className="mt-2 text-[0.8rem] leading-snug text-cloud/75">{infoVolcan.significado}</p>
              {volcan.sinCenizaDesde && (
                <p className="mt-1.5 text-[0.78rem] leading-snug text-cloud/70">
                  Sin emisión de ceniza registrada desde el {volcan.sinCenizaDesde}. El SGC advierte que no hay que normalizar su comportamiento.
                </p>
              )}
              <p className="mt-1.5 text-[0.72rem] text-cloud/55">Semana: {volcan.semana}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-[0.76rem] font-semibold">
                <a href={volcan.urlBoletin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  Boletín del SGC <ExternalLink className="h-3 w-3" />
                </a>
                <a href={URL_BOLETINES_SGC} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  Todos los boletines <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <p className="mt-3 text-[0.72rem] leading-snug text-cloud/55">
                Se lee del boletín semanal del SGC (caché de 6 h). En el itinerario, el aviso aparece solo en los días con
                actividades en el nevado o su parque.
              </p>
            </div>

            {/* Operación post-sismo */}
            <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
              <p className="font-display text-lg text-ink">Operación post-sismo por municipio</p>
              <p className="text-[0.74rem] text-cloud/60">
                Del directorio “Es natural ayudar a Caldas” y el índice de reactivación. Los 8 municipios con mayor prioridad.
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-[0.78rem]">
                  <thead>
                    <tr className="text-[0.64rem] uppercase tracking-[0.1em] text-cloud/50">
                      <th className="pb-1.5 font-bold">Municipio</th>
                      <th className="pb-1.5 text-right font-bold">Negocios</th>
                      <th className="pb-1.5 text-right font-bold">Cierre declarado</th>
                      <th className="pb-1.5 text-right font-bold">Reactivación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {munis.map((m) => (
                      <tr key={m.slug} className="border-t border-black/[0.06]">
                        <td className="py-1.5 font-semibold text-ink">{m.municipio}</td>
                        <td className="py-1.5 text-right tabular-nums">{m.negociosEnDirectorio}</td>
                        <td className="py-1.5 text-right tabular-nums">{m.cerradosDeclarados}</td>
                        <td className="py-1.5 text-right">
                          {m.indice != null ? `${m.indice} · ` : ''}{NIVEL_LABEL[m.nivelId]}
                          <span className="ml-1 text-[0.62rem] text-cloud/45">({m.calidad})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-dashed border-black/[0.15] bg-white/60 p-4">
            <p className="flex items-center gap-1.5 text-[0.72rem] font-bold uppercase tracking-[0.14em] text-cloud/55">
              <RouteIcon className="h-3.5 w-3.5" /> Hoja de ruta del piloto — fuentes por conectar (aún sin datos)
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {FUENTES_POR_CONECTAR.map((f) => (
                <div key={f.nombre}>
                  <p className="text-[0.82rem] font-semibold text-ink">{f.nombre}</p>
                  <p className="text-[0.74rem] leading-snug text-cloud/65">{f.que}</p>
                  <p className="mt-0.5 text-[0.7rem] leading-snug text-cloud/50">{f.como}</p>
                </div>
              ))}
            </div>
          </div>
        </Seccion>

        {/* ---------------------------------------------------------- simulador */}
        <Seccion
          id="simulador"
          titulo="Simulador: ¿qué sello obtendría un prestador?"
          sub="Marca documentos, declaraciones y auditorías. El motor calcula el sello al instante, igual que lo haría con un expediente real."
        >
          <Simulador />
        </Seccion>

        {/* ---------------------------------------------- credenciales verificables */}
        <Seccion
          id="ejemplos"
          titulo="Credenciales verificables (ejemplos)"
          sub="Cada sello tiene una página pública con QR, huella SHA-256, evidencia, vigencias y lo que no afirma."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {EXPEDIENTES_DEMO.map((e) => {
              const ev = evaluar(e, hoyISO())
              return (
                <a
                  key={e.id}
                  href={`/verificar/${e.id}`}
                  className="group flex flex-col gap-2 rounded-2xl border border-black/[0.08] bg-white p-4 transition hover:border-accent/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <NivelPill n={ev.nivelGlobal} />
                    <span className="rounded bg-sun/25 px-1.5 py-0.5 text-[0.6rem] font-bold uppercase text-[#8a6a00]">ejemplo</span>
                  </div>
                  <p className="font-display text-[1rem] leading-tight text-ink">{e.nombre}</p>
                  <p className="text-[0.74rem] text-cloud/60">{e.tipo} · {e.municipio}</p>
                  <ul className="space-y-1">
                    {ev.modulos.map((m) => (
                      <li key={m.modulo} className="flex items-center justify-between gap-2 text-[0.72rem] text-cloud/70">
                        <span>{MODULOS.find((x) => x.id === m.modulo)!.nombre}</span>
                        <NivelBarra n={m.nivel} />
                      </li>
                    ))}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-1 text-[0.76rem] font-semibold text-accent">
                    Ver credencial <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </a>
              )
            })}
          </div>
        </Seccion>

        {/* ------------------------------------------------ principios de diseño */}
        <Seccion titulo="Por qué esto evita el greenwashing y los sobrecostos">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: Scale,
                t: 'Sin afirmaciones libres',
                d: 'El sello solo afirma lo que tiene evidencia vigente. Lo demás queda explícito en “lo que no afirma”. La evidencia vence y el sello baja de nivel cuando vence.',
              },
              {
                icon: Layers,
                t: 'Un documento, varios módulos',
                d: 'El mismo documento acredita criterios de varios módulos: se presenta una vez. La auditoría de campo es de muestreo y compartida, no una por sello.',
              },
              {
                icon: Fingerprint,
                t: 'Verificable por cualquiera',
                d: 'Cada credencial tiene huella SHA-256 y una página pública. Cualquier cambio en la evidencia cambia la huella. La emite un tercero; Adisoft solo opera la plataforma.',
              },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-2xl border border-black/[0.08] bg-white p-4">
                <Icon className="h-5 w-5 text-accent" />
                <p className="mt-2 font-display text-[1rem] text-ink">{t}</p>
                <p className="mt-1 text-[0.78rem] leading-snug text-cloud/70">{d}</p>
              </div>
            ))}
          </div>
        </Seccion>

        <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-black/[0.08] pt-4 text-[0.72rem] text-cloud/55">
          <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Prototipo · Adisoft para TerritorioLAB, Reto 3.3</span>
          <a href="/" className="font-semibold text-accent hover:underline">Volver a {MARCA.nombre}</a>
          <a href="/reactivacion" className="font-semibold text-accent hover:underline">Índice de reactivación</a>
          <span className="inline-flex items-center gap-1"><CircleSlash className="h-3.5 w-3.5" /> No emite sellos reales</span>
        </footer>
      </div>
    </div>
  )
}
