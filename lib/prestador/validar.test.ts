/* Pruebas de las validaciones puras del portal del prestador (TER-36).
 * Correr: node --test lib/prestador/validar.test.ts   (Node 24, sin compilar) */
import test from 'node:test'
import assert from 'node:assert/strict'
import { DOCS } from '../sellos.ts'
import { DIRECTORIO, buscarEnDirectorio, comercioPorClave } from './directorio.ts'
import { LIMITE_ARCHIVO_BYTES } from './repo.ts'
import { firmarSesionLocal, leerSesionLocal } from './sesion-local.ts'
import {
  calcularVinculo, detectarMime, esFechaISO, sanearNombreArchivo, sha256Hex, sumarAnios, validarCodigoOtp,
  validarCorreo, validarDocumento, validarFicha, validarModulos,
} from './validar.ts'
import type { NuevoDocumento } from './tipos.ts'

const HOY = '2026-12-10'
const bytes = (...b: number[]) => Uint8Array.from(b)
const PDF = bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a)
const JPG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46)
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0)
const WEBP = bytes(0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50)

const nuevo = (o: Partial<NuevoDocumento> = {}): NuevoDocumento => ({
  tipo: 'rnt', emitido: '2026-11-01', vence: '2027-11-01', referencia: 'RNT 12345',
  archivo: { nombre: 'rnt.pdf', mime: 'application/pdf', bytes: PDF }, ...o,
})
const codigo = (r: ReturnType<typeof validarDocumento>) => (r.ok ? 'ok' : r.error.codigo)

/* ---------------------------------------------------------- tipo por bytes */
test('detectarMime reconoce PDF, JPEG, PNG y WebP por sus bytes', () => {
  assert.equal(detectarMime(PDF), 'application/pdf')
  assert.equal(detectarMime(JPG), 'image/jpeg')
  assert.equal(detectarMime(PNG), 'image/png')
  assert.equal(detectarMime(WEBP), 'image/webp')
})

test('detectarMime rechaza lo que no es: texto, HTML, SVG, RIFF que no es WebP, vacío', () => {
  const t = (s: string) => new TextEncoder().encode(s)
  assert.equal(detectarMime(t('hola')), null)
  assert.equal(detectarMime(t('<html><script>alert(1)</script>')), null)
  assert.equal(detectarMime(t('<svg xmlns="http://www.w3.org/2000/svg"/>')), null)
  assert.equal(detectarMime(bytes(0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x41, 0x56, 0x45)), null) // WAVE
  assert.equal(detectarMime(bytes(0x25, 0x50, 0x44, 0x46)), null) // "%PDF" sin guion: demasiado corto
  assert.equal(detectarMime(new Uint8Array(0)), null)
  assert.equal(detectarMime(bytes(0xff, 0xd8)), null) // JPEG truncado
})

test('el mime declarado no cuenta: un HTML "application/pdf" se rechaza y un PDF "text/plain" se acepta', () => {
  const html = new TextEncoder().encode('<html>')
  assert.equal(codigo(validarDocumento(nuevo({ archivo: { nombre: 'a.pdf', mime: 'application/pdf', bytes: html } }), HOY)), 'archivo-invalido')
  const r = validarDocumento(nuevo({ archivo: { nombre: 'a.txt', mime: 'text/plain', bytes: PDF } }), HOY)
  assert.ok(r.ok)
  assert.equal(r.valor.archivo.mime, 'application/pdf')
})

/* ----------------------------------------------------------------- tamaño */
test('tamaño: vacío y mayor al límite se rechazan; el límite exacto pasa', () => {
  const grande = new Uint8Array(LIMITE_ARCHIVO_BYTES + 1)
  grande.set(PDF)
  assert.equal(codigo(validarDocumento(nuevo({ archivo: { nombre: 'g.pdf', mime: '', bytes: grande } }), HOY)), 'archivo-grande')
  const justo = new Uint8Array(LIMITE_ARCHIVO_BYTES)
  justo.set(PDF)
  assert.equal(codigo(validarDocumento(nuevo({ archivo: { nombre: 'j.pdf', mime: '', bytes: justo } }), HOY)), 'ok')
  assert.equal(codigo(validarDocumento(nuevo({ archivo: { nombre: 'v.pdf', mime: '', bytes: new Uint8Array(0) } }), HOY)), 'archivo-invalido')
})

test('archivo ausente o no binario se rechaza', () => {
  assert.equal(codigo(validarDocumento({ ...nuevo(), archivo: undefined } as unknown as NuevoDocumento, HOY)), 'archivo-invalido')
  assert.equal(codigo(validarDocumento({ ...nuevo(), archivo: { nombre: 'x', mime: '', bytes: 'texto' } } as unknown as NuevoDocumento, HOY)), 'archivo-invalido')
})

