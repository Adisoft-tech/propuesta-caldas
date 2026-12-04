import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/* ============================================================================
 * Accesibilidad técnica del demo (paquete de accesibilidad)
 * ----------------------------------------------------------------------------
 * axe-core revisa el DOM real en cada pantalla del flujo y FALLA con violaciones
 * serias o críticas (WCAG 2.0/2.1/2.2 A y AA). Las moderadas y menores se imprimen
 * en el log para que se vean, sin romper la integración continua.
 *
 * Además se prueba lo que axe no ve: idioma del documento, trampa de foco del
 * diálogo «Plan para llevar», anuncios en regiones aria-live y errores del
 * formulario de correo.
 *
 * Esto NO reemplaza el recorrido con lectores de pantalla reales (NVDA, VoiceOver,
 * TalkBack): ver docs/accesibilidad-lectores.md.
 * ==========================================================================*/

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function revisar(page: Page, pantalla: string) {
  await page.waitForTimeout(700) // que terminen los fundidos de entrada (axe mide el contraste con la opacidad real)
  const res = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze()
  const graves = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  const leves = res.violations.filter((v) => !(v.impact === 'serious' || v.impact === 'critical'))
  if (leves.length) {
    console.log(
      `[axe] ${pantalla}: ${leves.length} aviso(s) no graves → ` +
        leves.map((v) => `${v.id} (${v.impact}, ${v.nodes.length})`).join(', '),
    )
  }
  const resumen = graves.map(
    (v) =>
      `${v.id} [${v.impact}] ${v.help} (${v.nodes.length} elemento/s)\n   ` +
      v.nodes
        .slice(0, 6)
        .map((n) => {
          const d = n.any[0]?.data as { fgColor?: string; bgColor?: string; contrastRatio?: number; fontSize?: string } | undefined
          const extra = d?.fgColor ? `  [${d.fgColor} sobre ${d.bgColor}, ${d.contrastRatio}:1, ${d.fontSize}]` : ''
          return `${n.target.join(' ')}${extra}`
        })
        .join('\n   '),
  )
  expect(resumen, `Violaciones serias/críticas en «${pantalla}»`).toEqual([])
}

/** Panel de la pantalla actual (DemoExperience le pone data-paso). */
const panel = (page: Page) => page.locator('[data-paso]')

/** Pulsa con teclado (foco + Enter), como lo haría quien no usa ratón. */
async function activar(page: Page, boton: ReturnType<Page['locator']>) {
  await boton.focus()
  await page.keyboard.press('Enter')
}

/** Marca una casilla o botón de opción con la barra espaciadora. */
async function marcar(page: Page, campo: ReturnType<Page['locator']>) {
  await campo.focus()
  await page.keyboard.press('Space')
}

/** Primera opción del paso, marcada con teclado, y «Siguiente». */
async function primeraYSiguiente(page: Page) {
  await marcar(page, panel(page).locator('input[type=radio]').first())
  await activar(page, panel(page).getByRole('button', { name: /^Siguiente/ }))
}

/** Recorre el flujo hasta el plan, solo con teclado, revisando con axe cada pantalla. */
async function recorrer(page: Page, { conAxe, hastaPlan = true }: { conAxe: boolean; hastaPlan?: boolean }) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  if (conAxe) await revisar(page, 'portada')

  await activar(page, page.getByRole('button', { name: /Empezar viaje tranquilo/ }))

  // 1. Intereses: casillas
  await expect(page.getByRole('heading', { name: /¿Qué te gustaría hacer en tu viaje\?/ })).toBeVisible()
  if (conAxe) await revisar(page, 'pregunta 1 intereses')
  await marcar(page, page.getByLabel(/aguas termales/i))
  await marcar(page, page.getByLabel(/ver aves/i))
  await activar(page, panel(page).getByRole('button', { name: /^Continuar/ }))

  // 2. Días
  await expect(page.getByRole('heading', { name: /¿Cuántos días vas a viajar\?/ })).toBeVisible()
  if (conAxe) await revisar(page, 'pregunta 2 días')
  await marcar(page, page.getByLabel('3 días'))
  await activar(page, panel(page).getByRole('button', { name: /^Siguiente/ }))

  // 3. Viaje tranquilo: 5 partes
  await expect(page.getByRole('heading', { name: /¿Cuántas actividades quieres hacer al día\?/ })).toBeVisible()
  if (conAxe) await revisar(page, 'pregunta 3 viaje tranquilo')
  for (let i = 0; i < 5; i++) await primeraYSiguiente(page)

  // 4 a 6. Dormir, comida, transporte
  for (const t of [/¿Dónde prefieres dormir\?/, /¿Qué te gustaría comer\?/, /¿Cómo te vas a mover\?/]) {
    await expect(page.getByRole('heading', { name: t })).toBeVisible()
    if (conAxe) await revisar(page, String(t))
    await primeraYSiguiente(page)
  }

  // 7. Pueblos
  await expect(page.getByRole('heading', { name: /¿Qué pueblos quieres visitar\?/ })).toBeVisible()
  if (conAxe) await revisar(page, 'pregunta 7 pueblos')
  await marcar(page, panel(page).getByRole('checkbox').first())
  await activar(page, panel(page).getByRole('button', { name: /Armar mi plan/ }))

  // Espera y plan listo
  if (conAxe) await revisar(page, 'armando el plan')
  await expect(page.getByRole('button', { name: /Ver mi plan/ })).toBeVisible({ timeout: 90_000 })
  if (!hastaPlan) return
  await activar(page, page.getByRole('button', { name: /Ver mi plan/ }))
  await expect(page.getByRole('heading', { level: 1, name: /^\d+ días? en / })).toBeVisible()
}

