import type { Metadata } from 'next'
import { Flame, ExternalLink, Scale, Layers, Fingerprint, FlaskConical, Route as RouteIcon, ClipboardCheck, ArrowRight } from 'lucide-react'
import { COMERCIOS_SISMO } from '@/lib/comercios-sismo'
import { reactivacionTodos, NIVEL_LABEL } from '@/lib/reactivacion'
import { CRITERIOS, DOCS, EXPEDIENTES_DEMO, MODULOS, NIVELES, estadoPublico, evaluar, hoyISO } from '@/lib/sellos'
import { FUENTES_POR_CONECTAR, NIVEL_VOLCAN_INFO, URL_BOLETINES_SGC, lecturaVolcan, operacionMunicipal } from '@/lib/seguridad'
import { MARCA } from '@/lib/marca'
import Simulador from '@/components/confianza/Simulador'
import Pagina from '@/components/cen/Pagina'
import { Detalle, EnlaceExterno, Parrafo, ParaAuditores, Rotulo, Subtitulo, Tarjeta, Titulo, RotuloTecnico } from '@/components/cen/textos'
import { NIVEL_LLANO, NivelCirculo, NivelEtiquetaTecnica, NivelPasos } from '@/components/cen/niveles'

export const metadata: Metadata = {
  title: `Cómo revisamos los lugares · ${MARCA.nombre}`,
  description:
    'Qué significa cada nivel de revisión de un negocio turístico y qué se revisa. Incluye el detalle técnico para auditores: sellos, evidencia y seguridad del destino.',
}

export const dynamic = 'force-dynamic'

const VOLCAN_COLOR = {
  verde: 'border-cen-verde bg-cen-seleccion text-cen-verde-hover',
  amarilla: 'border-cen-aviso-borde bg-cen-aviso text-cen-aviso-texto',
  naranja: 'border-[#B8590A] bg-[#FFE6CC] text-[#6B3300]',
  roja: 'border-cen-magenta bg-[#FBDDF1] text-[#7A0A5C]',
} as const

/* Los cuatro aspectos que se revisan, en lenguaje llano (propuesta del diseño; los nombres
   técnicos de lib/sellos.ts —Sostenibilidad…— aparecen en «Para auditores»). */