/* ------------------------------------------------------------- tipo de doc */
test('tipo: todos los DocId existen; los inventados y los del prototipo de Object no', () => {
  for (const id of Object.keys(DOCS)) assert.equal(codigo(validarDocumento(nuevo({ tipo: id as never }), HOY)), 'ok', id)
  for (const malo of ['inventado', '', 'constructor', '__proto__', 'toString', 'hasOwnProperty', 42, null]) {
    assert.equal(codigo(validarDocumento(nuevo({ tipo: malo as never }), HOY)), 'invalido', String(malo))
  }
})

/* ------------------------------------------------------------------ fechas */
test('esFechaISO valida el calendario real', () => {
  assert.ok(esFechaISO('2026-12-10'))
  assert.ok(esFechaISO('2028-02-29'))
  for (const mala of ['2026-02-29', '2026-13-01', '2026-00-10', '2026-12-32', '26-12-10', '2026/12/10', '2026-12-10T00:00:00Z', '', 20261210, null]) {
    assert.equal(esFechaISO(mala), false, String(mala))
  }
})

test('emitido: no puede ser futuro; hoy sí', () => {
  assert.equal(codigo(validarDocumento(nuevo({ emitido: '2026-12-11', vence: undefined }), HOY)), 'invalido')
  assert.equal(codigo(validarDocumento(nuevo({ emitido: HOY, vence: undefined }), HOY)), 'ok')
  assert.equal(codigo(validarDocumento(nuevo({ emitido: 'ayer' }), HOY)), 'invalido')
})

test('vence: debe ser posterior a emitido y ≤ emitido + 10 años; es opcional', () => {
  assert.equal(codigo(validarDocumento(nuevo({ emitido: '2026-11-01', vence: '2026-11-01' }), HOY)), 'invalido')
  assert.equal(codigo(validarDocumento(nuevo({ emitido: '2026-11-01', vence: '2026-10-01' }), HOY)), 'invalido')
  assert.equal(codigo(validarDocumento(nuevo({ emitido: '2026-11-01', vence: '2026-11-02' }), HOY)), 'ok')
  assert.equal(codigo(validarDocumento(nuevo({ emitido: '2026-11-01', vence: '2036-11-01' }), HOY)), 'ok')
  assert.equal(codigo(validarDocumento(nuevo({ emitido: '2026-11-01', vence: '2036-11-02' }), HOY)), 'invalido')
  assert.equal(codigo(validarDocumento(nuevo({ vence: 'pronto' }), HOY)), 'invalido')
  const sin = validarDocumento(nuevo({ vence: undefined }), HOY)
  assert.ok(sin.ok)
  assert.equal(sin.valor.vence, null)
  const vacio = validarDocumento(nuevo({ vence: '' }), HOY)
  assert.ok(vacio.ok)
  assert.equal(vacio.valor.vence, null)
})

test('sumarAnios cae al último día del mes (como Postgres) en un 29 de febrero', () => {
  assert.equal(sumarAnios('2024-02-29', 10), '2034-02-28')
  assert.equal(sumarAnios('2024-02-29', 4), '2028-02-29')
  assert.equal(sumarAnios('2026-11-01', 10), '2036-11-01')
})

/* --------------------------------------------------------------- referencia */
test('referencia: hasta 80 caracteres, sin caracteres de control; vacía → null', () => {
  assert.equal(codigo(validarDocumento(nuevo({ referencia: 'x'.repeat(80) }), HOY)), 'ok')
  assert.equal(codigo(validarDocumento(nuevo({ referencia: 'x'.repeat(81) }), HOY)), 'invalido')
  assert.equal(codigo(validarDocumento(nuevo({ referencia: 'a\u0000b' }), HOY)), 'invalido')
  assert.equal(codigo(validarDocumento(nuevo({ referencia: 'a\nb' }), HOY)), 'invalido')
  const v = validarDocumento(nuevo({ referencia: '   ' }), HOY)
  assert.ok(v.ok)
  assert.equal(v.valor.referencia, null)
  const t = validarDocumento(nuevo({ referencia: '  RNT 99  ' }), HOY)
  assert.ok(t.ok)
  assert.equal(t.valor.referencia, 'RNT 99')
})

