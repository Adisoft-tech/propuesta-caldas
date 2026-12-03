/* Pruebas de la validación de entradas del portal (TER-36).
 * Correr: node --test app/prestador/validar.test.ts   (Node 24, sin compilar) */
import test from 'node:test'
import assert from 'node:assert/strict'
import { esCriterioConocido, validarBusqueda, validarCodigo, validarCorreo, validarFicha, validarModulos } from './validar.ts'

test('correo: normaliza y rechaza lo que no parece correo', () => {
  assert.deepEqual(validarCorreo('  Ana@Correo.com '), { ok: true, valor: 'ana@correo.com' })
  for (const mal of ['', 'ana', 'ana@', 'ana@correo', 'a b@c.com', 123, null]) assert.equal(validarCorreo(mal).ok, false)
  assert.equal(validarCorreo(`${'a'.repeat(250)}@b.co`).ok, false)
})

test('código: exactamente 6 números (acepta espacios y guion)', () => {
  assert.deepEqual(validarCodigo('123 456'), { ok: true, valor: '123456' })
  assert.deepEqual(validarCodigo('123-456'), { ok: true, valor: '123456' })
  for (const mal of ['', '12345', '1234567', 'abcdef', undefined]) assert.equal(validarCodigo(mal).ok, false)
})

test('ficha: acepta datos buenos y limpia los textos', () => {
  const r = validarFicha({ nombre: '  Finca   La Esperanza ', tipo: 'Finca cafetera', municipio: 'chinchina', contacto: '+57 300 123 4567', rnt: '12345' })
  assert.equal(r.ok, true)
  if (r.ok) {
    assert.equal(r.datos.nombre, 'Finca La Esperanza')
    assert.equal(r.datos.contacto, '+57 300 123 4567')
    assert.equal('comercioClave' in r.datos, false)
  }
})

test('ficha: municipio inventado, textos vacíos y claves raras se rechazan', () => {
  const r = validarFicha({ nombre: '', tipo: '', municipio: '../../etc', contacto: 'llámame', rnt: 'a b', comercioClave: 'x/../y' })
  assert.equal(r.ok, false)
  if (!r.ok) assert.deepEqual(Object.keys(r.errores).sort(), ['comercio', 'contacto', 'municipio', 'nombre', 'rnt', 'tipo'])
  assert.equal(validarFicha({ nombre: 'A', tipo: 'B', municipio: '__proto__' }).ok, false)
  assert.equal(validarFicha({ nombre: 'A', tipo: 'B', municipio: 'manizales', comercioClave: 'manizales/mera-travel' }).ok, true)
  assert.equal(validarFicha({ nombre: 'A', tipo: 'B', municipio: 'manizales', comercioClave: 'narnia/mera-travel' }).ok, false)
  assert.equal(validarFicha(null).ok, false)
})

test('búsqueda: pide texto o municipio', () => {
  assert.equal(validarBusqueda('', '').ok, false)
  assert.equal(validarBusqueda('a', '').ok, false)
  assert.equal(validarBusqueda('', 'manizales').ok, true)
  assert.equal(validarBusqueda('mera', 'no-existe').ok, false)
})

test('temas: al menos uno, solo conocidos, en orden oficial y sin repetir', () => {
  assert.equal(validarModulos([]).ok, false)
  assert.equal(validarModulos(['origen', 'hackeo']).ok, false)
  assert.equal(validarModulos([new File([], 'x')]).ok, false)
  const r = validarModulos(['seguridad', 'origen', 'origen'])
  assert.deepEqual(r, { ok: true, modulos: ['origen', 'seguridad'] })
})

test('criterio: solo ids que existen', () => {
  assert.equal(esCriterioConocido('or-legal'), true)
  assert.equal(esCriterioConocido('otro'), false)
  assert.equal(esCriterioConocido(undefined), false)
})
