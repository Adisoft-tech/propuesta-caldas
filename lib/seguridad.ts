/* ============================================================================
 * Seguridad del destino — capa de inteligencia territorial
 * ----------------------------------------------------------------------------
 * Solo datos con fuente citada:
 *  1. Volcán Nevado del Ruiz — boletín semanal del Servicio Geológico
 *     Colombiano (SGC). Se lee en vivo (PDF público, caché de 6 h). Si el SGC no
 *     responde, se muestra la última lectura verificada, rotulada con su fecha
 *     y con `enVivo: false` — nunca se presenta como dato actual.
 *  2. Condiciones de operación post-sismo por municipio — derivadas del
 *     directorio "Es natural ayudar a Caldas" y del motor lib/reactivacion.ts.
 *
 * Las fuentes que aún no están conectadas (estado de vías, inspecciones
 * estructurales, clima) NO se muestran como dato: están en FUENTES_POR_CONECTAR
 * como hoja de ruta con el aliado implementador.
 * ==========================================================================*/

import { extractText, getDocumentProxy } from 'unpdf'
import { directorioDe, reactivacionDe, NIVEL_LABEL, type NivelReactivacion } from './reactivacion'

/* ------------------------------------------------------------------- volcán */
export type NivelVolcan = 'verde' | 'amarilla' | 'naranja' | 'roja'

export type LecturaVolcan = {
  nivel: NivelVolcan
  /** Fecha del boletín (texto del propio boletín, p. ej. "20 de octubre de 2026"). */
  fechaBoletin: string
  /** Semana que cubre (texto), p. ej. "13 al 19 de octubre de 2026". */
  semana: string
  urlBoletin: string
  /** Fecha desde la que el SGC no registra emisión de ceniza, si el boletín la menciona. */
  sinCenizaDesde: string | null
  /** true si se leyó del SGC en esta consulta (o en las últimas 6 h). */
  enVivo: boolean
  fuente: string
}

const SGC_BASE =
  'https://www2.sgc.gov.co/Noticias/boletinesDocumentos/Boletin_semanal_de_actividad_del_volcan_Nevado_del_Ruiz_del_'
const SGC_BOLETINES = 'https://www2.sgc.gov.co/Noticias/Paginas/Boletines-semanales.aspx'

/* Última lectura verificada a mano (boletín del 13 al 19 de octubre de 2026,
 * publicado el 20 de octubre). Solo se usa si no hay conexión con el SGC. */
const RESPALDO: LecturaVolcan = {
  nivel: 'amarilla',
  fechaBoletin: '20 de octubre de 2026',
  semana: '13 al 19 de octubre de 2026',
  urlBoletin: `${SGC_BASE}13_de_octubre_al_19_de_octubre_de_2026.pdf`,
  sinCenizaDesde: '8 de marzo de 2026',
  enVivo: false,
  fuente: 'Servicio Geológico Colombiano · boletín semanal Nevado del Ruiz',
}

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

/** Variantes del nombre de archivo que ha usado el SGC (con/sin cero, mes repetido o no). */
function candidatos(ini: Date, fin: Date): { url: string; semana: string }[] {
  const di = ini.getUTCDate()
  const df = fin.getUTCDate()
  const mi = MESES[ini.getUTCMonth()]!
  const mf = MESES[fin.getUTCMonth()]!
  const y = fin.getUTCFullYear()
  const p2 = (n: number) => String(n).padStart(2, '0')
  const semana = ini.getUTCMonth() === fin.getUTCMonth()
    ? `${di} al ${df} de ${mf} de ${y}`
    : `${di} de ${mi} al ${df} de ${mf} de ${y}`
  const nombres = new Set<string>([
    `${p2(di)}_de_${mi}_al_${p2(df)}_de_${mf}_de_${y}`,
    `${di}_de_${mi}_al_${df}_de_${mf}_de_${y}`,
    `${di}_de_${mi}_al_${p2(df)}_de_${mf}_de_${y}`,
    `${p2(di)}_de_${mi}_al_${df}_de_${mf}_de_${y}`,
  ])
  if (ini.getUTCMonth() === fin.getUTCMonth()) {
    nombres.add(`${di}_al_${df}_de_${mf}_de_${y}`)
    nombres.add(`${p2(di)}_al_${p2(df)}_de_${mf}_de_${y}`)
  }
  return [...nombres].map((n) => ({ url: `${SGC_BASE}${n}.pdf`, semana }))
}