const ASPECTOS: { id: string; nombre: string; pregunta: string }[] = [
  { id: 'origen', nombre: 'Origen', pregunta: '¿Es quien dice ser y está donde dice estar?' },
  { id: 'sostenibilidad', nombre: 'Ambiente', pregunta: '¿Lo que dice sobre su impacto tiene soporte?' },
  { id: 'seguridad', nombre: 'Seguridad', pregunta: '¿Está preparado para recibir visitantes con seguridad?' },
  { id: 'accesibilidad', nombre: 'Accesibilidad', pregunta: '¿Sirve para adultos mayores y personas con movilidad reducida?' },
]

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
    <Pagina>
      {/* ================================================== parte de la persona viajera */}
      <div className="max-w-[712px]">
        <Rotulo>Cómo revisamos los lugares</Rotulo>
        <Titulo>Qué significa cada nivel</Titulo>

        <p className="mt-4 rounded-2xl bg-[#f1efe5] px-4 py-3 text-base leading-[1.5] text-cen-texto">
          Hoy ningún negocio está verificado todavía. Cuando un negocio escribe su número de registro de turismo, lo mostramos,
          pero aún no lo hemos comprobado.
        </p>

        <ol className="mt-4" aria-label="Los cuatro niveles">
          {NIVELES.map((n) => (
            <li key={n.n} className={`flex gap-4 py-4 ${n.n > 0 ? 'border-t border-cen-linea' : ''}`}>
              <NivelCirculo n={n.n} />
              <div>
                <p className="text-[1.0625rem] font-bold text-cen-texto">
                  <span className="sr-only">Nivel {n.n}: </span>
                  {NIVEL_LLANO[n.n].nombre}
                </p>
                <p className="text-base leading-[1.5] text-cen-cuerpo">{NIVEL_LLANO[n.n].frase}</p>
              </div>
            </li>
          ))}
        </ol>

        <Subtitulo className="mt-6">Qué revisamos en cada negocio</Subtitulo>
        <ul className="mt-3 list-disc pl-5 text-base leading-[1.5] text-cen-cuerpo marker:text-cen-texto">
          {ASPECTOS.map((a) => (
            <li key={a.id} className="py-1.5">
              <strong className="text-cen-texto">{a.nombre}:</strong> {a.pregunta}
            </li>
          ))}
        </ul>

        <a
          href={`/verificar/${EXPEDIENTES_DEMO[0]!.id}`}
          className="mt-4 inline-flex min-h-[48px] items-center text-base font-bold text-cen-verde-hover underline underline-offset-4 hover:text-cen-bosque"
        >
          Ver un ejemplo de certificado (ficticio)
        </a>
      </div>

      {/* ================================================== detalle técnico */}
      <ParaAuditores
        titulo="Detalle técnico del prototipo (Reto 3.3)"
        intro={
          <>
            <p className="flex items-start gap-2 rounded-xl border border-cen-aviso-borde bg-cen-aviso px-3 py-2 text-base leading-snug text-cen-aviso-texto">
              <FlaskConical className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <span>
                <b>Prototipo.</b> No emite sellos reales. Los criterios son una propuesta que se valida con el aliado auditor y las
                normas vigentes. Los prestadores de los ejemplos son ficticios y están rotulados “ejemplo”.
              </span>
            </p>
            <p className="mt-3">
              Un sistema donde la confianza se <b>prueba con evidencia</b>, no se declara: cada sello muestra qué afirma, con qué
              documento, quién lo revisó y cuándo vence, y también lo que <b>no</b> afirma. La inteligencia territorial de seguridad
              usa solo fuentes citadas.
            </p>
          </>
        }
      >
        {/* ------------------------------------------------------------ línea base */}
        <Detalle id="estado" titulo="Dónde estamos hoy (línea base real del piloto)">
          <Parrafo suave>Ningún prestador está verificado todavía. Esa es la cifra que el piloto debe mover.</Parrafo>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { v: '0', l: 'prestadores reales con sello verificado' },
              { v: String(conRnt), l: 'con RNT escrito por el propio prestador (sin verificar)' },
              { v: String(universo), l: 'negocios del directorio del sismo (universo del piloto)' },
              { v: String(operadores), l: 'operadores de turismo en ese universo' },
            ].map((s) => (
              <li key={s.l}>
                <Tarjeta className="h-full">
                  <p className="font-display text-3xl font-black text-cen-verde-hover">{s.v}</p>
                  <p className="mt-1 text-sm leading-snug text-cen-cuerpo">{s.l}</p>
                </Tarjeta>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-cen-suave">
            En el itinerario del demo cada ficha muestra ese estado (“Sin verificar” o “RNT declarado”) y enlaza aquí.
          </p>
        </Detalle>

        {/* ------------------------------------------------------------- niveles */}
        <Detalle titulo="Cuatro niveles técnicos, cada uno exige más evidencia">
          <Parrafo suave>El nivel no se compra ni se declara: lo determina la evidencia vigente de cada criterio.</Parrafo>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {NIVELES.map((n) => (
              <li key={n.n}>
                <Tarjeta className="h-full">
                  <NivelEtiquetaTecnica n={n.n} />
                  <p className="mt-2 text-base font-bold text-cen-texto">Lo valida: {n.quien}</p>
                  <p className="mt-1 text-sm leading-snug text-cen-cuerpo">{n.descripcion}</p>
                  <p className="mt-2 text-sm text-cen-suave">{n.costo}</p>
                  <div className="mt-2"><NivelPasos n={n.n} /></div>
                </Tarjeta>
              </li>
            ))}
          </ul>
        </Detalle>

        {/* ------------------------------------------------------------- módulos */}
        <Detalle titulo="Cuatro módulos de verificación y sus criterios">
          <Parrafo suave>
            Los tres de la ficha del reto (origen, sostenibilidad, seguridad) y un cuarto para turismo silver: accesibilidad.
          </Parrafo>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {MODULOS.map((m) => (
              <Tarjeta key={m.id}>
                <h3 className="text-lg font-extrabold text-cen-texto">{m.nombre}</h3>
                <p className="text-sm italic text-cen-suave">{m.pregunta}</p>
                <ul className="mt-2 space-y-2">
                  {CRITERIOS.filter((c) => c.modulo === m.id).map((c) => (
                    <li key={c.id} className="flex items-start gap-2 text-sm leading-snug text-cen-cuerpo">
                      <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-cen-verde" aria-hidden />
                      <span>
                        {c.texto}
                        {c.critico && <span className="ml-1.5 rounded border border-cen-linea bg-[#f1efe5] px-1.5 text-xs font-extrabold uppercase text-cen-suave">crítico</span>}
                        <span className="block text-sm text-cen-suave">Se acredita con: {c.acepta.map((d) => DOCS[d]).join(' · ')}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Tarjeta>
            ))}
          </div>
        </Detalle>

        {/* ---------------------------------------------------- seguridad territorial */}
        <Detalle id="seguridad" titulo="Inteligencia territorial de seguridad">
          <Parrafo suave>
            Solo muestra lo que tiene fuente citada y fecha. Lo que aún no está conectado aparece más abajo como hoja de ruta, no como dato.
          </Parrafo>
          <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
            <Tarjeta>
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-[#B8590A]" aria-hidden />
                <h3 className="text-lg font-extrabold text-cen-texto">Volcán Nevado del Ruiz</h3>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`rounded-full border-2 px-3 py-0.5 text-base font-extrabold ${VOLCAN_COLOR[volcan.nivel]}`}>
                  Alerta {infoVolcan.etiqueta}
                </span>
                <span className="rounded-full border border-cen-linea bg-[#f1efe5] px-2.5 py-0.5 text-sm font-bold text-cen-cuerpo">
                  {volcan.vigente ? 'Boletín vigente' : 'Última lectura verificada · más de 9 días, puede no estar vigente'} · {volcan.fechaBoletin}
                </span>
              </div>
              <p className="mt-2 text-base leading-snug text-cen-cuerpo">{infoVolcan.significado}</p>
              {volcan.sinCenizaDesde && (
                <p className="mt-1.5 text-base leading-snug text-cen-cuerpo">
                  Sin emisión de ceniza registrada desde el {volcan.sinCenizaDesde}. El SGC advierte que no hay que normalizar su comportamiento.
                </p>
              )}
              <p className="mt-1.5 text-sm text-cen-suave">Semana: {volcan.semana}</p>
              <div className="mt-2 flex flex-wrap gap-x-5">
                <EnlaceExterno href={volcan.urlBoletin}>Boletín del SGC <ExternalLink className="ml-1 inline h-4 w-4" aria-hidden /></EnlaceExterno>
                <EnlaceExterno href={URL_BOLETINES_SGC}>Todos los boletines <ExternalLink className="ml-1 inline h-4 w-4" aria-hidden /></EnlaceExterno>
              </div>
              <p className="mt-2 text-sm leading-snug text-cen-suave">
                Se lee del boletín semanal del SGC (caché de 6 h). En el itinerario, el aviso aparece solo en los días con
                actividades en el nevado o su parque.
              </p>
            </Tarjeta>

            <Tarjeta>
              <h3 className="text-lg font-extrabold text-cen-texto">Operación post-sismo por municipio</h3>
              <p className="text-sm text-cen-suave">
                Del directorio “Es natural ayudar a Caldas” y el índice de reactivación. Los 8 municipios con mayor prioridad.
              </p>
              <div
                className="mt-3 overflow-x-auto"
                role="region"
                aria-label="Tabla de operación post-sismo por municipio (desplazable)"
                tabIndex={0}
              >
                <table className="w-full min-w-[460px] text-left text-base">
                  <caption className="sr-only">Operación post-sismo de los 8 municipios con mayor prioridad</caption>
                  <thead>
                    <tr className="text-xs uppercase tracking-[0.08em] text-cen-suave">
                      <th scope="col" className="pb-1.5 font-extrabold">Municipio</th>
                      <th scope="col" className="pb-1.5 text-right font-extrabold">Negocios</th>
                      <th scope="col" className="pb-1.5 text-right font-extrabold">Cierre declarado</th>
                      <th scope="col" className="pb-1.5 text-right font-extrabold">Reactivación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {munis.map((m) => (
                      <tr key={m.slug} className="border-t border-cen-linea">
                        <th scope="row" className="py-2 pr-2 font-bold text-cen-texto">{m.municipio}</th>
                        <td className="py-2 text-right tabular-nums">{m.negociosEnDirectorio}</td>
                        <td className="py-2 text-right tabular-nums">{m.cerradosDeclarados}</td>
                        <td className="py-2 text-right">
                          {m.indice != null ? `${m.indice} · ` : ''}{NIVEL_LABEL[m.nivelId]}
                          <span className="ml-1 text-sm text-cen-suave">({m.calidad})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Tarjeta>
          </div>

          <div className="mt-4 rounded-2xl border-2 border-dashed border-cen-campo bg-cen-papel p-4">
            <RotuloTecnico>
              <RouteIcon className="mr-1.5 inline h-4 w-4" aria-hidden />
              Hoja de ruta del piloto: fuentes por conectar (aún sin datos)
            </RotuloTecnico>
            <ul className="mt-2 grid gap-4 sm:grid-cols-3">
              {FUENTES_POR_CONECTAR.map((f) => (
                <li key={f.nombre}>
                  <p className="text-base font-bold text-cen-texto">{f.nombre}</p>
                  <p className="text-sm leading-snug text-cen-cuerpo">{f.que}</p>
                  <p className="mt-0.5 text-sm leading-snug text-cen-suave">{f.como}</p>
                </li>
              ))}
            </ul>
          </div>
        </Detalle>

        {/* ---------------------------------------------------------- simulador */}
        <Detalle id="simulador" titulo="Simulador: ¿qué sello obtendría un prestador?">
          <Parrafo suave className="mb-4">
            Marca documentos, declaraciones y auditorías. El motor calcula el sello al instante, igual que lo haría con un expediente real.
          </Parrafo>
          <Simulador />
        </Detalle>

        {/* ---------------------------------------------- credenciales verificables */}
        <Detalle id="ejemplos" titulo="Credenciales verificables (ejemplos ficticios)">
          <Parrafo suave>Cada sello tiene una página pública con QR, huella SHA-256, evidencia, vigencias y lo que no afirma.</Parrafo>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {EXPEDIENTES_DEMO.map((e) => {
              const ev = evaluar(e, hoyISO())
              return (
                <li key={e.id}>
                  <a
                    href={`/verificar/${e.id}`}
                    className="group flex h-full flex-col gap-2 rounded-2xl border border-cen-linea bg-white p-4 transition hover:border-cen-verde"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <NivelEtiquetaTecnica n={ev.nivelGlobal} />
                      <span className="rounded border border-cen-aviso-borde bg-cen-aviso px-1.5 py-0.5 text-xs font-extrabold uppercase text-cen-aviso-texto">ejemplo</span>
                    </span>
                    <span className="text-lg font-extrabold leading-tight text-cen-texto">{e.nombre}</span>
                    <span className="text-sm text-cen-suave">{e.tipo} · {e.municipio}</span>
                    <span className="space-y-1.5">
                      {ev.modulos.map((m) => (
                        <span key={m.modulo} className="flex items-center justify-between gap-2 text-sm text-cen-cuerpo">
                          <span>{MODULOS.find((x) => x.id === m.modulo)!.nombre}</span>
                          <NivelPasos n={m.nivel} />
                        </span>
                      ))}
                    </span>
                    <span className="mt-auto inline-flex min-h-[44px] items-center gap-1 text-base font-bold text-cen-verde-hover underline underline-offset-4">
                      Ver credencial <span className="sr-only">de {e.nombre}</span> <ArrowRight className="h-4 w-4" aria-hidden />
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </Detalle>

        {/* ------------------------------------------------ principios de diseño */}
        <Detalle titulo="Por qué esto evita el greenwashing y los sobrecostos">
          <ul className="grid gap-3 sm:grid-cols-3">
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
              <li key={t}>
                <Tarjeta className="h-full">
                  <Icon className="h-6 w-6 text-cen-verde" aria-hidden />
                  <h3 className="mt-2 text-lg font-extrabold text-cen-texto">{t}</h3>
                  <p className="mt-1 text-base leading-snug text-cen-cuerpo">{d}</p>
                </Tarjeta>
              </li>
            ))}
          </ul>
        </Detalle>
      </ParaAuditores>

      <p className="mt-6 flex flex-wrap items-center gap-x-6 text-base text-cen-suave">
        <span>Prototipo · Adisoft para TerritorioLAB, Reto 3.3 · No emite sellos reales</span>
        <a href="/reactivacion" className="inline-flex min-h-[44px] items-center font-bold text-cen-verde-hover underline underline-offset-4">
          Índice de reactivación
        </a>
      </p>
    </Pagina>
  )
}
