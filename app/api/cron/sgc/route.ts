import { NextResponse } from 'next/server'
import { cronAutorizado } from '@/lib/cron'
import { actualizarVolcan } from '@/lib/seguridad'

/* Cron diario (TER-40): lee el boletín semanal del SGC (volcán Nevado del Ruiz)
 * y guarda la lectura en el almacén. Lo programa `schedules` en vercel.json.
 * Ejecutarlo dos veces seguidas no duplica nada: si el PDF no cambió (mismo
 * hash) solo se actualiza la fecha del último intento. */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Prueba hasta ~30 URLs del SGC (5 semanas × variantes del nombre) y parsea un PDF.
export const maxDuration = 120

async function ejecutar(req: Request) {
  if (!cronAutorizado(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const r = await actualizarVolcan()
    return NextResponse.json(r, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    console.error('[cron-sgc] error inesperado:', String(e))
    return NextResponse.json({ ok: false, error: 'Error inesperado' }, { status: 500 })
  }
}

export const GET = ejecutar
export const POST = ejecutar
