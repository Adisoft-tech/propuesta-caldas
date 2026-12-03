/* Pruebas del mensaje corto de WhatsApp (TER-55).
 * Correr: node --test lib/mensaje.test.ts */
import test from 'node:test'
import assert from 'node:assert/strict'
import { LIMITE_MENSAJE, alertaMasGrave, limpiarTexto, mensajeWhatsApp } from './mensaje.ts'

const URL_PLAN = 'https://propuesta-caldas-rho.vercel.app/p/Ab3dE9xYz12_'
const item = (title: string) => ({ title }) as never
const dia = (municipio: string, titulos: string[] = ['Finca La Gaviota'], alertas: never[] = []) =>
  ({ municipio, items: titulos.map(item), alertas }) as never
const alerta = (nivel: 'verde' | 'amarilla' | 'naranja' | 'roja', extra: object = {}) =>
  ({ tipo: 'volcan', nivel, titulo: 't', texto: 't', fuente: 'SGC', url: 'u', fecha: '3 de noviembre de 2026', enVivo: true, ...extra }) as never

// Letras, números y puntuación común (se excluye la URL, que tiene sus propios símbolos).
const SIN_RAROS = /^[\p{L}\p{N} .,:;()/'"\-+&@#%?¿\n]*$/u
const sinUrl = (m: string) => m.replace(URL_PLAN, '')

test('empieza con saludo y título, y trae el enlace al final', () => {
  const m = mensajeWhatsApp({ dias: [dia('Chinchiná'), dia('Manizales'), dia('Neira')], lang: 'es', url: URL_PLAN })
  assert.match(m.split('\n')[0]!, /^Hola, este es mi plan de viaje por Caldas \(3 días\):$/)
  assert.ok(m.endsWith(URL_PLAN))
  assert.match(m, /Día 1: Chinchiná\. Día 2: Manizales\. Día 3: Neira\./)
})

test('nunca pasa de 600 caracteres, ni con 12 días de nombres largos y un aviso', () => {
  const largos = Array.from({ length: 12 }, (_, i) => dia(`Municipio con un nombre larguísimo número ${i + 1}`, ['Un lugar con título muy largo '.repeat(3)], [alerta('roja')] as never))
  for (const url of [URL_PLAN, null]) {
    for (const lang of ['es', 'en'] as const) {
      const m = mensajeWhatsApp({ dias: largos, lang, url, marca: 'Ruta Confiable' })
      assert.ok(m.length <= LIMITE_MENSAJE, `${lang} url=${!!url}: ${m.length} caracteres`)
      if (url) assert.ok(m.endsWith(URL_PLAN), 'el enlace se conserva completo')
    }
  }
})

test('sin símbolos raros: se limpian emojis, viñetas, flechas, comillas rizadas y la exclamación', () => {
  const m = mensajeWhatsApp({
    dias: [dia('Manizales ☕', ['Café ☕ «Origen» → "Los Alpes"!! • listo'])],
    lang: 'es', url: null,
  })
  assert.match(sinUrl(m), SIN_RAROS)
  assert.ok(!m.includes('!') && !m.includes('☕') && !m.includes('→') && !m.includes('•'))
})

test('limpiarTexto deja la puntuación común y quita lo demás', () => {
  assert.equal(limpiarTexto('Hola  ¿qué tal?  (bien) – ok; 100%'), 'Hola ¿qué tal? (bien) ok; 100%')
  assert.equal(limpiarTexto('“Comillas” y ‘simples’'), '"Comillas" y \'simples\'')
})

test('incluye UNA línea de seguridad con la fuente, con la alerta más grave', () => {
  const m = mensajeWhatsApp({ dias: [dia('Manizales', [], [alerta('amarilla')] as never), dia('Villamaría', [], [alerta('naranja')] as never)], lang: 'es', url: URL_PLAN })
  const avisos = m.split('\n').filter((l) => l.startsWith('Aviso de seguridad'))
  assert.equal(avisos.length, 1)
  assert.match(avisos[0]!, /alerta naranja del volcán Nevado del Ruiz, según el Servicio Geológico Colombiano \(3 de noviembre de 2026\)\./)
  assert.equal(alertaMasGrave([dia('x')])?.nivel, undefined)
})

test('si la lectura no está al día, el aviso lo dice', () => {
  const m = mensajeWhatsApp({ dias: [dia('Manizales', [], [alerta('amarilla', { enVivo: false })] as never)], lang: 'es', url: URL_PLAN })
  assert.match(m, /Puede no estar al día\./)
})

test('sin aviso de seguridad cuando el plan no toca el volcán', () => {
  const m = mensajeWhatsApp({ dias: [dia('Aguadas')], lang: 'es', url: URL_PLAN })
  assert.ok(!m.includes('Aviso de seguridad'))
})

test('modo acompañante: saludo a quien viaja, sin pedir su correo', () => {
  const con = mensajeWhatsApp({ dias: [dia('Neira')], lang: 'es', url: URL_PLAN, acompanante: true, nombreViajero: 'Doña Rosa' })
  assert.match(con.split('\n')[0]!, /^Hola Doña Rosa, te armé este plan de viaje por Caldas \(1 día\):$/)
  const sin = mensajeWhatsApp({ dias: [dia('Neira')], lang: 'es', url: URL_PLAN, acompanante: true })
  assert.match(sin.split('\n')[0]!, /^Hola, te armé este plan/)
})

test('el nombre del viajero se limpia y se acota', () => {
  const m = mensajeWhatsApp({ dias: [dia('Neira')], lang: 'es', url: URL_PLAN, acompanante: true, nombreViajero: 'Ana 😀 ' + 'x'.repeat(100) })
  assert.ok(m.split('\n')[0]!.length < 120)
  assert.match(sinUrl(m), SIN_RAROS)
})

test('sin enlace: avisa que falta y agrega lugares', () => {
  const m = mensajeWhatsApp({ dias: [dia('Chinchiná', ['Finca La Gaviota']), dia('Manizales', ['Hacienda Venecia'])], lang: 'es', url: null })
  assert.match(m, /Lugares: Finca La Gaviota; Hacienda Venecia\./)
  assert.ok(!m.includes('http'))
})

test('en inglés', () => {
  const m = mensajeWhatsApp({ dias: [dia('Chinchiná', [], [alerta('amarilla')] as never)], lang: 'en', url: URL_PLAN })
  assert.match(m.split('\n')[0]!, /^Hi, this is my travel plan for Caldas \(1 day\):$/)
  assert.match(m, /Safety notice: yellow alert/)
  assert.match(m, /See the full plan here:/)
})
