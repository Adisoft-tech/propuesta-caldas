/* ============================================================================
 * proxy.ts — protege /prestador/* (TER-36)
 * ----------------------------------------------------------------------------
 * Next 16 renombró `middleware` a `proxy` (corre en Node.js). Solo actúa sobre
 * /prestador/:path*; el resto del sitio (/, /confianza, /api/*, /_next, imágenes…)
 * ni lo ve.
 *
 * Páginas públicas del portal (sin sesión): /prestador, /prestador/entrar,
 * /prestador/privacidad y /prestador/ayuda. Todo lo demás exige sesión y, si no
 * la hay, redirige a /prestador/entrar.
 *
 *  - modo 'supabase': refresca la sesión (patrón `updateSession` de @supabase/ssr:
 *                     getClaims() valida el JWT y reescribe las cookies si renovó el token).
 *  - modo 'local':    valida la firma de la cookie de desarrollo.
 *  - modo 'apagado':  no hace nada.
 *
 * Esto es una primera barrera de navegación, no la seguridad: los datos los
 * protege RLS en Supabase y cada método del repo exige la sesión por su cuenta.
 * ==========================================================================*/

import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { modoPortal } from '@/lib/prestador/modo'
import { COOKIE_SESION_LOCAL, leerSesionLocal } from '@/lib/prestador/sesion-local'

const PUBLICAS = new Set(['/prestador', '/prestador/entrar', '/prestador/privacidad', '/prestador/ayuda'])

const esPublica = (pathname: string) => PUBLICAS.has(pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname)

const aEntrar = (req: NextRequest) => NextResponse.redirect(new URL('/prestador/entrar', req.url))

export async function proxy(req: NextRequest) {
  const modo = modoPortal()
  if (modo === 'apagado') return NextResponse.next()

  const publica = esPublica(req.nextUrl.pathname)

  if (modo === 'local') {
    if (publica) return NextResponse.next()
    return leerSesionLocal(req.cookies.get(COOKIE_SESION_LOCAL)?.value) ? NextResponse.next() : aEntrar(req)
  }

  // modo 'supabase': mismo patrón que la guía oficial de @supabase/ssr para Next.js.
  let respuesta = NextResponse.next({ request: req })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(lista, cabeceras) {
        for (const { name, value } of lista) req.cookies.set(name, value)
        respuesta = NextResponse.next({ request: req })
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options)
        // Las respuestas con cookies de sesión no se deben cachear (CDN): lo pide la propia librería.
        for (const [k, v] of Object.entries(cabeceras)) respuesta.headers.set(k, v)
      },
    },
  })

  // Importante: nada entre createServerClient y getClaims(). Valida el JWT y renueva el token si hace falta.
  const { data } = await supabase.auth.getClaims()
  if (data?.claims || publica) return respuesta

  // Sin sesión: redirige, conservando las cookies que la librería haya escrito al renovar/limpiar.
  const redireccion = aEntrar(req)
  for (const c of respuesta.cookies.getAll()) redireccion.cookies.set(c)
  respuesta.headers.forEach((v, k) => {
    if (k.toLowerCase() === 'cache-control' || k.toLowerCase() === 'expires' || k.toLowerCase() === 'pragma') redireccion.headers.set(k, v)
  })
  return redireccion
}

export const config = {
  // Solo el portal. Todo lo demás (incluidos /_next, imágenes y /api) queda fuera.
  matcher: ['/prestador/:path*'],
}