/* ------------------------------------------------------------------ nombre */
test('sanearNombreArchivo quita rutas, caracteres raros y limita a 120', () => {
  assert.equal(sanearNombreArchivo('../../etc/passwd'), 'passwd')
  assert.equal(sanearNombreArchivo('C:\\Users\\ana\\rnt.pdf'), 'rnt.pdf')
  assert.equal(sanearNombreArchivo('mi RNT (2026).pdf'), 'mi RNT (2026).pdf')
  assert.equal(sanearNombreArchivo('Cámara de Comercio.pdf'), 'Cámara de Comercio.pdf')
  assert.equal(sanearNombreArchivo('a"b<c>d;e.pdf'), 'a_b_c_d_e.pdf')
  assert.equal(sanearNombreArchivo('line\r\nbreak.pdf'), 'linebreak.pdf')
  assert.equal(sanearNombreArchivo('.hidden'), 'hidden')
  assert.equal(sanearNombreArchivo('..'), 'documento')
  assert.equal(sanearNombreArchivo(''), 'documento')
  assert.equal(sanearNombreArchivo(undefined), 'documento')
  const largo = sanearNombreArchivo(`${'a'.repeat(300)}.pdf`)
  assert.equal(largo.length, 120)
  assert.ok(largo.endsWith('.pdf'))
})

