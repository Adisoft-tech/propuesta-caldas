/* ============================================================================
 * Planes compartidos por enlace (TER-55)
 * ----------------------------------------------------------------------------
 * Guarda una COPIA del plan (solo lugares y avisos, sin correo, nombre ni teléfono)
 * para abrirla desde un enlace /p/<id> en el chat. Usa el almacén de TER-40
 * (lib/almacen.ts): Vercel Blob en producción y .almacen-local/ solo en desarrollo.
 * Si no hay dónde guardar, `guardarPlanCompartido` lo dice y la interfaz manda el
 * mensaje sin enlace.
 *
 * Lo que se guarda pasó por sanearPlan(): solo piezas firmadas por nuestro servidor.
 * ==========================================================================*/

import type { PlanResponse } from '@/lib/plan'
import { almacenDisponible, guardarJson, leerJson } from '@/lib/almacen'
import { ID_PLAN_RE, idDePlan } from '@/lib/plan-id'

export type PlanCompartido = { v: 1; creado: string; lang: 'es' | 'en'; plan: PlanResponse }

const clave = (id: string) => `planes/${id}.json`

export type ResultadoGuardar = { ok: true; id: string } | { ok: false; reason: 'sin-almacen' | 'error' }

export async function guardarPlanCompartido(plan: PlanResponse, lang: 'es' | 'en'): Promise<ResultadoGuardar> {
  if (!almacenDisponible()) return { ok: false, reason: 'sin-almacen' }
  const id = idDePlan({ lang, days: plan.days })
  if (await leerJson<PlanCompartido>(clave(id))) return { ok: true, id } // el mismo plan ya estaba guardado
  const ok = await guardarJson(clave(id), { v: 1, creado: new Date().toISOString(), lang, plan } satisfies PlanCompartido)
  return ok ? { ok: true, id } : { ok: false, reason: 'error' }
}

/** Lee un plan compartido, o null si el id es inválido, no existe o no tiene la forma esperada. */
export async function leerPlanCompartido(id: string): Promise<PlanCompartido | null> {
  if (!ID_PLAN_RE.test(id)) return null
  const r = await leerJson<PlanCompartido>(clave(id))
  if (!r || r.v !== 1 || !r.plan || !Array.isArray(r.plan.days) || r.plan.days.length === 0) return null
  return { ...r, lang: r.lang === 'en' ? 'en' : 'es' }
}
