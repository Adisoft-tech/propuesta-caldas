/* Pruebas del estado por criterio y del nivel proyectado (TER-36).
 * Correr: node --test lib/prestador/estado.test.ts   (Node 24, sin compilar) */
import test from 'node:test'
import assert from 'node:assert/strict'
import { CRITERIOS, evaluar } from '../sellos.ts'
import type { DocId } from '../sellos.ts'
import {
  DIAS_POR_VENCER, avisosDeVencimiento, diasEntre, documentosActuales, estadoDeCriterio, estadosDelExpediente,
  expedienteParaEvaluar, nivelesDelExpediente,
} from './estado.ts'
import type { DocumentoSubido, ExpedientePortal } from './tipos.ts'

const HOY = '2026-12-10'
const NOM = { nombre: 'Finca de prueba', municipio: 'Chinchiná', tipo: 'Finca' }
let n = 0
const doc = (tipo: DocId, o: Partial<DocumentoSubido> = {}): DocumentoSubido => ({
  id: `d${++n}`, expedienteId: 'e1', tipo, version: 1,
  archivo: { nombre: `${tipo}.pdf`, mime: 'application/pdf', bytes: 1000, sha256: 'x' },
  emitido: '2026-11-01', vence: '2027-11-01', referencia: null,
  estado: 'aceptado', motivoRechazo: null, subidoEn: '2026-11-01T10:00:00Z', revisadoEn: null, ...o,
})
const exp = (o: Partial<ExpedientePortal> = {}): ExpedientePortal => ({
  id: 'e1', prestadorId: 'p1', modulos: ['origen'], documentos: [], declaraciones: [], auditorias: [], creadoEn: '2026-11-01T10:00:00Z', ...o,
})
const crit = (id: string) => CRITERIOS.find((c) => c.id === id)!

test('diasEntre cuenta días de calendario', () => {
  assert.equal(diasEntre('2026-12-10', '2026-12-10'), 0)
  assert.equal(diasEntre('2026-12-10', '2027-01-09'), 30)
  assert.equal(diasEntre('2026-12-10', '2026-12-01'), -9)
})

test('sin nada: sin evidencia; con declaración: declarado', () => {
  assert.equal(estadoDeCriterio(crit('or-legal'), exp(), HOY).estado, 'sin-evidencia')
  const e = exp({ declaraciones: [{ criterioId: 'or-legal', fecha: HOY }] })
  assert.equal(estadoDeCriterio(crit('or-legal'), e, HOY).estado, 'declarado')
})

test('documento en revisión, aceptado, rechazado (con motivo) y vencido', () => {
  const c = crit('or-legal') // acepta rnt, camara
  assert.equal(estadoDeCriterio(c, exp({ documentos: [doc('rnt', { estado: 'en-revision' })] }), HOY).estado, 'en-revision')
  assert.equal(estadoDeCriterio(c, exp({ documentos: [doc('rnt')] }), HOY).estado, 'aceptado')
  const r = estadoDeCriterio(c, exp({ documentos: [doc('rnt', { estado: 'rechazado', motivoRechazo: 'La foto está borrosa' })] }), HOY)
  assert.equal(r.estado, 'rechazado')
  assert.equal(r.motivoRechazo, 'La foto está borrosa')
  assert.equal(estadoDeCriterio(c, exp({ documentos: [doc('rnt', { vence: '2026-12-09' })] }), HOY).estado, 'vencido')
})

test('lo que ya sirve gana a lo que no: aceptado > en revisión > rechazado', () => {
  const c = crit('or-legal')
  const e = exp({ documentos: [doc('rnt', { estado: 'rechazado', motivoRechazo: 'x' }), doc('camara', { estado: 'aceptado' })] })
  assert.equal(estadoDeCriterio(c, e, HOY).estado, 'aceptado')
})

test('por vencer: solo aceptado o en revisión con vencimiento en ≤ 30 días', () => {
  const c = crit('or-legal')
  const en30 = exp({ documentos: [doc('rnt', { vence: '2027-01-09' })] })
  const e31 = exp({ documentos: [doc('rnt', { vence: '2027-01-10' })] })
  assert.equal(estadoDeCriterio(c, en30, HOY).porVencer, true)
  assert.equal(estadoDeCriterio(c, en30, HOY).diasParaVencer, DIAS_POR_VENCER)
  assert.equal(estadoDeCriterio(c, e31, HOY).porVencer, false)
  const hoyMismo = exp({ documentos: [doc('rnt', { vence: HOY })] })
  assert.equal(estadoDeCriterio(c, hoyMismo, HOY).porVencer, true) // vence hoy: todavía vale
  assert.equal(estadoDeCriterio(c, exp({ documentos: [doc('rnt', { vence: '2026-12-09' })] }), HOY).porVencer, false) // ya venció: es "vencido"
  assert.equal(estadoDeCriterio(c, exp({ documentos: [doc('rnt', { vence: null })] }), HOY).porVencer, false)
})

