/* ============================================================================
 * POST /api/prestador/documentos — sube un documento de evidencia (TER-36)
 * ----------------------------------------------------------------------------
 * multipart/form-data: `tipo`, `emitido` (AAAA-MM-DD), `vence` (opcional),
 * `referencia` (opcional) y el archivo en `archivo`.
 *
 * Actúa SIEMPRE sobre el prestador de la sesión (cookie): no recibe ningún id.
 * El tipo del archivo se decide por sus bytes, no por lo que diga el navegador.
 * Responde un `Resultado<DocumentoSubido>` en JSON, solo con datos propios.
 * ==========================================================================*/

import { NextResponse } from 'next/server'
import { getRepo, modoPortal } from '@/lib/prestador'
import { estadoHttp } from '@/lib/prestador/http'
import { MENSAJE_APAGADO } from '@/lib/prestador/mensajes'
import { LIMITE_ARCHIVO_BYTES } from '@/lib/prestador/repo'
import { fallo } from '@/lib/prestador/tipos'
import type { DocumentoSubido, Resultado } from '@/lib/prestador/tipos'
import { ipDe, limitar } from '@/lib/ratelimit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Margen sobre el límite del archivo para el resto del formulario y el multipart. */
const MARGEN_FORMULARIO = 64 * 1024

const json = (cuerpo: Resultado<DocumentoSubido>, headers?: HeadersInit) =>
  NextResponse.json(cuerpo, {
    status: cuerpo.ok ? 201 : estadoHttp(cuerpo.error.codigo),
    headers: { 'Cache-Control': 'no-store', ...headers },
  })

const texto = (f: FormData, campo: string): string | undefined => {
  const v = f.get(campo)
  return typeof v === 'string' ? v : undefined
}

export async function POST(req: Request) {
  if (modoPortal() === 'apagado') return json(fallo('apagado', MENSAJE_APAGADO))

  const lim = await limitar('prestadorDocumentosIpMin', ipDe(req))
  if (!lim.ok) {
    return json(fallo('demasiados-intentos', 'Estás subiendo muchos archivos seguidos. Espera un momento e intenta de nuevo.'), {
      'Retry-After': String(lim.retryAfter),
    })
  }

  // Corta temprano lo que claramente excede el límite, sin leer el cuerpo.
  const largo = Number(req.headers.get('content-length'))
  if (Number.isFinite(largo) && largo > LIMITE_ARCHIVO_BYTES + MARGEN_FORMULARIO) {
    return json(fallo('archivo-grande', `El archivo pesa más de ${LIMITE_ARCHIVO_BYTES / 1024 / 1024} MB. Súbelo comprimido o más liviano.`))
  }

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return json(fallo('invalido', 'No pudimos leer el formulario. Intenta de nuevo.'))
  }
  const archivo = form.get('archivo')
  if (!(archivo instanceof File)) return json(fallo('archivo-invalido', 'Adjunta el archivo del documento.'))

  const repo = await getRepo()
  const resultado = await repo.subirDocumento({
    // Se pasan tal cual: las validaciones (tipo, fechas, referencia, bytes) viven en el repo.
    tipo: texto(form, 'tipo') as never,
    emitido: texto(form, 'emitido') as never,
    vence: texto(form, 'vence') || undefined,
    referencia: texto(form, 'referencia') || undefined,
    archivo: { nombre: archivo.name, mime: archivo.type, bytes: new Uint8Array(await archivo.arrayBuffer()) },
  })
  return json(resultado)
}