test('sha256Hex da el SHA-256 conocido', () => {
  assert.equal(sha256Hex(new TextEncoder().encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})

test('un documento válido sale con SHA-256 y nombre saneado', () => {
  const r = validarDocumento(nuevo({ archivo: { nombre: '../x/rnt.pdf', mime: 'x', bytes: PDF } }), HOY)
  assert.ok(r.ok)
  assert.equal(r.valor.archivo.nombre, 'rnt.pdf')
  assert.equal(r.valor.archivo.sha256, sha256Hex(PDF))
  assert.equal(r.valor.archivo.mime, 'application/pdf')
})

/* ------------------------------------------------------------ correo y código */
test('validarCorreo normaliza y rechaza lo que no es un correo', () => {
  const ok = validarCorreo('  Ana.Perez@Ejemplo.COM ')
  assert.ok(ok.ok)
  assert.equal(ok.valor, 'ana.perez@ejemplo.com')
  for (const malo of ['', 'ana', 'ana@', '@x.co', 'a b@x.co', 'a@b', 'a@b.c', 'a@x.co,b@x.co', 'a@x.co\nbcc:b@x.co', `${'a'.repeat(250)}@x.co`, null, 5]) {
    const r = validarCorreo(malo)
    assert.ok(!r.ok && r.error.codigo === 'correo-invalido', String(malo))
  }
})

test('validarCodigoOtp: 6 dígitos (con o sin espacios)', () => {
  const r = validarCodigoOtp('123 456')
  assert.ok(r.ok)
  assert.equal(r.valor, '123456')
  for (const malo of ['12345', '1234567', 'abcdef', '12345a', '', null]) assert.ok(!validarCodigoOtp(malo).ok, String(malo))
})

/* -------------------------------------------------------------------- ficha */
const ficha = (o: Record<string, unknown> = {}) => ({ nombre: 'Finca La Esperanza', tipo: 'Finca cafetera', municipio: 'chinchina', ...o })

test('ficha válida mínima y completa', () => {
  const m = validarFicha(ficha())
  assert.ok(m.ok)
  assert.deepEqual(m.valor, { nombre: 'Finca La Esperanza', tipo: 'Finca cafetera', municipio: 'chinchina', contacto: null, rnt: null, comercioClave: null })
  const c = validarFicha(ficha({ contacto: '+57 300 123 4567', rnt: '12345', comercioClave: 'manizales/mi-negocio' }))
  assert.ok(c.ok)
  assert.equal(c.valor.contacto, '+57 300 123 4567')
})

test('ficha inválida: nombre, tipo, municipio, contacto, rnt, clave', () => {
  const casos: Record<string, unknown>[] = [
    { nombre: '' }, { nombre: 'a' }, { nombre: 'x'.repeat(121) }, { nombre: 'a\u0000b' }, { nombre: 5 },
    { tipo: '' }, { tipo: 'x'.repeat(61) },
    { municipio: 'narnia' }, { municipio: '' }, { municipio: 'constructor' }, { municipio: 'Chinchiná' },
    { contacto: 'llámame' }, { contacto: '123' }, { contacto: '<script>' },
    { rnt: 'ab' }, { rnt: 'x'.repeat(31) }, { rnt: 'RNT; drop' },
    { comercioClave: 'SIN BARRA' }, { comercioClave: '../etc/passwd' },
  ]
  for (const c of casos) {
    const r = validarFicha(ficha(c) as never)
    assert.ok(!r.ok && r.error.codigo === 'invalido', JSON.stringify(c))
  }
})

/* ------------------------------------------------------------------ vínculo */
test('calcularVinculo: reclamar deja por-confirmar; confirmado solo se conserva si nada cambia', () => {
  const nueva = { comercioClave: 'manizales/x', nombre: 'X', municipio: 'manizales' }
  assert.equal(calcularVinculo(null, nueva), 'por-confirmar')
  assert.equal(calcularVinculo(null, { ...nueva, comercioClave: null }), 'sin-vincular')
  const prev = { vinculo: 'por-confirmar' as const, comercioClave: 'manizales/x', nombre: 'X', municipio: 'manizales' }
  assert.equal(calcularVinculo(prev, nueva), 'por-confirmar')
  assert.equal(calcularVinculo(prev, { ...nueva, comercioClave: 'manizales/y' }), 'por-confirmar')
  assert.equal(calcularVinculo(prev, { ...nueva, comercioClave: null }), 'sin-vincular')
  const conf = { ...prev, vinculo: 'confirmado' as const }
  assert.equal(calcularVinculo(conf, nueva), 'confirmado')
  assert.equal(calcularVinculo(conf, { ...nueva, nombre: 'Otro nombre' }), 'por-confirmar')
  assert.equal(calcularVinculo(conf, { ...nueva, comercioClave: 'manizales/y' }), 'bloqueado')
  assert.equal(calcularVinculo(conf, { ...nueva, comercioClave: null }), 'bloqueado')
})

/* ------------------------------------------------------------------ módulos */
test('validarModulos: dedup, orden canónico y rechazo de ids ajenos', () => {
  const r = validarModulos(['seguridad', 'origen', 'origen'])
  assert.ok(r.ok)
  assert.deepEqual(r.valor, ['origen', 'seguridad'])
  assert.ok(validarModulos([]).ok)
  for (const malo of [['otro'], 'origen', null, ['origen', 'sostenibilidad', 'seguridad', 'accesibilidad', 'origen'], [1]]) {
    assert.ok(!validarModulos(malo).ok, JSON.stringify(malo))
  }
})

/* --------------------------------------------------------------- directorio */
test('directorio: 99 comercios, claves únicas y con el formato del contrato', () => {
  assert.equal(DIRECTORIO.length, 99)
  assert.equal(new Set(DIRECTORIO.map((c) => c.clave)).size, 99)
  for (const c of DIRECTORIO) {
    assert.match(c.clave, /^[a-z0-9-]+\/[a-z0-9-]+$/)
    assert.ok(validarFicha(ficha({ comercioClave: c.clave }) as never).ok, c.clave)
  }
  assert.ok(comercioPorClave(DIRECTORIO[0]!.clave))
  assert.equal(comercioPorClave('no/existe'), undefined)
})

test('buscarEnDirectorio ignora tildes y mayúsculas, filtra por municipio y acota resultados', () => {
  const todos = buscarEnDirectorio('')
  assert.ok(todos.length > 0 && todos.length <= 50)
  const alguno = DIRECTORIO.find((c) => /[áéíóúñ]/i.test(c.negocio))
  if (alguno) {
    const plano = alguno.negocio.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
    assert.ok(buscarEnDirectorio(plano).some((c) => c.clave === alguno.clave))
  }
  const mun = DIRECTORIO[0]!.municipio
  assert.ok(buscarEnDirectorio('', mun).every((c) => c.municipio === mun))
  assert.deepEqual(buscarEnDirectorio('zzzz-no-existe-zzzz'), [])
})

/* ----------------------------------------------------------- sesión del modo local */
test('sesión local: firma válida, alterada y vencida', () => {
  const s = { usuarioId: 'u1', email: 'a@b.co' }
  const ahora = Date.parse('2026-12-10T12:00:00Z')
  const c = firmarSesionLocal(s, ahora)
  assert.deepEqual(leerSesionLocal(c, ahora + 1000), s)
  assert.equal(leerSesionLocal(c, ahora + 8 * 24 * 3600 * 1000), null) // venció
  const [payload, firma] = c.split('.') as [string, string]
  const otro = Buffer.from(JSON.stringify({ u: 'admin', e: 'a@b.co', x: 9_999_999_999 })).toString('base64url')
  assert.equal(leerSesionLocal(`${otro}.${firma}`, ahora), null) // payload cambiado
  assert.equal(leerSesionLocal(`${payload}.${firma.slice(0, -2)}xx`, ahora), null) // firma cambiada
  assert.equal(leerSesionLocal('basura', ahora), null)
  assert.equal(leerSesionLocal('', ahora), null)
  assert.equal(leerSesionLocal(undefined, ahora), null)
})
