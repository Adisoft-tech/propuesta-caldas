/* ============================================================================
 * PORTAL DEL PRESTADOR — estado por criterio y nivel proyectado (TER-36)
 * ----------------------------------------------------------------------------
 * Funciones PURAS (sin red, sin reloj implícito: `hoy` se pasa siempre) que
 * convierten lo que el prestador reunió en lo que el portal le muestra.
 *
 * El nivel NO se recalcula aquí: se arma un `Expediente` de lib/sellos.ts y se
 * llama a evaluar(), el mismo motor de /confianza y /verificar. Así "el nivel
 * proyectado coincide con evaluar() para los mismos datos" por construcción.
 *
 *  - confirmado: solo cuentan los documentos ACEPTADOS por un revisor.
 *  - proyectado: además cuentan los que están EN REVISIÓN (estimación para
 *    orientar; no es un sello ni se publica).
 * Los rechazados y las versiones reemplazadas nunca cuentan.
 *
 * Importa con rutas relativas (sin alias @/) para poder probarse con
 * `node --test` sin compilar.
 * ==========================================================================*/

import { CRITERIOS, criteriosDe, evaluar } from '../sellos.ts'
import type { Criterio, DocPresentado, Evaluacion, Expediente, ModuloId } from '../sellos.ts'
import type {
  AvisoVencimiento,
  DocumentoSubido,
  EstadoCriterio,
  ExpedientePortal,
  FechaISO,
} from './tipos.ts'

/** Un documento "por vencer" es el que vence dentro de este número de días. */
export const DIAS_POR_VENCER = 30

const MS_DIA = 86_400_000
/** Días de calendario entre dos fechas AAAA-MM-DD (hasta − desde). */
export function diasEntre(desde: FechaISO, hasta: FechaISO): number {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / MS_DIA)
}

const vigente = (vence: FechaISO | null, hoy: FechaISO) => vence === null || vence >= hoy

/** La versión más reciente de cada tipo de documento (la que "vale" hoy). */
export function documentosActuales(docs: DocumentoSubido[]): DocumentoSubido[] {
  const porTipo = new Map<string, DocumentoSubido>()
  for (const d of docs) {
    const cur = porTipo.get(d.tipo)
    if (!cur || d.version > cur.version) porTipo.set(d.tipo, d)
  }
  return [...porTipo.values()]
}

/** Historial de un tipo de documento, de la versión más nueva a la más vieja. */
export const historialDe = (docs: DocumentoSubido[], tipo: DocumentoSubido['tipo']) =>
  docs.filter((d) => d.tipo === tipo).sort((a, b) => b.version - a.version)

/* Prioridad entre documentos de un mismo criterio: lo que ya sirve gana a lo que no. */
const RANGO = { aceptado: 5, 'en-revision': 4, rechazado: 3, vencido: 2 } as const

/** Estado de UN criterio, con el documento que lo explica. */
export function estadoDeCriterio(
  criterio: Criterio,
  ep: Pick<ExpedientePortal, 'documentos' | 'declaraciones'>,
  hoy: FechaISO,
): EstadoCriterio {
  const actuales = documentosActuales(ep.documentos).filter((d) => criterio.acepta.includes(d.tipo))

  type Cand = { d: DocumentoSubido; estado: 'aceptado' | 'en-revision' | 'rechazado' | 'vencido' }
  const cands: Cand[] = actuales
    .filter((d) => d.estado !== 'reemplazado')
    .map((d) => {
      if (d.estado === 'rechazado') return { d, estado: 'rechazado' as const }
      if (!vigente(d.vence, hoy)) return { d, estado: 'vencido' as const }
      return { d, estado: d.estado === 'aceptado' ? ('aceptado' as const) : ('en-revision' as const) }
    })
    .sort((a, b) => RANGO[b.estado] - RANGO[a.estado])

  const mejor = cands[0]
  if (mejor) {
    const dias = mejor.d.vence ? diasEntre(hoy, mejor.d.vence) : null
    const aviso = (mejor.estado === 'aceptado' || mejor.estado === 'en-revision') && dias !== null && dias >= 0 && dias <= DIAS_POR_VENCER
    return {
      criterioId: criterio.id,
      estado: mejor.estado,
      porVencer: aviso,
      diasParaVencer: dias,
      documento: mejor.d,
      motivoRechazo: mejor.estado === 'rechazado' ? mejor.d.motivoRechazo : null,
    }
  }
  const declarado = ep.declaraciones.some((x) => x.criterioId === criterio.id)
  return {
    criterioId: criterio.id,
    estado: declarado ? 'declarado' : 'sin-evidencia',
    porVencer: false,
    diasParaVencer: null,
    documento: null,
    motivoRechazo: null,
  }
}

