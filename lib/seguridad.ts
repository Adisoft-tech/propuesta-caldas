/* ============================================================================
 * Seguridad del destino — capa de inteligencia territorial
 * ----------------------------------------------------------------------------
 * Solo datos con fuente citada:
 *  1. Volcán Nevado del Ruiz — boletín semanal del Servicio Geológico
 *     Colombiano (SGC). Un cron diario (app/api/cron/sgc) lee el PDF público y
 *     guarda la lectura en el almacén (lib/almacen.ts); las peticiones solo leen
 *     del almacén. Si el SGC o el parser fallan, se conserva la última lectura
 *     válida con su fecha; con más de 9 días se marca `vigente: false` y se
 *     rotula como "última lectura verificada" — nunca se presenta como dato actual.
 *  2. Condiciones de operación post-sismo por municipio — derivadas del
 *     directorio "Es natural ayudar a Caldas" y del motor lib/reactivacion.ts.
 *
 * Las fuentes que aún no están conectadas (estado de vías, inspecciones
 * estructurales, clima) NO se muestran como dato: están en FUENTES_POR_CONECTAR
 * como hoja de ruta con el aliado implementador.
 * ==========================================================================*/

import { createHash } from 'node:crypto'
import { extractText, getDocumentProxy } from 'unpdf'
import { guardarJson, leerJson } from './almacen'
import { directorioDe, reactivacionDe, NIVEL_LABEL, type NivelReactivacion } from './reactivacion'

/* ------------------------------------------------------------------- volcán */
export type NivelVolcan = 'verde' | 'amarilla' | 'naranja' | 'roja'

/** Resultado del último intento del cron de lectura del SGC. */
export type IntentoVolcan = {
  /** ISO: cuándo corrió el intento. */
  en: string
  ok: boolean
  /** Hash del PDF leído (si se pudo leer). */
  hashPdf?: string
  /** Motivo del fallo, para diagnóstico. */
  detalle?: string
}

export type LecturaVolcan = {
  nivel: NivelVolcan
  /** Fecha del boletín (texto del propio boletín, p. ej. "20 de octubre de 2026"). */
  fechaBoletin: string
  /** Semana que cubre (texto), p. ej. "13 al 19 de octubre de 2026". */
  semana: string
  urlBoletin: string
  /** Fecha desde la que el SGC no registra emisión de ceniza, si el boletín la menciona. */
  sinCenizaDesde: string | null
  /** true si el boletín tiene 9 días o menos. Si es false, la UI lo rotula como
   *  "última lectura verificada" y nunca como dato actual. */
  vigente: boolean
  /** Alias histórico de `vigente` (lo usan la UI, el correo y las alertas del plan). */
  enVivo: boolean
  fuente: string
  /** sha256 del PDF del boletín; null en la semilla escrita a mano. */
  hashPdf: string | null
  /** ISO: cuándo el cron leyó y validó este boletín por primera vez; null en la semilla. */
  leidaEn: string | null
  /** Último intento del cron (con éxito o no); null si nunca ha corrido. */
  ultimoIntento: IntentoVolcan | null
  /** De dónde sale: la última lectura válida guardada, o la semilla escrita a mano. */
  origen: 'almacen' | 'respaldo'
}

/** Lo que se guarda en el almacén (sgc/volcan.json). Solo cambia si cambia el PDF. */
type LecturaGuardada = Pick<LecturaVolcan, 'nivel' | 'fechaBoletin' | 'semana' | 'urlBoletin' | 'sinCenizaDesde' | 'fuente'> & {
  /** Fecha del boletín en ISO (AAAA-MM-DD), para calcular la vigencia. */
  fechaBoletinISO: string
  hashPdf: string | null
  leidaEn: string | null
}

const CLAVE_LECTURA = 'sgc/volcan.json'
const CLAVE_INTENTO = 'sgc/volcan-intento.json'
/** Un boletín con más de 9 días ya no es vigente (salen cada semana; 2 días de gracia). */
const VIGENCIA_DIAS = 9

const SGC_BASE =
  'https://www2.sgc.gov.co/Noticias/boletinesDocumentos/Boletin_semanal_de_actividad_del_volcan_Nevado_del_Ruiz_del_'