async function leerBoletin(url: string, semana: string): Promise<LecturaVolcan | null> {
  const ctrl = new AbortController()
  const to = setTimeout(() => ctrl.abort(), 9000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0 (caldas-sellos-prototipo)' } })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('pdf')) return null
    const buf = new Uint8Array(await res.arrayBuffer())
    const pdf = await getDocumentProxy(buf)
    const { text: crudo } = await extractText(pdf, { mergePages: true })
    const text = crudo.replace(/\s+/g, ' ')
    const nivel = /alerta\s+(amarilla|naranja|roja|verde)/i.exec(text)?.[1]?.toLowerCase() as NivelVolcan | undefined
    if (!nivel) return null
    const fecha = /Manizales,\s+(\d{1,2} de [a-záéíóú]+ de \d{4})/i.exec(text)?.[1]
    const ceniza = /desde el (\d{1,2} de [a-záéíóú]+ de \d{4}) no se registra ninguna emisi[oó]n de ceniza/i.exec(text)?.[1]
    return {
      nivel,
      fechaBoletin: fecha ?? semana,
      semana,
      urlBoletin: url,
      sinCenizaDesde: ceniza ?? null,
      enVivo: true,
      fuente: RESPALDO.fuente,
    }
  } catch {
    return null
  } finally {
    clearTimeout(to)
  }
}

let cacheVolcan: { at: number; v: LecturaVolcan } | null = null
const SEIS_HORAS = 6 * 60 * 60 * 1000

/** Lectura más reciente del boletín del SGC (hasta 5 semanas atrás). */
export async function lecturaVolcan(): Promise<LecturaVolcan> {
  if (cacheVolcan && Date.now() - cacheVolcan.at < SEIS_HORAS) return cacheVolcan.v

  // Los boletines cubren martes→lunes. Se parte del lunes más reciente.
  const hoy = new Date()
  const base = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()))
  const dow = base.getUTCDay() // 0 dom … 1 lun
  base.setUTCDate(base.getUTCDate() - ((dow + 6) % 7)) // lunes más reciente (hoy si es lunes)

  for (let w = 0; w < 5; w++) {
    const fin = new Date(base)
    fin.setUTCDate(base.getUTCDate() - 7 * w)
    const ini = new Date(fin)
    ini.setUTCDate(fin.getUTCDate() - 6)
    const intentos = await Promise.all(candidatos(ini, fin).map((c) => leerBoletin(c.url, c.semana)))
    const ok = intentos.find((x) => x)
    if (ok) {
      cacheVolcan = { at: Date.now(), v: ok }
      return ok
    }
  }
  return RESPALDO
}

export const NIVEL_VOLCAN_INFO: Record<NivelVolcan, { etiqueta: string; significado: string }> = {
  verde: { etiqueta: 'Verde', significado: 'Volcán activo con comportamiento estable.' },
  amarilla: {
    etiqueta: 'Amarilla',
    significado: 'Volcán activo con cambios en el comportamiento del nivel base de los parámetros monitoreados y otras manifestaciones.',
  },
  naranja: { etiqueta: 'Naranja', significado: 'Volcán con cambios importantes en los parámetros monitoreados.' },
  roja: { etiqueta: 'Roja', significado: 'Volcán en erupción.' },
}

export const URL_BOLETINES_SGC = SGC_BOLETINES

/* ---------------------------------------------- operación post-sismo municipal */
export type OperacionMunicipal = {
  slug: string
  municipio: string
  negociosEnDirectorio: number
  cerradosDeclarados: number
  nivelReactivacion: string
  nivelId: NivelReactivacion
  indice: number | null
  calidad: 'verificado' | 'estimado'
}

export function operacionMunicipal(slug: string, municipio: string): OperacionMunicipal {
  const d = directorioDe(slug)
  const r = reactivacionDe(slug)
  return {
    slug,
    municipio,
    negociosEnDirectorio: d.afectados,
    cerradosDeclarados: d.cerradosDeclarados,
    nivelReactivacion: NIVEL_LABEL[r.nivel],
    nivelId: r.nivel,
    indice: r.indice,
    calidad: r.calidad,
  }
}

/* ---------------------------------------------------- hoja de ruta de fuentes */
export const FUENTES_POR_CONECTAR: { nombre: string; que: string; como: string }[] = [
  {
    nombre: 'Estado de las vías',
    que: 'Cierres y restricciones en corredores turísticos.',
    como: 'Convenio de datos con la Gobernación / INVÍAS durante el piloto.',
  },
  {
    nombre: 'Inspecciones estructurales post-sismo',
    que: 'Establecimientos inspeccionados y su concepto técnico.',
    como: 'Acuerdo con la entidad que realiza las inspecciones; entra como evidencia del módulo Seguridad.',
  },
  {
    nombre: 'Clima y alertas hidrometeorológicas',
    que: 'Alertas por lluvias y deslizamientos para rutas de montaña.',
    como: 'Conexión a fuentes oficiales con el aliado implementador.',
  },
]
