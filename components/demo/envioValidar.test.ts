/* Pruebas de la validación del formulario de envío (TER-58).
 * Correr: node --test components/demo/envioValidar.test.ts */
import test from 'node:test'
import assert from 'node:assert/strict'
import { ajustarDia, aniosDisponibles, diasDelMes, errorDeCorreo, fechaDeSelectores } from './envioValidar.ts'

const HOY = '2026-12-10'

test('correo: vacío, sin arroba, formato y válido', () => {
  assert.equal(errorDeCorreo(''), 'vacio')
  assert.equal(errorDeCorreo('   '), 'vacio')
  assert.equal(errorDeCorreo('ana.correo.com'), 'sin-arroba')
  assert.equal(errorDeCorreo('ana@correo'), 'formato')
  assert.equal(errorDeCorreo('ana @correo.com'), 'formato')
  assert.equal(errorDeCorreo('@correo.com'), 'formato')
  assert.equal(errorDeCorreo('ana@correo.com'), null)
  assert.equal(errorDeCorreo('  ana@correo.com  '), null) // se recorta, igual que en el servidor
  assert.equal(errorDeCorreo('a'.repeat(250) + '@b.co'), 'formato') // más de 254 caracteres
})

test('días del mes, con bisiestos', () => {
  assert.equal(diasDelMes(1, 2027), 31)
  assert.equal(diasDelMes(4, 2027), 30)
  assert.equal(diasDelMes(2, 2027), 28)
  assert.equal(diasDelMes(2, 2028), 29) // bisiesto
  assert.equal(diasDelMes(12, 2026), 31)
})

test('fecha: incompleta si falta algo', () => {
  assert.deepEqual(fechaDeSelectores({ dia: '', mes: '1', anio: '2027' }, HOY), { ok: false, motivo: 'incompleta' })
  assert.deepEqual(fechaDeSelectores({ dia: '5', mes: '', anio: '2027' }, HOY), { ok: false, motivo: 'incompleta' })
  assert.deepEqual(fechaDeSelectores({ dia: '5', mes: '1', anio: '' }, HOY), { ok: false, motivo: 'incompleta' })
})

test('fecha: no existe (31 de febrero, 31 de abril, 29-feb en año no bisiesto)', () => {
  assert.deepEqual(fechaDeSelectores({ dia: '31', mes: '2', anio: '2027' }, HOY), { ok: false, motivo: 'no-existe' })
  assert.deepEqual(fechaDeSelectores({ dia: '31', mes: '4', anio: '2027' }, HOY), { ok: false, motivo: 'no-existe' })
  assert.deepEqual(fechaDeSelectores({ dia: '29', mes: '2', anio: '2027' }, HOY), { ok: false, motivo: 'no-existe' })
  assert.deepEqual(fechaDeSelectores({ dia: '29', mes: '2', anio: '2028' }, HOY), { ok: true, iso: '2028-02-29' })
})

test('fecha: pasada, hoy y futura', () => {
  assert.deepEqual(fechaDeSelectores({ dia: '9', mes: '12', anio: '2026' }, HOY), { ok: false, motivo: 'pasada' })
  assert.deepEqual(fechaDeSelectores({ dia: '10', mes: '12', anio: '2026' }, HOY), { ok: true, iso: '2026-12-10' }) // hoy sirve
  assert.deepEqual(fechaDeSelectores({ dia: '5', mes: '1', anio: '2027' }, HOY), { ok: true, iso: '2027-01-05' })
})

test('el ISO que sale cumple el formato que acepta /api/enviar', () => {
  const r = fechaDeSelectores({ dia: '3', mes: '2', anio: '2027' }, HOY)
  assert.ok(r.ok && /^\d{4}-\d{2}-\d{2}$/.test(r.iso))
})

test('años: el actual y el siguiente', () => {
  assert.deepEqual(aniosDisponibles('2026-12-10'), [2026, 2027])
})

test('ajustarDia borra un día que ya no existe al cambiar de mes', () => {
  assert.deepEqual(ajustarDia({ dia: '31', mes: '4', anio: '2027' }), { dia: '', mes: '4', anio: '2027' })
  assert.deepEqual(ajustarDia({ dia: '30', mes: '4', anio: '2027' }), { dia: '30', mes: '4', anio: '2027' })
  assert.deepEqual(ajustarDia({ dia: '31', mes: '', anio: '2027' }), { dia: '31', mes: '', anio: '2027' })
})