const SGC_BOLETINES = 'https://www2.sgc.gov.co/Noticias/Paginas/Boletines-semanales.aspx'
const FUENTE_SGC = 'Servicio Geológico Colombiano · boletín semanal Nevado del Ruiz'

/* Semilla: lectura verificada a mano (boletín del 13 al 19 de octubre de 2026,
 * publicado el 20 de octubre). Solo se usa si el almacén está vacío o no está
 * disponible (p. ej. en local sin store); en cuanto el cron guarda una lectura,
 * manda la última lectura válida guardada. */
const SEMILLA: LecturaGuardada = {
  nivel: 'amarilla',
  fechaBoletin: '20 de octubre de 2026',
  fechaBoletinISO: '2026-10-20',
  semana: '13 al 19 de octubre de 2026',
  urlBoletin: `${SGC_BASE}13_de_octubre_al_19_de_octubre_de_2026.pdf`,
  sinCenizaDesde: '8 de marzo de 2026',
  fuente: FUENTE_SGC,
  hashPdf: null,
  leidaEn: null,
}

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

const isoDia = (d: Date) => d.toISOString().slice(0, 10)

/** "20 de octubre de 2026" → "2026-10-20" (null si no se reconoce). */
function fechaTextoAISO(t: string): string | null {
  const m = /(\d{1,2}) de ([a-záéíóú]+) de (\d{4})/i.exec(t)
  if (!m) return null
  const mes = MESES.indexOf(m[2]!.toLowerCase())
  if (mes < 0) return null
  return isoDia(new Date(Date.UTC(Number(m[3]), mes, Number(m[1]))))
}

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

/** Descarga y parsea un PDF candidato. null si no existe o no se reconoce el nivel. */
async function leerBoletin(url: string, semana: string, fin: Date): Promise<LecturaGuardada | null> {
  const ctrl = new AbortController()
  const to = setTimeout(() => ctrl.abort(), 9000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0 (caldas-sellos-prototipo)' } })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('pdf')) return null
    const buf = new Uint8Array(await res.arrayBuffer())
    const hashPdf = createHash('sha256').update(buf).digest('hex')
    const pdf = await getDocumentProxy(buf)
    const { text: crudo } = await extractText(pdf, { mergePages: true })
    const text = crudo.replace(/\s+/g, ' ')
    const nivel = /alerta\s+(amarilla|naranja|roja|verde)/i.exec(text)?.[1]?.toLowerCase() as NivelVolcan | undefined
    if (!nivel) return null
    const fecha = /Manizales,\s+(\d{1,2} de [a-záéíóú]+ de \d{4})/i.exec(text)?.[1]
    const ceniza = /desde el (\d{1,2} de [a-záéíóú]+ de \d{4}) no se registra ninguna emisi[oó]n de ceniza/i.exec(text)?.[1]
    // Sin fecha legible en el PDF: el boletín sale al día siguiente del cierre de la semana.
    const finMas1 = new Date(fin)
    finMas1.setUTCDate(fin.getUTCDate() + 1)
    return {
      nivel,
      fechaBoletin: fecha ?? semana,
      fechaBoletinISO: (fecha && fechaTextoAISO(fecha)) || isoDia(finMas1),
      semana,
      urlBoletin: url,
      sinCenizaDesde: ceniza ?? null,
      fuente: FUENTE_SGC,
      hashPdf,
      leidaEn: null,
    }
  } catch {
    return null
  } finally {
    clearTimeout(to)
  }
}

/** Busca el boletín más reciente del SGC (hasta 5 semanas atrás, ~30 URLs).
 *  Solo lo llama el cron (app/api/cron/sgc); nunca el camino de una petición. */
async function buscarBoletin(): Promise<LecturaGuardada | null> {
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
    const intentos = await Promise.all(candidatos(ini, fin).map((c) => leerBoletin(c.url, c.semana, fin)))
    const ok = intentos.find((x) => x)
    if (ok) return ok
  }
  return null
}

function diasDesde(iso: string, ahora = Date.now()): number {
  return (ahora - Date.parse(`${iso}T00:00:00Z`)) / 86_400_000
}

