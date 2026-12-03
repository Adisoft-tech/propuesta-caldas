/* ============================================================================
 * GET /api/prestador/documentos/[id] — los bytes de un documento PROPIO (TER-36)
 * ----------------------------------------------------------------------------
 * Solo el dueño puede leerlo. Si el documento no existe o es de otro prestador
 * responde el mismo 404 genérico (no revela si existe). El tipo de contenido es
 * el real, validado por bytes al subirlo; `nosniff` impide que el navegador
 * lo reinterprete, y nunca se cachea.
 * ==========================================================================*/

import { NextResponse } from 'next/server'
import { getRepo, modoPortal } from '@/lib/prestador'
import { estadoHttp } from '@/lib/prestador/http'
import { MENSAJE_APAGADO } from '@/lib/prestador/mensajes'
import { TIPOS_PERMITIDOS } from '@/lib/prestador/repo'
import { fallo } from '@/lib/prestador/tipos'
import { sanearNombreArchivo } from '@/lib/prestador/validar'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SIN_CACHE = { 'Cache-Control': 'private, no-store' }

const errorJson = (codigo: Parameters<typeof estadoHttp>[0], mensaje: string) =>
  NextResponse.json(fallo(codigo, mensaje), { status: estadoHttp(codigo), headers: SIN_CACHE })

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (modoPortal() === 'apagado') return errorJson('apagado', MENSAJE_APAGADO)

  const { id } = await params
  const repo = await getRepo()
  const r = await repo.leerDocumento(id)

  if (!r.ok) {
    if (r.error.codigo === 'sin-sesion') return errorJson('sin-sesion', r.error.mensaje)
    // Cualquier otra razón (no existe, es de otro, falló la lectura): el mismo 404.
    return errorJson('no-encontrado', 'No encontramos ese documento.')
  }

  const { bytes, mime, nombre } = r.valor
  const tipo = (TIPOS_PERMITIDOS as readonly string[]).includes(mime) ? mime : 'application/octet-stream'
  const seguro = sanearNombreArchivo(nombre)
  return new Response(bytes as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': tipo,
      'Content-Length': String(bytes.length),
      // Nombre ASCII de respaldo + el real en UTF-8 (RFC 5987).
      'Content-Disposition': `inline; filename="${seguro.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(seguro)}`,
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      ...SIN_CACHE,
    },
  })
}