test.describe('axe-core: sin violaciones serias ni críticas', () => {
  test('portada, las 7 preguntas, la espera y el plan', async ({ page }) => {
    await recorrer(page, { conAxe: true })
    await revisar(page, 'plan')
  })

  test('el plan por día y sus pantallas: aviso, guardar, editar, negocios y mapa', async ({ page }) => {
    await recorrer(page, { conAxe: false })
    await activar(page, page.getByRole('button', { name: /Siguiente ›/ }))
    await revisar(page, 'plan, día 2')

    await page.getByRole('button', { name: /¿Qué significa y qué hago\?/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await revisar(page, 'aviso del volcán')
    await page.keyboard.press('Escape')

    await page.getByRole('button', { name: /^Guardar mi plan/ }).click()
    await expect(page.getByRole('heading', { name: /Tu viaje por Caldas está listo/ })).toBeVisible()
    await revisar(page, 'guardar mi plan')
    await page.getByRole('button', { name: /Prefiero cambiar algo/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: /Cambiar mi plan/ })).toBeVisible()
    await revisar(page, 'cambiar mi plan')
    await page.getByRole('button', { name: /Guardar cambios/ }).click()

    const apoya = page.getByRole('button', { name: /Ver (los \d+|el) negocios?/ })
    if (await apoya.count()) {
      await apoya.first().click()
      await expect(page.getByRole('heading', { level: 1, name: /Tu viaje ayuda a Caldas/ })).toBeVisible()
      await revisar(page, 'negocios afectados')
      await page.getByRole('button', { name: /Volver a mi plan/ }).click()
    }
    await page.getByRole('button', { name: /Ver el mapa/ }).click()
    await expect(page.getByRole('radio', { name: /Día 1/ })).toBeVisible({ timeout: 30_000 })
    await revisar(page, 'mapa del recorrido')
  })

  test('el plan en inglés', async ({ page }) => {
    await recorrer(page, { conAxe: false })
    await page.getByRole('button', { name: /^EN, English$/ }).click()
    await expect(page.getByRole('button', { name: /See my plan/ })).toBeVisible({ timeout: 90_000 })
    await page.getByRole('button', { name: /See my plan/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: /^\d+ days? in / })).toBeVisible()
    await revisar(page, 'plan (EN)')
  })

  test('el diálogo «Plan para llevar» abierto', async ({ page }) => {
    await recorrer(page, { conAxe: false })
    await page.getByRole('button', { name: /^Imprimir$/ }).click()
    await expect(page.getByRole('dialog', { name: 'Tu plan para llevar' })).toBeVisible()
    await revisar(page, 'plan para llevar')
  })

  test('las páginas públicas', async ({ page }) => {
    for (const ruta of ['/privacidad', '/prestador', '/confianza', '/verificar/DEMO-FINCA', '/reactivacion', '/creditos']) {
      await page.goto(ruta)
      await revisar(page, ruta)
    }
  })
})

test.describe('idioma del documento (WCAG 3.1.1 / 3.1.2)', () => {
  test('<html lang> sigue al selector ES/EN', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await page.getByRole('button', { name: /^EN, English$/ }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.getByRole('button', { name: /^ES, Español$/ }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  })

  test('los botones de idioma tienen nombre, lang propio y 44 px', async ({ page }) => {
    await page.goto('/')
    for (const [nombre, lang] of [['ES, Español', 'es'], ['EN, English', 'en']] as const) {
      const b = page.getByRole('button', { name: nombre, exact: true })
      await expect(b).toHaveAttribute('lang', lang)
      const caja = (await b.boundingBox())!
      expect(caja.width).toBeGreaterThanOrEqual(44)
      expect(caja.height).toBeGreaterThanOrEqual(44)
    }
  })
})

test.describe('«Plan para llevar»: diálogo modal', () => {
  test('atrapa el foco, deja inerte el fondo, cierra con Esc y devuelve el foco', async ({ page }) => {
    await recorrer(page, { conAxe: false })
    const abrir = page.getByRole('button', { name: /^Imprimir$/ })
    await abrir.focus()
    await page.keyboard.press('Enter')

    const dialogo = page.getByRole('dialog', { name: 'Tu plan para llevar' })
    await expect(dialogo).toBeVisible()
    // Es un <dialog> nativo en modo modal: el navegador deja inerte el resto de la página.
    expect(await dialogo.evaluate((d) => (d as HTMLDialogElement).matches(':modal'))).toBe(true)
    await expect(page.getByRole('button', { name: 'Cerrar el plan para llevar' })).toBeFocused()

    // Tab muchas veces: el foco nunca sale del diálogo (ni a la página de atrás).
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      const dentro = await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'))
      expect(dentro, `Tab ${i + 1}`).toBe(true)
    }
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Shift+Tab')
      const dentro = await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'))
      expect(dentro, `Shift+Tab ${i + 1}`).toBe(true)
    }

    await page.keyboard.press('Escape')
    await expect(dialogo).toBeHidden()
    await expect(abrir).toBeFocused()
  })
})

