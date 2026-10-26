import { NextResponse } from 'next/server'
import { lecturaVolcan } from '@/lib/seguridad'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* Lectura vigente del boletín semanal del SGC (volcán Nevado del Ruiz). */
export async function GET() {
  return NextResponse.json(await lecturaVolcan())
}
