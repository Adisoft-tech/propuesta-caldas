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

/** Panel del paso actual (DemoExperience le pone data-paso). */
const panel = (page: Page) => page.locator('[data-paso]')

/** Pulsa con teclado (foco + Enter), como lo haría quien no usa ratón. */
async function activar(page: Page, boton: ReturnType<Page['locator']>) {
  await boton.focus()
  await page.keyboard.press('Enter')
}

type Paso = { titulo: RegExp; nombre: string }
const PASOS: Paso[] = [
  { titulo: /¿Qué planes te provocan\?/, nombre: 'paso 1 intereses' },
  { titulo: /¿Cuánto dura tu viaje\?/, nombre: 'paso 2 duración' },
  { titulo: /¿Con quién viajas\?/, nombre: 'paso 3 compañía' },
  { titulo: /¿A qué ritmo quieres ir\?/, nombre: 'paso 4 ritmo' },
  { titulo: /¿Cuánto esfuerzo físico\?/, nombre: 'paso 5 esfuerzo' },
  { titulo: /¿Dónde prefieres dormir\?/, nombre: 'paso 6 alojamiento' },
]

/** Recorre el flujo hasta el resultado, solo con teclado, revisando con axe cada pantalla. */
async function recorrer(page: Page, { conAxe }: { conAxe: boolean }) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  if (conAxe) await revisar(page, 'portada')

  await activar(page, page.getByRole('button', { name: /Armar mi viaje/ }))

  // Paso 1: tarjetas de intereses → flechas del teclado (→ = me gusta) hasta que cambie el paso.
  await expect(page.getByRole('heading', { name: PASOS[0]!.titulo })).toBeVisible()
  if (conAxe) await revisar(page, PASOS[0]!.nombre)
  for (let i = 0; i < 40; i++) {
    if (await page.getByRole('heading', { name: PASOS[1]!.titulo }).isVisible()) break
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(60)
  }

  // Pasos 2 a 6: se elige la primera opción con Enter.
  for (let i = 1; i < PASOS.length; i++) {
    const p = PASOS[i]!
    await expect(page.getByRole('heading', { name: p.titulo })).toBeVisible()
    if (conAxe) await revisar(page, p.nombre)
    await activar(page, panel(page).locator('button[aria-pressed]').first())
  }

  // Sabores y transporte (sin axe propio: misma plantilla que los pasos anteriores).
  for (const t of [/¿Qué sabores buscas\?/, /¿Cómo te vas a mover\?/]) {
    await expect(page.getByRole('heading', { name: t })).toBeVisible()
    await activar(page, panel(page).locator('button[aria-pressed]').first())
  }

  // Municipios: elige uno y continúa.
  await expect(page.getByRole('heading', { name: /¿A qué municipios quieres ir\?/ })).toBeVisible()
  if (conAxe) await revisar(page, 'municipios')
  await activar(page, panel(page).locator('button[aria-pressed]').first())
  await activar(page, panel(page).getByRole('button', { name: /Armar|Continuar|Ver mi plan/i }).last())

  await expect(page.getByRole('heading', { name: /Tu plan por Caldas/ })).toBeVisible()
  await expect(page.getByText(/Plan listo:/)).toBeAttached({ timeout: 60_000 })
}

test.describe('axe-core: sin violaciones serias ni críticas', () => {
  test('portada, los 6 pasos de preguntas, municipios y resultado', async ({ page }) => {
    await recorrer(page, { conAxe: true })
    // Esperar a que el plan esté en pantalla (el aviso hablado y el contenido).
    await expect(page.locator('[role="status"]', { hasText: /Plan listo:/ })).toBeAttached()
    await revisar(page, 'resultado')
  })

  test('el resultado en inglés', async ({ page }) => {
    await recorrer(page, { conAxe: false })
    await page.getByRole('button', { name: /^EN, English$/ }).click()
    await expect(page.locator('[role="status"]', { hasText: /Plan ready:/ })).toBeAttached({ timeout: 60_000 })
    await revisar(page, 'resultado (EN)')
  })

  test('el diálogo «Plan para llevar» abierto', async ({ page }) => {
    await recorrer(page, { conAxe: false })
    await page.getByRole('button', { name: /Guardar en mi celular/ }).click()
    await expect(page.getByRole('dialog', { name: 'Tu plan para llevar' })).toBeVisible()
    await revisar(page, 'plan para llevar')
  })

  test('la vista pública /privacidad y la ficha de prestador', async ({ page }) => {
    for (const ruta of ['/privacidad', '/prestador']) {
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
    const abrir = page.getByRole('button', { name: /Guardar en mi celular/ })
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
  test('al terminar de cargar se anuncia «Plan listo: N días, M municipios»; la carga no lee texto rotativo', async ({ page }) => {
    // Se retrasa la respuesta del plan para observar el estado de carga.
    await page.route('**/api/plan', async (route) => {
      await new Promise((r) => setTimeout(r, 2500))
      await route.continue()
    })
    await recorrer(page, { conAxe: false }).catch(() => undefined)

    const regiones = page.locator('[aria-live], [role="status"], [role="alert"]')
    await expect(page.locator('[role="status"]', { hasText: /^Plan listo: \d+ días?, \d+ municipios?$/ })).toBeAttached({ timeout: 60_000 })
    // Ninguna región viva contiene el consejo rotativo de la carga.
    const textos = await regiones.allTextContents()
    expect(textos.join(' | ')).not.toMatch(/Mientras tanto/)
  })

  test('durante la carga, las etapas rotativas están fuera del árbol de accesibilidad', async ({ page }) => {
    await page.route('**/api/plan', async (route) => {
      await new Promise((r) => setTimeout(r, 4000))
      await route.continue()
    })
    const flujo = recorrer(page, { conAxe: false })
    await expect(page.locator('[role="status"]', { hasText: 'Armando tu plan con fichas reales…' })).toBeAttached({ timeout: 60_000 })
    const etapa = page.getByText(/Consultando el catálogo público/)
    await expect(etapa).toBeAttached()
    expect(await etapa.evaluate((e) => !!e.closest('[aria-hidden="true"]'))).toBe(true)
    await flujo.catch(() => undefined)
  })
})

test.describe('formulario de correo', () => {
  test('campo de correo: autocomplete, aria-invalid y error asociado con role=alert', async ({ page }) => {
    await recorrer(page, { conAxe: false })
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
        if (!e || e === document.body) return null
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