test.describe('anuncios a lectores de pantalla', () => {
  test('al terminar de cargar se anuncia «Plan listo: N días, M municipios»; la espera no lee texto rotativo', async ({ page }) => {
    // Se retrasa la respuesta del plan para observar el estado de carga.
    await page.route('**/api/plan', async (route) => {
      await new Promise((r) => setTimeout(r, 2500))
      await route.continue()
    })
    await recorrer(page, { conAxe: false, hastaPlan: false })

    await expect(page.locator('[role="status"]', { hasText: /^Plan listo: \d+ días?, \d+ municipios?$/ })).toBeAttached({ timeout: 60_000 })
    // Ninguna región viva contiene el consejo de la espera, y no hay texto que cambie solo.
    const regiones = page.locator('[aria-live], [role="status"], [role="alert"]')
    const textos = await regiones.allTextContents()
    expect(textos.join(' | ')).not.toMatch(/consejo/i)
  })

  test('la espera tiene un título fijo, un solo consejo y un botón «Ver mi plan» cuando termina', async ({ page }) => {
    await page.route('**/api/plan', async (route) => {
      await new Promise((r) => setTimeout(r, 4000))
      await route.continue()
    })
    const flujo = recorrer(page, { conAxe: false, hastaPlan: false })
    await expect(page.getByRole('heading', { level: 1, name: 'Estamos armando tu plan' })).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText(/Mientras tanto, un consejo/)).toHaveCount(1)
    await flujo
    await expect(page.getByRole('heading', { level: 1, name: 'Tu plan está listo' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Ver mi plan/ })).toBeFocused()
  })
})

test.describe('formulario de correo', () => {
  test('campo de correo: autocomplete, aria-invalid y error asociado con role=alert', async ({ page }) => {
    await recorrer(page, { conAxe: false })
    await page.getByRole('button', { name: /^Guardar mi plan/ }).click()
    const correo = page.getByLabel(/Tu correo/i)
    await correo.scrollIntoViewIfNeeded()
    await expect(correo).toHaveAttribute('autocomplete', 'email')
    await expect(correo).toHaveAttribute('type', 'email')
    await correo.fill('esto-no-es-un-correo')
    await correo.blur()

    await expect(correo).toHaveAttribute('aria-invalid', 'true')
    const idError = (await correo.getAttribute('aria-describedby'))!.split(/\s+/).find((i) => i.includes('error'))!
    const error = page.locator(`#${idError}`)
    await expect(error).toHaveAttribute('role', 'alert')
    await expect(error).toBeVisible()

    // El error no se pinta con rose-500 (3,67:1): el color es oscuro y el texto de 15 px o más.
    const { color, tam } = await error.evaluate((e) => {
      const cs = getComputedStyle(e)
      return { color: cs.color, tam: parseFloat(cs.fontSize) }
    })
    expect(color).not.toBe('rgb(244, 63, 94)')
    expect(tam).toBeGreaterThanOrEqual(14)

    await expect(page.getByLabel(/nombre/i).first()).toHaveAttribute('autocomplete', 'name')
  })
})

test.describe('teclado', () => {
  test('el flujo completo se hace solo con teclado y el foco siempre se ve', async ({ page }) => {
    await recorrer(page, { conAxe: false })

    // En el resultado: recorrer con Tab y comprobar que cada elemento enfocado muestra un indicador.
    await page.locator('body').click({ position: { x: 1, y: 1 } })
    const sinIndicador: string[] = []
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      const r = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null
        if (!e || e === document.body || e.tagName === 'NEXTJS-PORTAL') return null // el aviso de desarrollo de Next no es de la app
        const cs = getComputedStyle(e)
        const visible = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0
        const sombra = cs.boxShadow !== 'none'
        return { visible: visible || sombra, nombre: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40) }
      })
      if (r && !r.visible) sinIndicador.push(r.nombre)
    }
    expect(sinIndicador, 'Elementos que reciben foco sin indicador visible').toEqual([])
  })
})