/** Estado de todos los criterios de los módulos elegidos (en el orden de lib/sellos.ts). */
export function estadosDelExpediente(ep: ExpedientePortal, hoy: FechaISO): EstadoCriterio[] {
  return CRITERIOS.filter((c) => ep.modulos.includes(c.modulo)).map((c) => estadoDeCriterio(c, ep, hoy))
}

/** Documentos aceptados o en revisión que vencen en ≤ 30 días (o ya vencieron), del más urgente al menos. */
export function avisosDeVencimiento(ep: ExpedientePortal, hoy: FechaISO): AvisoVencimiento[] {
  return documentosActuales(ep.documentos)
    .filter((d) => (d.estado === 'aceptado' || d.estado === 'en-revision') && d.vence)
    .map((d) => ({ documento: d, diasParaVencer: diasEntre(hoy, d.vence!) }))
    .filter((a) => a.diasParaVencer <= DIAS_POR_VENCER)
    .sort((a, b) => a.diasParaVencer - b.diasParaVencer)
}

/* ------------------------------------------------------------------ niveles */
export type ModoNivel = 'confirmado' | 'proyectado'

/** Arma el Expediente de lib/sellos.ts que evaluar() espera. */
export function expedienteParaEvaluar(
  ep: ExpedientePortal,
  modo: ModoNivel,
  nombre: { nombre: string; municipio: string; tipo: string },
  hoy: FechaISO,
): Expediente {
  const cuentan = (d: DocumentoSubido) => d.estado === 'aceptado' || (modo === 'proyectado' && d.estado === 'en-revision')
  const docs: DocPresentado[] = ep.documentos.filter(cuentan).map((d) => ({
    doc: d.tipo,
    fecha: d.emitido,
    ...(d.vence ? { vence: d.vence } : {}),
    ...(d.referencia ? { referencia: d.referencia } : {}),
  }))
  return {
    id: ep.id,
    nombre: nombre.nombre,
    municipio: nombre.municipio,
    tipo: nombre.tipo,
    modulos: ep.modulos,
    docs,
    declaraciones: ep.declaraciones.map((x) => ({ criterio: x.criterioId, fecha: x.fecha })),
    auditorias: ep.auditorias,
    emitido: hoy,
  }
}

export type NivelesPortal = { confirmado: Evaluacion; proyectado: Evaluacion }

/** Nivel confirmado (solo lo aceptado) y proyectado (aceptado + en revisión), ambos con evaluar(). */
export function nivelesDelExpediente(
  ep: ExpedientePortal,
  nombre: { nombre: string; municipio: string; tipo: string },
  hoy: FechaISO,
): NivelesPortal {
  return {
    confirmado: evaluar(expedienteParaEvaluar(ep, 'confirmado', nombre, hoy), hoy),
    proyectado: evaluar(expedienteParaEvaluar(ep, 'proyectado', nombre, hoy), hoy),
  }
}

/** Criterios (de los módulos elegidos) que un documento de este tipo ayudaría a acreditar: la reutilización a la vista. */
export function criteriosQueSirveElDocumento(tipo: DocumentoSubido['tipo'], modulos: ModuloId[]): Criterio[] {
  return CRITERIOS.filter((c) => c.acepta.includes(tipo) && modulos.includes(c.modulo))
}

/** Documentos que acepta un criterio, con cuántos de los módulos elegidos reutilizan cada uno. */
export function documentosAceptadosPor(criterioId: string, modulos: ModuloId[]) {
  const c = CRITERIOS.find((x) => x.id === criterioId)
  if (!c) return []
  return c.acepta.map((tipo) => ({
    tipo,
    sirveParaMas: CRITERIOS.filter((o) => o.id !== c.id && o.acepta.includes(tipo) && modulos.includes(o.modulo)),
  }))
}

export { criteriosDe }