function aLectura(g: LecturaGuardada, intento: IntentoVolcan | null, origen: LecturaVolcan['origen']): LecturaVolcan {
  const vigente = diasDesde(g.fechaBoletinISO) <= VIGENCIA_DIAS
  return {
    nivel: g.nivel,
    fechaBoletin: g.fechaBoletin,
    semana: g.semana,
    urlBoletin: g.urlBoletin,
    sinCenizaDesde: g.sinCenizaDesde,
    vigente,
    enVivo: vigente,
    fuente: g.fuente,
    hashPdf: g.hashPdf,
    leidaEn: g.leidaEn,
    ultimoIntento: intento,
    origen,
  }
}

/* Caché corta en memoria para no leer el almacén en cada petición. */
let cacheVolcan: { at: number; v: LecturaVolcan } | null = null
const CINCO_MIN = 5 * 60 * 1000

/** Última lectura válida del boletín del SGC, desde el almacén (la escribe el
 *  cron diario). Sin almacén o sin lectura guardada, la semilla escrita a mano.
 *  No consulta al SGC: nunca bloquea una petición con la descarga del PDF. */
export async function lecturaVolcan(): Promise<LecturaVolcan> {
  if (cacheVolcan && Date.now() - cacheVolcan.at < CINCO_MIN) return cacheVolcan.v
  const [g, intento] = await Promise.all([
    leerJson<LecturaGuardada>(CLAVE_LECTURA),
    leerJson<IntentoVolcan>(CLAVE_INTENTO),
  ])
  const v = g?.nivel && g.fechaBoletinISO ? aLectura(g, intento, 'almacen') : aLectura(SEMILLA, intento, 'respaldo')
  cacheVolcan = { at: Date.now(), v }
  return v
}

export type ResultadoCronVolcan = {
  ok: boolean
  /** true si el PDF cambió y se reescribió la lectura guardada. */
  cambio: boolean
  /** true si se pudo escribir en el almacén. */
  guardado: boolean
  lectura: LecturaVolcan
}

/** Lo ejecuta el cron diario: lee el SGC y guarda el resultado.
 *  - Mismo PDF (mismo hash) → no reescribe la lectura; solo el último intento.
 *  - Parser o SGC caídos → conserva la última lectura válida y su fecha. */
export async function actualizarVolcan(): Promise<ResultadoCronVolcan> {
  const en = new Date().toISOString()
  const [previa, nueva] = await Promise.all([
    leerJson<LecturaGuardada>(CLAVE_LECTURA, { fresco: true }),
    buscarBoletin().catch(() => null),
  ])

  let cambio = false
  let guardado = true
  let intento: IntentoVolcan
  let vigenteGuardada: LecturaGuardada = previa?.nivel ? previa : SEMILLA

  if (nueva) {
    intento = { en, ok: true, hashPdf: nueva.hashPdf ?? undefined }
    if (previa?.hashPdf !== nueva.hashPdf) {
      vigenteGuardada = { ...nueva, leidaEn: en }
      cambio = true
      guardado = await guardarJson(CLAVE_LECTURA, vigenteGuardada)
    }
  } else {
    intento = { en, ok: false, detalle: 'No se encontró o no se pudo leer el boletín del SGC (últimas 5 semanas).' }
    console.error(
      `[cron-sgc] no se pudo leer el boletín del SGC; se conserva la última lectura válida (${vigenteGuardada.fechaBoletin}).`,
    )
  }
  guardado = (await guardarJson(CLAVE_INTENTO, intento)) && guardado
  if (!guardado) console.error('[cron-sgc] no se pudo escribir en el almacén (¿Blob store sin conectar?).')

  const lectura = aLectura(vigenteGuardada, intento, previa?.nivel || cambio ? 'almacen' : 'respaldo')
  if (!lectura.vigente) {
    console.error(
      `[cron-sgc] la última lectura válida (${lectura.fechaBoletin}) tiene más de ${VIGENCIA_DIAS} días: se marca como no vigente.`,
    )
  }
  cacheVolcan = { at: Date.now(), v: lectura }
  return { ok: !!nueva, cambio, guardado, lectura }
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
