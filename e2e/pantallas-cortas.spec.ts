import { test, expect, type Page } from '@playwright/test'

/* ============================================================================
 * Pantallas cortas, texto grande y zoom (WCAG 1.4.4 cambio de tamaño y 1.4.10 reflujo)
 * ----------------------------------------------------------------------------
 * Recorre el flujo con «Texto grande» activo y comprueba, en cada paso:
 *   - sin scroll horizontal;
 *   - un solo scroll vertical (el de la página; nada de scroll anidado);
 *   - cabecera de 56 px o menos en móvil;
 *   - al menos 60 % de la pantalla es contenido propio (sin contar cabecera ni barras fijas);
 *   - ningún texto cortado con puntos suspensivos.
 * Y que el flujo entero se puede completar con clics reales (Playwright falla si un control
 * queda tapado o fuera de alcance) a 640×360 (zoom de 200 % en 1280×720) y 320×180 (zoom de 400 %).
 * ==========================================================================*/

// Si un control queda tapado o fuera de alcance, falla en 15 s en vez de quedarse esperando.
test.use({ actionTimeout: 15_000 })

const MOVILES: [number, number][] = [[320, 568], [360, 640], [375, 667], [412, 915], [768, 1024]]

async function medir(page: Page, paso: string) {
  await page.evaluate(() => document.querySelector('.cen-root')?.scrollTo(0, 0))
  const m = await page.evaluate(() => {
    const vw = innerWidth
    const vh = innerHeight
    const soloLector = (el: Element) => !!el.closest('.sr-only')
    const visibles = [...document.querySelectorAll('body *')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && !soloLector(el)
    })
    const raiz = document.querySelector('.cen-root')
    const scrolls = visibles.filter((el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1)
    const fijos = visibles
      .filter((el) => ['fixed', 'sticky'].includes(getComputedStyle(el).position))
      .map((el) => { const r = el.getBoundingClientRect(); return Math.min(r.bottom, vh) - Math.max(r.top, 0) })
      .filter((h) => h > 0)
    const cabecera = document.querySelector('header')?.getBoundingClientRect()
    const cortados = visibles.filter((el) => getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1)
    return {
      vw,
      vh,
      ancho: Math.max(document.documentElement.scrollWidth, raiz?.scrollWidth ?? 0),
      scrolls: scrolls.map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`),
      fijos: fijos.reduce((a, h) => a + h, 0),
      cabecera: Math.round(cabecera?.bottom ?? 0),
      cortados: cortados.map((el) => (el.textContent ?? '').trim().slice(0, 30)),
    }
  })
  const donde = `${m.vw}×${m.vh} · ${paso}`
  expect(m.ancho, `scroll horizontal en ${donde}`).toBeLessThanOrEqual(m.vw)
  expect(m.scrolls.length, `scroll anidado en ${donde}: ${m.scrolls.join(' | ')}`).toBeLessThanOrEqual(1)
  expect(m.cortados, `texto cortado en ${donde}`).toEqual([])
  if (m.vw < 640) expect(m.cabecera, `cabecera alta en ${donde}`).toBeLessThanOrEqual(56)
  const propio = (m.vh - m.cabecera - m.fijos) / m.vh
  expect(propio, `contenido propio de ${Math.round(propio * 100)} % en ${donde}`).toBeGreaterThanOrEqual(0.6)
}

/** Marca una opción con un clic real en su etiqueta (si algo la tapa, falla). */
const elegir = (page: Page, campo: ReturnType<Page['locator']>) => campo.click()

async function recorrer(page: Page, alPaso: (nombre: string) => Promise<void>) {
  await page.goto('/')
  await page.getByRole('button', { name: /Texto grande/ }).first().click()
  await alPaso('portada')
  await page.getByRole('button', { name: /Empezar viaje/ }).click()
  const panel = page.locator('[data-paso]')

  await elegir(page, page.locator('label', { hasText: 'Relajémonos en aguas termales' }))
  await alPaso('intereses')
  await panel.getByRole('button', { name: /^Continuar/ }).click()

  await elegir(page, panel.locator('label', { hasText: /^3 días$/ }))
  await alPaso('días')
  await panel.getByRole('button', { name: /^Siguiente/ }).click()

  await elegir(page, panel.locator('label', { hasText: /adultos mayores/i }))
  await alPaso('compañía')
  await panel.getByRole('button', { name: /^Siguiente/ }).click()

  for (let i = 1; i <= 5; i++) {
    await alPaso(`silver ${i} de 5`)
    await elegir(page, panel.locator('label:has(input[type=radio])').first())
    await panel.getByRole('button', { name: /^Siguiente/ }).click()
  }
  for (const nombre of ['alojamiento', 'sabores', 'transporte']) {
    await alPaso(nombre)
    await elegir(page, panel.locator('label:has(input[type=radio])').first())
    await panel.getByRole('button', { name: /^Siguiente/ }).click()
  }

  await alPaso('municipios')
  const primero = panel.locator('label:has(input[type=checkbox])').first()
  await expect(primero).toBeVisible()
  // Los nombres de municipios se ven completos: ningún nombre es más ancho que su casilla de texto.
  const recortados = await panel.locator('label:has(input[type=checkbox]) > span').evaluateAll((els) =>
    els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
  )
  expect(recortados, 'nombres de municipio recortados').toEqual([])
  await elegir(page, primero)
  await panel.getByRole('button', { name: /Armar mi plan/ }).click()

  await alPaso('espera')
  await page.getByRole('button', { name: /Ver mi plan/ }).click({ timeout: 90_000 })
  await expect(page.getByRole('heading', { level: 1, name: /^\d+ días? en / })).toBeVisible()
  await alPaso('plan')
}

test.describe('móviles y tableta, con texto grande', () => {
  for (const [w, h] of MOVILES) {
    test(`${w}×${h}: sin scroll horizontal ni anidado, cabecera compacta, contenido propio ≥ 60 %`, async ({ page }) => {
      test.setTimeout(240_000)
      await page.setViewportSize({ width: w, height: h })
      await recorrer(page, (paso) => medir(page, paso))
    })
  }
})

test.describe('zoom del navegador', () => {
  test('200 % en 1280×720 (640×360): se completa todo el flujo, hasta el plan y guardarlo', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 640, height: 360 })
    await recorrer(page, (paso) => medir(page, paso))
    await page.getByRole('button', { name: /^Guardar mi plan/ }).click()
    await expect(page.getByRole('heading', { name: /Tu viaje por Caldas está listo/ })).toBeVisible()
    await medir(page, 'guardar')
    await expect(page.getByRole('textbox', { name: /correo/i }).first()).toBeVisible()
  })

  test('400 % en 1280×720 (320×180): sin scroll horizontal y con todos los pasos al alcance', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 320, height: 180 })
    // A 180 px de alto solo se exige reflujo: sin scroll horizontal ni anidado y controles alcanzables con clic real.
    await recorrer(page, async (paso) => {
      const m = await page.evaluate(() => ({
        vw: innerWidth,
        ancho: Math.max(document.documentElement.scrollWidth, document.querySelector('.cen-root')?.scrollWidth ?? 0),
      }))
      expect(m.ancho, `scroll horizontal a 400 % en «${paso}»`).toBeLessThanOrEqual(m.vw)
    })
  })
})
