/* Estado que se MUESTRA de un documento concreto (una versión). Solo traduce
   lo que ya dice el repo + la fecha de hoy; no calcula niveles (eso es evaluar()). */

import { DIAS_POR_VENCER, diasEntre } from '@/lib/prestador/estado'
import type { DocumentoSubido, EstadoCriterioId, FechaISO } from '@/lib/prestador/tipos'

export type EstadoDocMostrado = Exclude<EstadoCriterioId, 'sin-evidencia' | 'declarado'> | 'reemplazado'

export type VistaDocumento = {
  estado: EstadoDocMostrado
  /** Días que faltan para vencer (negativo si ya venció); null si no vence. */
  dias: number | null
  /** Aceptado o en revisión y vence en ≤ 30 días (sin haber vencido todavía). */
  porVencer: boolean
}

export function vistaDeDocumento(d: DocumentoSubido, hoy: FechaISO): VistaDocumento {
  const dias = d.vence ? diasEntre(hoy, d.vence) : null
  if (d.estado === 'reemplazado') return { estado: 'reemplazado', dias, porVencer: false }
  if (d.estado === 'rechazado') return { estado: 'rechazado', dias, porVencer: false }
  if (dias !== null && dias < 0) return { estado: 'vencido', dias, porVencer: false }
  return { estado: d.estado, dias, porVencer: dias !== null && dias <= DIAS_POR_VENCER }
}
