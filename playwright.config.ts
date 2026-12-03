import { defineConfig } from '@playwright/test'

/* Pruebas de accesibilidad del demo (axe-core + comportamiento de teclado y lector).
 *
 *   CI / limpio:   npx playwright install chromium && npm run test:a11y
 *   En el Mac:     BASE_URL=http://localhost:3000 PW_CHANNEL=chrome npm run test:a11y
 *                  (usa el servidor de desarrollo ya abierto y el Chrome instalado)
 *
 * Sin BASE_URL, Playwright compila y levanta `next start` en el puerto 3100. */
const puerto = process.env.PORT ?? '3100'
const baseURL = process.env.BASE_URL ?? `http://localhost:${puerto}`

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    channel: process.env.PW_CHANNEL || undefined,
    locale: 'es-CO',
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce', // sin animaciones: las pruebas no dependen de los tiempos de Framer Motion
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run start -- -p ${puerto}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
      },
})