test('reemplazar conserva el historial: solo cuenta la versión más nueva', () => {
  const v1 = doc('rnt', { version: 1, estado: 'rechazado', motivoRechazo: 'Ilegible' })
  const v2 = doc('rnt', { version: 2, estado: 'en-revision' })
  const e = exp({ documentos: [v1, v2] })
  assert.deepEqual(documentosActuales(e.documentos).map((d) => d.version), [2])
  assert.equal(estadoDeCriterio(crit('or-legal'), e, HOY).estado, 'en-revision')
  assert.equal(e.documentos.length, 2) // el rechazado sigue en el historial
})

test('un documento sirve a varios criterios (reutilización)', () => {
  const e = exp({ modulos: ['origen', 'accesibilidad', 'seguridad'], documentos: [doc('primeros-auxilios')] })
  const ids = estadosDelExpediente(e, HOY).filter((x) => x.estado === 'aceptado').map((x) => x.criterioId)
  assert.deepEqual(ids.sort(), ['ac-salud', 'se-pa'])
})

test('avisos: ordenados del más urgente; incluye vencidos recientes del mismo estado vigente', () => {
  const e = exp({ documentos: [doc('rnt', { vence: '2027-01-05' }), doc('camara', { vence: '2026-12-15' }), doc('geo', { vence: '2028-01-01' })] })
  assert.deepEqual(avisosDeVencimiento(e, HOY).map((a) => a.documento.tipo), ['camara', 'rnt'])
})

test('el nivel proyectado y el confirmado salen de evaluar() con los mismos datos', () => {
  const docs = [
    doc('rnt', { estado: 'en-revision' }),
    doc('geo', { estado: 'aceptado' }),
    doc('proveedores', { estado: 'en-revision' }),
    doc('trazabilidad', { estado: 'rechazado', motivoRechazo: 'x' }),
  ]
  const e = exp({ modulos: ['origen'], documentos: docs, declaraciones: [{ criterioId: 'or-prov', fecha: HOY }] })
  const { confirmado, proyectado } = nivelesDelExpediente(e, NOM, HOY)

  // Proyectado == evaluar() sobre el mismo expediente armado a mano (acepta + en revisión).
  const aMano = evaluar({
    id: 'e1', ...NOM, modulos: ['origen'], emitido: HOY, auditorias: [],
    docs: [
      { doc: 'rnt', fecha: '2026-11-01', vence: '2027-11-01' },
      { doc: 'geo', fecha: '2026-11-01', vence: '2027-11-01' },
      { doc: 'proveedores', fecha: '2026-11-01', vence: '2027-11-01' },
    ],
    declaraciones: [{ criterio: 'or-prov', fecha: HOY }],
  }, HOY)
  assert.deepEqual(proyectado, aMano)
  assert.equal(proyectado.nivelGlobal, 2) // legal y ubicación críticos documentados + proveedores
  // Confirmado: solo geo aceptado → or-legal (crítico) no tiene doc aceptado → nivel 0.
  assert.equal(confirmado.nivelGlobal, 0)
})

test('rechazados y reemplazados nunca cuentan para el nivel', () => {
  const e = exp({ documentos: [doc('rnt', { estado: 'rechazado', motivoRechazo: 'x' }), doc('geo', { estado: 'reemplazado' })] })
  const x = expedienteParaEvaluar(e, 'proyectado', NOM, HOY)
  assert.equal(x.docs.length, 0)
})

test('un documento vencido no cuenta para el nivel (lo decide evaluar())', () => {
  const e = exp({ documentos: [doc('rnt', { vence: '2026-12-01' }), doc('geo')] })
  const { proyectado } = nivelesDelExpediente(e, NOM, HOY)
  assert.equal(proyectado.modulos[0]!.criterios.find((c) => c.criterio.id === 'or-legal')!.vencido, true)
})
