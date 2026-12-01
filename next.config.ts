import type { NextConfig } from 'next'

const dev = process.env.NODE_ENV !== 'production'

/* CSP en modo report-only (TER-29): el navegador reporta en consola lo que
 * bloquearía, sin romper nada. Orígenes externos que usa la app:
 *  - Google Maps embebido (iframe del itinerario).
 *  - Cloudflare Turnstile (script + iframe del desafío al enviar el correo).
 *  - Fotos de las fichas: <img> directas desde el catálogo y otros hosts https.
 * Las fuentes de Google se sirven desde el propio dominio (next/font).
 * Cuando la consola quede limpia en producción, pasar a `Content-Security-Policy`. */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' https://challenges.cloudflare.com${dev ? ' ws: wss:' : ''}`,
  'frame-src https://www.google.com https://maps.google.com https://challenges.cloudflare.com',
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy-Report-Only', value: csp },
  // frame-ancestors no se aplica en report-only: X-Frame-Options lo cubre mientras tanto.
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
]

const nextConfig: NextConfig = {
  // El índice de reactivación lee los CSV de data/reactivacion/ en runtime.
  outputFileTracingIncludes: {
    '/api/plan': ['./data/reactivacion/**'],
    '/reactivacion': ['./data/reactivacion/**'],
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
