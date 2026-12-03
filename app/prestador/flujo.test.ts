/* Pruebas del orden del flujo del portal (TER-36).
 * Correr: node --test app/prestador/flujo.test.ts   (Node 24, sin compilar) */
import test from 'node:test'
import assert from 'node:assert/strict'
import { ORDEN, PASO_EN_BARRA, RUTAS, redireccionPara, rutaSiguiente, siguientePaso } from './flujo.ts'
import type { EstadoFlujo } from './flujo.ts'

const base: EstadoFlujo = { sesion: true, consentimiento: true, ficha: true, modulos: 2 }

test('sin sesión: a entrar, sea cual sea lo demás', () => {
  assert.equal(siguientePaso({ ...base, sesion: false }), 'entrar')
  assert.equal(rutaSiguiente({ sesion: false, consentimiento: true, ficha: true, modulos: 3 }), RUTAS.entrar)
})

test('el primer paso incompleto manda', () => {
  assert.equal(siguientePaso({ ...base, consentimiento: false }), 'consentimiento')
  assert.equal(siguientePaso({ ...base, ficha: false }), 'ficha')
  assert.equal(siguientePaso({ ...base, modulos: 0 }), 'modulos')
  assert.equal(siguientePaso(base), 'expediente')
  // Sin consentimiento gana sobre sin ficha.
  assert.equal(siguientePaso({ sesion: true, consentimiento: false, ficha: false, modulos: 0 }), 'consentimiento')
})

test('redireccionPara: no deja saltarse pasos', () => {
  const nuevo: EstadoFlujo = { sesion: true, consentimiento: false, ficha: false, modulos: 0 }
  assert.equal(redireccionPara('consentimiento', nuevo), null)
  assert.equal(redireccionPara('ficha', nuevo), RUTAS.consentimiento)
  assert.equal(redireccionPara('modulos', nuevo), RUTAS.consentimiento)
  assert.equal(redireccionPara('expediente', nuevo), RUTAS.consentimiento)
  const sinTemas: EstadoFlujo = { sesion: true, consentimiento: true, ficha: true, modulos: 0 }
  assert.equal(redireccionPara('expediente', sinTemas), RUTAS.modulos)
  assert.equal(redireccionPara('modulos', sinTemas), null)
  assert.equal(redireccionPara('ficha', sinTemas), null) // puede volver a editar su ficha
})

test('con todo completo puede abrir cualquier pantalla privada (para editar)', () => {
  for (const p of ORDEN.filter((x) => x !== 'entrar')) assert.equal(redireccionPara(p, base), null)
})

test('sin sesión cualquier pantalla privada lleva a entrar', () => {
  const s: EstadoFlujo = { sesion: false, consentimiento: false, ficha: false, modulos: 0 }
  for (const p of ['consentimiento', 'ficha', 'modulos', 'expediente'] as const) assert.equal(redireccionPara(p, s), RUTAS.entrar)
})

test('la barra de progreso va de 1 a 4', () => {
  assert.deepEqual(ORDEN.map((p) => PASO_EN_BARRA[p]), [1, 1, 2, 3, 4])
})
