/* Pruebas del contacto humano configurable (TER-55): sin canal definido, no hay botón.
 * Correr: node --test lib/soporte.test.ts */
import test from 'node:test'
import assert from 'node:assert/strict'

/** Carga lib/soporte.ts con unas variables de entorno concretas (la consulta evita la caché de módulos). */
async function cargar(env: Record<string, string | undefined>, id: string) {
  const claves = ['NEXT_PUBLIC_SOPORTE_WHATSAPP', 'NEXT_PUBLIC_SOPORTE_TELEFONO', 'NEXT_PUBLIC_SOPORTE_HORARIO']
  const antes = Object.fromEntries(claves.map((k) => [k, process.env[k]]))
  for (const k of claves) {
    if (env[k] === undefined) delete process.env[k]
    else process.env[k] = env[k]
  }
  try {
    return await import(`./soporte.ts?${id}`)
  } finally {
    for (const k of claves) {
      if (antes[k] === undefined) delete process.env[k]
      else process.env[k] = antes[k]
    }
  }
}

test('sin variables: no hay soporte y no hay enlaces', async () => {
  const m = await cargar({}, 'vacio')
  assert.equal(m.haySoporte, false)
  assert.equal(m.SOPORTE.whatsapp, null)
  assert.equal(m.SOPORTE.horario, null)
  assert.equal(m.enlaceWhatsAppSoporte('hola'), null)
  assert.equal(m.enlaceTelefonoSoporte(), null)
})

test('con WhatsApp: hay soporte, el enlace lleva el texto codificado y no hay datos personales', async () => {
  const m = await cargar({ NEXT_PUBLIC_SOPORTE_WHATSAPP: '+57 300 123 4567', NEXT_PUBLIC_SOPORTE_HORARIO: ' Lunes a viernes, 8 a 5 ' }, 'wa')
  assert.equal(m.haySoporte, true)
  assert.equal(m.SOPORTE.whatsapp, '573001234567')
  assert.equal(m.SOPORTE.horario, 'Lunes a viernes, 8 a 5')
  assert.equal(m.enlaceWhatsAppSoporte('Hola, necesito ayuda'), 'https://wa.me/573001234567?text=Hola%2C%20necesito%20ayuda')
})

test('solo teléfono también cuenta como canal', async () => {
  const m = await cargar({ NEXT_PUBLIC_SOPORTE_TELEFONO: '576011234567' }, 'tel')
  assert.equal(m.haySoporte, true)
  assert.equal(m.enlaceTelefonoSoporte(), 'tel:+576011234567')
  assert.equal(m.enlaceWhatsAppSoporte('x'), null)
})

test('un número inválido (muy corto o con letras) se ignora: no se muestra el botón', async () => {
  for (const [i, v] of ['12345', 'abc', '57300', '1'.repeat(16)].entries()) {
    const m = await cargar({ NEXT_PUBLIC_SOPORTE_WHATSAPP: v }, `malo${i}`)
    assert.equal(m.haySoporte, false, v)
  }
})

test('el horario se acota a 120 caracteres', async () => {
  const m = await cargar({ NEXT_PUBLIC_SOPORTE_WHATSAPP: '573001234567', NEXT_PUBLIC_SOPORTE_HORARIO: 'x'.repeat(300) }, 'largo')
  assert.equal(m.SOPORTE.horario.length, 120)
})
